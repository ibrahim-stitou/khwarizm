import type { Exercise } from "@/engine/types";

export const exercises: readonly Exercise[] = [
  {
    id: "hash-two-sum",
    title: { en: "Two sum", fr: "Somme de deux" },
    prompt: {
      en: "Return the indexes `[i, j]` (i < j) of the two numbers in `nums` that add up to `target`. There is exactly one answer. Aim for one pass with a `Map`.",
      fr: "Renvoyez les indices `[i, j]` (i < j) des deux nombres de `nums` dont la somme vaut `target`. Il y a exactement une réponse. Visez un seul passage avec une `Map`.",
    },
    entry: "twoSum",
    params: [{ name: "nums" }, { name: "target" }],
    starter: `function twoSum(nums, target) {
  // …
}
`,
    solution: `function twoSum(nums, target) {
  const seen = new Map(); // value → index
  for (let j = 0; j < nums.length; j++) {
    const want = target - nums[j];
    if (seen.has(want)) return [seen.get(want), j];
    seen.set(nums[j], j);
  }
  return null;
}
`,
    hints: [
      { en: "For each number x, the partner you need is target − x.", fr: "Pour chaque nombre x, le partenaire cherché est target − x." },
      { en: "Remember every value you have seen with its index: the lookup is O(1).", fr: "Retenez chaque valeur vue avec son indice : la recherche est en O(1)." },
    ],
    tests: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2] },
      { args: [[3, 3], 6], expected: [0, 1] },
      { args: [[1, 5, 9, 2], 11], expected: [2, 3] },
    ],
  },
  {
    id: "hash-first-repeat",
    title: { en: "First repeat", fr: "Première répétition" },
    prompt: {
      en: "Read `words` from left to right and return the first word you see for the second time, or `null` if no word repeats.",
      fr: "Lisez `words` de gauche à droite et renvoyez le premier mot vu pour la deuxième fois, ou `null` si aucun mot ne se répète.",
    },
    entry: "firstRepeat",
    params: [{ name: "words" }],
    starter: `function firstRepeat(words) {
  // …
}
`,
    solution: `function firstRepeat(words) {
  const seen = new Set();
  for (const w of words) {
    if (seen.has(w)) return w;
    seen.add(w);
  }
  return null;
}
`,
    hints: [
      { en: "A `Set` answers \"have I seen this?\" in O(1).", fr: "Un `Set` répond à « l'ai-je déjà vu ? » en O(1)." },
      { en: "Check before adding: the first hit is the answer.", fr: "Vérifiez avant d'ajouter : la première correspondance est la réponse." },
    ],
    tests: [
      { args: [["a", "b", "c", "b", "a"]], expected: "b" },
      { args: [["go", "go"]], expected: "go" },
      { args: [["x", "y"]], expected: null },
      { args: [[]], expected: null },
    ],
  },
];
