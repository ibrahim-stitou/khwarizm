"use client";

import { ArrowDownToLine, ArrowUpFromLine, Sparkles, Wrench } from "lucide-react";
import { StructureCanvas } from "@/components/canvas/StructureCanvas";
import { useLab } from "@/components/lab/useLab";
import { PredictionCard } from "@/components/playback/PredictionCard";
import { usePlaybackClock } from "@/components/playback/usePlaybackClock";
import { Button } from "@/components/ui/button";
import { formatMsg, useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { selectScene, selectStep, usePlayback } from "@/store/playback";
import { usePreferences } from "@/store/preferences";
import { stack } from "@/structures/stack";

/** The real engine, embedded in the hero: same code path as the full lab. */
export function HeroPlayground() {
  const { t, l, locale } = useI18n();
  const mode = usePreferences((s) => s.mode);
  const setMode = usePreferences((s) => s.setMode);
  const lab = useLab(stack, [12, 7]);
  const scene = usePlayback(selectScene);
  const step = usePlayback(selectStep);
  const index = usePlayback((s) => s.index);
  const total = usePlayback((s) => s.steps.length);
  usePlaybackClock();

  const push = () => lab.run("push", Math.floor(Math.random() * 90) + 10);

  return (
    <div className="relative overflow-hidden rounded-2xl border bg-panel/60 shadow-2xl shadow-active/10 backdrop-blur">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-danger/70" />
          <span className="size-2.5 rounded-full bg-compare/70" />
          <span className="size-2.5 rounded-full bg-success/70" />
        </div>
        <span className="truncate px-2 text-xs text-muted">{t.landing.tryIt}</span>
        <button
          onClick={() => setMode(mode === "engineer" ? "analogy" : "engineer")}
          className="flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] text-muted hover:text-fg"
        >
          {mode === "engineer" ? <Wrench className="size-3" /> : <Sparkles className="size-3" />}
          {mode === "engineer" ? t.modes.engineer : t.modes.analogy}
        </button>
      </div>

      <div className="dot-grid relative h-[260px] sm:h-[340px]">
        <PredictionCard messages={stack.messages} />
        {scene && (
          <StructureCanvas scene={scene} mode={mode} locale={locale} terms={stack.terms} glyph={stack.analogy.glyph} interactive={false} className="p-3" />
        )}
        {total > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-panel-2">
            <div className="h-full bg-active transition-all" style={{ width: `${((index + 1) / total) * 100}%` }} />
          </div>
        )}
      </div>

      <div className="space-y-3 border-t p-4">
        <p className={cn("min-h-10 text-sm", step ? "text-fg" : "text-muted")}>
          {step ? formatMsg(step.caption, stack.messages, locale) : mode === "analogy" ? l(stack.analogy.story) : t.lab.idle}
        </p>
        <div className="flex gap-2">
          <Button variant="primary" className="flex-1" onClick={push}>
            <ArrowDownToLine /> {l(stack.operations[0]!.label)}
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => lab.run("pop", null)}>
            <ArrowUpFromLine /> {l(stack.operations[1]!.label)}
          </Button>
        </div>
      </div>
    </div>
  );
}
