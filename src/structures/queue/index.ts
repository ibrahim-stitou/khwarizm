import { guide } from "./learn";
import { exercises } from "./exercises";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge, LocalizedText, SnippetSource } from "@/engine/types";
import { CAPACITY, createQueue, queueOperations, queueScene, type QueueState } from "./logic";

const messages: Record<string, LocalizedText> = {
  "q.room": { en: "Room left? size {size} < capacity {cap} → yes.", fr: "De la place ? taille {size} < capacité {cap} → oui." },
  "q.full": { en: "Queue is full! A fixed ring can't grow.", fr: "La file est pleine ! Un anneau fixe ne grandit pas." },
  "q.empty": { en: "Queue is empty: nothing to remove.", fr: "La file est vide : rien à retirer." },
  "q.notEmpty": { en: "Not empty (size {size}).", fr: "Non vide (taille {size})." },
  "enqueue.index": {
    en: "rear slot = (front + size) mod cap = ({front} + {size}) mod {cap} = {idx}",
    fr: "case arrière = (front + taille) mod cap = ({front} + {size}) mod {cap} = {idx}",
  },
  "pushFront.index": {
    en: "front moves back one: (front − 1) mod cap = ({front} − 1) mod {cap} = {idx}",
    fr: "front recule d'une case : (front − 1) mod cap = ({front} − 1) mod {cap} = {idx}",
  },
  "q.write": { en: "Write {value} into slot [{idx}].", fr: "On écrit {value} dans la case [{idx}]." },
  "enqueue.done": { en: "{value} joined the back of the line.", fr: "{value} rejoint la fin de la file." },
  "pushFront.done": { en: "{value} cut in at the front (deque only!).", fr: "{value} passe devant (seulement dans une deque !)." },
  "q.wrapped": {
    en: "Wrap-around! We went past the last slot and came back to the start. No shifting, still O(1).",
    fr: "Retour au début ! On a dépassé la dernière case et on revient à 0. Aucun décalage, toujours O(1).",
  },
  "dequeue.predict": { en: "Who leaves the queue now?", fr: "Qui sort de la file maintenant ?" },
  "dequeue.predict.explain": {
    en: "First In, First Out: {value} has been waiting the longest.",
    fr: "Premier entré, premier sorti : {value} attend depuis le plus longtemps.",
  },
  "dequeue.read": { en: "Read the front: {value} (slot [{idx}]).", fr: "On lit le début : {value} (case [{idx}])." },
  "popBack.read": { en: "Read the rear: {value} (slot [{idx}]).", fr: "On lit la fin : {value} (case [{idx}])." },
  "dequeue.advance": {
    en: "front = (front + 1) mod {cap} = {front}. Nobody moves: the pointer does.",
    fr: "front = (front + 1) mod {cap} = {front}. Personne ne bouge : c'est le pointeur qui avance.",
  },
  "popBack.dec": { en: "size − 1: the rear pointer steps back.", fr: "taille − 1 : le pointeur arrière recule." },
  "q.ret": { en: "Return {value}. O(1).", fr: "On renvoie {value}. O(1)." },
};

