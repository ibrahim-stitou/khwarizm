import type { QuizQuestion } from "@/engine/types";

export const quiz: readonly QuizQuestion[] = [
  {
    id: "graph-q1",
    question: { en: "On an unweighted graph, BFS from A finds the shortest path in…", fr: "Sur un graphe non pondéré, le BFS depuis A trouve le plus court chemin en…" },
    choices: [
      { en: "Number of edges", fr: "Nombre d'arêtes" },
      { en: "Total weight", fr: "Poids total" },
      { en: "Alphabetical order", fr: "Ordre alphabétique" },
    ],
    answer: 0,
    explain: { en: "BFS explores in rings: everything 1 edge away, then 2, then 3…", fr: "Le BFS explore par cercles : tout ce qui est à 1 arête, puis 2, puis 3…" },
  },
  {
    id: "graph-q2",
    question: { en: "DFS keeps its frontier in…", fr: "Le DFS garde sa frontière dans…" },
    choices: [
      { en: "A stack (or the call stack, with recursion)", fr: "Une pile (ou la pile d'appels, en récursif)" },
      { en: "A queue", fr: "Une file" },
      { en: "A heap", fr: "Un tas" },
    ],
    answer: 0,
    explain: { en: "Last discovered, first explored: that is what makes it dive deep.", fr: "Dernier découvert, premier exploré : c'est ce qui le fait plonger en profondeur." },
  },
  { id: "graph-q3", question: { en: "BFS and DFS on adjacency lists cost…", fr: "BFS et DFS sur des listes d'adjacence coûtent…" }, choices: ["O(V + E)", "O(V²)", "O(E log V)", "O(V · E)"], answer: 0, explain: { en: "Each vertex is visited once and each edge is looked at once (twice if undirected).", fr: "Chaque sommet est visité une fois et chaque arête examinée une fois (deux si non orientée)." } },
  {
    id: "graph-q4",
    question: { en: "Dijkstra gives wrong answers when…", fr: "Dijkstra donne de mauvaises réponses quand…" },
    choices: [
      { en: "Some edge weights are negative", fr: "Certains poids sont négatifs" },
      { en: "The graph has cycles", fr: "Le graphe a des cycles" },
      { en: "The graph is undirected", fr: "Le graphe n'est pas orienté" },
    ],
    answer: 0,
    explain: { en: "It settles a node for good once picked; a negative edge found later could still improve it. Use Bellman-Ford.", fr: "Il fixe un nœud définitivement une fois choisi ; une arête négative trouvée plus tard pourrait encore l'améliorer. Prenez Bellman-Ford." },
  },
  {
    id: "graph-q5",
    question: { en: "A traversal without a \"visited\" set, on a graph with a cycle…", fr: "Un parcours sans ensemble « visités », sur un graphe avec un cycle…" },
    choices: [
      { en: "Loops forever", fr: "Boucle à l'infini" },
      { en: "Works, just slower", fr: "Fonctionne, juste plus lentement" },
      { en: "Skips the cycle", fr: "Saute le cycle" },
    ],
    answer: 0,
    explain: { en: "It keeps walking around the cycle, rediscovering the same nodes.", fr: "Il tourne autour du cycle en redécouvrant sans cesse les mêmes nœuds." },
  },
  {
    id: "graph-q6",
    question: { en: "A topological sort is possible only when the directed graph…", fr: "Un tri topologique n'est possible que si le graphe orienté…" },
    choices: [
      { en: "Has no cycle", fr: "N'a pas de cycle" },
      { en: "Is connected", fr: "Est connexe" },
      { en: "Has weighted edges", fr: "A des arêtes pondérées" },
    ],
    answer: 0,
    explain: { en: "In a cycle every node waits for another one: none can go first. Kahn's queue empties early, which is how it detects the cycle.", fr: "Dans un cycle, chaque nœud attend un autre : aucun ne peut passer en premier. La file de Kahn se vide trop tôt, c'est ainsi qu'il détecte le cycle." },
  },
  {
    id: "graph-q7",
    question: { en: "Kruskal considers an edge whose two ends are already in the same group. It…", fr: "Kruskal examine une arête dont les deux extrémités sont déjà dans le même groupe. Il…" },
    choices: [
      { en: "Skips it: it would close a loop", fr: "L'ignore : elle fermerait une boucle" },
      { en: "Keeps it if it is cheap", fr: "La garde si elle est bon marché" },
      { en: "Restarts with the next node", fr: "Recommence au nœud suivant" },
    ],
    answer: 0,
    explain: { en: "A spanning tree has no cycle. Union-find answers \"already connected?\" in almost O(1).", fr: "Un arbre couvrant n'a pas de cycle. L'union-find répond à « déjà reliés ? » en quasi O(1)." },
  },
];
