import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  { id: "stack-q1", question: { en: "push 1, push 2, push 3, then pop. What does pop return?", fr: "push 1, push 2, push 3, puis pop. Que renvoie pop ?" }, choices: ["1", "2", "3"], answer: 2, explain: { en: "Last in, first out: 3 was pushed last.", fr: "Dernier entré, premier sorti : 3 a été empilé en dernier." } },
  { id: "stack-q2", question: { en: "push A, push B, push C, pop, pop, push D. Bottom → top, the stack is…", fr: "push A, push B, push C, pop, pop, push D. Du bas vers le haut, la pile est…" }, choices: ["[A, D]", "[A, B, D]", "[D, A]", "[C, D]"], answer: 0, explain: { en: "The two pops remove C then B; D lands on A.", fr: "Les deux pop retirent C puis B ; D se pose sur A." } },
  {
    id: "stack-q3",
    question: { en: "Which problem is a stack the natural tool for?", fr: "Pour quel problème la pile est-elle l'outil naturel ?" },
    choices: [
      { en: "Checking that brackets match", fr: "Vérifier que les parenthèses correspondent" },
      { en: "Serving customers in arrival order", fr: "Servir les clients dans l'ordre d'arrivée" },
      { en: "Always taking the most urgent patient", fr: "Toujours prendre le patient le plus urgent" },
      { en: "Looking up a word's definition", fr: "Chercher la définition d'un mot" },
    ],
    answer: 0,
    explain: { en: "The last bracket opened must be the first one closed: that is LIFO. The others call for a queue, a heap and a hash table.", fr: "La dernière parenthèse ouverte doit être la première fermée : c'est du LIFO. Les autres demandent une file, un tas et une table de hachage." },
  },
  {
    id: "stack-q4",
    question: { en: "Popping an empty stack is called…", fr: "Dépiler une pile vide s'appelle…" },
    choices: [
      { en: "Underflow", fr: "Un dépassement par le bas (underflow)" },
      { en: "Overflow", fr: "Un débordement (overflow)" },
      { en: "A collision", fr: "Une collision" },
      { en: "A rotation", fr: "Une rotation" },
    ],
    answer: 0,
    explain: { en: "Underflow: there is nothing to take. Overflow is the opposite, pushing past a fixed capacity.", fr: "Underflow : il n'y a rien à prendre. L'overflow est l'inverse, empiler au-delà d'une capacité fixe." },
  },
  { id: "stack-q5", question: { en: "push, pop and peek on a stack of n items cost…", fr: "push, pop et peek sur une pile de n éléments coûtent…" }, choices: ["O(1)", "O(log n)", "O(n)"], answer: 0, explain: { en: "They only touch the top (push is O(1) amortized when the buffer grows).", fr: "Ils ne touchent que le sommet (push est en O(1) amorti quand le tableau grandit)." } },
];
