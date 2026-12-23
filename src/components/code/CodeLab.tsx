"use client";

import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Ban, Check, CircleCheck, Eye, EyeOff, Lightbulb, Lock, Play, RotateCcw, Terminal, X } from "lucide-react";
import Link from "next/link";
import { Fragment, useRef, useState } from "react";
import { StructureIcon } from "@/components/shell/icons";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui/button";
import type { AnyStructure } from "@/engine/define";
import type { Exercise } from "@/engine/types";
import { useI18n } from "@/i18n";
import { show, type JudgeResult } from "@/lib/judge";
import { runCode, TIME_LIMIT_MS } from "@/lib/runCode";
import { cn } from "@/lib/utils";
import { EXERCISE_XP } from "@/lib/xp";
import { useDrafts } from "@/store/drafts";
import { useProgress } from "@/store/progress";
import { CodeEditor } from "./CodeEditor";

/** `code` spans in backticks, the rest as text. */
function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, i) =>
        i % 2 ? (
          <code key={i} className="rounded bg-panel-2 px-1 py-0.5 font-mono text-[0.9em] text-fg">
            {part}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** "Write the code yourself": every exercise of one structure, one at a time. */
export function CodeLab({ structure }: { structure: AnyStructure }) {
  const { t, l } = useI18n();
  const slug = structure.meta.slug;
  const exercises = structure.exercises;
  const completed = useProgress((s) => s.completed);
  const [index, setIndex] = useState(0);
  const exercise = exercises[index]!;
  const solvedCount = exercises.filter((e) => completed[`code:${e.id}`]).length;

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-3 py-5 sm:px-4 sm:py-8">
        <Link href={`/lab/${slug}/`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
          <ArrowLeft className="size-4" /> {t.quiz.backToLab}
        </Link>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border bg-panel">
            <StructureIcon name={structure.meta.icon} className="size-5 text-active" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t.exercise.title(l(structure.meta.name))}</h1>
            <p className="text-xs text-muted">{t.exercise.progress(solvedCount, exercises.length)}</p>
          </div>
        </div>
        <p className="mb-4 max-w-3xl text-sm text-muted">{t.exercise.lead}</p>

        <div role="tablist" className="mb-4 flex gap-1.5 overflow-x-auto">
          {exercises.map((e, i) => {
            const done = !!completed[`code:${e.id}`];
            return (
              <button
                key={e.id}
                role="tab"
                aria-selected={i === index}
                onClick={() => setIndex(i)}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-left text-sm transition",
                  i === index ? "border-active bg-active/10 font-medium" : "bg-panel text-muted hover:text-fg",
                )}
              >
                {done ? <CircleCheck className="size-4 text-success" /> : <span className="font-mono text-xs opacity-70">{i + 1}</span>}
                {l(e.title)}
              </button>
            );
          })}
        </div>

        <Workbench
          key={exercise.id}
          exercise={exercise}
          solved={!!completed[`code:${exercise.id}`]}
          next={exercises[index + 1] ? () => setIndex(index + 1) : null}
          slug={slug}
        />
      </main>
    </div>
  );
}

