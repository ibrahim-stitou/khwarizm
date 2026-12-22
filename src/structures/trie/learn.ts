import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "Autocomplete and prefix search: walk the prefix once, everything below is a match.", fr: "Autocomplétion et recherche par préfixe : on suit le préfixe une fois, tout ce qui est dessous correspond." },
    { en: "Spell checkers and word games (Boggle, crosswords).", fr: "Correcteurs orthographiques et jeux de mots (Boggle, mots croisés)." },
    { en: "Longest-prefix matching, as routers do with IP addresses.", fr: "Correspondance du plus long préfixe, comme les routeurs avec les adresses IP." },
  ],
  avoidWhen: [
    { en: "You only do exact lookups: a hash set uses far less memory.", fr: "Vous ne faites que des recherches exactes : un ensemble haché consomme bien moins de mémoire." },
    { en: "Few words, or memory is tight: a sorted array with binary search is enough.", fr: "Peu de mots, ou mémoire comptée : un tableau trié avec recherche dichotomique suffit." },
  ],
  interview: [
    { title: { en: "Implement a trie", fr: "Coder un trie" }, idea: { en: "Each node holds a map of children and an \"end of word\" flag. insert, search and startsWith all walk one character at a time.", fr: "Chaque nœud contient une table d'enfants et un drapeau « fin de mot ». insert, search et startsWith avancent caractère par caractère." } },
    { title: { en: "Word search II", fr: "Recherche de mots II" }, idea: { en: "Put the dictionary in a trie, then DFS the grid: stop as soon as the path is not a prefix.", fr: "Mettez le dictionnaire dans un trie, puis faites un DFS sur la grille : arrêtez dès que le chemin n'est plus un préfixe." } },
    { title: { en: "Longest common prefix", fr: "Plus long préfixe commun" }, idea: { en: "Insert all words, then walk down while the node has exactly one child and is not the end of a word.", fr: "Insérez tous les mots, puis descendez tant que le nœud a un seul enfant et n'est pas une fin de mot." } },
  ],
};
