import { createRecorder, msg, type Recorder } from "@/engine/recorder";
import type { MemoryCell, OperationDef, OperationResult, Prediction, Scene, SceneEdge, SceneNode, ScenePointer, Tone } from "@/engine/types";

/**
 * Disjoint sets over the elements 0 … N−1, stored as one parent array: each
 * element points to its parent, a root points to itself. The canvas draws the
 * same array twice: as a forest (what it means) and as boxes (what is stored).
 * Union by rank keeps trees short; find flattens the path it walks.
 */
export const N = 10;

export interface UnionFindState {
  readonly parent: readonly number[];
  readonly rank: readonly number[];
}

const fresh = (): UnionFindState => ({ parent: Array.from({ length: N }, (_, i) => i), rank: Array.from({ length: N }, () => 0) });

const rootOf = (parent: readonly number[], x: number): number => {
  let r = x;
  while (parent[r] !== r) r = parent[r]!;
  return r;
};

/** Union by rank, no recording: used to build starting states. */
function link(s: UnionFindState, a: number, b: number): UnionFindState {
  const ra = rootOf(s.parent, a);
  const rb = rootOf(s.parent, b);
  if (ra === rb) return s;
  const parent = [...s.parent];
  const rank = [...s.rank];
  if (rank[ra]! < rank[rb]!) parent[ra] = rb;
  else if (rank[ra]! > rank[rb]!) parent[rb] = ra;
  else {
    parent[rb] = ra;
    rank[ra] = rank[ra]! + 1;
  }
  return { parent, rank };
}

/** The seed is a list of unions: [a, b, c, d] means union(a, b) then union(c, d). */
export function createUnionFind(seed: readonly number[]): UnionFindState {
  let s = fresh();
  for (let i = 0; i + 1 < seed.length; i += 2) {
    const a = Math.trunc(seed[i]!);
    const b = Math.trunc(seed[i + 1]!);
    if (a >= 0 && a < N && b >= 0 && b < N) s = link(s, a, b);
  }
  return s;
}

export const groupsOf = (s: UnionFindState): number[][] => {
  const by = new Map<number, number[]>();
  for (let i = 0; i < N; i++) {
    const r = rootOf(s.parent, i);
    by.set(r, [...(by.get(r) ?? []), i]);
  }
  return [...by.values()];
};

// ---------------------------------------------------------------------------
// Layout: a tidy forest (leaves side by side, parents centred), the array below
// ---------------------------------------------------------------------------

const W = 600;
const SLOT = 56;
const LEFT = 48;
const TOP = 46;
const LEVEL = 66;

function forest(s: UnionFindState): Map<number, { x: number; y: number }> {
  const children = new Map<number, number[]>();
  const roots: number[] = [];
  for (let i = 0; i < N; i++) {
    if (s.parent[i] === i) roots.push(i);
    else children.set(s.parent[i]!, [...(children.get(s.parent[i]!) ?? []), i]);
  }
  const pos = new Map<number, { x: number; y: number }>();
  let slot = 0;
  const place = (v: number, depth: number): number => {
    const kids = children.get(v) ?? [];
    let x: number;
    if (kids.length === 0) x = LEFT + slot++ * SLOT;
    else {
      const xs = kids.map((k) => place(k, depth + 1));
      x = (xs[0]! + xs[xs.length - 1]!) / 2;
    }
    pos.set(v, { x, y: TOP + depth * LEVEL });
    return x;
  };
  for (const r of roots) place(r, 0);
  return pos;
}

interface Opts {
  tones?: Readonly<Record<number, Tone>>;
  /** Highlight the stored parent pointer of these elements. */
  edgeTones?: Readonly<Record<number, Tone>>;
  x?: number | null;
  root?: number | null;
  note?: { key: string; tone: Tone; params?: Record<string, string | number> };
}

