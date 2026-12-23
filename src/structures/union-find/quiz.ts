import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  {
    id: "uf-q1",
    question: { en: "How does union-find know that r is the root of its group?", fr: "Comment l'union-find sait-il que r est la racine de son groupe ?" },
    choices: [
      { en: "parent[r] = r", fr: "parent[r] = r" },
      { en: "r is the smallest element", fr: "r est le plus petit élément" },
      { en: "rank[r] = 0", fr: "rank[r] = 0" },
    ],
    answer: 0,
    explain: { en: "A root points to itself; every other element points to a parent.", fr: "Une racine pointe vers elle-même ; tous les autres éléments pointent vers un parent." },
  },
  {
    id: "uf-q2",
    question: { en: "Two elements a and b are in the same group when…", fr: "Deux éléments a et b sont dans le même groupe quand…" },
    choices: [
      { en: "find(a) = find(b)", fr: "find(a) = find(b)" },
      { en: "parent[a] = parent[b]", fr: "parent[a] = parent[b]" },
      { en: "a and b are side by side in the array", fr: "a et b sont côte à côte dans le tableau" },
    ],
    answer: 0,
    explain: { en: "Same root, same group. Their direct parents may differ.", fr: "Même racine, même groupe. Leurs parents directs peuvent différer." },
  },
  {
    id: "uf-q3",
    question: { en: "What does path compression do?", fr: "Que fait la compression de chemin ?" },
    choices: [
      { en: "Points each node on the find path straight at the root", fr: "Fait pointer chaque nœud du chemin de find directement vers la racine" },
      { en: "Deletes the elements it visits", fr: "Supprime les éléments visités" },
      { en: "Sorts the parent array", fr: "Trie le tableau des parents" },
    ],
    answer: 0,
    explain: { en: "The next find from any of them is a single hop.", fr: "Le prochain find depuis l'un d'eux ne prend qu'un saut." },
  },
  {
    id: "uf-q4",
    question: { en: "union(a, b) on two trees of different rank: which root goes under the other?", fr: "union(a, b) sur deux arbres de rangs différents : quelle racine passe sous l'autre ?" },
    choices: [
      { en: "The lower-rank root goes under the higher-rank one", fr: "La racine de rang faible passe sous celle de rang élevé" },
      { en: "Always b's root under a's root", fr: "Toujours la racine de b sous celle de a" },
      { en: "The higher-rank root goes under the lower-rank one", fr: "La racine de rang élevé passe sous celle de rang faible" },
    ],
    answer: 0,
    explain: { en: "The taller tree keeps its height; only a tie makes it grow by 1. That bounds heights by log n.", fr: "L'arbre le plus haut garde sa hauteur ; seule une égalité la fait grandir de 1. Cela borne les hauteurs par log n." },
  },
  {
    id: "uf-q5",
    question: { en: "With union by rank and path compression, one operation costs about…", fr: "Avec union par rang et compression de chemin, une opération coûte environ…" },
    choices: ["O(1) amortized", "O(log n)", "O(n)", "O(n log n)"],
    answer: 0,
    explain: { en: "Precisely O(α(n)), the inverse Ackermann function: at most 4 for any n you will ever meet.", fr: "Précisément O(α(n)), l'inverse de la fonction d'Ackermann : au plus 4 pour tout n que vous croiserez." },
  },
];
