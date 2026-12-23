import type { Exercise } from "@/engine/types";

export const exercises: readonly Exercise[] = [
  {
    id: "avl-rotate",
    title: { en: "Right rotation", fr: "Rotation droite" },
    prompt: {
      en: "Rotate the tree right around `node` (nodes are `{ value, left, right }`): its left child becomes the new root, and that child's right subtree moves under `node`. Return the new root.",
      fr: "Faites une rotation droite autour de `node` (nœuds `{ value, left, right }`) : son fils gauche devient la nouvelle racine, et le sous-arbre droit de ce fils passe sous `node`. Renvoyez la nouvelle racine.",
    },
    entry: "rotateRight",
    params: [{ name: "node", shape: "tree" }],
    result: { shape: "tree" },
    starter: `function rotateRight(node) {
  // …
}
`,
    solution: `function rotateRight(node) {
  const pivot = node.left;
  node.left = pivot.right;
  pivot.right = node;
  return pivot;
}
`,
    hints: [
      { en: "Three pointers change; nothing else moves.", fr: "Trois pointeurs changent ; rien d'autre ne bouge." },
      { en: "pivot = node.left; node.left = pivot.right; pivot.right = node.", fr: "pivot = node.left ; node.left = pivot.right ; pivot.right = node." },
    ],
    tests: [
      { args: [[5, 3, null, 2]], expected: [3, 2, 5] },
      { args: [[8, 4, 9, 2, 6]], expected: [4, 2, 8, null, null, 6, 9] },
      { args: [[2, 1]], expected: [1, null, 2] },
    ],
  },
  {
    id: "avl-balanced",
    title: { en: "Balanced?", fr: "Équilibré ?" },
    prompt: {
      en: "Return `true` if, at every node, the heights of the left and right subtrees differ by at most 1: the AVL rule.",
      fr: "Renvoyez `true` si, en chaque nœud, les hauteurs des sous-arbres gauche et droit diffèrent d'au plus 1 : la règle AVL.",
    },
    entry: "isBalanced",
    params: [{ name: "root", shape: "tree" }],
    starter: `function isBalanced(root) {
  // …
}
`,
    solution: `function isBalanced(root) {
  // Height of the subtree, or -1 as soon as something is unbalanced.
  const height = (node) => {
    if (!node) return 0;
    const l = height(node.left);
    const r = height(node.right);
    if (l < 0 || r < 0 || Math.abs(l - r) > 1) return -1;
    return 1 + Math.max(l, r);
  };
  return height(root) >= 0;
}
`,
    hints: [
      { en: "Write height(node) first: 0 for null, else 1 + the taller child.", fr: "Écrivez d'abord height(node) : 0 pour null, sinon 1 + l'enfant le plus haut." },
      { en: "To stay O(n), return -1 from height as soon as a subtree is unbalanced.", fr: "Pour rester en O(n), faites renvoyer -1 à height dès qu'un sous-arbre est déséquilibré." },
    ],
    tests: [
      { args: [[2, 1, 3]], expected: true },
      { args: [[3, 2, null, 1]], expected: false },
      { args: [[5, 3, 8, 1, 4, null, 9]], expected: true },
      { args: [[1, null, 2, null, 3]], expected: false },
      { args: [[]], expected: true },
    ],
  },
];
