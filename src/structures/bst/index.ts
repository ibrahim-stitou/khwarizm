import { guide } from "./learn";
import { exercises } from "./exercises";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge, LocalizedText, SnippetSource } from "@/engine/types";
import { bstOperations, bstScene, countNodes, createBst, heightOf, inorder, MAX_NODES, type BstState } from "./logic";

export const treeMessages: Record<string, LocalizedText> = {
  "bst.limit": { en: "The lab caps trees at {max} nodes.", fr: "Le labo limite les arbres à {max} nœuds." },
  "insert.root": { en: "Empty tree: {value} becomes the root.", fr: "Arbre vide : {value} devient la racine." },
  "insert.predict": { en: "{value} vs {a}: which way?", fr: "{value} contre {a} : quelle direction ?" },
  "insert.predict.left": { en: "{value} < {a}: smaller values live on the left.", fr: "{value} < {a} : les plus petits vivent à gauche." },
  "insert.predict.right": { en: "{value} > {a}: bigger values live on the right.", fr: "{value} > {a} : les plus grands vivent à droite." },
  "bst.goLeft": { en: "{value} < {a} → go left.", fr: "{value} < {a} → à gauche." },
  "bst.goRight": { en: "{value} > {a} → go right.", fr: "{value} > {a} → à droite." },
  "bst.dup": { en: "{value} is already in the tree.", fr: "{value} est déjà dans l'arbre." },
  "insert.doneL": { en: "Empty spot found: attach {value} as a left child at depth {depth}.", fr: "Place libre : on attache {value} comme enfant gauche à la profondeur {depth}." },
  "insert.doneR": { en: "Empty spot found: attach {value} as a right child at depth {depth}.", fr: "Place libre : on attache {value} comme enfant droit à la profondeur {depth}." },
  "search.found": { en: "Found {value} in {k} comparisons (out of {n} nodes): each step halves the search.", fr: "{value} trouvé en {k} comparaisons (sur {n} nœuds) : chaque étape élimine une moitié." },
  "search.missing": { en: "Fell off the tree: {value} isn't here.", fr: "On tombe de l'arbre : {value} n'y est pas." },
  "delete.leaf": { en: "{value} is a leaf: just cut it off.", fr: "{value} est une feuille : on la coupe simplement." },
  "delete.one": { en: "{value} has one child: the child takes its place.", fr: "{value} a un seul enfant : l'enfant prend sa place." },
  "delete.done": { en: "{value} removed. Order is preserved.", fr: "{value} supprimé. L'ordre est préservé." },
  "delete.two": { en: "{value} has two children: we need a replacement that keeps the order.", fr: "{value} a deux enfants : il faut un remplaçant qui garde l'ordre." },
  "delete.succRight": { en: "In-order successor: one step right…", fr: "Successeur infixe : un pas à droite…" },
  "delete.succLeft": { en: "…then left as far as possible ({a}).", fr: "…puis à gauche autant que possible ({a})." },
  "delete.succ": { en: "{a} is the smallest value bigger than {value}.", fr: "{a} est la plus petite valeur supérieure à {value}." },
  "delete.copied": { en: "Copy {a} over {value}, then remove the old {a} node (it has ≤ 1 child).", fr: "On copie {a} sur {value}, puis on retire l'ancien nœud {a} (≤ 1 enfant)." },
  "trav.empty": { en: "Empty tree.", fr: "Arbre vide." },
  "trav.inorder": { en: "In-order output", fr: "Sortie infixe" },
  "trav.preorder": { en: "Pre-order output", fr: "Sortie préfixe" },
  "trav.postorder": { en: "Post-order output", fr: "Sortie postfixe" },
  "trav.bfs": { en: "Level-order output", fr: "Sortie par niveaux" },
  "trav.inorder.intro": { en: "In-order: left subtree, node, right subtree.", fr: "Infixe : sous-arbre gauche, nœud, sous-arbre droit." },
  "trav.preorder.intro": { en: "Pre-order: node first, then left, then right. Great for copying a tree.", fr: "Préfixe : le nœud d'abord, puis gauche, puis droite. Idéal pour copier un arbre." },
  "trav.postorder.intro": { en: "Post-order: children before the parent. Great for deleting a tree.", fr: "Postfixe : les enfants avant le parent. Idéal pour supprimer un arbre." },
  "trav.bfs.intro": { en: "Level order: row by row, using a queue.", fr: "Par niveaux : ligne par ligne, grâce à une file." },
  "trav.predict": { en: "What will the in-order traversal print?", fr: "Qu'affichera le parcours infixe ?" },
  "trav.predict.explain": { en: "In-order on a BST always prints the values sorted.", fr: "Le parcours infixe d'un ABR affiche toujours les valeurs triées." },
  "trav.enter": { en: "Enter {value}.", fr: "On entre dans {value}." },
  "trav.visit": { en: "Visit {value}.", fr: "On visite {value}." },
  "trav.done": { en: "Visited all {n} nodes: O(n).", fr: "Les {n} nœuds visités : O(n)." },
  "trav.inorder.done": { en: "Sorted! In-order on a BST is a free sort: O(n).", fr: "Trié ! L'infixe d'un ABR est un tri gratuit : O(n)." },
};

