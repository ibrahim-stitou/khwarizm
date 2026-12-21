"use client";

import { ChevronFirst, ChevronLast, Pause, Play, StepBack, StepForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { cn, TONE_COLOR } from "@/lib/utils";
import { usePlayback } from "@/store/playback";
import { SPEEDS, usePreferences } from "@/store/preferences";

/** Floating transport: play/pause, step, scrub, speed. Works for any structure. */
export function PlaybackBar({ className }: { className?: string }) {
  const { t } = useI18n();
  const { steps, index, playing } = usePlayback();
  const { toggle, prev, next, seek, pause } = usePlayback.getState();
  const speed = usePreferences((s) => s.speed);
  const setSpeed = usePreferences((s) => s.setSpeed);
  const disabled = steps.length === 0;
  const last = Math.max(0, steps.length - 1);

  return (
    <div
      className={cn(
        "flex items-center gap-x-1.5 rounded-2xl border bg-panel/85 px-1.5 py-1.5 shadow-xl shadow-black/20 backdrop-blur-md sm:gap-x-2 sm:px-3 sm:py-2",
        // Phones: nothing to control before the first operation, so don't show dead buttons.
        disabled && "max-xl:hidden",
        className,
      )}
    >
      <div className="flex items-center">
        <Button variant="ghost" size="icon-sm" aria-label={t.playback.restart} title={t.playback.restart} disabled={disabled} onClick={() => { pause(); seek(0); }} className="max-sm:hidden">
          <ChevronFirst />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={t.playback.stepBack} title={`${t.playback.stepBack} (←)`} disabled={disabled || index === 0} onClick={prev}>
          <StepBack />
        </Button>
        <Button variant="primary" size="icon" aria-label={playing ? t.playback.pause : t.playback.play} title="Space" disabled={disabled} onClick={toggle} className="rounded-full">
          {playing ? <Pause /> : <Play className="translate-x-px" />}
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={t.playback.stepForward} title={`${t.playback.stepForward} (→)`} disabled={disabled || index >= last} onClick={() => { pause(); next(); }}>
          <StepForward />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={t.playback.end} title={t.playback.end} disabled={disabled} onClick={() => { pause(); seek(last); }} className="max-sm:hidden">
          <ChevronLast />
        </Button>
      </div>

      {/* Scrubber with one tick per step, colored by what happens there. */}
      <div className="relative flex h-7 min-w-0 flex-1 items-center sm:h-auto">
        <div className="pointer-events-none absolute inset-x-1 flex justify-between">
          {steps.map((s, i) => (
            <span
              key={i}
              className="size-1.5 rounded-full"
              style={{ background: i <= index ? TONE_COLOR[dominantTone(s.scene.nodes.map((n) => n.tone))] : "var(--ghost)" }}
            />
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={last}
          value={index}
          disabled={disabled}
          onChange={(e) => { pause(); seek(Number(e.target.value)); }}
          aria-label={t.playback.step}
          className="relative w-full accent-blue-500"
        />
      </div>

      <span className="shrink-0 text-center font-mono text-xs tabular-nums text-muted sm:w-20">
        {disabled ? "–" : `${index + 1} ${t.playback.of} ${steps.length}`}
      </span>

      <label className="flex items-center gap-1 text-xs text-muted">
        <span className="sr-only">{t.playback.speed}</span>
        <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="rounded-md border bg-panel-2 px-1.5 py-1 font-mono text-xs text-fg">
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

const PRIORITY = ["danger", "compare", "active", "success"] as const;
function dominantTone(tones: string[]) {
  return PRIORITY.find((p) => tones.includes(p)) ?? "idle";
}
