/** The languages that run in the browser, with nothing sent to a server. */
export const RUN_LANGS = ["python", "javascript", "typescript", "cpp"] as const;
export type RunLang = (typeof RUN_LANGS)[number];

export const LANG_NAME: Record<RunLang, string> = { python: "Python", javascript: "JavaScript", typescript: "TypeScript", cpp: "C++" };

/** Megabytes fetched the first time a language runs (then cached). 0: built into the browser. */
export const FIRST_DOWNLOAD_MB: Record<RunLang, number> = { python: 6, javascript: 0, typescript: 0, cpp: 30 };

export interface Program {
  readonly code: string;
  /** Python only: definitions the code relies on, run first and silently. */
  readonly prelude?: string;
  /** What the program reads on its standard input. */
  readonly stdin?: string;
}

export type Stage = "load" | "compile" | "run";
/**
 * "error": the program did not compile or crashed. "offline": its language could not be downloaded.
 * "timeout" and "stopped": we ended it.
 */
export type RunStatus = "ok" | "error" | "timeout" | "stopped" | "offline";

export type WorkerMessage =
  | { readonly type: "stage"; readonly stage: Stage }
  | { readonly type: "out"; readonly stream: "out" | "err"; readonly text: string }
  /** C++ only: the downloaded compiler, for the page to hand to the next worker. */
  | { readonly type: "kit"; readonly kit: unknown }
  | { readonly type: "done"; readonly status: "ok" | "error" | "offline"; readonly spent?: boolean };
