import { guide } from "./learn";
import { exercises } from "./exercises";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge, LocalizedText, SnippetSource } from "@/engine/types";
import { arrayOperations, arrayScene, CAPACITY, createArray, type ArrayState } from "./logic";

const messages: Record<string, LocalizedText> = {
  "arr.oob": { en: "Index {i} is out of bounds (size {n}).", fr: "L'indice {i} est hors limites (taille {n})." },
  "arr.inBounds": { en: "0 ≤ {i} < {n}: index is valid.", fr: "0 ≤ {i} < {n} : indice valide." },
  "get.predict": { en: "Each cell is 4 bytes. At what address does [{i}] live?", fr: "Chaque case fait 4 octets. À quelle adresse se trouve [{i}] ?" },
  "get.predict.explain": { en: "address = base + {i} × 4 = {addr}. One multiplication, no search.", fr: "adresse = base + {i} × 4 = {addr}. Une multiplication, aucune recherche." },
  "get.addr": { en: "address = {base} + {i} × 4 = {addr}. Jump straight there.", fr: "adresse = {base} + {i} × 4 = {addr}. On y saute directement." },
  "get.done": { en: "Read {value}. O(1), whatever the size: that is random access.", fr: "On lit {value}. O(1), quelle que soit la taille : c'est l'accès direct." },
  "arr.full": { en: "The array is full (fixed capacity).", fr: "Le tableau est plein (capacité fixe)." },
  "insert.check": { en: "size {n} < capacity {cap}: there is room.", fr: "taille {n} < capacité {cap} : il y a de la place." },
  "insert.predict": { en: "How many elements must move to make room for {value}?", fr: "Combien d'éléments doivent bouger pour faire de la place à {value} ?" },
  "insert.predict.explain": { en: "Everything after the insertion point shifts right by one: {moves} moves.", fr: "Tout ce qui suit le point d'insertion se décale d'une case : {moves} déplacements." },
  "arr.shiftRight": { en: "Shift {value}: [{from}] → [{to}].", fr: "On décale {value} : [{from}] → [{to}]." },
  "arr.shiftLeft": { en: "Close the gap: {value} [{from}] → [{to}].", fr: "On comble le trou : {value} [{from}] → [{to}]." },
  "arr.write": { en: "Write {value} at [{i}].", fr: "On écrit {value} en [{i}]." },
  "insert.costly": { en: "Done, but it cost {moves} shifts: O(n).", fr: "Terminé, mais au prix de {moves} décalages : O(n)." },
  "insert.cheap": { en: "Appended at the end, nothing moved: O(1).", fr: "Ajouté à la fin, rien n'a bougé : O(1)." },
  "remove.target": { en: "Remove {value} at [{i}].", fr: "On supprime {value} en [{i}]." },
  "remove.done": { en: "Removed {value}. {moves} elements had to shift left.", fr: "{value} supprimé. {moves} éléments ont dû reculer." },
  "search.compare": { en: "[{i}] = {a} ≠ {value}, next.", fr: "[{i}] = {a} ≠ {value}, suivant." },
  "search.found": { en: "Found {value} at [{i}] after {k} comparisons.", fr: "{value} trouvé en [{i}] après {k} comparaisons." },
  "search.missing": { en: "{value} is not here: we checked all {n} cells. Unsorted ⇒ linear scan.", fr: "{value} n'est pas là : on a vérifié les {n} cases. Non trié ⇒ parcours linéaire." },
};

