import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  { id: "hash-q1", question: { en: "Average cost of looking up a key in a good hash table…", fr: "Coût moyen pour chercher une clé dans une bonne table de hachage…" }, choices: ["O(1)", "O(log n)", "O(n)"], answer: 0, explain: { en: "hash(key) gives the bucket directly; buckets stay short on average.", fr: "hash(clé) donne directement le seau ; les seaux restent courts en moyenne." } },
  {
    id: "hash-q2",
    question: { en: "A collision is when…", fr: "Une collision, c'est quand…" },
    choices: [
      { en: "Two different keys land in the same bucket", fr: "Deux clés différentes tombent dans le même seau" },
      { en: "The same key is inserted twice", fr: "La même clé est insérée deux fois" },
      { en: "The table is full", fr: "La table est pleine" },
    ],
    answer: 0,
    explain: { en: "Collisions are normal: chaining or probing handles them.", fr: "Les collisions sont normales : le chaînage ou le sondage les gèrent." },
  },
  { id: "hash-q3", question: { en: "Worst case, if every key collides, a lookup costs…", fr: "Dans le pire cas, si toutes les clés entrent en collision, une recherche coûte…" }, choices: ["O(1)", "O(log n)", "O(n)"], answer: 2, explain: { en: "Everything sits in one chain (or one probe run) that you scan item by item.", fr: "Tout se trouve dans une seule chaîne (ou une seule suite de sondages) qu'on parcourt élément par élément." } },
  {
    id: "hash-q4",
    question: { en: "Why resize when the load factor gets high?", fr: "Pourquoi agrandir quand le facteur de charge devient élevé ?" },
    choices: [
      { en: "To keep chains and probe runs short, so lookups stay O(1)", fr: "Pour garder chaînes et sondages courts, et les recherches en O(1)" },
      { en: "To keep keys sorted", fr: "Pour garder les clés triées" },
      { en: "To free memory", fr: "Pour libérer de la mémoire" },
    ],
    answer: 0,
    explain: { en: "More buckets for the same keys means fewer collisions per bucket.", fr: "Plus de seaux pour les mêmes clés, c'est moins de collisions par seau." },
  },
  {
    id: "hash-q5",
    question: { en: "Which question can a hash table NOT answer quickly?", fr: "À quelle question une table de hachage ne sait-elle PAS répondre vite ?" },
    choices: [
      { en: "All keys between 10 and 20", fr: "Toutes les clés entre 10 et 20" },
      { en: "Is 42 in the table?", fr: "42 est-il dans la table ?" },
      { en: "How many times does \"cat\" appear?", fr: "Combien de fois « chat » apparaît-il ?" },
      { en: "What is the value for key \"id\"?", fr: "Quelle est la valeur de la clé « id » ?" },
    ],
    answer: 0,
    explain: { en: "Hashing scatters keys on purpose: close values are not close in the table. Use a BST for ranges.", fr: "Le hachage éparpille les clés exprès : des valeurs proches ne sont pas proches dans la table. Prenez un ABR pour les intervalles." },
  },
];
