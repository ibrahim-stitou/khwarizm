"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { isFinished, ROUNDS, scoreOf } from "@/lib/daily";
import { cn } from "@/lib/utils";
import { ResultPips, ROUND_COLORS, ROUND_ICONS, StreakFlame } from "./parts";
import { useCountdown, useDaily } from "./useDaily";

/** Home page: today's challenge, the streak, and one button. */
export function DailyCard() {
  const { t } = useI18n();
  const { ready, daily, result, streak } = useDaily();
  const done = isFinished(result);

  return (
    <section className="mx-auto mb-10 max-w-6xl px-4 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "relative overflow-hidden rounded-2xl border bg-panel p-4 sm:p-6",
          ready && !done && "border-orange-500/40 shadow-[0_0_40px_-18px_rgba(249,115,22,0.6)]",
        )}
      >
        <div className="pointer-events-none absolute -top-24 -left-16 size-64 rounded-full bg-orange-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-bg sm:size-14">
              <StreakFlame lit={ready && streak.current > 0} className="size-6 sm:size-7" />
            </div>
            <div className="min-w-0">
              <p className="flex flex-wrap items-baseline gap-x-2 text-lg font-bold tracking-tight sm:text-xl">
                {t.daily.title}
                {ready && <span className="font-mono text-sm font-normal text-muted">#{daily.number}</span>}
              </p>
              <p className="mt-0.5 text-sm text-muted">
                {!ready ? "\u00a0" : done ? t.daily.doneToday : streak.atRisk ? <span className="font-medium text-orange-500">{t.daily.atRisk(streak.current)}</span> : t.daily.waiting}
              </p>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {ROUNDS.map((kind) => {
                  const Icon = ROUND_ICONS[kind];
                  return (
                    <li key={kind} className="flex items-center gap-1.5 rounded-full border bg-bg/60 px-2.5 py-1 text-xs">
                      <Icon className={cn("size-3.5", ROUND_COLORS[kind])} />
                      {t.daily.rounds[kind]}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="flex items-center gap-4 md:flex-col md:items-end md:gap-3">
            {ready && (
              <div className="flex items-center gap-2" title={t.daily.best(streak.best)}>
                <span className="text-3xl leading-none font-bold">{streak.current}</span>
                <span className="text-xs leading-tight whitespace-nowrap text-muted">
                  {t.daily.days(streak.current)}
                  <br />
                  {t.daily.best(streak.best)}
                </span>
              </div>
            )}
            <div className="ml-auto md:ml-0">{ready && (done ? <Done result={result} /> : <Play started={result.length > 0} />)}</div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function Play({ started }: { started: boolean }) {
  const { t } = useI18n();
  return (
    <Button asChild variant="primary" size="lg" className="bg-orange-500 shadow-[0_0_24px_-6px_rgba(249,115,22,0.8)] hover:bg-orange-400">
      <Link href="/daily/">
        {started ? t.daily.resume : t.daily.start} <ArrowRight />
      </Link>
    </Button>
  );
}

function Done({ result }: { result: string }) {
  const { t } = useI18n();
  const { h, m } = useCountdown();
  return (
    <Link href="/daily/" className="flex items-center gap-3 rounded-xl border bg-bg/60 px-3 py-2 transition hover:border-orange-500/50">
      <ResultPips result={result} />
      <span className="text-right">
        <span className="block text-sm font-semibold">{t.daily.score(scoreOf(result), ROUNDS.length)}</span>
        <span className="block font-mono text-[11px] whitespace-nowrap text-muted">{t.daily.nextIn(h, m)}</span>
      </span>
    </Link>
  );
}
