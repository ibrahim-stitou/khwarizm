import { guide } from "./learn";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge, LocalizedText, SnippetSource } from "@/engine/types";
import { createGraph, graphOperations, graphScene, MAPS, nodeIds, type GraphState } from "./logic";

const messages: Record<string, LocalizedText> = {
  "panel.queue": { en: "Queue (FIFO)", fr: "File (FIFO)" },
  "panel.stack": { en: "Stack (LIFO)", fr: "Pile (LIFO)" },
  "panel.order": { en: "Visit order", fr: "Ordre de visite" },
  "panel.dist": { en: "Distance table", fr: "Table des distances" },
  "graph.badStart": { en: "Pick a start node among: {ids}.", fr: "Choisissez un nœud de départ parmi : {ids}." },
  "trav.predict": { en: "Starting at {start}, which node is visited second?", fr: "En partant de {start}, quel nœud est visité en deuxième ?" },
  "bfs.predict.explain": { en: "{node}: BFS takes the first neighbour queued (alphabetical here).", fr: "{node} : le BFS prend le premier voisin mis en file (ordre alphabétique ici)." },
  "dfs.predict.explain": { en: "{node}: DFS dives into the first neighbour straight away.", fr: "{node} : le DFS plonge immédiatement dans le premier voisin." },
  "bfs.init": { en: "BFS: put {start} in the queue. We'll explore in rings of increasing distance.", fr: "BFS : on met {start} dans la file. On explore par cercles de distance croissante." },
  "dfs.init": { en: "DFS: push {start} on the stack. We'll go as deep as possible before backtracking.", fr: "DFS : on empile {start}. On va aussi loin que possible avant de revenir en arrière." },
  "bfs.visit": { en: "Dequeue {node} and visit it.", fr: "On défile {node} et on le visite." },
  "dfs.visit": { en: "Pop {node} and visit it.", fr: "On dépile {node} et on le visite." },
  "bfs.discover": { en: "{node} is new: enqueue it (discovered from {from}).", fr: "{node} est nouveau : on l'enfile (découvert depuis {from})." },
  "dfs.discover": { en: "{node} is new: push it (discovered from {from}).", fr: "{node} est nouveau : on l'empile (découvert depuis {from})." },
  "bfs.done": { en: "Queue empty. Order: {order}. Each node and edge seen once: O(V + E).", fr: "File vide. Ordre : {order}. Chaque nœud et arête vus une fois : O(V + E)." },
  "dfs.done": { en: "Stack empty. Order: {order}. Same O(V + E), totally different shape.", fr: "Pile vide. Ordre : {order}. Même O(V + E), forme totalement différente." },
  "dij.init": { en: "Dijkstra: dist({start}) = 0, everything else ∞.", fr: "Dijkstra : dist({start}) = 0, tout le reste ∞." },
  "dij.pick": { en: "Closest unsettled node: {node} at {d}. Its distance is now final.", fr: "Nœud non fixé le plus proche : {node} à {d}. Sa distance est désormais définitive." },
  "dij.predict": { en: "Going through {u} costs +{w}. Will dist({v}) (currently {old}) improve?", fr: "Passer par {u} coûte +{w}. dist({v}) (actuellement {old}) va-t-elle s'améliorer ?" },
  "dij.predict.explain": { en: "{du} + {w} = {cand} vs {old}: keep the smaller.", fr: "{du} + {w} = {cand} contre {old} : on garde le plus petit." },
  "dij.relax": { en: "Relax {u}→{v}: {du} + {w} = {cand} < {old}. Better path found!", fr: "Relâchement {u}→{v} : {du} + {w} = {cand} < {old}. Meilleur chemin trouvé !" },
  "dij.keep": { en: "{u}→{v}: {du} + {w} = {cand} ≥ {old}. Keep the old route.", fr: "{u}→{v} : {du} + {w} = {cand} ≥ {old}. On garde l'ancienne route." },
  "dij.done": { en: "All reachable nodes settled. The green edges form the shortest-path tree from {start}.", fr: "Tous les nœuds accessibles sont fixés. Les arêtes vertes forment l'arbre des plus courts chemins depuis {start}." },
  "map.city": { en: "Map: City. A small road network.", fr: "Carte : Ville. Un petit réseau routier." },
  "map.trap": { en: "Map: The Trap. Fewest hops ≠ cheapest path…", fr: "Carte : Le Piège. Moins d'étapes ≠ chemin le moins cher…" },
  "map.ring": { en: "Map: Ring. A cycle with a hub in the middle.", fr: "Carte : Anneau. Un cycle avec un carrefour au centre." },
};

