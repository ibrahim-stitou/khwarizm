import { createRecorder, msg, type Recorder } from "@/engine/recorder";
import type { OperationDef, OperationResult, Prediction, Scene, SceneNode, ScenePointer, Tone } from "@/engine/types";

/**
 * Sorting lab: the "structure" is a plain array drawn as bars, and every
 * operation is a sorting algorithm. Items keep their id while they move, so a
 * swap is literally two bars trading places on screen.
 */
export interface SortItem {
  readonly id: string;
  readonly value: number;
}

export interface SortState {
  items: SortItem[];
  /** How many times the learner shuffled: seeds the next shuffle. */
  shuffles: number;
  /** Counters of the last sort, so missions can talk about comparisons precisely. */
  last: SortStats | null;
}

export interface SortStats {
  readonly op: string;
  readonly n: number;
  readonly comparisons: number;
  readonly writes: number;
}

export const MAX_ITEMS = 10;
const W = 600;
const GAP = 54;
const BAR_W = 40;
const BASE = 230;
/** Baseline of the helper row merge sort copies into. */
const AUX_BASE = 450;
const barH = (v: number) => 26 + v * 1.5;

export function createSort(seed: readonly number[]): SortState {
  return { items: seed.slice(0, MAX_ITEMS).map((value, i) => ({ id: `s${i}`, value })), shuffles: 0, last: null };
}

interface Pin {
  readonly term: string;
  readonly at: string;
  readonly tone: Tone;
}

interface Opts {
  tones?: Readonly<Record<string, Tone>>;
  /** Merge sort's helper row (null = empty slot). */
  aux?: readonly (SortItem | null)[];
  pins?: readonly Pin[];
  note?: { key: string; tone: Tone; params?: Record<string, string | number> };
}

