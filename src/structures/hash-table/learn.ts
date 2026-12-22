import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "\"Have I seen this before?\": membership tests, removing duplicates.", fr: "« Ai-je déjà vu ça ? » : tests d'appartenance, suppression des doublons." },
    { en: "Counting things: word frequencies, votes, visits.", fr: "Compter : fréquences de mots, votes, visites." },
    { en: "Looking up by key: caches, dictionaries, indexes, joins.", fr: "Chercher par clé : caches, dictionnaires, index, jointures." },
  ],
  avoidWhen: [
    { en: "You need keys in order or range queries (\"between 10 and 20\"): use a balanced BST or a sorted array.", fr: "Il vous faut les clés dans l'ordre ou des requêtes par intervalle (« entre 10 et 20 ») : prenez un ABR équilibré ou un tableau trié." },
    { en: "You search by prefix: use a trie.", fr: "Vous cherchez par préfixe : prenez un trie." },
    { en: "You need a guaranteed worst case: bad keys can collide and degrade to O(n).", fr: "Il vous faut un pire cas garanti : des clés malchanceuses peuvent toutes entrer en collision et tomber à O(n)." },
  ],
  interview: [
    { title: { en: "Two Sum", fr: "Two Sum" }, idea: { en: "One pass: for each x, look up target − x in a map of values already seen → index. O(n).", fr: "Un seul passage : pour chaque x, cherchez cible − x dans une table des valeurs déjà vues → indice. O(n)." } },
    { title: { en: "Group anagrams", fr: "Regrouper les anagrammes" }, idea: { en: "The key is the word's letters sorted (or a letter count): anagrams land in the same bucket.", fr: "La clé, c'est les lettres du mot triées (ou un comptage) : les anagrammes tombent dans le même seau." } },
    { title: { en: "Longest substring without repeats", fr: "Plus longue sous-chaîne sans répétition" }, idea: { en: "Sliding window plus a map of each character's last position: jump the left edge past a repeat.", fr: "Fenêtre glissante plus une table de la dernière position de chaque caractère : sautez le bord gauche après la répétition." } },
  ],
};