const code: Record<string, SnippetSource> = {
  bfs: {
    pseudo: `
      procedure BFS(G, start)
        queue ← [start]; seen ← {start}            @@init
        while queue not empty do
          u ← queue.dequeue(); visit(u)            @@visit
          for each v in neighbours(u) do
            if v ∉ seen then                       @@discover
              seen.add(v); queue.enqueue(v)        @@discover
    `,
    typescript: `
      bfs(start: string): string[] {
        const queue = [start], seen = new Set([start]); @@init
        const order: string[] = [];
        while (queue.length) {
          const u = queue.shift()!; order.push(u); @@visit
          for (const v of this.adj[u])
            if (!seen.has(v)) { seen.add(v); queue.push(v); } @@discover
        }
        return order;                              @@done
      }
    `,
    python: `
      def bfs(graph, start):
          queue, seen = deque([start]), {start}    @@init
          order = []
          while queue:
              u = queue.popleft(); order.append(u) @@visit
              for v in graph[u]:
                  if v not in seen:                @@discover
                      seen.add(v); queue.append(v) @@discover
          return order                             @@done
    `,
    java: `
      List<String> bfs(String start) {
          Deque<String> q = new ArrayDeque<>(List.of(start)); @@init
          Set<String> seen = new HashSet<>(List.of(start));   @@init
          List<String> order = new ArrayList<>();
          while (!q.isEmpty()) {
              String u = q.poll(); order.add(u);   @@visit
              for (String v : adj.get(u))
                  if (seen.add(v)) q.add(v);       @@discover
          }
          return order;                            @@done
      }
    `,
  },
  dfs: {
    pseudo: `
      procedure DFS(G, start)
        stack ← [start]; seen ← {start}            @@init
        while stack not empty do
          u ← stack.pop(); visit(u)                @@visit
          for each v in neighbours(u) do
            if v ∉ seen then                       @@discover
              seen.add(v); stack.push(v)           @@discover
    `,
    typescript: `
      dfs(start: string): string[] {
        const stack = [start], seen = new Set([start]); @@init
        const order: string[] = [];
        while (stack.length) {
          const u = stack.pop()!; order.push(u);   @@visit
          for (const v of [...this.adj[u]].reverse())
            if (!seen.has(v)) { seen.add(v); stack.push(v); } @@discover
        }
        return order;                              @@done
      }
    `,
    python: `
      def dfs(graph, start):
          stack, seen = [start], {start}           @@init
          order = []
          while stack:
              u = stack.pop(); order.append(u)     @@visit
              for v in reversed(graph[u]):
                  if v not in seen:                @@discover
                      seen.add(v); stack.append(v) @@discover
          return order                             @@done
    `,
  },
  dijkstra: {
    pseudo: `
      procedure DIJKSTRA(G, start)
        dist[*] ← ∞; dist[start] ← 0               @@init
        while some node is unsettled and reachable do
          u ← unsettled node with smallest dist    @@pick
          settle(u)
          for each (v, w) in neighbours(u) do
            if dist[u] + w < dist[v] then          @@relax
              dist[v] ← dist[u] + w; prev[v] ← u   @@relax
    `,
    typescript: `
      dijkstra(start: string): Map<string, number> {
        const dist = new Map([[start, 0]]);        @@init
        const pq = new MinHeap<[number, string]>([[0, start]]);
        while (pq.size) {
          const [d, u] = pq.pop()!;                @@pick
          if (d > (dist.get(u) ?? Infinity)) continue;
          for (const [v, w] of this.adj[u]) {
            const cand = d + w;
            if (cand < (dist.get(v) ?? Infinity)) { @@relax
              dist.set(v, cand); pq.push([cand, v]); @@relax
            }
          }
        }
        return dist;                               @@done
      }
    `,
    python: `
      def dijkstra(graph, start):
          dist = {start: 0}                        @@init
          pq = [(0, start)]
          while pq:
              d, u = heapq.heappop(pq)             @@pick
              if d > dist.get(u, inf): continue
              for v, w in graph[u]:
                  cand = d + w
                  if cand < dist.get(v, inf):      @@relax
                      dist[v] = cand; heapq.heappush(pq, (cand, v)) @@relax
          return dist                              @@done
    `,
  },
};

