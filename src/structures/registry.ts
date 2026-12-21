import type { AnyStructure } from "@/engine/define";
import type { Category, LocalizedText } from "@/engine/types";
import { avl } from "./avl";
import { bst } from "./bst";
import { dynamicArray } from "./dynamic-array";
import { graph } from "./graph";
import { hashTable } from "./hash-table";
import { heap } from "./heap";
import { linkedList } from "./linked-list";
import { queue } from "./queue";
import { sorting } from "./sorting";
import { stack } from "./stack";
import { trie } from "./trie";

/**
 * The single list contributors touch: import your module and add it here.
 * Sorted by `meta.order`, which is the recommended learning path.
 */
export const STRUCTURES: readonly AnyStructure[] = [dynamicArray, stack, queue, linkedList, hashTable, bst, heap, avl, trie, graph, sorting].sort(
  (a, b) => a.meta.order - b.meta.order,
);

export const getStructure = (slug: string): AnyStructure | undefined => STRUCTURES.find((s) => s.meta.slug === slug);

/** The structure after this one on the learning path. */
export const nextStructure = (slug: string): AnyStructure | undefined => {
  const i = STRUCTURES.findIndex((s) => s.meta.slug === slug);
  return i >= 0 ? STRUCTURES[i + 1] : undefined;
};

/** Ideas for contributors: shown as "help wanted" on the landing page. */
export interface RoadmapEntry {
  readonly slug: string;
  readonly name: LocalizedText;
  readonly category: Category;
  readonly icon: string;
}

export const ROADMAP: readonly RoadmapEntry[] = [
  { slug: "red-black", name: { en: "Red-Black Tree", fr: "Arbre rouge-noir" }, category: "tree", icon: "GitFork" },
  { slug: "b-tree", name: { en: "B-Tree", fr: "B-arbre" }, category: "tree", icon: "Rows3" },
  { slug: "union-find", name: { en: "Union-Find", fr: "Union-Find" }, category: "graph", icon: "Waypoints" },
  { slug: "segment-tree", name: { en: "Segment Tree", fr: "Arbre de segments" }, category: "tree", icon: "Triangle" },
  { slug: "bloom-filter", name: { en: "Bloom Filter", fr: "Filtre de Bloom" }, category: "associative", icon: "Hash" },
  { slug: "skip-list", name: { en: "Skip List", fr: "Liste à saut" }, category: "linear", icon: "Spline" },
];
