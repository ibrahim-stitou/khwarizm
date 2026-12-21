import { clone } from "@/engine/helpers";
import { createRecorder, msg } from "@/engine/recorder";
import type { OperationDef, OperationResult, PanelItem, Scene, SceneEdge, SceneNode, ScenePointer, Tone } from "@/engine/types";

/**
 * Prefix tree over lowercase words. Seeds are indices into a small built-in
 * dictionary (so deep links stay numeric); operations take free text.
 */
export const DICTIONARY = ["car", "card", "care", "cat", "dog", "do", "dot", "tea", "ten", "tree", "trie", "to", "top", "toy", "zoo"] as const;

export interface TrieNode {
  id: string;
  ch: string;
  end: boolean;
  children: Record<string, TrieNode>;
}

export interface TrieState {
  root: TrieNode;
  seq: number;
}

export const MAX_NODES = 40;
export const MAX_WORD = 8;
const LEVEL = 58;
const TOP = 40;
const LEAF_GAP = 42;

export const sanitize = (raw: unknown) =>
  String(raw ?? "")
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .slice(0, MAX_WORD);

export const countNodes = (n: TrieNode): number => 1 + Object.values(n.children).reduce((a, c) => a + countNodes(c), 0);

function rawInsert(s: TrieState, word: string) {
  let cur = s.root;
  for (const ch of word) {
    let next = cur.children[ch];
    if (!next) {
      next = { id: `c${s.seq++}`, ch, end: false, children: {} };
      cur.children[ch] = next;
    }
    cur = next;
  }
  if (word) cur.end = true;
}

export function createTrie(seed: readonly number[]): TrieState {
  const s: TrieState = { root: { id: "root", ch: "", end: false, children: {} }, seq: 0 };
  for (const i of seed) {
    const w = DICTIONARY[((Math.trunc(i) % DICTIONARY.length) + DICTIONARY.length) % DICTIONARY.length]!;
    if (countNodes(s.root) + w.length <= MAX_NODES) rawInsert(s, w);
  }
  return s;
}

export function wordsOf(n: TrieNode, prefix = "", out: string[] = []): string[] {
  if (n.end) out.push(prefix);
  for (const k of Object.keys(n.children).sort()) wordsOf(n.children[k]!, prefix + k, out);
  return out;
}

interface Opts {
  tones?: Record<string, Tone>;
  cur?: { id: string; tone: Tone } | null;
  panel?: { title: string; items: PanelItem[] } | null;
  typed?: { word: string; upto: number; tone: Tone } | null;
  note?: { key: string; tone: Tone; params?: Record<string, string | number> };
}