export const treeCode: Record<string, SnippetSource> = {
  insert: {
    pseudo: `
      procedure INSERT(node, value)
        if node = null then return new Node(value) @@attach
        if value < node.value then                 @@compare
          node.left ← INSERT(node.left, value)
        else if value > node.value then            @@compare
          node.right ← INSERT(node.right, value)
        return node
    `,
    typescript: `
      insert(node: Node | null, value: number): Node {
        if (!node) return new Node(value);         @@attach
        if (value < node.value)                    @@compare
          node.left = this.insert(node.left, value);
        else if (value > node.value)               @@compare
          node.right = this.insert(node.right, value);
        return node;
      }
    `,
    python: `
      def insert(node, value):
          if node is None: return Node(value)      @@attach
          if value < node.value:                   @@compare
              node.left = insert(node.left, value)
          elif value > node.value:                 @@compare
              node.right = insert(node.right, value)
          return node
    `,
    java: `
      Node insert(Node node, int value) {
          if (node == null) return new Node(value); @@attach
          if (value < node.value)                  @@compare
              node.left = insert(node.left, value);
          else if (value > node.value)             @@compare
              node.right = insert(node.right, value);
          return node;
      }
    `,
  },
  search: {
    pseudo: `
      function SEARCH(node, value)
        while node ≠ null do
          if value = node.value then return node   @@found
          node ← value < node.value ? node.left : node.right @@compare
        return null                                @@missing
    `,
    typescript: `
      search(value: number): Node | null {
        let node = this.root;
        while (node) {
          if (value === node.value) return node;   @@found
          node = value < node.value ? node.left : node.right; @@compare
        }
        return null;                               @@missing
      }
    `,
    python: `
      def search(self, value):
          node = self.root
          while node:
              if value == node.value: return node  @@found
              node = node.left if value < node.value else node.right @@compare
          return None                              @@missing
    `,
  },
  delete: {
    pseudo: `
      function DELETE(node, value)
        find node with value                       @@find
        if node is a leaf then remove it           @@leaf
        else if node has one child then            @@one
          replace node by its child
        else                                       @@two
          s ← leftmost node of node.right          @@succ
          node.value ← s.value                     @@copy
          DELETE(node.right, s.value)              @@done
    `,
    typescript: `
      delete(node: Node | null, v: number): Node | null {
        if (!node) return null;                    @@find
        if (v < node.value) node.left = this.delete(node.left, v); @@find
        else if (v > node.value) node.right = this.delete(node.right, v); @@find
        else {
          if (!node.left) return node.right;       @@one
          if (!node.right) return node.left;       @@one
          let s = node.right;                      @@succ
          while (s.left) s = s.left;               @@succ
          node.value = s.value;                    @@copy
          node.right = this.delete(node.right, s.value); @@done
        }
        return node;
      }
    `,
  },
  traverse: {
    pseudo: `
      procedure TRAVERSE(node)
        if node = null then return
        ▸ pre-order visits here                    @@visit
        TRAVERSE(node.left)                        @@recurse
        ▸ in-order visits here                     @@visit
        TRAVERSE(node.right)                       @@recurse
        ▸ post-order visits here                   @@visit
    `,
    typescript: `
      inorder(node: Node | null, out: number[]): void {
        if (!node) return;
        this.inorder(node.left, out);              @@recurse
        out.push(node.value);                      @@visit
        this.inorder(node.right, out);             @@recurse
      }
    `,
    python: `
      def inorder(node, out):
          if node is None: return
          inorder(node.left, out)                  @@recurse
          out.append(node.value)                   @@visit
          inorder(node.right, out)                 @@recurse
    `,
  },
  levelorder: {
    pseudo: `
      procedure LEVEL_ORDER(root)
        q ← queue [root]
        while q not empty do
          node ← q.dequeue(); visit(node)          @@visit
          enqueue node.left, node.right if present
    `,
    python: `
      def level_order(root):
          q = deque([root])
          while q:
              node = q.popleft(); visit(node)      @@visit
              if node.left: q.append(node.left)
              if node.right: q.append(node.right)
    `,
  },
};

