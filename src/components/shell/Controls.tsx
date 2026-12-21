"use client";

import { Brain, Languages, Moon, Sparkles, Sun, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LOCALES } from "@/engine/types";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/store/preferences";

export function LocaleSwitch() {
  const { t, locale } = useI18n();
  const setLocale = usePreferences((s) => s.setLocale);
  return (
    <div className="flex items-center rounded-lg border bg-panel p-0.5" role="group" aria-label={t.nav.language}>
      <Languages className="mx-1.5 hidden size-3.5 text-muted sm:block" />
      {LOCALES.map((l) => (
        <button
          key={l}
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          className={cn("rounded-md px-1.5 py-1 text-xs font-semibold uppercase text-muted transition sm:px-2", locale === l && "bg-panel-2 text-fg")}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function ThemeToggle() {
  const { t } = useI18n();
  const theme = usePreferences((s) => s.theme);
  const setTheme = usePreferences((s) => s.setTheme);
  return (
    <Button variant="ghost" size="icon-sm" aria-label={t.nav.theme} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
}

/** "Explain like I'm 5" vs "Engineer" lens. Phones: one labelled button that flips it. */
export function ModeToggle() {
  const { t } = useI18n();
  const mode = usePreferences((s) => s.mode);
  const setMode = usePreferences((s) => s.setMode);
  const Current = mode === "analogy" ? Sparkles : Wrench;
  return (
    <>
    <button
      onClick={() => setMode(mode === "analogy" ? "engineer" : "analogy")}
      title={`${t.modes.analogy} / ${t.modes.engineer}`}
      className="flex shrink-0 items-center gap-1.5 rounded-lg border bg-panel px-2 py-1.5 text-xs font-medium text-fg sm:hidden"
    >
      <Current className="size-3.5 text-compare" aria-hidden />
      {mode === "analogy" ? t.modes.analogy : t.modes.engineer}
    </button>
    <div className="hidden items-center rounded-lg border bg-panel p-0.5 sm:flex">
      {(
        [
          ["analogy", Sparkles, t.modes.analogy],
          ["engineer", Wrench, t.modes.engineer],
        ] as const
      ).map(([value, Icon, label]) => (
        <button
          key={value}
          onClick={() => setMode(value)}
          aria-pressed={mode === value}
          title={label}
          className={cn(
            "flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-muted transition sm:px-2.5 sm:py-1",
            mode === value && "bg-panel-2 text-fg",
          )}
        >
          <Icon className="size-3.5" aria-hidden /> <span className="sr-only md:not-sr-only">{label}</span>
        </button>
      ))}
    </div>
    </>
  );
}

export function PredictToggle() {
  const { t } = useI18n();
  const predict = usePreferences((s) => s.predict);
  const setPredict = usePreferences((s) => s.setPredict);
  return (
    <button
      onClick={() => setPredict(!predict)}
      aria-pressed={predict}
      title={t.modes.predict}
      className={cn(
        "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
        predict ? "border-active/50 bg-active/10 text-active" : "bg-panel text-muted",
      )}
    >
      <Brain className="size-3.5" aria-hidden /> <span className="sr-only xl:not-sr-only">{t.modes.predict}</span>
    </button>
  );
}
