"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { mergeProgress, type ProgressData } from "@/lib/progressFile";
import { ROUNDS, type DailyResult } from "@/lib/daily";
import { schedule, type ReviewCard } from "@/lib/review";

interface ProgressState {
  /** challengeId (or "quiz:slug", "code:exercise", "pick:scenario") → ISO date of completion */
  completed: Record<string, string>;
  /** slug → number of operations played (a cheap "mastery" signal) */
  practice: Record<string, number>;
  predictions: { right: number; total: number };
  /** slug → spaced-review card, created when the mastery quiz is first passed. */
  review: Record<string, ReviewCard>;
  /** Local day → daily challenge result, one character per round ("1" right, "0" wrong). */
  daily: Record<string, DailyResult>;
  complete(challengeId: string): boolean;
  /** For checklists, which can also be unticked. */
  toggle(id: string): void;
  practise(slug: string): void;
  recordPrediction(correct: boolean): void;
  /** A finished quiz: marks the structure mastered on first pass and reschedules its review. */
  recordQuiz(slug: string, passed: boolean, now?: Date): void;
  /** Merge an imported file into the current progress. */
  /** Records the answer to round `round` of `day`. One try per round: a second answer is ignored. */
  answerDaily(day: string, round: number, right: boolean): boolean;
  absorb(data: ProgressData): void;
  reset(): void;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      completed: {},
      practice: {},
      predictions: { right: 0, total: 0 },
      review: {},
      daily: {},
      /** Returns true the first time a challenge is completed (to trigger confetti once). */
      complete(challengeId) {
        if (get().completed[challengeId]) return false;
        set((s) => ({ completed: { ...s.completed, [challengeId]: new Date().toISOString() } }));
        return true;
      },
      toggle: (id) =>
        set((s) => {
          const completed = { ...s.completed };
          if (completed[id]) delete completed[id];
          else completed[id] = new Date().toISOString();
          return { completed };
        }),
      practise: (slug) => set((s) => ({ practice: { ...s.practice, [slug]: (s.practice[slug] ?? 0) + 1 } })),
      recordPrediction: (correct) =>
        set((s) => ({ predictions: { right: s.predictions.right + (correct ? 1 : 0), total: s.predictions.total + 1 } })),
      recordQuiz(slug, passed, now = new Date()) {
        if (passed) get().complete(`quiz:${slug}`);
        const card = schedule(get().review[slug], passed, now);
        if (card) set((s) => ({ review: { ...s.review, [slug]: card } }));
      },
      answerDaily(day, round, right) {
        const so = get().daily[day] ?? "";
        if (so.length !== round || round >= ROUNDS.length) return false;
        set((s) => ({ daily: { ...s.daily, [day]: so + (right ? "1" : "0") } }));
        return true;
      },
      absorb: (data) => set((s) => mergeProgress(progressSnapshot(s), data)),
      reset: () => set({ completed: {}, practice: {}, predictions: { right: 0, total: 0 }, review: {}, daily: {} }),
    }),
    {
      name: "structuraflow:progress",
      // Still version 1: `review` and `daily` are purely additive, and the default merge keeps them {} for older saves.
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);

/** Everything the progress file holds, read from the live store. */
export function progressSnapshot(state: ProgressData = useProgress.getState()): ProgressData {
  const { completed, practice, predictions, review, daily } = state;
  return { completed, practice, predictions, review, daily };
}
