import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "Sorting first unlocks binary search, duplicate removal, merging and sweeps.", fr: "Trier d'abord débloque la recherche dichotomique, la suppression des doublons, les fusions et les balayages." },
    { en: "Insertion sort for small or nearly sorted arrays: real libraries switch to it under about 16 items.", fr: "Le tri par insertion pour les petits tableaux ou presque triés : les vraies bibliothèques y passent sous environ 16 éléments." },
    { en: "Merge sort when you need stability, linked lists or data that does not fit in memory; quicksort for fast general-purpose sorting in memory.", fr: "Le tri fusion quand il faut la stabilité, des listes chaînées ou des données trop grosses pour la mémoire ; le tri rapide pour trier vite en mémoire." },
  ],
  avoidWhen: [
    { en: "You only need the k smallest: a heap or quickselect is cheaper than a full sort.", fr: "Il vous faut seulement les k plus petits : un tas ou quickselect coûte moins qu'un tri complet." },
    { en: "You only need the min or max: one O(n) pass.", fr: "Il vous faut seulement le min ou le max : un seul passage en O(n)." },
    { en: "Keys are small integers: counting sort runs in O(n + k).", fr: "Les clés sont de petits entiers : le tri par comptage tourne en O(n + k)." },
  ],
  interview: [
    { title: { en: "Merge intervals", fr: "Fusionner des intervalles" }, idea: { en: "Sort by start, then sweep: extend the last interval while the next one overlaps.", fr: "Triez par début, puis balayez : prolongez le dernier intervalle tant que le suivant le chevauche." } },
    { title: { en: "K-th largest with quickselect", fr: "K-ième plus grand avec quickselect" }, idea: { en: "Partition like quicksort but recurse only into the side holding k: O(n) on average.", fr: "Partitionnez comme le tri rapide mais ne descendez que du côté qui contient k : O(n) en moyenne." } },
    { title: { en: "Sort colors (Dutch flag)", fr: "Trier les couleurs (drapeau néerlandais)" }, idea: { en: "Three pointers (low, mid, high) sort 0s, 1s and 2s in a single pass.", fr: "Trois pointeurs (bas, milieu, haut) trient les 0, 1 et 2 en un seul passage." } },
  ],
};
