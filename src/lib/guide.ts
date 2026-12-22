import type { AnyStructure, OpaqueState } from "@/engine/define";
import type { Challenge, OpArg, OpRecord } from "@/engine/types";
import { STRUCTURES } from "@/structures/registry";
import { levelProgress, nextMission } from "./xp";

export interface Suggestion {
  readonly op: string;
  readonly arg: OpArg;
}

/**
 * For a beginner mission: the next action of its demo that the learner has not
 * done yet. The demo is matched as a subsequence of what they did, so detours
 * are allowed and a wrong value simply keeps the same suggestion. Missions from
 * level 2 up are about thinking, so they get no suggestion (only the hint).
 */
export function nextDemoStep(challenge: Challenge<OpaqueState> | undefined, history: readonly OpRecord[]): Suggestion | null {
  if (!challenge?.demo || challenge.level !== 1) return null;
  let i = 0;
  for (const h of history) {
    const want = challenge.demo[i];
    if (want && h.op === want.op && (want.arg === null || h.arg === want.arg)) i++;
  }
  return challenge.demo[i] ?? null;
}

/**
 * Where a learner should go next: back to the structure of their latest mission if it
 * is not mastered yet, otherwise the first structure on the path that is not.
 */
export function resumePoint(completed: Readonly<Record<string, string>>): { structure: AnyStructure; href: string; started: boolean } | null {
  const mastered = (s: AnyStructure) => levelProgress(s, completed).every((p) => p.star);
  // Only missions say where the learner is on the path (quizzes and exercises do not).
  const missions = new Set(STRUCTURES.flatMap((s) => s.challenges.map((c) => c.id)));
  const latest = Object.entries(completed)
    .filter(([id]) => missions.has(id))
    .sort((a, b) => b[1].localeCompare(a[1]))[0]?.[0];
  const current = STRUCTURES.find((s) => s.challenges.some((c) => c.id === latest));
  const structure = current && !mastered(current) ? current : STRUCTURES.find((s) => !mastered(s));
  if (!structure) return null;
  const mission = nextMission(structure, completed);
  const started = Object.keys(completed).length > 0;
  return { structure, href: `/lab/${structure.meta.slug}/${mission ? `?challenge=${mission.id}` : ""}`, started };
}
