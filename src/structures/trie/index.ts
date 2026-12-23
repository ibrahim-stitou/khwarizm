import { guide } from "./learn";
import { exercises } from "./exercises";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge, LocalizedText, SnippetSource } from "@/engine/types";
import { createTrie, DICTIONARY, MAX_NODES, trieOperations, trieScene, wordsOf, type TrieState } from "./logic";

const messages: Record<string, LocalizedText> = {
  "panel.typed": { en: "Letters", fr: "Lettres" },
  "panel.suggest": { en: "Suggestions", fr: "Suggestions" },
  "trie.invalid": { en: "Type a word made of letters a–z.", fr: "Tapez un mot composé de lettres a–z." },
  "trie.limit": { en: "The lab caps the trie at 40 nodes.", fr: "Le labo limite le trie à 40 nœuds." },
  "trie.start": { en: "Spell \"{word}\" from the root, one letter per level.", fr: "On épelle « {word} » depuis la racine, une lettre par niveau." },
  "trie.follow": { en: "Edge '{ch}' exists: follow it.", fr: "L'arête « {ch} » existe : on la suit." },
  "trie.create": { en: "No '{ch}' here yet: create a node.", fr: "Pas encore de « {ch} » ici : on crée un nœud." },
  "trie.dup": { en: "\"{word}\" was already stored.", fr: "« {word} » était déjà stocké." },
  "trie.done": { en: "Mark the last node as a word end (square). {shared} letters were shared, {created} new.", fr: "On marque le dernier nœud comme fin de mot (carré). {shared} lettres partagées, {created} nouvelles." },
  "trie.doneShared": { en: "Every letter of \"{word}\" already existed: just mark the end. Zero new nodes!", fr: "Toutes les lettres de « {word} » existaient : on marque juste la fin. Zéro nouveau nœud !" },
  "trie.noEdge": { en: "No '{ch}' after \"{prefix}\": no word goes this way.", fr: "Pas de « {ch} » après « {prefix} » : aucun mot ne passe par là." },
  "trie.found": { en: "\"{word}\" found in {k} steps: the cost depends on the word length, not on how many words are stored.", fr: "« {word} » trouvé en {k} étapes : le coût dépend de la longueur du mot, pas du nombre de mots stockés." },
  "trie.prefixOnly": { en: "The path exists, but this node isn't a word end: \"{word}\" is only a prefix.", fr: "Le chemin existe, mais ce nœud n'est pas une fin de mot : « {word} » n'est qu'un préfixe." },
  "auto.start": { en: "Autocomplete \"{prefix}\": walk the prefix, then collect everything below.", fr: "Autocomplétion de « {prefix} » : on parcourt le préfixe, puis on récolte tout ce qui est dessous." },
  "auto.predict": { en: "How many stored words start with \"{prefix}\"?", fr: "Combien de mots stockés commencent par « {prefix} » ?" },
  "auto.predict.explain": { en: "{n}: every word end in the subtree under the prefix.", fr: "{n} : chaque fin de mot du sous-arbre sous le préfixe." },
  "auto.word": { en: "Word end → suggest \"{word}\".", fr: "Fin de mot → on suggère « {word} »." },
  "auto.done": { en: "{n} suggestions. Reaching the prefix cost only {k} steps.", fr: "{n} suggestions. Atteindre le préfixe n'a coûté que {k} étapes." },
  "auto.none": { en: "Nothing starts with \"{prefix}\".", fr: "Rien ne commence par « {prefix} »." },
};

