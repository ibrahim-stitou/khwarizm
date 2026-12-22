import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  {
    id: "bst-q1",
    question: { en: "Insert 5, then 3, then 8 into an empty BST. Where is 3?", fr: "Insérez 5, puis 3, puis 8 dans un ABR vide. Où est 3 ?" },
    choices: [
      { en: "Left child of 5", fr: "Enfant gauche de 5" },
      { en: "Right child of 5", fr: "Enfant droit de 5" },
      { en: "Left child of 8", fr: "Enfant gauche de 8" },
      { en: "It is the root", fr: "C'est la racine" },
    ],
    answer: 0,
    explain: { en: "5 is the root; 3 < 5 so it goes left.", fr: "5 est la racine ; 3 < 5 donc il va à gauche." },
  },
  {
    id: "bst-q2",
    question: { en: "An in-order traversal of a BST visits the values…", fr: "Un parcours infixe d'un ABR visite les valeurs…" },
    choices: [
      { en: "In increasing order", fr: "Dans l'ordre croissant" },
      { en: "Level by level", fr: "Niveau par niveau" },
      { en: "In insertion order", fr: "Dans l'ordre d'insertion" },
    ],
    answer: 0,
    explain: { en: "Left (smaller), node, right (bigger), recursively: sorted order.", fr: "Gauche (plus petit), nœud, droite (plus grand), récursivement : l'ordre trié." },
  },
  { id: "bst-q3", question: { en: "Insert 1, 2, 3, 4, 5 in that order into a plain BST. Its height is…", fr: "Insérez 1, 2, 3, 4, 5 dans cet ordre dans un ABR simple. Sa hauteur est…" }, choices: ["3", "5", "2"], answer: 1, explain: { en: "Every value goes right: the tree is a line, and search becomes O(n).", fr: "Chaque valeur part à droite : l'arbre est une ligne, et la recherche devient O(n)." } },
  {
    id: "bst-q4",
    question: { en: "Deleting a node with two children: what takes its place?", fr: "Supprimer un nœud qui a deux enfants : qui prend sa place ?" },
    choices: [
      { en: "Its in-order successor (smallest value of the right subtree)", fr: "Son successeur infixe (plus petite valeur du sous-arbre droit)" },
      { en: "Its left child, always", fr: "Son enfant gauche, toujours" },
      { en: "The root", fr: "La racine" },
    ],
    answer: 0,
    explain: { en: "The successor is bigger than everything on the left and smaller than the rest of the right: the order holds.", fr: "Le successeur est plus grand que toute la gauche et plus petit que le reste de la droite : l'ordre est préservé." },
  },
  { id: "bst-q5", question: { en: "Search in a reasonably balanced BST of n values costs…", fr: "Chercher dans un ABR raisonnablement équilibré de n valeurs coûte…" }, choices: ["O(1)", "O(log n)", "O(n)"], answer: 1, explain: { en: "Each comparison discards about half of what is left.", fr: "Chaque comparaison écarte environ la moitié de ce qui reste." } },
];
