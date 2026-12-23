import type { LocalizedText } from "@/engine/types";
import { shuffle } from "./review";

/**
 * "Trace it": small puzzles generated from a seed, so there is a fresh one every
 * day and nobody can learn the answers by heart. Each asks the learner to run a
 * few operations in their head, then shows the full trace, step by step.
 */
export type Random = () => number;

export const TRACE_KINDS = ["stack", "queue", "bst", "hash", "heap", "binary-search", "bfs"] as const;
export type TraceKind = (typeof TRACE_KINDS)[number];

export interface TracePuzzle {
  readonly kind: TraceKind;
  /** The lab to revise this with. */
  readonly slug: string;
  readonly prompt: LocalizedText;
  /** The operations, shown as code: the same in every language. */
  readonly ops: readonly string[];
  readonly choices: readonly string[];
  readonly answer: number;
  /** One line per step, shown once the learner has answered. */
  readonly steps: readonly string[];
  readonly explain: LocalizedText;
}

const int = (r: Random, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

function distinct(r: Random, n: number, lo: number, hi: number, avoid: readonly number[] = []): number[] {
  const seen = new Set(avoid);
  const out: number[] = [];
  while (out.length < n) {
    const v = int(r, lo, hi);
    if (!seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

const list = (xs: readonly (number | string)[]) => `[${xs.join(", ")}]`;

/** The answer plus the first three distinct distractors (the most tempting come first), shuffled. */
function withChoices(answer: string, distractors: readonly string[], r: Random) {
  const wrong = [...new Set(distractors)].filter((d) => d !== answer).slice(0, 3);
  if (wrong.length < 3) throw new Error(`not enough distractors for ${answer}`);
  const choices = shuffle([answer, ...wrong], r);
  return { choices, answer: choices.indexOf(answer) };
}

/** Five values in, two out, never from an empty container: shared by stack and queue. */
function pushPop(r: Random) {
  const values = distinct(r, 5, 1, 30);
  const plan: ("in" | "out")[] = [];
  let size = 0;
  let ins = 0;
  let outs = 0;
  while (ins < 5 || outs < 2) {
    const goIn = ins < 5 && (outs >= 2 || size < 2 || r() < 0.6);
    plan.push(goIn ? "in" : "out");
    if (goIn) {
      ins++;
      size++;
    } else {
      outs++;
      size--;
    }
  }
  return { values, plan };
}

function stackPuzzle(r: Random): TracePuzzle {
  const { values, plan } = pushPop(r);
  const stack: number[] = [];
  const popped: number[] = [];
  const ops: string[] = [];
  const steps: string[] = [];
  let next = 0;
  for (const step of plan) {
    if (step === "in") {
      const v = values[next++]!;
      stack.push(v);
      ops.push(`push(${v})`);
    } else {
      popped.push(stack.pop()!);
      ops.push("pop()");
    }
    steps.push(`${ops.at(-1)!.padEnd(9)} → ${list(stack)}`);
  }
  const top = stack.at(-1)!;
  const { choices, answer } = withChoices(String(top), [...popped.reverse(), stack[0]!, ...stack, ...values].map(String), r);
  return {
    kind: "stack",
    slug: "stack",
    prompt: { en: "Run these operations on an empty stack. What is on top at the end?", fr: "Exécutez ces opérations sur une pile vide. Qu'y a-t-il au sommet à la fin ?" },
    ops,
    choices,
    answer,
    steps,
    explain: {
      en: `A stack is LIFO: pop() always removes the most recent push. Bottom to top, what is left is ${list(stack)}, so the top is ${top}.`,
      fr: `Une pile est LIFO : pop() retire toujours le dernier empilé. Du bas vers le haut, il reste ${list(stack)}, donc le sommet est ${top}.`,
    },
  };
}

function queuePuzzle(r: Random): TracePuzzle {
  const { values, plan } = pushPop(r);
  const queue: number[] = [];
  const gone: number[] = [];
  const ops: string[] = [];
  const steps: string[] = [];
  let next = 0;
  for (const step of plan) {
    if (step === "in") {
      const v = values[next++]!;
      queue.push(v);
      ops.push(`enqueue(${v})`);
    } else {
      gone.push(queue.shift()!);
      ops.push("dequeue()");
    }
    steps.push(`${ops.at(-1)!.padEnd(12)} → ${list(queue)}`);
  }
  const front = queue[0]!;
  const { choices, answer } = withChoices(String(front), [queue.at(-1)!, ...gone.reverse(), ...queue, ...values].map(String), r);
  return {
    kind: "queue",
    slug: "queue",
    prompt: { en: "Run these operations on an empty queue. Who is at the front at the end?", fr: "Exécutez ces opérations sur une file vide. Qui est en tête à la fin ?" },
    ops,
    choices,
    answer,
    steps,
    explain: {
      en: `A queue is FIFO: dequeue() always removes the oldest value still inside. Front to back, what is left is ${list(queue)}, so the front is ${front}.`,
      fr: `Une file est FIFO : dequeue() retire toujours la valeur la plus ancienne encore présente. De la tête à la queue, il reste ${list(queue)}, donc la tête est ${front}.`,
    },
  };
}

function heapPuzzle(r: Random): TracePuzzle {
  const values = distinct(r, 6, 1, 60);
  const sorted = [...values].sort((a, b) => a - b);
  const ops = [...values.map((v) => `insert(${v})`), "extractMin()", "extractMin()"];
  const steps = [
    `insert ×6     → min = ${sorted[0]}`,
    `extractMin()  → ${sorted[0]}`,
    `extractMin()  → ${sorted[1]}`,
    `extractMin()  → ${sorted[2]}  ?`,
  ];
  const answerValue = sorted[2]!;
  const { choices, answer } = withChoices(String(answerValue), [sorted[1]!, sorted[3]!, values.at(-1)!, values[2]!, sorted[0]!, sorted[5]!].map(String), r);
  return {
    kind: "heap",
    slug: "heap",
    prompt: { en: "A min-heap receives these operations. What would the next extractMin() return?", fr: "Un tas min reçoit ces opérations. Que renverrait le prochain extractMin() ?" },
    ops,
    choices,
    answer,
    steps,
    explain: {
      en: `Insertion order does not matter: a min-heap always hands back the smallest value still inside. ${sorted[0]} and ${sorted[1]} are already out, so the next one is ${answerValue}.`,
      fr: `L'ordre d'insertion ne compte pas : un tas min rend toujours la plus petite valeur encore présente. ${sorted[0]} et ${sorted[1]} sont déjà sortis, donc le suivant est ${answerValue}.`,
    },
  };
}

interface Node {
  value: number;
  left?: Node;
  right?: Node;
}

function bstPuzzle(r: Random): TracePuzzle {
  for (;;) {
    const root = int(r, 40, 60);
    const values = [root, ...distinct(r, 6, 10, 90, [root])];
    const tree: Node = { value: root };
    const parent = new Map<number, number>();
    const depth = new Map<number, number>([[root, 0]]);
    const children = new Map<number, number[]>();
    for (const v of values.slice(1)) {
      let at = tree;
      let d = 1;
      for (;;) {
        const side = v < at.value ? "left" : "right";
        const child = at[side];
        if (!child) {
          at[side] = { value: v };
          parent.set(v, at.value);
          depth.set(v, d);
          children.set(at.value, [...(children.get(at.value) ?? []), v]);
          break;
        }
        at = child;
        d++;
      }
    }
    // Ask about a node at least two levels down, inserted late enough to need some thought.
    const deep = values.filter((v) => (depth.get(v) ?? 0) >= 2);
    const target = deep.at(-1);
    if (target === undefined) continue;

    const path: number[] = [];
    for (let v: number | undefined = parent.get(target); v !== undefined; v = parent.get(v)) path.unshift(v);
    const steps = path.map((v) => `${target} ${target < v ? "<" : ">"} ${v}  ${target < v ? "↙" : "↘"}`);
    steps.push(`${path.at(-1)} → ${target} ✓`);
    const answerValue = parent.get(target)!;
    const grand = parent.get(answerValue)!;
    const sibling = (children.get(answerValue) ?? []).find((c) => c !== target);
    const { choices, answer } = withChoices(
      String(answerValue),
      [grand, ...(sibling === undefined ? [] : [sibling]), ...(children.get(target) ?? []), ...path, ...values].filter((v) => v !== target).map(String),
      r,
    );
    return {
      kind: "bst",
      slug: "bst",
      prompt: {
        en: `Insert these values into an empty binary search tree, in this order. Which node is the parent of ${target}?`,
        fr: `Insérez ces valeurs dans un arbre binaire de recherche vide, dans cet ordre. Quel nœud est le parent de ${target} ?`,
      },
      ops: values.map((v) => `insert(${v})`),
      choices,
      answer,
      steps,
      explain: {
        en: `Every insert walks down from the root: smaller goes left, larger goes right, until an empty spot. ${target} follows ${path.join(" → ")} and lands under ${answerValue}.`,
        fr: `Chaque insertion descend depuis la racine : plus petit à gauche, plus grand à droite, jusqu'à une place libre. ${target} suit ${path.join(" → ")} et se pose sous ${answerValue}.`,
      },
    };
  }
}

function hashPuzzle(r: Random): TracePuzzle {
  const M = 7;
  const [a, b] = distinct(r, 2, 10, 60);
  let c = a! + M * int(r, 1, 3); // collides with a
  while (c === b) c += M;
  const keys = [...shuffle([a!, b!, c], r)];
  const slots: (number | null)[] = Array(M).fill(null);
  const steps: string[] = [];
  const place = (k: number) => {
    let s = k % M;
    const tried: number[] = [];
    while (slots[s] !== null) {
      tried.push(s);
      s = (s + 1) % M;
    }
    slots[s] = k;
    steps.push(`put(${k})  ${k} mod ${M} = ${k % M}${tried.map((t) => `  ${t} ✗`).join("")}  → ${s} ✓`);
    return s;
  };
  keys.forEach(place);
  // The last key's home slot is taken, so it has to probe.
  const taken = slots.flatMap((k, i) => (k === null ? [] : [i]));
  const home = taken[int(r, 0, taken.length - 1)]!;
  let last = home + M * int(r, 2, 8);
  while (keys.includes(last)) last += M;
  const final = place(last);
  const { choices, answer } = withChoices(
    String(final),
    [home, (final + 1) % M, (home + M - 1) % M, ...Array.from({ length: M }, (_, i) => i)].map(String),
    r,
  );
  return {
    kind: "hash",
    slug: "hash-table",
    prompt: {
      en: `A hash table has 7 slots (0 to 6), h(k) = k mod 7, and resolves collisions by linear probing (try the next slot). In which slot does ${last} land?`,
      fr: `Une table de hachage a 7 cases (0 à 6), h(k) = k mod 7, et résout les collisions par sondage linéaire (essayer la case suivante). Dans quelle case atterrit ${last} ?`,
    },
    ops: [...keys, last].map((k) => `put(${k})`),
    choices,
    answer,
    steps,
    explain: {
      en: `${last} mod 7 = ${home}, but slot ${home} is taken: linear probing walks to the next free slot, which is ${final}. That walk is why a crowded table slows down.`,
      fr: `${last} mod 7 = ${home}, mais la case ${home} est prise : le sondage linéaire avance jusqu'à la prochaine case libre, la ${final}. C'est ce parcours qui ralentit une table trop remplie.`,
    },
  };
}

function binarySearchPuzzle(r: Random): TracePuzzle {
  const n = int(r, 9, 13);
  const array = distinct(r, n, 1, 99).sort((a, b) => a - b);
  const index = int(r, 0, n - 1);
  const target = array[index]!;
  let lo = 0;
  let hi = n - 1;
  const steps: string[] = [];
  let looks = 0;
  for (;;) {
    const mid = Math.floor((lo + hi) / 2);
    looks++;
    const v = array[mid]!;
    const verdict = v === target ? "= ✓" : v < target ? `< ${target} → lo=${mid + 1}` : `> ${target} → hi=${mid - 1}`;
    steps.push(`${looks}. lo=${lo} hi=${hi} mid=${mid}  a[${mid}]=${v} ${verdict}`);
    if (v === target) break;
    if (v < target) lo = mid + 1;
    else hi = mid - 1;
  }
  const worst = Math.ceil(Math.log2(n + 1));
  const { choices, answer } = withChoices(String(looks), [index + 1, looks + 1, looks - 1, worst, looks + 2, looks + 3].filter((v) => v >= 1).map(String), r);
  return {
    kind: "binary-search",
    slug: "array",
    prompt: {
      en: `Binary search for ${target} in this sorted array (mid = ⌊(lo + hi) / 2⌋). How many elements does it look at, the last one included?`,
      fr: `Recherche binaire de ${target} dans ce tableau trié (mid = ⌊(lo + hi) / 2⌋). Combien d'éléments regarde-t-elle, le dernier compris ?`,
    },
    ops: [list(array), `binarySearch(${target})`],
    choices,
    answer,
    steps,
    explain: {
      en: `Each look halves the range, so ${n} elements never need more than ${worst} looks. Here it took ${looks}; a scan from the left would have needed ${index + 1}.`,
      fr: `Chaque regard coupe l'intervalle en deux : ${n} éléments ne demandent jamais plus de ${worst} regards. Ici il en a fallu ${looks} ; un parcours depuis la gauche en aurait demandé ${index + 1}.`,
    },
  };
}

function bfsPuzzle(r: Random): TracePuzzle {
  const V = ["A", "B", "C", "D", "E", "F"];
  const edges = new Set<string>();
  const key = (x: number, y: number) => (x < y ? `${V[x]}–${V[y]}` : `${V[y]}–${V[x]}`);
  for (let i = 1; i < V.length; i++) edges.add(key(i, int(r, 0, i - 1)));
  while (edges.size < V.length + 1) {
    const x = int(r, 0, V.length - 1);
    const y = int(r, 0, V.length - 1);
    if (x !== y) edges.add(key(x, y));
  }
  const adj = new Map<string, string[]>(V.map((v) => [v, []]));
  for (const e of edges) {
    const [x, y] = e.split("–") as [string, string];
    adj.get(x)!.push(y);
    adj.get(y)!.push(x);
  }
  for (const ns of adj.values()) ns.sort();

  const bfs: string[] = [];
  const steps: string[] = [];
  const seen = new Set(["A"]);
  const queue = ["A"];
  while (queue.length) {
    const v = queue.shift()!;
    bfs.push(v);
    for (const w of adj.get(v)!)
      if (!seen.has(w)) {
        seen.add(w);
        queue.push(w);
      }
    steps.push(`${v}  → [${queue.join(" ")}]`);
  }
  const dfs: string[] = [];
  const walk = (v: string) => {
    dfs.push(v);
    for (const w of adj.get(v)!) if (!dfs.includes(w)) walk(w);
  };
  walk("A");

  const show = (order: readonly string[]) => order.join(" → ");
  const swaps = [1, 2, 3, 4].map((i) => {
    const o = [...bfs];
    [o[i], o[i + 1]] = [o[i + 1]!, o[i]!];
    return show(o);
  });
  const { choices, answer } = withChoices(show(bfs), [show(dfs), ...shuffle(swaps, r)], r);
  return {
    kind: "bfs",
    slug: "graph",
    prompt: {
      en: "Breadth-first search from A on this graph, neighbours taken in alphabetical order. In which order are the vertices visited?",
      fr: "Parcours en largeur depuis A sur ce graphe, voisins pris par ordre alphabétique. Dans quel ordre les sommets sont-ils visités ?",
    },
    ops: [...edges].sort(),
    choices,
    answer,
    steps,
    explain:
      show(dfs) === show(bfs)
        ? {
            en: "BFS goes level by level: A, then every neighbour of A, then theirs. A queue (FIFO) is what keeps that order. On this graph a depth-first search happens to give the same order, which is rarely the case.",
            fr: "Le BFS avance niveau par niveau : A, puis tous ses voisins, puis les leurs. C'est la file (FIFO) qui garde cet ordre. Sur ce graphe, un parcours en profondeur donne par hasard le même ordre, ce qui est rare.",
          }
        : {
            en: `BFS goes level by level: A, then every neighbour of A, then theirs. A queue (FIFO) is what keeps that order. With a stack, or recursion, you get depth-first instead: ${show(dfs)}.`,
            fr: `Le BFS avance niveau par niveau : A, puis tous ses voisins, puis les leurs. C'est la file (FIFO) qui garde cet ordre. Avec une pile, ou la récursion, on obtient un parcours en profondeur : ${show(dfs)}.`,
          },
  };
}

const GENERATORS: Record<TraceKind, (r: Random) => TracePuzzle> = {
  stack: stackPuzzle,
  queue: queuePuzzle,
  bst: bstPuzzle,
  hash: hashPuzzle,
  heap: heapPuzzle,
  "binary-search": binarySearchPuzzle,
  bfs: bfsPuzzle,
};

export const tracePuzzle = (kind: TraceKind, random: Random): TracePuzzle => GENERATORS[kind](random);