const challenges: Challenge<GraphState>[] = [
  {
    id: "graph-ripple",
    level: 1,
    title: { en: "Ripples in a pond", fr: "Ronds dans l'eau" },
    goal: { en: "Run BFS from A and watch it spread ring by ring.", fr: "Lancez un BFS depuis A et regardez-le s'étendre cercle par cercle." },
    hint: { en: "Type A, press BFS.", fr: "Tapez A, appuyez sur BFS." },
    demo: [{ op: "bfs", arg: "A" }],
    check: ({ history }) => history.some((h) => h.outcome === "bfs"),
  },
  {
    id: "graph-maze",
    level: 1,
    title: { en: "Explore the maze", fr: "Explorer le labyrinthe" },
    goal: { en: "Run DFS from A. Notice how it dives deep first.", fr: "Lancez un DFS depuis A. Remarquez qu'il plonge en profondeur d'abord." },
    hint: { en: "DFS uses a stack instead of a queue.", fr: "Le DFS utilise une pile au lieu d'une file." },
    demo: [{ op: "dfs", arg: "A" }],
    check: ({ history }) => history.some((h) => h.outcome === "dfs"),
  },
  {
    id: "graph-predict",
    level: 2,
    title: { en: "Queue or stack?", fr: "File ou pile ?" },
    goal: { en: "Correctly predict 2 answers in BFS, DFS or Dijkstra.", fr: "Prédisez correctement 2 réponses en BFS, DFS ou Dijkstra." },
    hint: { en: "The side panel shows the frontier.", fr: "Le panneau latéral montre la frontière." },
    check: ({ predicted }) => predicted >= 2,
  },
  {
    id: "graph-both",
    level: 2,
    title: { en: "Same graph, two shapes", fr: "Même graphe, deux formes" },
    goal: { en: "Run both BFS and DFS from the same start node.", fr: "Lancez BFS et DFS depuis le même nœud de départ." },
    hint: { en: "Compare the visit orders.", fr: "Comparez les ordres de visite." },
    check: ({ history }) => {
      const b = history.filter((h) => h.outcome === "bfs").map((h) => String(h.arg).toUpperCase());
      return history.some((h) => h.outcome === "dfs" && b.includes(String(h.arg).toUpperCase()));
    },
  },
  {
    id: "graph-gps",
    level: 3,
    title: { en: "Be the GPS", fr: "Soyez le GPS" },
    goal: { en: "Run Dijkstra from A on the City map.", fr: "Lancez Dijkstra depuis A sur la carte Ville." },
    hint: { en: "Always settle the closest unsettled node.", fr: "Fixez toujours le nœud non fixé le plus proche." },
    setup: [0],
    check: ({ history, state }) => state.map === 0 && history.some((h) => h.outcome === "dijkstra" && String(h.arg).toUpperCase() === "A"),
  },
  {
    id: "graph-trap",
    level: 3,
    title: { en: "The trap", fr: "Le piège" },
    goal: { en: "On the Trap map, run Dijkstra from A: the cheapest route to F is not the one with fewest hops.", fr: "Sur la carte Piège, lancez Dijkstra depuis A : la route la moins chère vers F n'est pas celle avec le moins d'étapes." },
    hint: { en: "Use Next map to reach The Trap.", fr: "Utilisez Carte suivante pour atteindre Le Piège." },
    check: ({ history }) => history.some((h) => h.outcome === "dijkstra-trap"),
  },
];

