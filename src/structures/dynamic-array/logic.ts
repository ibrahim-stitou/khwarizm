import { clone, hex } from "@/engine/helpers";
import { createRecorder, msg } from "@/engine/recorder";
import type { OperationDef, OperationResult, Scene, SceneNode, ScenePointer, Tone } from "@/engine/types";

/** Fixed-capacity array: the point is random access vs shifting, not growth (see Stack). */
export interface ArrItem {
  readonly id: string;
  readonly value: number;
}

export interface ArrayState {
  items: ArrItem[];
  nextId: number;
}

export const CAPACITY = 10;
const BASE = 0x4000;
const STRIDE = 4;
const W = 600;
const H = 240;
const GAP = 54;
const X0 = W / 2 - (GAP * (CAPACITY - 1)) / 2;
const Y = 120;

export function createArray(seed: readonly number[]): ArrayState {
  return { items: seed.slice(0, CAPACITY).map((value, i) => ({ id: `a${i}`, value })), nextId: Math.min(seed.length, CAPACITY) };
}

const xAt = (i: number) => X0 + i * GAP;

interface Opts {
  tones?: Record<string, Tone>;
  /** Draw these items at a different index (mid-shift). */
  at?: Record<string, number>;
  cursor?: { index: number; tone: Tone; term?: string } | null;
  note?: { key: string; tone: Tone; params?: Record<string, string | number> };
}

