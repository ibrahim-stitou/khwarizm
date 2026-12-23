import { guide } from "./learn";
import { exercises } from "./exercises";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge, LocalizedText, SnippetSource } from "@/engine/types";
import { avlOperations, avlScene, countAvl, createAvl, isBalanced, MAX_NODES, type AvlState } from "./logic";

const messages: Record<string, LocalizedText> = {
  "panel.stats": { en: "Height check", fr: "Contrôle de hauteur" },
  "avl.limit": { en: "The lab caps trees at {max} nodes.", fr: "Le labo limite les arbres à {max} nœuds." },
  "avl.dup": { en: "{value} is already in the tree.", fr: "{value} est déjà dans l'arbre." },
  "avl.left": { en: "{value} < {a} → left.", fr: "{value} < {a} → gauche." },
  "avl.right": { en: "{value} > {a} → right.", fr: "{value} > {a} → droite." },
  "avl.attach": { en: "Attach {value} like in a normal BST. Now walk back up and check every balance factor.", fr: "On attache {value} comme dans un ABR normal. Puis on remonte en vérifiant chaque facteur d'équilibre." },
  "avl.ok": { en: "{a}: balance = height(left) − height(right) = {b}. Within [−1, +1], fine.", fr: "{a} : équilibre = hauteur(gauche) − hauteur(droite) = {b}. Dans [−1, +1], OK." },
  "avl.unbalanced": { en: "{a} has balance {b}: one side is 2 levels taller. Must rotate!", fr: "{a} a un équilibre de {b} : un côté a 2 niveaux de plus. Il faut tourner !" },
  "avl.predict": { en: "Which imbalance case is {a}?", fr: "Quel cas de déséquilibre pour {a} ?" },
  "avl.case.LL": { en: "Left-Left: the extra weight is on the left of the left child → one right rotation.", fr: "Gauche-Gauche : le surpoids est à gauche de l'enfant gauche → une rotation droite." },
  "avl.case.RR": { en: "Right-Right: mirror case → one left rotation.", fr: "Droite-Droite : cas miroir → une rotation gauche." },
  "avl.case.LR": { en: "Left-Right: zig-zag → rotate the child left, then the node right.", fr: "Gauche-Droite : zig-zag → rotation gauche de l'enfant, puis droite du nœud." },
  "avl.case.RL": { en: "Right-Left: zig-zag → rotate the child right, then the node left.", fr: "Droite-Gauche : zig-zag → rotation droite de l'enfant, puis gauche du nœud." },
  "avl.first.LR": { en: "Zig-zag! First straighten it: rotate {a} left.", fr: "Zig-zag ! On redresse d'abord : rotation gauche de {a}." },
  "avl.first.RL": { en: "Zig-zag! First straighten it: rotate {a} right.", fr: "Zig-zag ! On redresse d'abord : rotation droite de {a}." },
  "avl.nowStraight": { en: "Now it's a straight {kind} line.", fr: "C'est maintenant une ligne droite {kind}." },
  "avl.rotR": { en: "Rotate right: {b} rises, {a} becomes its right child. BST order preserved!", fr: "Rotation droite : {b} monte, {a} devient son enfant droit. L'ordre est préservé !" },
  "avl.rotL": { en: "Rotate left: {b} rises, {a} becomes its left child. BST order preserved!", fr: "Rotation gauche : {b} monte, {a} devient son enfant gauche. L'ordre est préservé !" },
  "avl.done": { en: "Balanced again. Height stays O(log n) whatever the insertion order.", fr: "Rééquilibré. La hauteur reste O(log n) quel que soit l'ordre d'insertion." },
  "avl.doneNoRot": { en: "{value} inserted, every node still balanced: no rotation needed.", fr: "{value} inséré, tous les nœuds restent équilibrés : aucune rotation." },
  "avl.found": { en: "Found {value} in {k} steps. Guaranteed ≤ 1.44 log₂ n.", fr: "{value} trouvé en {k} étapes. Garanti ≤ 1,44 log₂ n." },
  "avl.missing": { en: "{value} not found after {k} steps.", fr: "{value} introuvable après {k} étapes." },
};

