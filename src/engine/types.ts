/**
 * Khwarizm engine contract.
 *
 * A data structure is a *headless* module: pure functions that never touch React.
 * Every operation returns a deterministic list of `Step`s (the "snapshot queue").
 * Each step carries a fully described `Scene` that the generic canvas renders and
 * animates. Because steps are plain data, we get time travel, scrubbing, sharing
 * and testing for free.
 */

export type Locale = "en" | "fr";
export const LOCALES: readonly Locale[] = ["en", "fr"] as const;

/** Text that exists in every supported language. Contributors must fill both. */
export type LocalizedText = Readonly<Record<Locale, string>>;

/** A message that will be resolved against a structure's `messages` catalog. */
export interface Msg {
  readonly key: string;
  readonly params?: Readonly<Record<string, string | number>>;
}

/**
 * The strict visual vocabulary shared by every structure.
 * idle: neutral · active: being inspected (blue) · success: found / done (emerald)
 * compare: comparing / rebalancing (amber) · danger: delete / collision / overflow (rose)
 * ghost: not yet real (about to be allocated / just freed)
 */
export type Tone = "idle" | "active" | "success" | "compare" | "danger" | "ghost";

export type ViewMode = "engineer" | "analogy";

// ---------------------------------------------------------------------------
// Scene: what the canvas draws for one instant in time
// ---------------------------------------------------------------------------

export interface SceneNode {
  /** Stable identity across steps: this is what makes Framer Motion animate. */
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly tone: Tone;
  readonly shape: "box" | "circle";
  readonly width?: number;
  readonly height?: number;
  /** Small text under the node (engineer mode): address, balance factor, hash... */
  readonly sub?: string;
  /** Where `sub` goes. Default: left for boxes, below for circles. */
  readonly subPos?: "left" | "below" | "above";
}

export interface SceneEdge {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly tone: Tone;
  readonly label?: string;
  readonly dashed?: boolean;
  /** No arrow head (undirected graphs). */
  readonly undirected?: boolean;
}

export interface ScenePointer {
  readonly id: string;
  /** Key in the structure's `terms` (so it can be renamed in analogy mode). */
  readonly term: string;
  /** Node id it points to, or null for "nothing" (rendered as ∅). */
  readonly target: string | null;
  readonly tone: Tone;
  readonly side: "top" | "bottom" | "left" | "right";
  /** Used when target is null so the pointer still has a place to live. */
  readonly fallback?: { readonly x: number; readonly y: number };
}

export interface MemoryCell {
  readonly address: number;
  /** Which scene node lives here (null = free / garbage). */
  readonly nodeId: string | null;
  readonly label: string;
  readonly tone: Tone;
}

export interface MemoryView {
  /** contiguous = array-like block, scattered = heap allocations all over RAM. */
  readonly layout: "contiguous" | "scattered";
  readonly cells: readonly MemoryCell[];
  /** Bytes per cell, used to print addresses. */
  readonly stride: number;
}

export interface Annotation {
  /** Node the bubble points to. Omit for a canvas-level note. */
  readonly target?: string;
  readonly msg: Msg;
  readonly tone: Tone;
}

/**
 * Auxiliary structures an algorithm uses on the side: the BFS frontier queue,
 * the DFS stack, Dijkstra's distance table, traversal output, autocomplete hits...
 */
export interface PanelItem {
  readonly id: string;
  readonly label: string;
  readonly tone: Tone;
  /** Optional small text (distance, count, bucket...). */
  readonly sub?: string;
}

export interface ScenePanel {
  readonly id: string;
  /** Key in the structure's `messages`. */
  readonly title: string;
  readonly kind: "queue" | "stack" | "list" | "table";
  readonly items: readonly PanelItem[];
}

export interface Scene {
  readonly width: number;
  readonly height: number;
  readonly nodes: readonly SceneNode[];
  readonly edges: readonly SceneEdge[];
  readonly pointers: readonly ScenePointer[];
  readonly memory?: MemoryView;
  readonly annotation?: Annotation;
  readonly panels?: readonly ScenePanel[];
}

// ---------------------------------------------------------------------------
// Steps & cost accounting
// ---------------------------------------------------------------------------

/** Primitive work counters. "Steps executed" for the live complexity meter. */
export interface Cost {
  readonly reads: number;
  readonly writes: number;
  readonly comparisons: number;
  readonly allocations: number;
}

export const ZERO_COST: Cost = { reads: 0, writes: 0, comparisons: 0, allocations: 0 };

