import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  { id: "avl-q1", question: { en: "Which balance factors (left height − right height) are allowed in an AVL tree?", fr: "Quels facteurs d'équilibre (hauteur gauche − hauteur droite) sont permis dans un AVL ?" }, choices: ["−1, 0, +1", "0 only", "−2 to +2", "Any"], answer: 0, explain: { en: "As soon as a node reaches ±2, a rotation fixes it.", fr: "Dès qu'un nœud atteint ±2, une rotation le corrige." } },
  { id: "avl-q2", question: { en: "Insert 1, 2, 3 into an empty AVL tree. Which value ends up at the root?", fr: "Insérez 1, 2, 3 dans un AVL vide. Quelle valeur finit à la racine ?" }, choices: ["1", "2", "3"], answer: 1, explain: { en: "After 3, node 1 leans right by 2: a left rotation lifts 2.", fr: "Après 3, le nœud 1 penche à droite de 2 : une rotation gauche fait monter 2." } },
  { id: "avl-q3", question: { en: "The height of an AVL tree with n nodes is…", fr: "La hauteur d'un AVL de n nœuds est…" }, choices: ["O(1)", "O(log n)", "O(n)"], answer: 1, explain: { en: "Balance at every node keeps the tree bushy: about 1.44 log₂ n at worst.", fr: "L'équilibre à chaque nœud garde l'arbre touffu : environ 1,44 log₂ n au pire." } },
  { id: "avl-q4", question: { en: "One rotation costs…", fr: "Une rotation coûte…" }, choices: ["O(1)", "O(log n)", "O(n)"], answer: 0, explain: { en: "Only a few pointers change, whatever the size of the subtrees.", fr: "Seuls quelques pointeurs changent, quelle que soit la taille des sous-arbres." } },
  {
    id: "avl-q5",
    question: { en: "Why use an AVL tree instead of a plain BST?", fr: "Pourquoi un AVL plutôt qu'un ABR simple ?" },
    choices: [
      { en: "O(log n) is guaranteed whatever the insertion order", fr: "O(log n) est garanti quel que soit l'ordre d'insertion" },
      { en: "It uses less memory", fr: "Il consomme moins de mémoire" },
      { en: "Lookups become O(1)", fr: "Les recherches deviennent O(1)" },
    ],
    answer: 0,
    explain: { en: "A plain BST fed sorted data turns into a line; the AVL rotates to stay shallow.", fr: "Un ABR simple nourri de données triées devient une ligne ; l'AVL tourne pour rester peu profond." },
  },
];
