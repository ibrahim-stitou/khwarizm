import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  { id: "list-q1", question: { en: "Reaching the 6th node of a linked list costs…", fr: "Atteindre le 6e nœud d'une liste chaînée coûte…" }, choices: ["O(1)", "O(log n)", "O(n)"], answer: 2, explain: { en: "No address to compute: you follow next pointers one by one from the head.", fr: "Aucune adresse à calculer : on suit les pointeurs next un par un depuis la tête." } },
  { id: "list-q2", question: { en: "Inserting a new head costs…", fr: "Insérer une nouvelle tête coûte…" }, choices: ["O(1)", "O(log n)", "O(n)"], answer: 0, explain: { en: "New node → points to the old head → becomes the head. Nothing shifts.", fr: "Nouveau nœud → pointe vers l'ancienne tête → devient la tête. Rien ne bouge." } },
  {
    id: "list-q3",
    question: { en: "To unlink a node from a singly linked list, you need…", fr: "Pour détacher un nœud d'une liste simplement chaînée, il faut…" },
    choices: [
      { en: "The node just before it", fr: "Le nœud juste avant lui" },
      { en: "Its index", fr: "Son indice" },
      { en: "The tail", fr: "La queue" },
      { en: "Nothing else", fr: "Rien d'autre" },
    ],
    answer: 0,
    explain: { en: "prev.next = node.next: the arrow to rewire belongs to the previous node.", fr: "prev.next = node.next : la flèche à rebrancher appartient au nœud précédent." },
  },
  {
    id: "list-q4",
    question: { en: "Both are O(n): why is a linked list slower to scan than an array in practice?", fr: "Les deux sont en O(n) : pourquoi une liste chaînée se parcourt-elle plus lentement qu'un tableau en pratique ?" },
    choices: [
      { en: "Nodes are scattered in memory: cache misses", fr: "Les nœuds sont éparpillés en mémoire : défauts de cache" },
      { en: "Pointers must be sorted first", fr: "Les pointeurs doivent d'abord être triés" },
      { en: "Each step costs O(log n)", fr: "Chaque étape coûte O(log n)" },
    ],
    answer: 0,
    explain: { en: "Each next can jump anywhere in RAM; an array's neighbours arrive in the same cache line.", fr: "Chaque next peut sauter n'importe où en RAM ; les voisins d'un tableau arrivent dans la même ligne de cache." },
  },
  {
    id: "list-q5",
    question: { en: "Reversing a linked list in place costs…", fr: "Inverser une liste chaînée sur place coûte…" },
    choices: [
      { en: "O(n) time, O(1) extra memory", fr: "O(n) en temps, O(1) en mémoire" },
      { en: "O(n) time, O(n) extra memory", fr: "O(n) en temps, O(n) en mémoire" },
      { en: "O(n²) time", fr: "O(n²) en temps" },
    ],
    answer: 0,
    explain: { en: "One walk with three pointers (prev, cur, next) flips every arrow.", fr: "Un seul parcours avec trois pointeurs (prev, cur, next) retourne toutes les flèches." },
  },
];
