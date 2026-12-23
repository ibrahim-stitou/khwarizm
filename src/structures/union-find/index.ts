import { guide } from "./learn";
import { exercises } from "./exercises";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge, LocalizedText, SnippetSource } from "@/engine/types";
import { createUnionFind, groupsOf, N, ufScene, unionFindOperations, type UnionFindState } from "./logic";

const messages: Record<string, LocalizedText> = {
  "uf.start": { en: "find({x}): start at {x} and follow the parent pointers up.", fr: "find({x}) : on part de {x} et on remonte les pointeurs parents." },
  "uf.up": { en: "parent[{from}] = {to}: go up to {to}.", fr: "parent[{from}] = {to} : on monte vers {to}." },
  "uf.root": { en: "parent[{root}] = {root}: {root} is the root, the representative of {x}'s group ({hops} hops).", fr: "parent[{root}] = {root} : {root} est la racine, le représentant du groupe de {x} ({hops} sauts)." },
  "uf.compress": { en: "Path compression: {v} now points straight at {root}. Next time it is one hop.", fr: "Compression de chemin : {v} pointe désormais directement vers {root}. La prochaine fois, un seul saut." },
  "uf.found": { en: "find({x}) = {root}.", fr: "find({x}) = {root}." },
  "uf.found.compressed": { en: "find({x}) = {root}, and {n} pointer(s) now skip straight to the root: the tree got flatter.", fr: "find({x}) = {root}, et {n} pointeur(s) sautent désormais directement à la racine : l'arbre s'est aplati." },
  "uf.same": { en: "{a} and {b} share the root {root}: already in the same group. Nothing to do.", fr: "{a} et {b} ont la même racine {root} : déjà dans le même groupe. Rien à faire." },
  "uf.attach": { en: "Union by rank: hang the shorter tree ({under}) under the taller one ({top}). Its height does not grow.", fr: "Union par rang : on accroche l'arbre le plus court ({under}) sous le plus haut ({top}). Sa hauteur ne grandit pas." },
  "uf.tie": { en: "Same rank: hang {under} under {top}, and {top}'s rank grows to {rank}.", fr: "Même rang : on accroche {under} sous {top}, et le rang de {top} passe à {rank}." },
  "uf.merged": { en: "{a} and {b} are now in one group of {size}. {groups} group(s) left.", fr: "{a} et {b} sont maintenant dans un groupe de {size}. Il reste {groups} groupe(s)." },
  "uf.connected": { en: "Same root ({ra}): {a} and {b} are connected.", fr: "Même racine ({ra}) : {a} et {b} sont connectés." },
  "uf.apart": { en: "Roots {ra} ≠ {rb}: {a} and {b} are in different groups.", fr: "Racines {ra} ≠ {rb} : {a} et {b} sont dans des groupes différents." },
  "uf.reset": { en: "Every element is alone again: {n} groups, each its own root.", fr: "Chaque élément est de nouveau seul : {n} groupes, chacun sa propre racine." },
  "uf.badElement": { en: "Pick an element between 0 and {max}.", fr: "Choisissez un élément entre 0 et {max}." },
  "uf.badPair": { en: "Type two elements between 0 and {max}, like \"3 7\".", fr: "Tapez deux éléments entre 0 et {max}, par exemple « 3 7 »." },
  "uf.predict.root": { en: "Which element is the root of {x}'s group?", fr: "Quel élément est la racine du groupe de {x} ?" },
  "uf.predict.root.explain": { en: "Follow the arrows up from {x}: they end at {root}, the only element that points to itself.", fr: "Suivez les flèches depuis {x} : elles finissent sur {root}, le seul élément qui pointe vers lui-même." },
  "uf.predict.union": { en: "union({a}, {b}): which root stays on top?", fr: "union({a}, {b}) : quelle racine reste au sommet ?" },
  "uf.predict.union.explain": { en: "{root} has the higher rank (taller tree). Hanging the short tree under it keeps every path short.", fr: "{root} a le rang le plus élevé (arbre le plus haut). Accrocher l'arbre court dessous garde tous les chemins courts." },
  "uf.predict.connected": { en: "Are {a} and {b} connected?", fr: "{a} et {b} sont-ils connectés ?" },
  "uf.predict.connected.explain": { en: "Connected means same root. Follow both arrow paths to the top.", fr: "Connectés veut dire même racine. Suivez les deux chemins de flèches jusqu'en haut." },
};

