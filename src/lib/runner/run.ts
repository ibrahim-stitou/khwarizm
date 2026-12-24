import type { Program, RunLang, RunStatus, Stage, WorkerMessage } from "./types";

/** Long enough for any program worth running here, short enough to forgive an infinite loop. */
export const RUN_LIMIT_MS = 10_000;

export interface RunHandle {
  readonly done: Promise<{ status: RunStatus; ms: number }>;
  stop(): void;
}

type Engine = "javascript" | "python" | "cpp";

/** Python and C++ load from a CDN inside plain module workers (public/runner/), which the bundler must not touch. */
const spawn = (engine: Engine): Worker =>
  engine === "javascript"
    ? new Worker(new URL("./javascript.worker.ts", import.meta.url), { type: "module" })
    : new Worker(/* turbopackIgnore: true */ `/runner/${engine}.js`, { type: "module" });

/** Python, loaded and waiting for the next program. The others get a fresh worker each time. */
let warmPython: Worker | null = null;
/** The C++ compiler, once downloaded. */
let cppKit: unknown;
/** One program at a time: starting another stops the first. */
let current: RunHandle | null = null;

/** Runs a program in a worker, so an infinite loop costs ten seconds and never the tab. */
export function startRun(lang: RunLang, program: Program, on: { stage(s: Stage): void; out(stream: "out" | "err", text: string): void }): RunHandle {
  current?.stop();
  const engine: Engine = lang === "typescript" ? "javascript" : lang;
  let worker: Worker | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let started = performance.now();
  let settle!: (r: { status: RunStatus; ms: number }) => void;
  let open = true;
  const done = new Promise<{ status: RunStatus; ms: number }>((resolve) => (settle = resolve));

  const finish = (status: RunStatus, broken = false) => {
    if (!open) return;
    open = false;
    clearTimeout(timer);
    if (worker) {
      worker.onmessage = worker.onerror = null;
      if (engine === "python" && !broken && (status === "ok" || status === "error")) warmPython = worker;
      else worker.terminate();
    }
    if (current === handle) current = null;
    settle({ status, ms: performance.now() - started });
  };
  const handle: RunHandle = { done, stop: () => finish("stopped") };
  current = handle;

  const launch = (code: string) => {
    if (!open) return;
    worker = (engine === "python" && warmPython) || spawn(engine);
    if (engine === "python") warmPython = null;
    worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
      if (data.type === "out") on.out(data.stream, data.text);
      else if (data.type === "kit") cppKit = data.kit;
      else if (data.type === "stage") {
        on.stage(data.stage);
        if (data.stage === "run") {
          started = performance.now();
          timer = setTimeout(() => finish("timeout"), RUN_LIMIT_MS);
        }
      } else finish(data.status, data.spent);
    };
    worker.onerror = (e) => {
      e.preventDefault();
      on.out("err", `${e.message || "Error"}\n`);
      finish("error", true);
    };
    worker.postMessage({ ...program, code, ...(engine === "cpp" && cppKit ? { kit: cppKit } : {}) });
  };

  if (lang !== "typescript") launch(program.code);
  else
    import("sucrase").then(
      ({ transform }) => {
        try {
          // Types are removed, not checked. Line numbers stay the same.
          launch(transform(program.code, { transforms: ["typescript"], disableESTransforms: true }).code);
        } catch (e) {
          on.out("err", `${e instanceof Error ? e.message.replace("Error transforming ", "") : String(e)}\n`);
          finish("error");
        }
      },
      () => finish("offline"),
    );
  return handle;
}
