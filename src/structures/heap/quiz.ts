import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  {
    id: "heap-q1",
    question: { en: "In a min-heap stored in an array, where is the smallest value?", fr: "Dans un tas-min stocké dans un tableau, où est la plus petite valeur ?" },
    choices: [
      { en: "At index 0 (the root)", fr: "À l'indice 0 (la racine)" },
      { en: "At the last index", fr: "Au dernier indice" },
      { en: "Anywhere among the leaves", fr: "N'importe où parmi les feuilles" },
    ],
    answer: 0,
    explain: { en: "Every parent ≤ its children, so the minimum floats to the top.", fr: "Chaque parent ≤ ses enfants, donc le minimum remonte au sommet." },
  },
  { id: "heap-q2", question: { en: "In an array heap, the children of index i are at…", fr: "Dans un tas en tableau, les enfants de l'indice i sont en…" }, choices: ["2i + 1, 2i + 2", "i + 1, i + 2", "i / 2", "2i, 3i"], answer: 0, explain: { en: "Level-by-level layout: no pointers, just arithmetic. The parent is ⌊(i − 1) / 2⌋.", fr: "Rangement niveau par niveau : pas de pointeurs, juste du calcul. Le parent est ⌊(i − 1) / 2⌋." } },
  { id: "heap-q3", question: { en: "Extracting the minimum costs…", fr: "Extraire le minimum coûte…" }, choices: ["O(1)", "O(log n)", "O(n)"], answer: 1, explain: { en: "The last item moves to the root and sinks down one level per swap: the height is log n.", fr: "Le dernier élément passe à la racine et descend d'un niveau par échange : la hauteur est log n." } },
  { id: "heap-q4", question: { en: "Peeking at the minimum costs…", fr: "Consulter le minimum coûte…" }, choices: ["O(1)", "O(log n)", "O(n)"], answer: 0, explain: { en: "It is always arr[0].", fr: "C'est toujours arr[0]." } },
  {
    id: "heap-q5",
    question: { en: "Is the array of a min-heap sorted?", fr: "Le tableau d'un tas-min est-il trié ?" },
    choices: [
      { en: "No: only parent ≤ children is guaranteed", fr: "Non : seul parent ≤ enfants est garanti" },
      { en: "Yes, always", fr: "Oui, toujours" },
      { en: "Only after an extract", fr: "Seulement après une extraction" },
    ],
    answer: 0,
    explain: { en: "[1, 5, 2] is a valid min-heap and is not sorted. That weaker rule is why insert is only O(log n).", fr: "[1, 5, 2] est un tas-min valide et n'est pas trié. Cette règle plus faible explique que l'insertion ne coûte que O(log n)." },
  },
];