const code: Record<string, SnippetSource> = {
  find: {
    pseudo: `
      function FIND(x)
        r ← x                                      @@start
        while parent[r] ≠ r do r ← parent[r]       @@up
        // r is the root                           @@root
        while parent[x] ≠ r do                     // path compression
          next ← parent[x]; parent[x] ← r; x ← next @@compress
        return r                                   @@done
    `,
    typescript: `
      find(x: number): number {
        let r = x;                                 @@start
        while (this.parent[r] !== r) r = this.parent[r]; @@up
        // r is the root                           @@root
        while (this.parent[x] !== r) {
          const next = this.parent[x];
          this.parent[x] = r; x = next;            @@compress
        }
        return r;                                  @@done
      }
    `,
    python: `
      def find(self, x):
          r = x                                    @@start
          while self.parent[r] != r:
              r = self.parent[r]                   @@up
          # r is the root                          @@root
          while self.parent[x] != r:
              self.parent[x], x = r, self.parent[x] @@compress
          return r                                 @@done
    `,
    java: `
      int find(int x) {
          int r = x;                               @@start
          while (parent[r] != r) r = parent[r];    @@up
          // r is the root                         @@root
          while (parent[x] != r) {
              int next = parent[x];
              parent[x] = r; x = next;             @@compress
          }
          return r;                                @@done
      }
    `,
  },
  union: {
    pseudo: `
      procedure UNION(a, b)
        ra ← FIND(a); rb ← FIND(b)                 @@start
        if ra = rb then return                     @@same
        if rank[ra] < rank[rb] then swap(ra, rb)
        parent[rb] ← ra                            @@link
        if rank[ra] = rank[rb] then rank[ra] ← rank[ra] + 1 @@link
    `,
    typescript: `
      union(a: number, b: number): void {
        let ra = this.find(a), rb = this.find(b); @@start
        if (ra === rb) return;                     @@same
        if (this.rank[ra] < this.rank[rb]) [ra, rb] = [rb, ra];
        this.parent[rb] = ra;                      @@link
        if (this.rank[ra] === this.rank[rb]) this.rank[ra]++; @@link
      }
    `,
    python: `
      def union(self, a, b):
          ra, rb = self.find(a), self.find(b)      @@start
          if ra == rb: return                      @@same
          if self.rank[ra] < self.rank[rb]: ra, rb = rb, ra
          self.parent[rb] = ra                     @@link
          if self.rank[ra] == self.rank[rb]: self.rank[ra] += 1 @@link
    `,
    java: `
      void union(int a, int b) {
          int ra = find(a), rb = find(b);          @@start
          if (ra == rb) return;                    @@same
          if (rank[ra] < rank[rb]) { int t = ra; ra = rb; rb = t; }
          parent[rb] = ra;                         @@link
          if (rank[ra] == rank[rb]) rank[ra]++;    @@link
      }
    `,
  },
  connected: {
    pseudo: `
      function CONNECTED(a, b)
        return FIND(a) = FIND(b)                   @@start
    `,
    typescript: `
      connected(a: number, b: number): boolean {
        return this.find(a) === this.find(b);      @@start
      }
    `,
    python: `
      def connected(self, a, b):
          return self.find(a) == self.find(b)      @@start
    `,
    java: `
      boolean connected(int a, int b) {
          return find(a) == find(b);               @@start
      }
    `,
  },
  reset: {
    pseudo: `
      procedure MAKE-SETS(n)
        for i ← 0 to n − 1 do parent[i] ← i; rank[i] ← 0 @@init
    `,
    typescript: `
      constructor(n: number) {
        this.parent = Array.from({ length: n }, (_, i) => i); @@init
        this.rank = new Array(n).fill(0);          @@init
      }
    `,
    python: `
      def __init__(self, n):
          self.parent = list(range(n))             @@init
          self.rank = [0] * n                      @@init
    `,
  },
};

const oneGroup = (s: UnionFindState) => groupsOf(s).length === 1;
const maxRank = (s: UnionFindState) => Math.max(...s.rank);

