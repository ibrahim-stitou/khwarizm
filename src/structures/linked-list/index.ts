import { guide } from "./learn";
import { exercises } from "./exercises";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge, LocalizedText, SnippetSource } from "@/engine/types";
import { createList, listOperations, listScene, listValues, MAX_SIZE, type ListState } from "./logic";

const messages: Record<string, LocalizedText> = {
  "ll.limit": { en: "The lab caps lists at {max} nodes.", fr: "Le labo limite les listes à {max} nœuds." },
  "ll.alloc": { en: "Allocate a node for {value} somewhere in the heap ({addr}).", fr: "On alloue un nœud pour {value} quelque part dans le tas ({addr})." },
  "insertHead.link": { en: "new.next ← head: {value} now points to the old first node.", fr: "nouveau.next ← head : {value} pointe vers l'ancien premier nœud." },
  "insertHead.done": { en: "head ← new. No element moved: O(1).", fr: "head ← nouveau. Aucun élément déplacé : O(1)." },
  "insertTail.walk": { en: "{value}.next isn't null, keep walking (hop {hops}).", fr: "{value}.next n'est pas nul, on avance (saut {hops})." },
  "insertTail.last": { en: "{value}.next is null: this is the tail.", fr: "{value}.next est nul : c'est la queue." },
  "insertTail.done": { en: "tail.next ← new. We walked {n} nodes to get here: O(n). (A tail pointer would make it O(1).)", fr: "queue.next ← nouveau. On a parcouru {n} nœuds : O(n). (Un pointeur tail le rendrait O(1).)" },
  "ll.compare": { en: "{a} ≠ {value}: follow next.", fr: "{a} ≠ {value} : on suit next." },
  "ll.found": { en: "Found {value} after {k} hops. No index math: we had to walk.", fr: "{value} trouvé après {k} sauts. Pas de calcul d'indice : il a fallu marcher." },
  "ll.missing": { en: "Reached null: {value} isn't in the list.", fr: "On atteint null : {value} n'est pas dans la liste." },
  "search.predict": { en: "How many nodes will we visit looking for {value}?", fr: "Combien de nœuds visiterons-nous pour trouver {value} ?" },
  "search.predict.explain": { en: "We can only start at head and follow arrows: {hops} visits.", fr: "On ne peut partir que de head et suivre les flèches : {hops} visites." },
  "delete.found": { en: "Found {value}. Now unhook it.", fr: "{value} trouvé. Il faut le décrocher." },
  "delete.bypass": { en: "prev.next ← cur.next: {a} now skips over {value}.", fr: "prev.next ← cur.next : {a} saute désormais par-dessus {value}." },
  "delete.head": { en: "{value} was the head: head ← head.next.", fr: "{value} était la tête : head ← head.next." },
  "delete.done": { en: "{value} is unreachable and gets freed. Neighbours never moved.", fr: "{value} est inaccessible et libéré. Les voisins n'ont jamais bougé." },
  "reverse.trivial": { en: "0 or 1 node: already reversed!", fr: "0 ou 1 nœud : déjà inversée !" },
  "reverse.init": { en: "Three pointers: prev = null, cur = head, next = (saved each step).", fr: "Trois pointeurs : prev = null, cur = head, next = (sauvé à chaque étape)." },
  "reverse.predict": { en: "Which value will be the new head?", fr: "Quelle valeur sera la nouvelle tête ?" },
  "reverse.predict.explain": { en: "The old tail {value} becomes the head.", fr: "L'ancienne queue {value} devient la tête." },
  "reverse.save": { en: "Save next before we lose it, then look at {value}.", fr: "On sauve next avant de le perdre, puis on regarde {value}." },
  "reverse.flip": { en: "Flip the arrow: {value}.next ← prev. Then slide all three pointers right.", fr: "On retourne la flèche : {value}.next ← prev. Puis les trois pointeurs glissent à droite." },
  "reverse.done": { en: "cur is null: head ← prev = {value}. Reversed in one pass, O(1) extra memory.", fr: "cur est nul : head ← prev = {value}. Inversée en une passe, mémoire O(1)." },
};

