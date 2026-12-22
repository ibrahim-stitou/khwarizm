import type { QuizQuestion } from "@/engine/types";

/**
 * Spaced review, Leitner style. Passing a structure's mastery quiz puts it in box 1.
 * Each review passed on time moves it up a box, so the next one comes later; a
 * failed review sends it back to box 1. Forgetting is what makes memory stick, so
 * we ask again right when it starts to fade.
 */
export interface ReviewCard {
  /** 1 → 5 */
  readonly box: number;
  /** Local calendar day the review is due, YYYY-MM-DD. */
  readonly due: string;
  /** Reviews passed on time (they earn XP). */
  readonly passes: number;
}

/** Days until the next review, for boxes 1 to 5. */
export const INTERVALS = [1, 3, 7, 14, 30] as const;

/** A mastery quiz is passed at 80%; a review (3 questions) at 2 out of 3. */
export const QUIZ_PASS = 0.8;
export const REVIEW_SIZE = 3;
export const REVIEW_PASS = 2 / 3;

/** Local calendar day, so "due today" flips at midnight where the learner lives. */
export function day(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export const isDue = (card: ReviewCard, now: Date): boolean => card.due <= day(now);

/** Whole days from today until the card is due (0 or less = due). */
export function daysUntil(card: ReviewCard, now: Date): number {
  const [y, m, d] = card.due.split("-").map(Number);
  const due = new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}

/** The card after one attempt. Early reviews are practice: they never move a card. */
export function schedule(card: ReviewCard | undefined, passed: boolean, now: Date): ReviewCard | undefined {
  if (!card) return passed ? { box: 1, due: day(addDays(now, INTERVALS[0])), passes: 0 } : undefined;
  if (!isDue(card, now)) return card;
  if (!passed) return { box: 1, due: day(addDays(now, INTERVALS[0])), passes: card.passes };
  const box = Math.min(card.box + 1, INTERVALS.length);
  return { box, due: day(addDays(now, INTERVALS[box - 1] ?? 30)), passes: card.passes + 1 };
}

/** Structures to review today, most overdue first. */
export function dueToday(review: Readonly<Record<string, ReviewCard>>, now: Date): string[] {
  return Object.entries(review)
    .filter(([, c]) => isDue(c, now))
    .sort((a, b) => a[1].due.localeCompare(b[1].due))
    .map(([slug]) => slug);
}

/** Fisher-Yates on a copy. `random` is injectable for tests. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export interface DealtQuestion {
  readonly question: QuizQuestion;
  /** Original choice indexes, in display order. */
  readonly order: readonly number[];
}

/** Picks the questions (all of them, or a few for a review) and shuffles their choices. */
export function deal(pool: readonly QuizQuestion[], count: number, random: () => number = Math.random): DealtQuestion[] {
  return shuffle(pool, random)
    .slice(0, count)
    .map((question) => ({ question, order: shuffle(question.choices.map((_, i) => i), random) }));
}
