"use client";

import { LoaderCircle } from "lucide-react";
import { useI18n } from "@/i18n";
import { RUN_LIMIT_MS } from "@/lib/runner/run";
import { FIRST_DOWNLOAD_MB, LANG_NAME } from "@/lib/runner/types";
import { cn } from "@/lib/utils";
import type { RunState } from "./useRunner";

/** What the program printed, and in plain words what is going on. */
export function RunOutput({ state, className }: { state: RunState; className?: string }) {
  const { t } = useI18n();
  const { stage, lang, output, result } = state;
  const name = LANG_NAME[lang];
  const status =
    stage === "load"
      ? t.run.loading(name, FIRST_DOWNLOAD_MB[lang])
      : stage === "compile"
        ? t.run.compiling
        : stage
          ? t.run.running
          : result?.status === "timeout"
            ? t.run.timeout(RUN_LIMIT_MS / 1000)
            : result?.status === "offline"
              ? t.run.offline(name)
              : result?.status === "stopped"
                ? t.run.stopped
                : result?.status === "error"
                  ? t.run.failed
                  : result
                    ? output.length
                      ? t.run.done(result.ms < 1 ? "<1 ms" : result.ms < 1000 ? `${Math.round(result.ms)} ms` : `${(result.ms / 1000).toFixed(1)} s`)
                      : t.run.nothing
                    : null;
  if (!status && output.length === 0) return null;
  const bad = !stage && result !== null && result.status !== "ok" && result.status !== "stopped";
  return (
    <div className={cn("overflow-hidden rounded-lg border bg-bg", className)} aria-live="polite">
      <p className={cn("flex items-center gap-1.5 border-b bg-panel-2/60 px-3 py-1.5 text-xs", bad ? "text-danger" : "text-muted")}>
        {stage && <LoaderCircle className="size-3.5 shrink-0 animate-spin text-active" />}
        {status}
      </p>
      {output.length > 0 && (
        <pre data-testid="run-output" className="max-h-80 overflow-auto px-3 py-2.5 font-mono text-[13px] leading-5 whitespace-pre-wrap [overflow-wrap:anywhere]">
          {output.map((o, i) => (
            <span key={i} className={o.stream === "err" ? "text-danger" : undefined}>
              {o.text}
            </span>
          ))}
        </pre>
      )}
    </div>
  );
}
