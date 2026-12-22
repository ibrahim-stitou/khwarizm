import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "You read by position a lot: index access is O(1).", fr: "Vous lisez souvent par position : l'accès par indice est en O(1)." },
    { en: "You mostly append at the end, then loop over everything (logs, results).", fr: "Vous ajoutez surtout à la fin, puis parcourez tout (journaux, résultats)." },
    { en: "Speed of scans matters: contiguous memory is the most cache-friendly layout there is.", fr: "La vitesse de parcours compte : la mémoire contiguë est la disposition la plus favorable au cache." },
  ],
  avoidWhen: [
    { en: "Many inserts or deletes at the front or in the middle: each one shifts O(n) items. Use a linked list or a deque.", fr: "Beaucoup d'insertions ou suppressions au début ou au milieu : chacune décale O(n) éléments. Prenez une liste chaînée ou une deque." },
    { en: "You keep asking \"is x in there?\": a scan is O(n), a hash set answers in O(1).", fr: "Vous demandez sans cesse « x est-il dedans ? » : un parcours coûte O(n), un ensemble haché répond en O(1)." },
  ],
  interview: [
    { title: { en: "Two Sum on a sorted array", fr: "Two Sum sur un tableau trié" }, idea: { en: "Two pointers, one at each end: move the left one if the sum is too small, the right one if it is too big. O(n), no extra memory.", fr: "Deux pointeurs, un à chaque bout : avancez le gauche si la somme est trop petite, reculez le droit si elle est trop grande. O(n), sans mémoire en plus." } },
    { title: { en: "Maximum subarray (Kadane)", fr: "Sous-tableau maximal (Kadane)" }, idea: { en: "Keep a running sum and reset it to 0 when it goes negative: a negative prefix can only hurt what follows.", fr: "Gardez une somme courante et remettez-la à 0 quand elle devient négative : un préfixe négatif ne peut que nuire à la suite." } },
    { title: { en: "Remove duplicates in place", fr: "Supprimer les doublons sur place" }, idea: { en: "A slow \"write\" index and a fast \"read\" index: copy each new value to the write position. O(n), O(1) memory.", fr: "Un indice « écriture » lent et un indice « lecture » rapide : copiez chaque nouvelle valeur à la position d'écriture. O(n), mémoire O(1)." } },
  ],
};
