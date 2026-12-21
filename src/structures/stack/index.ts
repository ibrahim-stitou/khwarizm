import { defineStructure } from "@/engine/define";
import type { Challenge } from "@/engine/types";
import { stackCode } from "./code";
import { stackAnalogy, stackLesson, stackMessages, stackTerms } from "./content";
import { createStack, MAX_SIZE, stackOperations, stackScene, type StackState } from "./logic";

const challenges: Challenge<StackState>[] = [
  {
    id: "stack-grow",
    difficulty: 1,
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
    difficulty: 1,
    title: { en: "Break it: underflow", fr: "Cassez-la : underflow" },
    goal: { en: "Trigger a stack underflow.", fr: "Provoquez un dépassement par le bas." },
    hint: { en: "What happens if you pop nothing?", fr: "Que se passe-t-il si on dépile du vide ?" },
    setup: [4, 2],
    check: ({ history }) => history.some((h) => h.outcome === "underflow"),
  },
  {
    id: "stack-rebuild",
    difficulty: 2,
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
    check: ({ state, history }) =>
      history.length <= 4 && state.items.map((i) => i.value).join(",") === "7,13,42",
  },
];

export const stack = defineStructure<StackState>({
  meta: {
    slug: "stack",
    name: { en: "Stack", fr: "Pile" },
    tagline: { en: "Last in, first out. The undo button of computing.", fr: "Dernier entré, premier sorti. Le Ctrl+Z de l'informatique." },
    category: "linear",
    difficulty: 1,
    icon: "Layers",
  },
  limits: { maxSize: MAX_SIZE, valueMin: 0, valueMax: 99 },
  defaultSeed: [12, 7, 31],
  create: createStack,
  size: (s) => s.items.length,
  render: (s) => stackScene(s),
  operations: stackOperations,
  messages: stackMessages,
  terms: stackTerms,
  analogy: stackAnalogy,
  lesson: stackLesson,
  code: stackCode,
  challenges,
});