export function ufScene(s: UnionFindState, o: Opts = {}): Scene {
  const pos = forest(s);
  // Union by rank keeps every tree at most `rank` levels deep, so the array sits just below the deepest one.
  const depth = Math.max(1, ...[...pos.values()].map((p) => Math.round((p.y - TOP) / LEVEL)));
  const ARR_Y = TOP + depth * LEVEL + 74;
  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];
  for (let i = 0; i < N; i++) {
    const p = pos.get(i)!;
    const tone = o.tones?.[i] ?? "idle";
    const isRoot = s.parent[i] === i;
    nodes.push({ id: `n${i}`, label: String(i), x: p.x, y: p.y, tone, shape: "circle", width: 40, height: 40, ...(isRoot && s.rank[i]! > 0 ? { sub: `r${s.rank[i]}`, subPos: "above" as const } : {}) });
    nodes.push({ id: `a${i}`, label: String(s.parent[i]), x: LEFT + i * SLOT, y: ARR_Y, tone, shape: "box", width: 40, height: 32, sub: String(i), subPos: "below" });
    // The arrow is the stored pointer: child → parent.
    if (!isRoot) edges.push({ id: `p${i}`, from: `n${i}`, to: `n${s.parent[i]}`, tone: o.edgeTones?.[i] ?? "idle" });
  }
  const pointers: ScenePointer[] = [];
  if (o.x != null) pointers.push({ id: "x", term: "x", target: `n${o.x}`, tone: "active", side: "top" });
  if (o.root != null) pointers.push({ id: "root", term: "root", target: `n${o.root}`, tone: "success", side: "top" });
  const cells: MemoryCell[] = Array.from({ length: N }, (_, i) => ({ address: 0x2000 + i * 4, nodeId: `a${i}`, label: String(s.parent[i]), tone: o.tones?.[i] ?? "idle" }));
  return {
    width: W,
    height: ARR_Y + 58,
    nodes,
    edges,
    pointers,
    memory: { layout: "contiguous", stride: 4, cells },
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------

/**
 * Walks from x up to its root, then points every node on the path straight at
 * the root (path compression). Records each hop and each rewrite.
 */
function find(
  rec: Recorder,
  s: UnionFindState,
  x: number,
  tones: Record<number, Tone>,
  prediction?: Prediction,
): { state: UnionFindState; root: number; compressed: number } {
  const path: number[] = [];
  let cur = x;
  tones[cur] = "active";
  rec.snap(ufScene(s, { tones, x: cur }), "start", msg("uf.start", { x }), prediction);
  while (s.parent[cur] !== cur) {
    rec.read();
    rec.compare();
    path.push(cur);
    const up = s.parent[cur]!;
    tones[cur] = "compare";
    tones[up] = "active";
    rec.snap(ufScene(s, { tones, x: up, edgeTones: { [cur]: "active" } }), "up", msg("uf.up", { from: cur, to: up }));
    cur = up;
  }
  rec.compare();
  const root = cur;
  tones[root] = "success";
  rec.snap(ufScene(s, { tones, root }), "root", msg("uf.root", { x, root, hops: path.length }));
  let state = s;
  let compressed = 0;
  for (const v of path) {
    if (state.parent[v] === root) continue;
    const parent = [...state.parent];
    parent[v] = root;
    state = { parent, rank: state.rank };
    compressed++;
    rec.write();
    rec.snap(ufScene(state, { tones, root, edgeTones: { [v]: "success" } }), "compress", msg("uf.compress", { v, root }));
  }
  return { state, root, compressed };
}

const parseElement = (raw: unknown): number | null => {
  const n = Number(String(raw ?? "").trim());
  return Number.isInteger(n) && n >= 0 && n < N ? n : null;
};

const parsePair = (raw: unknown): [number, number] | null => {
  const parts = String(raw ?? "")
    .trim()
    .split(/[\s,;-]+/)
    .filter(Boolean);
  if (parts.length !== 2) return null;
  const a = parseElement(parts[0]);
  const b = parseElement(parts[1]);
  return a === null || b === null ? null : [a, b];
};

function invalid(s: UnionFindState, key: string, raw: unknown): OperationResult<UnionFindState> {
  const rec = createRecorder();
  const params = { raw: String(raw ?? ""), max: N - 1 };
  rec.snap(ufScene(s, { note: { key, tone: "danger", params } }), null, msg(key, params));
  return { state: s, steps: rec.steps, outcome: "invalid" };
}

function findOp(s: UnionFindState, raw: unknown): OperationResult<UnionFindState> {
  const x = parseElement(raw);
  if (x === null) return invalid(s, "uf.badElement", raw);
  const rec = createRecorder();
  const actual = rootOf(s.parent, x);
  const roots = [...new Set(groupsOf(s).map((g) => rootOf(s.parent, g[0]!)))];
  const pool = [actual, ...roots.filter((r) => r !== actual)].slice(0, 4).sort((a, b) => a - b);
  const prediction: Prediction | undefined =
    actual !== x && pool.length > 1
      ? { question: msg("uf.predict.root", { x }), choices: pool.map(String), answer: pool.indexOf(actual), explain: msg("uf.predict.root.explain", { x, root: actual }) }
      : undefined;
  const { state, root, compressed } = find(rec, s, x, {}, prediction);
  rec.snap(ufScene(state, { tones: { [x]: "active", [root]: "success" }, root }), "done", msg(compressed ? "uf.found.compressed" : "uf.found", { x, root, n: compressed }));
  return { state, steps: rec.steps, outcome: compressed ? "compressed" : "found" };
}

function unionOp(s: UnionFindState, raw: unknown): OperationResult<UnionFindState> {
  const pair = parsePair(raw);
  if (!pair) return invalid(s, "uf.badPair", raw);
  const [a, b] = pair;
  const rec = createRecorder();
  const ra0 = rootOf(s.parent, a);
  const rb0 = rootOf(s.parent, b);
  // Predict only when the ranks differ: a tie is settled by convention, not by insight.
  const prediction: Prediction | undefined =
    ra0 !== rb0 && s.rank[ra0] !== s.rank[rb0]
      ? {
          question: msg("uf.predict.union", { a, b }),
          choices: [String(Math.min(ra0, rb0)), String(Math.max(ra0, rb0))],
          answer: (s.rank[ra0]! > s.rank[rb0]! ? ra0 : rb0) === Math.min(ra0, rb0) ? 0 : 1,
          explain: msg("uf.predict.union.explain", { root: s.rank[ra0]! > s.rank[rb0]! ? ra0 : rb0 }),
        }
      : undefined;
  const first = find(rec, s, a, {}, prediction);
  const second = find(rec, first.state, b, { [first.root]: "success" });
  let state = second.state;
  const ra = first.root;
  const rb = second.root;
  rec.compare();
  if (ra === rb) {
    rec.snap(ufScene(state, { tones: { [ra]: "success", [a]: "compare", [b]: "compare" }, root: ra }), "same", msg("uf.same", { a, b, root: ra }));
    return { state, steps: rec.steps, outcome: "same" };
  }
  const parent = [...state.parent];
  const rank = [...state.rank];
  rec.read();
  rec.read();
  let top = ra;
  let under = rb;
  let key = "uf.attach";
  if (rank[ra]! < rank[rb]!) {
    top = rb;
    under = ra;
  } else if (rank[ra] === rank[rb]) {
    rank[ra] = rank[ra]! + 1;
    key = "uf.tie";
  }
  parent[under] = top;
  rec.write();
  state = { parent, rank };
  rec.snap(ufScene(state, { tones: { [top]: "success", [under]: "compare" }, root: top, edgeTones: { [under]: "success" } }), "link", msg(key, { top, under, rank: rank[top]! }));
  const size = groupsOf(state).find((g) => g.includes(top))!.length;
  rec.snap(ufScene(state, { tones: { [top]: "success" }, root: top }), "done", msg("uf.merged", { a, b, size, groups: groupsOf(state).length }));
  return { state, steps: rec.steps, outcome: "union" };
}

function connectedOp(s: UnionFindState, raw: unknown): OperationResult<UnionFindState> {
  const pair = parsePair(raw);
  if (!pair) return invalid(s, "uf.badPair", raw);
  const [a, b] = pair;
  const rec = createRecorder();
  const together = rootOf(s.parent, a) === rootOf(s.parent, b);
  const prediction: Prediction = { question: msg("uf.predict.connected", { a, b }), choices: ["✓", "✗"], answer: together ? 0 : 1, explain: msg("uf.predict.connected.explain") };
  const first = find(rec, s, a, {}, prediction);
  const second = find(rec, first.state, b, { [first.root]: "success" });
  rec.compare();
  const same = first.root === second.root;
  const tones: Record<number, Tone> = same ? { [first.root]: "success", [a]: "success", [b]: "success" } : { [first.root]: "danger", [second.root]: "danger" };
  rec.snap(ufScene(second.state, { tones }), "done", msg(same ? "uf.connected" : "uf.apart", { a, b, ra: first.root, rb: second.root }));
  return { state: second.state, steps: rec.steps, outcome: same ? "connected" : "apart" };
}

function resetOp(): OperationResult<UnionFindState> {
  const rec = createRecorder();
  const s = fresh();
  for (let i = 0; i < N; i++) rec.write();
  rec.snap(ufScene(s), "init", msg("uf.reset", { n: N }));
  return { state: s, steps: rec.steps, outcome: "reset" };
}

const pair = { kind: "pair", min: 0, max: N - 1 } as const;

export const unionFindOperations: readonly OperationDef<UnionFindState>[] = [
  {
    id: "union",
    label: { en: "Union", fr: "Union" },
    input: pair,
    complexity: { best: "O(1)", average: "O(1)", worst: "O(log n)", amortized: "O(1)" },
    run: (s, a) => unionOp(s, a),
  },
  {
    id: "find",
    label: { en: "Find", fr: "Find" },
    input: { kind: "number", min: 0, max: N - 1 },
    complexity: { best: "O(1)", average: "O(1)", worst: "O(log n)", amortized: "O(1)" },
    run: (s, a) => findOp(s, a),
  },
  {
    id: "connected",
    label: { en: "Connected?", fr: "Connectés ?" },
    input: pair,
    complexity: { best: "O(1)", average: "O(1)", worst: "O(log n)", amortized: "O(1)" },
    run: (s, a) => connectedOp(s, a),
  },
  {
    id: "reset",
    label: { en: "Split all", fr: "Tout séparer" },
    input: { kind: "none" },
    complexity: { best: "O(n)", average: "O(n)", worst: "O(n)" },
    run: () => resetOp(),
  },
];
