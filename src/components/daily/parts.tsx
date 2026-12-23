"use client";

import { Brain, Compass, Flame, ScanSearch, type LucideIcon } from "lucide-react";
import { useI18n } from "@/i18n";
import { isFinished, ROUNDS, scoreOf, shiftDay, type DailyResult, type RoundKind } from "@/lib/daily";
import { cn } from "@/lib/utils";

export const ROUND_ICONS: Record<RoundKind, LucideIcon> = { concept: Brain, choose: Compass, trace: ScanSearch };
export const ROUND_COLORS: Record<RoundKind, string> = { concept: "text-active", choose: "text-compare", trace: "text-success" };

/** The streak flame: lit and warm while the streak lives, grey otherwise. */
export function StreakFlame({ lit, className }: { lit: boolean; className?: string }) {
  return (
    <Flame
      className={cn(
        className,
        lit ? "fill-amber-400/90 text-orange-500 drop-shadow-[0_0_8px_rgba(249,115,22,0.55)]" : "text-muted",
      )}
      aria-hidden
    />
  );
}

/** One square per round: green right, red wrong, empty to play. */
export function ResultPips({ result, size = "sm" }: { result: DailyResult; size?: "sm" | "lg" }) {
  return (
    <span className="flex gap-1" aria-hidden>
      {ROUNDS.map((kind, i) => {
        const Icon = ROUND_ICONS[kind];
        const c = result[i];
        return (
          <span
            key={kind}
            className={cn(
              "flex items-center justify-center rounded-md border",
              size === "lg" ? "size-11 sm:size-12" : "size-7",
              c === "1" && "border-success/60 bg-success/15 text-success",
              c === "0" && "border-danger/60 bg-danger/15 text-danger",
              c === undefined && "bg-panel-2 text-muted",
            )}
          >
            <Icon className={size === "lg" ? "size-5" : "size-3.5"} />
          </span>
        );
      })}
    </span>
  );
}

/**
 * The last 14 days, oldest first, a cell per day coloured by its score.
 * Seeing the chain is half of what makes people keep it going.
 */
export function StreakCalendar({ results, today }: { results: Readonly<Record<string, DailyResult>>; today: string }) {
  const { t, locale } = useI18n();
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  const full = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const days = Array.from({ length: 14 }, (_, i) => shiftDay(today, i - 13));
  const shade = ["bg-success/25", "bg-success/45", "bg-success/70", "bg-success"];
  return (
    <div>
      <p className="mb-2 text-xs text-muted">{t.daily.weeks}</p>
      <ol className="grid grid-cols-14 gap-1">
        {days.map((d) => {
          const r = results[d];
          const date = new Date(`${d}T12:00:00Z`);
          const label = `${full.format(date)} · ${r ? `${scoreOf(r)} / ${ROUNDS.length}` : "—"}`;
          return (
            <li key={d} title={label} aria-label={label} className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  "aspect-square w-full rounded-[5px] border",
                  isFinished(r) ? cn(shade[scoreOf(r)], "border-transparent") : r ? "border-dashed border-success/60" : "bg-panel-2",
                  d === today && "ring-2 ring-orange-500/70 ring-offset-1 ring-offset-bg",
                )}
              />
              <span className={cn("font-mono text-[10px] uppercase", d === today ? "text-fg" : "text-muted")}>{weekday.format(date)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
