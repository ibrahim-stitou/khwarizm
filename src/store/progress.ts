"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { mergeProgress, type ProgressData } from "@/lib/progressFile";
import { schedule, type ReviewCard } from "@/lib/review";

interface ProgressState {
  /** challengeId (or "quiz:slug", "code:exercise", "pick:scenario") → ISO date of completion */
  completed: Record<string, string>;
  /** slug → number of operations played (a cheap "mastery" signal) */
  practice: Record<string, number>;
  predictions: { right: number; total: number };
  /** slug → spaced-review card, created when the mastery quiz is first passed. */
  review: Record<string, ReviewCard>;
  complete(challengeId: string): boolean;
  practise(slug: string): void;
  recordPrediction(correct: boolean): void;
  /** A finished quiz: marks the structure mastered on first pass and reschedules its review. */
  recordQuiz(slug: string, passed: boolean, now?: Date): void;
  /** Merge an imported file into the current progress. */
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
      /** Returns true the first time a challenge is completed (to trigger confetti once). */
      complete(challengeId) {
        if (get().completed[challengeId]) return false;
        set((s) => ({ completed: { ...s.completed, [challengeId]: new Date().toISOString() } }));
        return true;
      },
      practise: (slug) => set((s) => ({ practice: { ...s.practice, [slug]: (s.practice[slug] ?? 0) + 1 } })),
      recordPrediction: (correct) =>
        set((s) => ({ predictions: { right: s.predictions.right + (correct ? 1 : 0), total: s.predictions.total + 1 } })),
      recordQuiz(slug, passed, now = new Date()) {
        if (passed) get().complete(`quiz:${slug}`);
        const card = schedule(get().review[slug], passed, now);
        if (card) set((s) => ({ review: { ...s.review, [slug]: card } }));
      },
      absorb: (data) =>
        set((s) => mergeProgress({ completed: s.completed, practice: s.practice, predictions: s.predictions, review: s.review }, data)),
      reset: () => set({ completed: {}, practice: {}, predictions: { right: 0, total: 0 }, review: {} }),
    }),
    {
      name: "structuraflow:progress",
      // Still version 1: `review` is purely additive, and the default merge keeps it {} for older saves.
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);

/** Everything the progress file holds, read from the live store. */
export function progressSnapshot(): ProgressData {
  const { completed, practice, predictions, review } = useProgress.getState();
  return { completed, practice, predictions, review };
}
