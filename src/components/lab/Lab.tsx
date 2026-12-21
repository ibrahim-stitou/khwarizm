"use client";

import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Lightbulb, RotateCcw, Share2, Shuffle, Trophy } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { StructureCanvas } from "@/components/canvas/StructureCanvas";
import { CodeTracer } from "@/components/inspector/CodeTracer";
import { ComplexityMeter } from "@/components/inspector/ComplexityMeter";
import { MemoryStrip } from "@/components/inspector/MemoryStrip";
import { PlaybackBar } from "@/components/playback/PlaybackBar";
import { PredictionCard } from "@/components/playback/PredictionCard";
import { usePlaybackClock, usePlaybackKeys } from "@/components/playback/usePlaybackClock";
import { ModeToggle, PredictToggle } from "@/components/shell/Controls";
import { StructureIcon } from "@/components/shell/icons";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui/button";
import type { AnyStructure } from "@/engine/define";
import { decodeLink, encodeLink } from "@/engine/deeplink";
import { formatMsg, useI18n } from "@/i18n";
import { cn, TONE_COLOR } from "@/lib/utils";
import { selectScene, selectStep, usePlayback } from "@/store/playback";
import { usePreferences } from "@/store/preferences";
import { useProgress } from "@/store/progress";
import { randomSeed, useLab, type RunResult } from "./useLab";

