"use client";

import Link from "next/link";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { StreakFlame } from "./parts";
import { useDaily } from "./useDaily";

/** Header: the streak, and a glowing dot while today's challenge is still open. */
export function StreakBadge({ className }: { className?: string }) {
  const { t } = useI18n();
  const { ready, streak } = useDaily();
  const label = ready ? `${t.daily.title} · ${streak.doneToday ? t.daily.doneToday : t.daily.waiting} · ${t.daily.streak(streak.current)}` : t.daily.title;
  return (
    <Link
      href="/daily/"
      title={label}
      aria-label={label}
      className={cn("relative flex shrink-0 items-center gap-1 rounded-lg border bg-panel px-1.5 py-1 font-mono text-xs transition hover:border-orange-500/50 sm:px-2", className)}
    >
      <StreakFlame lit={ready && streak.current > 0} className="size-4" />
      <span className={ready && streak.current > 0 ? "font-semibold" : "text-muted"}>{ready ? streak.current : 0}</span>
      {ready && !streak.doneToday && (
        <span className="absolute -top-1 -right-1 flex size-2.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-orange-500 opacity-70" />
          <span className="relative inline-flex size-2.5 rounded-full bg-orange-500" />
        </span>
      )}
    </Link>
  );
}
