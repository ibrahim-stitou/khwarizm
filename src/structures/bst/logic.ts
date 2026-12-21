import { binaryTreeScene, clone, layoutBinaryTree, type BinaryNode } from "@/engine/helpers";
import { createRecorder, msg } from "@/engine/recorder";
import type { OperationDef, OperationResult, PanelItem, Prediction, Scene, ScenePointer, Tone } from "@/engine/types";

export interface TNode extends BinaryNode {
  left: TNode | null;
  right: TNode | null;
}

export interface BstState {
  root: TNode | null;
  seq: number;
}

export const MAX_NODES = 15;
const W = 640;

export function bstInsertRaw(s: BstState, value: number): boolean {
  const node: TNode = { id: `t${s.seq}`, value, left: null, right: null };
  if (!s.root) {
    s.root = node;
    s.seq += 1;
    return true;
  }
  let cur = s.root;
  for (;;) {
    if (value === cur.value) return false;
    const dir = value < cur.value ? "left" : "right";
    const next = cur[dir];
    if (!next) {
      cur[dir] = node;
      s.seq += 1;
      return true;
    }
    cur = next;
  }
}

export function createBst(seed: readonly number[]): BstState {
  const s: BstState = { root: null, seq: 0 };
  for (const v of seed.slice(0, MAX_NODES)) bstInsertRaw(s, v);
  return s;
}

export function inorder(n: TNode | null, out: number[] = []): number[] {
  if (!n) return out;
  inorder(n.left, out);
  out.push(n.value);
  inorder(n.right, out);
  return out;
}

export const countNodes = (n: TNode | null): number => (n ? 1 + countNodes(n.left) + countNodes(n.right) : 0);
export const heightOf = (n: TNode | null): number => (n ? 1 + Math.max(heightOf(n.left), heightOf(n.right)) : 0);

interface Opts {
  tones?: Record<string, Tone>;
  cur?: { id: string | null; tone: Tone } | null;
  output?: { title: string; items: PanelItem[]; kind?: "list" | "stack" | "queue" } | null;
  note?: { key: string; tone: Tone; params?: Record<string, string | number> };
}