const code: Record<string, SnippetSource> = {
  get: {
    pseudo: `
      function GET(a, i)
        if i < 0 or i ≥ a.size then error "out of bounds"  @@bounds
        address ← a.base + i × sizeof(element)             @@addr
        return memory[address]                             @@read
    `,
    typescript: `
      get(i: number): number {
        if (i < 0 || i >= this.size) throw new RangeError(); @@bounds
        // the CPU computes base + i * 4 for us            @@addr
        return this.data[i];                               @@read
      }
    `,
    python: `
      def get(self, i):
          if not 0 <= i < self.size: raise IndexError()   @@bounds
          # address = base + i * itemsize                  @@addr
          return self.data[i]                              @@read
    `,
    java: `
      int get(int i) {
          if (i < 0 || i >= size) throw new IndexOutOfBoundsException(); @@bounds
          // base + i * 4                                  @@addr
          return data[i];                                  @@read
      }
    `,
  },
  insert: {
    pseudo: `
      procedure INSERT(a, index, value)
        if a.size = a.capacity then error "full"           @@full
        for j ← a.size − 1 downto index do                 @@shift
          a[j + 1] ← a[j]                                  @@shift
        a[index] ← value                                   @@write
        a.size ← a.size + 1                                @@inc
    `,
    typescript: `
      insert(index: number, value: number): void {
        if (this.size === this.cap) throw new Error("full"); @@full
        for (let j = this.size - 1; j >= index; j--)       @@shift
          this.data[j + 1] = this.data[j];                 @@shift
        this.data[index] = value;                          @@write
        this.size++;                                       @@inc
      }
    `,
    python: `
      def insert(self, index, value):
          if self.size == self.cap: raise OverflowError()  @@full
          for j in range(self.size - 1, index - 1, -1):    @@shift
              self.data[j + 1] = self.data[j]              @@shift
          self.data[index] = value                         @@write
          self.size += 1                                   @@inc
    `,
  },
  removeAt: {
    pseudo: `
      procedure REMOVE_AT(a, index)
        if index ≥ a.size then error "out of bounds"       @@bounds
        for j ← index + 1 to a.size − 1 do                 @@shift
          a[j − 1] ← a[j]                                  @@shift
        a.size ← a.size − 1                                @@dec
    `,
    typescript: `
      removeAt(index: number): void {
        if (index >= this.size) throw new RangeError();    @@bounds
        for (let j = index + 1; j < this.size; j++)        @@shift
          this.data[j - 1] = this.data[j];                 @@shift
        this.size--;                                       @@dec
      }
    `,
    python: `
      def remove_at(self, index):
          if index >= self.size: raise IndexError()        @@bounds
          for j in range(index + 1, self.size):            @@shift
              self.data[j - 1] = self.data[j]              @@shift
          self.size -= 1                                   @@dec
    `,
  },
  search: {
    pseudo: `
      function SEARCH(a, value)
        for i ← 0 to a.size − 1 do
          if a[i] = value then                             @@compare
            return i                                       @@found
        return NOT_FOUND                                   @@missing
    `,
    typescript: `
      indexOf(value: number): number {
        for (let i = 0; i < this.size; i++)
          if (this.data[i] === value)                      @@compare
            return i;                                      @@found
        return -1;                                         @@missing
      }
    `,
    python: `
      def index_of(self, value):
          for i in range(self.size):
              if self.data[i] == value:                    @@compare
                  return i                                 @@found
          return -1                                        @@missing
    `,
  },
};

const challenges: Challenge<ArrayState>[] = [
  {
    id: "array-jump",
    level: 1,
    title: { en: "Teleport", fr: "Téléportation" },
    goal: { en: "Read the value at index 4 with Get.", fr: "Lisez la valeur à l'indice 4 avec Lire." },
    hint: { en: "Type 4, press Get [i].", fr: "Tapez 4, appuyez sur Lire [i]." },
    demo: [{ op: "get", arg: 4 }],
    check: ({ history }) => history.some((h) => h.op === "get" && h.arg === 4 && h.outcome === "read"),
  },
  {
    id: "array-append",
    level: 1,
    title: { en: "Add to the end", fr: "Ajouter à la fin" },
    goal: { en: "Append 2 values. Notice nothing else moves.", fr: "Ajoutez 2 valeurs à la fin. Remarquez que rien d'autre ne bouge." },
    hint: { en: "Append writes in the first free slot.", fr: "Ajouter écrit dans la première case libre." },
    demo: [
      { op: "append", arg: 11 },
      { op: "append", arg: 12 },
    ],
    check: ({ history }) => history.filter((h) => h.outcome === "appended").length >= 2,
  },
  {
    id: "array-predict",
    level: 2,
    title: { en: "Count the shifts", fr: "Compter les décalages" },
    goal: { en: "Correctly predict 2 answers (addresses or shift counts).", fr: "Prédisez correctement 2 réponses (adresses ou nombre de décalages)." },
    hint: { en: "address = base + i × 4", fr: "adresse = base + i × 4" },
    check: ({ predicted }) => predicted >= 2,
  },
  {
    id: "array-oob",
    level: 2,
    title: { en: "Off the edge", fr: "Hors du bord" },
    goal: { en: "Trigger an out-of-bounds error.", fr: "Provoquez une erreur hors limites." },
    hint: { en: "Valid indices go from 0 to size − 1.", fr: "Les indices valides vont de 0 à taille − 1." },
    setup: [3, 1, 4],
    check: ({ history }) => history.some((h) => h.outcome === "out-of-bounds"),
  },
  {
    id: "array-expensive",
    level: 3,
    title: { en: "The expensive insert", fr: "L'insertion coûteuse" },
    goal: { en: "Make a single operation cost 12 units or more (watch the cost meter).", fr: "Faites coûter 12 unités ou plus à une seule opération (regardez le compteur)." },
    hint: { en: "Where is inserting the most painful?", fr: "Où l'insertion est-elle la plus douloureuse ?" },
    setup: [1, 2, 3, 4, 5, 6],
    check: ({ history }) => history.some((h) => h.cost >= 12),
  },
  {
    id: "array-sorted",
    level: 3,
    title: { en: "Tidy up", fr: "Ranger" },
    goal: { en: "Turn [5, 1, 9] into [1, 5, 9] in at most 3 operations.", fr: "Transformez [5, 1, 9] en [1, 5, 9] en 3 opérations max." },
    hint: { en: "Remove, then insert at the right place.", fr: "Supprimez, puis insérez au bon endroit." },
    setup: [5, 1, 9],
    check: ({ state, history }) => history.length <= 3 && state.items.map((i) => i.value).join(",") === "1,5,9",
  },
];

