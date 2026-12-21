import type { AnyStructure, OpaqueState } from "@/engine/define";
import type { LocalizedText, OpArg, Step } from "@/engine/types";
import { totalCost } from "@/engine/types";
import { getStructure } from "@/structures/registry";

/**
 * Duel mode: two structures receive the "same" request, round after round,
 * and their real costs race side by side. Each round names the operation
 * each side uses for that request (an array prepends, a list inserts at head).
 */
export interface DuelSide {
  readonly slug: string;
  readonly seed: readonly number[];
  /** Silent operations applied before round 1 (e.g. switch a hash table to probing). */
  readonly setup?: readonly { readonly op: string; readonly arg: OpArg }[];
  readonly label?: LocalizedText;
}

export interface DuelRound {
  readonly request: LocalizedText;
  readonly a: { readonly op: string; readonly arg: OpArg };
  readonly b: { readonly op: string; readonly arg: OpArg };
}

export interface Duel {
  readonly id: string;
  readonly title: LocalizedText;
  readonly question: LocalizedText;
  readonly a: DuelSide;
  readonly b: DuelSide;
  readonly rounds: readonly DuelRound[];
  /** Shown once every round is played. */
  readonly verdict: LocalizedText;
}

const t = (en: string, fr: string): LocalizedText => ({ en, fr });
const same = (op: string, arg: OpArg) => ({ a: { op, arg }, b: { op, arg } });
const SORT_SEED = [29, 10, 14, 37, 13, 5, 33, 20, 48, 2];