export function trieScene(s: TrieState, o: Opts = {}): Scene {
  const tones = o.tones ?? {};
  const pos = new Map<string, { x: number; y: number }>();
  let leaf = 0;
  let maxDepth = 0;
  const place = (n: TrieNode, depth: number): number => {
    maxDepth = Math.max(maxDepth, depth);
    const kids = Object.keys(n.children).sort();
    let x: number;
    if (!kids.length) x = leaf++ * LEAF_GAP;
    else {
      const xs = kids.map((k) => place(n.children[k]!, depth + 1));
      x = (xs[0]! + xs[xs.length - 1]!) / 2;
    }
    pos.set(n.id, { x, y: TOP + depth * LEVEL });
    return x;
  };
  place(s.root, 0);
  const width = Math.max(520, leaf * LEAF_GAP + 120);
  const offset = (width - (leaf - 1) * LEAF_GAP) / 2;
  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];
  const walk = (n: TrieNode) => {
    const p = pos.get(n.id)!;
    const isRoot = n.id === "root";
    nodes.push({
      id: n.id,
      label: isRoot ? "•" : n.ch,
      x: p.x + offset,
      y: p.y,
      tone: tones[n.id] ?? "idle",
      shape: n.end ? "box" : "circle",
      width: n.end ? 34 : 32,
      height: n.end ? 30 : 32,
    });
    for (const k of Object.keys(n.children).sort()) {
      const c = n.children[k]!;
      edges.push({ id: `${n.id}->${c.id}`, from: n.id, to: c.id, tone: tones[c.id] === "active" || tones[c.id] === "success" ? tones[c.id]! : "idle" });
      walk(c);
    }
  };
  walk(s.root);
  const pointers: ScenePointer[] = o.cur ? [{ id: "cur", term: "cur", target: o.cur.id, tone: o.cur.tone, side: "right" }] : [];
  const panels = [];
  if (o.typed)
    panels.push({
      id: "typed",
      title: "panel.typed",
      kind: "list" as const,
      items: [...o.typed.word].map((ch, i) => ({
        id: `ch${i}`,
        label: ch,
        tone: (i < o.typed!.upto ? "success" : i === o.typed!.upto ? o.typed!.tone : "idle") as Tone,
      })),
    });
  if (o.panel) panels.push({ id: "out", title: o.panel.title, kind: "list" as const, items: o.panel.items });
  return {
    width,
    height: Math.max(280, TOP + maxDepth * LEVEL + 50),
    nodes,
    edges,
    pointers,
    ...(panels.length ? { panels } : {}),
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

function insert(s0: TrieState, raw: unknown): OperationResult<TrieState> {
  const word = sanitize(raw);
  const s = clone(s0);
  const rec = createRecorder();
  if (!word) {
    rec.snap(trieScene(s, { note: { key: "trie.invalid", tone: "danger" } }), null, msg("trie.invalid"));
    return { state: s0, steps: rec.steps, outcome: "invalid" };
  }
  if (countNodes(s.root) + word.length > MAX_NODES) {
    rec.snap(trieScene(s, { note: { key: "trie.limit", tone: "danger" } }), null, msg("trie.limit"));
    return { state: s0, steps: rec.steps, outcome: "limit" };
  }
  let cur = s.root;
  const trail: Record<string, Tone> = { root: "active" };
  let created = 0;
  rec.snap(trieScene(s, { tones: trail, cur: { id: "root", tone: "active" }, typed: { word, upto: 0, tone: "compare" } }), "start", msg("trie.start", { word }));
  for (const [i, ch] of [...word].entries()) {
    rec.read();
    rec.compare();
    let next = cur.children[ch];
    if (next) {
      trail[next.id] = "active";
      rec.snap(trieScene(s, { tones: { ...trail, [next.id]: "compare" }, cur: { id: next.id, tone: "compare" }, typed: { word, upto: i, tone: "compare" } }), "follow", msg("trie.follow", { ch }));
    } else {
      next = { id: `c${s.seq++}`, ch, end: false, children: {} };
      cur.children[ch] = next;
      created++;
      rec.allocate();
      rec.write();
      trail[next.id] = "active";
      rec.snap(trieScene(s, { tones: { ...trail, [next.id]: "success" }, cur: { id: next.id, tone: "success" }, typed: { word, upto: i, tone: "success" } }), "create", msg("trie.create", { ch }));
    }
    cur = next;
  }
  if (cur.end) {
    rec.snap(trieScene(s, { tones: trail, cur: { id: cur.id, tone: "compare" } }), "mark", msg("trie.dup", { word }));
    return { state: s0, steps: rec.steps, outcome: "duplicate" };
  }
  cur.end = true;
  rec.write();
  rec.snap(
    trieScene(s, { tones: { ...trail, [cur.id]: "success" } }),
    "mark",
    msg(created ? "trie.done" : "trie.doneShared", { word, created, shared: word.length - created }),
  );
  return { state: s, steps: rec.steps, outcome: created === 0 ? "shared" : created < word.length ? "partial" : "inserted" };
}

function walkTo(s: TrieState, word: string, rec: ReturnType<typeof createRecorder>, trail: Record<string, Tone>, line: string) {
  let cur = s.root;
  for (const [i, ch] of [...word].entries()) {
    rec.read();
    rec.compare();
    const next = cur.children[ch];
    if (!next) {
      rec.snap(trieScene(s, { tones: { ...trail, [cur.id]: "danger" }, cur: { id: cur.id, tone: "danger" }, typed: { word, upto: i, tone: "danger" } }), "missing", msg("trie.noEdge", { ch, prefix: word.slice(0, i) || "•" }));
      return null;
    }
    trail[next.id] = "active";
    rec.snap(trieScene(s, { tones: { ...trail, [next.id]: "compare" }, cur: { id: next.id, tone: "compare" }, typed: { word, upto: i, tone: "compare" } }), line, msg("trie.follow", { ch }));
    cur = next;
  }
  return cur;
}

function search(s: TrieState, raw: unknown): OperationResult<TrieState> {
  const word = sanitize(raw);
  const rec = createRecorder();
  if (!word) {
    rec.snap(trieScene(s, { note: { key: "trie.invalid", tone: "danger" } }), null, msg("trie.invalid"));
    return { state: s, steps: rec.steps, outcome: "invalid" };
  }
  const trail: Record<string, Tone> = { root: "active" };
  const end = walkTo(s, word, rec, trail, "follow");
  if (!end) return { state: s, steps: rec.steps, outcome: "missing" };
  rec.compare();
  if (end.end) {
    rec.snap(trieScene(s, { tones: { ...trail, [end.id]: "success" }, cur: { id: end.id, tone: "success" } }), "found", msg("trie.found", { word, k: word.length }));
    return { state: s, steps: rec.steps, outcome: "found" };
  }
  rec.snap(trieScene(s, { tones: { ...trail, [end.id]: "danger" }, cur: { id: end.id, tone: "danger" } }), "prefixOnly", msg("trie.prefixOnly", { word }));
  return { state: s, steps: rec.steps, outcome: "prefix-only" };
}

function autocomplete(s: TrieState, raw: unknown): OperationResult<TrieState> {
  const prefix = sanitize(raw);
  const rec = createRecorder();
  const trail: Record<string, Tone> = { root: "active" };
  const all = wordsOf(s.root);
  const expected = all.filter((w) => w.startsWith(prefix)).length;
  const choices = [...new Set([0, expected, Math.max(1, expected - 1), expected + 1, all.length])].sort((a, b) => a - b).slice(0, 4);
  if (!choices.includes(expected)) choices[choices.length - 1] = expected;
  rec.snap(
    trieScene(s, { tones: trail, cur: { id: "root", tone: "active" }, panel: { title: "panel.suggest", items: [] } }),
    "start",
    msg("auto.start", { prefix: prefix || "∅" }),
    { question: msg("auto.predict", { prefix: prefix || "∅" }), choices: choices.map(String), answer: choices.indexOf(expected), explain: msg("auto.predict.explain", { n: expected }) },
  );
  const start = prefix ? walkTo(s, prefix, rec, trail, "descend") : s.root;
  if (!start) return { state: s, steps: rec.steps, outcome: "none" };
  const found: string[] = [];
  const dfs = (n: TrieNode, sofar: string) => {
    rec.read();
    trail[n.id] = "success";
    if (n.end) {
      found.push(sofar);
      rec.snap(
        trieScene(s, { tones: { ...trail, [n.id]: "active" }, cur: { id: n.id, tone: "active" }, panel: { title: "panel.suggest", items: found.map((w, i) => ({ id: w, label: w, tone: i === found.length - 1 ? "active" : "success" })) } }),
        "collect",
        msg("auto.word", { word: sofar }),
      );
    }
    for (const k of Object.keys(n.children).sort()) dfs(n.children[k]!, sofar + k);
  };
  dfs(start, prefix);
  rec.snap(
    trieScene(s, { tones: trail, panel: { title: "panel.suggest", items: found.map((w) => ({ id: w, label: w, tone: "success" as Tone })) } }),
    "done",
    msg(found.length ? "auto.done" : "auto.none", { n: found.length, prefix: prefix || "∅", k: prefix.length }),
  );
  return { state: s, steps: rec.steps, outcome: found.length ? "suggested" : "none" };
}

const text = { kind: "text", maxLength: MAX_WORD } as const;

export const trieOperations: readonly OperationDef<TrieState>[] = [
  { id: "insert", label: { en: "Insert word", fr: "Insérer mot" }, input: text, complexity: { best: "O(k)", average: "O(k)", worst: "O(k)" }, run: (s, a) => insert(s, a) },
  { id: "search", label: { en: "Search word", fr: "Chercher mot" }, input: text, complexity: { best: "O(1)", average: "O(k)", worst: "O(k)" }, run: (s, a) => search(s, a) },
  { id: "autocomplete", label: { en: "Autocomplete", fr: "Autocompléter" }, input: text, complexity: { best: "O(k)", average: "O(n)", worst: "O(n)" }, run: (s, a) => autocomplete(s, a) },
];
