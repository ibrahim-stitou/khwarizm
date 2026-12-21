import { createRecorder, msg } from "@/engine/recorder";
import type { MemoryCell, OperationDef, OperationResult, Scene, SceneNode, ScenePointer, Tone } from "@/engine/types";

/**
 * Array-backed stack with a growable buffer. We deliberately start tiny (capacity 4)
 * so learners *see* the doubling reallocation and understand amortized O(1).
 */
export interface StackItem {
  readonly id: string;
  readonly value: number;
}

export interface StackState {
  readonly items: readonly StackItem[];
  readonly capacity: number;
  /** Buffer generation: bumps on every reallocation (new base address). */
  readonly generation: number;
  readonly nextId: number;
}

export const INITIAL_CAPACITY = 4;
export const MAX_SIZE = 12;
const STRIDE = 4;

export function createStack(seed: readonly number[]): StackState {
  const values = seed.slice(0, MAX_SIZE);
  let capacity = INITIAL_CAPACITY;
  let generation = 0;
  while (capacity < values.length) {
    capacity *= 2;
    generation += 1;
  }
  return {
    items: values.map((value, i) => ({ id: `n${i}`, value })),
    capacity,
    generation,
    nextId: values.length,
  };
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

const W = 380;
const ROW = 40;
const BOX_W = 120;
const BOX_H = 32;
const CENTER_X = W / 2;
const OLD_X = 100;
const NEW_X = 280;

const heightFor = (capacity: number) => 60 + Math.max(8, capacity) * ROW;
const slotY = (i: number, capacity: number) => heightFor(capacity) - 36 - i * ROW;
const baseOf = (generation: number) => 0x1000 + generation * 0x0400;
export const hex = (n: number) => `0x${n.toString(16).padStart(4, "0")}`;

interface SceneOpts {
  readonly tones?: Readonly<Record<string, Tone>>;
  /** Override where `top` points (index), e.g. before the increment happens. */
  readonly topIndex?: number;
  readonly topTone?: Tone;
  readonly note?: { readonly key: string; readonly tone: Tone; readonly params?: Record<string, string | number> };
}

function slots(prefix: string, capacity: number, x: number, tone: Tone = "ghost"): SceneNode[] {
  return Array.from({ length: capacity }, (_, i) => ({
    id: `${prefix}-${i}`,
    label: "",
    x,
    y: slotY(i, capacity),
    tone,
    shape: "box" as const,
    width: BOX_W + 10,
    height: BOX_H + 6,
  }));
}

function itemNode(item: StackItem, i: number, capacity: number, generation: number, x: number, tone: Tone): SceneNode {
  return {
    id: item.id,
    label: String(item.value),
    x,
    y: slotY(i, capacity),
    tone,
    shape: "box",
    width: BOX_W,
    height: BOX_H,
    sub: hex(baseOf(generation) + i * STRIDE),
  };
}

function memoryCells(items: readonly StackItem[], capacity: number, generation: number, tones: Readonly<Record<string, Tone>>): MemoryCell[] {
  return Array.from({ length: capacity }, (_, i) => {
    const item = items[i];
    return {
      address: baseOf(generation) + i * STRIDE,
      nodeId: item?.id ?? null,
      label: item ? String(item.value) : "",
      tone: item ? (tones[item.id] ?? "idle") : "ghost",
    };
  });
}

export function stackScene(s: StackState, o: SceneOpts = {}): Scene {
  const tones = o.tones ?? {};
  const topIndex = o.topIndex ?? s.items.length - 1;
  const target = s.items[topIndex];
  const top: ScenePointer = {
    id: "top",
    term: "top",
    target: target?.id ?? null,
    tone: o.topTone ?? "active",
    side: "right",
    fallback: { x: CENTER_X + BOX_W / 2, y: slotY(0, s.capacity) + ROW },
  };
  return {
    width: W,
    height: heightFor(s.capacity),
    nodes: [
      ...slots(`slot-g${s.generation}`, s.capacity, CENTER_X),
      ...s.items.map((it, i) => itemNode(it, i, s.capacity, s.generation, CENTER_X, tones[it.id] ?? "idle")),
    ],
    edges: [],
    pointers: [top],
    memory: { layout: "contiguous", stride: STRIDE, cells: memoryCells(s.items, s.capacity, s.generation, tones) },
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

/** Mid-reallocation: old buffer on the left, new (2x) buffer on the right. */
function resizeScene(s: StackState, newCap: number, moved: number, phase: "copy" | "free", active?: string): Scene {
  const newGen = s.generation + 1;
  const oldTone: Tone = phase === "free" ? "danger" : "ghost";
  const nodes: SceneNode[] = [
    ...slots(`slot-g${s.generation}`, s.capacity, OLD_X, oldTone).map((n) => ({ ...n, y: slotY(Number(n.id.split("-").pop()), newCap) })),
    ...slots(`slot-g${newGen}`, newCap, NEW_X),
    ...s.items.map((it, i) =>
      i < moved
        ? itemNode(it, i, newCap, newGen, NEW_X, it.id === active ? "active" : "success")
        : // Old block: no address label, the `top` pointer lives on its left side.
          { ...itemNode(it, i, newCap, s.generation, OLD_X, phase === "free" ? "danger" : "idle"), sub: undefined },
    ),
  ];
  const lastOld = s.items[s.items.length - 1];
  return {
    width: W,
    height: heightFor(newCap),
    nodes,
    edges: [],
    pointers: [
      {
        id: "top",
        term: "top",
        target: lastOld?.id ?? null,
        tone: "compare",
        side: moved >= s.items.length ? "right" : "left",
      },
    ],
    memory: {
      layout: "contiguous",
      stride: STRIDE,
      cells: memoryCells(s.items.slice(0, moved), newCap, newGen, active ? { [active]: "active" } : {}),
    },
  };
}

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------

function push(s: StackState, value: number): OperationResult<StackState> {
  const rec = createRecorder();
  const size = s.items.length;
  const top = s.items[size - 1];

  rec.read();
  rec.compare();
  if (size >= MAX_SIZE) {
    rec.snap(
      stackScene(s, { topTone: "danger", note: { key: "push.limit", tone: "danger", params: { max: MAX_SIZE } } }),
      "check",
      msg("push.limit", { max: MAX_SIZE }),
    );
    return { state: s, steps: rec.steps, outcome: "limit" };
  }
  rec.snap(
    stackScene(s, { tones: top ? { [top.id]: "compare" } : {}, topTone: "compare" }),
    "check",
    msg(size === s.capacity ? "push.full" : "push.check", { size, cap: s.capacity }),
  );

  let state = s;
  let resized = false;
  if (size === s.capacity) {
    resized = true;
    const newCap = s.capacity * 2;
    rec.allocate();
    rec.snap(resizeScene(s, newCap, 0, "copy"), "grow", msg("push.grow", { cap: s.capacity, newCap }));
    s.items.forEach((it, i) => {
      rec.read();
      rec.write();
      rec.snap(resizeScene(s, newCap, i + 1, "copy", it.id), "copy", msg("push.copy", { value: it.value, i }));
    });
    rec.snap(resizeScene(s, newCap, size, "free"), "free", msg("push.free"));
    state = { ...s, capacity: newCap, generation: s.generation + 1 };
  }

  const item: StackItem = { id: `n${state.nextId}`, value };
  const next: StackState = { ...state, items: [...state.items, item], nextId: state.nextId + 1 };
  rec.write();
  rec.snap(
    stackScene(next, { tones: { [item.id]: "active" }, topIndex: size - 1 }),
    "write",
    msg("push.write", { value, i: size }),
  );
  rec.write();
  rec.snap(stackScene(next, { tones: { [item.id]: "success" }, topTone: "success" }), "inc", msg("push.done", { value }));

  return { state: next, steps: rec.steps, outcome: resized ? "resized" : "pushed" };
}

function pop(s: StackState): OperationResult<StackState> {
  const rec = createRecorder();
  const size = s.items.length;
  const top = s.items[size - 1];

  rec.compare();
  if (!top) {
    rec.snap(
      stackScene(s, { topTone: "danger", note: { key: "pop.underflow", tone: "danger" } }),
      "empty",
      msg("pop.underflow"),
    );
    return { state: s, steps: rec.steps, outcome: "underflow" };
  }

  // Predict mode: which value comes out? (classic LIFO misconception: the bottom one)
  const candidates = [...new Set([top.value, s.items[0]?.value ?? top.value, s.items[Math.floor(size / 2)]?.value ?? top.value])].sort(
    (a, b) => a - b,
  );
  const prediction =
    candidates.length > 1
      ? {
          question: msg("pop.predict"),
          choices: candidates.map(String),
          answer: candidates.indexOf(top.value),
          explain: msg("pop.predict.explain", { value: top.value }),
        }
      : undefined;

  rec.snap(stackScene(s, { tones: { [top.id]: "compare" }, topTone: "compare" }), "empty", msg("pop.check", { size }), prediction);
  rec.read();
  rec.snap(stackScene(s, { tones: { [top.id]: "active" } }), "read", msg("pop.read", { value: top.value }));
  rec.write();
  rec.snap(stackScene(s, { tones: { [top.id]: "danger" }, topIndex: size - 2 }), "dec", msg("pop.dec", { i: size - 2 }));
  const next: StackState = { ...s, items: s.items.slice(0, -1) };
  rec.snap(stackScene(next, { topTone: "success" }), "ret", msg("pop.done", { value: top.value }));
  return { state: next, steps: rec.steps, outcome: "popped" };
}

function peek(s: StackState): OperationResult<StackState> {
  const rec = createRecorder();
  const top = s.items[s.items.length - 1];
  rec.compare();
  if (!top) {
    rec.snap(stackScene(s, { topTone: "danger", note: { key: "peek.empty", tone: "danger" } }), "empty", msg("peek.empty"));
    return { state: s, steps: rec.steps, outcome: "empty" };
  }
  rec.snap(stackScene(s, { tones: { [top.id]: "compare" }, topTone: "compare" }), "empty", msg("pop.check", { size: s.items.length }));
  rec.read();
  rec.snap(stackScene(s, { tones: { [top.id]: "success" }, topTone: "success" }), "read", msg("peek.done", { value: top.value }));
  return { state: s, steps: rec.steps, outcome: "peeked" };
}

export const stackOperations: readonly OperationDef<StackState>[] = [
  {
    id: "push",
    label: { en: "Push", fr: "Empiler" },
    input: { kind: "number", min: 0, max: 99 },
    complexity: { best: "O(1)", average: "O(1)", worst: "O(n)", amortized: "O(1)" },
    run: (s, arg) => push(s, typeof arg === "number" ? arg : Number(arg ?? 0)),
  },
  {
    id: "pop",
    label: { en: "Pop", fr: "Dépiler" },
    input: { kind: "none" },
    complexity: { best: "O(1)", average: "O(1)", worst: "O(1)" },
    run: (s) => pop(s),
  },
  {
    id: "peek",
    label: { en: "Peek", fr: "Sommet" },
    input: { kind: "none" },
    complexity: { best: "O(1)", average: "O(1)", worst: "O(1)" },
    run: (s) => peek(s),
  },
];
