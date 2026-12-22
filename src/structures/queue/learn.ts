import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "Jobs must be handled in arrival order: printers, requests, messages.", fr: "Les tâches doivent être traitées dans l'ordre d'arrivée : impressions, requêtes, messages." },
    { en: "Breadth-first search: exploring level by level, shortest path in hops.", fr: "Parcours en largeur : explorer niveau par niveau, plus court chemin en nombre d'étapes." },
    { en: "Buffering between a producer and a consumer that run at different speeds.", fr: "Tampon entre un producteur et un consommateur qui vont à des vitesses différentes." },
  ],
  avoidWhen: [
    { en: "Some items are more urgent than others: use a heap (priority queue).", fr: "Certains éléments sont plus urgents que d'autres : prenez un tas (file de priorité)." },
    { en: "A plain array with shift() costs O(n) per dequeue: use a circular buffer or a deque.", fr: "Un simple tableau avec shift() coûte O(n) par défilement : prenez un tampon circulaire ou une deque." },
  ],
  interview: [
    { title: { en: "Queue from two stacks", fr: "File avec deux piles" }, idea: { en: "Push into an \"in\" stack; to dequeue, pour \"in\" into \"out\" only when \"out\" is empty. Amortized O(1).", fr: "Empilez dans une pile « entrée » ; pour défiler, videz « entrée » dans « sortie » seulement quand « sortie » est vide. O(1) amorti." } },
    { title: { en: "Recent calls in the last 3 s", fr: "Appels des 3 dernières secondes" }, idea: { en: "Enqueue each timestamp, dequeue from the front while it is too old: the queue length is the answer.", fr: "Enfilez chaque horodatage, défilez à l'avant tant qu'il est trop vieux : la longueur de la file est la réponse." } },
    { title: { en: "Rotting oranges (grid BFS)", fr: "Oranges pourries (BFS sur grille)" }, idea: { en: "Multi-source BFS: start with every rotten cell in the queue; each wave of the queue is one minute.", fr: "BFS multi-source : mettez toutes les cases pourries dans la file au départ ; chaque vague de la file vaut une minute." } },
  ],
};
