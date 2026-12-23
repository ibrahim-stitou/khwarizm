"use client";

import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, CodeXml, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StructureIcon } from "@/components/shell/icons";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui/button";
import type { AnyStructure } from "@/engine/define";
import { useI18n } from "@/i18n";
import { daysUntil, deal, isDue, QUIZ_PASS, REVIEW_PASS, REVIEW_SIZE, type DealtQuestion } from "@/lib/review";
import { cn } from "@/lib/utils";
import { QUIZ_XP, REVIEW_XP } from "@/lib/xp";
import { nextStructure } from "@/structures/registry";
import { useProgress } from "@/store/progress";

type Mode = "mastery" | "review" | "practice";

interface Outcome {
  right: number;
  total: number;
  passed: boolean;
  xp: number;
  /** Days until the next review once this attempt is recorded (null: no review scheduled). */
  nextIn: number | null;
}

/**
 * One structure's quiz. The first time, it is the full mastery quiz; after that it
 * becomes a 3-question spaced review, and before the review is due it is practice
 * that never moves the schedule.
 */
export function Quiz({ structure }: { structure: AnyStructure }) {
  const { t, l } = useI18n();
  const slug = structure.meta.slug;
  const card = useProgress((s) => s.review[slug]);
  const [now] = useState(() => new Date());
  const mode: Mode = !card ? "mastery" : isDue(card, now) ? "review" : "practice";

  const [questions, setQuestions] = useState<DealtQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  /** The mode is frozen when the attempt starts, so recording the result cannot change it mid-screen. */
  const [attemptMode, setAttemptMode] = useState<Mode>(mode);

  const start = () => {
    setAttemptMode(mode);
    setQuestions(deal(structure.quiz, mode === "mastery" ? structure.quiz.length : REVIEW_SIZE));
    setIndex(0);
    setPicked(null);
    setRight(0);
    setOutcome(null);
  };

  const current = questions?.[index];
  const answered = picked !== null;
  const correct = current ? picked === current.question.answer : false;

  const choose = (original: number) => {
    if (answered || !current) return;
    setPicked(original);
    if (original === current.question.answer) setRight((r) => r + 1);
  };

  const next = () => {
    if (!questions) return;
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setPicked(null);
      return;
    }
    const total = questions.length;
    const passed = right / total >= (attemptMode === "mastery" ? QUIZ_PASS : REVIEW_PASS) - 1e-9;
    const before = useProgress.getState();
    const firstPass = passed && !before.completed[`quiz:${slug}`];
    const onTime = attemptMode === "review";
    before.recordQuiz(slug, passed);
    const after = useProgress.getState().review[slug];
    const xp = (firstPass ? QUIZ_XP : 0) + (onTime && passed ? REVIEW_XP : 0);
    setOutcome({ right, total, passed, xp, nextIn: after ? daysUntil(after, new Date()) : null });
    if (passed) void confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors: ["#3B82F6", "#10B981", "#F59E0B"] });
  };

  const name = l(structure.meta.name);
  const shown = questions ? attemptMode : mode;
  const title = shown === "mastery" ? t.quiz.title(name) : t.quiz.reviewTitle(name);
  /** The next structure on the path, once this one is mastered. */
  const after = nextStructure(slug);

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-3 py-6 sm:px-4 sm:py-10">
        <Link href={`/lab/${slug}/`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
          <ArrowLeft className="size-4" /> {t.quiz.backToLab}
        </Link>
        <div className="mb-5 flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border bg-panel">
            <StructureIcon name={structure.meta.icon} className="size-5 text-active" />
          </div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>
        </div>

        {!questions && (
          <section className="rounded-xl border bg-panel p-5">
            <p className="text-sm text-muted">
              {mode === "mastery" ? t.quiz.lead(structure.quiz.length) : mode === "review" ? t.quiz.reviewLead : t.quiz.practiceLead(card ? daysUntil(card, now) : 1)}
            </p>
            <Button variant="primary" size="lg" className="mt-5 w-full sm:w-auto" onClick={start}>
              {t.quiz.start} <ArrowRight />
            </Button>
          </section>
        )}

        {questions && current && !outcome && (
          <AnimatePresence mode="wait">
            <motion.section
              key={current.question.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl border bg-panel p-4 sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-3 text-xs text-muted">
                <span>{t.quiz.question(index + 1, questions.length)}</span>
                <span className="flex gap-1" aria-hidden>
                  {questions.map((q, i) => (
                    <span key={q.question.id} className={cn("h-1.5 w-5 rounded-full", i < index ? "bg-active" : i === index ? "bg-active/60" : "bg-panel-2")} />
                  ))}
                </span>
              </div>
              <h2 className="mb-4 text-lg font-semibold text-pretty">{l(current.question.question)}</h2>
              <div className="grid gap-2">
                {current.order.map((original) => {
                  const choice = current.question.choices[original]!;
                  const isAnswer = original === current.question.answer;
                  const isPicked = original === picked;
                  return (
                    <button
                      key={original}
                      onClick={() => choose(original)}
                      disabled={answered}
                      className={cn(
                        "flex min-h-12 w-full items-center gap-3 rounded-lg border bg-panel-2 px-3.5 py-2.5 text-left text-sm transition",
                        !answered && "hover:border-active/60 active:scale-[0.99]",
                        answered && isAnswer && "border-success bg-success/10 text-fg",
                        answered && isPicked && !isAnswer && "border-danger bg-danger/10",
                        answered && !isAnswer && !isPicked && "opacity-50",
                      )}
                    >
                      <span className="flex-1">{typeof choice === "string" ? choice : l(choice)}</span>
                      {answered && isAnswer && <Check className="size-4 shrink-0 text-success" />}
                      {answered && isPicked && !isAnswer && <X className="size-4 shrink-0 text-danger" />}
                    </button>
                  );
                })}
              </div>
              {answered && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4" aria-live="polite">
                  <p className={cn("text-sm font-semibold", correct ? "text-success" : "text-danger")}>{correct ? t.quiz.right : t.quiz.wrong}</p>
                  <p className="mt-1 text-sm text-muted">{l(current.question.explain)}</p>
                  <Button variant="primary" className="mt-4 w-full sm:w-auto" onClick={next} autoFocus>
                    {index + 1 < questions.length ? t.quiz.next : t.quiz.finish} <ArrowRight />
                  </Button>
                </motion.div>
              )}
            </motion.section>
          </AnimatePresence>
        )}

        {outcome && (
          <motion.section initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className={cn("rounded-xl border p-5", outcome.passed ? "border-success/50 bg-success/5" : "border-compare/50 bg-compare/5")}>
            <p className={cn("text-2xl font-bold", outcome.passed ? "text-success" : "text-compare")}>{outcome.passed ? t.quiz.passed : t.quiz.failed}</p>
            <p className="mt-1 font-mono text-sm">{t.quiz.score(outcome.right, outcome.total)}</p>
            {outcome.xp > 0 && <p className="mt-3 text-sm font-medium text-success">{attemptMode === "review" && outcome.xp === REVIEW_XP ? t.quiz.reviewXp(outcome.xp) : t.quiz.masteredXp(outcome.xp)}</p>}
            {outcome.nextIn !== null && <p className="mt-1 text-sm text-muted">{t.quiz.nextReview(outcome.nextIn)}</p>}
            {!outcome.passed && <p className="mt-3 text-sm text-muted">{t.quiz.retryHint}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              {outcome.passed && after ? (
                <Button asChild variant="primary">
                  <Link href={`/lab/${after.meta.slug}/`}>
                    {t.quiz.nextStructure(l(after.meta.name))} <ArrowRight />
                  </Link>
                </Button>
              ) : !outcome.passed ? (
                <Button variant="primary" onClick={start}>
                  <RotateCcw /> {t.quiz.retry}
                </Button>
              ) : null}
              {outcome.passed && (
                <Button asChild variant="outline">
                  <Link href={`/lab/${slug}/code/`}>
                    <CodeXml /> {t.exercise.quizCta}
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline">
                <Link href={`/lab/${slug}/`}>{t.quiz.backToLab}</Link>
              </Button>
            </div>
          </motion.section>
        )}
      </main>
    </div>
  );
}
