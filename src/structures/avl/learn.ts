import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "You need sorted-map guarantees, O(log n) in the worst case, whatever the insertion order.", fr: "Il vous faut les garanties d'une table triée, O(log n) dans le pire cas, quel que soit l'ordre d'insertion." },
    { en: "Reads dominate writes: AVL is more strictly balanced than red-black, so lookups are a bit shorter.", fr: "Les lectures dominent les écritures : l'AVL est plus strictement équilibré que le rouge-noir, donc les recherches sont un peu plus courtes." },
  ],
  avoidWhen: [
    { en: "Writes dominate: a red-black tree rotates less on insert and delete.", fr: "Les écritures dominent : un arbre rouge-noir fait moins de rotations." },
    { en: "Data lives on disk: a B-tree keeps the tree shallow with wide nodes.", fr: "Les données sont sur disque : un B-arbre garde l'arbre peu profond avec des nœuds larges." },
    { en: "Order does not matter: a hash table is simpler and faster.", fr: "L'ordre n'a pas d'importance : une table de hachage est plus simple et plus rapide." },
  ],
  interview: [
    { title: { en: "Is this tree height-balanced?", fr: "Cet arbre est-il équilibré ?" }, idea: { en: "Post-order: return each subtree's height, or −1 as soon as a node's children differ by more than 1. O(n).", fr: "Postfixe : renvoyez la hauteur de chaque sous-arbre, ou −1 dès que les enfants d'un nœud diffèrent de plus de 1. O(n)." } },
    { title: { en: "Sorted array to balanced BST", fr: "Tableau trié vers ABR équilibré" }, idea: { en: "The middle element becomes the root; recurse on each half.", fr: "L'élément du milieu devient la racine ; on recommence sur chaque moitié." } },
    { title: { en: "Implement a rotation", fr: "Coder une rotation" }, idea: { en: "Rotate right: the left child becomes the root, and its right subtree moves under the old root. Three pointer moves.", fr: "Rotation droite : l'enfant gauche devient la racine, et son sous-arbre droit passe sous l'ancienne racine. Trois pointeurs à déplacer." } },
  ],
};
