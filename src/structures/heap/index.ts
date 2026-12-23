import { guide } from "./learn";
import { exercises } from "./exercises";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge, LocalizedText, SnippetSource } from "@/engine/types";
import { createHeap, heapOperations, heapScene, isHeap, MAX_SIZE, type HeapState } from "./logic";

const messages: Record<string, LocalizedText> = {
  "heap.limit": { en: "The lab caps the heap at {max} values (4 levels).", fr: "Le labo limite le tas à {max} valeurs (4 niveaux)." },
  "heap.empty": { en: "The heap is empty.", fr: "Le tas est vide." },
  "insert.predict": { en: "How many swaps will {value} need to bubble up?", fr: "Combien d'échanges faudra-t-il pour faire remonter {value} ?" },
  "insert.predict.explain": { en: "It climbs while its parent is bigger: {k} swap(s). Never more than the height.", fr: "Il monte tant que son parent est plus grand : {k} échange(s). Jamais plus que la hauteur." },
  "insert.append": { en: "Append {value} at the end of the array (index {i}): the next free spot of the bottom level.", fr: "On ajoute {value} en fin de tableau (indice {i}) : la prochaine place libre du dernier niveau." },
  "siftUp.violation": { en: "Parent {a} > {value}: heap rule broken. Parent of [{i}] is [{p}] = (i − 1) / 2.", fr: "Parent {a} > {value} : règle du tas violée. Le parent de [{i}] est [{p}] = (i − 1) / 2." },
  "siftUp.swap": { en: "Swap: {value} climbs to index {p}.", fr: "Échange : {value} monte à l'indice {p}." },
  "siftUp.stop": { en: "Parent {a} ≤ {value}: order restored, stop.", fr: "Parent {a} ≤ {value} : ordre rétabli, on s'arrête." },
  "insert.root": { en: "{value} reached the root: it's the new minimum.", fr: "{value} atteint la racine : c'est le nouveau minimum." },
  "extract.read": { en: "The minimum is always at the root: {value}.", fr: "Le minimum est toujours à la racine : {value}." },
  "extract.predict": { en: "After removing it, which value will be the new root?", fr: "Après l'avoir retiré, quelle valeur sera la nouvelle racine ?" },
  "extract.predict.explain": { en: "The next smallest value, {value}, always rises to the top.", fr: "La plus petite valeur restante, {value}, remonte toujours au sommet." },
  "extract.last": { en: "Removed {value}. Heap is now empty.", fr: "{value} retiré. Le tas est maintenant vide." },
  "extract.move": { en: "Move the last element ({value}) to the root to keep the tree complete…", fr: "On déplace le dernier élément ({value}) à la racine pour garder l'arbre complet…" },
  "siftDown.pick": { en: "…but {value} is too big. Its smallest child is {a}.", fr: "…mais {value} est trop grand. Son plus petit enfant est {a}." },
  "siftDown.swap": { en: "Swap: {value} sinks to index {m}.", fr: "Échange : {value} descend à l'indice {m}." },
  "siftDown.stop": { en: "{value} ≤ both children: order restored.", fr: "{value} ≤ ses deux enfants : ordre rétabli." },
  "siftDown.leaf": { en: "{value} reached a leaf: done.", fr: "{value} atteint une feuille : terminé." },
  "extract.done": { en: "Returned {value}. New minimum: {min} (after {k} swaps, at most log n).", fr: "{value} renvoyé. Nouveau minimum : {min} (après {k} échanges, au plus log n)." },
  "peek.done": { en: "Minimum = {value}, read in O(1) at index 0.", fr: "Minimum = {value}, lu en O(1) à l'indice 0." },
};

