import type { Analogy, LocalizedText, Lesson, Term } from "@/engine/types";

/** Every caption a step can show. `{name}` placeholders are filled from step params. */
export const stackMessages: Record<string, LocalizedText> = {
  "push.check": {
    en: "Is there room? size {size} < capacity {cap} → yes, write in place.",
    fr: "Reste-t-il de la place ? taille {size} < capacité {cap} → oui, on écrit sur place.",
  },
  "push.full": {
    en: "size {size} == capacity {cap}: the buffer is full. Time to grow!",
    fr: "taille {size} == capacité {cap} : le tableau est plein. Il faut l'agrandir !",
  },
  "push.limit": {
    en: "Visual limit reached ({max} items). Pop something first.",
    fr: "Limite visuelle atteinte ({max} éléments). Dépilez d'abord.",
  },
  "push.grow": {
    en: "Allocate a NEW contiguous block, twice as big: {cap} → {newCap} slots.",
    fr: "On alloue un NOUVEAU bloc contigu, deux fois plus grand : {cap} → {newCap} cases.",
  },
  "push.copy": {
    en: "Copy item [{i}] = {value} into the new block. This is the O(n) part.",
    fr: "Copie de l'élément [{i}] = {value} dans le nouveau bloc. C'est la partie en O(n).",
  },
  "push.free": {
    en: "Free the old block. Doubling means this rarely happens → amortized O(1).",
    fr: "On libère l'ancien bloc. Doubler la taille rend cela rare → O(1) amorti.",
  },
  "push.write": { en: "Write {value} at index {i}.", fr: "On écrit {value} à l'indice {i}." },
  "push.done": { en: "Move top up. {value} is now on top.", fr: "On monte top. {value} est maintenant au sommet." },
  "pop.check": { en: "Not empty (size {size}). Look at the top.", fr: "Non vide (taille {size}). On regarde le sommet." },
  "pop.underflow": {
    en: "Stack underflow! Popping an empty stack is an error.",
    fr: "Dépassement par le bas (underflow) ! Dépiler une pile vide est une erreur.",
  },
  "pop.predict": { en: "Which value will pop() return?", fr: "Quelle valeur pop() va-t-elle renvoyer ?" },
  "pop.predict.explain": {
    en: "Last In, First Out: the most recent push ({value}) leaves first.",
    fr: "Dernier entré, premier sorti : le dernier empilé ({value}) sort en premier.",
  },
  "pop.read": { en: "Read the top value: {value}.", fr: "On lit la valeur du sommet : {value}." },
  "pop.dec": {
    en: "Move top down to index {i}. The old slot is now garbage, nothing is erased.",
    fr: "On descend top à l'indice {i}. L'ancienne case devient inutile, rien n'est effacé.",
  },
  "pop.done": { en: "Return {value}. Constant time, no shifting.", fr: "On renvoie {value}. Temps constant, aucun décalage." },
  "peek.empty": { en: "Empty stack: nothing to peek at.", fr: "Pile vide : rien à consulter." },
  "peek.done": { en: "Peek returns {value} without removing it.", fr: "Peek renvoie {value} sans le retirer." },
};

export const stackTerms: Record<string, Term> = {
  top: {
    engineer: { en: "top", fr: "top" },
    analogy: { en: "top pancake", fr: "crêpe du dessus" },
  },
};

export const stackAnalogy: Analogy = {
  emoji: "🥞",
  glyph: "🥞",
  title: { en: "A stack of pancakes", fr: "Une pile de crêpes" },
  story: {
    en: "You can only put a pancake on top, and you can only eat the one on top. The browser Back button and Ctrl+Z work exactly like this.",
    fr: "On ne pose une crêpe que sur le dessus, et on ne mange que celle du dessus. Le bouton Retour du navigateur et Ctrl+Z fonctionnent exactement ainsi.",
  },
};

export const stackLesson: Lesson = {
  summary: {
    en: "A stack is a LIFO collection (Last In, First Out): the only element you can touch is the most recent one.",
    fr: "Une pile est une collection LIFO (dernier entré, premier sorti) : le seul élément accessible est le plus récent.",
  },
  keyIdeas: [
    {
      en: "push, pop and peek only touch the top → O(1), whatever the size.",
      fr: "push, pop et peek ne touchent que le sommet → O(1), quelle que soit la taille.",
    },
    {
      en: "Backed by an array, a full stack must reallocate: one push costs O(n), but doubling keeps the average at O(1) (amortized).",
      fr: "Avec un tableau, une pile pleine doit se réallouer : un push coûte O(n), mais doubler la taille garde la moyenne à O(1) (amorti).",
    },
    {
      en: "Pop does not erase memory: it just moves the top index.",
      fr: "Pop n'efface pas la mémoire : il déplace seulement l'indice du sommet.",
    },
  ],
  pitfalls: [
    { en: "Popping an empty stack (underflow).", fr: "Dépiler une pile vide (underflow)." },
    {
      en: "Growing by +1 instead of ×2 turns n pushes into O(n²) work.",
      fr: "Agrandir de +1 au lieu de ×2 transforme n push en un travail O(n²).",
    },
  ],
  realWorld: [
    { en: "The call stack of every program", fr: "La pile d'appels de tout programme" },
    { en: "Undo / Redo", fr: "Annuler / Rétablir" },
    { en: "Matching brackets in a compiler", fr: "Vérifier les parenthèses dans un compilateur" },
    { en: "Depth-first search", fr: "Parcours en profondeur (DFS)" },
  ],
};
