import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  { id: "trie-q1", question: { en: "Searching a word of length k in a trie holding n words costs…", fr: "Chercher un mot de longueur k dans un trie de n mots coûte…" }, choices: ["O(k)", "O(log n)", "O(n)", "O(n · k)"], answer: 0, explain: { en: "One step per character: the number of words does not matter.", fr: "Une étape par caractère : le nombre de mots n'a pas d'importance." } },
  {
    id: "trie-q2",
    question: { en: "How does a trie know that \"car\" is a word when \"cart\" is also stored?", fr: "Comment un trie sait-il que « car » est un mot alors que « cart » est aussi stocké ?" },
    choices: [
      { en: "The \"r\" node carries an end-of-word flag", fr: "Le nœud « r » porte un drapeau de fin de mot" },
      { en: "It counts the letters", fr: "Il compte les lettres" },
      { en: "\"car\" is stored twice", fr: "« car » est stocké deux fois" },
    ],
    answer: 0,
    explain: { en: "Without the flag, every prefix would look like a word.", fr: "Sans ce drapeau, chaque préfixe ressemblerait à un mot." },
  },
  { id: "trie-q3", question: { en: "Insert \"car\", \"cat\" and \"cart\". How many nodes, not counting the root?", fr: "Insérez « car », « cat » et « cart ». Combien de nœuds, sans compter la racine ?" }, choices: ["5", "7", "10", "3"], answer: 0, explain: { en: "c → a → r → t, plus t under a: shared prefixes are stored once.", fr: "c → a → r → t, plus t sous a : les préfixes communs sont stockés une seule fois." } },
  {
    id: "trie-q4",
    question: { en: "A trie's main drawback is…", fr: "Le principal défaut d'un trie est…" },
    choices: [
      { en: "Memory: many nodes and child pointers", fr: "La mémoire : beaucoup de nœuds et de pointeurs" },
      { en: "Slow exact lookups", fr: "Des recherches exactes lentes" },
      { en: "It cannot store duplicates", fr: "Il ne peut pas stocker de doublons" },
    ],
    answer: 0,
    explain: { en: "Each character can cost a node with its own table of children.", fr: "Chaque caractère peut coûter un nœud avec sa propre table d'enfants." },
  },
  {
    id: "trie-q5",
    question: { en: "Which feature is a trie built for?", fr: "Pour quelle fonctionnalité un trie est-il fait ?" },
    choices: [
      { en: "Autocomplete in a search box", fr: "L'autocomplétion d'une barre de recherche" },
      { en: "Sorting numbers", fr: "Trier des nombres" },
      { en: "Shortest path on a map", fr: "Le plus court chemin sur une carte" },
    ],
    answer: 0,
    explain: { en: "Walk the typed prefix once, then everything below that node is a suggestion.", fr: "On suit le préfixe tapé une fois, puis tout ce qui est sous ce nœud est une suggestion." },
  },
];
