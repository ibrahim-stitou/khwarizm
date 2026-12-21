import { clone } from "@/engine/helpers";
import { createRecorder, msg } from "@/engine/recorder";
import type { OperationDef, OperationResult, Scene, SceneNode, ScenePointer, Tone } from "@/engine/types";

/**
 * Circular buffer deque. Drawn as a real ring so the `mod capacity` wrap-around is
 * something you *see*, while the memory strip shows the boring linear truth.
 */
export interface QItem {
  readonly id: string;
  readonly value: number;
}

export interface QueueState {
  slots: (QItem | null)[];
  front: number;
  size: number;
  nextId: number;
}

export const CAPACITY = 8;
const BASE = 0x3000;
const W = 440;
const H = 400;
const CX = W / 2;
const CY = H / 2;
const R = 140;

export function createQueue(seed: readonly number[]): QueueState {
  const values = seed.slice(0, CAPACITY);
  const slots: (QItem | null)[] = Array.from({ length: CAPACITY }, (_, i) => {
    const v = values[i];
    return v === undefined ? null : { id: `q${i}`, value: v };
  });
  return { slots, front: 0, size: values.length, nextId: values.length };
}

const slotPos = (i: number) => {
  const a = -Math.PI / 2 + (i / CAPACITY) * Math.PI * 2;
  return { x: CX + R * Math.cos(a), y: CY + R * Math.sin(a) };
};
const outward = (i: number): ScenePointer["side"] => {
  const p = slotPos(i);
  const dx = p.x - CX;
  const dy = p.y - CY;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "bottom" : "top";
};
const inward = (i: number): ScenePointer["side"] =>
  ({ right: "left", left: "right", top: "bottom", bottom: "top" } as const)[outward(i)];

export const rearIndex = (s: QueueState) => (s.front + s.size - 1 + CAPACITY) % CAPACITY;

interface Opts {
  tones?: Record<string, Tone>;
  front?: number;
  rear?: number | null;
  frontTone?: Tone;
  rearTone?: Tone;
  note?: { key: string; tone: Tone; params?: Record<string, string | number> };
}

