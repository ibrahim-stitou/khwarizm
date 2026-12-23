"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BadgeCheck, BookOpen, CalendarClock, Check, CodeXml, Eye, GraduationCap, Lightbulb, Lock, RotateCcw, Square, Star, Target, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { AnyStructure, OpaqueState } from "@/engine/define";
import { LEVEL_XP, LEVELS, type Challenge, type Level } from "@/engine/types";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { daysUntil, isDue } from "@/lib/review";
import { chapterFor, chapterUrl } from "@/lib/course";
import { EXERCISE_XP, levelProgress, nextMission, QUIZ_XP } from "@/lib/xp";
import { useProgress } from "@/store/progress";
import { nextStructure } from "@/structures/registry";

const LEVEL_COLOR: Record<Level, string> = { 1: "text-success border-success/40", 2: "text-active border-active/40", 3: "text-compare border-compare/40" };

export function LevelBadge({ level }: { level: Level }) {
  const { t } = useI18n();
  return <span className={cn("rounded border px-1 text-[10px] font-semibold whitespace-nowrap", LEVEL_COLOR[level])}>{t.lab.levels[level - 1]}</span>;
}

/** The active mission, front and centre: goal, hint on demand, "Show me", and what comes next. */
export function MissionCard({
  structure,
  challenge,
  done,
  demoing,
  completed,
  onShowMe,
  onStop,
  onStart,
  onRetry,
  onLeave,
}: {
  structure: AnyStructure;
  challenge: Challenge<OpaqueState> | undefined;
  done: boolean;
  demoing: boolean;
  completed: Readonly<Record<string, string>>;
  onShowMe(): void;
  onStop(): void;
  onStart(id: string): void;
  onRetry(): void;
  /** Drop the mission and play freely. */
  onLeave(): void;
}) {
  const { t, l } = useI18n();
  const [hintFor, setHintFor] = useState<string | null>(null);
  const upcoming = nextMission(structure, completed);
  const after = nextStructure(structure.meta.slug);

  if (!challenge) {
    return (
      <section className="rounded-xl border border-dashed bg-panel/60 p-4">
        <h2 className="mb-1 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
          <Target className="size-3.5" /> <span className="normal-case tracking-normal text-fg md:hidden">{l(structure.meta.name)} ·</span> {t.lab.mission}
        </h2>
        {upcoming ? (
          <>
            <p className="text-sm text-muted">{t.lab.noMission}</p>
            <button onClick={() => onStart(upcoming.id)} className="mt-3 flex w-full items-center gap-2 rounded-lg border bg-panel-2 p-2.5 text-left text-sm transition hover:border-active/60">
              <span className="text-xs text-muted">{t.lab.nextUp}</span>
              <span className="flex-1 font-medium">{l(upcoming.title)}</span>
              <LevelBadge level={upcoming.level} />
              <ArrowRight className="size-4 text-active" />
            </button>
          </>
        ) : (
          <AllDone structure={structure} after={after} />
        )}
      </section>
    );
  }

  const showHint = hintFor === challenge.id;
  return (
    <motion.section
      key={challenge.id}
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("rounded-xl border p-3 sm:p-4", done ? "border-success/50 bg-success/5" : "border-active/50 bg-active/5")}
    >
      <div className="mb-1 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
        <Target className={cn("size-3.5", done ? "text-success" : "text-active")} />
        {/* Phones drop the structure's title card, so its name rides along here. */}
        <span className="normal-case tracking-normal text-fg md:hidden">{l(structure.meta.name)} ·</span>
        <span className={done ? "text-success" : "text-active"}>{done ? t.lab.missionDoneShort : t.lab.mission}</span>
        <span className="ml-auto flex items-center gap-1">
          <LevelBadge level={challenge.level} />
          <button
            onClick={onLeave}
            title={t.lab.freePlay}
            aria-label={t.lab.freePlay}
            className="-my-1 -mr-1 flex items-center gap-1 rounded-md px-1.5 py-1 font-medium normal-case tracking-normal text-muted transition hover:text-fg"
          >
            <X className="size-3.5" />
            <span className="hidden sm:inline">{t.lab.freePlay}</span>
          </button>
        </span>
      </div>
      <h3 className="font-semibold">{l(challenge.title)}</h3>
      <p className="mt-1 text-sm">{l(challenge.goal)}</p>

      <AnimatePresence>
        {showHint && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-2 flex gap-1.5 overflow-hidden text-xs text-compare">
            <Lightbulb className="size-3.5 shrink-0" /> {l(challenge.hint)}
          </motion.p>
        )}
      </AnimatePresence>
      {demoing && <p className="mt-2 animate-pulse text-xs text-active">{t.lab.demoRunning}</p>}

      <div className="mt-2.5 flex flex-wrap gap-2">
        {done ? (
          <>
            {upcoming ? (
              <Button size="sm" variant="primary" onClick={() => onStart(upcoming.id)}>
                {t.lab.nextMission} <ArrowRight />
              </Button>
            ) : (
              after && (
                <Button asChild size="sm" variant="primary">
                  <Link href={`/lab/${after.meta.slug}/`}>
                    {t.lab.nextStructure}: {l(after.meta.name)} <ArrowRight />
                  </Link>
                </Button>
              )
            )}
            <Button size="sm" variant="ghost" onClick={onRetry} aria-label={t.lab.reset}>
              <RotateCcw />
            </Button>
          </>
        ) : (
          <>
            {!showHint && (
              <Button size="sm" variant="outline" onClick={() => setHintFor(challenge.id)}>
                <Lightbulb /> {t.lab.showHint}
              </Button>
            )}
            {challenge.demo &&
              (demoing ? (
                <Button size="sm" variant="outline" onClick={onStop}>
                  <Square /> {t.lab.stop}
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={onShowMe}>
                  <Eye /> {t.lab.showMe}
                </Button>
              ))}
            <Button size="sm" variant="ghost" onClick={onRetry} aria-label={t.lab.reset} title={t.lab.reset}>
              <RotateCcw />
            </Button>
          </>
        )}
      </div>
    </motion.section>
  );
}