export function bstScene(s: BstState, o: Opts = {}): Scene {
  const { positions, height } = layoutBinaryTree(s.root, { width: W });
  const { nodes, edges } = binaryTreeScene(s.root, positions, o.tones ?? {});
  const pointers: ScenePointer[] = [];
  pointers.push({ id: "root", term: "root", target: s.root?.id ?? null, tone: "active", side: "top", fallback: { x: W / 2, y: 50 } });
  if (o.cur) pointers.push({ id: "cur", term: "cur", target: o.cur.id, tone: o.cur.tone, side: "right", fallback: { x: W / 2, y: height - 40 } });
  return {
    width: W,
    height: Math.max(300, height),
    nodes,
    edges,
    pointers,
    ...(o.output ? { panels: [{ id: "out", title: o.output.title, kind: o.output.kind ?? "list", items: o.output.items }] } : {}),
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

function insert(s0: BstState, value: number): OperationResult<BstState> {
  const s = clone(s0);
  const rec = createRecorder();
  if (countNodes(s.root) >= MAX_NODES) {
    rec.snap(bstScene(s, { note: { key: "bst.limit", tone: "danger", params: { max: MAX_NODES } } }), null, msg("bst.limit", { max: MAX_NODES }));
    return { state: s0, steps: rec.steps, outcome: "limit" };
  }
  if (!s.root) {
    bstInsertRaw(s, value);
    rec.allocate();
    rec.snap(bstScene(s, { tones: { [s.root!.id]: "success" } }), "attach", msg("insert.root", { value }));
    return { state: s, steps: rec.steps, outcome: "inserted" };
  }
  let cur: TNode = s.root;
  let depth = 0;
  let first = true;
  const path: Record<string, Tone> = {};
  for (;;) {
    rec.read();
    rec.compare();
    let prediction: Prediction | undefined;
    if (first && value !== cur.value) {
      prediction = {
        question: msg("insert.predict", { value, a: cur.value }),
        choices: ["←", "→"],
        answer: value < cur.value ? 0 : 1,
        explain: msg(value < cur.value ? "insert.predict.left" : "insert.predict.right", { value, a: cur.value }),
      };
    }
    first = false;
    if (value === cur.value) {
      rec.snap(bstScene(s, { tones: { ...path, [cur.id]: "danger" }, cur: { id: cur.id, tone: "danger" } }), "compare", msg("bst.dup", { value }));
      return { state: s0, steps: rec.steps, outcome: "duplicate" };
    }
    const dir = value < cur.value ? "left" : "right";
    rec.snap(
      bstScene(s, { tones: { ...path, [cur.id]: "compare" }, cur: { id: cur.id, tone: "compare" } }),
      "compare",
      msg(dir === "left" ? "bst.goLeft" : "bst.goRight", { value, a: cur.value }),
      prediction,
    );
    path[cur.id] = "active";
    depth += 1;
    const next = cur[dir];
    if (!next) {
      const node: TNode = { id: `t${s.seq}`, value, left: null, right: null };
      s.seq += 1;
      cur[dir] = node;
      rec.allocate();
      rec.write();
      rec.snap(bstScene(s, { tones: { ...path, [node.id]: "success" } }), "attach", msg(dir === "left" ? "insert.doneL" : "insert.doneR", { value, depth }));
      return { state: s, steps: rec.steps, outcome: depth >= 4 ? "deep" : "inserted" };
    }
    cur = next;
  }
}

function search(s: BstState, value: number): OperationResult<BstState> {
  const rec = createRecorder();
  let cur = s.root;
  const path: Record<string, Tone> = {};
  let k = 0;
  while (cur) {
    rec.read();
    rec.compare();
    k += 1;
    if (cur.value === value) {
      rec.snap(bstScene(s, { tones: { ...path, [cur.id]: "success" }, cur: { id: cur.id, tone: "success" } }), "found", msg("search.found", { value, k, n: countNodes(s.root) }));
      return { state: s, steps: rec.steps, outcome: "found" };
    }
    const dir = value < cur.value ? "left" : "right";
    rec.snap(bstScene(s, { tones: { ...path, [cur.id]: "compare" }, cur: { id: cur.id, tone: "compare" } }), "compare", msg(dir === "left" ? "bst.goLeft" : "bst.goRight", { value, a: cur.value }));
    path[cur.id] = "active";
    cur = cur[dir];
  }
  rec.snap(bstScene(s, { tones: path, cur: { id: null, tone: "danger" }, note: { key: "search.missing", tone: "danger", params: { value } } }), "missing", msg("search.missing", { value }));
  return { state: s, steps: rec.steps, outcome: "missing" };
}

function remove(s0: BstState, value: number): OperationResult<BstState> {
  const s = clone(s0);
  const rec = createRecorder();
  let parent: TNode | null = null;
  let cur = s.root;
  const path: Record<string, Tone> = {};
  while (cur && cur.value !== value) {
    rec.read();
    rec.compare();
    rec.snap(bstScene(s, { tones: { ...path, [cur.id]: "compare" }, cur: { id: cur.id, tone: "compare" } }), "find", msg(value < cur.value ? "bst.goLeft" : "bst.goRight", { value, a: cur.value }));
    path[cur.id] = "active";
    parent = cur;
    cur = value < cur.value ? cur.left : cur.right;
  }
  if (!cur) {
    rec.snap(bstScene(s, { tones: path, note: { key: "search.missing", tone: "danger", params: { value } } }), "find", msg("search.missing", { value }));
    return { state: s0, steps: rec.steps, outcome: "missing" };
  }
  rec.read();
  rec.compare();
  const target = cur;
  const replaceChild = (p: TNode | null, old: TNode, next: TNode | null) => {
    if (!p) s.root = next;
    else if (p.left === old) p.left = next;
    else p.right = next;
    rec.write();
  };
  if (target.left && target.right) {
    rec.snap(bstScene(s, { tones: { ...path, [target.id]: "danger" }, cur: { id: target.id, tone: "danger" } }), "two", msg("delete.two", { value }));
    let sp: TNode = target;
    let succ: TNode = target.right;
    rec.snap(bstScene(s, { tones: { [target.id]: "danger", [succ.id]: "compare" }, cur: { id: succ.id, tone: "compare" } }), "succ", msg("delete.succRight"));
    while (succ.left) {
      rec.read();
      sp = succ;
      succ = succ.left;
      rec.snap(bstScene(s, { tones: { [target.id]: "danger", [succ.id]: "compare" }, cur: { id: succ.id, tone: "compare" } }), "succ", msg("delete.succLeft", { a: succ.value }));
    }
    const sv = succ.value;
    rec.snap(bstScene(s, { tones: { [target.id]: "danger", [succ.id]: "success" }, cur: { id: succ.id, tone: "success" } }), "copy", msg("delete.succ", { a: sv, value }));
    target.value = sv;
    rec.write();
    if (sp === target) sp.right = succ.right;
    else sp.left = succ.right;
    rec.write();
    rec.snap(bstScene(s, { tones: { [target.id]: "success" } }), "done", msg("delete.copied", { a: sv, value }));
    return { state: s, steps: rec.steps, outcome: "deleted-two" };
  }
  const child = target.left ?? target.right;
  rec.snap(
    bstScene(s, { tones: { ...path, [target.id]: "danger", ...(child ? { [child.id]: "compare" } : {}) }, cur: { id: target.id, tone: "danger" } }),
    child ? "one" : "leaf",
    msg(child ? "delete.one" : "delete.leaf", { value }),
  );
  replaceChild(parent, target, child);
  rec.snap(bstScene(s, { tones: child ? { [child.id]: "success" } : {} }), "done", msg("delete.done", { value }));
  return { state: s, steps: rec.steps, outcome: child ? "deleted-one" : "deleted-leaf" };
}

type Order = "inorder" | "preorder" | "postorder" | "bfs";

function traverse(s: BstState, kind: Order): OperationResult<BstState> {
  const rec = createRecorder();
  const out: { id: string; value: number }[] = [];
  const visited: Record<string, Tone> = {};
  const title = `trav.${kind}`;
  const emit = (n: TNode) => {
    rec.read();
    out.push({ id: n.id, value: n.value });
    visited[n.id] = "success";
    rec.snap(
      bstScene(s, {
        tones: { ...visited, [n.id]: "active" },
        cur: { id: n.id, tone: "active" },
        output: { title, items: out.map((x, i) => ({ id: x.id, label: String(x.value), tone: i === out.length - 1 ? "active" : "success" })) },
      }),
      "visit",
      msg("trav.visit", { value: n.value }),
    );
  };
  const enter = (n: TNode) =>
    rec.snap(bstScene(s, { tones: { ...visited, [n.id]: "compare" }, cur: { id: n.id, tone: "compare" }, output: { title, items: out.map((x) => ({ id: x.id, label: String(x.value), tone: "success" as Tone })) } }), "recurse", msg("trav.enter", { value: n.value }));
  if (!s.root) {
    rec.snap(bstScene(s), null, msg("trav.empty"));
    return { state: s, steps: rec.steps, outcome: "empty" };
  }
  const first = kind === "inorder" ? inorder(s.root) : null;
  rec.snap(
    bstScene(s, { output: { title, items: [] } }),
    null,
    msg(`trav.${kind}.intro`),
    first && first.length > 1
      ? (() => {
          const sorted = [...first].join(", ");
          const pre: number[] = [];
          const walk = (n: TNode | null) => {
            if (!n) return;
            pre.push(n.value);
            walk(n.left);
            walk(n.right);
          };
          walk(s.root);
          const options = [sorted, pre.join(", "), [...first].reverse().join(", ")];
          const uniq = [...new Set(options)].sort();
          return { question: msg("trav.predict"), choices: uniq, answer: uniq.indexOf(sorted), explain: msg("trav.predict.explain") };
        })()
      : undefined,
  );
  if (kind === "bfs") {
    const queue: TNode[] = [s.root];
    while (queue.length) {
      const n = queue.shift()!;
      emit(n);
      for (const c of [n.left, n.right]) if (c) queue.push(c);
    }
  } else {
    const walk = (n: TNode | null) => {
      if (!n) return;
      enter(n);
      if (kind === "preorder") emit(n);
      walk(n.left);
      if (kind === "inorder") emit(n);
      walk(n.right);
      if (kind === "postorder") emit(n);
    };
    walk(s.root);
  }
  rec.snap(
    bstScene(s, { tones: visited, output: { title, items: out.map((x) => ({ id: x.id, label: String(x.value), tone: "success" })) } }),
    "done",
    msg(kind === "inorder" ? "trav.inorder.done" : "trav.done", { n: out.length }),
  );
  return { state: s, steps: rec.steps, outcome: kind };
}

const val = { kind: "number", min: 0, max: 99 } as const;

export const bstOperations: readonly OperationDef<BstState>[] = [
  { id: "insert", label: { en: "Insert", fr: "Insérer" }, input: val, complexity: { best: "O(log n)", average: "O(log n)", worst: "O(n)" }, run: (s, a) => insert(s, Number(a ?? 0)) },
  { id: "search", label: { en: "Search", fr: "Chercher" }, input: val, complexity: { best: "O(1)", average: "O(log n)", worst: "O(n)" }, run: (s, a) => search(s, Number(a ?? 0)) },
  { id: "delete", label: { en: "Delete", fr: "Supprimer" }, input: val, complexity: { best: "O(log n)", average: "O(log n)", worst: "O(n)" }, run: (s, a) => remove(s, Number(a ?? 0)) },
  { id: "inorder", label: { en: "In-order", fr: "Infixe" }, input: { kind: "none" }, complexity: { best: "O(n)", average: "O(n)", worst: "O(n)" }, snippet: "traverse", run: (s) => traverse(s, "inorder") },
  { id: "preorder", label: { en: "Pre-order", fr: "Préfixe" }, input: { kind: "none" }, complexity: { best: "O(n)", average: "O(n)", worst: "O(n)" }, snippet: "traverse", run: (s) => traverse(s, "preorder") },
  { id: "postorder", label: { en: "Post-order", fr: "Postfixe" }, input: { kind: "none" }, complexity: { best: "O(n)", average: "O(n)", worst: "O(n)" }, snippet: "traverse", run: (s) => traverse(s, "postorder") },
  { id: "bfs", label: { en: "Level order", fr: "Par niveaux" }, input: { kind: "none" }, complexity: { best: "O(n)", average: "O(n)", worst: "O(n)" }, snippet: "levelorder", run: (s) => traverse(s, "bfs") },
];
