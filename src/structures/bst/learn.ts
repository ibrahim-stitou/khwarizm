import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "Data must stay sorted while you insert and delete.", fr: "Les données doivent rester triées pendant les insertions et suppressions." },
    { en: "Range queries, floor and ceiling, predecessor and successor.", fr: "Requêtes par intervalle, plancher et plafond, prédécesseur et successeur." },
    { en: "You want sorted iteration for free: an in-order walk.", fr: "Vous voulez un parcours trié gratuitement : le parcours infixe." },
  ],
  avoidWhen: [
    { en: "Input may arrive already sorted: a plain BST degenerates into a list, O(n). Use AVL or red-black.", fr: "Les données peuvent arriver déjà triées : un ABR simple dégénère en liste, O(n). Prenez un AVL ou un rouge-noir." },
    { en: "You only do exact lookups: a hash table is faster.", fr: "Vous ne faites que des recherches exactes : une table de hachage est plus rapide." },
    { en: "You only ever need the minimum or maximum: a heap is simpler.", fr: "Vous n'avez besoin que du minimum ou du maximum : un tas est plus simple." },
  ],
  interview: [
    { title: { en: "Validate a BST", fr: "Valider un ABR" }, idea: { en: "Pass a (min, max) window down the tree. Comparing each node with its parent only is the classic trap.", fr: "Transmettez une fenêtre (min, max) en descendant. Comparer chaque nœud à son seul parent est le piège classique." } },
    { title: { en: "K-th smallest element", fr: "K-ième plus petit élément" }, idea: { en: "In-order traversal visits values in sorted order: stop at the k-th visit.", fr: "Le parcours infixe visite les valeurs dans l'ordre : arrêtez-vous à la k-ième visite." } },
    { title: { en: "Lowest common ancestor", fr: "Plus proche ancêtre commun" }, idea: { en: "From the root, go left while both values are smaller, right while both are bigger; the split point is the answer.", fr: "Depuis la racine, allez à gauche tant que les deux valeurs sont plus petites, à droite tant qu'elles sont plus grandes ; le point de séparation est la réponse." } },
  ],
};