const code: Record<string, SnippetSource> = {
  insert: {
    pseudo: `
      function INSERT(node, value)
        if node = null then return new Node(value)      @@attach
        recurse left or right like a BST                @@descend
        node.height ← 1 + max(h(node.left), h(node.right)) @@height
        b ← h(node.left) − h(node.right)                @@check
        if b > 1 and value < node.left.value then return ROTATE_RIGHT(node) @@rotate
        if b < −1 and value > node.right.value then return ROTATE_LEFT(node) @@rotate
        if b > 1 then node.left ← ROTATE_LEFT(node.left); return ROTATE_RIGHT(node) @@rotate
        if b < −1 then node.right ← ROTATE_RIGHT(node.right); return ROTATE_LEFT(node) @@rotate
        return node                                     @@done
    `,
    typescript: `
      insert(n: Node | null, v: number): Node {
        if (!n) return new Node(v);                     @@attach
        if (v < n.value) n.left = this.insert(n.left, v); @@descend
        else n.right = this.insert(n.right, v);         @@descend
        n.height = 1 + Math.max(h(n.left), h(n.right)); @@height
        const b = h(n.left) - h(n.right);               @@check
        if (b > 1 && v < n.left!.value) return rotRight(n); @@rotate
        if (b < -1 && v > n.right!.value) return rotLeft(n); @@rotate
        if (b > 1) { n.left = rotLeft(n.left!); return rotRight(n); } @@rotate
        if (b < -1) { n.right = rotRight(n.right!); return rotLeft(n); } @@rotate
        return n;                                       @@done
      }
    `,
    python: `
      def insert(n, v):
          if n is None: return Node(v)                  @@attach
          if v < n.value: n.left = insert(n.left, v)    @@descend
          else: n.right = insert(n.right, v)            @@descend
          n.height = 1 + max(h(n.left), h(n.right))     @@height
          b = h(n.left) - h(n.right)                    @@check
          if b > 1 and v < n.left.value: return rot_right(n) @@rotate
          if b < -1 and v > n.right.value: return rot_left(n) @@rotate
          if b > 1: n.left = rot_left(n.left); return rot_right(n) @@rotate
          if b < -1: n.right = rot_right(n.right); return rot_left(n) @@rotate
          return n                                      @@done
    `,
  },
  search: {
    pseudo: `
      function SEARCH(node, value)
        while node ≠ null do
          if value = node.value then return node        @@found
          node ← value < node.value ? node.left : node.right @@descend
        return null                                     @@missing
    `,
  },
};

const challenges: Challenge<AvlState>[] = [
  {
    id: "avl-sorted",
    level: 1,
    title: { en: "Sorted input, no problem", fr: "Entrées triées, aucun souci" },
    goal: { en: "Insert 10, 20, 30 in that order. Watch the tree refuse to become a stick.", fr: "Insérez 10, 20, 30 dans cet ordre. L'arbre refuse de devenir un bâton." },
    hint: { en: "In a plain BST this would be a straight line.", fr: "Dans un ABR simple, ce serait une ligne droite." },
    setup: [],
    demo: [
      { op: "insert", arg: 10 },
      { op: "insert", arg: 20 },
      { op: "insert", arg: 30 },
    ],
    check: ({ history }) => history.some((h) => h.outcome?.startsWith("rotated")),
  },
  {
    id: "avl-grow",
    level: 1,
    title: { en: "Keep it short", fr: "Rester petit" },
    goal: { en: "Grow the tree to 7 nodes, all balanced.", fr: "Faites grandir l'arbre jusqu'à 7 nœuds, tous équilibrés." },
    hint: { en: "Any values: the tree balances itself.", fr: "N'importe quelles valeurs : l'arbre s'équilibre tout seul." },
    setup: [40, 20, 60],
    demo: [
      { op: "insert", arg: 10 },
      { op: "insert", arg: 30 },
      { op: "insert", arg: 50 },
      { op: "insert", arg: 70 },
    ],
    check: ({ state }) => countAvl(state.root) >= 7 && isBalanced(state.root),
  },
  {
    id: "avl-predict",
    level: 2,
    title: { en: "Name that rotation", fr: "Nommez la rotation" },
    goal: { en: "Correctly identify 2 imbalance cases (LL, RR, LR, RL).", fr: "Identifiez correctement 2 cas de déséquilibre (LL, RR, LR, RL)." },
    hint: { en: "Follow the path from the unbalanced node to the new one: two letters.", fr: "Suivez le chemin du nœud déséquilibré au nouveau : deux lettres." },
    setup: [50, 30, 70],
    check: ({ predicted }) => predicted >= 2,
  },
  {
    id: "avl-zigzag",
    level: 2,
    title: { en: "Zig-zag", fr: "Zig-zag" },
    goal: { en: "Trigger a double rotation (LR or RL).", fr: "Provoquez une double rotation (LR ou RL)." },
    hint: { en: "Try 30, then 10, then 20.", fr: "Essayez 30, puis 10, puis 20." },
    setup: [],
    check: ({ history }) => history.some((h) => h.outcome === "rotated-LR" || h.outcome === "rotated-RL"),
  },
  {
    id: "avl-all-four",
    level: 3,
    title: { en: "Collect all four", fr: "Les quatre cas" },
    goal: { en: "Trigger all four rotation cases in one session: LL, RR, LR and RL.", fr: "Provoquez les quatre cas de rotation dans une même session : LL, RR, LR et RL." },
    hint: { en: "Reset to an empty tree between experiments if needed.", fr: "Repartez d'un arbre vide entre deux expériences si besoin." },
    setup: [],
    check: ({ history }) => ["LL", "RR", "LR", "RL"].every((c) => history.some((h) => h.outcome === `rotated-${c}`)),
  },
  {
    id: "avl-fifteen",
    level: 3,
    title: { en: "Perfect", fr: "Parfait" },
    goal: { en: "Insert 1 to 7 in increasing order: you should get a perfect tree of height 3.", fr: "Insérez 1 à 7 dans l'ordre croissant : vous devez obtenir un arbre parfait de hauteur 3." },
    hint: { en: "A BST would have height 7.", fr: "Un ABR aurait une hauteur de 7." },
    setup: [],
    check: ({ state }) => countAvl(state.root) === 7 && (state.root?.height ?? 0) === 3,
  },
];

