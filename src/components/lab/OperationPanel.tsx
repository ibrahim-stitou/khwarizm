"use client";

import { Shuffle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { AnyStructure } from "@/engine/define";
import type { OpArg, OperationInput } from "@/engine/types";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { usePlayback } from "@/store/playback";

type Parsed = { ok: true; arg: OpArg } | { ok: false };

function parse(input: OperationInput, raw: string): Parsed {
  if (input.kind === "none") return { ok: true, arg: null };
  const v = raw.trim();
  if (input.kind === "text") return v ? { ok: true, arg: v.slice(0, input.maxLength) } : { ok: false };
  const n = Number(v);
  return v !== "" && Number.isInteger(n) && n >= input.min && n <= input.max ? { ok: true, arg: n } : { ok: false };
}

/** One shared field; each operation reads it with its own input rules (number range or text). */
export function OperationPanel({ structure, size, onRun }: { structure: AnyStructure; size: number; onRun: (id: string, arg: OpArg) => void }) {
  const { t, l } = useI18n();
  const [value, setValue] = useState(() => String(structure.sampleArg ?? 42));
  const field = structure.operations.find((o) => o.input.kind !== "none")?.input;
  const isText = field?.kind === "text";

  const randomValue = () => {
    if (field?.kind === "number") setValue(String(field.min + Math.floor(Math.random() * (field.max - field.min + 1))));
  };

  const first = structure.operations[0];
  const firstParsed = first ? parse(first.input, value) : { ok: false as const };

  return (
    <section className="rounded-xl border bg-panel p-4">
      <h2 className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">
        {t.lab.operations} <span className="font-mono normal-case">· n = {size}</span>
      </h2>
      {field && (
        <label className="mb-3 flex items-center gap-2">
          <span className="text-xs text-muted">{t.lab.value}</span>
          <input
            value={value}
            inputMode={isText ? "text" : "numeric"}
            spellCheck={false}
            autoCapitalize="off"
            onChange={(e) =>
              setValue(isText ? e.target.value.replace(/[^\p{L}]/gu, "").slice(0, field.kind === "text" ? field.maxLength : 8) : e.target.value.replace(/[^\d-]/g, "").slice(0, 4))
            }
            onKeyDown={(e) => {
              if (e.key === "Enter" && first && firstParsed.ok) {
                usePlayback.getState().pause();
                onRun(first.id, firstParsed.arg);
              }
            }}
            className={cn("w-28 rounded-lg border bg-panel-2 px-2 py-1.5 font-mono text-sm outline-none focus:border-active", !firstParsed.ok && "border-danger")}
          />
          {field.kind === "number" && (
            <Button variant="ghost" size="icon-sm" aria-label={t.lab.random} onClick={randomValue}>
              <Shuffle />
            </Button>
          )}
        </label>
      )}
      <div className={cn("grid gap-2", isText ? "grid-cols-1" : "grid-cols-2")}>
        {structure.operations.map((op, i) => {
          const parsed = parse(op.input, value);
          return (
            <Button
              key={op.id}
              variant={i === 0 ? "primary" : "outline"}
              disabled={!parsed.ok}
              onClick={() => {
                if (!parsed.ok) return;
                usePlayback.getState().pause();
                onRun(op.id, parsed.arg);
              }}
              className="h-auto min-h-9 justify-between gap-1 py-1.5 text-left whitespace-normal"
            >
              <span className="min-w-0 leading-tight">
                {l(op.label)}
                {op.input.kind !== "none" && <span className="ml-1 font-mono opacity-70">({parsed.ok ? String(parsed.arg) : "?"})</span>}
              </span>
              <span className="shrink-0 font-mono text-[10px] opacity-60">{op.complexity.amortized ?? op.complexity.worst}</span>
            </Button>
          );
        })}
      </div>
    </section>
  );
}
