export const en = {
  brand: { name: "StructuraFlow", tagline: "Data structures you can touch." },
  nav: { lab: "Lab", roadmap: "Roadmap", github: "GitHub", search: "Search", language: "Language", theme: "Theme" },
  landing: {
    eyebrow: "Open source · 100% in your browser · EN / FR",
    title1: "Stop reading about data structures.",
    title2: "Start playing with them.",
    subtitle:
      "Step through every pointer move, rewind time, predict the next frame, and watch the real cost of each operation. No textbook, no account, no install.",
    cta: "Open the lab",
    secondary: "Contribute a structure",
    tryIt: "Try it right here: push and pop",
    pillarsTitle: "Built for the moment it clicks",
    pillars: [
      { title: "Time travel", body: "Every operation becomes a timeline. Pause, scrub, step backwards, replay at 4×." },
      { title: "Predict first", body: "The lab freezes and asks what happens next. Guessing before seeing is how memory sticks." },
      { title: "Code in sync", body: "The exact line runs as the diagram moves, in pseudocode, TypeScript, Python or Java." },
      { title: "Real cost", body: "A live meter counts reads, writes and comparisons, so O(n) stops being abstract." },
      { title: "Two lenses", body: "Switch between a real-world analogy and raw engineering: addresses, buffers, structs." },
      { title: "Break it", body: "Challenges dare you to cause overflow, collisions and worst cases, then fix them." },
    ],
    roadmapTitle: "The roadmap",
    available: "Available",
    soon: "Coming soon",
    footer: "MIT licensed. Made by learners, for learners.",
  },
  lab: {
    operations: "Operations",
    value: "Value",
    random: "Random",
    reset: "Reset",
    share: "Share",
    copied: "Link copied!",
    lesson: "Lesson",
    keyIdeas: "Key ideas",
    pitfalls: "Pitfalls",
    realWorld: "In the real world",
    challenges: "Challenges",
    startChallenge: "Start",
    activeChallenge: "Active",
    completed: "Completed",
    hint: "Hint",
    challengeDone: "Challenge complete!",
    idle: "Pick an operation to see it unfold step by step.",
    history: "History",
    empty: "No operations yet",
  },
  modes: { engineer: "Engineer", analogy: "Analogy", predict: "Predict mode" },
  playback: {
    play: "Play",
    pause: "Pause",
    stepBack: "Step back",
    stepForward: "Step forward",
    restart: "Restart",
    end: "Jump to end",
    speed: "Speed",
    step: "Step",
    of: "of",
  },
  predict: { title: "Your prediction", correct: "Correct!", wrong: "Not quite.", continue: "Continue" },
  inspector: {
    code: "Code",
    complexity: "Complexity",
    best: "Best",
    average: "Average",
    worst: "Worst",
    amortized: "Amortized",
    observed: "Observed work",
    reads: "reads",
    writes: "writes",
    comparisons: "compares",
    allocations: "allocs",
    costHistory: "Cost per operation",
    costHistoryHint: "Spikes are the expensive cases. The average is what amortized means.",
    memory: "Memory",
    contiguous: "Contiguous block",
    scattered: "Scattered heap",
  },
  palette: { placeholder: "Jump to a structure, operation or challenge…", empty: "Nothing found.", structures: "Structures", actions: "Actions" },
} as const;

type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : { readonly [K in keyof T]: Widen<T[K]> };

/** Every translation must match this exact shape: the compiler catches missing keys. */
export type Dictionary = Widen<typeof en>;
