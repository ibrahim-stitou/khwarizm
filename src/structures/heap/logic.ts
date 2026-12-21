import { clone } from "@/engine/helpers";
import { createRecorder, msg } from "@/engine/recorder";
import type { OperationDef, OperationResult, Prediction, Scene, SceneEdge, SceneNode, ScenePointer, Tone } from "@/engine/types";

/**
 * Binary min-heap shown twice at once: as the tree we reason about, and as the
 * flat array it really is. Swaps animate in both views because they share ids.
 */
export interface HItem {
  readonly id: string;
  readonly value: number;
}

export interface HeapState {
  items: HItem[];
  seq: number;
}

export const MAX_SIZE = 15;
const W = 640;
const TOP = 44;
const LEVEL = 62;
const ARR_Y = 318;
const CELL = 40;
const BASE = 0x6000;

export const parent = (i: number) => Math.floor((i - 1) / 2);

function rawInsert(s: HeapState, value: number) {
  s.items.push({ id: `h${s.seq++}`, value });
  let i = s.items.length - 1;
  while (i > 0 && s.items[parent(i)]!.value > s.items[i]!.value) {
    const p = parent(i);
    [s.items[p], s.items[i]] = [s.items[i]!, s.items[p]!];
    i = p;
  }
}

export function createHeap(seed: readonly number[]): HeapState {
  const s: HeapState = { items: [], seq: 0 };
  for (const v of seed.slice(0, MAX_SIZE)) rawInsert(s, v);
  return s;
}

export function isHeap(items: readonly HItem[]): boolean {
  return items.every((it, i) => i === 0 || items[parent(i)]!.value <= it.value);
}

const treePos = (i: number) => {
  const depth = Math.floor(Math.log2(i + 1));
  const first = 2 ** depth - 1;
  const slot = i - first;
  return { x: (W * (slot + 0.5)) / 2 ** depth, y: TOP + depth * LEVEL };
};
const arrX = (i: number) => W / 2 - ((MAX_SIZE - 1) * CELL) / 2 + i * CELL;

interface Opts {
  tones?: Record<string, Tone>;
  edgeTones?: Record<string, Tone>;
  cur?: { index: number; tone: Tone } | null;
  note?: { key: string; tone: Tone; params?: Record<string, string | number> };
}

