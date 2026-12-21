"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FastForward, Flag, RotateCcw, StepForward, Trophy } from "lucide-react";
import { DUELS, getDuel, playSide, startSide, type Duel, type SideRun } from "@/duels";
import { totalCost } from "@/engine/types";
import { formatMsg, useI18n } from "@/i18n";
import { usePreferences } from "@/store/preferences";
import { StructureCanvas } from "@/components/canvas/StructureCanvas";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SIDE_COLOR = ["#3B82F6", "#A855F7"] as const;
const TICK_MS = 260;

export function DuelArena({ id }: { id: string }) {
  const duel = getDuel(id) ?? DUELS[0]!;
  // Remount on duel change so every piece of state starts fresh.
  return <Arena key={duel.id} duel={duel} />;
}

function Arena({ duel }: { duel: Duel }) {
  const { t, l, locale } = useI18n();
  const mode = usePreferences((s) => s.mode);
  const [runs, setRuns] = useState<readonly [SideRun, SideRun]>(() => [startSide(duel.a), startSide(duel.b)]);
  const [played, setPlayed] = useState(0);
  const [tick, setTick] = useState(0);
  const [auto, setAuto] = useState(false);

  const total = duel.rounds.length;
  const longest = Math.max(runs[0].steps.length, runs[1].steps.length);
  const animating = tick < longest - 1;
  const done = played === total;

  const next = () => {
    const r = duel.rounds[played];
    if (!r) return;
    setRuns(([a, b]) => [playSide(a, r.a.op, r.a.arg), playSide(b, r.b.op, r.b.arg)]);
    setPlayed((p) => p + 1);
    setTick(0);
  };

  // Both sides replay their steps on the same clock: the cheaper one visibly finishes first.
  useEffect(() => {
    if (animating) {
      const timer = window.setTimeout(() => setTick((k) => k + 1), TICK_MS);
      return () => window.clearTimeout(timer);
    }
    if (auto && !done) {
      const timer = window.setTimeout(next, 650);
      return () => window.clearTimeout(timer);
    }
    if (auto && done) {
      const timer = window.setTimeout(() => setAuto(false), 0);
      return () => window.clearTimeout(timer);
    }
  });

  const restart = () => {
    setRuns([startSide(duel.a), startSide(duel.b)]);
    setPlayed(0);
    setTick(0);
    setAuto(false);
  };

  const request = played > 0 ? duel.rounds[played - 1] : undefined;
  const settled = played > 0 && !animating;
  const [ca, cb] = [runs[0].cost, runs[1].cost];
  const maxRound = Math.max(1, ...runs[0].perRound, ...runs[1].perRound);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-3 py-6 sm:px-6 sm:py-10">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.duel.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">{t.duel.lead}</p>

        <nav className="mt-5 flex gap-2 overflow-x-auto pb-1" aria-label={t.duel.title}>
          {DUELS.map((d) => (
            <Link
              key={d.id}
              href={`/duel/${d.id}/`}
              aria-current={d.id === duel.id ? "page" : undefined}
              className={cn(
                "shrink-0 rounded-lg border px-3 py-1.5 text-sm whitespace-nowrap transition",
                d.id === duel.id ? "border-active bg-active/10 text-fg" : "text-muted hover:text-fg",
              )}
            >
              {l(d.title)}
            </Link>
          ))}
        </nav>

        <section className="mt-5 rounded-xl border bg-panel p-4">
          <p className="text-lg font-semibold">{l(duel.question)}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-md border bg-panel-2 px-2 py-1 font-mono text-xs text-muted">{t.duel.round(Math.max(played, 1), total)}</span>
            <span className="text-sm">{request ? l(request.request) : t.duel.ready}</span>
            <div className="ml-auto flex gap-2">
              <Button variant="ghost" size="sm" onClick={restart} disabled={played === 0}>
                <RotateCcw />
                <span className="sr-only sm:not-sr-only">{t.duel.restart}</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => setAuto(true)} disabled={done || auto}>
                <FastForward />
                <span className="sr-only sm:not-sr-only">{t.duel.playAll}</span>
              </Button>
              <Button variant="primary" size="sm" onClick={next} disabled={done || animating || auto}>
                <StepForward />
                {t.duel.next}
              </Button>
            </div>
          </div>
        </section>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {runs.map((run, i) => {
            const step = run.steps[Math.min(tick, run.steps.length - 1)]!;
            const live = played > 0 ? totalCost(step.cost) : 0;
            const finished = played > 0 && tick >= run.steps.length - 1;
            const mine = i === 0 ? ca : cb;
            const theirs = i === 0 ? cb : ca;
            const wins = settled && mine < theirs;
            const side = i === 0 ? duel.a : duel.b;
            return (
              <section key={i} className="flex flex-col rounded-xl border bg-panel p-3 sm:p-4" style={{ borderColor: wins ? "var(--color-success)" : undefined }}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-semibold">
                    <span className="size-2.5 rounded-full" style={{ background: SIDE_COLOR[i] }} />
                    {side.label ? l(side.label) : l(run.structure.meta.name)}
                  </h2>
                  {finished && animating && (
                    <span className="flex items-center gap-1 text-xs text-success">
                      <Flag className="size-3.5" />
                      {t.duel.finished}
                    </span>
                  )}
                  {wins && (
                    <span className="flex items-center gap-1 text-xs font-medium text-success">
                      <Trophy className="size-3.5" />
                      {t.duel.cheaper(theirs === 0 || mine === 0 ? "∞" : (theirs / mine).toFixed(1))}
                    </span>
                  )}
                  {settled && mine === theirs && <span className="text-xs text-muted">{t.duel.tie}</span>}
                </div>
                <div className="relative mt-2 aspect-[4/3] overflow-hidden rounded-lg border bg-bg">
                  <StructureCanvas
                    scene={step.scene}
                    mode={mode}
                    locale={locale}
                    terms={run.structure.terms}
                    glyph={run.structure.analogy.glyph}
                    annotation={played > 0 && step.caption.key ? formatMsg(step.caption, run.structure.messages, locale) : undefined}
                    className="p-2"
                  />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 font-mono">
                  <div className="rounded-lg bg-panel-2 px-3 py-2">
                    <dt className="text-[11px] text-muted uppercase">{t.duel.thisRound}</dt>
                    <dd className="text-2xl font-semibold tabular-nums">{live}</dd>
                  </div>
                  <div className="rounded-lg bg-panel-2 px-3 py-2">
                    <dt className="text-[11px] text-muted uppercase">{t.duel.total}</dt>
                    <dd className="text-2xl font-semibold tabular-nums">{run.total - (finished ? 0 : run.cost) + (finished ? 0 : live)}</dd>
                  </div>
                </dl>
              </section>
            );
          })}
        </div>

        {played > 0 && (
          <section className="mt-4 rounded-xl border bg-panel p-4">
            <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">{t.duel.rounds}</h2>
            <div className="mt-3 flex h-32 items-end gap-1.5 overflow-x-auto sm:gap-3">
              {runs[0].perRound.map((a, r) => {
                const b = runs[1].perRound[r] ?? 0;
                return (
                  <div key={r} className="flex h-full min-w-7 flex-1 flex-col items-center justify-end gap-1">
                    <div className="flex h-full w-full items-end justify-center gap-0.5">
                      {[a, b].map((v, i) => (
                        <div key={i} title={String(v)} className="w-1/2 max-w-5 rounded-t" style={{ height: `${Math.max(3, (v / maxRound) * 100)}%`, background: SIDE_COLOR[i] }} />
                      ))}
                    </div>
                    <span className="font-mono text-[10px] text-muted">{r + 1}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-muted">{t.duel.units}</p>
          </section>
        )}

        {done && !animating && (
          <section className="mt-4 rounded-xl border border-success/40 bg-success/5 p-4">
            <h2 className="flex items-center gap-2 font-semibold text-success">
              <Trophy className="size-4" />
              {t.duel.verdict}
            </h2>
            <p className="mt-2 text-sm leading-relaxed">{l(duel.verdict)}</p>
          </section>
        )}
      </main>
    </div>
  );
}
