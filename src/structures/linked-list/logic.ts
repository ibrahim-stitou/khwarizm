import { clone, heapAddress, hex } from "@/engine/helpers";
import { createRecorder, msg } from "@/engine/recorder";
import type { OperationDef, OperationResult, Prediction, Scene, SceneEdge, SceneNode, ScenePointer, Tone } from "@/engine/types";

export interface LNode {
  id: string;
  value: number;
  next: string | null;
  addr: number;
}

export interface ListState {
  nodes: Record<string, LNode>;
  head: string | null;
  seq: number;
}

export const MAX_SIZE = 8;
const GAP = 96;
const X0 = 70;
const Y = 130;
const H = 250;

export function createList(seed: readonly number[]): ListState {
  const values = seed.slice(0, MAX_SIZE);
  const nodes: Record<string, LNode> = {};
  values.forEach((value, i) => {
    nodes[`n${i}`] = { id: `n${i}`, value, next: i + 1 < values.length ? `n${i + 1}` : null, addr: heapAddress(i) };
  });
  return { nodes, head: values.length ? "n0" : null, seq: values.length };
}

export function order(s: ListState): LNode[] {
  const out: LNode[] = [];
  const seen = new Set<string>();
  let cur = s.head;
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const n = s.nodes[cur];
    if (!n) break;
    out.push(n);
    cur = n.next;
  }
  return out;
}

export const listValues = (s: ListState) => order(s).map((n) => n.value);

type Ptr = { term: string; target: string | null; tone: Tone; side?: ScenePointer["side"] };

interface Opts {
  tones?: Record<string, Tone>;
  edgeTones?: Record<string, Tone>;
  /** Fixed left→right layout (by node id). Defaults to the list order. */
  layout?: string[];
  /** Node drawn above the row (freshly allocated, not linked yet). */
  floating?: string | null;
  pointers?: Ptr[];
  hideHead?: boolean;
  note?: { key: string; tone: Tone; params?: Record<string, string | number> };
}

