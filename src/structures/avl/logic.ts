import { binaryTreeScene, clone, layoutBinaryTree, type BinaryNode } from "@/engine/helpers";
import { createRecorder, msg } from "@/engine/recorder";
import type { OperationDef, OperationResult, Scene, ScenePointer, Tone } from "@/engine/types";

export interface ANode extends BinaryNode {
  left: ANode | null;
  right: ANode | null;
  height: number;
}

export interface AvlState {
  root: ANode | null;
  seq: number;
  /** Rotation kinds performed so far (for missions). */
  rotations: string[];
}

export const MAX_NODES = 15;
const W = 640;

const h = (n: ANode | null) => (n ? n.height : 0);
export const bf = (n: ANode) => h(n.left) - h(n.right);
const fix = (n: ANode) => {
  n.height = 1 + Math.max(h(n.left), h(n.right));
};

function rotateRight(y: ANode): ANode {
  const x = y.left!;
  y.left = x.right;
  x.right = y;
  fix(y);
  fix(x);
  return x;
}
function rotateLeft(x: ANode): ANode {
  const y = x.right!;
  x.right = y.left;
  y.left = x;
  fix(x);
  fix(y);
  return y;
}

export type Case = "LL" | "RR" | "LR" | "RL";
export const caseOf = (n: ANode): Case | null => {
  const b = bf(n);
  if (b > 1) return bf(n.left!) >= 0 ? "LL" : "LR";
  if (b < -1) return bf(n.right!) <= 0 ? "RR" : "RL";
  return null;
};

function rebalance(n: ANode, c: Case): ANode {
  if (c === "LL") return rotateRight(n);
  if (c === "RR") return rotateLeft(n);
  if (c === "LR") {
    n.left = rotateLeft(n.left!);
    return rotateRight(n);
  }
  n.right = rotateRight(n.right!);
  return rotateLeft(n);
}

function rawInsert(n: ANode | null, value: number, s: AvlState): ANode {
  if (!n) return { id: `v${s.seq++}`, value, left: null, right: null, height: 1 };
  if (value < n.value) n.left = rawInsert(n.left, value, s);
  else if (value > n.value) n.right = rawInsert(n.right, value, s);
  else return n;
  fix(n);
  const c = caseOf(n);
  return c ? rebalance(n, c) : n;
}

export function createAvl(seed: readonly number[]): AvlState {
  const s: AvlState = { root: null, seq: 0, rotations: [] };
  for (const v of seed.slice(0, MAX_NODES)) s.root = rawInsert(s.root, v, s);
  return s;
}

export const countAvl = (n: ANode | null): number => (n ? 1 + countAvl(n.left) + countAvl(n.right) : 0);
export const isBalanced = (n: ANode | null): boolean => !n || (Math.abs(bf(n)) <= 1 && isBalanced(n.left) && isBalanced(n.right));

interface Opts {
  tones?: Record<string, Tone>;
  cur?: { id: string | null; tone: Tone } | null;
  note?: { key: string; tone: Tone; params?: Record<string, string | number> };
}

