import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "Frequent inserts and deletes at the ends, or next to a node you already hold: O(1), nothing shifts.", fr: "Insertions et suppressions fréquentes aux extrémités, ou à côté d'un nœud déjà en main : O(1), rien ne bouge." },
    { en: "As a building block: queues, LRU caches (with a hash map), hash-table chaining, adjacency lists.", fr: "Comme brique de base : files, caches LRU (avec une table de hachage), chaînage des tables de hachage, listes d'adjacence." },
  ],
  avoidWhen: [
    { en: "You need the i-th element or a binary search: following pointers is O(n). Use an array.", fr: "Il vous faut le i-ème élément ou une recherche dichotomique : suivre les pointeurs coûte O(n). Prenez un tableau." },
    { en: "You scan big data often: scattered nodes cause cache misses, an array is many times faster.", fr: "Vous parcourez souvent beaucoup de données : les nœuds éparpillés provoquent des défauts de cache, un tableau est bien plus rapide." },
    { en: "Memory is tight: every node pays for an extra pointer.", fr: "La mémoire est comptée : chaque nœud paie un pointeur en plus." },
  ],
  interview: [
    { title: { en: "Reverse a linked list", fr: "Inverser une liste chaînée" }, idea: { en: "Walk with three pointers (prev, cur, next) and flip each arrow. O(n), O(1) memory.", fr: "Avancez avec trois pointeurs (prev, cur, next) et retournez chaque flèche. O(n), mémoire O(1)." } },
    { title: { en: "Detect a cycle", fr: "Détecter un cycle" }, idea: { en: "Floyd's tortoise and hare: one pointer moves 1 step, the other 2. If they ever meet, there is a loop.", fr: "Le lièvre et la tortue de Floyd : un pointeur avance de 1, l'autre de 2. S'ils se rencontrent, il y a une boucle." } },
    { title: { en: "Merge two sorted lists", fr: "Fusionner deux listes triées" }, idea: { en: "A dummy head, then always splice the smaller of the two current nodes. No new nodes needed.", fr: "Une tête factice, puis on raccroche toujours le plus petit des deux nœuds courants. Aucun nouveau nœud." } },
  ],
};
