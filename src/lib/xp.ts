import { LEVEL_XP, LEVELS, type Level, type LocalizedText } from "@/engine/types";
import type { AnyStructure } from "@/engine/define";

/** XP for a correct prediction: small, but it adds up and rewards thinking first. */
export const PREDICTION_XP = 2;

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

export function xpOf(structures: readonly AnyStructure[], completed: Readonly<Record<string, string>>, predictionsRight: number): number {
  let xp = predictionsRight * PREDICTION_XP;
  for (const s of structures) for (const c of s.challenges) if (completed[c.id]) xp += LEVEL_XP[c.level];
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
