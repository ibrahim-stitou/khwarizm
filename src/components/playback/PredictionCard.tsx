"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Brain, Check, X } from "lucide-react";
import type { LocalizedText } from "@/engine/types";
import { Button } from "@/components/ui/button";
import { formatMsg, useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { usePlayback } from "@/store/playback";
import { usePreferences } from "@/store/preferences";
import { useProgress } from "@/store/progress";

/** "What happens next?" checkpoint. Shown over the canvas when predict mode is on. */
export function PredictionCard({ messages }: { messages: Readonly<Record<string, LocalizedText>> }) {
  const { t, locale } = useI18n();
  const predict = usePreferences((s) => s.predict);
  const index = usePlayback((s) => s.index);
  const step = usePlayback((s) => s.steps[s.index]);
  const chosen = usePlayback((s) => s.answers[s.index]);
  const p = predict ? step?.prediction : undefined;

  const choose = (i: number) => {
    if (!p || chosen !== undefined) return;
    usePlayback.getState().answer(index, i);
    useProgress.getState().recordPrediction(i === p.answer);
  };

  return (
    <AnimatePresence>
      {p && (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8 }}
          className="z-10 mx-2 mb-2 rounded-2xl border border-active/40 bg-panel/95 p-3 shadow-2xl backdrop-blur sm:mx-3 sm:p-4 xl:absolute xl:inset-x-3 xl:top-3 xl:mx-auto xl:mb-0 xl:max-w-md"
        >
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-active uppercase">
            <Brain className="size-4" /> {t.predict.title}
          </div>
          <p className="mb-3 font-medium">{formatMsg(p.question, messages, locale)}</p>
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(p.choices.length, 2), 4)}, minmax(0, 1fr))` }}>
            {p.choices.map((c, i) => {
              const state = chosen === undefined ? "open" : i === p.answer ? "right" : i === chosen ? "wrong" : "dim";
              return (
                <button
                  key={c}
                  onClick={() => choose(i)}
                  disabled={chosen !== undefined}
                  className={cn(
                    "min-h-11 truncate rounded-xl border px-2 py-2 font-mono text-base font-semibold transition sm:px-3 sm:text-lg",
                    state === "open" && "hover:border-active hover:bg-active/10",
                    state === "right" && "border-success bg-success/15 text-success",
                    state === "wrong" && "border-danger bg-danger/15 text-danger",
                    state === "dim" && "opacity-40",
                  )}
                >
                  {c}
                </button>
              );
            })}
          </div>
          {chosen !== undefined && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 flex items-center justify-between gap-3">
              <p className="flex items-start gap-2 text-sm text-muted">
                {chosen === p.answer ? <Check className="mt-0.5 size-4 shrink-0 text-success" /> : <X className="mt-0.5 size-4 shrink-0 text-danger" />}
                <span>
                  <b className="text-fg">{chosen === p.answer ? t.predict.correct : t.predict.wrong}</b>{" "}
                  {p.explain ? formatMsg(p.explain, messages, locale) : ""}
                </span>
              </p>
              <Button size="sm" variant="primary" onClick={() => usePlayback.getState().play()}>
                {t.predict.continue}
              </Button>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
