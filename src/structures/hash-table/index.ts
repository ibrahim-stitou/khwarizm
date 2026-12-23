import { guide } from "./learn";
import { exercises } from "./exercises";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge, LocalizedText, SnippetSource } from "@/engine/types";
import { createHash, hashOperations, hashScene, keysOf, M, MAX_KEYS, type HashState } from "./logic";

const messages: Record<string, LocalizedText> = {
  "panel.load": { en: "Load factor", fr: "Facteur de charge" },
  "ht.hash.start": { en: "Where does {key} go? Ask the hash function.", fr: "Où va {key} ? On demande à la fonction de hachage." },
  "insert.predict": { en: "h({key}) = {key} mod {m}. Which bucket?", fr: "h({key}) = {key} mod {m}. Quel compartiment ?" },
  "insert.predict.explain": { en: "{key} mod {m} = {h}: the remainder of the division.", fr: "{key} mod {m} = {h} : le reste de la division." },
  "ht.hash": { en: "h({key}) = {key} mod {m} = {h}. Jump straight to bucket [{h}].", fr: "h({key}) = {key} mod {m} = {h}. On saute direct au compartiment [{h}]." },
  "ht.dup": { en: "{key} is already in the set: nothing to do.", fr: "{key} est déjà dans l'ensemble : rien à faire." },
  "chain.scan": { en: "Chain holds {a} ≠ {key}: keep scanning.", fr: "La chaîne contient {a} ≠ {key} : on continue." },
  "chain.collision": { en: "Collision! Bucket [{h}] was taken, so {key} joins its chain (length {len}).", fr: "Collision ! Le compartiment [{h}] était occupé, {key} rejoint sa chaîne (longueur {len})." },
  "chain.limit": { en: "The lab caps the table at {max} keys.", fr: "Le labo limite la table à {max} clés." },
  "ht.placed": { en: "{key} stored in bucket [{h}] on the first try: O(1).", fr: "{key} rangé au compartiment [{h}] du premier coup : O(1)." },
  "probe.taken": { en: "Slot [{i}] holds {a}: collision. Probe the next slot [{next}].", fr: "La case [{i}] contient {a} : collision. On sonde la case suivante [{next}]." },
  "probe.tomb": { en: "Slot [{i}] is a tombstone: reusable, but keep checking for duplicates.", fr: "La case [{i}] est une pierre tombale : réutilisable, mais on vérifie les doublons." },
  "probe.placed": { en: "{key} landed in slot [{h}] after {probes} probes. Clusters make this slower over time.", fr: "{key} posé en case [{h}] après {probes} sondages. Les grappes ralentissent tout avec le temps." },
  "probe.full": { en: "Every slot is taken: open addressing can't hold more than m keys.", fr: "Toutes les cases sont prises : l'adressage ouvert ne peut contenir plus de m clés." },
  "ht.found": { en: "Found {key} after {k} comparison(s).", fr: "{key} trouvé après {k} comparaison(s)." },
  "ht.missing": { en: "Bucket scanned, {key} isn't there.", fr: "Compartiment parcouru, {key} n'y est pas." },
  "chain.removed": { en: "{key} unlinked from its chain.", fr: "{key} retiré de sa chaîne." },
  "probe.skipTomb": { en: "Tombstone at [{i}]: someone was here once, keep probing.", fr: "Pierre tombale en [{i}] : quelqu'un était là, on continue de sonder." },
  "probe.notIt": { en: "Slot [{i}] = {a}, not it. Next.", fr: "Case [{i}] = {a}, ce n'est pas ça. Suivante." },
  "probe.foundPastTomb": { en: "Found {key}! Had we emptied that slot instead of leaving a tombstone, the search would have stopped early and missed it.", fr: "{key} trouvé ! Si on avait vidé cette case au lieu d'y laisser une pierre tombale, la recherche se serait arrêtée trop tôt." },
  "probe.tombstone": { en: "Don't empty slot [{i}]: leave a tombstone † so later searches keep probing past it.", fr: "On ne vide pas la case [{i}] : on laisse une pierre tombale † pour que les recherches continuent au-delà." },
  "probe.missing": { en: "Hit an empty slot: {key} is not in the table.", fr: "Case vide atteinte : {key} n'est pas dans la table." },
  "switch.start": { en: "Rebuild every key with {strategy}.", fr: "On reconstruit toutes les clés avec {strategy}." },
  "switch.rehash": { en: "Re-insert {key} → h = {h}.", fr: "On réinsère {key} → h = {h}." },
  "switch.done": { en: "Same keys, different collision strategy. Compare the shapes!", fr: "Mêmes clés, autre stratégie de collision. Comparez les formes !" },
  "switch.dropped": { en: "Probing holds at most m keys: {dropped} key(s) didn't fit.", fr: "Le sondage contient au plus m clés : {dropped} clé(s) n'ont pas tenu." },
};

