"use client";

import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Share2, Shuffle } from "lucide-react";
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
import type { AnyStructure, OpaqueState } from "@/engine/define";
import { LEVEL_XP, type Challenge, type OpArg } from "@/engine/types";
import { decodeLink, encodeLink } from "@/engine/deeplink";
import { formatMsg, useI18n } from "@/i18n";
import { cn, TONE_COLOR } from "@/lib/utils";
import { selectScene, selectStep, usePlayback } from "@/store/playback";
import { usePreferences } from "@/store/preferences";
import { useProgress } from "@/store/progress";
import { MissionBoard, MissionCard } from "./Missions";
import { OperationPanel } from "./OperationPanel";
import { ScenePanels } from "./ScenePanels";
import { randomSeed, useLab } from "./useLab";

const BAD_OUTCOMES = new Set(["underflow", "resized", "full", "out-of-bounds", "collision", "long-probe", "limit", "invalid", "missing", "empty", "duplicate", "deep"]);

/** Resolves when the current animation has reached its last frame (or after a safety timeout). */
function playbackSettled(timeout = 30_000): Promise<void> {
  const settled = () => {
    const s = usePlayback.getState();
    return !s.playing && s.index >= s.steps.length - 1;
  };
  return new Promise((resolve) => {
    if (settled()) return resolve();
    const timer = window.setTimeout(finish, timeout);
    const unsub = usePlayback.subscribe(() => settled() && finish());
    function finish() {
      window.clearTimeout(timer);
      unsub();
      resolve();
    }
  });
}

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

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
  const [demoing, setDemoing] = useState(false);
  const booted = useRef(false);
  /** Correct predictions count when the mission started: missions only count new ones. */
  const predictedBase = useRef(0);
  const demoToken = useRef(0);
  usePlaybackClock();
  usePlaybackKeys();

  const op = structure.operations.find((o) => o.id === opId);
  const challenge = structure.challenges.find((c) => c.id === challengeId);

  const flash = (text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(null), 2400);
  };

  const stopDemo = () => {
    demoToken.current++;
    setDemoing(false);
  };

  const startChallenge = (id: string) => {
    const c = structure.challenges.find((x) => x.id === id);
    if (!c) return;
    stopDemo();
    setChallengeId(id);
    predictedBase.current = useProgress.getState().predictions.right;
    lab.reset(c.setup ?? structure.defaultSeed);
  };

  const leaveChallenge = (seed: readonly number[]) => {
    stopDemo();
    setChallengeId(null);
    lab.reset(seed);
  };

  // Deep link boot: ?seed=..&ops=..  or  ?challenge=id
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    // ?challenge=id was already picked up as initial state; just seed it.
    const c = structure.challenges.find((x) => x.id === challengeId);
    if (c) {
      predictedBase.current = useProgress.getState().predictions.right;
      return lab.reset(c.setup ?? structure.defaultSeed);
    }
    const link = decodeLink(params);
    if (link.seed || link.ops.length) lab.reset(link.seed ?? structure.defaultSeed, link.ops);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Checks the active mission against the live lab state; celebrates the first success. */
  const evaluate = (c: Challenge<OpaqueState> | undefined) => {
    if (!c || demoing) return;
    const snap = lab.getSnapshot();
    const predicted = useProgress.getState().predictions.right - predictedBase.current;
    if (!c.check({ state: snap.state, history: snap.history, predicted })) return;
    if (!useProgress.getState().complete(c.id)) return;
    // Let the animation finish before celebrating.
    window.setTimeout(() => {
      void confetti({ particleCount: 110, spread: 75, origin: { y: 0.7 }, colors: ["#3B82F6", "#10B981", "#F59E0B"] });
      flash(`${t.lab.missionDone} +${LEVEL_XP[c.level]} XP`);
    }, 900);
  };

  // Prediction missions: re-check whenever the learner answers a checkpoint correctly.
  useEffect(
    () =>
      useProgress.subscribe((s, prev) => {
        if (s.predictions.right > prev.predictions.right) evaluate(challenge);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [challenge, demoing],
  );

  const showMe = async () => {
    const c = challenge;
    if (!c?.demo) return;
    const token = ++demoToken.current;
    setDemoing(true);
    lab.reset(c.setup ?? structure.defaultSeed);
    await sleep(400);
    for (const d of c.demo) {
      if (demoToken.current !== token) return;
      lab.run(d.op, d.arg);
      await playbackSettled();
      await sleep(350);
    }
    if (demoToken.current !== token) return;
    await sleep(900);
    lab.reset(c.setup ?? structure.defaultSeed);
    predictedBase.current = useProgress.getState().predictions.right;
    setDemoing(false);
    flash(t.lab.yourTurn);
  };

  const onRun = (id: string, arg: OpArg) => {
    if (demoing) stopDemo();
    if (lab.run(id, arg)) evaluate(challenge);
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

          <MissionCard
            structure={structure}
            challenge={challenge}
            done={Boolean(challenge && completed[challenge.id])}
            demoing={demoing}
            completed={completed}
            onShowMe={() => void showMe()}
            onStop={() => {
              stopDemo();
              if (challenge) startChallenge(challenge.id);
            }}
            onStart={startChallenge}
            onRetry={() => challenge && startChallenge(challenge.id)}
          />

          <OperationPanel key={structure.meta.slug} structure={structure} size={lab.size} onRun={onRun} />

          <section className="rounded-xl border bg-panel p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">{t.lab.history}</h2>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon-sm" title={t.lab.random} aria-label={t.lab.random} onClick={() => leaveChallenge(randomSeed(structure))}>
                  <Shuffle />
                </Button>
                <Button variant="ghost" size="icon-sm" title={t.lab.reset} aria-label={t.lab.reset} onClick={() => leaveChallenge(structure.defaultSeed)}>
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
                <span
                  key={i}
                  title={h.outcome}
                  className="rounded-md border bg-panel-2 px-1.5 py-0.5"
                  style={{ borderColor: h.outcome && BAD_OUTCOMES.has(h.outcome) ? TONE_COLOR.danger : undefined }}
                >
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
            <ScenePanels panels={scene?.panels} messages={structure.messages} />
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
          <MissionBoard structure={structure} activeId={challengeId} completed={completed} onStart={startChallenge} />
          <CodeTracer source={op ? structure.code[op.snippet ?? op.id] : structure.code[structure.operations[0]?.snippet ?? structure.operations[0]?.id ?? ""]} line={step?.line ?? null} />
          <ComplexityMeter op={op ?? structure.operations[0]} cost={step?.cost ?? null} n={n} history={lab.history} />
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
