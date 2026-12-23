import type { Exercise } from "@/engine/types";

export const exercises: readonly Exercise[] = [
  {
    id: "heap-push",
    title: { en: "Push and sift up", fr: "Ajouter et remonter" },
    prompt: {
      en: "`heap` is a min-heap stored in an array: the parent of index i is at `Math.floor((i − 1) / 2)`. Add `value` and sift it up until its parent is not bigger.",
      fr: "`heap` est un tas-min stocké dans un tableau : le parent de l'indice i est en `Math.floor((i − 1) / 2)`. Ajoutez `value` et faites-la remonter tant que son parent est plus grand.",
    },
    entry: "push",
    params: [{ name: "heap" }, { name: "value" }],
    result: { from: 0 },
    starter: `function push(heap, value) {
  // …
}
`,
    solution: `function push(heap, value) {
  heap.push(value);
  let i = heap.length - 1;
  while (i > 0) {
    const parent = Math.floor((i - 1) / 2);
    if (heap[parent] <= heap[i]) break;
    [heap[parent], heap[i]] = [heap[i], heap[parent]];
    i = parent;
  }
}
`,
    hints: [
      { en: "Put the value at the end of the array first.", fr: "Mettez d'abord la valeur à la fin du tableau." },
      { en: "While it is smaller than its parent, swap them and continue from the parent.", fr: "Tant qu'elle est plus petite que son parent, échangez-les et continuez depuis le parent." },
    ],
    forbid: [{ pattern: "\\.sort\\s*\\(", why: { en: "Sorting is O(n log n): sifting up is O(log n).", fr: "Trier coûte O(n log n) : remonter coûte O(log n)." } }],
    tests: [
      { args: [[1, 3, 5], 2], expected: [1, 2, 5, 3] },
      { args: [[2, 4, 6], 1], expected: [1, 2, 6, 4] },
      { args: [[1, 2, 3, 4, 5], 0], expected: [0, 2, 1, 4, 5, 3] },
      { args: [[], 4], expected: [4] },
    ],
  },
  {
    id: "heap-check",
    title: { en: "Is it a heap?", fr: "Est-ce un tas ?" },
    prompt: {
      en: "Return `true` if the array is a valid min-heap: every element is at least as big as its parent.",
      fr: "Renvoyez `true` si le tableau est un tas-min valide : chaque élément est au moins aussi grand que son parent.",
    },
    entry: "isMinHeap",
    params: [{ name: "arr" }],
    starter: `function isMinHeap(arr) {
  // …
}
`,
    solution: `function isMinHeap(arr) {
  for (let i = 1; i < arr.length; i++) {
    if (arr[Math.floor((i - 1) / 2)] > arr[i]) return false;
  }
  return true;
}
`,
    hints: [
      { en: "You do not need a tree: compare each index with its parent index.", fr: "Pas besoin d'arbre : comparez chaque indice avec l'indice de son parent." },
      { en: "One bad pair is enough to answer false.", fr: "Une seule mauvaise paire suffit pour répondre false." },
    ],
    tests: [
      { args: [[1, 3, 2, 7, 4]], expected: true },
      { args: [[1, 3, 2, 0]], expected: false },
      { args: [[2, 1]], expected: false },
      { args: [[5, 5, 5]], expected: true },
      { args: [[]], expected: true },
    ],
  },
];