const code: Record<string, SnippetSource> = {
  enqueue: {
    pseudo: `
      procedure ENQUEUE(q, value)
        if q.size = q.capacity then error "full"     @@full
        rear ← (q.front + q.size) mod q.capacity     @@index
        q.data[rear] ← value                         @@write
        q.size ← q.size + 1                          @@inc
    `,
    typescript: `
      enqueue(value: number): void {
        if (this.size === this.cap) throw new Error("full"); @@full
        const rear = (this.front + this.size) % this.cap; @@index
        this.data[rear] = value;                     @@write
        this.size++;                                 @@inc
      }
    `,
    python: `
      def enqueue(self, value):
          if self.size == self.cap: raise OverflowError("full") @@full
          rear = (self.front + self.size) % self.cap @@index
          self.data[rear] = value                    @@write
          self.size += 1                             @@inc
    `,
    java: `
      void enqueue(int value) {
          if (size == cap) throw new IllegalStateException("full"); @@full
          int rear = (front + size) % cap;           @@index
          data[rear] = value;                        @@write
          size++;                                    @@inc
      }
    `,
  },
  dequeue: {
    pseudo: `
      function DEQUEUE(q)
        if q.size = 0 then error "empty"             @@empty
        value ← q.data[q.front]                      @@read
        q.front ← (q.front + 1) mod q.capacity       @@advance
        q.size ← q.size − 1                          @@advance
        return value                                 @@ret
    `,
    typescript: `
      dequeue(): number {
        if (this.size === 0) throw new Error("empty"); @@empty
        const value = this.data[this.front];         @@read
        this.front = (this.front + 1) % this.cap;    @@advance
        this.size--;                                 @@advance
        return value;                                @@ret
      }
    `,
    python: `
      def dequeue(self):
          if self.size == 0: raise IndexError("empty") @@empty
          value = self.data[self.front]              @@read
          self.front = (self.front + 1) % self.cap   @@advance
          self.size -= 1                             @@advance
          return value                               @@ret
    `,
  },
  pushFront: {
    pseudo: `
      procedure PUSH_FRONT(q, value)
        if q.size = q.capacity then error "full"     @@full
        q.front ← (q.front − 1 + q.capacity) mod q.capacity @@index
        q.data[q.front] ← value                      @@write
        q.size ← q.size + 1                          @@inc
    `,
    typescript: `
      pushFront(value: number): void {
        if (this.size === this.cap) throw new Error("full"); @@full
        this.front = (this.front - 1 + this.cap) % this.cap; @@index
        this.data[this.front] = value;               @@write
        this.size++;                                 @@inc
      }
    `,
  },
  popBack: {
    pseudo: `
      function POP_BACK(q)
        if q.size = 0 then error "empty"             @@empty
        rear ← (q.front + q.size − 1) mod q.capacity
        value ← q.data[rear]                         @@read
        q.size ← q.size − 1                          @@advance
        return value                                 @@ret
    `,
    typescript: `
      popBack(): number {
        if (this.size === 0) throw new Error("empty"); @@empty
        const rear = (this.front + this.size - 1) % this.cap;
        const value = this.data[rear];               @@read
        this.size--;                                 @@advance
        return value;                                @@ret
      }
    `,
  },
};

const values = (s: QueueState) => {
  const out: number[] = [];
  for (let i = 0; i < s.size; i++) out.push(s.slots[(s.front + i) % CAPACITY]!.value);
  return out;
};

const challenges: Challenge<QueueState>[] = [
  {
    id: "queue-line",
    level: 1,
    title: { en: "Open the coffee shop", fr: "Ouvrir le café" },
    goal: { en: "Enqueue 3 customers.", fr: "Faites entrer 3 clients dans la file." },
    hint: { en: "Enqueue adds at the back.", fr: "Enfiler ajoute à la fin." },
    setup: [],
    demo: [
      { op: "enqueue", arg: 1 },
      { op: "enqueue", arg: 2 },
      { op: "enqueue", arg: 3 },
    ],
    check: ({ history }) => history.filter((h) => h.op === "enqueue" && h.outcome !== "full").length >= 3,
  },
  {
    id: "queue-serve",
    level: 1,
    title: { en: "Serve the customers", fr: "Servir les clients" },
    goal: { en: "Dequeue twice. Who gets served first?", fr: "Défilez deux fois. Qui est servi en premier ?" },
    hint: { en: "The one who arrived first.", fr: "Celui arrivé en premier." },
    setup: [5, 9, 2],
    demo: [
      { op: "dequeue", arg: null },
      { op: "dequeue", arg: null },
    ],
    check: ({ history }) => history.filter((h) => h.outcome === "dequeued").length >= 2,
  },
  {
    id: "queue-predict",
    level: 2,
    title: { en: "Think FIFO", fr: "Penser FIFO" },
    goal: { en: "Predict 2 dequeues correctly.", fr: "Prédisez correctement 2 défilements." },
    hint: { en: "Stack = last in first out. Queue = the opposite.", fr: "Pile = dernier entré premier sorti. File = l'inverse." },
    setup: [11, 4, 23, 8],
    check: ({ predicted }) => predicted >= 2,
  },
  {
    id: "queue-wrap",
    level: 2,
    title: { en: "Around the ring", fr: "Le tour de l'anneau" },
    goal: { en: "Make the rear wrap around past slot [7] back to slot [0].", fr: "Faites passer l'arrière au-delà de la case [7] jusqu'à la case [0]." },
    hint: { en: "Dequeue a few first, then keep enqueuing.", fr: "Défilez d'abord quelques éléments, puis continuez d'enfiler." },
    setup: [1, 2, 3, 4, 5, 6],
    check: ({ history }) => history.some((h) => h.outcome === "wrapped" && h.op === "enqueue"),
  },
  {
    id: "queue-full",
    level: 3,
    title: { en: "Break it: overflow", fr: "Cassez-la : débordement" },
    goal: { en: "Try to enqueue into a full ring.", fr: "Essayez d'enfiler dans un anneau plein." },
    hint: { en: "Capacity is 8.", fr: "La capacité est de 8." },
    setup: [1, 2, 3, 4, 5, 6, 7],
    check: ({ history }) => history.some((h) => h.outcome === "full"),
  },
  {
    id: "queue-deque",
    level: 3,
    title: { en: "Double-ended", fr: "Double entrée" },
    goal: { en: "Starting from [3], obtain exactly [1, 2, 3] (front → back) in 2 operations.", fr: "En partant de [3], obtenez exactement [1, 2, 3] (début → fin) en 2 opérations." },
    hint: { en: "A deque can add at the front too.", fr: "Une deque peut aussi ajouter devant." },
    setup: [3],
    check: ({ state, history }) => history.length <= 2 && values(state).join(",") === "1,2,3",
  },
];