const code: Record<string, SnippetSource> = {
  insertHead: {
    pseudo: `
      procedure INSERT_HEAD(list, value)
        node ← new Node(value)               @@alloc
        node.next ← list.head                @@link
        list.head ← node                     @@head
    `,
    typescript: `
      insertHead(value: number): void {
        const node = new ListNode(value);    @@alloc
        node.next = this.head;               @@link
        this.head = node;                    @@head
      }
    `,
    python: `
      def insert_head(self, value):
          node = Node(value)                 @@alloc
          node.next = self.head              @@link
          self.head = node                   @@head
    `,
    java: `
      void insertHead(int value) {
          Node node = new Node(value);       @@alloc
          node.next = head;                  @@link
          head = node;                       @@head
      }
    `,
  },
  insertTail: {
    pseudo: `
      procedure INSERT_TAIL(list, value)
        cur ← list.head
        while cur.next ≠ null do             @@walk
          cur ← cur.next                     @@walk
        node ← new Node(value)               @@alloc
        cur.next ← node                      @@link
    `,
    typescript: `
      insertTail(value: number): void {
        let cur = this.head!;
        while (cur.next) cur = cur.next;     @@walk
        const node = new ListNode(value);    @@alloc
        cur.next = node;                     @@link
      }
    `,
    python: `
      def insert_tail(self, value):
          cur = self.head
          while cur.next: cur = cur.next     @@walk
          node = Node(value)                 @@alloc
          cur.next = node                    @@link
    `,
  },
  delete: {
    pseudo: `
      procedure DELETE(list, value)
        prev ← null; cur ← list.head
        while cur ≠ null do
          if cur.value = value then          @@compare
            if prev = null then list.head ← cur.next @@bypass
            else prev.next ← cur.next        @@bypass
            free(cur); return                @@free
          prev ← cur; cur ← cur.next
        error "not found"                    @@missing
    `,
    typescript: `
      delete(value: number): void {
        let prev = null, cur = this.head;
        while (cur) {
          if (cur.value === value) {         @@compare
            if (!prev) this.head = cur.next; @@bypass
            else prev.next = cur.next;       @@bypass
            return;                          @@free
          }
          prev = cur; cur = cur.next;
        }
        throw new Error("not found");        @@missing
      }
    `,
    python: `
      def delete(self, value):
          prev, cur = None, self.head
          while cur:
              if cur.value == value:         @@compare
                  if prev: prev.next = cur.next @@bypass
                  else: self.head = cur.next @@bypass
                  return                     @@free
              prev, cur = cur, cur.next
          raise KeyError(value)              @@missing
    `,
  },
  search: {
    pseudo: `
      function SEARCH(list, value)
        cur ← list.head
        while cur ≠ null do
          if cur.value = value then return cur @@found
          cur ← cur.next                     @@compare
        return null                          @@missing
    `,
    typescript: `
      find(value: number): ListNode | null {
        for (let cur = this.head; cur; cur = cur.next) @@compare
          if (cur.value === value) return cur; @@found
        return null;                         @@missing
      }
    `,
    python: `
      def find(self, value):
          cur = self.head
          while cur:
              if cur.value == value: return cur @@found
              cur = cur.next                 @@compare
          return None                        @@missing
    `,
  },
  reverse: {
    pseudo: `
      procedure REVERSE(list)
        prev ← null; cur ← list.head         @@init
        while cur ≠ null do
          next ← cur.next                    @@save
          cur.next ← prev                    @@flip
          prev ← cur; cur ← next             @@flip
        list.head ← prev                     @@head
    `,
    typescript: `
      reverse(): void {
        let prev = null, cur = this.head;    @@init
        while (cur) {
          const next = cur.next;             @@save
          cur.next = prev;                   @@flip
          prev = cur; cur = next;            @@flip
        }
        this.head = prev;                    @@head
      }
    `,
    python: `
      def reverse(self):
          prev, cur = None, self.head        @@init
          while cur:
              nxt = cur.next                 @@save
              cur.next = prev                @@flip
              prev, cur = cur, nxt           @@flip
          self.head = prev                   @@head
    `,
    java: `
      void reverse() {
          Node prev = null, cur = head;      @@init
          while (cur != null) {
              Node next = cur.next;          @@save
              cur.next = prev;               @@flip
              prev = cur; cur = next;        @@flip
          }
          head = prev;                       @@head
      }
    `,
  },
};

const challenges: Challenge<ListState>[] = [
  {
    id: "list-chain",
    level: 1,
    title: { en: "Add a wagon", fr: "Ajouter un wagon" },
    goal: { en: "Insert 2 values at the head. Watch the arrows.", fr: "Insérez 2 valeurs en tête. Observez les flèches." },
    hint: { en: "Insert head = new locomotive.", fr: "Insérer en tête = nouvelle locomotive." },
    demo: [
      { op: "insertHead", arg: 1 },
      { op: "insertHead", arg: 2 },
    ],
    check: ({ history }) => history.filter((h) => h.outcome === "inserted").length >= 2,
  },
  {
    id: "list-unhook",
    level: 1,
    title: { en: "Unhook a wagon", fr: "Décrocher un wagon" },
    goal: { en: "Delete the middle value 20.", fr: "Supprimez la valeur du milieu, 20." },
    hint: { en: "Its neighbour will skip over it.", fr: "Son voisin va l'enjamber." },
    setup: [10, 20, 30],
    demo: [{ op: "delete", arg: 20 }],
    check: ({ state }) => listValues(state).join(",") === "10,30",
  },
  {
    id: "list-predict",
    level: 2,
    title: { en: "No shortcuts", fr: "Pas de raccourci" },
    goal: { en: "Correctly predict 2 answers (hops or reversal).", fr: "Prédisez correctement 2 réponses (sauts ou inversion)." },
    hint: { en: "You always start at head.", fr: "On part toujours de head." },
    setup: [8, 3, 17, 25, 4],
    check: ({ predicted }) => predicted >= 2,
  },
  {
    id: "list-tail",
    level: 2,
    title: { en: "The long walk", fr: "La longue marche" },
    goal: { en: "Insert at the tail of a 5-node list and compare its cost to an insert at the head.", fr: "Insérez en queue d'une liste de 5 nœuds et comparez son coût à une insertion en tête." },
    hint: { en: "Do both, then look at the cost bars.", fr: "Faites les deux, puis regardez les barres de coût." },
    setup: [1, 2, 3, 4, 5],
    check: ({ history }) => history.some((h) => h.outcome === "appended") && history.some((h) => h.outcome === "inserted"),
  },
  {
    id: "list-reverse",
    level: 3,
    title: { en: "The interview classic", fr: "Le classique d'entretien" },
    goal: { en: "Reverse [1, 2, 3, 4] using the three-pointer dance.", fr: "Inversez [1, 2, 3, 4] avec la danse des trois pointeurs." },
    hint: { en: "Watch: save next, flip, slide.", fr: "Regardez : sauver next, retourner, glisser." },
    setup: [1, 2, 3, 4],
    check: ({ state }) => listValues(state).join(",") === "4,3,2,1",
  },
  {
    id: "list-rebuild",
    level: 3,
    title: { en: "Reorder the train", fr: "Réordonner le train" },
    goal: { en: "Turn [3, 1, 2] into [1, 2, 3] in at most 2 operations.", fr: "Transformez [3, 1, 2] en [1, 2, 3] en 2 opérations max." },
    hint: { en: "Remove the misplaced one and re-attach it elsewhere.", fr: "Retirez l'intrus et raccrochez-le ailleurs." },
    setup: [3, 1, 2],
    check: ({ state, history }) => history.length <= 2 && listValues(state).join(",") === "1,2,3",
  },
];