export function listScene(s: ListState, o: Opts = {}): Scene {
  const tones = o.tones ?? {};
  const edgeTones = o.edgeTones ?? {};
  const layout = (o.layout ?? order(s).map((n) => n.id)).filter((id) => s.nodes[id] && id !== o.floating);
  const pos = new Map<string, { x: number; y: number }>();
  layout.forEach((id, i) => pos.set(id, { x: X0 + i * GAP, y: Y }));
  if (o.floating && s.nodes[o.floating]) pos.set(o.floating, { x: X0 + Math.max(0, layout.length - 0.5) * GAP, y: Y - 80 });
  // nodes that exist but are neither laid out nor floating (unlinked, about to be freed)
  Object.keys(s.nodes).forEach((id) => {
    if (!pos.has(id)) pos.set(id, { x: X0 + layout.length * GAP, y: Y + 70 });
  });
  const nullX = X0 + Math.max(layout.length, 1) * GAP - (layout.length ? 0 : GAP);
  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];
  for (const [id, p] of pos) {
    const n = s.nodes[id]!;
    nodes.push({ id, label: String(n.value), x: p.x, y: p.y, tone: tones[id] ?? "idle", shape: "box", width: 58, height: 40, sub: hex(n.addr), subPos: "below" });
  }
  nodes.push({ id: "null", label: "∅", x: nullX, y: Y, tone: "ghost", shape: "circle", width: 30, height: 30 });
  for (const n of Object.values(s.nodes)) {
    const to = n.next ?? (pos.get(n.id)?.y === Y && layout[layout.length - 1] === n.id ? "null" : null);
    if (!to) continue;
    const id = `${n.id}->${to}`;
    edges.push({ id, from: n.id, to, tone: edgeTones[n.id] ?? "idle", ...(to === "null" ? { dashed: true } : {}) });
  }
  const pointers: ScenePointer[] = [];
  if (!o.hideHead) pointers.push({ id: "head", term: "head", target: s.head, tone: "active", side: "top", fallback: { x: X0, y: Y } });
  for (const p of o.pointers ?? [])
    pointers.push({ id: p.term, term: p.term, target: p.target, tone: p.tone, side: p.side ?? "bottom", fallback: { x: nullX, y: Y } });
  const all = Object.values(s.nodes).sort((a, b) => a.addr - b.addr);
  return {
    width: Math.max(560, X0 + (layout.length + 1) * GAP),
    height: H,
    nodes,
    edges,
    pointers,
    memory: {
      layout: "scattered",
      stride: 16,
      cells: all.map((n) => ({ address: n.addr, nodeId: n.id, label: String(n.value), tone: tones[n.id] ?? "idle" })),
    },
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

function alloc(s: ListState, value: number): LNode {
  const id = `n${s.seq}`;
  const node: LNode = { id, value, next: null, addr: heapAddress(s.seq) };
  s.seq += 1;
  s.nodes[id] = node;
  return node;
}

function insertHead(s0: ListState, value: number): OperationResult<ListState> {
  const s = clone(s0);
  const rec = createRecorder();
  if (order(s).length >= MAX_SIZE) {
    rec.snap(listScene(s, { note: { key: "ll.limit", tone: "danger", params: { max: MAX_SIZE } } }), null, msg("ll.limit", { max: MAX_SIZE }));
    return { state: s0, steps: rec.steps, outcome: "limit" };
  }
  const layout = order(s).map((n) => n.id);
  const node = alloc(s, value);
  rec.allocate();
  rec.snap(listScene(s, { layout, floating: node.id, tones: { [node.id]: "active" } }), "alloc", msg("ll.alloc", { value, addr: hex(node.addr) }));
  node.next = s.head;
  rec.write();
  rec.snap(listScene(s, { layout, floating: node.id, tones: { [node.id]: "active" }, edgeTones: { [node.id]: "active" } }), "link", msg("insertHead.link", { value }));
  s.head = node.id;
  rec.write();
  rec.snap(listScene(s, { tones: { [node.id]: "success" } }), "head", msg("insertHead.done", { value }));
  return { state: s, steps: rec.steps, outcome: "inserted" };
}

function insertTail(s0: ListState, value: number): OperationResult<ListState> {
  const s = clone(s0);
  const rec = createRecorder();
  const list = order(s);
  if (list.length >= MAX_SIZE) {
    rec.snap(listScene(s, { note: { key: "ll.limit", tone: "danger", params: { max: MAX_SIZE } } }), null, msg("ll.limit", { max: MAX_SIZE }));
    return { state: s0, steps: rec.steps, outcome: "limit" };
  }
  if (!list.length) return insertHead(s0, value);
  const layout = list.map((n) => n.id);
  for (let i = 0; i < list.length; i++) {
    const cur = list[i]!;
    rec.read();
    rec.compare();
    const last = cur.next === null;
    rec.snap(
      listScene(s, { layout, tones: { [cur.id]: last ? "success" : "compare" }, pointers: [{ term: "cur", target: cur.id, tone: last ? "success" : "compare" }] }),
      "walk",
      msg(last ? "insertTail.last" : "insertTail.walk", { value: cur.value, hops: i }),
    );
  }
  const tail = list[list.length - 1]!;
  const node = alloc(s, value);
  rec.allocate();
  rec.snap(listScene(s, { layout, floating: node.id, tones: { [node.id]: "active" }, pointers: [{ term: "cur", target: tail.id, tone: "success" }] }), "alloc", msg("ll.alloc", { value, addr: hex(node.addr) }));
  s.nodes[tail.id]!.next = node.id;
  rec.write();
  rec.snap(listScene(s, { tones: { [node.id]: "success" }, edgeTones: { [tail.id]: "active" } }), "link", msg("insertTail.done", { value, n: list.length }));
  return { state: s, steps: rec.steps, outcome: "appended" };
}

function remove(s0: ListState, value: number): OperationResult<ListState> {
  const s = clone(s0);
  const rec = createRecorder();
  const list = order(s);
  const layout = list.map((n) => n.id);
  let prev: LNode | null = null;
  for (const cur of list) {
    rec.read();
    rec.compare();
    const ptrs: Ptr[] = [
      { term: "cur", target: cur.id, tone: "compare" },
      ...(prev ? [{ term: "prev", target: prev.id, tone: "idle" as Tone }] : []),
    ];
    if (cur.value === value) {
      rec.snap(listScene(s, { layout, tones: { [cur.id]: "danger" }, pointers: ptrs.map((p) => (p.term === "cur" ? { ...p, tone: "danger" } : p)) }), "compare", msg("delete.found", { value }));
      if (prev) {
        s.nodes[prev.id]!.next = cur.next;
        rec.write();
        rec.snap(listScene(s, { layout, tones: { [cur.id]: "danger" }, edgeTones: { [prev.id]: "active" }, pointers: ptrs }), "bypass", msg("delete.bypass", { a: prev.value, value }));
      } else {
        s.head = cur.next;
        rec.write();
        rec.snap(listScene(s, { layout, tones: { [cur.id]: "danger" }, pointers: ptrs }), "bypass", msg("delete.head", { value }));
      }
      delete s.nodes[cur.id];
      rec.snap(listScene(s), "free", msg("delete.done", { value }));
      return { state: s, steps: rec.steps, outcome: "deleted" };
    }
    rec.snap(listScene(s, { layout, tones: { [cur.id]: "compare" }, pointers: ptrs }), "compare", msg("ll.compare", { a: cur.value, value }));
    prev = cur;
  }
  rec.snap(listScene(s, { pointers: [{ term: "cur", target: null, tone: "danger" }], note: { key: "ll.missing", tone: "danger", params: { value } } }), "missing", msg("ll.missing", { value }));
  return { state: s0, steps: rec.steps, outcome: "missing" };
}

function search(s: ListState, value: number): OperationResult<ListState> {
  const rec = createRecorder();
  const list = order(s);
  const idx = list.findIndex((n) => n.value === value);
  const hops = idx === -1 ? list.length : idx + 1;
  const choices = [...new Set([1, hops, list.length, Math.max(1, Math.ceil(list.length / 2))])].sort((a, b) => a - b);
  let first = true;
  for (const [i, cur] of list.entries()) {
    rec.read();
    rec.compare();
    const prediction: Prediction | undefined =
      first && choices.length > 1
        ? { question: msg("search.predict", { value }), choices: choices.map(String), answer: choices.indexOf(hops), explain: msg("search.predict.explain", { hops }) }
        : undefined;
    first = false;
    if (cur.value === value) {
      rec.snap(listScene(s, { tones: { [cur.id]: "success" }, pointers: [{ term: "cur", target: cur.id, tone: "success" }] }), "found", msg("ll.found", { value, k: i + 1 }), prediction);
      return { state: s, steps: rec.steps, outcome: "found" };
    }
    rec.snap(listScene(s, { tones: { [cur.id]: "compare" }, pointers: [{ term: "cur", target: cur.id, tone: "compare" }] }), "compare", msg("ll.compare", { a: cur.value, value }), prediction);
  }
  rec.snap(listScene(s, { pointers: [{ term: "cur", target: null, tone: "danger" }] }), "missing", msg("ll.missing", { value }));
  return { state: s, steps: rec.steps, outcome: "missing" };
}

function reverse(s0: ListState): OperationResult<ListState> {
  const s = clone(s0);
  const rec = createRecorder();
  const list = order(s);
  const layout = list.map((n) => n.id);
  if (list.length < 2) {
    rec.snap(listScene(s), null, msg("reverse.trivial"));
    return { state: s0, steps: rec.steps, outcome: "trivial" };
  }
  const values = list.map((n) => n.value);
  const last = values[values.length - 1]!;
  const choices = [...new Set([values[0]!, last, values[1]!])].sort((a, b) => a - b);
  let prev: string | null = null;
  let cur: string | null = s.head;
  rec.snap(
    listScene(s, { layout, pointers: [{ term: "prev", target: null, tone: "idle" }, { term: "cur", target: cur, tone: "compare" }] }),
    "init",
    msg("reverse.init"),
    { question: msg("reverse.predict"), choices: choices.map(String), answer: choices.indexOf(last), explain: msg("reverse.predict.explain", { value: last }) },
  );
  while (cur) {
    const node: LNode = s.nodes[cur]!;
    const next: string | null = node.next;
    rec.read();
    const ptrs = (tone: Tone): Ptr[] => [
      { term: "prev", target: prev, tone: "idle" },
      { term: "cur", target: cur, tone },
      { term: "next", target: next, tone: "active", side: "top" },
    ];
    rec.snap(listScene(s, { layout, hideHead: true, tones: { [cur]: "compare" }, pointers: ptrs("compare") }), "save", msg("reverse.save", { value: node.value }));
    node.next = prev;
    rec.write();
    rec.snap(listScene(s, { layout, hideHead: true, tones: { [cur]: "active" }, edgeTones: { [cur]: "active" }, pointers: ptrs("active") }), "flip", msg("reverse.flip", { value: node.value }));
    prev = cur;
    cur = next;
  }
  s.head = prev;
  rec.write();
  rec.snap(listScene(s, { tones: { [prev!]: "success" } }), "head", msg("reverse.done", { value: last }));
  return { state: s, steps: rec.steps, outcome: "reversed" };
}

const val = { kind: "number", min: 0, max: 99 } as const;

export const listOperations: readonly OperationDef<ListState>[] = [
  { id: "insertHead", label: { en: "Insert head", fr: "Insérer en tête" }, input: val, complexity: { best: "O(1)", average: "O(1)", worst: "O(1)" }, run: (s, a) => insertHead(s, Number(a ?? 0)) },
  { id: "insertTail", label: { en: "Insert tail", fr: "Insérer en queue" }, input: val, complexity: { best: "O(n)", average: "O(n)", worst: "O(n)" }, run: (s, a) => insertTail(s, Number(a ?? 0)) },
  { id: "delete", label: { en: "Delete", fr: "Supprimer" }, input: val, complexity: { best: "O(1)", average: "O(n)", worst: "O(n)" }, run: (s, a) => remove(s, Number(a ?? 0)) },
  { id: "search", label: { en: "Search", fr: "Chercher" }, input: val, complexity: { best: "O(1)", average: "O(n)", worst: "O(n)" }, run: (s, a) => search(s, Number(a ?? 0)) },
  { id: "reverse", label: { en: "Reverse", fr: "Inverser" }, input: { kind: "none" }, complexity: { best: "O(n)", average: "O(n)", worst: "O(n)" }, run: (s) => reverse(s) },
];