export function sortScene(row: readonly (SortItem | null)[], o: Opts = {}): Scene {
  const n = row.length;
  const x0 = W / 2 - (GAP * (n - 1)) / 2;
  const tones = o.tones ?? {};
  const nodes: SceneNode[] = [];
  const bar = (it: SortItem, i: number, base: number, sub: boolean): SceneNode => ({
    id: it.id,
    label: String(it.value),
    x: x0 + i * GAP,
    y: base - barH(it.value) / 2,
    tone: tones[it.id] ?? "idle",
    shape: "box",
    width: BAR_W,
    height: barH(it.value),
    ...(sub ? { sub: `[${i}]`, subPos: "below" as const } : {}),
  });
  row.forEach((it, i) => {
    if (it) nodes.push(bar(it, i, BASE, true));
    else nodes.push({ id: `hole-${i}`, label: "", x: x0 + i * GAP, y: BASE - 20, tone: "ghost", shape: "box", width: BAR_W, height: 40, sub: `[${i}]`, subPos: "below" });
  });
  o.aux?.forEach((it, i) => {
    if (it) nodes.push(bar(it, i, AUX_BASE, false));
  });
  const pointers: ScenePointer[] = (o.pins ?? []).map((p, k) => ({ id: `pin-${p.term}-${k}`, term: p.term, target: p.at, tone: p.tone, side: "top" }));
  return {
    width: W,
    height: o.aux ? AUX_BASE + 30 : BASE + 40,
    nodes,
    edges: [],
    pointers,
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

// ---------------------------------------------------------------------------
// Shared plumbing
// ---------------------------------------------------------------------------

/** Mutable run context: the working array plus the ids already in final position. */
class Run {
  readonly rec: Recorder = createRecorder();
  readonly done = new Set<string>();
  writes = 0;
  comparisons = 0;
  constructor(public a: SortItem[]) {}

  compare(): void {
    this.rec.compare();
    this.comparisons += 1;
  }
  write(n = 1): void {
    this.rec.write(n);
    this.writes += n;
  }
  tones(extra: Record<string, Tone> = {}): Record<string, Tone> {
    const t: Record<string, Tone> = {};
    for (const id of this.done) t[id] = "success";
    return { ...t, ...extra };
  }
  swap(i: number, j: number): void {
    const x = this.a[i]!;
    this.a[i] = this.a[j]!;
    this.a[j] = x;
    this.write(2);
  }
  snap(line: string, key: string, params: Record<string, string | number>, o: Opts = {}, prediction?: Prediction): void {
    this.rec.snap(sortScene(this.a, { ...o, tones: this.tones(o.tones as Record<string, Tone> | undefined) }), line, msg(key, params), prediction);
  }
  stats(op: string): SortStats {
    return { op, n: this.a.length, comparisons: this.comparisons, writes: this.writes };
  }
  finish(state: SortState, op: string, key: string, outcome = "sorted"): OperationResult<SortState> {
    for (const it of this.a) this.done.add(it.id);
    this.snap("done", key, { c: this.comparisons, w: this.writes });
    return { state: { ...state, items: this.a, last: this.stats(op) }, steps: this.rec.steps, outcome };
  }
}

const v = (it: SortItem | null | undefined) => it?.value ?? 0;

/** Up to four distinct numeric choices, sorted, with the answer's index. */
function choices(answer: number, others: readonly number[]): { choices: string[]; answer: number } | null {
  const list = [...new Set([answer, ...others])].slice(0, 4).sort((x, y) => x - y);
  return list.length > 1 ? { choices: list.map(String), answer: list.indexOf(answer) } : null;
}

function predict(question: string, params: Record<string, string | number>, c: ReturnType<typeof choices>, explain: string): Prediction | undefined {
  return c ? { question: msg(question, params), choices: c.choices, answer: c.answer, explain: msg(explain, params) } : undefined;
}

function trivial(s: SortState, op: string): OperationResult<SortState> | null {
  if (s.items.length > 1) return null;
  const rec = createRecorder();
  rec.snap(sortScene(s.items, { tones: Object.fromEntries(s.items.map((it) => [it.id, "success" as Tone])) }), "done", msg("sort.trivial"));
  return { state: { ...s, last: { op, n: s.items.length, comparisons: 0, writes: 0 } }, steps: rec.steps, outcome: "sorted" };
}

export const inversions = (values: readonly number[]): number => {
  let k = 0;
  for (let i = 0; i < values.length; i++) for (let j = i + 1; j < values.length; j++) if (values[i]! > values[j]!) k++;
  return k;
};

// ---------------------------------------------------------------------------
// The algorithms
// ---------------------------------------------------------------------------

function bubble(s: SortState): OperationResult<SortState> {
  const t = trivial(s, "bubble");
  if (t) return t;
  const r = new Run([...s.items]);
  const n = r.a.length;
  const values = r.a.map((x) => x.value);
  const max = Math.max(...values);
  r.snap("pass", "bubble.intro", { n }, {}, predict("bubble.predict", { max }, choices(max, [Math.min(...values), values[0]!, values[n - 1]!]), "bubble.predict.explain"));
  for (let pass = 0; pass < n - 1; pass++) {
    let swapped = false;
    for (let j = 0; j < n - 1 - pass; j++) {
      const [x, y] = [r.a[j]!, r.a[j + 1]!];
      r.compare();
      const pins: Pin[] = [{ term: "j", at: x.id, tone: "compare" }];
      r.snap("compare", x.value > y.value ? "bubble.bigger" : "bubble.fine", { a: x.value, b: y.value }, { tones: { [x.id]: "compare", [y.id]: "compare" }, pins });
      if (x.value > y.value) {
        r.swap(j, j + 1);
        swapped = true;
        r.snap("swap", "sort.swap", { a: x.value, b: y.value }, { tones: { [x.id]: "active", [y.id]: "active" } });
      }
    }
    const last = r.a[n - 1 - pass]!;
    r.done.add(last.id);
    if (!swapped) {
      r.snap("early", "bubble.early", { pass: pass + 1 });
      return r.finish(s, "bubble", "bubble.done");
    }
    r.snap("pass", "bubble.pass", { value: last.value, pass: pass + 1 });
  }
  return r.finish(s, "bubble", "bubble.done");
}

function insertion(s: SortState): OperationResult<SortState> {
  const t = trivial(s, "insertion");
  if (t) return t;
  const r = new Run([...s.items]);
  const n = r.a.length;
  const inv = inversions(r.a.map((x) => x.value));
  r.snap("key", "insertion.intro", { n }, { tones: { [r.a[0]!.id]: "success" } }, predict("insertion.predict", { inv }, choices(inv, [0, n - 1, (n * (n - 1)) / 2]), "insertion.predict.explain"));
  for (let i = 1; i < n; i++) {
    const key = r.a[i]!;
    const sortedPart = Object.fromEntries(r.a.slice(0, i).map((x) => [x.id, "success" as Tone]));
    r.snap("key", "insertion.key", { value: key.value, i }, { tones: { ...sortedPart, [key.id]: "active" }, pins: [{ term: "key", at: key.id, tone: "active" }] });
    let j = i - 1;
    let moved = 0;
    while (j >= 0) {
      const left = r.a[j]!;
      r.compare();
      if (left.value <= key.value) {
        r.snap("compare", "insertion.stop", { a: left.value, value: key.value }, { tones: { ...sortedPart, [left.id]: "compare", [key.id]: "active" } });
        break;
      }
      r.snap("compare", "insertion.bigger", { a: left.value, value: key.value }, { tones: { ...sortedPart, [left.id]: "compare", [key.id]: "active" } });
      // Shift `left` one slot right; the key slides into the hole it leaves.
      r.a[j + 1] = left;
      r.a[j] = key;
      r.write();
      moved += 1;
      r.snap("shift", "insertion.shift", { a: left.value, from: j, to: j + 1 }, { tones: { ...sortedPart, [left.id]: "compare", [key.id]: "active" } });
      j -= 1;
    }
    if (moved > 0) r.write();
    r.snap("place", moved > 0 ? "insertion.place" : "insertion.stay", { value: key.value, i: j + 1, moved }, { tones: Object.fromEntries(r.a.slice(0, i + 1).map((x) => [x.id, "success" as Tone])) });
  }
  return r.finish(s, "insertion", "insertion.done");
}

function selection(s: SortState): OperationResult<SortState> {
  const t = trivial(s, "selection");
  if (t) return t;
  const r = new Run([...s.items]);
  const n = r.a.length;
  const values = r.a.map((x) => x.value);
  const min = Math.min(...values);
  r.snap("scan", "selection.intro", { n }, {}, predict("selection.predict", { min }, choices(min, [values[0]!, values[n - 1]!, Math.max(...values)]), "selection.predict.explain"));
  for (let i = 0; i < n - 1; i++) {
    let m = i;
    r.snap("scan", "selection.start", { i, value: r.a[i]!.value }, { tones: { [r.a[i]!.id]: "active" }, pins: [{ term: "min", at: r.a[i]!.id, tone: "active" }] });
    for (let j = i + 1; j < n; j++) {
      const [cand, best] = [r.a[j]!, r.a[m]!];
      r.compare();
      const smaller = cand.value < best.value;
      if (smaller) m = j;
      r.snap("compare", smaller ? "selection.newMin" : "selection.notMin", { a: cand.value, b: best.value }, {
        tones: { [best.id]: smaller ? "idle" : "active", [cand.id]: smaller ? "active" : "compare" },
        pins: [{ term: "min", at: r.a[m]!.id, tone: "active" }],
      });
    }
    const chosen = r.a[m]!;
    if (m !== i) {
      const other = r.a[i]!;
      r.swap(i, m);
      r.done.add(chosen.id);
      r.snap("swap", "selection.swap", { value: chosen.value, i, other: other.value }, { tones: { [other.id]: "compare" } });
    } else {
      r.done.add(chosen.id);
      r.snap("swap", "selection.inPlace", { value: chosen.value, i });
    }
  }
  return r.finish(s, "selection", "selection.done");
}

function merge(s: SortState): OperationResult<SortState> {
  const t = trivial(s, "merge");
  if (t) return t;
  const r = new Run([...s.items]);
  const n = r.a.length;
  const levels = Math.ceil(Math.log2(n));
  const empty = () => Array.from({ length: n }, () => null as SortItem | null);
  const row: (SortItem | null)[] = [...r.a];
  const snap = (line: string, key: string, params: Record<string, string | number>, aux: (SortItem | null)[], extra: Record<string, Tone> = {}, prediction?: Prediction) =>
    r.rec.snap(sortScene(row, { aux, tones: extra }), line, msg(key, params), prediction);
  snap("split", "merge.intro", { n, levels }, empty(), {}, predict("merge.predict", { n, levels }, choices(levels, [n - 1, Math.ceil(n / 2), levels + 1]), "merge.predict.explain"));

  const sortRange = (lo: number, hi: number) => {
    if (hi - lo <= 1) return;
    const mid = Math.floor((lo + hi) / 2);
    const range = Object.fromEntries(row.slice(lo, hi).flatMap((x) => (x ? [[x.id, "compare" as Tone]] : [])));
    snap("split", "merge.split", { lo, hi: hi - 1, mid: mid - 1 }, empty(), range);
    sortRange(lo, mid);
    sortRange(mid, hi);
    // Copy both halves down into the helper row, then write them back in order.
    const aux = empty();
    for (let k = lo; k < hi; k++) {
      aux[k] = row[k]!;
      row[k] = null;
    }
    r.rec.allocate(hi - lo);
    snap("copy", "merge.copy", { lo, hi: hi - 1 }, [...aux]);
    let i = lo;
    let j = mid;
    let k = lo;
    while (i < mid && j < hi) {
      const [x, y] = [aux[i]!, aux[j]!];
      r.compare();
      const takeLeft = x.value <= y.value;
      snap("compare", takeLeft ? "merge.takeLeft" : "merge.takeRight", { a: x.value, b: y.value }, [...aux], { [x.id]: "compare", [y.id]: "compare" });
      const pick = takeLeft ? x : y;
      row[k] = pick;
      aux[takeLeft ? i : j] = null;
      r.write();
      snap("write", "merge.write", { value: pick.value, k }, [...aux], { [pick.id]: "active" });
      if (takeLeft) i++;
      else j++;
      k++;
    }
    while (i < mid || j < hi) {
      const from = i < mid ? i++ : j++;
      const pick = aux[from]!;
      row[k] = pick;
      aux[from] = null;
      r.write();
      snap("rest", "merge.rest", { value: pick.value, k }, [...aux], { [pick.id]: "active" });
      k++;
    }
    const merged = Object.fromEntries(row.slice(lo, hi).flatMap((x) => (x ? [[x.id, "success" as Tone]] : [])));
    snap("write", "merge.merged", { lo, hi: hi - 1 }, empty(), merged);
  };
  sortRange(0, n);
  r.a = row as SortItem[];
  for (const it of r.a) r.done.add(it.id);
  r.rec.snap(sortScene(r.a, { aux: empty(), tones: r.tones() }), "done", msg("merge.done", { c: r.comparisons, w: r.writes }));
  return { state: { ...s, items: r.a, last: r.stats("merge") }, steps: r.rec.steps, outcome: "sorted" };
}

function quick(s: SortState): OperationResult<SortState> {
  const t = trivial(s, "quick");
  if (t) return t;
  const r = new Run([...s.items]);
  const n = r.a.length;
  const first = r.a[n - 1]!;
  const firstIndex = r.a.filter((x) => x.value < first.value).length;
  r.snap("pivot", "quick.intro", { n }, {}, predict("quick.predict", { pivot: first.value, index: firstIndex }, choices(firstIndex, [0, n - 1, Math.floor(n / 2)]), "quick.predict.explain"));
  let lopsided = n >= 3;
  const part = (lo: number, hi: number) => {
    if (lo > hi) return;
    if (lo === hi) {
      r.done.add(r.a[lo]!.id);
      return;
    }
    const pivot = r.a[hi]!;
    r.snap("pivot", "quick.pivot", { pivot: pivot.value, lo, hi }, { tones: { [pivot.id]: "active" }, pins: [{ term: "pivot", at: pivot.id, tone: "active" }] });
    let i = lo;
    for (let j = lo; j < hi; j++) {
      const x = r.a[j]!;
      r.compare();
      const small = x.value < pivot.value;
      r.snap("compare", small ? "quick.small" : "quick.big", { a: x.value, pivot: pivot.value }, {
        tones: { [x.id]: "compare", [pivot.id]: "active" },
        pins: [
          { term: "pivot", at: pivot.id, tone: "active" },
          { term: "j", at: x.id, tone: "compare" },
        ],
      });
      if (small) {
        if (i !== j) {
          const other = r.a[i]!;
          r.swap(i, j);
          r.snap("swap", "sort.swap", { a: other.value, b: x.value }, { tones: { [x.id]: "active", [other.id]: "active", [pivot.id]: "active" } });
        }
        i++;
      }
    }
    if (i !== hi) r.swap(i, hi);
    r.done.add(pivot.id);
    if (hi - lo >= 1 && i !== lo && i !== hi) lopsided = false;
    r.snap("place", "quick.place", { pivot: pivot.value, i, left: i - lo, right: hi - i }, { tones: { [pivot.id]: "success" } });
    part(lo, i - 1);
    part(i + 1, hi);
  };
  part(0, n - 1);
  return r.finish(s, "quick", lopsided ? "quick.doneBad" : "quick.done", lopsided ? "lopsided" : "sorted");
}

function heapSort(s: SortState): OperationResult<SortState> {
  const t = trivial(s, "heapSort");
  if (t) return t;
  const r = new Run([...s.items]);
  const n = r.a.length;
  const max = Math.max(...r.a.map((x) => x.value));
  r.snap("build", "heap.intro", { n }, {}, predict("heap.predict", { max }, choices(max, [r.a[0]!.value, Math.min(...r.a.map((x) => x.value)), r.a[n - 1]!.value]), "heap.predict.explain"));
  const sift = (start: number, size: number) => {
    let i = start;
    for (;;) {
      const l = 2 * i + 1;
      const rr = l + 1;
      let big = i;
      if (l < size) {
        r.compare();
        if (v(r.a[l]) > v(r.a[big])) big = l;
      }
      if (rr < size) {
        r.compare();
        if (v(r.a[rr]) > v(r.a[big])) big = rr;
      }
      if (l >= size) return;
      const parent = r.a[i]!;
      const kids = [l, rr].filter((k) => k < size).map((k) => r.a[k]!);
      r.snap("compare", big === i ? "heap.ok" : "heap.child", { p: parent.value, c: v(r.a[big]) }, {
        tones: { [parent.id]: "active", ...Object.fromEntries(kids.map((k) => [k.id, "compare" as Tone])) },
        pins: [{ term: "i", at: parent.id, tone: "active" }],
      });
      if (big === i) return;
      const child = r.a[big]!;
      r.swap(i, big);
      r.snap("swap", "sort.swap", { a: parent.value, b: child.value }, { tones: { [parent.id]: "active", [child.id]: "active" } });
      i = big;
    }
  };
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) sift(i, n);
  r.snap("build", "heap.built", { max: r.a[0]!.value }, { tones: { [r.a[0]!.id]: "active" } });
  for (let end = n - 1; end > 0; end--) {
    const top = r.a[0]!;
    r.swap(0, end);
    r.done.add(top.id);
    r.snap("extract", "heap.extract", { value: top.value, end }, { tones: { [r.a[0]!.id]: "compare" } });
    sift(0, end);
  }
  return r.finish(s, "heapSort", "heap.done");
}

/** Deterministic shuffle so deep links replay exactly the same bars. */
function shuffle(s: SortState): OperationResult<SortState> {
  const rec = createRecorder();
  const n = s.items.length;
  let seed = s.shuffles * 7919 + n * 31 + 17;
  const next = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0), seed / 2 ** 32);
  let a = [...s.items];
  for (let attempt = 0; attempt < 5; attempt++) {
    a = [...s.items];
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    if (n < 2 || a.some((x, i) => x.id !== s.items[i]!.id)) break;
  }
  rec.snap(sortScene(s.items, { tones: Object.fromEntries(s.items.map((x) => [x.id, "compare" as Tone])) }), "swap", msg("shuffle.start", { n }));
  rec.write(n);
  rec.snap(sortScene(a), "swap", msg("shuffle.done", { inv: inversions(a.map((x) => x.value)) }));
  return { state: { items: a, shuffles: s.shuffles + 1, last: null }, steps: rec.steps, outcome: "shuffled" };
}

