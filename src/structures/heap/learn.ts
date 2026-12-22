import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "You repeatedly take the smallest (or largest): schedulers, triage, event simulation.", fr: "Vous prenez sans cesse le plus petit (ou le plus grand) : ordonnanceurs, triage, simulation d'événements." },
    { en: "Top-k problems and merging k sorted streams.", fr: "Problèmes de top-k et fusion de k flux triés." },
    { en: "Inside graph algorithms: Dijkstra and Prim use it as their frontier.", fr: "Dans les algorithmes de graphes : Dijkstra et Prim s'en servent comme frontière." },
  ],
  avoidWhen: [
    { en: "You search for arbitrary values: a heap only knows its top, search is O(n). Use a hash table or a BST.", fr: "Vous cherchez des valeurs quelconques : un tas ne connaît que son sommet, la recherche coûte O(n). Prenez une table de hachage ou un ABR." },
    { en: "You need everything sorted once: just sort the array.", fr: "Il vous faut tout trier une seule fois : triez simplement le tableau." },
  ],
  interview: [
    { title: { en: "K-th largest element", fr: "K-ième plus grand élément" }, idea: { en: "Keep a min-heap of size k: its top is the k-th largest. O(n log k).", fr: "Gardez un tas-min de taille k : son sommet est le k-ième plus grand. O(n log k)." } },
    { title: { en: "Merge k sorted lists", fr: "Fusionner k listes triées" }, idea: { en: "A heap holds the current head of each list; pop the smallest, push its successor.", fr: "Un tas contient la tête courante de chaque liste ; on extrait la plus petite, on insère sa suivante." } },
    { title: { en: "Median of a data stream", fr: "Médiane d'un flux" }, idea: { en: "A max-heap for the lower half, a min-heap for the upper half, kept within one element of each other.", fr: "Un tas-max pour la moitié basse, un tas-min pour la moitié haute, à un élément d'écart au plus." } },
  ],
};
