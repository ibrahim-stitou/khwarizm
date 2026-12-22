import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  { id: "queue-q1", question: { en: "enqueue 1, enqueue 2, enqueue 3, then dequeue. What comes out?", fr: "enfiler 1, enfiler 2, enfiler 3, puis défiler. Qu'est-ce qui sort ?" }, choices: ["1", "2", "3"], answer: 0, explain: { en: "First in, first out: 1 has waited the longest.", fr: "Premier entré, premier sorti : 1 attend depuis le plus longtemps." } },
  {
    id: "queue-q2",
    question: { en: "Why build a queue on a circular buffer?", fr: "Pourquoi construire une file sur un tampon circulaire ?" },
    choices: [
      { en: "So dequeue just moves the front index, without shifting items", fr: "Pour que défiler déplace juste l'indice de tête, sans décaler les éléments" },
      { en: "To keep the items sorted", fr: "Pour garder les éléments triés" },
      { en: "To allow access by index", fr: "Pour permettre l'accès par indice" },
      { en: "To use less memory than an array", fr: "Pour consommer moins de mémoire qu'un tableau" },
    ],
    answer: 0,
    explain: { en: "front and rear wrap around with a modulo, so both ends are O(1).", fr: "front et rear reviennent au début avec un modulo, donc les deux bouts sont en O(1)." },
  },
  {
    id: "queue-q3",
    question: { en: "Which algorithm is built on a queue?", fr: "Quel algorithme repose sur une file ?" },
    choices: [
      { en: "Breadth-first search (BFS)", fr: "Le parcours en largeur (BFS)" },
      { en: "Depth-first search (DFS)", fr: "Le parcours en profondeur (DFS)" },
      { en: "Binary search", fr: "La recherche dichotomique" },
      { en: "Quicksort", fr: "Le tri rapide" },
    ],
    answer: 0,
    explain: { en: "BFS explores nodes in the order it discovered them: first discovered, first explored.", fr: "Le BFS explore les nœuds dans l'ordre de découverte : premier découvert, premier exploré." },
  },
  { id: "queue-q4", question: { en: "In JavaScript, arr.shift() on an array of n items costs…", fr: "En JavaScript, arr.shift() sur un tableau de n éléments coûte…" }, choices: ["O(1)", "O(log n)", "O(n)"], answer: 2, explain: { en: "Every remaining item moves one slot left. Fine for small queues, a trap for big ones.", fr: "Chaque élément restant se décale d'une case vers la gauche. Bien pour les petites files, un piège pour les grandes." } },
  {
    id: "queue-q5",
    question: { en: "Patients must be seen by urgency, not by arrival. You need…", fr: "Les patients doivent passer par urgence, pas par arrivée. Il vous faut…" },
    choices: [
      { en: "A priority queue (heap)", fr: "Une file de priorité (tas)" },
      { en: "A plain queue", fr: "Une file simple" },
      { en: "A stack", fr: "Une pile" },
    ],
    answer: 0,
    explain: { en: "A plain queue only knows arrival order; a heap always hands out the most urgent first.", fr: "Une file simple ne connaît que l'ordre d'arrivée ; un tas donne toujours le plus urgent d'abord." },
  },
];