export const dynamicArray = defineStructure<ArrayState>({
  meta: {
    slug: "array",
    order: 1,
    name: { en: "Array", fr: "Tableau" },
    tagline: { en: "Contiguous memory: instant jumps, painful inserts.", fr: "Mémoire contiguë : accès instantané, insertions douloureuses." },
    category: "linear",
    difficulty: 1,
    icon: "Rows3",
  },
  limits: { maxSize: CAPACITY, valueMin: 0, valueMax: 99 },
  defaultSeed: [7, 3, 18, 42, 5, 26],
  sampleArg: 4,
  create: createArray,
  size: (s) => s.items.length,
  render: (s) => arrayScene(s),
  operations: arrayOperations,
  messages,
  terms: {
    i: { engineer: { en: "i", fr: "i" }, analogy: { en: "locker #", fr: "casier n°" } },
    j: { engineer: { en: "j", fr: "j" }, analogy: { en: "mover", fr: "déménageur" } },
  },
  analogy: {
    emoji: "🗄️",
    glyph: "📦",
    title: { en: "A row of numbered lockers", fr: "Une rangée de casiers numérotés" },
    story: {
      en: "You know locker 4 is exactly 4 steps from the first: walk straight there. But to squeeze a box in the middle, everyone after it must move one locker down.",
      fr: "Le casier 4 est à exactement 4 pas du premier : on y va directement. Mais pour glisser une boîte au milieu, tous les suivants doivent se décaler d'un casier.",
    },
  },
  lesson: {
    summary: {
      en: "An array stores elements side by side in memory. The address of element i is base + i × size, so reading any index is O(1).",
      fr: "Un tableau range les éléments côte à côte en mémoire. L'adresse de l'élément i est base + i × taille, donc lire n'importe quel indice est O(1).",
    },
    keyIdeas: [
      { en: "Random access is O(1): one multiplication, one jump.", fr: "L'accès direct est O(1) : une multiplication, un saut." },
      { en: "Insert/delete in the middle shifts elements: O(n).", fr: "Insérer/supprimer au milieu décale les éléments : O(n)." },
      { en: "Contiguity makes arrays cache-friendly: the CPU prefetches neighbours.", fr: "La contiguïté rend les tableaux amis du cache : le CPU précharge les voisins." },
    ],
    pitfalls: [
      { en: "Off-by-one: the last valid index is size − 1.", fr: "Erreur de un : le dernier indice valide est taille − 1." },
      { en: "Removing in a loop while iterating forward skips elements.", fr: "Supprimer dans une boucle en avançant fait sauter des éléments." },
    ],
    realWorld: [
      { en: "Images (pixel buffers)", fr: "Images (tampons de pixels)" },
      { en: "Lists in Python/JS (dynamic arrays)", fr: "Listes Python/JS (tableaux dynamiques)" },
      { en: "Lookup tables", fr: "Tables de correspondance" },
    ],
  },
  code,
  guide,
  quiz,
  exercises,
  challenges,
});
