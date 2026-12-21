import type { AnyStructure } from "@/engine/define";
import type { Category, LocalizedText } from "@/engine/types";
import { stack } from "./stack";

/**
 * The single list contributors touch: import your module and add it here.
 * Order = order in the roadmap and the command palette.
 */
export const STRUCTURES: readonly AnyStructure[] = [stack];

export const getStructure = (slug: string): AnyStructure | undefined => STRUCTURES.find((s) => s.meta.slug === slug);

/** Planned structures, shown as "coming soon" so contributors can see what to build. */
export interface RoadmapEntry {
  readonly slug: string;
  readonly name: LocalizedText;
  readonly category: Category;
  readonly icon: string;
}

export const ROADMAP: readonly RoadmapEntry[] = [
  { slug: "dynamic-array", name: { en: "Dynamic Array", fr: "Tableau dynamique" }, category: "linear", icon: "Rows3" },
  { slug: "linked-list", name: { en: "Linked List", fr: "Liste chaînée" }, category: "linear", icon: "Link" },
  { slug: "queue", name: { en: "Queue & Deque", fr: "File & Deque" }, category: "linear", icon: "ArrowRightLeft" },
  { slug: "bst", name: { en: "Binary Search Tree", fr: "Arbre binaire de recherche" }, category: "tree", icon: "GitFork" },
  { slug: "avl", name: { en: "AVL Tree", fr: "Arbre AVL" }, category: "tree", icon: "Scale" },
  { slug: "heap", name: { en: "Binary Heap", fr: "Tas binaire" }, category: "tree", icon: "Triangle" },
  { slug: "hash-table", name: { en: "Hash Table", fr: "Table de hachage" }, category: "associative", icon: "Hash" },
  { slug: "graph", name: { en: "Graph (BFS · DFS · Dijkstra)", fr: "Graphe (BFS · DFS · Dijkstra)" }, category: "graph", icon: "Waypoints" },
  { slug: "trie", name: { en: "Trie", fr: "Trie (arbre préfixe)" }, category: "string", icon: "Spline" },
];