function reverse(s: SortState): OperationResult<SortState> {
  const rec = createRecorder();
  const a = [...s.items];
  for (let i = 0, j = a.length - 1; i < j; i++, j--) {
    [a[i], a[j]] = [a[j]!, a[i]!];
    rec.write(2);
    rec.snap(sortScene(a, { tones: { [a[i]!.id]: "active", [a[j]!.id]: "active" } }), "swap", msg("reverse.swap", { a: a[j]!.value, b: a[i]!.value }));
  }
  rec.snap(sortScene(a), "done", msg("reverse.done", { inv: inversions(a.map((x) => x.value)) }));
  return { state: { ...s, items: a, last: null }, steps: rec.steps, outcome: "reversed" };
}

const none = { kind: "none" } as const;

export const SORT_OPS = ["bubble", "insertion", "selection", "merge", "quick", "heapSort"] as const;

export const sortOperations: readonly OperationDef<SortState>[] = [
  { id: "bubble", label: { en: "Bubble sort", fr: "Tri à bulles" }, input: none, complexity: { best: "O(n)", average: "O(n²)", worst: "O(n²)" }, run: (st) => bubble(st) },
  { id: "insertion", label: { en: "Insertion sort", fr: "Tri par insertion" }, input: none, complexity: { best: "O(n)", average: "O(n²)", worst: "O(n²)" }, run: (st) => insertion(st) },
  { id: "selection", label: { en: "Selection sort", fr: "Tri par sélection" }, input: none, complexity: { best: "O(n²)", average: "O(n²)", worst: "O(n²)" }, run: (st) => selection(st) },
  { id: "merge", label: { en: "Merge sort", fr: "Tri fusion" }, input: none, complexity: { best: "O(n log n)", average: "O(n log n)", worst: "O(n log n)" }, run: (st) => merge(st) },
  { id: "quick", label: { en: "Quicksort", fr: "Tri rapide" }, input: none, complexity: { best: "O(n log n)", average: "O(n log n)", worst: "O(n²)" }, run: (st) => quick(st) },
  { id: "heapSort", label: { en: "Heap sort", fr: "Tri par tas" }, input: none, complexity: { best: "O(n log n)", average: "O(n log n)", worst: "O(n log n)" }, run: (st) => heapSort(st) },
  { id: "shuffle", label: { en: "Shuffle", fr: "Mélanger" }, input: none, complexity: { best: "O(n)", average: "O(n)", worst: "O(n)" }, run: (st) => shuffle(st) },
  { id: "reverse", label: { en: "Reverse", fr: "Inverser" }, input: none, complexity: { best: "O(n)", average: "O(n)", worst: "O(n)" }, run: (st) => reverse(st) },
];