export const totalCost = (c: Cost): number => c.reads + c.writes + c.comparisons + c.allocations;

/**
 * "Predict before you see": the strongest learning trick we have. When predict
 * mode is on, playback pauses on this step until the learner answers.
 */
export interface Prediction {
  readonly question: Msg;
  readonly choices: readonly string[];
  readonly answer: number;
  readonly explain?: Msg;
}

export interface Step {
  readonly scene: Scene;
  /** Anchor of the executing line in every code snippet (see code.ts). */
  readonly line: string | null;
  readonly caption: Msg;
  /** Cumulative cost since the operation started. */
  readonly cost: Cost;
  readonly prediction?: Prediction;
}

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------

export type BigO = "O(1)" | "O(log n)" | "O(n)" | "O(n log n)" | "O(n²)" | "O(V + E)" | "O(E log V)" | "O(k)";

export type OperationInput =
  | { readonly kind: "none" }
  | { readonly kind: "number"; readonly min: number; readonly max: number }
  | { readonly kind: "text"; readonly maxLength: number }
  /** Two whole numbers typed in one field ("3 7", or "37" when both are single digits). Passed as "3 7". */
  | { readonly kind: "pair"; readonly min: number; readonly max: number };

export type OpArg = number | string | null;

export interface OperationResult<S> {
  readonly state: S;
  readonly steps: readonly Step[];
  /** Machine-readable outcome used by challenges ("underflow", "resized", "found"...). */
  readonly outcome?: string;
}

export interface OperationDef<S> {
  readonly id: string;
  readonly label: LocalizedText;
  readonly input: OperationInput;
  readonly complexity: {
    readonly best: BigO;
    readonly average: BigO;
    readonly worst: BigO;
    /** Optional amortized bound (dynamic arrays, splay trees...). */
    readonly amortized?: BigO;
  };
  /** Key into `code` snippets. Defaults to the operation id. */
  readonly snippet?: string;
  run(state: S, arg: OpArg): OperationResult<S>;
}

/** One entry of the learner's operation history (also what deep links encode). */
export interface OpRecord {
  readonly op: string;
  readonly arg: OpArg;
  readonly outcome?: string;
  readonly cost: number;
  /** Structure size right before the op: lets the meter plot cost against n. */
  readonly n: number;
}

// ---------------------------------------------------------------------------
// Pedagogy
// ---------------------------------------------------------------------------

export type CodeLang = "pseudo" | "typescript" | "python" | "java";
export const CODE_LANGS: readonly CodeLang[] = ["pseudo", "typescript", "python", "java"] as const;

/** Snippet source. Mark lines with a trailing `@@anchor` to sync them with steps. */
export type SnippetSource = Readonly<Partial<Record<CodeLang, string>>>;

/**
 * Learning path inside one structure:
 * 1 = Discover (guided, analogy-first) · 2 = Understand (predict, trace) · 3 = Master (break it, optimise)
 */
export type Level = 1 | 2 | 3;
export const LEVELS: readonly Level[] = [1, 2, 3] as const;
export const LEVEL_XP: Record<Level, number> = { 1: 10, 2: 25, 3: 50 };

export interface MissionContext<S> {
  readonly state: S;
  /** Operations since the mission started. */
  readonly history: readonly OpRecord[];
  /** Correct predictions since the mission started. */
  readonly predicted: number;
}

export interface Challenge<S> {
  readonly id: string;
  readonly level: Level;
  readonly title: LocalizedText;
  readonly goal: LocalizedText;
  readonly hint: LocalizedText;
  /** Values to seed the structure with when the mission starts. */
  readonly setup?: readonly number[];
  /** "Show me": operations the guide can run for a stuck learner (level 1 mostly). */
  readonly demo?: readonly { readonly op: string; readonly arg: OpArg }[];
  check(ctx: MissionContext<S>): boolean;
}

export interface Term {
  readonly engineer: LocalizedText;
  readonly analogy: LocalizedText;
}

export interface Analogy {
  readonly emoji: string;
  readonly title: LocalizedText;
  readonly story: LocalizedText;
  /** Glyph drawn inside each node in analogy mode. */
  readonly glyph?: string;
}

export interface Lesson {
  readonly summary: LocalizedText;
  readonly keyIdeas: readonly LocalizedText[];
  readonly pitfalls: readonly LocalizedText[];
  readonly realWorld: readonly LocalizedText[];
}

export interface InterviewProblem {
  readonly title: LocalizedText;
  /** The key insight, in one or two sentences: not a full solution. */
  readonly idea: LocalizedText;
}