const challenges: Challenge<UnionFindState>[] = [
  // ---------------------------------------------------------------- 1 · Discover
  {
    id: "uf-join",
    level: 1,
    title: { en: "Make friends", fr: "Se faire des amis" },
    goal: { en: "Run union on 1 and 2: two lonely elements become one group.", fr: "Lancez union sur 1 et 2 : deux éléments isolés forment un seul groupe." },
    hint: { en: "Type \"1 2\" (or \"12\"), press Union.", fr: "Tapez « 1 2 » (ou « 12 »), appuyez sur Union." },
    setup: [],
    demo: [{ op: "union", arg: "1 2" }],
    check: ({ history }) => history.some((h) => h.outcome === "union"),
  },
  {
    id: "uf-boss",
    level: 1,
    title: { en: "Who's in charge?", fr: "Qui commande ?" },
    goal: { en: "Run find on 3 and follow the arrows up to its group's root.", fr: "Lancez find sur 3 et suivez les flèches jusqu'à la racine de son groupe." },
    hint: { en: "Every arrow points to a parent; the root points to itself.", fr: "Chaque flèche pointe vers un parent ; la racine pointe vers elle-même." },
    setup: [0, 1, 2, 3, 0, 2],
    demo: [{ op: "find", arg: 3 }],
    check: ({ history }) => history.some((h) => h.outcome === "found" || h.outcome === "compressed"),
  },
  // ---------------------------------------------------------------- 2 · Understand
  {
    id: "uf-predict",
    level: 2,
    title: { en: "Read the forest", fr: "Lire la forêt" },
    goal: { en: "Correctly predict 2 answers (roots, connections, which root stays on top).", fr: "Prédisez correctement 2 réponses (racines, connexions, racine qui reste au sommet)." },
    hint: { en: "Turn Predict mode on, then try find, union or connected.", fr: "Activez le mode Prédiction, puis essayez find, union ou connectés." },
    setup: [0, 1, 2, 3, 0, 2, 5, 6, 7, 8],
    check: ({ predicted }) => predicted >= 2,
  },
  {
    id: "uf-ask",
    level: 2,
    title: { en: "Yes and no", fr: "Oui et non" },
    goal: { en: "Use Connected? to get one \"connected\" answer and one \"different groups\" answer.", fr: "Utilisez Connectés ? pour obtenir une réponse « connectés » et une réponse « groupes différents »." },
    hint: { en: "Same root means connected.", fr: "Même racine veut dire connectés." },
    setup: [0, 1, 1, 2, 5, 6],
    check: ({ history }) => history.some((h) => h.outcome === "connected") && history.some((h) => h.outcome === "apart"),
  },
  {
    id: "uf-same",
    level: 2,
    title: { en: "Already friends", fr: "Déjà amis" },
    goal: { en: "Run union on two elements that are already in the same group.", fr: "Lancez union sur deux éléments qui sont déjà dans le même groupe." },
    hint: { en: "0 and 2 look apart, but follow their arrows.", fr: "0 et 2 semblent séparés, mais suivez leurs flèches." },
    setup: [0, 1, 1, 2],
    check: ({ history }) => history.some((h) => h.outcome === "same"),
  },
  // ---------------------------------------------------------------- 3 · Master
  {
    id: "uf-compress",
    level: 3,
    title: { en: "Flatten the path", fr: "Aplatir le chemin" },
    goal: { en: "Trigger path compression: make find rewire a pointer straight to the root.", fr: "Déclenchez la compression de chemin : faites qu'un find rebranche un pointeur directement sur la racine." },
    hint: { en: "You need an element at least 2 hops below its root.", fr: "Il faut un élément à au moins 2 sauts sous sa racine." },
    setup: [0, 1, 2, 3, 0, 2],
    check: ({ history }) => history.some((h) => h.outcome === "compressed"),
  },
  {
    id: "uf-family",
    level: 3,
    title: { en: "One big family", fr: "Une grande famille" },
    goal: { en: `Join all ${N} elements into a single group, without a single wasted union.`, fr: `Réunissez les ${N} éléments en un seul groupe, sans aucune union inutile.` },
    hint: { en: `Each useful union removes exactly one group: ${N - 1} unions, no more.`, fr: `Chaque union utile retire exactement un groupe : ${N - 1} unions, pas plus.` },
    setup: [],
    check: ({ state, history }) => oneGroup(state) && !history.some((h) => h.outcome === "same"),
  },
  {
    id: "uf-rank",
    level: 3,
    title: { en: "Climb to rank 3", fr: "Monter au rang 3" },
    goal: { en: "Get a root to rank 3. Union by rank makes that hard on purpose: it needs at least 8 elements.", fr: "Amenez une racine au rang 3. L'union par rang rend cela difficile exprès : il faut au moins 8 éléments." },
    hint: { en: "Rank only grows when two trees of equal rank meet. Build pairs, then pairs of pairs…", fr: "Le rang ne grandit que quand deux arbres de même rang se rencontrent. Formez des paires, puis des paires de paires…" },
    setup: [],
    check: ({ state }) => maxRank(state) >= 3,
  },
];

