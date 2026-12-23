import { guide } from "./learn";
import { exercises } from "./exercises";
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
  "map.courses": { en: "Map: Courses. An arrow A → B means: take A before B.", fr: "Carte : Cours. Une flèche A → B signifie : suivre A avant B." },
  "panel.ready": { en: "Ready (no prerequisite left)", fr: "Prêts (plus aucun prérequis)" },
  "panel.topo": { en: "Topological order", fr: "Ordre topologique" },
  "panel.crossing": { en: "Edges leaving the tree", fr: "Arêtes qui sortent de l'arbre" },
  "panel.sorted": { en: "Edges, cheapest first", fr: "Arêtes, les moins chères d'abord" },
  "panel.groups": { en: "Groups (union-find)", fr: "Groupes (union-find)" },
  "topo.undirected": { en: "A topological sort needs one-way edges. Use Next map to reach Courses.", fr: "Un tri topologique demande des arêtes à sens unique. Utilisez Carte suivante pour atteindre Cours." },
  "mst.directed": { en: "A spanning tree is built on two-way roads. Use Next map to reach City, Trap or Ring.", fr: "Un arbre couvrant se construit sur des routes à double sens. Utilisez Carte suivante pour atteindre Ville, Piège ou Anneau." },
  "topo.init": { en: "Kahn: count each node's prerequisites (\"in\" = incoming arrows). Ready right now: {ready}.", fr: "Kahn : on compte les prérequis de chaque nœud (« in » = flèches entrantes). Prêts tout de suite : {ready}." },
  "topo.predict": { en: "How many prerequisites does {node} have?", fr: "Combien de prérequis {node} a-t-il ?" },
  "topo.predict.explain": { en: "{node} has {n} incoming arrows: {n} nodes must come before it.", fr: "{node} a {n} flèches entrantes : {n} nœuds doivent passer avant lui." },
  "topo.take": { en: "Take {node}: nothing is left to do before it.", fr: "On prend {node} : plus rien à faire avant lui." },
  "topo.dec": { en: "{from} is done: {node} still waits for {n} more.", fr: "{from} est fait : {node} attend encore {n} prérequis." },
  "topo.ready": { en: "{from} is done: {node} has no prerequisite left and joins the queue.", fr: "{from} est fait : {node} n'a plus de prérequis et entre dans la file." },
  "topo.done": { en: "Valid order: {order}. Every arrow points forward. O(V + E).", fr: "Ordre valide : {order}. Chaque flèche pointe vers l'avant. O(V + E)." },
  "topo.cycle": { en: "Stuck after {order}: the remaining nodes wait for each other. That is a cycle: no valid order exists.", fr: "Bloqué après {order} : les nœuds restants s'attendent mutuellement. C'est un cycle : aucun ordre valide n'existe." },
  "prim.init": { en: "Prim: the tree starts as {start} alone. Candidates are the edges leaving it.", fr: "Prim : l'arbre commence avec {start} seul. Les candidates sont les arêtes qui en sortent." },
  "prim.predict": { en: "Which edge does Prim add first?", fr: "Quelle arête Prim ajoute-t-il en premier ?" },
  "prim.predict.explain": { en: "{edge}: always the cheapest edge leaving the tree.", fr: "{edge} : toujours l'arête la moins chère qui sort de l'arbre." },
  "prim.add": { en: "Cheapest edge leaving the tree: {edge}. {node} joins. Total so far: {total}.", fr: "Arête la moins chère qui sort de l'arbre : {edge}. {node} rejoint l'arbre. Total : {total}." },
  "mst.done": { en: "Minimum spanning tree: {n} edges, total weight {total}. Every node is connected, as cheaply as possible.", fr: "Arbre couvrant minimal : {n} arêtes, poids total {total}. Tous les nœuds sont reliés, au moindre coût." },
  "kru.init": { en: "Kruskal: sort the {n} edges by weight. Each node starts in its own group.", fr: "Kruskal : on trie les {n} arêtes par poids. Chaque nœud commence dans son propre groupe." },
  "kru.consider": { en: "Next cheapest edge: {edge}. Are its two ends already in the same group?", fr: "Arête suivante la moins chère : {edge}. Ses deux extrémités sont-elles déjà dans le même groupe ?" },
  "kru.predict": { en: "Does Kruskal keep {edge}?", fr: "Kruskal garde-t-il {edge} ?" },
  "kru.predict.explain": { en: "{a} and {b} are already connected: this edge would close a loop.", fr: "{a} et {b} sont déjà reliés : cette arête fermerait une boucle." },
  "kru.join": { en: "Different groups: keep {edge} and merge them. Total so far: {total}.", fr: "Groupes différents : on garde {edge} et on les fusionne. Total : {total}." },
  "kru.skip": { en: "{a} and {b} are already in the same group: {edge} would close a loop. Skip it.", fr: "{a} et {b} sont déjà dans le même groupe : {edge} fermerait une boucle. On l'ignore." },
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
  topo: {
    pseudo: `
      procedure TOPO-SORT(G)                       // Kahn
        indeg[v] ← number of arrows into v         @@init
        queue ← every v with indeg[v] = 0          @@init
        while queue not empty do
          u ← queue.dequeue(); output(u)           @@take
          for each v in out(u) do
            indeg[v] ← indeg[v] − 1                @@unlock
            if indeg[v] = 0 then queue.enqueue(v)  @@unlock
        if output has fewer than |V| nodes: cycle  @@done
    `,
    typescript: `
      topoSort(): string[] {
        const indeg = new Map(this.nodes.map((v) => [v, 0])); @@init
        for (const [, b] of this.edges) indeg.set(b, indeg.get(b)! + 1); @@init
        const queue = this.nodes.filter((v) => indeg.get(v) === 0); @@init
        const order: string[] = [];
        while (queue.length) {
          const u = queue.shift()!; order.push(u); @@take
          for (const v of this.out[u]) {
            indeg.set(v, indeg.get(v)! - 1);       @@unlock
            if (indeg.get(v) === 0) queue.push(v); @@unlock
          }
        }
        if (order.length < this.nodes.length) throw new Error("cycle"); @@done
        return order;                              @@done
      }
    `,
    python: `
      def topo_sort(graph):
          indeg = {v: 0 for v in graph}            @@init
          for u in graph:
              for v in graph[u]: indeg[v] += 1     @@init
          queue = deque(v for v in graph if indeg[v] == 0) @@init
          order = []
          while queue:
              u = queue.popleft(); order.append(u) @@take
              for v in graph[u]:
                  indeg[v] -= 1                    @@unlock
                  if indeg[v] == 0: queue.append(v) @@unlock
          if len(order) < len(graph): raise ValueError("cycle") @@done
          return order                             @@done
    `,
  },
  prim: {
    pseudo: `
      procedure PRIM(G, start)
        tree ← {start}                             @@init
        pq ← edges leaving start, by weight        @@init
        while tree misses some node do
          (u, v, w) ← cheapest edge in pq with v ∉ tree @@add
          tree.add(v); total ← total + w           @@add
          push the edges leaving v into pq         @@add
        return total                               @@done
    `,
    typescript: `
      prim(start: string): number {
        const inTree = new Set([start]);           @@init
        const pq = new MinHeap<[number, string]>(this.adj[start].map(([v, w]) => [w, v])); @@init
        let total = 0;
        while (pq.size && inTree.size < this.nodes.length) {
          const [w, v] = pq.pop()!;                @@add
          if (inTree.has(v)) continue;
          inTree.add(v); total += w;               @@add
          for (const [x, wx] of this.adj[v]) if (!inTree.has(x)) pq.push([wx, x]); @@add
        }
        return total;                              @@done
      }
    `,
    python: `
      def prim(graph, start):
          in_tree, total = {start}, 0              @@init
          pq = [(w, v) for v, w in graph[start]]   @@init
          heapq.heapify(pq)
          while pq and len(in_tree) < len(graph):
              w, v = heapq.heappop(pq)             @@add
              if v in in_tree: continue
              in_tree.add(v); total += w           @@add
              for x, wx in graph[v]:
                  if x not in in_tree: heapq.heappush(pq, (wx, x)) @@add
          return total                             @@done
    `,
  },
  kruskal: {
    pseudo: `
      procedure KRUSKAL(G)
        sort edges by weight; make-set(v) for each v @@init
        for each (u, v, w) in sorted edges do
          if find(u) ≠ find(v) then                @@consider
            union(u, v); total ← total + w         @@join
          else skip: it would close a loop         @@skip
        return total                               @@done
    `,
    typescript: `
      kruskal(): number {
        const uf = new UnionFind(this.nodes);      @@init
        const edges = [...this.edges].sort((a, b) => a[2] - b[2]); @@init
        let total = 0;
        for (const [u, v, w] of edges) {
          if (uf.find(u) !== uf.find(v)) {         @@consider
            uf.union(u, v); total += w;            @@join
          }                                        @@skip
        }
        return total;                              @@done
      }
    `,
    python: `
      def kruskal(nodes, edges):
          uf = UnionFind(nodes)                    @@init
          total = 0
          for u, v, w in sorted(edges, key=lambda e: e[2]): @@init
              if uf.find(u) != uf.find(v):         @@consider
                  uf.union(u, v); total += w       @@join
          return total                             @@done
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
  {
    id: "graph-courses",
    level: 2,
    title: { en: "Plan the semester", fr: "Planifier le semestre" },
    goal: { en: "On the Courses map, run a topological sort: an order where every course comes after its prerequisites.", fr: "Sur la carte Cours, lancez un tri topologique : un ordre où chaque cours vient après ses prérequis." },
    hint: { en: "Kahn's queue only holds courses with no prerequisite left.", fr: "La file de Kahn ne contient que les cours sans prérequis restant." },
    setup: [3],
    demo: [{ op: "topo", arg: null }],
    check: ({ history }) => history.some((h) => h.outcome === "topo"),
  },
  {
    id: "graph-prim",
    level: 3,
    title: { en: "Cheapest network", fr: "Le réseau le moins cher" },
    goal: { en: "Connect every crossroad of the City map at the lowest total cost: run Prim from any node.", fr: "Reliez tous les carrefours de la carte Ville au coût total minimal : lancez Prim depuis n'importe quel nœud." },
    hint: { en: "Prim always adds the cheapest edge that leaves the tree.", fr: "Prim ajoute toujours l'arête la moins chère qui sort de l'arbre." },
    setup: [0],
    demo: [{ op: "prim", arg: "A" }],
    check: ({ history, state }) => state.map === 0 && history.some((h) => h.outcome === "prim"),
  },
  {
    id: "graph-kruskal",
    level: 3,
    title: { en: "No loops allowed", fr: "Pas de boucle" },
    goal: { en: "Run Kruskal and watch it refuse the edges that would close a loop.", fr: "Lancez Kruskal et regardez-le refuser les arêtes qui fermeraient une boucle." },
    hint: { en: "The Groups panel is a union-find: same group = already connected.", fr: "Le panneau Groupes est un union-find : même groupe = déjà reliés." },
    setup: [0],
    demo: [{ op: "kruskal", arg: null }],
    check: ({ history }) => history.some((h) => h.outcome === "kruskal"),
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
      en: "Intersections are nodes, roads are edges, lengths are weights. BFS is a rumour spreading street by street, DFS is a tourist who never asks for directions, Dijkstra is your GPS, and Prim is the city laying the cheapest cable that still reaches every street.",
      fr: "Les carrefours sont des nœuds, les rues des arêtes, les longueurs des poids. Le BFS est une rumeur qui se répand rue par rue, le DFS un touriste qui ne demande jamais son chemin, Dijkstra votre GPS, et Prim la ville qui pose le câble le moins cher qui atteint encore chaque rue.",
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
      { en: "Topological sort (Kahn) = queue of nodes with no prerequisite left → a valid order for dependencies, or proof of a cycle.", fr: "Tri topologique (Kahn) = file des nœuds sans prérequis restant → un ordre valide pour des dépendances, ou la preuve d'un cycle." },
      { en: "Minimum spanning tree: Prim grows one tree with a priority queue; Kruskal sorts edges and lets union-find refuse loops.", fr: "Arbre couvrant minimal : Prim fait grandir un arbre avec une file de priorité ; Kruskal trie les arêtes et laisse l'union-find refuser les boucles." },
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
  exercises,
  challenges,
});
