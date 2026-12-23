import type { Exercise } from "@/engine/types";

export const exercises: readonly Exercise[] = [
  {
    id: "bst-insert",
    title: { en: "Insert a key", fr: "Insérer une clé" },
    prompt: {
      en: "Nodes are `{ value, left, right }`; an empty tree is `null`. Insert `value` where it belongs (smaller → left, bigger → right) and return the root. Ignore duplicates.",
      fr: "Les nœuds sont `{ value, left, right }` ; un arbre vide vaut `null`. Insérez `value` à sa place (plus petit → gauche, plus grand → droite) et renvoyez la racine. Ignorez les doublons.",
    },
    entry: "insert",
    params: [{ name: "root", shape: "tree" }, { name: "value" }],
    result: { shape: "tree" },
    starter: `function insert(root, value) {
  // …
}
`,
    solution: `function insert(root, value) {
  if (!root) return { value, left: null, right: null };
  if (value < root.value) root.left = insert(root.left, value);
  else if (value > root.value) root.right = insert(root.right, value);
  return root;
}
`,
    hints: [
      { en: "An empty spot (null) is where the new node goes.", fr: "Une place vide (null) est l'endroit où va le nouveau nœud." },
      { en: "Recursion: insert into the left or right subtree and store what it returns.", fr: "Récursion : insérez dans le sous-arbre gauche ou droit et gardez ce qu'il renvoie." },
    ],
    tests: [
      { args: [[5, 3, 8], 4], expected: [5, 3, 8, null, 4] },
      { args: [[5, 3, 8], 9], expected: [5, 3, 8, null, null, null, 9] },
      { args: [[], 7], expected: [7] },
      { args: [[5], 5], expected: [5] },
    ],
  },
  {
    id: "bst-inorder",
    title: { en: "Sorted for free", fr: "Trié gratuitement" },
    prompt: {
      en: "Return the values of the tree in order: left subtree, node, right subtree. On a BST, that is sorted order.",
      fr: "Renvoyez les valeurs de l'arbre dans l'ordre : sous-arbre gauche, nœud, sous-arbre droit. Sur un ABR, c'est l'ordre trié.",
    },
    entry: "inorder",
    params: [{ name: "root", shape: "tree" }],
    starter: `function inorder(root) {
  // …
}
`,
    solution: `function inorder(root) {
  const out = [];
  const visit = (node) => {
    if (!node) return;
    visit(node.left);
    out.push(node.value);
    visit(node.right);
  };
  visit(root);
  return out;
}
`,
    hints: [
      { en: "A small recursive helper that pushes into one shared array.", fr: "Une petite fonction récursive qui ajoute dans un tableau partagé." },
      { en: "Visit left, push the value, visit right.", fr: "Visitez la gauche, ajoutez la valeur, visitez la droite." },
    ],
    forbid: [{ pattern: "\\.sort\\s*\\(", why: { en: "The tree is already in order: no `.sort()` needed.", fr: "L'arbre est déjà ordonné : pas besoin de `.sort()`." } }],
    tests: [
      { args: [[5, 3, 8, 1, 4]], expected: [1, 3, 4, 5, 8] },
      { args: [[2, null, 3]], expected: [2, 3] },
      { args: [[]], expected: [] },
    ],
  },
];
