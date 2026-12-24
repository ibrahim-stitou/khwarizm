"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { startRun, type RunHandle } from "@/lib/runner/run";
import type { Program, RunLang, RunStatus, Stage } from "@/lib/runner/types";

export interface RunState {
  /** What is happening now; null when nothing runs. */
  readonly stage: Stage | "start" | null;
  readonly lang: RunLang;
  readonly output: readonly { readonly stream: "out" | "err"; readonly text: string }[];
  /** The last finished run. */
  readonly result: { readonly status: RunStatus; readonly ms: number } | null;
}

/** Runs programs and keeps what they print, for one code block on the page. */
export function useRunner() {
  const [state, setState] = useState<RunState>({ stage: null, lang: "python", output: [], result: null });
  const handle = useRef<RunHandle | null>(null);

  // Leaving the page (or the block) ends the program.
  useEffect(() => () => handle.current?.stop(), []);

  /** Resolves with what was printed on standard output, or null if this run was replaced or failed. */
  const run = useCallback(async (lang: RunLang, program: Program): Promise<string | null> => {
    let printed = "";
    setState({ stage: "start", lang, output: [], result: null });
    const mine = startRun(lang, program, {
      stage: (stage) => setState((s) => (s.stage ? { ...s, stage } : s)),
      out: (stream, text) => {
        if (stream === "out") printed += text;
        setState((s) => {
          const last = s.output[s.output.length - 1];
          const output = last?.stream === stream ? [...s.output.slice(0, -1), { stream, text: last.text + text }] : [...s.output, { stream, text }];
          return { ...s, output };
        });
      },
    });
    handle.current = mine;
    const result = await mine.done;
    if (handle.current !== mine) return null;
    handle.current = null;
    setState((s) => ({ ...s, stage: null, result }));
    return result.status === "ok" ? printed : null;
  }, []);

  const stop = useCallback(() => handle.current?.stop(), []);
  const clear = useCallback(() => setState((s) => ({ ...s, stage: null, output: [], result: null })), []);
  return { ...state, run, stop, clear };
}

/** Same output, give or take trailing spaces and blank lines. */
export const sameOutput = (a: string, b: string) => {
  const tidy = (s: string) => s.trimEnd().split("\n").map((l) => l.trimEnd()).join("\n");
  return tidy(a) === tidy(b);
};
