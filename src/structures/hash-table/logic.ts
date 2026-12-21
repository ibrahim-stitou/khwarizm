import { clone } from "@/engine/helpers";
import { createRecorder, msg } from "@/engine/recorder";
import type { OperationDef, OperationResult, Prediction, Scene, SceneEdge, SceneNode, ScenePointer, Tone } from "@/engine/types";

/**
 * Hash set of integer keys, h(k) = k mod M. Two collision strategies on the
 * same data so learners can flip between them and compare:
 *  - separate chaining: each bucket holds a little linked list
 *  - linear probing: everything lives in the array, collisions walk to the next slot
 */
export interface Entry {
  id: string;
  key: number;
}
export type Slot = Entry | "tomb" | null;
export type Strategy = "chaining" | "probing";

export interface HashState {
  strategy: Strategy;
  chains: Entry[][];
  slots: Slot[];
  seq: number;
}

export const M = 7;
export const MAX_KEYS = 12;
const BASE = 0x5000;
const BX = 90;
const ROW = 50;
const TOP = 46;
const W = 640;

export const hash = (k: number) => ((k % M) + M) % M;

export function keysOf(s: HashState): number[] {
  if (s.strategy === "chaining") return s.chains.flat().map((e) => e.key);
  return s.slots.filter((x): x is Entry => x !== null && x !== "tomb").map((e) => e.key);
}

export function createHash(seed: readonly number[], strategy: Strategy = "chaining"): HashState {
  const s: HashState = { strategy, chains: Array.from({ length: M }, () => []), slots: Array(M).fill(null), seq: 0 };
  for (const k of seed.slice(0, strategy === "probing" ? M : MAX_KEYS)) {
    if (keysOf(s).includes(k)) continue;
    const e = { id: `k${s.seq++}`, key: k };
    if (strategy === "chaining") s.chains[hash(k)]!.push(e);
    else {
      let i = hash(k);
      while (s.slots[i] !== null) i = (i + 1) % M;
      s.slots[i] = e;
    }
  }
  return s;
}

interface Opts {
  tones?: Record<string, Tone>;
  bucket?: { index: number; tone: Tone } | null;
  probe?: number[];
  floating?: { key: number; tone: Tone } | null;
  note?: { key: string; tone: Tone; params?: Record<string, string | number> };
}

const by = (i: number) => TOP + i * ROW;

