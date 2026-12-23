"use client";

import { Hand, Shuffle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { AnyStructure } from "@/engine/define";
import type { Suggestion } from "@/lib/guide";
import type { OpArg, OperationInput } from "@/engine/types";
import { useI18n } from "@/i18n";
import { pairOf } from "@/lib/pair";
import { cn } from "@/lib/utils";
import { usePlayback } from "@/store/playback";

type Parsed = { ok: true; arg: OpArg; shown?: string } | { ok: false };

/** `pairMode`: the shared field holds a pair, and number operations read its first value. */
function parse(input: OperationInput, raw: string, pairMode = false): Parsed {
  if (input.kind === "none") return { ok: true, arg: null };
  const v = raw.trim();
  if (input.kind === "text") return v ? { ok: true, arg: v.slice(0, input.maxLength) } : { ok: false };
  if (input.kind === "pair") {
    const p = pairOf(v, input.min, input.max);
    return p ? { ok: true, arg: `${p[0]} ${p[1]}`, shown: `${p[0]}, ${p[1]}` } : { ok: false };
  }
  const first = pairMode ? (pairOf(v, input.min, input.max)?.[0] ?? v) : v;
  const n = Number(first);
  return first !== "" && Number.isInteger(n) && n >= input.min && n <= input.max ? { ok: true, arg: n } : { ok: false };
}

/**
 * One shared field; each operation reads it with its own input rules (number range or text).
 * With a suggestion (beginner missions), the right button glows, its value is typed in for
 * you, and the header says in words what to tap.
 */
export function OperationPanel({
  structure,
  size,
  suggestion,
  onRun,
  className,
}: {
  structure: AnyStructure;
  size: number;
  suggestion?: Suggestion | null;
  onRun: (id: string, arg: OpArg) => void;
  className?: string;
}) {
  const { t, l } = useI18n();
  const [value, setValue] = useState(() => String(suggestion?.arg ?? structure.sampleArg ?? 42));
  // A new suggestion types its value into the field (adjusting state during render, not in an effect).
  const suggestionKey = suggestion ? `${suggestion.op}:${String(suggestion.arg)}` : null;
  const [seenSuggestion, setSeenSuggestion] = useState(suggestionKey);
  if (suggestionKey !== seenSuggestion) {
    setSeenSuggestion(suggestionKey);
    if (suggestion && suggestion.arg !== null) setValue(String(suggestion.arg));
  }
  const suggestedOp = suggestion ? structure.operations.find((o) => o.id === suggestion.op) : undefined;
  const field = structure.operations.find((o) => o.input.kind === "pair")?.input ?? structure.operations.find((o) => o.input.kind !== "none")?.input;
  const isText = field?.kind === "text";
  const pairMode = field?.kind === "pair";

  const randomValue = () => {
    if (field?.kind !== "number" && field?.kind !== "pair") return;
    const pick = () => field.min + Math.floor(Math.random() * (field.max - field.min + 1));
    if (field.kind === "number") return setValue(String(pick()));
    const a = pick();
    let b = pick();
    while (b === a && field.max > field.min) b = pick();
    setValue(`${a} ${b}`);
  };

  const first = structure.operations[0];
  const firstParsed = first ? parse(first.input, value, pairMode) : { ok: false as const };

  return (
    <section className={cn("rounded-xl border bg-panel p-2.5 sm:p-4", className)}>
      {/* One row: what to do (or the section title) on the left, the value on the right. */}
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        {suggestedOp ? (
          <p className="flex min-w-44 flex-1 items-start gap-1.5 text-[13px] leading-snug font-medium text-compare sm:text-sm" aria-live="polite">
            <Hand className="mt-0.5 size-4 shrink-0" aria-hidden />
            {t.lab.nextStep(l(suggestedOp.label), suggestion && suggestion.arg !== null ? String(suggestion.arg) : null)}
          </p>
        ) : (
          <h2 className="min-w-44 flex-1 text-xs font-semibold tracking-wide text-muted uppercase">
            {t.lab.operations} <span className="font-mono normal-case">· n = {size}</span>
          </h2>
        )}
        {field && (
          <label className="flex shrink-0 items-center gap-1.5">
            <span className="text-xs text-muted">{t.lab.value}</span>
            <input
              value={value}
              inputMode={isText ? "text" : "numeric"}
              spellCheck={false}
              autoCapitalize="off"
              onChange={(e) =>
                setValue(
                  isText
                    ? e.target.value.replace(/[^\p{L}]/gu, "").slice(0, field.kind === "text" ? field.maxLength : 8)
                    : pairMode
                      ? e.target.value.replace(/[^\d\s,]/g, "").slice(0, 7)
                      : e.target.value.replace(/[^\d-]/g, "").slice(0, 4),
                )
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" && first && firstParsed.ok) {
                  usePlayback.getState().pause();
                  onRun(first.id, firstParsed.arg);
                }
              }}
              className={cn(
                "rounded-lg border bg-panel-2 px-2 py-1.5 font-mono text-base outline-none focus:border-active sm:text-sm",
                isText || pairMode ? "w-24 sm:w-28" : "w-14 sm:w-20",
                !firstParsed.ok && "border-danger",
              )}
            />
            {(field.kind === "number" || pairMode) && (
              <Button variant="ghost" size="icon-sm" aria-label={t.lab.random} title={t.lab.random} onClick={randomValue} className="max-sm:-mr-1">
                <Shuffle />
              </Button>
            )}
          </label>
        )}
      </div>
      <div className={cn("grid gap-1.5 sm:gap-2", isText ? "grid-cols-1" : "grid-cols-2")}>
        {structure.operations.map((op, i) => {
          const parsed = parse(op.input, value, pairMode);
          const suggested = op.id === suggestedOp?.id;
          return (
            <Button
              key={op.id}
              variant={suggested || (!suggestedOp && i === 0) ? "primary" : "outline"}
              disabled={!parsed.ok}
              onClick={() => {
                if (!parsed.ok) return;
                usePlayback.getState().pause();
                onRun(op.id, parsed.arg);
              }}
              className={cn(
                "h-auto min-h-9 flex-wrap justify-between gap-x-1.5 gap-y-0 px-2.5 py-1 text-left text-[13px] whitespace-normal sm:min-h-10 sm:px-4 sm:py-1.5 sm:text-sm",
                suggested && "animate-[guide-glow_1.6s_ease-in-out_infinite] ring-2 ring-compare ring-offset-2 ring-offset-panel",
              )}
            >
              <span className="min-w-0 leading-tight">
                {l(op.label)}
                {op.input.kind !== "none" && <span className="ml-1 font-mono opacity-70">({parsed.ok ? (parsed.shown ?? String(parsed.arg)) : "?"})</span>}
              </span>
              <span className="ml-auto hidden shrink-0 font-mono text-[10px] opacity-60 sm:inline">{op.complexity.amortized ?? op.complexity.worst}</span>
            </Button>
          );
        })}
      </div>
    </section>
  );
}
