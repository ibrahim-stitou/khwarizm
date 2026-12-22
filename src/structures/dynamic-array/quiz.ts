import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  { id: "array-q1", question: { en: "Reading arr[500] in an array of 1,000 items costs…", fr: "Lire arr[500] dans un tableau de 1 000 éléments coûte…" }, choices: ["O(1)", "O(log n)", "O(n)", "O(500)"], answer: 0, explain: { en: "The address is start + 500 × size: one multiplication, whatever the index.", fr: "L'adresse vaut début + 500 × taille : une multiplication, quel que soit l'indice." } },
  { id: "array-q2", question: { en: "Inserting at index 0 of an array of n items costs…", fr: "Insérer à l'indice 0 d'un tableau de n éléments coûte…" }, choices: ["O(1)", "O(log n)", "O(n)", "O(n²)"], answer: 2, explain: { en: "Every item shifts one slot to the right to make room.", fr: "Chaque élément se décale d'une case vers la droite pour faire de la place." } },
  {
    id: "array-q3",
    question: { en: "A full dynamic array copies everything when it grows. Why is append still O(1) amortized?", fr: "Un tableau dynamique plein recopie tout quand il grandit. Pourquoi l'ajout reste-t-il en O(1) amorti ?" },
    choices: [
      { en: "Capacity doubles, so copies get rarer and rarer", fr: "La capacité double, donc les copies sont de plus en plus rares" },
      { en: "The CPU copies everything in parallel", fr: "Le processeur copie tout en parallèle" },
      { en: "Append never copies anything", fr: "L'ajout ne copie jamais rien" },
      { en: "The copy happens later, in the background", fr: "La copie a lieu plus tard, en arrière-plan" },
    ],
    answer: 0,
    explain: { en: "After doubling to 2n slots, the next n appends are free: n copies spread over n appends is O(1) each.", fr: "Après avoir doublé à 2n cases, les n ajouts suivants sont gratuits : n copies réparties sur n ajouts, c'est O(1) chacun." },
  },
  {
    id: "array-q4",
    question: { en: "Same number of items: which one is faster to scan from start to end?", fr: "Même nombre d'éléments : lequel se parcourt le plus vite du début à la fin ?" },
    choices: [
      { en: "The array", fr: "Le tableau" },
      { en: "The linked list", fr: "La liste chaînée" },
      { en: "Exactly the same", fr: "Exactement pareil" },
    ],
    answer: 0,
    explain: { en: "Both are O(n), but the array is contiguous: the CPU cache loads neighbours for free.", fr: "Les deux sont en O(n), mais le tableau est contigu : le cache du processeur charge les voisins gratuitement." },
  },
  { id: "array-q5", question: { en: "Removing the last item of an array costs…", fr: "Retirer le dernier élément d'un tableau coûte…" }, choices: ["O(1)", "O(log n)", "O(n)", "O(n log n)"], answer: 0, explain: { en: "Nothing has to move: the length just shrinks by one.", fr: "Rien ne bouge : la longueur diminue simplement de un." } },
];