const code: Record<string, SnippetSource> = {
  insert: {
    pseudo: `
      procedure INSERT(trie, word)
        node ← trie.root                         @@start
        for each ch in word do
          if ch ∉ node.children then             @@create
            node.children[ch] ← new Node()       @@create
          node ← node.children[ch]               @@follow
        node.isWord ← true                       @@mark
    `,
    typescript: `
      insert(word: string): void {
        let node = this.root;                    @@start
        for (const ch of word) {
          node.children[ch] ??= new TrieNode();  @@create
          node = node.children[ch];              @@follow
        }
        node.isWord = true;                      @@mark
      }
    `,
    python: `
      def insert(self, word):
          node = self.root                       @@start
          for ch in word:
              if ch not in node.children:        @@create
                  node.children[ch] = Node()     @@create
              node = node.children[ch]           @@follow
          node.is_word = True                    @@mark
    `,
    java: `
      void insert(String word) {
          Node node = root;                      @@start
          for (char ch : word.toCharArray()) {
              node.children.putIfAbsent(ch, new Node()); @@create
              node = node.children.get(ch);      @@follow
          }
          node.isWord = true;                    @@mark
      }
    `,
  },
  search: {
    pseudo: `
      function SEARCH(trie, word)
        node ← trie.root
        for each ch in word do
          if ch ∉ node.children then return false @@missing
          node ← node.children[ch]               @@follow
        if node.isWord then return true          @@found
        return false                             @@prefixOnly
    `,
    typescript: `
      has(word: string): boolean {
        let node = this.root;
        for (const ch of word) {
          const next = node.children[ch];
          if (!next) return false;               @@missing
          node = next;                           @@follow
        }
        if (node.isWord) return true;            @@found
        return false;                            @@prefixOnly
      }
    `,
    python: `
      def search(self, word):
          node = self.root
          for ch in word:
              if ch not in node.children: return False @@missing
              node = node.children[ch]           @@follow
          if node.is_word: return True           @@found
          return False                           @@prefixOnly
    `,
  },
  autocomplete: {
    pseudo: `
      function AUTOCOMPLETE(trie, prefix)
        node ← walk prefix from root             @@descend
        if node = null then return []            @@missing
        results ← []                             @@start
        DFS(node): if node.isWord then results.add(word) @@collect
        return results                           @@done
    `,
    python: `
      def autocomplete(self, prefix):
          node = self.root                       @@start
          for ch in prefix:                      @@descend
              if ch not in node.children: return [] @@missing
              node = node.children[ch]           @@descend
          out = []
          def dfs(n, word):
              if n.is_word: out.append(word)     @@collect
              for ch, child in sorted(n.children.items()):
                  dfs(child, word + ch)
          dfs(node, prefix)
          return out                             @@done
    `,
  },
};

const idx = (w: string) => DICTIONARY.indexOf(w as (typeof DICTIONARY)[number]);

const challenges: Challenge<TrieState>[] = [
  {
    id: "trie-spell",
    level: 1,
    title: { en: "Spell it out", fr: "Épeler" },
    goal: { en: "Insert the word \"cat\".", fr: "Insérez le mot « cat »." },
    hint: { en: "One letter per level, starting at the root.", fr: "Une lettre par niveau, en partant de la racine." },
    setup: [],
    demo: [{ op: "insert", arg: "cat" }],
    check: ({ state }) => wordsOf(state.root).includes("cat"),
  },
  {
    id: "trie-share",
    level: 1,
    title: { en: "Share the road", fr: "Partager la route" },
    goal: { en: "Insert \"care\" next to \"car\" and see how many letters get reused.", fr: "Insérez « care » à côté de « car » et voyez combien de lettres sont réutilisées." },
    hint: { en: "c, a, r are already there.", fr: "c, a, r sont déjà là." },
    setup: [idx("car")],
    demo: [{ op: "insert", arg: "care" }],
    check: ({ state }) => wordsOf(state.root).includes("care") && wordsOf(state.root).includes("car"),
  },
  {
    id: "trie-predict",
    level: 2,
    title: { en: "Count the branch", fr: "Compter la branche" },
    goal: { en: "Correctly predict 2 autocomplete counts.", fr: "Prédisez correctement 2 nombres de suggestions." },
    hint: { en: "Count the square nodes below the prefix.", fr: "Comptez les nœuds carrés sous le préfixe." },
    setup: [idx("car"), idx("card"), idx("care"), idx("cat"), idx("to"), idx("top"), idx("toy")],
    check: ({ predicted }) => predicted >= 2,
  },
  {
    id: "trie-prefix-only",
    level: 2,
    title: { en: "Prefix ≠ word", fr: "Préfixe ≠ mot" },
    goal: { en: "Search a string whose path exists but isn't a stored word.", fr: "Cherchez une chaîne dont le chemin existe mais qui n'est pas un mot stocké." },
    hint: { en: "\"tre\" is on the way to \"tree\"…", fr: "« tre » est sur le chemin de « tree »…" },
    setup: [idx("tree"), idx("trie"), idx("tea")],
    check: ({ history }) => history.some((h) => h.outcome === "prefix-only"),
  },
  {
    id: "trie-free-word",
    level: 3,
    title: { en: "A word for free", fr: "Un mot gratuit" },
    goal: { en: "Insert a word that creates zero new nodes.", fr: "Insérez un mot qui ne crée aucun nouveau nœud." },
    hint: { en: "It must be a prefix of a stored word.", fr: "Ce doit être un préfixe d'un mot stocké." },
    setup: [idx("card"), idx("dot"), idx("tree")],
    check: ({ history }) => history.some((h) => h.outcome === "shared"),
  },
  {
    id: "trie-keyboard",
    level: 3,
    title: { en: "Build a keyboard", fr: "Construire un clavier" },
    goal: { en: "Make autocomplete of \"te\" return exactly 3 words.", fr: "Faites que l'autocomplétion de « te » renvoie exactement 3 mots." },
    hint: { en: "tea and ten are there. Add one more.", fr: "tea et ten sont là. Ajoutez-en un." },
    setup: [idx("tea"), idx("ten"), idx("to")],
    check: ({ state, history }) => wordsOf(state.root).filter((w) => w.startsWith("te")).length === 3 && history.some((h) => h.op === "autocomplete" && h.outcome === "suggested"),
  },
];

