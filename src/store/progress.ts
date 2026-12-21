"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { mergeProgress, type ProgressData } from "@/lib/progressFile";

interface ProgressState {
  /** challengeId → ISO date of completion */
  completed: Record<string, string>;
  /** slug → number of operations played (a cheap "mastery" signal) */
  practice: Record<string, number>;
  predictions: { right: number; total: number };
  complete(challengeId: string): boolean;
  practise(slug: string): void;
  recordPrediction(correct: boolean): void;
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
      /** Returns true the first time a challenge is completed (to trigger confetti once). */
      complete(challengeId) {
        if (get().completed[challengeId]) return false;
        set((s) => ({ completed: { ...s.completed, [challengeId]: new Date().toISOString() } }));
        return true;
      },
      practise: (slug) => set((s) => ({ practice: { ...s.practice, [slug]: (s.practice[slug] ?? 0) + 1 } })),
      recordPrediction: (correct) =>
        set((s) => ({ predictions: { right: s.predictions.right + (correct ? 1 : 0), total: s.predictions.total + 1 } })),
      absorb: (data) => set((s) => mergeProgress({ completed: s.completed, practice: s.practice, predictions: s.predictions }, data)),
      reset: () => set({ completed: {}, practice: {}, predictions: { right: 0, total: 0 } }),
    }),
    {
      name: "structuraflow:progress",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);
