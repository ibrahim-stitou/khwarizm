import { LEVEL_XP, LEVELS, type Level, type LocalizedText } from "@/engine/types";
import type { AnyStructure } from "@/engine/define";
import { CHAPTERS, COURSE_PROBLEMS, readId, solveId } from "./course";
import { dailyXp } from "./daily";
import type { ProgressData } from "./progressFile";
import { SCENARIOS } from "./scenarios";

/** XP for a correct prediction: small, but it adds up and rewards thinking first. */
export const PREDICTION_XP = 2;
/** Passing a structure's mastery quiz the first time. */
export const QUIZ_XP = 30;
/** Each spaced review passed on time. */
export const REVIEW_XP = 5;
/** A "which structure?" problem solved on the first try. */
export const PICK_XP = 5;
/** A "write the code" exercise whose tests all pass. */
export const EXERCISE_XP = 40;
/** A course chapter read to the end. */
export const CHAPTER_XP = 10;
/** A course problem whose program prints the right answer. */
export const SOLVE_XP = 20;

export interface Rank {
  readonly min: number;
  readonly name: LocalizedText;
  readonly emoji: string;
}

export const RANKS: readonly Rank[] = [
  { min: 0, name: { en: "Novice", fr: "Novice" }, emoji: "🌱" },
  { min: 60, name: { en: "Apprentice", fr: "Apprenti·e" }, emoji: "🔧" },
  { min: 250, name: { en: "Engineer", fr: "Ingénieur·e" }, emoji: "⚙️" },
  { min: 700, name: { en: "Architect", fr: "Architecte" }, emoji: "🏛️" },
  { min: 1300, name: { en: "Legend", fr: "Légende" }, emoji: "🌌" },
];

export function xpOf(structures: readonly AnyStructure[], p: Pick<ProgressData, "completed" | "predictions" | "review" | "daily">): number {
  let xp = p.predictions.right * PREDICTION_XP;
  for (const s of structures) {
    for (const c of s.challenges) if (p.completed[c.id]) xp += LEVEL_XP[c.level];
    if (p.completed[`quiz:${s.meta.slug}`]) xp += QUIZ_XP;
    for (const e of s.exercises) if (p.completed[`code:${e.id}`]) xp += EXERCISE_XP;
  }
  for (const card of Object.values(p.review)) xp += card.passes * REVIEW_XP;
  for (const s of SCENARIOS) if (p.completed[`pick:${s.id}`]) xp += PICK_XP;
  for (const ch of CHAPTERS) if (p.completed[readId(ch.n)]) xp += CHAPTER_XP;
  for (let n = 1; n <= COURSE_PROBLEMS; n++) if (p.completed[solveId(n)]) xp += SOLVE_XP;
  for (const result of Object.values(p.daily)) xp += dailyXp(result);
  return xp;
}

export function rankOf(xp: number): { rank: Rank; next: Rank | null; progress: number } {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1]!.min) i++;
  const rank = RANKS[i]!;
  const next = RANKS[i + 1] ?? null;
  return { rank, next, progress: next ? (xp - rank.min) / (next.min - rank.min) : 1 };
}

/** Per level: how many missions are done. A level counts as a star when all its missions are done. */
export function levelProgress(structure: AnyStructure, completed: Readonly<Record<string, string>>) {
  return LEVELS.map((level: Level) => {
    const missions = structure.challenges.filter((c) => c.level === level);
    const done = missions.filter((c) => completed[c.id]).length;
    return { level, done, total: missions.length, star: missions.length > 0 && done === missions.length };
  });
}

/** First mission not yet completed, following the level order. */
export function nextMission(structure: AnyStructure, completed: Readonly<Record<string, string>>) {
  return [...structure.challenges].sort((a, b) => a.level - b.level).find((c) => !completed[c.id]);
}
