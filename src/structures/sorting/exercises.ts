import type { Exercise } from "@/engine/types";

const noSort = { pattern: "\\.sort\\s*\\(", why: { en: "`.sort()` would do the whole job: write the algorithm.", fr: "`.sort()` ferait tout le travail : écrivez l'algorithme." } };

export const exercises: readonly Exercise[] = [
  {
    id: "sort-insertion",
    title: { en: "Insertion sort", fr: "Tri par insertion" },
    prompt: {
      en: "Sort `arr` in place, in increasing order, with insertion sort: take each item and slide it left until the item before it is not bigger.",
      fr: "Triez `arr` sur place, par ordre croissant, avec le tri par insertion : prenez chaque élément et faites-le glisser à gauche tant que le précédent est plus grand.",
    },
    entry: "insertionSort",
    params: [{ name: "arr" }],
    result: { from: 0 },
    starter: `function insertionSort(arr) {
  // …
}
`,
    solution: `function insertionSort(arr) {
  for (let i = 1; i < arr.length; i++) {
    const x = arr[i];
    let j = i - 1;
    while (j >= 0 && arr[j] > x) {
      arr[j + 1] = arr[j];
      j--;
    }
    arr[j + 1] = x;
  }
}
`,
    hints: [
      { en: "Everything left of i is already sorted. Hold arr[i] aside.", fr: "Tout ce qui est à gauche de i est déjà trié. Mettez arr[i] de côté." },
      { en: "Shift bigger items one slot right, then drop the held item into the gap.", fr: "Décalez les éléments plus grands d'une case à droite, puis déposez l'élément gardé dans le trou." },
    ],
    forbid: [noSort],
    tests: [
      { args: [[5, 2, 4, 6, 1, 3]], expected: [1, 2, 3, 4, 5, 6] },
      { args: [[9, 8, 7]], expected: [7, 8, 9] },
      { args: [[3, 3, 1]], expected: [1, 3, 3] },
      { args: [[1]], expected: [1] },
      { args: [[]], expected: [] },
    ],
  },
  {
    id: "sort-merge",
    title: { en: "Merge two sorted arrays", fr: "Fusionner deux tableaux triés" },
    prompt: {
      en: "`a` and `b` are each sorted. Return one sorted array with all their items, in O(n): this is the heart of merge sort.",
      fr: "`a` et `b` sont chacun triés. Renvoyez un seul tableau trié avec tous leurs éléments, en O(n) : c'est le cœur du tri fusion.",
    },
    entry: "merge",
    params: [{ name: "a" }, { name: "b" }],
    starter: `function merge(a, b) {
  // …
}
`,
    solution: `function merge(a, b) {
  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] <= b[j]) out.push(a[i++]);
    else out.push(b[j++]);
  }
  while (i < a.length) out.push(a[i++]);
  while (j < b.length) out.push(b[j++]);
  return out;
}
`,
    hints: [
      { en: "One index per array. Take the smaller of a[i] and b[j], and move that index.", fr: "Un indice par tableau. Prenez le plus petit entre a[i] et b[j], et avancez cet indice." },
      { en: "When one array runs out, copy the rest of the other.", fr: "Quand un tableau est épuisé, copiez le reste de l'autre." },
    ],
    forbid: [noSort],
    tests: [
      { args: [[1, 4, 9], [2, 3, 10]], expected: [1, 2, 3, 4, 9, 10] },
      { args: [[1, 1], [1]], expected: [1, 1, 1] },
      { args: [[], [1, 2]], expected: [1, 2] },
      { args: [[5], []], expected: [5] },
    ],
  },
];