export function arrayScene(s: ArrayState, o: Opts = {}): Scene {
  const tones = o.tones ?? {};
  const nodes: SceneNode[] = Array.from({ length: CAPACITY }, (_, i) => ({
    id: `slot-${i}`,
    label: "",
    x: xAt(i),
    y: Y,
    tone: "ghost" as const,
    shape: "box" as const,
    width: 50,
    height: 48,
    sub: `[${i}]`,
    subPos: "above" as const,
  }));
  const placed = s.items.map((it, i) => ({ it, idx: o.at?.[it.id] ?? i }));
  for (const { it, idx } of placed)
    nodes.push({
      id: it.id,
      label: String(it.value),
      x: xAt(idx),
      y: Y,
      tone: tones[it.id] ?? "idle",
      shape: "box",
      width: 44,
      height: 40,
      sub: hex(BASE + idx * STRIDE),
      subPos: "below",
    });
  const pointers: ScenePointer[] = [];
  if (o.cursor)
    pointers.push({
      id: "cursor",
      term: o.cursor.term ?? "i",
      target: `slot-${o.cursor.index}`,
      tone: o.cursor.tone,
      side: "bottom",
    });
  const byIdx = new Map(placed.map(({ it, idx }) => [idx, it]));
  return {
    width: W,
    height: H,
    nodes,
    edges: [],
    pointers,
    memory: {
      layout: "contiguous",
      stride: STRIDE,
      cells: Array.from({ length: CAPACITY }, (_, i) => {
        const it = byIdx.get(i);
        return { address: BASE + i * STRIDE, nodeId: it?.id ?? null, label: it ? String(it.value) : "", tone: it ? (tones[it.id] ?? "idle") : "ghost" };
      }),
    },
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

function get(s: ArrayState, i: number): OperationResult<ArrayState> {
  const rec = createRecorder();
  rec.compare();
  const it = s.items[i];
  if (!it) {
    rec.snap(arrayScene(s, { cursor: { index: Math.min(i, CAPACITY - 1), tone: "danger" }, note: { key: "arr.oob", tone: "danger", params: { i, n: s.items.length } } }), "bounds", msg("arr.oob", { i, n: s.items.length }));
    return { state: s, steps: rec.steps, outcome: "out-of-bounds" };
  }
  const addr = BASE + i * STRIDE;
  const choices = [...new Set([addr, BASE + i, BASE + (i + 1) * STRIDE])].sort((a, b) => a - b);
  rec.snap(arrayScene(s, { cursor: { index: i, tone: "compare" } }), "bounds", msg("arr.inBounds", { i, n: s.items.length }), {
    question: msg("get.predict", { i }),
    choices: choices.map((c) => hex(c)),
    answer: choices.indexOf(addr),
    explain: msg("get.predict.explain", { i, addr: hex(addr) }),
  });
  rec.snap(arrayScene(s, { cursor: { index: i, tone: "active" } }), "addr", msg("get.addr", { base: hex(BASE), i, addr: hex(addr) }));
  rec.read();
  rec.snap(arrayScene(s, { tones: { [it.id]: "success" }, cursor: { index: i, tone: "success" } }), "read", msg("get.done", { value: it.value }));
  return { state: s, steps: rec.steps, outcome: "read" };
}

function insertAt(s0: ArrayState, index: number, value: number): OperationResult<ArrayState> {
  const s = clone(s0);
  const rec = createRecorder();
  rec.compare();
  const n = s.items.length;
  if (n >= CAPACITY) {
    rec.snap(arrayScene(s, { note: { key: "arr.full", tone: "danger" } }), "full", msg("arr.full"));
    return { state: s0, steps: rec.steps, outcome: "full" };
  }
  const moves = n - index;
  const choices = [...new Set([0, 1, moves, n])].sort((a, b) => a - b).slice(0, 4);
  rec.snap(
    arrayScene(s, { cursor: { index, tone: "compare" } }),
    "full",
    msg("insert.check", { n, cap: CAPACITY }),
    choices.length > 1 ? { question: msg("insert.predict", { value }), choices: choices.map(String), answer: choices.indexOf(moves), explain: msg("insert.predict.explain", { moves }) } : undefined,
  );
  const at: Record<string, number> = {};
  for (let j = n - 1; j >= index; j--) {
    const it = s.items[j]!;
    at[it.id] = j + 1;
    rec.read();
    rec.write();
    rec.snap(arrayScene(s, { at: { ...at }, tones: { [it.id]: "compare" }, cursor: { index: j + 1, tone: "compare", term: "j" } }), "shift", msg("arr.shiftRight", { value: it.value, from: j, to: j + 1 }));
  }
  const item = { id: `a${s.nextId}`, value };
  s.nextId += 1;
  s.items.splice(index, 0, item);
  rec.write();
  rec.snap(arrayScene(s, { tones: { [item.id]: "active" }, cursor: { index, tone: "active" } }), "write", msg("arr.write", { value, i: index }));
  rec.snap(arrayScene(s, { tones: { [item.id]: "success" } }), "inc", msg(moves > 0 ? "insert.costly" : "insert.cheap", { moves }));
  return { state: s, steps: rec.steps, outcome: moves > 0 ? "shifted" : "appended" };
}

function removeAt(s0: ArrayState, index: number): OperationResult<ArrayState> {
  const s = clone(s0);
  const rec = createRecorder();
  rec.compare();
  const target = s.items[index];
  if (!target) {
    rec.snap(arrayScene(s, { cursor: { index: Math.min(index, CAPACITY - 1), tone: "danger" }, note: { key: "arr.oob", tone: "danger", params: { i: index, n: s.items.length } } }), "bounds", msg("arr.oob", { i: index, n: s.items.length }));
    return { state: s0, steps: rec.steps, outcome: "out-of-bounds" };
  }
  rec.snap(arrayScene(s, { tones: { [target.id]: "danger" }, cursor: { index, tone: "danger" } }), "bounds", msg("remove.target", { value: target.value, i: index }));
  const rest = s.items.filter((x) => x.id !== target.id);
  /** While shifting, items not yet moved are still drawn at their old index. */
  const unshifted = (j: number) =>
    Object.fromEntries(rest.map((x, k) => [x.id, k >= index && k + 1 > j ? k + 1 : k]));
  for (let j = index + 1; j < s.items.length; j++) {
    const it = s.items[j]!;
    rec.read();
    rec.write();
    rec.snap(
      arrayScene({ ...s, items: rest }, { at: unshifted(j), tones: { [it.id]: "compare" }, cursor: { index: j - 1, tone: "compare", term: "j" } }),
      "shift",
      msg("arr.shiftLeft", { value: it.value, from: j, to: j - 1 }),
    );
  }
  s.items = rest;
  rec.write();
  rec.snap(arrayScene(s), "dec", msg("remove.done", { value: target.value, moves: s.items.length - index }));
  return { state: s, steps: rec.steps, outcome: "removed" };
}

function search(s: ArrayState, value: number): OperationResult<ArrayState> {
  const rec = createRecorder();
  for (let i = 0; i < s.items.length; i++) {
    const it = s.items[i]!;
    rec.read();
    rec.compare();
    if (it.value === value) {
      rec.snap(arrayScene(s, { tones: { [it.id]: "success" }, cursor: { index: i, tone: "success" } }), "found", msg("search.found", { value, i, k: i + 1 }));
      return { state: s, steps: rec.steps, outcome: "found" };
    }
    rec.snap(arrayScene(s, { tones: { [it.id]: "compare" }, cursor: { index: i, tone: "compare" } }), "compare", msg("search.compare", { a: it.value, value, i }));
  }
  rec.snap(arrayScene(s, { note: { key: "search.missing", tone: "danger", params: { value, n: s.items.length } } }), "missing", msg("search.missing", { value, n: s.items.length }));
  return { state: s, steps: rec.steps, outcome: "missing" };
}

const idx = { kind: "number", min: 0, max: CAPACITY - 1 } as const;
const val = { kind: "number", min: 0, max: 99 } as const;

export const arrayOperations: readonly OperationDef<ArrayState>[] = [
  { id: "get", label: { en: "Get [i]", fr: "Lire [i]" }, input: idx, complexity: { best: "O(1)", average: "O(1)", worst: "O(1)" }, run: (s, a) => get(s, Number(a ?? 0)) },
  { id: "append", label: { en: "Append", fr: "Ajouter fin" }, input: val, complexity: { best: "O(1)", average: "O(1)", worst: "O(1)" }, snippet: "insert", run: (s, a) => insertAt(s, s.items.length, Number(a ?? 0)) },
  { id: "prepend", label: { en: "Insert at [0]", fr: "Insérer en [0]" }, input: val, complexity: { best: "O(n)", average: "O(n)", worst: "O(n)" }, snippet: "insert", run: (s, a) => insertAt(s, 0, Number(a ?? 0)) },
  { id: "removeAt", label: { en: "Remove [i]", fr: "Supprimer [i]" }, input: idx, complexity: { best: "O(1)", average: "O(n)", worst: "O(n)" }, run: (s, a) => removeAt(s, Number(a ?? 0)) },
  { id: "search", label: { en: "Search", fr: "Chercher" }, input: val, complexity: { best: "O(1)", average: "O(n)", worst: "O(n)" }, run: (s, a) => search(s, Number(a ?? 0)) },
];