export const DUELS: readonly Duel[] = [
  {
    id: "array-vs-list",
    title: t("Array vs Linked List", "Tableau vs Liste chaînée"),
    question: t("Who wins at the front? And at the back?", "Qui gagne au début ? Et à la fin ?"),
    a: { slug: "array", seed: [3, 8] },
    b: { slug: "linked-list", seed: [3, 8] },
    rounds: [
      ...[7, 2, 9].map((v) => ({ request: t(`Add ${v} at the front`, `Ajouter ${v} au début`), a: { op: "prepend", arg: v }, b: { op: "insertHead", arg: v } })),
      ...[4, 6, 0].map((v) => ({ request: t(`Add ${v} at the end`, `Ajouter ${v} à la fin`), a: { op: "append", arg: v }, b: { op: "insertTail", arg: v } })),
    ],
    verdict: t(
      "The list adds at the front in constant time while the array shifts everything. At the end it flips: the array writes one cell, the list walks the whole chain (no tail pointer). There is no best structure, only the best one for your operations.",
      "La liste ajoute au début en temps constant pendant que le tableau décale tout. À la fin, c'est l'inverse : le tableau écrit une case, la liste parcourt toute la chaîne (pas de pointeur de queue). Il n'y a pas de meilleure structure, seulement la meilleure pour vos opérations.",
    ),
  },
  {
    id: "bst-vs-avl",
    title: t("BST vs AVL on sorted data", "BST vs AVL sur des données triées"),
    question: t("Insert 10, 20, 30… in order. What happens to each tree?", "On insère 10, 20, 30… dans l'ordre. Que devient chaque arbre ?"),
    a: { slug: "bst", seed: [] },
    b: { slug: "avl", seed: [] },
    rounds: [
      ...[10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99].map((v) => ({ request: t(`Insert ${v}`, `Insérer ${v}`), ...same("insert", v) })),
      ...[99, 90, 75].map((v) => ({ request: t(`Search ${v}`, `Chercher ${v}`), ...same("search", v) })),
    ],
    verdict: t(
      "Sorted input turns the plain BST into a linked list: every insert and search walks the whole spine, O(n). The AVL pays for rotations while inserting (sometimes more than the BST on a small tree!) but stays about log₂ n deep, so every search after that is cheap. Balancing is an investment: you pay at write time to read fast forever.",
      "Des données triées transforment le BST en liste chaînée : chaque insertion et recherche parcourt toute la colonne, O(n). L'AVL paie des rotations à l'insertion (parfois plus que le BST sur un petit arbre !) mais reste à environ log₂ n de profondeur, donc chaque recherche ensuite est rapide. L'équilibrage est un investissement : on paie à l'écriture pour lire vite ensuite.",
    ),
  },
  {
    id: "chaining-vs-probing",
    title: t("Chaining vs Linear probing", "Chaînage vs Sondage linéaire"),
    question: t("Same keys, all colliding. Which hash table suffers more?", "Mêmes clés, toutes en collision. Quelle table de hachage souffre le plus ?"),
    a: { slug: "hash-table", seed: [], label: t("Chaining", "Chaînage") },
    b: { slug: "hash-table", seed: [], setup: [{ op: "switch", arg: null }], label: t("Linear probing", "Sondage linéaire") },
    rounds: [
      ...[5, 12, 19, 26].map((v) => ({ request: t(`Insert ${v} (h = 5)`, `Insérer ${v} (h = 5)`), ...same("insert", v) })),
      { request: t("Insert 6, an innocent key", "Insérer 6, une clé innocente"), ...same("insert", 6) },
      { request: t("Search 26", "Chercher 26"), ...same("search", 26) },
      { request: t("Search 13 (absent)", "Chercher 13 (absente)"), ...same("search", 13) },
    ],
    verdict: t(
      "Chaining keeps collisions in their own bucket. Probing spills them into the neighbours, building a cluster that even unrelated keys like 6 must walk through. Both are O(1) on average; it is the clustering that hurts.",
      "Le chaînage garde les collisions dans leur case. Le sondage les déverse chez les voisins et forme un amas que même une clé sans rapport comme 6 doit traverser. Les deux sont O(1) en moyenne : c'est l'amas qui fait mal.",
    ),
  },
  {
    id: "insertion-vs-merge",
    title: t("Insertion sort vs Merge sort", "Tri par insertion vs Tri fusion"),
    question: t("O(n²) against O(n log n) on 10 values. Is the winner obvious?", "O(n²) contre O(n log n) sur 10 valeurs. Le gagnant est-il évident ?"),
    a: { slug: "sorting", seed: SORT_SEED, label: t("Insertion sort", "Tri par insertion") },
    b: { slug: "sorting", seed: SORT_SEED, label: t("Merge sort", "Tri fusion") },
    rounds: [
      { request: t("Sort shuffled values", "Trier des valeurs mélangées"), a: { op: "insertion", arg: null }, b: { op: "merge", arg: null } },
      { request: t("Sort them again (already sorted)", "Les retrier (déjà triées)"), a: { op: "insertion", arg: null }, b: { op: "merge", arg: null } },
      { request: t("Reverse them", "Les inverser"), ...same("reverse", null) },
      { request: t("Sort the reversed values", "Trier les valeurs inversées"), a: { op: "insertion", arg: null }, b: { op: "merge", arg: null } },
    ],
    verdict: t(
      "Surprise: on 10 values insertion sort wins twice, and crushes merge sort on sorted input (n − 1 comparisons, nothing moves). Merge sort only pulls ahead on the reversed worst case, because it pays to copy every value into a helper array. Big-O describes growth, not small inputs: at n = 1,000, n² is 100× more than n log n. That is why Python's Timsort and C++'s introsort switch to insertion sort for small pieces.",
      "Surprise : sur 10 valeurs, le tri par insertion gagne deux fois, et écrase le tri fusion sur des données triées (n − 1 comparaisons, rien ne bouge). Le tri fusion ne passe devant que dans le pire cas inversé, car il paie la copie de chaque valeur dans un tableau d'aide. Le Big-O décrit la croissance, pas les petites entrées : à n = 1 000, n² vaut 100× n log n. C'est pourquoi Timsort (Python) et l'introsort (C++) passent au tri par insertion pour les petits morceaux.",
    ),
  },
  {
    id: "bubble-vs-quick",
    title: t("Bubble sort vs Quicksort", "Tri à bulles vs Tri rapide"),
    question: t("Quicksort is fast. Always?", "Le tri rapide est rapide. Toujours ?"),
    a: { slug: "sorting", seed: SORT_SEED, label: t("Bubble sort", "Tri à bulles") },
    b: { slug: "sorting", seed: SORT_SEED, label: t("Quicksort", "Tri rapide") },
    rounds: [
      { request: t("Sort shuffled values", "Trier des valeurs mélangées"), a: { op: "bubble", arg: null }, b: { op: "quick", arg: null } },
      { request: t("Sort them again (already sorted)", "Les retrier (déjà triées)"), a: { op: "bubble", arg: null }, b: { op: "quick", arg: null } },
      { request: t("Reverse them", "Les inverser"), ...same("reverse", null) },
      { request: t("Sort the reversed values", "Trier les valeurs inversées"), a: { op: "bubble", arg: null }, b: { op: "quick", arg: null } },
    ],
    verdict: t(
      "Quicksort wins on shuffled and reversed data, by a wide margin. But on already sorted data the humble bubble sort stops after one pass with no swap, while quicksort (pivot = last value) splits every range into 0 and n − 1: its O(n²) worst case. Real libraries pick the pivot smarter (median of three, random) to dodge this trap.",
      "Le tri rapide gagne largement sur des données mélangées et inversées. Mais sur des données déjà triées, l'humble tri à bulles s'arrête après un passage sans échange, alors que le tri rapide (pivot = dernière valeur) coupe chaque plage en 0 et n − 1 : son pire cas O(n²). Les vraies bibliothèques choisissent mieux le pivot (médiane de trois, hasard) pour éviter ce piège.",
    ),
  },
];

export const getDuel = (id: string): Duel | undefined => DUELS.find((d) => d.id === id);

export interface SideRun {
  readonly structure: AnyStructure;
  readonly state: OpaqueState;
  readonly steps: readonly Step[];
  /** Cost of the last round on this side. */
  readonly cost: number;
  readonly total: number;
  readonly perRound: readonly number[];
}

export function startSide(side: DuelSide): SideRun {
  const structure = getStructure(side.slug);
  if (!structure) throw new Error(`Unknown structure ${side.slug}`);
  let state = structure.create(side.seed);
  for (const s of side.setup ?? []) {
    const op = structure.operations.find((o) => o.id === s.op);
    if (op) state = op.run(state, s.arg).state;
  }
  return { structure, state, steps: [{ scene: structure.render(state), line: null, caption: { key: "" }, cost: { reads: 0, writes: 0, comparisons: 0, allocations: 0 } }], cost: 0, total: 0, perRound: [] };
}

export function playSide(run: SideRun, op: string, arg: OpArg): SideRun {
  const def = run.structure.operations.find((o) => o.id === op);
  if (!def) throw new Error(`Unknown operation ${op} on ${run.structure.meta.slug}`);
  const res = def.run(run.state, arg);
  const last = res.steps[res.steps.length - 1];
  const cost = last ? totalCost(last.cost) : 0;
  return { ...run, state: res.state, steps: res.steps, cost, total: run.total + cost, perRound: [...run.perRound, cost] };
}