export function avlScene(s: AvlState, o: Opts = {}): Scene {
  const { positions, height } = layoutBinaryTree(s.root, { width: W });
  const tones: Record<string, Tone> = { ...(o.tones ?? {}) };
  const walk = (n: ANode | null) => {
    if (!n) return;
    if (Math.abs(bf(n)) > 1 && !tones[n.id]) tones[n.id] = "danger";
    walk(n.left);
    walk(n.right);
  };
  walk(s.root);
  const { nodes, edges } = binaryTreeScene(s.root, positions, tones, (n: ANode) => {
    const b = bf(n);
    return `${b > 0 ? "+" : ""}${b}`;
  });
  const pointers: ScenePointer[] = [{ id: "root", term: "root", target: s.root?.id ?? null, tone: "active", side: "top", fallback: { x: W / 2, y: 50 } }];
  if (o.cur) pointers.push({ id: "cur", term: "cur", target: o.cur.id, tone: o.cur.tone, side: "right", fallback: { x: W / 2, y: height - 40 } });
  return {
    width: W,
    height: Math.max(300, height),
    nodes,
    edges,
    pointers,
    panels: [
      {
        id: "stats",
        title: "panel.stats",
        kind: "table",
        items: [
          { id: "n", label: "n", sub: String(countAvl(s.root)), tone: "idle" },
          { id: "height", label: "height", sub: String(h(s.root)), tone: "idle" },
          { id: "log", label: "⌈log₂(n+1)⌉", sub: String(Math.ceil(Math.log2(countAvl(s.root) + 1))), tone: "success" },
        ],
      },
    ],
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

function insert(s0: AvlState, value: number): OperationResult<AvlState> {
  const s = clone(s0);
  const rec = createRecorder();
  if (countAvl(s.root) >= MAX_NODES) {
    rec.snap(avlScene(s, { note: { key: "avl.limit", tone: "danger", params: { max: MAX_NODES } } }), null, msg("avl.limit", { max: MAX_NODES }));
    return { state: s0, steps: rec.steps, outcome: "limit" };
  }
  // 1. plain BST descent
  const path: { node: ANode; dir: "left" | "right" }[] = [];
  let cur = s.root;
  const trail: Record<string, Tone> = {};
  while (cur) {
    rec.read();
    rec.compare();
    if (value === cur.value) {
      rec.snap(avlScene(s, { tones: { ...trail, [cur.id]: "danger" }, cur: { id: cur.id, tone: "danger" } }), "descend", msg("avl.dup", { value }));
      return { state: s0, steps: rec.steps, outcome: "duplicate" };
    }
    const dir = value < cur.value ? "left" : "right";
    rec.snap(avlScene(s, { tones: { ...trail, [cur.id]: "compare" }, cur: { id: cur.id, tone: "compare" } }), "descend", msg(dir === "left" ? "avl.left" : "avl.right", { value, a: cur.value }));
    trail[cur.id] = "active";
    path.push({ node: cur, dir });
    cur = cur[dir];
  }
  const node: ANode = { id: `v${s.seq++}`, value, left: null, right: null, height: 1 };
  rec.allocate();
  rec.write();
  const last = path[path.length - 1];
  if (!last) s.root = node;
  else last.node[last.dir] = node;
  // heights of ancestors are stale until we walk back up; show it as "attached"
  rec.snap(avlScene(s, { tones: { ...trail, [node.id]: "success" } }), "attach", msg("avl.attach", { value }));
  // 2. walk back up, fixing heights and rotating if needed
  let outcome = "inserted";
  for (let i = path.length - 1; i >= 0; i--) {
    const { node: n } = path[i]!;
    fix(n);
    rec.write();
    const c = caseOf(n);
    if (!c) {
      rec.snap(avlScene(s, { tones: { [n.id]: "compare", [node.id]: "success" }, cur: { id: n.id, tone: "compare" } }), "height", msg("avl.ok", { a: n.value, b: bf(n) }));
      continue;
    }
    const cases: Case[] = ["LL", "LR", "RL", "RR"];
    rec.snap(avlScene(s, { tones: { [n.id]: "danger", [node.id]: "active" }, cur: { id: n.id, tone: "danger" } }), "check", msg("avl.unbalanced", { a: n.value, b: bf(n) }), {
      question: msg("avl.predict", { a: n.value }),
      choices: cases,
      answer: cases.indexOf(c),
      explain: msg(`avl.case.${c}`),
    });
    const parent = path[i - 1];
    if (c === "LR" || c === "RL") {
      const child = c === "LR" ? n.left! : n.right!;
      rec.snap(avlScene(s, { tones: { [n.id]: "danger", [child.id]: "compare" }, cur: { id: child.id, tone: "compare" } }), "rotate", msg(`avl.first.${c}`, { a: child.value }));
      if (c === "LR") n.left = rotateLeft(n.left!);
      else n.right = rotateRight(n.right!);
      rec.write(3);
      rec.snap(avlScene(s, { tones: { [n.id]: "danger" }, cur: { id: n.id, tone: "danger" } }), "rotate", msg("avl.nowStraight", { kind: c === "LR" ? "LL" : "RR" }));
    }
    const top = c === "LL" || c === "LR" ? rotateRight(n) : rotateLeft(n);
    rec.write(3);
    if (!parent) s.root = top;
    else parent.node[parent.dir] = top;
    rec.write();
    s.rotations.push(c);
    rec.snap(avlScene(s, { tones: { [top.id]: "success", [n.id]: "active" }, cur: { id: top.id, tone: "success" } }), "rotate", msg(c === "LL" || c === "LR" ? "avl.rotR" : "avl.rotL", { a: n.value, b: top.value }));
    outcome = `rotated-${c}`;
    // after one rotation on insert, the tree is balanced again: heights above are unchanged
    for (let j = i - 1; j >= 0; j--) fix(path[j]!.node);
    break;
  }
  rec.snap(avlScene(s), "done", msg(outcome === "inserted" ? "avl.doneNoRot" : "avl.done", { value }));
  return { state: s, steps: rec.steps, outcome };
}

function search(s: AvlState, value: number): OperationResult<AvlState> {
  const rec = createRecorder();
  let cur = s.root;
  const trail: Record<string, Tone> = {};
  let k = 0;
  while (cur) {
    rec.read();
    rec.compare();
    k++;
    if (cur.value === value) {
      rec.snap(avlScene(s, { tones: { ...trail, [cur.id]: "success" }, cur: { id: cur.id, tone: "success" } }), "found", msg("avl.found", { value, k }));
      return { state: s, steps: rec.steps, outcome: "found" };
    }
    rec.snap(avlScene(s, { tones: { ...trail, [cur.id]: "compare" }, cur: { id: cur.id, tone: "compare" } }), "descend", msg(value < cur.value ? "avl.left" : "avl.right", { value, a: cur.value }));
    trail[cur.id] = "active";
    cur = value < cur.value ? cur.left : cur.right;
  }
  rec.snap(avlScene(s, { tones: trail }), "missing", msg("avl.missing", { value, k }));
  return { state: s, steps: rec.steps, outcome: "missing" };
}

export const avlOperations: readonly OperationDef<AvlState>[] = [
  { id: "insert", label: { en: "Insert", fr: "Insérer" }, input: { kind: "number", min: 0, max: 99 }, complexity: { best: "O(log n)", average: "O(log n)", worst: "O(log n)" }, run: (s, a) => insert(s, Number(a ?? 0)) },
  { id: "search", label: { en: "Search", fr: "Chercher" }, input: { kind: "number", min: 0, max: 99 }, complexity: { best: "O(1)", average: "O(log n)", worst: "O(log n)" }, run: (s, a) => search(s, Number(a ?? 0)) },
];
