"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CodeLang, Locale, ViewMode } from "@/engine/types";

export type Theme = "dark" | "light";

interface PreferencesState {
  locale: Locale;
  theme: Theme;
  mode: ViewMode;
  codeLang: CodeLang;
  /** Pause on prediction checkpoints and quiz the learner. */
  predict: boolean;
  speed: number;
  setLocale(locale: Locale): void;
  setTheme(theme: Theme): void;
  setMode(mode: ViewMode): void;
  setCodeLang(lang: CodeLang): void;
  setPredict(on: boolean): void;
  setSpeed(speed: number): void;
}

export const SPEEDS = [0.5, 1, 1.5, 2, 4] as const;

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      locale: "en",
      theme: "dark",
      // Newcomers start with the everyday picture; the engineer view is one tap away.
      mode: "analogy",
      codeLang: "pseudo",
      predict: true,
      speed: 1,
      setLocale: (locale) => set({ locale }),
      setTheme: (theme) => set({ theme }),
      setMode: (mode) => set({ mode }),
      setCodeLang: (codeLang) => set({ codeLang }),
      setPredict: (predict) => set({ predict }),
      setSpeed: (speed) => set({ speed }),
    }),
    {
      name: "structuraflow:prefs",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Rehydrated manually after mount (see Providers) so static HTML and the
      // first client render agree.
      skipHydration: true,
    },
  ),
);
