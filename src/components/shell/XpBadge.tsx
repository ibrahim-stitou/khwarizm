"use client";

import { useI18n } from "@/i18n";
import { rankOf, xpOf } from "@/lib/xp";
import { STRUCTURES } from "@/structures/registry";
import { useProgress } from "@/store/progress";

/** Rank + XP bar. Everything is derived from local progress: no account, no server. */
export function XpBadge() {
  const { t, l } = useI18n();
  const completed = useProgress((s) => s.completed);
  const predictions = useProgress((s) => s.predictions);
  const review = useProgress((s) => s.review);
  const daily = useProgress((s) => s.daily);
  const xp = xpOf(STRUCTURES, { completed, predictions, review, daily });
  const { rank, next, progress } = rankOf(xp);
  const title = next ? `${xp} ${t.xp.label} · ${next.min - xp} ${t.xp.label} ${t.xp.toNext} ${l(next.name)}` : `${xp} ${t.xp.label}`;
  return (
    <div title={title} aria-label={title} className="flex shrink-0 items-center gap-1.5 rounded-lg border bg-panel px-1.5 py-1 text-xs sm:gap-2 sm:px-2.5">
      <span aria-hidden>{rank.emoji}</span>
      <div className="hidden leading-tight md:block">
        <div className="font-semibold">{l(rank.name)}</div>
        <div className="h-1 w-16 overflow-hidden rounded-full bg-panel-2">
          <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      </div>
      <span className="font-mono text-muted">{xp}</span>
    </div>
  );
}
