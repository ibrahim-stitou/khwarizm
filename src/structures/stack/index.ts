import { guide } from "./learn";
import { exercises } from "./exercises";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge } from "@/engine/types";
import { stackCode } from "./code";
import { stackAnalogy, stackLesson, stackMessages, stackTerms } from "./content";
import { createStack, MAX_SIZE, stackOperations, stackScene, type StackState } from "./logic";

const challenges: Challenge<StackState>[] = [
  // ---------------------------------------------------------------- 1 · Discover
  {
    id: "stack-tower",
    level: 1,
    title: { en: "Build a tower", fr: "Construire une tour" },
    goal: { en: "Push 3 values. Watch where each one lands.", fr: "Empilez 3 valeurs. Regardez où chacune atterrit." },
    hint: { en: "Type a value, press Push. Repeat.", fr: "Tapez une valeur, appuyez sur Empiler. Recommencez." },
    setup: [],
    demo: [
      { op: "push", arg: 5 },
      { op: "push", arg: 8 },
      { op: "push", arg: 2 },
    ],
    check: ({ history }) => history.filter((h) => h.op === "push" && h.outcome !== "limit").length >= 3,
  },
  {
    id: "stack-top-only",
    level: 1,
    title: { en: "Only the top", fr: "Seulement le dessus" },
    goal: { en: "Pop twice. Which pancakes leave first?", fr: "Dépilez deux fois. Quelles crêpes partent en premier ?" },
    hint: { en: "Pop always takes the most recent one.", fr: "Pop prend toujours la plus récente." },
    setup: [3, 6, 9],
    demo: [
      { op: "pop", arg: null },
      { op: "pop", arg: null },
    ],
    check: ({ history }) => history.filter((h) => h.outcome === "popped").length >= 2,
  },
  // ---------------------------------------------------------------- 2 · Understand
  {
    id: "stack-predict",
    level: 2,
    title: { en: "Think LIFO", fr: "Penser LIFO" },
    goal: { en: "Predict the result of 2 pops correctly (Predict mode on).", fr: "Prédisez correctement le résultat de 2 pop (mode prédiction activé)." },
    hint: { en: "Last in, first out: what did you push last?", fr: "Dernier entré, premier sorti : qu'avez-vous empilé en dernier ?" },
    setup: [14, 3, 27, 8],
    check: ({ predicted }) => predicted >= 2,
  },
  {
    id: "stack-peek",
    level: 2,
    title: { en: "Look, don't touch", fr: "Regarder sans toucher" },
    goal: { en: "Read the top with peek, then check that the size did not change.", fr: "Lisez le sommet avec peek, puis vérifiez que la taille n'a pas changé." },
    hint: { en: "peek is pop's polite cousin.", fr: "peek est le cousin poli de pop." },
    setup: [4, 1],
    demo: [{ op: "peek", arg: null }],
    check: ({ history }) => history.some((h) => h.outcome === "peeked"),
  },
  // ---------------------------------------------------------------- 3 · Master
  {
    id: "stack-grow",
    level: 3,
    title: { en: "Outgrow the buffer", fr: "Faire déborder le tableau" },
    goal: {
      en: "Push until the stack is forced to reallocate. Watch the cost meter spike.",
      fr: "Empilez jusqu'à forcer une réallocation. Observez le pic du compteur de coût.",
    },
    hint: { en: "Capacity starts at 4. Count the slots.", fr: "La capacité de départ est 4. Comptez les cases." },
    setup: [3, 8, 5],
    check: ({ history }) => history.some((h) => h.outcome === "resized"),
  },
  {
    id: "stack-underflow",
    level: 3,
    title: { en: "Break it: underflow", fr: "Cassez-la : underflow" },
    goal: { en: "Trigger a stack underflow.", fr: "Provoquez un dépassement par le bas." },
    hint: { en: "What happens if you pop nothing?", fr: "Que se passe-t-il si on dépile du vide ?" },
    setup: [4, 2],
    check: ({ history }) => history.some((h) => h.outcome === "underflow"),
  },
  {
    id: "stack-rebuild",
    level: 3,
    title: { en: "Rebuild the tower", fr: "Reconstruire la tour" },
    goal: {
      en: "Turn [7, 99, 50] into exactly [7, 13, 42] (bottom → top) in at most 4 operations.",
      fr: "Transformez [7, 99, 50] en exactement [7, 13, 42] (bas → haut) en 4 opérations max.",
    },
    hint: {
      en: "You can't reach 99 without removing what's above it.",
      fr: "Impossible d'atteindre 99 sans retirer ce qui est au-dessus.",
    },
    setup: [7, 99, 50],
    check: ({ state, history }) => history.length <= 4 && state.items.map((i) => i.value).join(",") === "7,13,42",
  },
];

export const stack = defineStructure<StackState>({
  meta: {
    slug: "stack",
    order: 2,
    name: { en: "Stack", fr: "Pile" },
    tagline: { en: "Last in, first out. The undo button of computing.", fr: "Dernier entré, premier sorti. Le Ctrl+Z de l'informatique." },
    category: "linear",
    difficulty: 1,
    icon: "Layers",
  },
  limits: { maxSize: MAX_SIZE, valueMin: 0, valueMax: 99 },
  defaultSeed: [12, 7, 31],
  sampleArg: 42,
  create: createStack,
  size: (s) => s.items.length,
  render: (s) => stackScene(s),
  operations: stackOperations,
  messages: stackMessages,
  terms: stackTerms,
  analogy: stackAnalogy,
  lesson: stackLesson,
  code: stackCode,
  guide,
  quiz,
  exercises,
  challenges,
});
