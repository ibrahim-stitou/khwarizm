"use client";

import { useState } from "react";
import { Hammer } from "lucide-react";
import type { AnyStructure } from "@/engine/define";
import { useI18n } from "@/i18n";
import { Button } from "@/components/ui/button";
import { parseSeed } from "./useLab";

/** "Type your own values": rebuilds the structure from a list the learner (or teacher) chooses. */
export function SeedForm({ structure, current, onBuild }: { structure: AnyStructure; current: readonly number[]; onBuild: (seed: number[]) => void }) {
  const { t } = useI18n();
  const [text, setText] = useState(() => current.join(", "));
  const [error, setError] = useState<string | null>(null);
  const { valueMin, valueMax, maxSize } = structure.limits;

  const submit = () => {
    const res = parseSeed(structure, text);
    if (res.ok) {
      setError(null);
      onBuild(res.seed);
      return;
    }
    const e = t.lab.seedError;
    setError(res.error === "range" ? e.range(valueMin, valueMax) : res.error === "tooMany" ? e.tooMany(maxSize) : e[res.error]);
  };

  return (
    <form
      className="mt-3 border-t pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <label htmlFor="seed-input" className="text-xs font-medium text-muted">
        {t.lab.build}
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="seed-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          placeholder="8, 3, 10, 1"
          aria-invalid={error !== null}
          aria-describedby="seed-help"
          className="min-w-0 flex-1 rounded-lg border bg-panel-2 px-2.5 py-1.5 font-mono text-sm outline-none focus:border-active aria-invalid:border-danger"
        />
        <Button type="submit" size="sm" variant="outline">
          <Hammer />
          {t.lab.buildGo}
        </Button>
      </div>
      <p id="seed-help" className={error ? "mt-1.5 text-xs text-danger" : "mt-1.5 text-xs text-muted"} role={error ? "alert" : undefined}>
        {error ?? t.lab.buildHint(valueMin, valueMax, maxSize)}
      </p>
    </form>
  );
}