export function hashScene(s: HashState, o: Opts = {}): Scene {
  const tones = o.tones ?? {};
  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];
  const probe = new Set(o.probe ?? []);
  for (let i = 0; i < M; i++) {
    const active = o.bucket?.index === i;
    nodes.push({
      id: `b${i}`,
      label: s.strategy === "chaining" ? "" : "",
      x: BX,
      y: by(i),
      tone: active ? o.bucket!.tone : probe.has(i) ? "compare" : "ghost",
      shape: "box",
      width: 60,
      height: 40,
      sub: `[${i}]`,
    });
  }
  if (s.strategy === "chaining") {
    s.chains.forEach((chain, i) => {
      chain.forEach((e, j) => {
        nodes.push({ id: e.id, label: String(e.key), x: BX + 100 + j * 76, y: by(i), tone: tones[e.id] ?? "idle", shape: "box", width: 50, height: 34 });
        const from = j === 0 ? `b${i}` : chain[j - 1]!.id;
        edges.push({ id: `${from}->${e.id}`, from, to: e.id, tone: tones[e.id] === "success" || tones[e.id] === "active" ? (tones[e.id] as Tone) : "idle" });
      });
    });
  } else {
    s.slots.forEach((slot, i) => {
      if (slot === "tomb") nodes.push({ id: `tomb${i}`, label: "†", x: BX, y: by(i), tone: tones[`tomb${i}`] ?? "ghost", shape: "box", width: 50, height: 32 });
      else if (slot) nodes.push({ id: slot.id, label: String(slot.key), x: BX, y: by(i), tone: tones[slot.id] ?? "idle", shape: "box", width: 50, height: 32 });
    });
  }
  if (o.floating) nodes.push({ id: "incoming", label: String(o.floating.key), x: W - 90, y: TOP, tone: o.floating.tone, shape: "circle", width: 44, height: 44 });
  const pointers: ScenePointer[] = o.bucket ? [{ id: "h", term: "h", target: `b${o.bucket.index}`, tone: o.bucket.tone, side: "left" }] : [];
  if (o.bucket && o.floating) edges.push({ id: "hash-arrow", from: "incoming", to: `b${o.bucket.index}`, tone: o.bucket.tone, dashed: true, label: `h = ${o.bucket.index}` });
  return {
    width: W,
    height: TOP + M * ROW + 10,
    nodes,
    edges,
    pointers,
    memory: {
      layout: "contiguous",
      stride: 8,
      cells: Array.from({ length: M }, (_, i) => {
        if (s.strategy === "chaining") {
          const c = s.chains[i]!;
          return { address: BASE + i * 8, nodeId: c[0]?.id ?? null, label: c.length ? `→${c[0]!.key}` : "", tone: c.length ? "idle" : ("ghost" as Tone) };
        }
        const slot = s.slots[i] ?? null;
        return {
          address: BASE + i * 8,
          nodeId: slot && slot !== "tomb" ? slot.id : null,
          label: slot === "tomb" ? "†" : slot ? String(slot.key) : "",
          tone: slot && slot !== "tomb" ? (tones[slot.id] ?? "idle") : ("ghost" as Tone),
        };
      }),
    },
    panels: [
      {
        id: "load",
        title: "panel.load",
        kind: "table",
        items: [
          { id: "n", label: "n", sub: String(keysOf(s).length), tone: "idle" },
          { id: "m", label: "m", sub: String(M), tone: "idle" },
          {
            id: "alpha",
            label: "α = n/m",
            sub: (keysOf(s).length / M).toFixed(2),
            tone: keysOf(s).length / M > (s.strategy === "probing" ? 0.7 : 1.5) ? "danger" : keysOf(s).length / M > 0.7 ? "compare" : "success",
          },
        ],
      },
    ],
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

function bucketPrediction(key: number): Prediction {
  const h = hash(key);
  const choices = [...new Set([h, (h + 3) % M, key % 10 === h ? (h + 1) % M : key % 10])].sort((a, b) => a - b);
  return { question: msg("insert.predict", { key, m: M }), choices: choices.map((c) => `[${c}]`), answer: choices.indexOf(h), explain: msg("insert.predict.explain", { key, m: M, h }) };
}

function insert(s0: HashState, key: number): OperationResult<HashState> {
  const s = clone(s0);
  const rec = createRecorder();
  const h = hash(key);
  const n = keysOf(s).length;
  if (n >= (s.strategy === "probing" ? M : MAX_KEYS)) {
    rec.snap(hashScene(s, { note: { key: s.strategy === "probing" ? "probe.full" : "chain.limit", tone: "danger", params: { max: MAX_KEYS } } }), null, msg(s.strategy === "probing" ? "probe.full" : "chain.limit", { max: MAX_KEYS }));
    return { state: s0, steps: rec.steps, outcome: "full" };
  }
  rec.snap(hashScene(s, { floating: { key, tone: "active" } }), "hash", msg("ht.hash.start", { key }), bucketPrediction(key));
  rec.compare();
  rec.snap(hashScene(s, { floating: { key, tone: "active" }, bucket: { index: h, tone: "active" } }), "hash", msg("ht.hash", { key, m: M, h }));
  const entry: Entry = { id: `k${s.seq}`, key };
  if (s.strategy === "chaining") {
    const chain = s.chains[h]!;
    for (const e of chain) {
      rec.read();
      rec.compare();
      if (e.key === key) {
        rec.snap(hashScene(s, { tones: { [e.id]: "compare" }, bucket: { index: h, tone: "compare" } }), "dup", msg("ht.dup", { key }));
        return { state: s0, steps: rec.steps, outcome: "duplicate" };
      }
      rec.snap(hashScene(s, { tones: { [e.id]: "compare" }, bucket: { index: h, tone: "compare" }, floating: { key, tone: "active" } }), "scan", msg("chain.scan", { a: e.key, key }));
    }
    s.seq += 1;
    chain.push(entry);
    rec.allocate();
    rec.write();
    const collision = chain.length > 1;
    rec.snap(
      hashScene(s, { tones: { [entry.id]: "success" }, bucket: { index: h, tone: collision ? "compare" : "success" } }),
      "write",
      msg(collision ? "chain.collision" : "ht.placed", { key, h, len: chain.length }),
    );
    return { state: s, steps: rec.steps, outcome: collision ? "collision" : "inserted" };
  }
  // linear probing
  let i = h;
  let firstTomb: number | null = null;
  const path: number[] = [];
  for (let step = 0; step < M; step++) {
    const slot = s.slots[i] ?? null;
    rec.read();
    rec.compare();
    path.push(i);
    if (slot === null) break;
    if (slot === "tomb") {
      firstTomb ??= i;
      rec.snap(hashScene(s, { bucket: { index: i, tone: "compare" }, probe: [...path], floating: { key, tone: "active" } }), "probe", msg("probe.tomb", { i }));
    } else if (slot.key === key) {
      rec.snap(hashScene(s, { tones: { [slot.id]: "compare" }, bucket: { index: i, tone: "compare" } }), "dup", msg("ht.dup", { key }));
      return { state: s0, steps: rec.steps, outcome: "duplicate" };
    } else {
      rec.snap(
        hashScene(s, { tones: { [slot.id]: "danger" }, bucket: { index: i, tone: "danger" }, probe: [...path], floating: { key, tone: "active" } }),
        "probe",
        msg("probe.taken", { i, a: slot.key, next: (i + 1) % M }),
      );
    }
    i = (i + 1) % M;
  }
  const target = firstTomb ?? i;
  s.seq += 1;
  s.slots[target] = entry;
  rec.write();
  const probes = path.length - 1;
  rec.snap(
    hashScene(s, { tones: { [entry.id]: "success" }, bucket: { index: target, tone: "success" }, probe: path }),
    "write",
    msg(probes ? "probe.placed" : "ht.placed", { key, h: target, probes }),
  );
  return { state: s, steps: rec.steps, outcome: probes >= 3 ? "long-probe" : probes > 0 ? "collision" : "inserted" };
}

function find(s0: HashState, key: number, del: boolean): OperationResult<HashState> {
  const s = clone(s0);
  const rec = createRecorder();
  const h = hash(key);
  rec.compare();
  rec.snap(hashScene(s, { bucket: { index: h, tone: "active" }, floating: { key, tone: del ? "danger" : "active" } }), "hash", msg("ht.hash", { key, m: M, h }));
  if (s.strategy === "chaining") {
    const chain = s.chains[h]!;
    for (const [j, e] of chain.entries()) {
      rec.read();
      rec.compare();
      if (e.key === key) {
        if (!del) {
          rec.snap(hashScene(s, { tones: { [e.id]: "success" }, bucket: { index: h, tone: "success" } }), "found", msg("ht.found", { key, k: j + 1 }));
          return { state: s, steps: rec.steps, outcome: "found" };
        }
        rec.snap(hashScene(s, { tones: { [e.id]: "danger" }, bucket: { index: h, tone: "danger" } }), "found", msg("ht.found", { key, k: j + 1 }));
        chain.splice(j, 1);
        rec.write();
        rec.snap(hashScene(s, { bucket: { index: h, tone: "success" } }), "remove", msg("chain.removed", { key }));
        return { state: s, steps: rec.steps, outcome: "deleted" };
      }
      rec.snap(hashScene(s, { tones: { [e.id]: "compare" }, bucket: { index: h, tone: "compare" } }), "scan", msg("chain.scan", { a: e.key, key }));
    }
    rec.snap(hashScene(s, { bucket: { index: h, tone: "danger" }, note: { key: "ht.missing", tone: "danger", params: { key } } }), "missing", msg("ht.missing", { key }));
    return { state: s0, steps: rec.steps, outcome: "missing" };
  }
  let i = h;
  const path: number[] = [];
  let passedTomb = false;
  for (let step = 0; step < M; step++) {
    const slot = s.slots[i] ?? null;
    rec.read();
    rec.compare();
    path.push(i);
    if (slot === null) break;
    if (slot === "tomb") {
      passedTomb = true;
      rec.snap(hashScene(s, { bucket: { index: i, tone: "compare" }, probe: [...path], tones: { [`tomb${i}`]: "compare" } }), "probe", msg("probe.skipTomb", { i }));
    } else if (slot.key === key) {
      if (!del) {
        rec.snap(hashScene(s, { tones: { [slot.id]: "success" }, bucket: { index: i, tone: "success" }, probe: path }), "found", msg(passedTomb ? "probe.foundPastTomb" : "ht.found", { key, k: path.length }));
        return { state: s, steps: rec.steps, outcome: passedTomb ? "found-past-tomb" : "found" };
      }
      rec.snap(hashScene(s, { tones: { [slot.id]: "danger" }, bucket: { index: i, tone: "danger" }, probe: path }), "found", msg("ht.found", { key, k: path.length }));
      s.slots[i] = "tomb";
      rec.write();
      rec.snap(hashScene(s, { tones: { [`tomb${i}`]: "compare" }, bucket: { index: i, tone: "compare" } }), "remove", msg("probe.tombstone", { key, i }));
      return { state: s, steps: rec.steps, outcome: "deleted" };
    } else {
      rec.snap(hashScene(s, { tones: { [slot.id]: "compare" }, bucket: { index: i, tone: "compare" }, probe: [...path] }), "probe", msg("probe.notIt", { i, a: slot.key }));
    }
    i = (i + 1) % M;
  }
  rec.snap(hashScene(s, { bucket: { index: i, tone: "danger" }, probe: path, note: { key: "probe.missing", tone: "danger", params: { key } } }), "missing", msg("probe.missing", { key }));
  return { state: s0, steps: rec.steps, outcome: "missing" };
}

function switchStrategy(s0: HashState): OperationResult<HashState> {
  const rec = createRecorder();
  const target: Strategy = s0.strategy === "chaining" ? "probing" : "chaining";
  const keys = keysOf(s0);
  const kept = target === "probing" ? keys.slice(0, M) : keys;
  rec.snap(hashScene(s0), null, msg("switch.start", { strategy: target === "probing" ? "linear probing" : "chaining" }));
  let s = createHash([], target);
  for (const k of kept) {
    s = createHash([...keysOf(s), k], target);
    rec.read();
    rec.write();
    const e = target === "chaining" ? s.chains.flat().find((x) => x.key === k) : s.slots.find((x): x is Entry => !!x && x !== "tomb" && x.key === k);
    rec.snap(hashScene(s, { tones: e ? { [e.id]: "active" } : {}, bucket: { index: hash(k), tone: "active" } }), null, msg("switch.rehash", { key: k, h: hash(k) }));
  }
  rec.snap(hashScene(s), null, msg(kept.length < keys.length ? "switch.dropped" : "switch.done", { dropped: keys.length - kept.length }));
  return { state: s, steps: rec.steps, outcome: target };
}

const key = { kind: "number", min: 0, max: 99 } as const;

export const hashOperations: readonly OperationDef<HashState>[] = [
  { id: "insert", label: { en: "Insert", fr: "Insérer" }, input: key, complexity: { best: "O(1)", average: "O(1)", worst: "O(n)" }, run: (s, a) => insert(s, Number(a ?? 0)) },
  { id: "search", label: { en: "Search", fr: "Chercher" }, input: key, complexity: { best: "O(1)", average: "O(1)", worst: "O(n)" }, run: (s, a) => find(s, Number(a ?? 0), false) },
  { id: "delete", label: { en: "Delete", fr: "Supprimer" }, input: key, complexity: { best: "O(1)", average: "O(1)", worst: "O(n)" }, run: (s, a) => find(s, Number(a ?? 0), true) },
  { id: "switch", label: { en: "Switch strategy", fr: "Changer de stratégie" }, input: { kind: "none" }, complexity: { best: "O(n)", average: "O(n)", worst: "O(n)" }, snippet: "insert", run: (s) => switchStrategy(s) },
];