const code: Record<string, SnippetSource> = {
  insert: {
    pseudo: `
      procedure INSERT(table, key)
        i ← key mod m                           @@hash
        ▸ separate chaining
        for each k in table.bucket[i] do        @@scan
          if k = key then return                @@dup
        table.bucket[i].append(key)             @@write
        ▸ linear probing
        while table.slot[i] is occupied do      @@probe
          if table.slot[i] = key then return    @@dup
          i ← (i + 1) mod m                     @@probe
        table.slot[i] ← key                     @@write
    `,
    typescript: `
      // separate chaining
      insert(key: number): void {
        const i = key % this.m;                 @@hash
        const bucket = this.buckets[i];
        if (bucket.includes(key)) return;       @@scan
        bucket.push(key);                       @@write
      }
      // linear probing
      insertProbing(key: number): void {
        let i = key % this.m;                   @@hash
        while (this.slots[i] !== EMPTY) {       @@probe
          if (this.slots[i] === key) return;    @@dup
          i = (i + 1) % this.m;                 @@probe
        }
        this.slots[i] = key;                    @@write
      }
    `,
    python: `
      # separate chaining
      def insert(self, key):
          i = key % self.m                      @@hash
          if key in self.buckets[i]: return     @@scan
          self.buckets[i].append(key)           @@write

      # linear probing
      def insert_probing(self, key):
          i = key % self.m                      @@hash
          while self.slots[i] is not None:      @@probe
              if self.slots[i] == key: return   @@dup
              i = (i + 1) % self.m              @@probe
          self.slots[i] = key                   @@write
    `,
  },
  search: {
    pseudo: `
      function CONTAINS(table, key)
        i ← key mod m                           @@hash
        ▸ chaining: scan bucket i
        for each k in table.bucket[i] do        @@scan
          if k = key then return true           @@found
        ▸ probing: walk until an EMPTY slot
        while table.slot[i] ≠ EMPTY do          @@probe
          if table.slot[i] = key then return true @@found
          i ← (i + 1) mod m                     @@probe
        return false                            @@missing
    `,
    typescript: `
      has(key: number): boolean {
        const i = key % this.m;                 @@hash
        for (const k of this.buckets[i])        @@scan
          if (k === key) return true;           @@found
        return false;                           @@missing
      }
    `,
    python: `
      def __contains__(self, key):
          i = key % self.m                      @@hash
          for k in self.buckets[i]:             @@scan
              if k == key: return True          @@found
          return False                          @@missing
    `,
  },
  delete: {
    pseudo: `
      procedure DELETE(table, key)
        i ← key mod m                           @@hash
        ▸ chaining
        remove key from table.bucket[i]         @@remove
        ▸ probing
        while table.slot[i] ≠ EMPTY do          @@probe
          if table.slot[i] = key then           @@found
            table.slot[i] ← TOMBSTONE           @@remove
            return
          i ← (i + 1) mod m                     @@probe
        error "not found"                       @@missing
    `,
    typescript: `
      deleteProbing(key: number): void {
        let i = key % this.m;                   @@hash
        while (this.slots[i] !== EMPTY) {       @@probe
          if (this.slots[i] === key) {          @@found
            this.slots[i] = TOMBSTONE;          @@remove
            return;
          }
          i = (i + 1) % this.m;                 @@probe
        }
        throw new Error("not found");           @@missing
      }
    `,
  },
};

const challenges: Challenge<HashState>[] = [
  {
    id: "hash-drawers",
    level: 1,
    title: { en: "Fill the drawers", fr: "Remplir les tiroirs" },
    goal: { en: "Insert 3 keys. Each one jumps straight to its drawer.", fr: "Insérez 3 clés. Chacune saute directement dans son tiroir." },
    hint: { en: "The drawer number is key mod 7.", fr: "Le numéro de tiroir est clé mod 7." },
    setup: [],
    demo: [
      { op: "insert", arg: 10 },
      { op: "insert", arg: 22 },
      { op: "insert", arg: 5 },
    ],
    check: ({ history }) => history.filter((h) => h.op === "insert" && (h.outcome === "inserted" || h.outcome === "collision" || h.outcome === "long-probe")).length >= 3,
  },
  {
    id: "hash-find",
    level: 1,
    title: { en: "Instant lookup", fr: "Recherche instantanée" },
    goal: { en: "Search for 15 and see how few comparisons it takes.", fr: "Cherchez 15 et voyez le peu de comparaisons nécessaires." },
    hint: { en: "15 mod 7 = 1.", fr: "15 mod 7 = 1." },
    setup: [3, 15, 30, 41, 26],
    demo: [{ op: "search", arg: 15 }],
    check: ({ history }) => history.some((h) => h.op === "search" && h.arg === 15 && h.outcome?.startsWith("found")),
  },
  {
    id: "hash-predict",
    level: 2,
    title: { en: "Be the hash function", fr: "Soyez la fonction de hachage" },
    goal: { en: "Predict the bucket of 3 inserts correctly.", fr: "Prédisez correctement le compartiment de 3 insertions." },
    hint: { en: "Divide by 7, keep the remainder.", fr: "Divisez par 7, gardez le reste." },
    setup: [],
    check: ({ predicted }) => predicted >= 3,
  },
  {
    id: "hash-collide",
    level: 2,
    title: { en: "Make them collide", fr: "Provoquer une collision" },
    goal: { en: "Insert a key that collides with 9.", fr: "Insérez une clé qui entre en collision avec 9." },
    hint: { en: "9 mod 7 = 2. Which other numbers give 2?", fr: "9 mod 7 = 2. Quels autres nombres donnent 2 ?" },
    setup: [9],
    check: ({ history }) => history.some((h) => h.outcome === "collision" || h.outcome === "long-probe"),
  },
  {
    id: "hash-cluster",
    level: 3,
    title: { en: "Primary clustering", fr: "Grappe primaire" },
    goal: { en: "Switch to linear probing, then make one insert probe 3+ occupied slots.", fr: "Passez au sondage linéaire, puis faites sonder 3+ cases occupées à une insertion." },
    hint: { en: "Keys 0, 7, 14, 21 all want slot [0].", fr: "Les clés 0, 7, 14, 21 veulent toutes la case [0]." },
    setup: [0, 7, 14],
    check: ({ history }) => history.some((h) => h.outcome === "long-probe"),
  },
  {
    id: "hash-tombstone",
    level: 3,
    title: { en: "Why tombstones?", fr: "Pourquoi des pierres tombales ?" },
    goal: { en: "In probing mode, delete a key and then still find a key stored after it.", fr: "En mode sondage, supprimez une clé puis retrouvez une clé rangée après elle." },
    hint: { en: "Start with [0, 7, 14]: switch, delete 7, search 14.", fr: "Avec [0, 7, 14] : changez de stratégie, supprimez 7, cherchez 14." },
    setup: [0, 7, 14],
    check: ({ history }) => history.some((h) => h.outcome === "found-past-tomb"),
  },
];