const code: Record<string, SnippetSource> = {
  insert: {
    pseudo: `
      procedure INSERT(heap, value)
        heap.append(value); i ← heap.size − 1       @@append
        while i > 0 do
          p ← (i − 1) div 2
          if heap[p] ≤ heap[i] then break            @@compare
          swap(heap[p], heap[i]); i ← p              @@swap
    `,
    typescript: `
      push(value: number): void {
        this.a.push(value);                          @@append
        let i = this.a.length - 1;
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (this.a[p] <= this.a[i]) break;         @@compare
          [this.a[p], this.a[i]] = [this.a[i], this.a[p]]; @@swap
          i = p;
        }
      }
    `,
    python: `
      def push(self, value):
          self.a.append(value)                       @@append
          i = len(self.a) - 1
          while i > 0:
              p = (i - 1) // 2
              if self.a[p] <= self.a[i]: break       @@compare
              self.a[p], self.a[i] = self.a[i], self.a[p] @@swap
              i = p
    `,
    java: `
      void push(int value) {
          a.add(value);                              @@append
          int i = a.size() - 1;
          while (i > 0) {
              int p = (i - 1) / 2;
              if (a.get(p) <= a.get(i)) break;       @@compare
              Collections.swap(a, p, i); i = p;      @@swap
          }
      }
    `,
  },
  extract: {
    pseudo: `
      function EXTRACT_MIN(heap)
        if heap is empty then error                  @@empty
        min ← heap[0]                                @@read
        heap[0] ← heap.removeLast()                  @@move
        i ← 0
        loop
          m ← smallest of i, 2i+1, 2i+2              @@compare
          if m = i then break                        @@compare
          swap(heap[i], heap[m]); i ← m              @@swap
        return min                                   @@done
    `,
    typescript: `
      pop(): number {
        if (!this.a.length) throw new Error("empty"); @@empty
        const min = this.a[0];                       @@read
        const last = this.a.pop()!;
        if (this.a.length) this.a[0] = last;         @@move
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1; let m = i;
          if (l < this.a.length && this.a[l] < this.a[m]) m = l; @@compare
          if (r < this.a.length && this.a[r] < this.a[m]) m = r; @@compare
          if (m === i) break;
          [this.a[i], this.a[m]] = [this.a[m], this.a[i]]; i = m; @@swap
        }
        return min;                                  @@done
      }
    `,
    python: `
      def pop(self):
          if not self.a: raise IndexError()          @@empty
          top = self.a[0]                            @@read
          last = self.a.pop()
          if self.a: self.a[0] = last                @@move
          i = 0
          while True:
              l, r, m = 2*i + 1, 2*i + 2, i
              if l < len(self.a) and self.a[l] < self.a[m]: m = l @@compare
              if r < len(self.a) and self.a[r] < self.a[m]: m = r @@compare
              if m == i: break
              self.a[i], self.a[m] = self.a[m], self.a[i]; i = m @@swap
          return top                                 @@done
    `,
  },
  peek: {
    pseudo: `
      function PEEK(heap)
        if heap is empty then error                  @@empty
        return heap[0]                               @@read
    `,
    python: `
      def peek(self):
          if not self.a: raise IndexError()          @@empty
          return self.a[0]                           @@read
    `,
  },
};

const challenges: Challenge<HeapState>[] = [
  {
    id: "heap-triage",
    level: 1,
    title: { en: "Emergency room", fr: "Urgences" },
    goal: { en: "Insert 3 patients. Lower number = more urgent.", fr: "Faites entrer 3 patients. Plus petit nombre = plus urgent." },
    hint: { en: "Watch the urgent ones climb to the top.", fr: "Regardez les plus urgents monter au sommet." },
    setup: [20, 35],
    demo: [
      { op: "insert", arg: 50 },
      { op: "insert", arg: 8 },
      { op: "insert", arg: 27 },
    ],
    check: ({ history }) => history.filter((h) => h.op === "insert" && h.outcome !== "limit").length >= 3,
  },
  {
    id: "heap-serve",
    level: 1,
    title: { en: "Next patient!", fr: "Patient suivant !" },
    goal: { en: "Extract the minimum twice.", fr: "Extrayez le minimum deux fois." },
    hint: { en: "The most urgent is always at the root.", fr: "Le plus urgent est toujours à la racine." },
    setup: [4, 9, 6, 15, 12, 7],
    demo: [
      { op: "extract", arg: null },
      { op: "extract", arg: null },
    ],
    check: ({ history }) => history.filter((h) => h.outcome === "extracted").length >= 2,
  },
  {
    id: "heap-predict",
    level: 2,
    title: { en: "Read the tree", fr: "Lire l'arbre" },
    goal: { en: "Correctly predict 3 answers (swaps or new root).", fr: "Prédisez correctement 3 réponses (échanges ou nouvelle racine)." },
    hint: { en: "Parent of i is (i − 1) / 2. Children are 2i + 1 and 2i + 2.", fr: "Le parent de i est (i − 1) / 2. Les enfants sont 2i + 1 et 2i + 2." },
    setup: [10, 20, 30, 40, 50, 60],
    check: ({ predicted }) => predicted >= 3,
  },
  {
    id: "heap-bubble",
    level: 2,
    title: { en: "All the way up", fr: "Jusqu'en haut" },
    goal: { en: "Insert a value that needs 2+ swaps to settle.", fr: "Insérez une valeur qui a besoin de 2+ échanges pour se placer." },
    hint: { en: "Smaller than its parent AND grandparent.", fr: "Plus petite que son parent ET son grand-parent." },
    setup: [10, 20, 30, 40, 50, 60, 70],
    check: ({ history }) => history.some((h) => h.outcome === "bubbled"),
  },
  {
    id: "heap-sort",
    level: 3,
    title: { en: "Heapsort by hand", fr: "Tri par tas à la main" },
    goal: { en: "Empty a 6-value heap with extracts: the values come out sorted.", fr: "Videz un tas de 6 valeurs par extractions : elles sortent triées." },
    hint: { en: "n extracts × O(log n) = O(n log n).", fr: "n extractions × O(log n) = O(n log n)." },
    setup: [31, 4, 18, 9, 25, 12],
    check: ({ state, history }) => state.items.length === 0 && history.filter((h) => h.outcome === "extracted").length >= 6,
  },
  {
    id: "heap-shape",
    level: 3,
    title: { en: "Full house", fr: "Complet" },
    goal: { en: "Fill the heap to 7 values: a perfect 3-level triangle that is still a valid heap.", fr: "Remplissez le tas à 7 valeurs : un triangle parfait de 3 niveaux, toujours valide." },
    hint: { en: "Insert anything: the shape is guaranteed, only the order moves.", fr: "Insérez n'importe quoi : la forme est garantie, seul l'ordre change." },
    setup: [5, 3],
    check: ({ state }) => state.items.length >= 7 && isHeap(state.items),
  },
];