const challenges: Challenge<BstState>[] = [
  {
    id: "bst-plant",
    level: 1,
    title: { en: "Plant a tree", fr: "Planter un arbre" },
    goal: { en: "Insert 3 values. Small goes left, big goes right.", fr: "Insérez 3 valeurs. Petit à gauche, grand à droite." },
    hint: { en: "Every insert starts at the root.", fr: "Chaque insertion part de la racine." },
    setup: [50],
    demo: [
      { op: "insert", arg: 30 },
      { op: "insert", arg: 70 },
      { op: "insert", arg: 40 },
    ],
    check: ({ history }) => history.filter((h) => h.op === "insert" && (h.outcome === "inserted" || h.outcome === "deep")).length >= 3,
  },
  {
    id: "bst-find",
    level: 1,
    title: { en: "Higher or lower?", fr: "Plus grand ou plus petit ?" },
    goal: { en: "Search for 60.", fr: "Cherchez 60." },
    hint: { en: "Each comparison throws away half the tree.", fr: "Chaque comparaison élimine la moitié de l'arbre." },
    setup: [50, 30, 70, 20, 40, 60, 80],
    demo: [{ op: "search", arg: 60 }],
    check: ({ history }) => history.some((h) => h.op === "search" && h.outcome === "found"),
  },
  {
    id: "bst-predict",
    level: 2,
    title: { en: "Left or right?", fr: "Gauche ou droite ?" },
    goal: { en: "Correctly predict 3 directions or traversals.", fr: "Prédisez correctement 3 directions ou parcours." },
    hint: { en: "Compare with the node you're on.", fr: "Comparez avec le nœud où vous êtes." },
    setup: [50, 30, 70],
    check: ({ predicted }) => predicted >= 3,
  },
  {
    id: "bst-sorted",
    level: 2,
    title: { en: "The free sort", fr: "Le tri gratuit" },
    goal: { en: "Run an in-order traversal and notice the output.", fr: "Lancez un parcours infixe et observez la sortie." },
    hint: { en: "Left, node, right.", fr: "Gauche, nœud, droite." },
    setup: [42, 17, 88, 5, 23, 61],
    demo: [{ op: "inorder", arg: null }],
    check: ({ history }) => history.some((h) => h.outcome === "inorder"),
  },
  {
    id: "bst-degenerate",
    level: 3,
    title: { en: "Break it: a stick", fr: "Cassez-le : un bâton" },
    goal: { en: "Starting empty, build a tree of 5 nodes with height 5.", fr: "En partant de rien, construisez un arbre de 5 nœuds de hauteur 5." },
    hint: { en: "What happens if you insert values already sorted?", fr: "Que se passe-t-il si on insère des valeurs déjà triées ?" },
    setup: [],
    check: ({ state }) => countNodes(state.root) >= 5 && heightOf(state.root) >= 5 && heightOf(state.root) === countNodes(state.root),
  },
  {
    id: "bst-two-children",
    level: 3,
    title: { en: "The hard delete", fr: "La suppression difficile" },
    goal: { en: "Delete a node that has two children.", fr: "Supprimez un nœud qui a deux enfants." },
    hint: { en: "The root here has two children. Watch the successor.", fr: "La racine a ici deux enfants. Observez le successeur." },
    setup: [50, 30, 70, 60, 80, 65],
    check: ({ history, state }) => history.some((h) => h.outcome === "deleted-two") && inorder(state.root).length >= 5,
  },
];

