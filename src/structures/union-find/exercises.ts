import type { Exercise } from "@/engine/types";

export const exercises: readonly Exercise[] = [
  {
    id: "uf-find",
    title: { en: "Find the root", fr: "Trouver la racine" },
    prompt: {
      en: "`parent[i]` is the parent of element i; a root is its own parent. Return the root of `x`'s group. Bonus: compress the path on the way.",
      fr: "`parent[i]` est le parent de l'élément i ; une racine est son propre parent. Renvoyez la racine du groupe de `x`. Bonus : compressez le chemin au passage.",
    },
    entry: "find",
    params: [{ name: "parent" }, { name: "x" }],
    starter: `function find(parent, x) {
  // …
}
`,
    solution: `function find(parent, x) {
  if (parent[x] !== x) parent[x] = find(parent, parent[x]); // path compression
  return parent[x];
}
`,
    hints: [
      { en: "Follow parent[x] until an element points to itself.", fr: "Suivez parent[x] jusqu'à un élément qui pointe vers lui-même." },
      { en: "Recursive version: the root of x is the root of parent[x].", fr: "Version récursive : la racine de x est la racine de parent[x]." },
    ],
    tests: [
      { args: [[0, 0, 1, 3, 3], 2], expected: 0 },
      { args: [[0, 0, 1, 3, 3], 4], expected: 3 },
      { args: [[1, 2, 3, 3], 0], expected: 3 },
      { args: [[0], 0], expected: 0 },
    ],
  },
  {
    id: "uf-count",
    title: { en: "Count the groups", fr: "Compter les groupes" },
    prompt: {
      en: "There are `n` elements, 0…n−1, each alone. `pairs` lists connections `[a, b]`. Return how many groups remain once everything is connected.",
      fr: "Il y a `n` éléments, 0…n−1, chacun seul. `pairs` liste des connexions `[a, b]`. Renvoyez combien de groupes il reste une fois tout connecté.",
    },
    entry: "countGroups",
    params: [{ name: "n" }, { name: "pairs" }],
    starter: `function countGroups(n, pairs) {
  // …
}
`,
    solution: `function countGroups(n, pairs) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  let groups = n;
  for (const [a, b] of pairs) {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) {
      parent[rb] = ra;
      groups--;
    }
  }
  return groups;
}
`,
    hints: [
      { en: "Start with n groups and a parent array where everyone is their own root.", fr: "Partez de n groupes et d'un tableau parent où chacun est sa propre racine." },
      { en: "Each union of two different roots removes exactly one group.", fr: "Chaque union de deux racines différentes retire exactement un groupe." },
    ],
    tests: [
      { args: [5, [[0, 1], [1, 2], [3, 4]]], expected: 2 },
      { args: [3, [[0, 1], [1, 0]]], expected: 2 },
      { args: [6, [[0, 1], [2, 3], [4, 5], [1, 3], [5, 0]]], expected: 1 },
      { args: [4, []], expected: 4 },
    ],
  },
];