export const heap = defineStructure<HeapState>({
  meta: {
    slug: "heap",
    order: 7,
    name: { en: "Binary Heap", fr: "Tas binaire" },
    tagline: { en: "A tree that lives in an array. The minimum is always on top.", fr: "Un arbre qui vit dans un tableau. Le minimum est toujours au sommet." },
    category: "tree",
    difficulty: 2,
    icon: "Triangle",
  },
  limits: { maxSize: MAX_SIZE, valueMin: 0, valueMax: 99 },
  defaultSeed: [8, 14, 23, 31, 17, 40, 29],
  sampleArg: 5,
  create: createHeap,
  size: (s) => s.items.length,
  render: (s) => heapScene(s),
  operations: heapOperations,
  messages,
  terms: {
    i: { engineer: { en: "i", fr: "i" }, analogy: { en: "patient", fr: "patient" } },
  },
  analogy: {
    emoji: "🚑",
    glyph: "🤒",
    title: { en: "Emergency room triage", fr: "Le tri aux urgences" },
    story: {
      en: "Patients don't wait in arrival order: the most urgent case is always seen next. The nurse doesn't sort everyone, they just keep the most urgent at the front.",
      fr: "Les patients ne passent pas dans l'ordre d'arrivée : le cas le plus urgent passe toujours en premier. L'infirmier ne trie pas tout le monde, il garde juste le plus urgent devant.",
    },
  },
  lesson: {
    summary: {
      en: "A binary heap is a complete binary tree where every parent is ≤ its children (min-heap). It's stored in a plain array: children of i are 2i+1 and 2i+2.",
      fr: "Un tas binaire est un arbre binaire complet où chaque parent est ≤ à ses enfants (tas min). Il est stocké dans un simple tableau : les enfants de i sont 2i+1 et 2i+2.",
    },
    keyIdeas: [
      { en: "Peek min: O(1). Insert and extract: O(log n) via sift up / sift down.", fr: "Voir le min : O(1). Insérer et extraire : O(log n) via remontée / descente." },
      { en: "Only partially ordered: siblings can be in any order.", fr: "Ordre seulement partiel : les frères peuvent être dans n'importe quel ordre." },
      { en: "No pointers: the shape is implicit in the indices.", fr: "Pas de pointeurs : la forme est implicite dans les indices." },
    ],
    pitfalls: [
      { en: "Searching an arbitrary value is O(n): a heap is not a search tree.", fr: "Chercher une valeur quelconque est O(n) : un tas n'est pas un arbre de recherche." },
      { en: "Sifting down to the wrong child: always pick the smaller one.", fr: "Descendre vers le mauvais enfant : il faut toujours prendre le plus petit." },
    ],
    realWorld: [
      { en: "Priority queues, OS schedulers", fr: "Files de priorité, ordonnanceurs d'OS" },
      { en: "Dijkstra and A* shortest paths", fr: "Plus courts chemins Dijkstra et A*" },
      { en: "Top-k, median of a stream, heapsort", fr: "Top-k, médiane d'un flux, tri par tas" },
    ],
  },
  code,
  guide,
  quiz,
  exercises,
  challenges,
});