export const queue = defineStructure<QueueState>({
  meta: {
    slug: "queue",
    order: 3,
    name: { en: "Queue & Deque", fr: "File & Deque" },
    tagline: { en: "First in, first out, on a ring that never shifts.", fr: "Premier entré, premier sorti, sur un anneau qui ne décale jamais." },
    category: "linear",
    difficulty: 1,
    icon: "ArrowRightLeft",
  },
  limits: { maxSize: CAPACITY, valueMin: 0, valueMax: 99 },
  defaultSeed: [4, 15, 8],
  sampleArg: 7,
  create: createQueue,
  size: (s) => s.size,
  render: (s) => queueScene(s),
  operations: queueOperations,
  messages,
  terms: {
    front: { engineer: { en: "front", fr: "front" }, analogy: { en: "next served", fr: "prochain servi" } },
    rear: { engineer: { en: "rear", fr: "rear" }, analogy: { en: "last in line", fr: "dernier arrivé" } },
  },
  analogy: {
    emoji: "☕",
    glyph: "🧍",
    title: { en: "The line at a coffee shop", fr: "La file d'attente du café" },
    story: {
      en: "People join at the back and get served at the front. Nobody cuts in line… except in a deque, where VIPs can enter at the front.",
      fr: "On rejoint la file par l'arrière et on est servi par l'avant. Personne ne double… sauf dans une deque, où les VIP entrent par l'avant.",
    },
  },
  lesson: {
    summary: {
      en: "A queue is FIFO (First In, First Out). A deque (double-ended queue) allows insertions and removals at both ends.",
      fr: "Une file est FIFO (premier entré, premier sorti). Une deque (file à double entrée) permet d'ajouter et retirer aux deux bouts.",
    },
    keyIdeas: [
      { en: "A circular buffer reuses freed slots: indices wrap with `mod capacity`.", fr: "Un buffer circulaire réutilise les cases libérées : les indices bouclent avec `mod capacité`." },
      { en: "Dequeue moves a pointer, never the elements → O(1).", fr: "Défiler déplace un pointeur, jamais les éléments → O(1)." },
      { en: "On a plain array, removing at index 0 would shift everything: O(n).", fr: "Sur un tableau simple, retirer l'indice 0 décalerait tout : O(n)." },
    ],
    pitfalls: [
      { en: "Confusing full and empty when front = rear: track size explicitly.", fr: "Confondre plein et vide quand front = rear : gardez la taille explicitement." },
      { en: "Forgetting the + capacity before mod when going backwards (negative indices).", fr: "Oublier le + capacité avant le mod en reculant (indices négatifs)." },
    ],
    realWorld: [
      { en: "Print and task queues", fr: "Files d'impression et de tâches" },
      { en: "Breadth-first search", fr: "Parcours en largeur (BFS)" },
      { en: "Network packet buffers", fr: "Tampons de paquets réseau" },
      { en: "Undo history with a size limit (deque)", fr: "Historique d'annulation limité (deque)" },
    ],
  },
  code,
  guide,
  quiz,
  exercises,
  challenges,
});
