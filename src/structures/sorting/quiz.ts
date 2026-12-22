import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  { id: "sort-q1", question: { en: "Quicksort's worst case is…", fr: "Le pire cas du tri rapide est…" }, choices: ["O(n log n)", "O(n²)", "O(n)"], answer: 1, explain: { en: "A bad pivot every time (say, the first item on sorted input) splits n into 0 and n − 1.", fr: "Un mauvais pivot à chaque fois (par exemple le premier élément sur des données triées) coupe n en 0 et n − 1." } },
  {
    id: "sort-q2",
    question: { en: "Merge sort runs in O(n log n) in every case. What does it pay for that?", fr: "Le tri fusion tourne en O(n log n) dans tous les cas. Qu'est-ce que ça lui coûte ?" },
    choices: [
      { en: "O(n) extra memory for merging", fr: "O(n) de mémoire en plus pour fusionner" },
      { en: "It is wrong on duplicates", fr: "Il se trompe avec des doublons" },
      { en: "Nothing at all", fr: "Rien du tout" },
    ],
    answer: 0,
    explain: { en: "Merging two halves needs a buffer the size of the input.", fr: "Fusionner deux moitiés demande un tampon de la taille des données." },
  },
  {
    id: "sort-q3",
    question: { en: "Best choice for a small array that is already almost sorted?", fr: "Meilleur choix pour un petit tableau déjà presque trié ?" },
    choices: [
      { en: "Insertion sort", fr: "Le tri par insertion" },
      { en: "Selection sort", fr: "Le tri par sélection" },
      { en: "Heap sort", fr: "Le tri par tas" },
    ],
    answer: 0,
    explain: { en: "Each item only moves a little: close to O(n). Selection sort always does O(n²) comparisons.", fr: "Chaque élément ne bouge que peu : proche de O(n). Le tri par sélection fait toujours O(n²) comparaisons." },
  },
  {
    id: "sort-q4",
    question: { en: "A sort is \"stable\" when…", fr: "Un tri est « stable » quand…" },
    choices: [
      { en: "Equal items keep their original relative order", fr: "Les éléments égaux gardent leur ordre relatif d'origine" },
      { en: "It never crashes", fr: "Il ne plante jamais" },
      { en: "Its time does not depend on the input", fr: "Son temps ne dépend pas des données" },
    ],
    answer: 0,
    explain: { en: "It matters when you sort by one key, then by another (by name, then by city).", fr: "Ça compte quand on trie par une clé, puis par une autre (par nom, puis par ville)." },
  },
  { id: "sort-q5", question: { en: "In the worst case, no sort based on comparisons can beat…", fr: "Dans le pire cas, aucun tri par comparaisons ne peut faire mieux que…" }, choices: ["O(n)", "O(n log n)", "O(log n)", "O(n²)"], answer: 1, explain: { en: "There are n! orders to tell apart, and each comparison gives one bit: log₂(n!) ≈ n log n.", fr: "Il y a n! ordres à distinguer, et chaque comparaison donne un bit : log₂(n!) ≈ n log n." } },
];
