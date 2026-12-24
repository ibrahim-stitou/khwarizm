import { createEmitter } from "../../../public/runner/shared.js";
import { describeError, runJavaScript } from "./javascript";
import type { Program, WorkerMessage } from "./types";

const scope = self as unknown as { onmessage: ((e: MessageEvent<Program>) => void) | null; postMessage(m: WorkerMessage): void };

scope.onmessage = async ({ data }) => {
  const post = (m: WorkerMessage) => scope.postMessage(m);
  const out = createEmitter(post);
  post({ type: "stage", stage: "run" });
  let status: "ok" | "error" = "ok";
  try {
    await runJavaScript(data.code, data.stdin ?? "", out.write);
  } catch (e) {
    status = "error";
    out.flush();
    post({ type: "out", stream: "err", text: `${describeError(e)}\n` });
  }
  out.flush();
  post({ type: "done", status });
};