export function heapScene(s: HeapState, o: Opts = {}): Scene {
  const tones = o.tones ?? {};
  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];
  for (let i = 0; i < MAX_SIZE; i++)
    nodes.push({ id: `cell-${i}`, label: "", x: arrX(i), y: ARR_Y, tone: "ghost", shape: "box", width: 34, height: 32, sub: String(i), subPos: "below" });
  s.items.forEach((it, i) => {
    const p = treePos(i);
    const tone = tones[it.id] ?? "idle";
    nodes.push({ id: it.id, label: String(it.value), x: p.x, y: p.y, tone, shape: "circle" });
    nodes.push({ id: `arr-${it.id}`, label: String(it.value), x: arrX(i), y: ARR_Y, tone, shape: "box", width: 32, height: 28 });
    if (i > 0) {
      const par = s.items[parent(i)]!;
      edges.push({ id: `e-${i}`, from: par.id, to: it.id, tone: o.edgeTones?.[`e-${i}`] ?? "idle" });
    }
  });
  const pointers: ScenePointer[] = [];
  if (o.cur && s.items[o.cur.index]) pointers.push({ id: "i", term: "i", target: `arr-${s.items[o.cur.index]!.id}`, tone: o.cur.tone, side: "top" });
  return {
    width: W,
    height: ARR_Y + 40,
    nodes,
    edges,
    pointers,
    memory: {
      layout: "contiguous",
      stride: 4,
      cells: Array.from({ length: MAX_SIZE }, (_, i) => {
        const it = s.items[i];
        return { address: BASE + i * 4, nodeId: it?.id ?? null, label: it ? String(it.value) : "", tone: it ? (tones[it.id] ?? "idle") : ("ghost" as Tone) };
      }),
    },
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

function swaps(items: HItem[], value: number): number {
  const s: HeapState = { items: [...items], seq: 0 };
  s.items.push({ id: "x", value });
  let i = s.items.length - 1;
  let k = 0;
  while (i > 0 && s.items[parent(i)]!.value > value) {
    const p = parent(i);
    [s.items[p], s.items[i]] = [s.items[i]!, s.items[p]!];
    i = p;
    k++;
  }
  return k;
}

function insert(s0: HeapState, value: number): OperationResult<HeapState> {
  const s = clone(s0);
  const rec = createRecorder();
  if (s.items.length >= MAX_SIZE) {
    rec.snap(heapScene(s, { note: { key: "heap.limit", tone: "danger", params: { max: MAX_SIZE } } }), null, msg("heap.limit", { max: MAX_SIZE }));
    return { state: s0, steps: rec.steps, outcome: "limit" };
  }
  const expected = swaps(s.items, value);
  const depth = Math.floor(Math.log2(s.items.length + 1));
  const choices = [...new Set([0, 1, expected, depth])].sort((a, b) => a - b);
  const item = { id: `h${s.seq++}`, value };
  s.items.push(item);
  let i = s.items.length - 1;
  rec.write();
  const prediction: Prediction | undefined =
    choices.length > 1 ? { question: msg("insert.predict", { value }), choices: choices.map(String), answer: choices.indexOf(expected), explain: msg("insert.predict.explain", { k: expected }) } : undefined;
  rec.snap(heapScene(s, { tones: { [item.id]: "active" }, cur: { index: i, tone: "active" } }), "append", msg("insert.append", { value, i }), prediction);
  while (i > 0) {
    const p = parent(i);
    const par = s.items[p]!;
    rec.read(2);
    rec.compare();
    if (par.value <= value) {
      rec.snap(heapScene(s, { tones: { [item.id]: "success", [par.id]: "compare" }, edgeTones: { [`e-${i}`]: "success" }, cur: { index: i, tone: "success" } }), "compare", msg("siftUp.stop", { a: par.value, value }));
      break;
    }
    rec.snap(heapScene(s, { tones: { [item.id]: "active", [par.id]: "danger" }, edgeTones: { [`e-${i}`]: "danger" }, cur: { index: i, tone: "compare" } }), "compare", msg("siftUp.violation", { a: par.value, value, p, i }));
    [s.items[p], s.items[i]] = [s.items[i]!, s.items[p]!];
    rec.write(2);
    rec.snap(heapScene(s, { tones: { [item.id]: "active", [par.id]: "idle" }, cur: { index: p, tone: "active" } }), "swap", msg("siftUp.swap", { value, p }));
    i = p;
  }
  if (i === 0) rec.snap(heapScene(s, { tones: { [item.id]: "success" } }), "done", msg("insert.root", { value }));
  return { state: s, steps: rec.steps, outcome: expected >= 2 ? "bubbled" : "inserted" };
}

function extract(s0: HeapState): OperationResult<HeapState> {
  const s = clone(s0);
  const rec = createRecorder();
  if (!s.items.length) {
    rec.snap(heapScene(s, { note: { key: "heap.empty", tone: "danger" } }), "empty", msg("heap.empty"));
    return { state: s0, steps: rec.steps, outcome: "empty" };
  }
  const top = s.items[0]!;
  const rest = s.items.slice(1).map((x) => x.value);
  const next = rest.length ? Math.min(...rest) : null;
  const pool = [...new Set([next, s.items[1]?.value, s.items[2]?.value, s.items[s.items.length - 1]?.value].filter((v): v is number => v !== undefined && v !== null))].sort((a, b) => a - b);
  rec.read();
  rec.snap(
    heapScene(s, { tones: { [top.id]: "active" }, cur: { index: 0, tone: "active" } }),
    "read",
    msg("extract.read", { value: top.value }),
    next !== null && pool.length > 1 ? { question: msg("extract.predict"), choices: pool.map(String), answer: pool.indexOf(next), explain: msg("extract.predict.explain", { value: next }) } : undefined,
  );
  const last = s.items.pop()!;
  rec.write();
  if (!s.items.length) {
    rec.snap(heapScene(s), "done", msg("extract.last", { value: top.value }));
    return { state: s, steps: rec.steps, outcome: "extracted" };
  }
  s.items[0] = last;
  rec.snap(heapScene(s, { tones: { [last.id]: "compare" }, cur: { index: 0, tone: "compare" } }), "move", msg("extract.move", { value: last.value }));
  let i = 0;
  let swapsDone = 0;
  for (;;) {
    const l = 2 * i + 1;
    const r = 2 * i + 2;
    let m = i;
    if (l < s.items.length) {
      rec.compare();
      if (s.items[l]!.value < s.items[m]!.value) m = l;
    }
    if (r < s.items.length) {
      rec.compare();
      if (s.items[r]!.value < s.items[m]!.value) m = r;
    }
    rec.read(3);
    if (m === i) {
      rec.snap(heapScene(s, { tones: { [last.id]: "success" }, cur: { index: i, tone: "success" } }), "compare", msg(l < s.items.length ? "siftDown.stop" : "siftDown.leaf", { value: last.value }));
      break;
    }
    const child = s.items[m]!;
    rec.snap(heapScene(s, { tones: { [last.id]: "danger", [child.id]: "compare" }, edgeTones: { [`e-${m}`]: "danger" }, cur: { index: i, tone: "compare" } }), "compare", msg("siftDown.pick", { value: last.value, a: child.value }));
    [s.items[i], s.items[m]] = [s.items[m]!, s.items[i]!];
    rec.write(2);
    swapsDone++;
    rec.snap(heapScene(s, { tones: { [last.id]: "active" }, cur: { index: m, tone: "active" } }), "swap", msg("siftDown.swap", { value: last.value, m }));
    i = m;
  }
  rec.snap(heapScene(s, { tones: { [s.items[0]!.id]: "success" } }), "done", msg("extract.done", { value: top.value, min: s.items[0]!.value, k: swapsDone }));
  return { state: s, steps: rec.steps, outcome: "extracted" };
}

function peek(s: HeapState): OperationResult<HeapState> {
  const rec = createRecorder();
  if (!s.items.length) {
    rec.snap(heapScene(s, { note: { key: "heap.empty", tone: "danger" } }), "empty", msg("heap.empty"));
    return { state: s, steps: rec.steps, outcome: "empty" };
  }
  rec.read();
  rec.snap(heapScene(s, { tones: { [s.items[0]!.id]: "success" }, cur: { index: 0, tone: "success" } }), "read", msg("peek.done", { value: s.items[0]!.value }));
  return { state: s, steps: rec.steps, outcome: "peeked" };
}

export const heapOperations: readonly OperationDef<HeapState>[] = [
  { id: "insert", label: { en: "Insert", fr: "Insérer" }, input: { kind: "number", min: 0, max: 99 }, complexity: { best: "O(1)", average: "O(1)", worst: "O(log n)" }, run: (s, a) => insert(s, Number(a ?? 0)) },
  { id: "extract", label: { en: "Extract min", fr: "Extraire min" }, input: { kind: "none" }, complexity: { best: "O(log n)", average: "O(log n)", worst: "O(log n)" }, run: (s) => extract(s) },
  { id: "peek", label: { en: "Peek min", fr: "Voir min" }, input: { kind: "none" }, complexity: { best: "O(1)", average: "O(1)", worst: "O(1)" }, run: (s) => peek(s) },
];