export const hashTable = defineStructure<HashState>({
  meta: {
    slug: "hash-table",
    order: 5,
    name: { en: "Hash Table", fr: "Table de hachage" },
    tagline: { en: "Turn a key into an address. Average O(1) for everything.", fr: "Transformer une clé en adresse. O(1) en moyenne pour tout." },
    category: "associative",
    difficulty: 2,
    icon: "Hash",
  },
  limits: { maxSize: MAX_KEYS, valueMin: 0, valueMax: 99 },
  defaultSeed: [12, 23, 5, 19, 40],
  sampleArg: 26,
  create: (seed) => createHash(seed),
  size: (s) => keysOf(s).length,
  render: (s) => hashScene(s),
  operations: hashOperations,
  messages,
  terms: {
    h: { engineer: { en: `h(k) mod ${M}`, fr: `h(k) mod ${M}` }, analogy: { en: "drawer", fr: "tiroir" } },
  },
  analogy: {
    emoji: "🗃️",
    glyph: "🏷️",
    title: { en: "A cloakroom with numbered hooks", fr: "Un vestiaire aux crochets numérotés" },
    story: {
      en: "Your ticket number tells the attendant exactly which hook to check: no searching. If two coats get the same hook, they hang together (chaining) or the second goes on the next free hook (probing).",
      fr: "Votre ticket indique exactement quel crochet regarder : aucune recherche. Si deux manteaux tombent sur le même crochet, on les suspend ensemble (chaînage) ou le second va au crochet libre suivant (sondage).",
    },
  },
  lesson: {
    summary: {
      en: "A hash table maps a key to a bucket with a hash function, giving O(1) average insert, search and delete. Collisions are inevitable and must be handled.",
      fr: "Une table de hachage associe une clé à un compartiment via une fonction de hachage : insertion, recherche et suppression en O(1) en moyenne. Les collisions sont inévitables et doivent être gérées.",
    },
    keyIdeas: [
      { en: "Load factor α = n/m drives performance: resize when it gets too high.", fr: "Le facteur de charge α = n/m pilote les performances : on redimensionne quand il devient trop grand." },
      { en: "Chaining: buckets hold lists. Probing: everything stays in the array.", fr: "Chaînage : les compartiments contiennent des listes. Sondage : tout reste dans le tableau." },
      { en: "Worst case O(n) if everything collides (bad hash or attack).", fr: "Pire cas O(n) si tout entre en collision (mauvais hachage ou attaque)." },
    ],
    pitfalls: [
      { en: "Emptying a slot in open addressing breaks later searches: use tombstones.", fr: "Vider une case en adressage ouvert casse les recherches suivantes : utilisez des pierres tombales." },
      { en: "A table size with common factors with your keys clusters them (prefer primes).", fr: "Une taille ayant des facteurs communs avec vos clés les regroupe (préférez un nombre premier)." },
      { en: "No ordering: iterating a hash map doesn't give sorted keys.", fr: "Pas d'ordre : parcourir une table de hachage ne donne pas les clés triées." },
    ],
    realWorld: [
      { en: "Dictionaries / objects / maps in every language", fr: "Dictionnaires / objets / maps dans tous les langages" },
      { en: "Database indexes and caches", fr: "Index de bases de données et caches" },
      { en: "Deduplication, counting words", fr: "Dédoublonnage, comptage de mots" },
    ],
  },
  code,
  guide,
  quiz,
  exercises,
  challenges,
});