export function Lab({ structure }: { structure: AnyStructure }) {
  const { t, l, locale } = useI18n();
  const mode = usePreferences((s) => s.mode);
  const lab = useLab(structure, structure.defaultSeed);
  const scene = usePlayback(selectScene);
  const step = usePlayback(selectStep);
  const opId = usePlayback((s) => s.opId);
  const n = usePlayback((s) => s.n);
  const completed = useProgress((s) => s.completed);
  const params = useSearchParams();
  const [challengeId, setChallengeId] = useState<string | null>(() => params.get("challenge"));
  const [toast, setToast] = useState<string | null>(null);
  const booted = useRef(false);
  usePlaybackClock();
  usePlaybackKeys();

  const op = structure.operations.find((o) => o.id === opId);
  const challenge = structure.challenges.find((c) => c.id === challengeId);

  const flash = (text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(null), 2200);
  };

  const startChallenge = (id: string) => {
    const c = structure.challenges.find((x) => x.id === id);
    if (!c) return;
    setChallengeId(id);
    lab.reset(c.setup ?? structure.defaultSeed);
  };

  // Deep link boot: ?seed=..&ops=..  or  ?challenge=id
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    // ?challenge=id was already picked up as initial state; just seed it.
    const c = structure.challenges.find((x) => x.id === challengeId);
    if (c) return lab.reset(c.setup ?? structure.defaultSeed);
    const link = decodeLink(params);
    if (link.seed || link.ops.length) lab.reset(link.seed ?? structure.defaultSeed, link.ops);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onRun = (res: RunResult | null) => {
    if (!res || !challenge) return;
    if (challenge.check({ state: res.state, history: res.history }) && useProgress.getState().complete(challenge.id)) {
      // Let the animation finish before celebrating.
      window.setTimeout(() => {
        void confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 }, colors: ["#3B82F6", "#10B981", "#F59E0B"] });
        flash(t.lab.challengeDone);
      }, 900);
    }
  };

  const share = async () => {
    const query = encodeLink(lab.seed, lab.history);
    const url = `${window.location.origin}${window.location.pathname}${query ? `?${query}` : ""}`;
    await navigator.clipboard.writeText(url);
    window.history.replaceState(null, "", url);
    flash(t.lab.copied);
  };

  const caption = step ? formatMsg(step.caption, structure.messages, locale) : t.lab.idle;
  const annotation = scene?.annotation ? formatMsg(scene.annotation.msg, structure.messages, locale) : undefined;

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <SiteHeader>
        <ModeToggle />
        <PredictToggle />
      </SiteHeader>

      <main className="grid flex-1 grid-cols-1 gap-3 p-3 lg:min-h-0 lg:grid-cols-[300px_minmax(0,1fr)_380px]">
        {/* ------------------------------------------------ left: operate & learn */}
        <aside className="order-2 space-y-3 lg:order-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <section className="rounded-xl border bg-panel p-4">
            <div className="mb-1 flex items-center gap-2">
              <StructureIcon name={structure.meta.icon} className="size-5 text-active" />
              <h1 className="text-lg font-semibold">{l(structure.meta.name)}</h1>
            </div>
            <p className="text-sm text-muted">{mode === "analogy" ? `${structure.analogy.emoji} ${l(structure.analogy.story)}` : l(structure.lesson.summary)}</p>
          </section>

          <OperationPanel structure={structure} size={lab.size} onRun={(id, arg) => onRun(lab.run(id, arg))} />

          <section className="rounded-xl border bg-panel p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">{t.lab.history}</h2>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon-sm" title={t.lab.random} aria-label={t.lab.random} onClick={() => { setChallengeId(null); lab.reset(randomSeed(structure)); }}>
                  <Shuffle />
                </Button>
                <Button variant="ghost" size="icon-sm" title={t.lab.reset} aria-label={t.lab.reset} onClick={() => { setChallengeId(null); lab.reset(structure.defaultSeed); }}>
                  <RotateCcw />
                </Button>
                <Button variant="ghost" size="icon-sm" title={t.lab.share} aria-label={t.lab.share} onClick={share}>
                  <Share2 />
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono text-xs">
              {lab.history.length === 0 && <span className="text-muted">{t.lab.empty}</span>}
              {lab.history.slice(-16).map((h, i) => (
                <span key={i} className="rounded-md border bg-panel-2 px-1.5 py-0.5" style={{ borderColor: h.outcome === "underflow" || h.outcome === "resized" ? TONE_COLOR.danger : undefined }}>
                  {h.op}
                  {h.arg !== null && `(${h.arg})`}
                </span>
              ))}
            </div>
          </section>

          <LessonCard structure={structure} />
        </aside>

        {/* ------------------------------------------------ center: the canvas */}
        <section className="order-1 flex min-h-[560px] flex-col gap-3 lg:order-2 lg:min-h-0">
          <div className="dot-grid relative flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-xl border bg-bg">
            <PredictionCard messages={structure.messages} />
            <div className="relative min-h-0 flex-1">
              <div className="absolute inset-0 p-4">
              {scene && (
                <StructureCanvas
                  scene={scene}
                  mode={mode}
                  locale={locale}
                  terms={structure.terms}
                  glyph={structure.analogy.glyph}
                  annotation={annotation}
                />
              )}
              </div>
            </div>
            {/* Narrator: what is happening, in words, right now. */}
            <AnimatePresence mode="wait">
              <motion.p
                key={caption}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mx-3 mb-3 rounded-lg border bg-panel/90 px-4 py-2.5 text-sm backdrop-blur"
                style={{ borderLeft: `3px solid ${TONE_COLOR[scene?.annotation?.tone ?? (step ? "active" : "idle")]}` }}
                aria-live="polite"
              >
                {caption}
              </motion.p>
            </AnimatePresence>
          </div>
          <PlaybackBar />
          <MemoryStrip memory={scene?.memory} mode={mode} />
        </section>

        {/* ------------------------------------------------ right: inspector */}
        <aside className="order-3 space-y-3 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <CodeTracer source={op ? structure.code[op.snippet ?? op.id] : structure.code[structure.operations[0]?.id ?? ""]} line={step?.line ?? null} />
          <ComplexityMeter op={op ?? structure.operations[0]} cost={step?.cost ?? null} n={n} history={lab.history} />

          <section className="rounded-xl border bg-panel p-4">
            <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase">
              <Trophy className="size-3.5" /> {t.lab.challenges}
            </h2>
            <ul className="space-y-2">
              {structure.challenges.map((c) => {
                const done = Boolean(completed[c.id]);
                const active = c.id === challengeId;
                return (
                  <li key={c.id} className={cn("rounded-lg border p-3 transition", active && "border-active/60 bg-active/5", done && !active && "opacity-70")}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-medium">
                          {done && <Check className="size-4 text-success" />}
                          {l(c.title)}
                          <span className="text-[10px] text-compare">{"★".repeat(c.difficulty)}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted">{l(c.goal)}</p>
                        {active && (
                          <p className="mt-2 flex gap-1.5 text-xs text-compare">
                            <Lightbulb className="size-3.5 shrink-0" /> {l(c.hint)}
                          </p>
                        )}
                      </div>
                      <Button size="sm" variant={active ? "outline" : "ghost"} onClick={() => startChallenge(c.id)}>
                        {active ? t.lab.activeChallenge : done ? <RotateCcw /> : t.lab.startChallenge}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-full border border-success/40 bg-panel px-4 py-2 text-sm font-medium text-success shadow-xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function OperationPanel({ structure, size, onRun }: { structure: AnyStructure; size: number; onRun: (id: string, arg: number | string | null) => void }) {
  const { t, l } = useI18n();
  const [value, setValue] = useState("42");
  const needsValue = structure.operations.some((o) => o.input.kind !== "none");
  const numeric = Number(value);
  const valid = value.trim() !== "" && Number.isFinite(numeric) && numeric >= structure.limits.valueMin && numeric <= structure.limits.valueMax;

  return (
    <section className="rounded-xl border bg-panel p-4">
      <h2 className="mb-3 text-xs font-semibold tracking-wide text-muted uppercase">
        {t.lab.operations} <span className="font-mono normal-case">· n = {size}</span>
      </h2>
      {needsValue && (
        <label className="mb-3 flex items-center gap-2">
          <span className="text-xs text-muted">{t.lab.value}</span>
          <input
            value={value}
            inputMode="numeric"
            onChange={(e) => setValue(e.target.value.replace(/[^\d-]/g, "").slice(0, 3))}
            onKeyDown={(e) => {
              const first = structure.operations[0];
              if (e.key === "Enter" && valid && first) onRun(first.id, numeric);
            }}
            className={cn("w-20 rounded-lg border bg-panel-2 px-2 py-1.5 font-mono text-sm outline-none focus:border-active", !valid && "border-danger")}
          />
          <Button variant="ghost" size="icon-sm" aria-label={t.lab.random} onClick={() => setValue(String(Math.floor(Math.random() * (structure.limits.valueMax + 1))))}>
            <Shuffle />
          </Button>
        </label>
      )}
      <div className="grid grid-cols-2 gap-2">
        {structure.operations.map((op, i) => (
          <Button
            key={op.id}
            variant={i === 0 ? "primary" : "outline"}
            disabled={op.input.kind !== "none" && !valid}
            onClick={() => {
              usePlayback.getState().pause();
              onRun(op.id, op.input.kind === "none" ? null : numeric);
            }}
            className="justify-between"
          >
            <span>
              {l(op.label)}
              {op.input.kind !== "none" && <span className="ml-1 font-mono opacity-70">({valid ? numeric : "?"})</span>}
            </span>
            <span className="font-mono text-[10px] opacity-60">{op.complexity.amortized ?? op.complexity.worst}</span>
          </Button>
        ))}
      </div>
    </section>
  );
}

function LessonCard({ structure }: { structure: AnyStructure }) {
  const { t, l } = useI18n();
  const blocks = [
    [t.lab.keyIdeas, structure.lesson.keyIdeas, "text-active"],
    [t.lab.pitfalls, structure.lesson.pitfalls, "text-danger"],
    [t.lab.realWorld, structure.lesson.realWorld, "text-success"],
  ] as const;
  return (
    <section className="space-y-3 rounded-xl border bg-panel p-4">
      <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">{t.lab.lesson}</h2>
      {blocks.map(([title, items, color]) => (
        <div key={title}>
          <h3 className={cn("mb-1 text-xs font-semibold", color)}>{title}</h3>
          <ul className="space-y-1 text-sm text-muted">
            {items.map((it, i) => (
              <li key={i} className="flex gap-2">
                <span className={cn("mt-2 size-1 shrink-0 rounded-full bg-current", color)} />
                {l(it)}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