function Workbench({ exercise, solved, next, slug }: { exercise: Exercise; solved: boolean; next: (() => void) | null; slug: string }) {
  const { t, l } = useI18n();
  const draft = useDrafts((s) => s.code[exercise.id]);
  const source = draft ?? exercise.starter;
  const [result, setResult] = useState<JudgeResult | null>(null);
  const [running, setRunning] = useState(false);
  const [runs, setRuns] = useState(0);
  const [hints, setHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [earned, setEarned] = useState(false);
  /** A ref, not state: a second Ctrl + Enter in the same tick must see the run in flight. */
  const inFlight = useRef(false);

  const run = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRunning(true);
    const r = await runCode(exercise, source);
    inFlight.current = false;
    setRunning(false);
    setRuns((n) => n + 1);
    setResult(r);
    if (r.kind === "ran" && r.tests.every((x) => x.pass)) {
      if (useProgress.getState().complete(`code:${exercise.id}`)) setEarned(true);
      void confetti({ particleCount: 110, spread: 75, origin: { y: 0.7 }, colors: ["#3B82F6", "#10B981", "#F59E0B"] });
    }
  };

  const shapes = [...new Set([...exercise.params.map((p) => p.shape), exercise.result?.shape].filter((s) => s !== undefined))];
  const inPlace = exercise.result?.from !== undefined && exercise.result.from !== "return";
  const examples = exercise.tests.slice(0, 2);
  const allPass = result?.kind === "ran" && result.tests.every((x) => x.pass);
  const passing = result?.kind === "ran" ? result.tests.filter((x) => x.pass).length : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* The task */}
      <section className="space-y-4 rounded-xl border bg-panel p-4 sm:p-5 lg:self-start">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">{l(exercise.title)}</h2>
          {solved && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
              <Check className="size-3.5" /> {t.exercise.solved}
            </span>
          )}
        </div>
        <p className="text-sm leading-relaxed text-pretty">
          <Inline text={l(exercise.prompt)} />
        </p>
        {(shapes.length > 0 || inPlace) && (
          <ul className="space-y-1 text-xs text-muted">
            {shapes.map((s) => (
              <li key={s}>• {t.exercise.shapes[s]}</li>
            ))}
            {inPlace && <li>• {t.exercise.inPlace}</li>}
          </ul>
        )}
        <div>
          <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-muted uppercase">{t.exercise.examples}</h3>
          <div className="space-y-1 rounded-lg bg-panel-2 p-2.5 font-mono text-xs break-all">
            {examples.map((x, i) => (
              <p key={i}>
                <span className="text-muted">{exercise.entry}(</span>
                {x.args.map((a) => show(a)).join(", ")}
                <span className="text-muted">) →</span> <span className="text-success">{show(x.expected)}</span>
              </p>
            ))}
          </div>
        </div>

        {/* Hints, one at a time, then a solution once you have tried. */}
        <div className="space-y-2 border-t pt-4">
          {exercise.hints.slice(0, hints).map((h, i) => (
            <motion.p key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2 text-sm">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-compare" /> <Inline text={l(h)} />
            </motion.p>
          ))}
          <div className="flex flex-wrap gap-2">
            {hints < exercise.hints.length && (
              <Button variant="outline" size="sm" onClick={() => setHints(hints + 1)}>
                <Lightbulb /> {hints === 0 ? t.exercise.hint : t.exercise.moreHint}
              </Button>
            )}
            <Button variant="ghost" size="sm" disabled={runs === 0 && !solved} onClick={() => setShowSolution(!showSolution)} title={runs === 0 && !solved ? t.exercise.lockedSolution : undefined}>
              {runs === 0 && !solved ? <Lock /> : showSolution ? <EyeOff /> : <Eye />}
              {showSolution ? t.exercise.hideSolution : t.exercise.solution}
            </Button>
          </div>
          {runs === 0 && !solved && <p className="text-xs text-muted">{t.exercise.lockedSolution}</p>}
          {showSolution && (
            <div>
              <pre className="overflow-x-auto rounded-lg border bg-panel-2 p-3 font-mono text-xs leading-5">{exercise.solution}</pre>
              <p className="mt-1.5 text-xs text-muted">{t.exercise.solutionNote}</p>
            </div>
          )}
        </div>
      </section>

      {/* The code and the verdict */}
      <section className="min-w-0 space-y-3">
        <div className="flex items-end justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">{t.exercise.editor}</h3>
          <span className="hidden text-[11px] text-muted sm:inline">{t.exercise.keys}</span>
        </div>
        <CodeEditor value={source} onChange={(v) => useDrafts.getState().save(exercise.id, v)} onRun={run} label={t.exercise.editor} className="max-h-[60vh]" />
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="lg" className="flex-1 sm:flex-none" onClick={run} disabled={running}>
            <Play /> {running ? t.exercise.running : t.exercise.run}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => {
              useDrafts.getState().discard(exercise.id);
              setResult(null);
            }}
          >
            <RotateCcw /> <span className="max-sm:sr-only">{t.exercise.reset}</span>
          </Button>
        </div>

        {result && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} aria-live="polite" className="space-y-2">
            {result.kind === "forbidden" && (
              <Notice tone="danger" icon={<Ban className="size-4" />}>
                <b>{t.exercise.forbidden}.</b> <Inline text={l(exercise.forbid![result.index]!.why)} />
              </Notice>
            )}
            {result.kind === "syntax" && <Notice tone="danger">{t.exercise.syntax(result.message)}</Notice>}
            {result.kind === "missing" && <Notice tone="danger">{t.exercise.missing(result.entry)}</Notice>}
            {result.kind === "timeout" && <Notice tone="danger">{t.exercise.timeout(TIME_LIMIT_MS / 1000)}</Notice>}
            {result.kind === "ran" && (
              <>
                <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border p-3", allPass ? "border-success/50 bg-success/10" : "border-compare/40 bg-compare/5")}>
                  <p className={cn("font-semibold", allPass ? "text-success" : "text-compare")}>{allPass ? t.exercise.allPass : t.exercise.score(passing, result.tests.length)}</p>
                  {allPass && earned && <span className="font-mono text-sm text-success">{t.exercise.xp(EXERCISE_XP)}</span>}
                  {allPass && (
                    <div className="flex w-full flex-wrap gap-2 pt-1 sm:ml-auto sm:w-auto sm:pt-0">
                      {next ? (
                        <Button variant="primary" size="sm" onClick={next}>
                          {t.exercise.next} <ArrowRight />
                        </Button>
                      ) : (
                        <Button asChild variant="primary" size="sm">
                          <Link href={`/lab/${slug}/`}>
                            {t.quiz.backToLab} <ArrowRight />
                          </Link>
                        </Button>
                      )}
                    </div>
                  )}
                </div>
                <ul className="space-y-1.5">
                  {result.tests.map((x, i) => (
                    <li key={i} className={cn("rounded-lg border bg-panel p-2.5 font-mono text-xs", !x.pass && "border-danger/40")}>
                      <p className="flex items-start gap-2 break-all">
                        {x.pass ? <Check className="mt-0.5 size-3.5 shrink-0 text-success" /> : <X className="mt-0.5 size-3.5 shrink-0 text-danger" />}
                        <span>{x.call}</span>
                      </p>
                      {!x.pass && (
                        <div className="mt-1.5 space-y-0.5 pl-5.5 break-all">
                          <p>
                            <span className="text-muted">{t.exercise.expected} </span>
                            <span className="text-success">{x.expected}</span>
                          </p>
                          <p>
                            <span className="text-muted">{t.exercise.got} </span>
                            <span className="text-danger">{x.error ?? x.got}</span>
                          </p>
                        </div>
                      )}
                      {x.logs.length > 0 && (
                        <div className="mt-1.5 ml-5.5 rounded bg-panel-2 p-1.5 text-muted">
                          {x.logs.map((line, j) => (
                            <p key={j} className="flex gap-1.5 break-all">
                              <Terminal className="mt-0.5 size-3 shrink-0" /> {line}
                            </p>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </motion.div>
        )}
      </section>
    </div>
  );
}

function Notice({ tone, icon, children }: { tone: "danger"; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className={cn("flex items-start gap-2 rounded-lg border p-3 text-sm", tone === "danger" && "border-danger/40 bg-danger/10 text-danger")}>
      {icon ?? <X className="mt-0.5 size-4 shrink-0" />}
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}
