import type { Exercise } from "@/engine/types";

export const exercises: readonly Exercise[] = [
  {
    id: "array-reverse",
    title: { en: "Reverse in place", fr: "Inverser sur place" },
    prompt: {
      en: "Reverse `arr` in place: no new array, just swaps. `[1, 2, 3, 4]` must become `[4, 3, 2, 1]`. Return nothing.",
      fr: "Inversez `arr` sur place : pas de nouveau tableau, seulement des échanges. `[1, 2, 3, 4]` doit devenir `[4, 3, 2, 1]`. Ne renvoyez rien.",
    },
    entry: "reverseInPlace",
    params: [{ name: "arr" }],
    result: { from: 0 },
    starter: `function reverseInPlace(arr) {
  // …
}
`,
    solution: `function reverseInPlace(arr) {
  let i = 0;
  let j = arr.length - 1;
  while (i < j) {
    [arr[i], arr[j]] = [arr[j], arr[i]];
    i++;
    j--;
  }
}
`,
    hints: [
      { en: "Use two indexes: one at the start, one at the end.", fr: "Utilisez deux indices : un au début, un à la fin." },
      { en: "Swap arr[i] and arr[j], then move both towards the middle until they meet.", fr: "Échangez arr[i] et arr[j], puis rapprochez-les du milieu jusqu'à ce qu'ils se croisent." },
    ],
    forbid: [{ pattern: "\\.reverse\\s*\\(", why: { en: "`.reverse()` does it for you: write the swaps yourself.", fr: "`.reverse()` le fait à votre place : écrivez les échanges vous-même." } }],
    tests: [
      { args: [[1, 2, 3, 4]], expected: [4, 3, 2, 1] },
      { args: [[1, 2, 3]], expected: [3, 2, 1] },
      { args: [[7]], expected: [7] },
      { args: [[]], expected: [] },
      { args: [[5, 5, 1]], expected: [1, 5, 5] },
    ],
  },
  {
    id: "array-insert",
    title: { en: "Insert by shifting", fr: "Insérer en décalant" },
    prompt: {
      en: "Insert `value` at position `index` in `arr`, shifting the following items one slot to the right. This is what makes inserting into an array O(n).",
      fr: "Insérez `value` à la position `index` de `arr`, en décalant les éléments suivants d'une case vers la droite. C'est ce qui rend l'insertion dans un tableau O(n).",
    },
    entry: "insertAt",
    params: [{ name: "arr" }, { name: "index" }, { name: "value" }],
    result: { from: 0 },
    starter: `function insertAt(arr, index, value) {
  // …
}
`,
    solution: `function insertAt(arr, index, value) {
  for (let i = arr.length; i > index; i--) {
    arr[i] = arr[i - 1];
  }
  arr[index] = value;
}
`,
    hints: [
      { en: "Start from the end: copy arr[i - 1] into arr[i], walking left down to index.", fr: "Partez de la fin : copiez arr[i - 1] dans arr[i], en reculant jusqu'à index." },
      { en: "Going left to right would overwrite values before you move them.", fr: "Aller de gauche à droite écraserait des valeurs avant de les déplacer." },
    ],
    forbid: [{ pattern: "\\.splice\\s*\\(", why: { en: "`.splice()` hides the shifting: do it with a loop.", fr: "`.splice()` cache le décalage : faites-le avec une boucle." } }],
    tests: [
      { args: [[1, 2, 4], 2, 3], expected: [1, 2, 3, 4] },
      { args: [[1, 2], 0, 0], expected: [0, 1, 2] },
      { args: [[1, 2], 2, 3], expected: [1, 2, 3] },
      { args: [[], 0, 9], expected: [9] },
    ],
  },
];
