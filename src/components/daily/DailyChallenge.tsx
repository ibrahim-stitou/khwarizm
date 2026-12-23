"use client";

import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Copy, Share2, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { StructureIcon } from "@/components/shell/icons";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { dailyXp, isFinished, isRight, MILESTONES, ROUNDS, scoreOf, shareText, type Round } from "@/lib/daily";
import { cn } from "@/lib/utils";
import { getStructure } from "@/structures/registry";
import { useProgress } from "@/store/progress";
import { ResultPips, ROUND_COLORS, ROUND_ICONS, StreakCalendar, StreakFlame } from "./parts";
import { useCountdown, useDaily } from "./useDaily";

const slugOf = (round: Round) => (round.kind === "concept" ? round.slug : round.kind === "choose" ? round.scenario.answer : round.puzzle.slug);

export function DailyChallenge() {
  const { t, locale } = useI18n();
  const { ready, today, daily, result, results, streak } = useDaily();
  const [started, setStarted] = useState(false);
  /** The round on screen while its feedback shows; null = the next one to play. */
  const [view, setView] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | string | null>(null);
  const celebrated = useRef(false);

  const date = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${today}T12:00:00Z`));
  const index = view ?? result.length;
  const finished = isFinished(result) && view === null;
  const playing = ready && !finished && started;

  const answer = (choice: number | string) => {
    if (picked !== null) return;
    const round = daily.rounds[index];
    if (!round) return;
    const right = isRight(round, choice);
    // Recorded at once: leaving or reloading the page never grants a second try.
    if (!useProgress.getState().answerDaily(today, index, right)) return;
    setView(index);
    setPicked(choice);
  };

  const next = () => {
    setView(null);
    setPicked(null);
    const now = useProgress.getState().daily[today] ?? "";
    if (isFinished(now) && !celebrated.current) {
      celebrated.current = true;
      const s = useProgress.getState().daily;
      const perfect = scoreOf(now) === ROUNDS.length;
      const length = streak.current + (streak.doneToday ? 0 : 1);
      if (perfect || (MILESTONES as readonly number[]).includes(length) || Object.keys(s).length === 1)
        void confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors: ["#F97316", "#F59E0B", "#10B981", "#3B82F6"] });
    }
  };

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-3 py-6 sm:px-4 sm:py-10">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border bg-panel">
            <StreakFlame lit={ready && streak.current > 0} className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              {t.daily.title} {ready && <span className="font-mono text-muted">#{daily.number}</span>}
            </h1>
            {ready && <p className="text-sm text-muted first-letter:uppercase">{date}</p>}
          </div>
          {ready && streak.current > 0 && (
            <div className="flex shrink-0 items-center gap-1 rounded-full border bg-panel px-2.5 py-1 font-mono text-sm font-semibold" title={t.daily.streak(streak.current)}>
              <StreakFlame lit className="size-4" />
              {streak.current}
            </div>
          )}
        </div>

        {!ready && <div className="h-72 animate-pulse rounded-xl border bg-panel" />}

        {ready && !playing && !finished && <Intro result={result} streak={streak} onStart={() => setStarted(true)} />}

        {playing && (
          <AnimatePresence mode="wait">
            <motion.section
              key={index}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl border bg-panel p-4 sm:p-5"
            >
              <RoundView round={daily.rounds[index]!} index={index} result={result} picked={picked} onPick={answer} />
              {picked !== null && (
                <Feedback round={daily.rounds[index]!} picked={picked} last={index === ROUNDS.length - 1} onNext={next} />
              )}
            </motion.section>
          </AnimatePresence>
        )}

        {ready && finished && (
          <Summary
            number={daily.number}
            text={shareText(daily, result, streak.current, t.daily.shareTitle)}
            result={result}
            streak={streak}
            results={results}
            today={today}
            missed={daily.rounds.filter((_, i) => result[i] === "0").map(slugOf)}
          />
        )}
        {ready && <p className="mt-4 text-center text-xs text-muted">{t.daily.sameForAll}</p>}
      </main>
    </div>
  );
}

function Intro({ result, streak, onStart }: { result: string; streak: ReturnType<typeof useDaily>["streak"]; onStart: () => void }) {
  const { t } = useI18n();
  return (
    <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border bg-panel p-5">
      <p className="text-sm text-pretty text-muted">{t.daily.lead}</p>
      <ol className="mt-5 space-y-2">
        {ROUNDS.map((kind, i) => {
          const Icon = ROUND_ICONS[kind];
          return (
            <li key={kind} className="flex items-center gap-3 rounded-lg border bg-panel-2/60 p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-panel">
                <Icon className={cn("size-4", ROUND_COLORS[kind])} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">
                  {i + 1}. {t.daily.rounds[kind]}
                </span>
                <span className="block text-xs text-muted">{t.daily.roundHints[kind]}</span>
              </span>
              {result[i] === "1" && <Check className="size-4 text-success" />}
              {result[i] === "0" && <X className="size-4 text-danger" />}
            </li>
          );
        })}
      </ol>
      <p className={cn("mt-4 text-sm", streak.atRisk ? "font-medium text-orange-500" : "text-muted")}>
        {streak.atRisk ? t.daily.atRisk(streak.current) : streak.current === 0 ? t.daily.fresh : null}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="primary" size="lg" className="w-full sm:w-auto" onClick={onStart} autoFocus>
          {result ? t.daily.resume : t.daily.start} <ArrowRight />
        </Button>
        <span className="text-xs text-muted">
          <span className="font-mono">{t.daily.minutes}</span> · {t.daily.rule}
        </span>
      </div>
    </motion.section>
  );
}

function RoundView({
  round,
  index,
  result,
  picked,
  onPick,
}: {
  round: Round;
  index: number;
  result: string;
  picked: number | string | null;
  onPick: (choice: number | string) => void;
}) {
  const { t, l } = useI18n();
  const Icon = ROUND_ICONS[round.kind];
  const shownResult = picked === null ? result : result.slice(0, index + 1);

  /** Shared look of an answer button once the round is answered. */
  const state = (isAnswer: boolean, isPicked: boolean) =>
    cn(
      "rounded-lg border bg-panel-2 text-sm font-medium transition",
      picked === null && "hover:border-active/60 active:scale-[0.98]",
      picked !== null && isAnswer && "border-success bg-success/10",
      picked !== null && isPicked && !isAnswer && "border-danger bg-danger/10",
      picked !== null && !isAnswer && !isPicked && "opacity-50",
    );

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
          <Icon className={cn("size-4", ROUND_COLORS[round.kind])} />
          {t.daily.rounds[round.kind]}
        </span>
        <span className="flex items-center gap-2 text-xs text-muted">
          {t.daily.round(index + 1, ROUNDS.length)}
          <ResultPips result={shownResult} />
        </span>
      </div>

      {round.kind === "concept" && (
        <>
          <h2 className="mb-4 text-lg font-semibold text-pretty">{l(round.question.question)}</h2>
          <div className="grid gap-2">
            {round.order.map((original, shown) => {
              const choice = round.question.choices[original]!;
              const isAnswer = original === round.question.answer;
              return (
                <button key={original} disabled={picked !== null} onClick={() => onPick(shown)} className={cn(state(isAnswer, picked === shown), "flex min-h-12 items-center gap-3 px-3 py-2.5 text-left")}>
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md border bg-panel font-mono text-xs text-muted">{"ABCD"[shown]}</span>
                  <span className="flex-1">{typeof choice === "string" ? choice : l(choice)}</span>
                  {picked !== null && isAnswer && <Check className="size-4 shrink-0 text-success" />}
                  {picked === shown && !isAnswer && <X className="size-4 shrink-0 text-danger" />}
                </button>
              );
            })}
          </div>
        </>
      )}

      {round.kind === "choose" && (
        <>
          <h2 className="mb-4 text-lg font-semibold text-pretty">{l(round.scenario.prompt)}</h2>
          <div className="grid grid-cols-2 gap-2">
            {round.options.map((slug) => {
              const s = getStructure(slug);
              if (!s) return null;
              const isAnswer = slug === round.scenario.answer;
              return (
                <button key={slug} disabled={picked !== null} onClick={() => onPick(slug)} className={cn(state(isAnswer, picked === slug), "flex min-h-16 flex-col items-center justify-center gap-1.5 p-2.5 text-center")}>
                  <StructureIcon name={s.meta.icon} className={cn("size-4", picked !== null && isAnswer ? "text-success" : "text-compare")} />
                  <span className="leading-tight">{l(s.meta.name)}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {round.kind === "trace" && (
        <>
          <h2 className="mb-3 text-base font-semibold text-pretty sm:text-lg">{l(round.puzzle.prompt)}</h2>
          {round.puzzle.kind === "bfs" && <GraphSketch edges={round.puzzle.ops} />}
          <div className="mb-4 flex flex-wrap gap-1.5 rounded-lg border bg-bg/60 p-2.5 font-mono text-xs sm:text-sm">
            {round.puzzle.ops.map((op, i) => (
              <span key={`${op}${i}`} className="rounded border bg-panel px-1.5 py-0.5">
                {op}
              </span>
            ))}
          </div>
          <div className={cn("grid gap-2", round.puzzle.kind === "bfs" ? "grid-cols-1" : "grid-cols-2")}>
            {round.puzzle.choices.map((choice, i) => {
              const isAnswer = i === round.puzzle.answer;
              return (
                <button key={choice} disabled={picked !== null} onClick={() => onPick(i)} className={cn(state(isAnswer, picked === i), "flex min-h-12 items-center justify-center gap-2 px-3 py-2 font-mono")}>
                  {choice}
                  {picked !== null && isAnswer && <Check className="size-4 text-success" />}
                  {picked === i && !isAnswer && <X className="size-4 text-danger" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

/** Six vertices on a hexagon: enough to see the graph without giving the answer away. */
function GraphSketch({ edges }: { edges: readonly string[] }) {
  const { t } = useI18n();
  const names = ["A", "B", "C", "D", "E", "F"];
  const at = (v: string) => {
    const i = names.indexOf(v);
    const angle = -Math.PI / 2 + (i * Math.PI) / 3;
    return { x: 100 + 70 * Math.cos(angle), y: 90 + 70 * Math.sin(angle) };
  };
  return (
    <figure className="mb-3 flex justify-center rounded-lg border bg-bg/60 py-2">
      <svg viewBox="0 0 200 180" className="h-40 w-auto" role="img" aria-label={`${t.daily.graph}: ${edges.join(", ")}`}>
        {edges.map((e) => {
          const [a, b] = e.split("–") as [string, string];
          const p = at(a);
          const q = at(b);
          return <line key={e} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="stroke-muted/60" strokeWidth="2" />;
        })}
        {names.map((v) => {
          const p = at(v);
          return (
            <g key={v}>
              <circle cx={p.x} cy={p.y} r="15" className={v === "A" ? "fill-active stroke-active" : "fill-panel stroke-muted/70"} strokeWidth="2" />
              <text x={p.x} y={p.y} dy="0.35em" textAnchor="middle" className={cn("font-mono text-[13px] font-semibold", v === "A" ? "fill-white" : "fill-fg")}>
                {v}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

function Feedback({ round, picked, last, onNext }: { round: Round; picked: number | string; last: boolean; onNext: () => void }) {
  const { t, l } = useI18n();
  const right = isRight(round, picked);
  const structure = getStructure(slugOf(round));
  const explain = round.kind === "concept" ? round.question.explain : round.kind === "choose" ? round.scenario.explain : round.puzzle.explain;
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4" aria-live="polite">
      <p className={cn("text-sm font-semibold", right ? "text-success" : "text-danger")}>{right ? t.quiz.right : t.quiz.wrong}</p>
      <p className="mt-1 text-sm text-pretty text-muted">{l(explain)}</p>
      {round.kind === "trace" && (
        <pre className="mt-3 overflow-x-auto rounded-lg border bg-bg/60 p-3 font-mono text-xs leading-relaxed">{round.puzzle.steps.join("\n")}</pre>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="primary" onClick={onNext} autoFocus>
          {last ? t.daily.finish : t.daily.next} <ArrowRight />
        </Button>
        {structure && (
          <Button asChild variant="outline">
            <Link href={`/lab/${structure.meta.slug}/`}>
              <StructureIcon name={structure.meta.icon} className="size-4" />
              {t.daily.revise(l(structure.meta.name))}
            </Link>
          </Button>
        )}
      </div>
    </motion.div>
  );
}

function Summary({
  number,
  text,
  result,
  streak,
  results,
  today,
  missed,
}: {
  number: number;
  text: string;
  result: string;
  streak: ReturnType<typeof useDaily>["streak"];
  results: Readonly<Record<string, string>>;
  today: string;
  missed: readonly string[];
}) {
  const { t, l } = useI18n();
  const { h, m } = useCountdown();
  const [copied, setCopied] = useState(false);
  const score = scoreOf(result);
  const milestone = (MILESTONES as readonly number[]).includes(streak.current);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const share = async () => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        // Cancelled, or not allowed: fall back to the clipboard.
      }
    }
    await copy();
  };

  return (
    <motion.section initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
      <div className="relative overflow-hidden rounded-xl border bg-panel p-5 text-center">
        <div className="pointer-events-none absolute -top-20 left-1/2 size-56 -translate-x-1/2 rounded-full bg-orange-500/15 blur-3xl" />
        <p className="relative font-mono text-xs text-muted">
          {t.daily.title} #{number}
        </p>
        <p className="relative mt-2 text-4xl font-bold tracking-tight">{t.daily.score(score, ROUNDS.length)}</p>
        <p className="relative mt-1 font-medium">{t.daily.verdict(score, ROUNDS.length)}</p>
        <div className="relative mt-4 flex justify-center">
          <ResultPips result={result} size="lg" />
        </div>
        <p className="relative mt-3 text-sm font-semibold text-success">{t.daily.xp(dailyXp(result))}</p>

        <div className="relative mt-5 flex items-center justify-center gap-3">
          <motion.span initial={{ scale: 0.4, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 12, delay: 0.15 }}>
            <StreakFlame lit={streak.current > 0} className="size-10" />
          </motion.span>
          <div className="text-left">
            <p className="text-3xl leading-none font-bold">{streak.current}</p>
            <p className="text-xs text-muted">
              {t.daily.days(streak.current)} · {t.daily.best(streak.best)}
            </p>
          </div>
        </div>
        {milestone && <p className="relative mt-3 text-sm font-medium text-orange-500">{t.daily.milestone(streak.current)}</p>}

        <div className="relative mt-5 flex flex-wrap justify-center gap-2">
          <Button variant="primary" onClick={() => void share()}>
            {copied ? <Check /> : <Share2 />} {copied ? t.daily.copied : t.daily.share}
          </Button>
          <Button variant="outline" onClick={() => void copy()} aria-label={t.daily.copy} title={t.daily.copy} className="px-3">
            <Copy />
          </Button>
        </div>
        <pre className="relative mx-auto mt-3 w-fit rounded-lg border bg-bg/60 px-3 py-2 text-left font-mono text-xs leading-relaxed text-muted">{text}</pre>
      </div>

      <div className="rounded-xl border bg-panel p-5">
        <StreakCalendar results={results} today={today} />
        <p className="mt-4 flex items-center gap-2 font-mono text-sm">
          <span className="size-2 animate-pulse rounded-full bg-orange-500" />
          {t.daily.nextIn(h, m)}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[...new Set(missed)].map((slug) => {
          const s = getStructure(slug);
          return s ? (
            <Button key={slug} asChild variant="outline">
              <Link href={`/lab/${slug}/`}>
                <StructureIcon name={s.meta.icon} className="size-4" />
                {t.daily.revise(l(s.meta.name))}
              </Link>
            </Button>
          ) : null;
        })}
        <Button asChild variant="ghost">
          <Link href="/">{t.daily.home}</Link>
        </Button>
      </div>
    </motion.section>
  );
}
