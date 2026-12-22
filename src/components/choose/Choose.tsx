"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Compass, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StructureIcon } from "@/components/shell/icons";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { shuffle } from "@/lib/review";
import { SCENARIOS, type Scenario } from "@/lib/scenarios";
import { cn } from "@/lib/utils";
import { PICK_XP } from "@/lib/xp";
import { getStructure } from "@/structures/registry";
import { useProgress } from "@/store/progress";

const ROUND = 6;
const solvedId = (s: Scenario) => `pick:${s.id}`;

interface Dealt {
  readonly scenario: Scenario;
  readonly options: readonly string[];
}

/** Rounds of six problems, the ones never solved first, each with its options shuffled. */
function dealRound(completed: Readonly<Record<string, string>>): Dealt[] {
  const fresh = shuffle(SCENARIOS.filter((s) => !completed[solvedId(s)]));
  const known = shuffle(SCENARIOS.filter((s) => completed[solvedId(s)]));
  return [...fresh, ...known].slice(0, ROUND).map((scenario) => ({ scenario, options: shuffle(scenario.options) }));
}

export function Choose() {
  const { t, l } = useI18n();
  const completed = useProgress((s) => s.completed);
  const solved = SCENARIOS.filter((s) => completed[solvedId(s)]).length;

  const [round, setRound] = useState<Dealt[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [earned, setEarned] = useState(0);
  const [done, setDone] = useState(false);

  const start = () => {
    setRound(dealRound(useProgress.getState().completed));
    setIndex(0);
    setPicked(null);
    setRight(0);
    setEarned(0);
    setDone(false);
  };

  const current = round?.[index];
  const answer = current?.scenario.answer;

  const choose = (slug: string) => {
    if (picked || !current) return;
    setPicked(slug);
    if (slug !== current.scenario.answer) return;
    setRight((r) => r + 1);
    // Only a first-try right answer counts as solved: no XP for guessing through the options.
    if (useProgress.getState().complete(solvedId(current.scenario))) setEarned((x) => x + PICK_XP);
  };

  const next = () => {
    if (!round) return;
    if (index + 1 < round.length) {
      setIndex(index + 1);
      setPicked(null);
    } else setDone(true);
  };

  const answerStructure = answer ? getStructure(answer) : undefined;

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-3 py-6 sm:px-4 sm:py-10">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border bg-panel">
            <Compass className="size-5 text-compare" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-balance sm:text-2xl">{t.choose.title}</h1>
        </div>

        {!round && (
          <section className="rounded-xl border bg-panel p-5">
            <p className="text-sm text-muted">{t.choose.lead}</p>
            <div className="mt-4">
              <div className="mb-1 flex justify-between font-mono text-xs text-muted">
                <span>{t.choose.solved(solved, SCENARIOS.length)}</span>
                <span>+{PICK_XP} XP</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-panel-2">
                <div className="h-full rounded-full bg-compare transition-all" style={{ width: `${(solved / SCENARIOS.length) * 100}%` }} />
              </div>
              {solved === SCENARIOS.length && <p className="mt-2 text-xs text-success">{t.choose.allSolved}</p>}
            </div>
            <Button variant="primary" size="lg" className="mt-5 w-full sm:w-auto" onClick={start}>
              {t.choose.start} <ArrowRight />
            </Button>
          </section>
        )}

        {round && current && !done && (
          <AnimatePresence mode="wait">
            <motion.section
              key={current.scenario.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl border bg-panel p-4 sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-3 text-xs text-muted">
                <span>{t.choose.problem(index + 1, round.length)}</span>
                <span className="flex gap-1" aria-hidden>
                  {round.map((d, i) => (
                    <span key={d.scenario.id} className={cn("h-1.5 w-5 rounded-full", i < index ? "bg-compare" : i === index ? "bg-compare/60" : "bg-panel-2")} />
                  ))}
                </span>
              </div>
              <h2 className="mb-4 text-lg font-semibold text-pretty">{l(current.scenario.prompt)}</h2>
              <div className="grid grid-cols-2 gap-2">
                {current.options.map((slug) => {
                  const s = getStructure(slug);
                  if (!s) return null;
                  const isAnswer = slug === answer;
                  const isPicked = slug === picked;
                  return (
                    <button
                      key={slug}
                      onClick={() => choose(slug)}
                      disabled={picked !== null}
                      className={cn(
                        "flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-lg border bg-panel-2 p-2.5 text-center text-sm font-medium transition",
                        !picked && "hover:border-compare/60 active:scale-[0.98]",
                        picked && isAnswer && "border-success bg-success/10",
                        picked && isPicked && !isAnswer && "border-danger bg-danger/10",
                        picked && !isAnswer && !isPicked && "opacity-50",
                      )}
                    >
                      <span className="flex items-center gap-1.5">
                        <StructureIcon name={s.meta.icon} className={cn("size-4", picked && isAnswer ? "text-success" : "text-active")} />
                        {picked && isAnswer && <Check className="size-3.5 text-success" />}
                        {picked && isPicked && !isAnswer && <X className="size-3.5 text-danger" />}
                      </span>
                      <span className="leading-tight">{l(s.meta.name)}</span>
                    </button>
                  );
                })}
              </div>
              {picked && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4" aria-live="polite">
                  <p className={cn("text-sm font-semibold", picked === answer ? "text-success" : "text-danger")}>{picked === answer ? t.quiz.right : t.quiz.wrong}</p>
                  <p className="mt-1 text-sm text-muted">{l(current.scenario.explain)}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="primary" onClick={next} autoFocus>
                      {index + 1 < round.length ? t.choose.next : t.quiz.finish} <ArrowRight />
                    </Button>
                    {answerStructure && (
                      <Button asChild variant="outline">
                        <Link href={`/lab/${answerStructure.meta.slug}/`}>{t.choose.open(l(answerStructure.meta.name))}</Link>
                      </Button>
                    )}
                  </div>
                </motion.div>
              )}
            </motion.section>
          </AnimatePresence>
        )}

        {round && done && (
          <motion.section initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="rounded-xl border bg-panel p-5">
            <p className="text-2xl font-bold">{t.choose.result(right, round.length)}</p>
            {earned > 0 && <p className="mt-2 text-sm font-medium text-success">{t.choose.xp(earned)}</p>}
            <p className="mt-1 font-mono text-xs text-muted">{t.choose.solved(solved, SCENARIOS.length)}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="primary" onClick={start}>
                <RotateCcw /> {t.choose.again}
              </Button>
              <Button asChild variant="outline">
                <Link href="/">{t.choose.home}</Link>
              </Button>
            </div>
          </motion.section>
        )}
      </main>
    </div>
  );
}