export const unionFind = defineStructure<UnionFindState>({
  meta: {
    slug: "union-find",
    order: 11,
    name: { en: "Union-Find", fr: "Union-Find" },
    tagline: { en: "Who is connected to whom? Answered in almost constant time.", fr: "Qui est relié à qui ? Répondu en temps quasi constant." },
    category: "graph",
    difficulty: 2,
    icon: "Waypoints",
  },
  customSeed: false,
  limits: { maxSize: N, valueMin: 0, valueMax: N - 1 },
  defaultSeed: [0, 1, 2, 3, 0, 2, 5, 6],
  sampleArg: "3 7",
  create: createUnionFind,
  size: () => N,
  render: (s) => ufScene(s),
  operations: unionFindOperations,
  messages,
  terms: {
    x: { engineer: { en: "x", fr: "x" }, analogy: { en: "you", fr: "vous" } },
    root: { engineer: { en: "root", fr: "racine" }, analogy: { en: "president", fr: "président" } },
  },
  analogy: {
    emoji: "🤝",
    title: { en: "Clubs and their presidents", fr: "Des clubs et leurs présidents" },
    story: {
      en: "Every club has one president. To know your club, ask your sponsor, who asks theirs, until someone says \"I am the president\". Two people are in the same club when they reach the same president. Merging clubs? One president simply joins the other's club.",
      fr: "Chaque club a un président. Pour connaître votre club, vous demandez à votre parrain, qui demande au sien, jusqu'à ce que quelqu'un réponde « c'est moi le président ». Deux personnes sont du même club si elles arrivent au même président. Fusionner deux clubs ? Un président rejoint simplement le club de l'autre.",
    },
  },
  lesson: {
    summary: {
      en: "Union-Find (disjoint sets) keeps elements in groups and answers two questions fast: which group is x in (find), and merge these two groups (union). It is a forest stored in one parent array.",
      fr: "L'Union-Find (ensembles disjoints) range des éléments en groupes et répond vite à deux questions : dans quel groupe est x (find), et fusionner ces deux groupes (union). C'est une forêt stockée dans un seul tableau de parents.",
    },
    keyIdeas: [
      { en: "Each group is a tree; its root is the group's name. parent[root] = root.", fr: "Chaque groupe est un arbre ; sa racine est le nom du groupe. parent[racine] = racine." },
      { en: "Union by rank hangs the shorter tree under the taller one, so trees stay O(log n) high.", fr: "L'union par rang accroche l'arbre le plus court sous le plus haut : les arbres restent hauts de O(log n)." },
      { en: "Path compression points every visited node straight at the root. Together: almost O(1) per operation (inverse Ackermann).", fr: "La compression de chemin fait pointer chaque nœud visité directement vers la racine. Ensemble : quasi O(1) par opération (Ackermann inverse)." },
    ],
    pitfalls: [
      { en: "Comparing x and y directly instead of find(x) and find(y).", fr: "Comparer x et y directement au lieu de find(x) et find(y)." },
      { en: "Linking b under a instead of root(b) under root(a): it silently splits a group.", fr: "Accrocher b sous a au lieu de racine(b) sous racine(a) : cela casse un groupe sans bruit." },
      { en: "It cannot split a group again: unions are one-way.", fr: "Impossible de redécouper un groupe : les unions sont définitives." },
    ],
    realWorld: [
      { en: "Kruskal's minimum spanning tree", fr: "L'arbre couvrant minimal de Kruskal" },
      { en: "Connected pixels in image processing (flood fill, labelling)", fr: "Pixels connexes en traitement d'image (remplissage, étiquetage)" },
      { en: "Network connectivity, friend circles, account merging", fr: "Connectivité réseau, cercles d'amis, fusion de comptes" },
    ],
  },
  code,
  guide,
  quiz,
  exercises,
  challenges,
});
