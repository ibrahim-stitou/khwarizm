import type { QuizQuestion } from "@/engine/types";
import { shuffle } from "./review";
import type { Scenario } from "./scenarios";
import { TRACE_KINDS, tracePuzzle, type Random, type TracePuzzle } from "./trace";

/**
 * The daily challenge: three short rounds, the same for everyone on a given day,
 * chosen from the date alone (no server). One try per round. Doing it every day
 * builds a streak, because a little practice every day beats a lot once a month.
 */
export const ROUNDS = ["concept", "choose", "trace"] as const;
export type RoundKind = (typeof ROUNDS)[number];

/** Challenge #1 was published on this day. */
export const DAILY_EPOCH = "2026-12-23";
/** XP per right answer, plus a bonus for a perfect day. */
export const DAILY_XP = 5;
export const PERFECT_XP = 5;
/** Streak lengths worth a celebration. */
export const MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365] as const;

export const SITE = "https://khwarizm-one.vercel.app";

/** One character per round answered: "1" right, "0" wrong. "10" = two rounds done. */
export type DailyResult = string;
export const RESULT = /^[01]{1,3}$/;

export const isFinished = (result: DailyResult | undefined): boolean => (result?.length ?? 0) >= ROUNDS.length;
export const scoreOf = (result: DailyResult | undefined): number => [...(result ?? "")].filter((c) => c === "1").length;

export function dailyXp(result: DailyResult | undefined): number {
  const score = scoreOf(result);
  return score * DAILY_XP + (score === ROUNDS.length ? PERFECT_XP : 0);
}

/** Days as YYYY-MM-DD, counted in UTC so daylight saving never skips or doubles one. */
const toUtc = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1);
};
export function shiftDay(day: string, delta: number): string {
  return new Date(toUtc(day) + delta * 86_400_000).toISOString().slice(0, 10);
}
export const daysBetween = (from: string, to: string): number => Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
export const dailyNumber = (day: string): number => daysBetween(DAILY_EPOCH, day) + 1;

/** Milliseconds until the local midnight, when the next challenge opens. */
export function untilTomorrow(now: Date): number {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return midnight.getTime() - now.getTime();
}

/** A tiny seeded generator (mulberry32) fed by a string hash (FNV-1a). */
export function seeded(seed: string): Random {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The n-th item of a pool, walking a fresh shuffle each cycle: no repeat until
 * every item has been seen once.
 */
export function rotate<T>(pool: readonly T[], n: number, salt: string): T {
  if (pool.length === 0) throw new Error("empty pool");
  const cycle = Math.floor(n / pool.length);
  const order = shuffle(pool, seeded(`${salt}:${cycle}`));
  return order[n % pool.length]!;
}

export interface ConceptRound {
  readonly kind: "concept";
  readonly slug: string;
  readonly question: QuizQuestion;
  /** Original choice indexes, in display order. */
  readonly order: readonly number[];
}
export interface ChooseRound {
  readonly kind: "choose";
  readonly scenario: Scenario;
  readonly options: readonly string[];
}
export interface TraceRound {
  readonly kind: "trace";
  readonly puzzle: TracePuzzle;
}
export type Round = ConceptRound | ChooseRound | TraceRound;

export interface Daily {
  readonly day: string;
  readonly number: number;
  readonly rounds: readonly [ConceptRound, ChooseRound, TraceRound];
}

export interface DailyPools {
  readonly questions: readonly { readonly slug: string; readonly question: QuizQuestion }[];
  readonly scenarios: readonly Scenario[];
}

export function buildDaily(day: string, pools: DailyPools): Daily {
  const n = Math.max(0, daysBetween(DAILY_EPOCH, day));
  const concept = rotate(pools.questions, n, "concept");
  const scenario = rotate(pools.scenarios, n, "choose");
  const kind = rotate(TRACE_KINDS, n, "trace");
  return {
    day,
    number: n + 1,
    rounds: [
      {
        kind: "concept",
        slug: concept.slug,
        question: concept.question,
        order: shuffle(
          concept.question.choices.map((_, i) => i),
          seeded(`${day}:concept`),
        ),
      },
      { kind: "choose", scenario, options: shuffle(scenario.options, seeded(`${day}:choose`)) },
      { kind: "trace", puzzle: tracePuzzle(kind, seeded(`${day}:trace`)) },
    ],
  };
}

/** The right answer of a round, as the index shown on screen (or the slug, to pick a structure). */
export function isRight(round: Round, picked: number | string): boolean {
  if (round.kind === "concept") return round.order[picked as number] === round.question.answer;
  if (round.kind === "choose") return picked === round.scenario.answer;
  return picked === round.puzzle.answer;
}

export interface Streak {
  /** Consecutive days finished, ending today, or yesterday if today is still open. */
  readonly current: number;
  readonly best: number;
  readonly doneToday: boolean;
  /** A streak that ends unless today's challenge gets done. */
  readonly atRisk: boolean;
}

export function streakOf(daily: Readonly<Record<string, DailyResult>>, today: string): Streak {
  const done = (day: string) => isFinished(daily[day]);
  const doneToday = done(today);
  let current = 0;
  for (let d = doneToday ? today : shiftDay(today, -1); done(d); d = shiftDay(d, -1)) current++;

  let best = current;
  let run = 0;
  let previous: string | null = null;
  for (const day of Object.keys(daily).filter(done).sort()) {
    run = previous && daysBetween(previous, day) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return { current, best, doneToday, atRisk: !doneToday && current > 0 };
}

const ICONS: Record<RoundKind, string> = { concept: "🧠", choose: "🧭", trace: "🔍" };

/** The spoiler-free result card, Wordle style. */
export function shareText(daily: Daily, result: DailyResult, streak: number, title: string): string {
  const grid = ROUNDS.map((kind, i) => `${ICONS[kind]}${result[i] === "1" ? "🟩" : result[i] === "0" ? "🟥" : "⬜"}`).join(" ");
  const fire = streak > 1 ? ` · 🔥 ${streak}` : "";
  return `${title} #${daily.number} · ${scoreOf(result)}/${ROUNDS.length}${fire}\n${grid}\n${SITE}/daily/`;
}