export const trie = defineStructure<TrieState>({
  meta: {
    slug: "trie",
    order: 9,
    name: { en: "Trie", fr: "Trie (arbre préfixe)" },
    tagline: { en: "Words share their beginnings. Lookups cost the word's length.", fr: "Les mots partagent leurs débuts. Une recherche coûte la longueur du mot." },
    category: "string",
    difficulty: 2,
    icon: "Type",
  },
  customSeed: false,
  limits: { maxSize: MAX_NODES, valueMin: 0, valueMax: DICTIONARY.length - 1 },
  defaultSeed: [idx("car"), idx("card"), idx("cat"), idx("do"), idx("dog"), idx("tea"), idx("ten")],
  sampleArg: "care",
  create: createTrie,
  size: (s) => wordsOf(s.root).length,
  render: (s) => trieScene(s),
  operations: trieOperations,
  messages,
  terms: {
    cur: { engineer: { en: "node", fr: "nœud" }, analogy: { en: "finger", fr: "doigt" } },
  },
  analogy: {
    emoji: "📖",
    glyph: "🔤",
    title: { en: "A dictionary's thumb index", fr: "Les onglets d'un dictionnaire" },
    story: {
      en: "To find \"card\" you open C, then CA, then CAR… Every word starting with \"ca\" lives behind the same tab. Your phone keyboard suggests words exactly like that.",
      fr: "Pour trouver « card », on ouvre C, puis CA, puis CAR… Tous les mots commençant par « ca » sont derrière le même onglet. Le clavier de votre téléphone suggère des mots exactement ainsi.",
    },
  },
  lesson: {
    summary: {
      en: "A trie stores strings character by character along root-to-node paths. Words with a common prefix share the same nodes; a flag marks where a word ends.",
      fr: "Un trie stocke les chaînes caractère par caractère le long de chemins racine→nœud. Les mots ayant un préfixe commun partagent les mêmes nœuds ; un drapeau marque la fin d'un mot.",
    },
    keyIdeas: [
      { en: "Insert/search cost O(k), k = word length, independent of the number of words.", fr: "Insertion/recherche en O(k), k = longueur du mot, indépendamment du nombre de mots." },
      { en: "Prefix queries are natural: walk the prefix, then explore the subtree.", fr: "Les requêtes par préfixe sont naturelles : parcourir le préfixe, puis explorer le sous-arbre." },
      { en: "The end-of-word flag distinguishes \"car\" from the prefix of \"card\".", fr: "Le drapeau de fin de mot distingue « car » du préfixe de « card »." },
    ],
    pitfalls: [
      { en: "Memory hungry: one child map per node. Compressed tries (radix trees) fix this.", fr: "Gourmand en mémoire : une table d'enfants par nœud. Les tries compressés (radix) corrigent cela." },
      { en: "Forgetting the end flag makes every prefix look like a word.", fr: "Oublier le drapeau de fin fait passer chaque préfixe pour un mot." },
    ],
    realWorld: [
      { en: "Keyboard autocomplete, search suggestions", fr: "Autocomplétion de clavier, suggestions de recherche" },
      { en: "Spell checkers", fr: "Correcteurs orthographiques" },
      { en: "IP routing tables (longest prefix match)", fr: "Tables de routage IP (plus long préfixe)" },
    ],
  },
  code,
  guide,
  quiz,
  exercises,
  challenges,
});
