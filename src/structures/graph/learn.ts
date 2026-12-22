import type { Guide } from "@/engine/types";

export const guide: Guide = {
  useWhen: [
    { en: "Things linked by relationships: roads, friendships, web links, dependencies.", fr: "Des choses reliées entre elles : routes, amitiés, liens web, dépendances." },
    { en: "Questions about paths: is B reachable from A? What is the cheapest route?", fr: "Des questions de chemins : B est-il accessible depuis A ? Quelle est la route la moins chère ?" },
    { en: "Ordering tasks with \"must come before\" constraints (topological sort).", fr: "Ordonner des tâches avec des contraintes « doit venir avant » (tri topologique)." },
  ],
  avoidWhen: [
    { en: "Every item has exactly one parent: a tree is simpler.", fr: "Chaque élément a exactement un parent : un arbre est plus simple." },
    { en: "An adjacency matrix on a sparse graph wastes O(V²) memory: use adjacency lists.", fr: "Une matrice d'adjacence sur un graphe peu dense gaspille O(V²) de mémoire : prenez des listes d'adjacence." },
    { en: "Negative weights: Dijkstra gives wrong answers, use Bellman-Ford.", fr: "Poids négatifs : Dijkstra se trompe, prenez Bellman-Ford." },
  ],
  interview: [
    { title: { en: "Number of islands", fr: "Nombre d'îles" }, idea: { en: "A grid is a graph: each unvisited land cell starts a DFS/BFS flood fill. Count the fills.", fr: "Une grille est un graphe : chaque case de terre non visitée lance un remplissage DFS/BFS. Comptez les remplissages." } },
    { title: { en: "Course schedule", fr: "Planning de cours" }, idea: { en: "Courses are nodes, prerequisites are directed edges: it is possible exactly when there is no cycle (topological sort).", fr: "Les cours sont des nœuds, les prérequis des arêtes orientées : c'est possible exactement quand il n'y a pas de cycle (tri topologique)." } },
    { title: { en: "Clone a graph", fr: "Cloner un graphe" }, idea: { en: "DFS or BFS with a map original → copy, so each node is copied once even with cycles.", fr: "DFS ou BFS avec une table original → copie, pour copier chaque nœud une seule fois malgré les cycles." } },
  ],
};
