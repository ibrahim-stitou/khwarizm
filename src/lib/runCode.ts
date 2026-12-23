import type { Exercise } from "@/engine/types";
import type { JudgeResult } from "./judge";

/** Long enough for any honest solution here (they all run in a few ms), short enough to feel responsive. */
export const TIME_LIMIT_MS = 3000;

/**
 * Judges `source` in a fresh Web Worker, killed after the time limit: an
 * accidental `while (true)` costs the learner 3 seconds, not their tab.
 */
export function runCode(exercise: Exercise, source: string): Promise<JudgeResult> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL("./judge.worker.ts", import.meta.url), { type: "module" });
    const done = (r: JudgeResult) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(r);
    };
    const timer = setTimeout(() => done({ kind: "timeout" }), TIME_LIMIT_MS);
    worker.onmessage = (e: MessageEvent<JudgeResult>) => done(e.data);
    worker.onerror = (e) => {
      e.preventDefault();
      done({ kind: "syntax", message: e.message || "Error" });
    };
    worker.postMessage({ exercise, source });
  });
}