export const avl = defineStructure<AvlState>({
  meta: {
    slug: "avl",
    order: 8,
    name: { en: "AVL Tree", fr: "Arbre AVL" },
    tagline: { en: "A BST that rotates itself back into balance.", fr: "Un ABR qui se rééquilibre tout seul par rotations." },
    category: "tree",
    difficulty: 3,
    icon: "Scale",
  },
  limits: { maxSize: MAX_NODES, valueMin: 0, valueMax: 99 },
  defaultSeed: [40, 20, 60, 10, 30],
  sampleArg: 5,
  create: createAvl,
  size: (s) => countAvl(s.root),
  render: (s) => avlScene(s),
  operations: avlOperations,
  messages,
  terms: {
    root: { engineer: { en: "root", fr: "racine" }, analogy: { en: "pivot", fr: "pivot" } },
    cur: { engineer: { en: "cur", fr: "cur" }, analogy: { en: "checking", fr: "contrôle" } },
  },
  analogy: {
    emoji: "⚖️",
    glyph: "🪨",
    title: { en: "A mobile that rebalances itself", fr: "Un mobile qui se rééquilibre" },
    story: {
      en: "Hang a new weight and one arm dips. Instead of letting it hang crooked, the mobile pivots: the heavy side's middle piece becomes the new hook point.",
      fr: "Accrochez un nouveau poids et un bras penche. Au lieu de rester de travers, le mobile pivote : la pièce du milieu du côté lourd devient le nouveau point d'accroche.",
    },
  },
  lesson: {
    summary: {
      en: "An AVL tree is a BST that stores each node's height and keeps |height(left) − height(right)| ≤ 1 everywhere, fixing violations with rotations.",
      fr: "Un arbre AVL est un ABR qui stocke la hauteur de chaque nœud et garde partout |hauteur(gauche) − hauteur(droite)| ≤ 1, en corrigeant les violations par rotations.",
    },
    keyIdeas: [
      { en: "Rotations are O(1) pointer swaps that preserve in-order order.", fr: "Les rotations sont des échanges de pointeurs O(1) qui préservent l'ordre infixe." },
      { en: "4 cases: LL & RR need one rotation; LR & RL need two.", fr: "4 cas : LL et RR demandent une rotation ; LR et RL en demandent deux." },
      { en: "Height ≤ 1.44 log₂ n: search is always O(log n).", fr: "Hauteur ≤ 1,44 log₂ n : la recherche est toujours O(log n)." },
    ],
    pitfalls: [
      { en: "Updating heights in the wrong order after a rotation (child first, then parent).", fr: "Mettre à jour les hauteurs dans le mauvais ordre après une rotation (enfant d'abord, puis parent)." },
      { en: "Forgetting to reattach the rotated subtree to its parent.", fr: "Oublier de raccrocher le sous-arbre tourné à son parent." },
    ],
    realWorld: [
      { en: "In-memory ordered indexes with many reads", fr: "Index ordonnés en mémoire, beaucoup de lectures" },
      { en: "Cousin of red-black trees (Java TreeMap, Linux scheduler)", fr: "Cousin des arbres rouge-noir (TreeMap Java, ordonnanceur Linux)" },
    ],
  },
  code,
  guide,
  quiz,
  exercises,
  challenges,
});
