import type { Locale, LocalizedText } from "@/engine/types";

/** The companion course: one PDF per language, served from public/course/, same page numbers. */
export const COURSE_PDF: LocalizedText = { en: "/course/dsa-python-en.pdf", fr: "/course/dsa-python-fr.pdf" };
export const COURSE_PAGES = 108;

export interface CourseChapter {
  n: number;
  /** PDF page where the chapter starts (printed numbers match PDF pages). */
  page: number;
  title: LocalizedText;
  /** Where to practise it in Khwarizm, if anywhere. */
  practice?: string;
}

export interface CoursePart {
  title: LocalizedText;
  chapters: CourseChapter[];
}

const c = (n: number, page: number, fr: string, en: string, practice?: string): CourseChapter => ({ n, page, title: { fr, en }, practice });

export const COURSE: readonly CoursePart[] = [
  {
    title: { fr: "Les bases", en: "The basics" },
    chapters: [
      c(1, 5, "Complexité et notation Big-O", "Complexity and Big-O notation", "/cheatsheet/"),
      c(2, 8, "La boîte à outils Python", "The Python toolbox"),
    ],
  },
  {
    title: { fr: "Les structures de données", en: "Data structures" },
    chapters: [
      c(3, 11, "Tableaux et listes dynamiques", "Arrays and dynamic lists", "/lab/array/"),
      c(4, 14, "Chaînes de caractères", "Strings"),
      c(5, 16, "Tables de hachage (dict et set)", "Hash tables (dict and set)", "/lab/hash-table/"),
      c(6, 19, "Listes chaînées", "Linked lists", "/lab/linked-list/"),
      c(7, 24, "Piles (stack)", "Stacks", "/lab/stack/"),
      c(8, 27, "Files et deques (queue)", "Queues and deques", "/lab/queue/"),
      c(9, 29, "Arbres binaires", "Binary trees", "/lab/bst/"),
      c(10, 34, "Arbres binaires de recherche (BST)", "Binary search trees (BST)", "/lab/bst/"),
      c(11, 38, "Arbres équilibrés : AVL et rouge-noir", "Balanced trees: AVL and red-black", "/lab/avl/"),
      c(12, 41, "Tas et files de priorité (heap)", "Heaps and priority queues", "/lab/heap/"),
      c(13, 45, "Trie (arbre de préfixes)", "Trie (prefix tree)", "/lab/trie/"),
      c(14, 47, "Graphes : représentation", "Graphs: representation", "/lab/graph/"),
      c(15, 50, "Union-Find (ensembles disjoints)", "Union-Find (disjoint sets)", "/lab/union-find/"),
      c(16, 52, "Structures avancées : LRU, Fenwick, segment tree", "Advanced: LRU, Fenwick, segment tree"),
    ],
  },
  {
    title: { fr: "Les algorithmes", en: "Algorithms" },
    chapters: [
      c(17, 56, "Récursivité", "Recursion"),
      c(18, 58, "Recherche binaire", "Binary search"),
      c(19, 61, "Algorithmes de tri", "Sorting algorithms", "/lab/sorting/"),
      c(20, 65, "Deux pointeurs (two pointers)", "Two pointers"),
      c(21, 68, "Fenêtre glissante (sliding window)", "Sliding window"),
      c(22, 70, "Sommes de préfixe et algorithme de Kadane", "Prefix sums and Kadane's algorithm"),
      c(23, 72, "Pile monotone et intervalles", "Monotonic stack and intervals", "/lab/stack/"),
      c(24, 75, "Parcours de graphes : BFS et DFS", "Graph traversal: BFS and DFS", "/lab/graph/"),
      c(25, 78, "Tri topologique et détection de cycle", "Topological sort and cycle detection", "/lab/graph/"),
      c(26, 80, "Plus courts chemins : Dijkstra, Bellman-Ford, Floyd-Warshall", "Shortest paths: Dijkstra, Bellman-Ford, Floyd-Warshall", "/lab/graph/"),
      c(27, 83, "Arbre couvrant minimal : Kruskal et Prim", "Minimum spanning tree: Kruskal and Prim", "/lab/graph/"),
      c(28, 85, "Backtracking", "Backtracking"),
      c(29, 88, "Programmation dynamique (DP)", "Dynamic programming (DP)"),
      c(30, 94, "Algorithmes gloutons (greedy)", "Greedy algorithms"),
      c(31, 96, "Manipulation de bits et mathématiques utiles", "Bit tricks and useful maths"),
    ],
  },
  {
    title: { fr: "Réussir l'entretien", en: "Acing the interview" },
    chapters: [
      c(32, 99, "La méthode pendant l'entretien", "The method during the interview"),
      c(33, 101, "Reconnaître le bon pattern", "Spotting the right pattern", "/choose/"),
      c(34, 102, "Programme d'entraînement", "Training plan"),
      c(35, 105, "Questions de cours fréquentes", "Frequent theory questions"),
      c(36, 107, "Fiches de révision", "Revision sheets"),
    ],
  },
];

export const chapterUrl = (page: number, locale: Locale) => `${COURSE_PDF[locale]}#page=${page}`;

/** Every chapter, in reading order. */
export const CHAPTERS: readonly CourseChapter[] = COURSE.flatMap((p) => p.chapters);

/** Problems solved step by step in the course, numbered 1 to this. */
export const COURSE_PROBLEMS = 52;

/** URL name of a chapter: its English title without what follows ":" or "(". */
export const chapterSlug = (ch: CourseChapter) =>
  ch.title.en
    .replace(/[:(].*$/, "")
    .toLowerCase()
    .replaceAll("'", "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const chapterHref = (ch: CourseChapter) => `/course/${chapterSlug(ch)}/`;

/** Ids of the progress store. */
export const readId = (n: number) => `chapter:${n}`;
export const solveId = (n: number) => `solve:${n}`;

/** The first chapter that practises this lab, for a "read the chapter" link. */
export function chapterFor(slug: string): CourseChapter | undefined {
  const href = `/lab/${slug}/`;
  for (const part of COURSE) for (const ch of part.chapters) if (ch.practice === href) return ch;
  return undefined;
}