export const graph = defineStructure<GraphState>({
  meta: {
    slug: "graph",
    order: 10,
    name: { en: "Graph", fr: "Graphe" },
    tagline: { en: "Anything connected to anything. Explore it, find the shortest path.", fr: "N'importe quoi relié à n'importe quoi. Explorez-le, trouvez le plus court chemin." },
    category: "graph",
    difficulty: 3,
    icon: "Share2",
  },
  customSeed: false,
  limits: { maxSize: 7, valueMin: 0, valueMax: MAPS.length - 1 },
  defaultSeed: [0],
  sampleArg: "A",
  create: createGraph,
  size: (s) => nodeIds(s).length,
  render: (s) => graphScene(s),
  operations: graphOperations,
  messages,
  terms: {
    cur: { engineer: { en: "u", fr: "u" }, analogy: { en: "you are here", fr: "vous êtes ici" } },
  },
  analogy: {
    emoji: "🗺️",
    glyph: "📍",
    title: { en: "A city map", fr: "Un plan de ville" },
    story: {
      en: "Intersections are nodes, roads are edges, lengths are weights. BFS is a rumour spreading street by street, DFS is a tourist who never asks for directions, Dijkstra is your GPS.",
      fr: "Les carrefours sont des nœuds, les rues des arêtes, les longueurs des poids. Le BFS est une rumeur qui se répand rue par rue, le DFS un touriste qui ne demande jamais son chemin, Dijkstra votre GPS.",
    },
  },
  lesson: {
    summary: {
      en: "A graph is a set of nodes (vertices) connected by edges, optionally weighted or directed. Most graph algorithms are a traversal plus a clever frontier.",
      fr: "Un graphe est un ensemble de nœuds (sommets) reliés par des arêtes, éventuellement pondérées ou orientées. La plupart des algorithmes de graphes sont un parcours plus une frontière astucieuse.",
    },
    keyIdeas: [
      { en: "BFS = queue → shortest paths in number of edges.", fr: "BFS = file → plus courts chemins en nombre d'arêtes." },
      { en: "DFS = stack (or recursion) → cycles, topological order, connected components.", fr: "DFS = pile (ou récursion) → cycles, tri topologique, composantes connexes." },
      { en: "Dijkstra = priority queue → shortest weighted paths (non-negative weights).", fr: "Dijkstra = file de priorité → plus courts chemins pondérés (poids positifs)." },
    ],
    pitfalls: [
      { en: "Forgetting the visited set: infinite loops on cycles.", fr: "Oublier l'ensemble des visités : boucles infinies sur les cycles." },
      { en: "Dijkstra breaks with negative weights (use Bellman-Ford).", fr: "Dijkstra échoue avec des poids négatifs (utilisez Bellman-Ford)." },
      { en: "BFS shortest path ignores weights.", fr: "Le plus court chemin BFS ignore les poids." },
    ],
    realWorld: [
      { en: "GPS navigation, network routing", fr: "Navigation GPS, routage réseau" },
      { en: "Social networks (friends of friends)", fr: "Réseaux sociaux (amis d'amis)" },
      { en: "Dependency resolution (npm, build systems)", fr: "Résolution de dépendances (npm, systèmes de build)" },
    ],
  },
  code,
  guide,
  quiz,
  challenges,
});