export function queueScene(s: QueueState, o: Opts = {}): Scene {
  const tones = o.tones ?? {};
  const front = o.front ?? s.front;
  const rear = o.rear === undefined ? (s.size ? rearIndex(s) : null) : o.rear;
  const nodes: SceneNode[] = [];
  for (let i = 0; i < CAPACITY; i++) {
    const p = slotPos(i);
    nodes.push({ id: `slot-${i}`, label: "", x: p.x, y: p.y, tone: "ghost", shape: "box", width: 66, height: 46 });
  }
  s.slots.forEach((it, i) => {
    if (!it) return;
    const p = slotPos(i);
    nodes.push({ id: it.id, label: String(it.value), x: p.x, y: p.y, tone: tones[it.id] ?? "idle", shape: "box", width: 56, height: 36, sub: `[${i}]` });
  });
  const frontItem = s.slots[front];
  const rearItem = rear === null ? null : s.slots[rear];
  const pointers: ScenePointer[] = [
    {
      id: "front",
      term: "front",
      target: frontItem?.id ?? `slot-${front}`,
      tone: o.frontTone ?? "active",
      side: outward(front),
    },
  ];
  if (rear !== null)
    pointers.push({ id: "rear", term: "rear", target: rearItem?.id ?? `slot-${rear}`, tone: o.rearTone ?? "success", side: inward(rear) });
  return {
    width: W,
    height: H,
    nodes,
    edges: [],
    pointers,
    memory: {
      layout: "contiguous",
      stride: 4,
      cells: s.slots.map((it, i) => ({
        address: BASE + i * 4,
        nodeId: it?.id ?? null,
        label: it ? String(it.value) : "",
        tone: it ? (tones[it.id] ?? "idle") : "ghost",
      })),
    },
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

function predictionFor(s: QueueState, answerIdx: number) {
  const values = s.slots.filter((x): x is QItem => x !== null).map((x) => x.value);
  const answer = s.slots[answerIdx]?.value;
  if (answer === undefined) return undefined;
  const choices = [...new Set([answer, ...values])].slice(0, 3).sort((a, b) => a - b);
  if (choices.length < 2) return undefined;
  return { question: msg("dequeue.predict"), choices: choices.map(String), answer: choices.indexOf(answer), explain: msg("dequeue.predict.explain", { value: answer }) };
}

function insert(s0: QueueState, value: number, atFront: boolean): OperationResult<QueueState> {
  const s = clone(s0);
  const rec = createRecorder();
  rec.compare();
  if (s.size === CAPACITY) {
    rec.snap(queueScene(s, { frontTone: "danger", rearTone: "danger", note: { key: "q.full", tone: "danger" } }), "full", msg("q.full"));
    return { state: s0, steps: rec.steps, outcome: "full" };
  }
  rec.snap(queueScene(s, { frontTone: "compare", rearTone: "compare" }), "full", msg("q.room", { size: s.size, cap: CAPACITY }));
  const item: QItem = { id: `q${s.nextId}`, value };
  const oldRear = s.size ? rearIndex(s) : null;
  s.nextId += 1;
  let idx: number;
  let wrapped: boolean;
  if (atFront) {
    idx = (s.front - 1 + CAPACITY) % CAPACITY;
    wrapped = s.front === 0;
    rec.snap(queueScene(s, { frontTone: "compare" }), "index", msg("pushFront.index", { front: s.front, cap: CAPACITY, idx }));
    s.front = idx;
  } else {
    idx = (s.front + s.size) % CAPACITY;
    wrapped = s.front + s.size >= CAPACITY;
    rec.snap(queueScene(s, { rearTone: "compare" }), "index", msg("enqueue.index", { front: s.front, size: s.size, cap: CAPACITY, idx }));
  }
  s.slots[idx] = item;
  rec.write();
  rec.snap(
    queueScene(s, { tones: { [item.id]: "active" }, rear: oldRear ?? idx }),
    "write",
    msg("q.write", { value, idx }),
  );
  s.size += 1;
  rec.write();
  rec.snap(queueScene(s, { tones: { [item.id]: "success" } }), "inc", msg(wrapped ? "q.wrapped" : atFront ? "pushFront.done" : "enqueue.done", { value }));
  return { state: s, steps: rec.steps, outcome: wrapped ? "wrapped" : atFront ? "pushed-front" : "enqueued" };
}

function remove(s0: QueueState, fromBack: boolean): OperationResult<QueueState> {
  const s = clone(s0);
  const rec = createRecorder();
  rec.compare();
  if (s.size === 0) {
    rec.snap(queueScene(s, { frontTone: "danger", note: { key: "q.empty", tone: "danger" } }), "empty", msg("q.empty"));
    return { state: s0, steps: rec.steps, outcome: "empty" };
  }
  const idx = fromBack ? rearIndex(s) : s.front;
  const item = s.slots[idx]!;
  rec.snap(
    queueScene(s, { tones: { [item.id]: "compare" } }),
    "empty",
    msg("q.notEmpty", { size: s.size }),
    fromBack ? undefined : predictionFor(s, idx),
  );
  rec.read();
  rec.snap(queueScene(s, { tones: { [item.id]: "active" } }), "read", msg(fromBack ? "popBack.read" : "dequeue.read", { value: item.value, idx }));
  s.slots[idx] = null;
  s.size -= 1;
  if (!fromBack) s.front = (s.front + 1) % CAPACITY;
  rec.write();
  rec.snap(
    queueScene(s, { frontTone: fromBack ? "active" : "compare", rearTone: fromBack ? "compare" : "success" }),
    "advance",
    msg(fromBack ? "popBack.dec" : "dequeue.advance", { front: s.front, cap: CAPACITY }),
  );
  rec.snap(queueScene(s), "ret", msg("q.ret", { value: item.value }));
  return { state: s, steps: rec.steps, outcome: fromBack ? "popped-back" : "dequeued" };
}

export const queueOperations: readonly OperationDef<QueueState>[] = [
  {
    id: "enqueue",
    label: { en: "Enqueue", fr: "Enfiler" },
    input: { kind: "number", min: 0, max: 99 },
    complexity: { best: "O(1)", average: "O(1)", worst: "O(1)" },
    run: (s, a) => insert(s, Number(a ?? 0), false),
  },
  {
    id: "dequeue",
    label: { en: "Dequeue", fr: "Défiler" },
    input: { kind: "none" },
    complexity: { best: "O(1)", average: "O(1)", worst: "O(1)" },
    run: (s) => remove(s, false),
  },
  {
    id: "pushFront",
    label: { en: "Push front", fr: "Ajout devant" },
    input: { kind: "number", min: 0, max: 99 },
    complexity: { best: "O(1)", average: "O(1)", worst: "O(1)" },
    run: (s, a) => insert(s, Number(a ?? 0), true),
  },
  {
    id: "popBack",
    label: { en: "Pop back", fr: "Retrait arrière" },
    input: { kind: "none" },
    complexity: { best: "O(1)", average: "O(1)", worst: "O(1)" },
    run: (s) => remove(s, true),
  },
];

