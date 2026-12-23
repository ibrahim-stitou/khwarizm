import type { Exercise } from "@/engine/types";
import { judge } from "./judge";

/** Runs the learner's code off the main thread, so an infinite loop only freezes this worker. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<{ exercise: Exercise; source: string }>) => void) | null; postMessage(m: unknown): void };

scope.onmessage = (e) => {
  scope.postMessage(judge(e.data.exercise, e.data.source));
};