export const linkedList = defineStructure<ListState>({
  meta: {
    slug: "linked-list",
    order: 4,
    name: { en: "Linked List", fr: "Liste chaînée" },
    tagline: { en: "Nodes scattered in memory, held together by arrows.", fr: "Des nœuds éparpillés en mémoire, reliés par des flèches." },
    category: "linear",
    difficulty: 1,
    icon: "Link",
  },
  limits: { maxSize: MAX_SIZE, valueMin: 0, valueMax: 99 },
  defaultSeed: [12, 5, 33, 8],
  sampleArg: 21,
  create: createList,
  size: (s) => listValues(s).length,
  render: (s) => listScene(s),
  operations: listOperations,
  messages,
  terms: {
    head: { engineer: { en: "head", fr: "head" }, analogy: { en: "locomotive", fr: "locomotive" } },
    cur: { engineer: { en: "cur", fr: "cur" }, analogy: { en: "conductor", fr: "contrôleur" } },
    prev: { engineer: { en: "prev", fr: "prev" }, analogy: { en: "behind", fr: "derrière" } },
    next: { engineer: { en: "next", fr: "next" }, analogy: { en: "ahead", fr: "devant" } },
  },
  analogy: {
    emoji: "🚂",
    glyph: "🚃",
    title: { en: "A train of wagons", fr: "Un train de wagons" },
    story: {
      en: "Each wagon only knows the coupling to the next one. To reach wagon 5 the conductor walks through 1, 2, 3, 4. But adding a wagon is just one coupling.",
      fr: "Chaque wagon ne connaît que l'attelage du suivant. Pour atteindre le wagon 5, le contrôleur traverse 1, 2, 3, 4. Mais ajouter un wagon, c'est juste un attelage.",
    },
  },
  lesson: {
    summary: {
      en: "A linked list is a chain of nodes, each holding a value and a pointer to the next node. Nodes live anywhere in memory.",
      fr: "Une liste chaînée est une chaîne de nœuds, chacun contenant une valeur et un pointeur vers le suivant. Les nœuds vivent n'importe où en mémoire.",
    },
    keyIdeas: [
      { en: "Insert/delete at a known node is O(1): rewire pointers, move nothing.", fr: "Insérer/supprimer à un nœud connu est O(1) : on recâble, on ne déplace rien." },
      { en: "Access by position is O(n): you must walk from head.", fr: "L'accès par position est O(n) : il faut marcher depuis head." },
      { en: "Doubly linked lists add a prev pointer: removal without searching for the predecessor.", fr: "Les listes doublement chaînées ajoutent un pointeur prev : suppression sans chercher le prédécesseur." },
    ],
    pitfalls: [
      { en: "Losing the rest of the list by overwriting next before saving it.", fr: "Perdre la suite de la liste en écrasant next avant de l'avoir sauvé." },
      { en: "Forgetting the head special case when deleting.", fr: "Oublier le cas particulier de la tête lors d'une suppression." },
      { en: "Scattered nodes = cache misses: often slower than arrays in practice.", fr: "Nœuds éparpillés = défauts de cache : souvent plus lent qu'un tableau en pratique." },
    ],
    realWorld: [
      { en: "LRU caches (doubly linked + hash map)", fr: "Caches LRU (double chaînage + table de hachage)" },
      { en: "Free lists in memory allocators", fr: "Listes libres des allocateurs mémoire" },
      { en: "Undo/redo, music playlists", fr: "Annuler/rétablir, playlists musicales" },
    ],
  },
  code,
  guide,
  quiz,
  exercises,
  challenges,
});