export const bst = defineStructure<BstState>({
  meta: {
    slug: "bst",
    order: 6,
    name: { en: "Binary Search Tree", fr: "Arbre binaire de recherche" },
    tagline: { en: "Every node splits the world in two: smaller left, bigger right.", fr: "Chaque nœud coupe le monde en deux : plus petit à gauche, plus grand à droite." },
    category: "tree",
    difficulty: 2,
    icon: "GitFork",
  },
  limits: { maxSize: MAX_NODES, valueMin: 0, valueMax: 99 },
  defaultSeed: [50, 30, 70, 20, 40, 60, 85],
  sampleArg: 45,
  create: createBst,
  size: (s) => countNodes(s.root),
  render: (s) => bstScene(s),
  operations: bstOperations,
  messages: treeMessages,
  terms: {
    root: { engineer: { en: "root", fr: "racine" }, analogy: { en: "start", fr: "départ" } },
    cur: { engineer: { en: "cur", fr: "cur" }, analogy: { en: "you", fr: "vous" } },
  },
  analogy: {
    emoji: "🎯",
    glyph: "🌰",
    title: { en: "Higher or lower?", fr: "Plus ou moins ?" },
    story: {
      en: "Guess a number between 1 and 100: each 'higher' or 'lower' answer throws away half the possibilities. A BST bakes that game into its shape.",
      fr: "Devinez un nombre entre 1 et 100 : chaque réponse « plus » ou « moins » élimine la moitié des possibilités. Un ABR grave ce jeu dans sa forme.",
    },
  },
  lesson: {
    summary: {
      en: "A binary search tree keeps every left subtree smaller and every right subtree bigger than its node, so search, insert and delete follow a single root-to-leaf path.",
      fr: "Un arbre binaire de recherche garde chaque sous-arbre gauche plus petit et chaque sous-arbre droit plus grand que son nœud : recherche, insertion et suppression suivent un seul chemin racine→feuille.",
    },
    keyIdeas: [
      { en: "Cost = height. Balanced ⇒ height ≈ log₂ n.", fr: "Coût = hauteur. Équilibré ⇒ hauteur ≈ log₂ n." },
      { en: "In-order traversal prints the keys sorted.", fr: "Le parcours infixe affiche les clés triées." },
      { en: "Delete with two children: swap with the in-order successor.", fr: "Suppression avec deux enfants : échange avec le successeur infixe." },
    ],
    pitfalls: [
      { en: "Sorted input degenerates the tree into a linked list: O(n). See AVL.", fr: "Des entrées triées dégénèrent l'arbre en liste chaînée : O(n). Voir AVL." },
      { en: "Forgetting to reattach the successor's right child.", fr: "Oublier de raccrocher l'enfant droit du successeur." },
    ],
    realWorld: [
      { en: "Ordered maps (TreeMap, std::map)", fr: "Maps ordonnées (TreeMap, std::map)" },
      { en: "Range queries, autocomplete on sorted keys", fr: "Requêtes par intervalle, saisie semi-automatique sur clés triées" },
      { en: "Database indexes (as B-trees)", fr: "Index de bases de données (sous forme de B-arbres)" },
    ],
  },
  code: treeCode,
  guide,
  quiz,
  exercises,
  challenges,
});
