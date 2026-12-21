import type { Cost, Msg, Prediction, Scene, Step } from "./types";
import { ZERO_COST } from "./types";

/**
 * Small helper every operation uses to build its snapshot queue while it runs.
 *
 *   const rec = createRecorder();
 *   rec.compare();                       // count work as it happens
 *   rec.snap(scene, "check", msg("full")) // freeze one frame
 *   return { state, steps: rec.steps };
 */
export interface Recorder {
  readonly steps: Step[];
  read(n?: number): void;
  write(n?: number): void;
  compare(n?: number): void;
  allocate(n?: number): void;
  snap(scene: Scene, line: string | null, caption: Msg, prediction?: Prediction): void;
  readonly cost: Cost;
}

export function createRecorder(): Recorder {
  let cost: Cost = ZERO_COST;
  const steps: Step[] = [];
  const bump = (field: keyof Cost, n = 1) => {
    cost = { ...cost, [field]: cost[field] + n };
  };
  return {
    steps,
    read: (n) => bump("reads", n),
    write: (n) => bump("writes", n),
    compare: (n) => bump("comparisons", n),
    allocate: (n) => bump("allocations", n),
    snap(scene, line, caption, prediction) {
      steps.push(prediction ? { scene, line, caption, cost, prediction } : { scene, line, caption, cost });
    },
    get cost() {
      return cost;
    },
  };
}

/** Shorthand for building a message reference. */
export const msg = (key: string, params?: Record<string, string | number>): Msg =>
  params ? { key, params } : { key };
