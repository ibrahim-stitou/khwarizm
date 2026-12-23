"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface DraftsState {
  /** exercise id → the learner's code, kept between visits. */
  code: Record<string, string>;
  save(id: string, source: string): void;
  discard(id: string): void;
}

export const useDrafts = create<DraftsState>()(
  persist(
    (set) => ({
      code: {},
      save: (id, source) => set((s) => ({ code: { ...s.code, [id]: source } })),
      discard: (id) =>
        set((s) => {
          const code = { ...s.code };
          delete code[id];
          return { code };
        }),
    }),
    { name: "khwarizm:drafts", version: 1, storage: createJSONStorage(() => localStorage), skipHydration: true },
  ),
);