/** Choosing the structure: the question every real problem starts with. */
export interface Guide {
  /** Situations where this structure is the right tool. */
  readonly useWhen: readonly LocalizedText[];
  /** Situations where another structure wins, and which one. */
  readonly avoidWhen: readonly LocalizedText[];
  /** Classic interview problems where this structure is the trick. */
  readonly interview: readonly InterviewProblem[];
}

/**
 * How a value crosses between the judge and the learner's code. Tests are written
 * with plain arrays; the judge turns them into real nodes before the call and back
 * into arrays afterwards, so results can be compared and shown.
 *   list: [1, 2, 3]            ⇄ { value: 1, next: { value: 2, next: … } }
 *   tree: [5, 3, 8, null, 4]   ⇄ { value, left, right } (level order, null = no child)
 *   trie: ["car", "cat"]       ⇄ { children: { c: { … } }, end: false } (read back sorted)
 */
export type ValueShape = "list" | "tree" | "trie";

export interface ExerciseTest {
  readonly args: readonly unknown[];
  readonly expected: unknown;
}

/** "Write the code yourself": one function to implement, judged in the browser. */
export interface Exercise {
  /** Unique across the app; completion is stored as "code:<id>". */
  readonly id: string;
  readonly title: LocalizedText;
  /** What the function must do. Plain sentences, `code` in backticks. */
  readonly prompt: LocalizedText;
  /** Name of the function the judge calls. */
  readonly entry: string;
  readonly params: readonly { readonly name: string; readonly shape?: ValueShape }[];
  /** What is compared: the return value (default) or an argument changed in place. */
  readonly result?: { readonly from?: "return" | number; readonly shape?: ValueShape };
  /** Starting code: the signature and an empty body. JavaScript. */
  readonly starter: string;
  /** A reference solution, shown on request. */
  readonly solution: string;
  readonly hints: readonly LocalizedText[];
  /** Shortcuts that would skip the point of the exercise, e.g. `.sort(` in a sorting exercise. */
  readonly forbid?: readonly { readonly pattern: string; readonly why: LocalizedText }[];
  readonly tests: readonly ExerciseTest[];
}

/** One multiple-choice question of a structure's mastery quiz (also used for spaced review). */
export interface QuizQuestion {
  readonly id: string;
  readonly question: LocalizedText;
  /** A plain string reads the same in every language (O(1), [3, 5]...). */
  readonly choices: readonly (string | LocalizedText)[];
  readonly answer: number;
  /** Why the answer is right: shown after every answer, right or wrong. */
  readonly explain: LocalizedText;
}

export type Category = "linear" | "tree" | "associative" | "graph" | "string" | "algorithm";

export interface StructureMeta {
  readonly slug: string;
  /** Position on the recommended learning path (lower = earlier). */
  readonly order: number;
  readonly name: LocalizedText;
  readonly tagline: LocalizedText;
  readonly category: Category;
  readonly difficulty: 1 | 2 | 3;
  /** Lucide icon name, resolved in the UI layer (keeps this module React-free). */
  readonly icon: string;
}

export interface StructureModule<S> {
  readonly meta: StructureMeta;
  readonly limits: { readonly maxSize: number; readonly valueMin: number; readonly valueMax: number };
  /** Default value typed in the operation panel (number or text). */
  readonly sampleArg?: OpArg;
  /** Whether learners may type their own starting values (false when the seed indexes a preset). Default true. */
  readonly customSeed?: boolean;
  /** Build the structure from seed values (deep links, challenges, "random"). */
  create(seed: readonly number[]): S;
  size(state: S): number;
  /** Resting scene shown when nothing is playing. */
  render(state: S): Scene;
  readonly operations: readonly OperationDef<S>[];
  readonly messages: Readonly<Record<string, LocalizedText>>;
  readonly terms: Readonly<Record<string, Term>>;
  readonly analogy: Analogy;
  readonly lesson: Lesson;
  readonly guide: Guide;
  /** Mastery quiz: at least 5 questions. Reviews draw from the same pool. */
  readonly quiz: readonly QuizQuestion[];
  /** "Write the code": about two functions to implement, checked by tests in the browser. */
  readonly exercises: readonly Exercise[];
  readonly code: Readonly<Record<string, SnippetSource>>;
  readonly challenges: readonly Challenge<S>[];
  /** Default seed for a fresh lab. */
  readonly defaultSeed: readonly number[];
}