function AllDone({ structure, after }: { structure: AnyStructure; after: AnyStructure | undefined }) {
  const { t, l } = useI18n();
  const mastered = useProgress((s) => Boolean(s.completed[`quiz:${structure.meta.slug}`]));
  return (
    <div>
      <p className="text-sm text-success">{t.lab.allDone}</p>
      {/* Missions prove you can drive it; the quiz checks you can explain it. */}
      {!mastered && (
        <Button asChild size="sm" variant="primary" className="mt-3 mr-2">
          <Link href={`/lab/${structure.meta.slug}/quiz/`}>
            <GraduationCap /> {t.quiz.proveIt}: {t.quiz.take} <ArrowRight />
          </Link>
        </Button>
      )}
      {after && (
        <Button asChild size="sm" variant={mastered ? "primary" : "outline"} className="mt-3">
          <Link href={`/lab/${after.meta.slug}/`}>
            {t.lab.nextStructure}: {l(after.meta.name)} <ArrowRight />
          </Link>
        </Button>
      )}
    </div>
  );
}

/** Missions grouped by level, as tabs. Later levels are "soft locked": playable, but flagged. */
export function MissionBoard({
  structure,
  activeId,
  completed,
  onStart,
}: {
  structure: AnyStructure;
  activeId: string | null;
  completed: Readonly<Record<string, string>>;
  onStart(id: string): void;
}) {
  const { t, l } = useI18n();
  const progress = levelProgress(structure, completed);
  const active = structure.challenges.find((c) => c.id === activeId);
  const [picked, setPicked] = useState<Level | null>(null);
  const level: Level = picked ?? active?.level ?? nextMission(structure, completed)?.level ?? 1;
  const prev = progress[level - 2];
  const locked = level > 1 && prev !== undefined && !prev.star;
  const missions = structure.challenges.filter((c) => c.level === level);

  return (
    <section className="rounded-xl border bg-panel p-4">
      <h2 className="mb-3 flex items-center justify-between text-xs font-semibold tracking-wide text-muted uppercase">
        <span>{t.lab.missions}</span>
        <span className="flex gap-0.5">
          {progress.map((p) => (
            <Star key={p.level} className={cn("size-3.5", p.star ? "fill-compare text-compare" : "text-muted/50")} />
          ))}
        </span>
      </h2>

      <div role="tablist" className="mb-3 grid grid-cols-3 gap-1 rounded-lg bg-panel-2 p-1">
        {LEVELS.map((lv) => {
          const p = progress[lv - 1];
          return (
            <button
              key={lv}
              role="tab"
              aria-selected={lv === level}
              onClick={() => setPicked(lv)}
              className={cn("rounded-md px-1 py-1.5 text-xs transition", lv === level ? "bg-panel font-semibold shadow" : "text-muted hover:text-fg")}
            >
              <div>{t.lab.levels[lv - 1]}</div>
              <div className="font-mono text-[10px] opacity-70">
                {p?.done ?? 0}/{p?.total ?? 0}
              </div>
            </button>
          );
        })}
      </div>
      <p className="mb-3 text-xs text-muted">{t.lab.levelBlurbs[level - 1]}</p>
      {locked && (
        <p className="mb-3 flex items-center gap-1.5 rounded-md border border-dashed px-2 py-1.5 text-xs text-muted">
          <Lock className="size-3" /> {t.lab.recommended}
        </p>
      )}

      <ul className="space-y-2">
        {missions.map((c) => {
          const done = Boolean(completed[c.id]);
          const isActive = c.id === activeId;
          return (
            <li key={c.id}>
              <button
                onClick={() => onStart(c.id)}
                className={cn(
                  "flex w-full items-start gap-2 rounded-lg border p-2.5 text-left transition hover:border-active/60",
                  isActive && "border-active/60 bg-active/5",
                  locked && !done && "opacity-60",
                )}
              >
                <span className={cn("mt-0.5 flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full border px-1 font-mono text-[10px]", done ? "border-success bg-success/15 text-success" : "text-muted")}>
                  {done ? <Check className="size-3" /> : `+${LEVEL_XP[c.level]}`}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{l(c.title)}</span>
                  <span className="block text-xs text-muted">{l(c.goal)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <QuizLink structure={structure} />
      <CodeLink structure={structure} />
      <CourseLink slug={structure.meta.slug} />
    </section>
  );
}

/** "Write the code": implementing it yourself is the final proof. */
function CodeLink({ structure }: { structure: AnyStructure }) {
  const { t } = useI18n();
  const completed = useProgress((s) => s.completed);
  const total = structure.exercises.length;
  const done = structure.exercises.filter((e) => completed[`code:${e.id}`]).length;
  const all = done === total;
  return (
    <Link
      href={`/lab/${structure.meta.slug}/code/`}
      className={cn(
        "mt-2 flex w-full items-center gap-2 rounded-lg border border-dashed p-2.5 text-sm transition hover:border-active/60",
        all && "border-solid border-success/40",
      )}
    >
      {all ? <BadgeCheck className="size-4 text-success" /> : <CodeXml className="size-4 text-active" />}
      <span className="flex-1 font-medium">{t.exercise.take}</span>
      <span className="font-mono text-[10px] text-muted">{done > 0 ? t.exercise.progress(done, total) : `+${EXERCISE_XP * total}`}</span>
      <ArrowRight className="size-4 text-muted" />
    </Link>
  );
}

/** The matching chapter of the PDF course, opened at its page. */
function CourseLink({ slug }: { slug: string }) {
  const { t, locale } = useI18n();
  const chapter = chapterFor(slug);
  if (!chapter) return null;
  return (
    <a
      href={chapterUrl(chapter.page, locale)}
      target="_blank"
      rel="noreferrer"
      className="mt-2 flex w-full items-center gap-2 rounded-lg border border-dashed p-2.5 text-sm transition hover:border-active/60"
    >
      <BookOpen className="size-4 text-active" />
      <span className="flex-1 font-medium">{t.course.fromLab(chapter.n)}</span>
      <span className="font-mono text-[10px] text-muted">{t.course.pdf}</span>
      <ArrowRight className="size-4 text-muted" />
    </a>
  );
}

/** The mastery quiz, and later its spaced reviews: always one tap away from the missions. */
function QuizLink({ structure }: { structure: AnyStructure }) {
  const { t } = useI18n();
  const slug = structure.meta.slug;
  const card = useProgress((s) => s.review[slug]);
  const [now] = useState(() => new Date());
  const due = card ? isDue(card, now) : false;
  return (
    <Link
      href={`/lab/${slug}/quiz/`}
      className={cn(
        "mt-3 flex w-full items-center gap-2 rounded-lg border border-dashed p-2.5 text-sm transition hover:border-active/60",
        due && "border-solid border-compare/60 bg-compare/5",
        card && !due && "border-solid border-success/40",
      )}
    >
      {!card ? (
        <GraduationCap className="size-4 text-active" />
      ) : due ? (
        <CalendarClock className="size-4 text-compare" />
      ) : (
        <BadgeCheck className="size-4 text-success" />
      )}
      <span className="flex-1 font-medium">{!card ? t.quiz.take : due ? t.quiz.due : t.quiz.mastered}</span>
      <span className="font-mono text-[10px] text-muted">{!card ? `+${QUIZ_XP}` : due ? "" : t.quiz.reviewIn(daysUntil(card, now))}</span>
      <ArrowRight className="size-4 text-muted" />
    </Link>
  );
}
