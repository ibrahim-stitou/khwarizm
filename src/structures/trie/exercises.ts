import type { Exercise } from "@/engine/types";

export const exercises: readonly Exercise[] = [
  {
    id: "trie-count",
    title: { en: "How many start with…", fr: "Combien commencent par…" },
    prompt: {
      en: "Trie nodes are `{ children: { letter: node }, end }`, where `end` marks a complete word. Return how many words start with `prefix`.",
      fr: "Les nœuds du trie sont `{ children: { lettre: nœud }, end }`, où `end` marque un mot complet. Renvoyez combien de mots commencent par `prefix`.",
    },
    entry: "countPrefix",
    params: [{ name: "root", shape: "trie" }, { name: "prefix" }],
    starter: `function countPrefix(root, prefix) {
  // …
}
`,
    solution: `function countPrefix(root, prefix) {
  let node = root;
  for (const ch of prefix) {
    node = node.children[ch];
    if (!node) return 0;
  }
  const count = (n) => {
    let total = n.end ? 1 : 0;
    for (const child of Object.values(n.children)) total += count(child);
    return total;
  };
  return count(node);
}
`,
    hints: [
      { en: "First walk down the letters of the prefix. A missing letter means 0.", fr: "Descendez d'abord les lettres du préfixe. Une lettre absente veut dire 0." },
      { en: "Then count the `end` marks in the whole subtree under that node.", fr: "Puis comptez les marques `end` dans tout le sous-arbre de ce nœud." },
    ],
    tests: [
      { args: [["car", "card", "cat", "dog"], "ca"], expected: 3 },
      { args: [["car", "card", "cat", "dog"], "card"], expected: 1 },
      { args: [["car", "card", "cat", "dog"], "x"], expected: 0 },
      { args: [["car", "card", "cat", "dog"], ""], expected: 4 },
    ],
  },
  {
    id: "trie-insert",
    title: { en: "Insert a word", fr: "Insérer un mot" },
    prompt: {
      en: "Add `word` to the trie: follow existing letters, create the missing nodes `{ children: {}, end: false }`, and mark the last one with `end = true`.",
      fr: "Ajoutez `word` au trie : suivez les lettres existantes, créez les nœuds manquants `{ children: {}, end: false }`, et marquez le dernier avec `end = true`.",
    },
    entry: "insert",
    params: [{ name: "root", shape: "trie" }, { name: "word" }],
    result: { from: 0 },
    starter: `function insert(root, word) {
  // …
}
`,
    solution: `function insert(root, word) {
  let node = root;
  for (const ch of word) {
    if (!node.children[ch]) node.children[ch] = { children: {}, end: false };
    node = node.children[ch];
  }
  node.end = true;
}
`,
    hints: [
      { en: "Shared prefixes reuse the nodes that already exist.", fr: "Les préfixes communs réutilisent les nœuds déjà présents." },
      { en: "Do not forget `end = true`: \"car\" inside \"card\" is only a word if it is marked.", fr: "N'oubliez pas `end = true` : « car » dans « card » n'est un mot que s'il est marqué." },
    ],
    tests: [
      { args: [["car"], "cat"], expected: ["car", "cat"] },
      { args: [["card"], "car"], expected: ["car", "card"] },
      { args: [[], "a"], expected: ["a"] },
      { args: [["to"], "to"], expected: ["to"] },
    ],
  },
];
