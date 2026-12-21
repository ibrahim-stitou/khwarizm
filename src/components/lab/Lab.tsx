"use client";

import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { ListPlus, RotateCcw, Share2, Shuffle } from "lucide-react";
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
import { SeedForm } from "./SeedForm";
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
  const [building, setBuilding] = useState(false);
  const stage = useRef<HTMLElement>(null);
  usePlaybackClock();
  usePlaybackKeys();

  const op = structure.operations.find((o) => o.id === opId);
  const challenge = structure.challenges.find((c) => c.id === challengeId);

  const flash = (text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(null), 2400);
  };

  /** Phones: the buttons sit below the canvas, so bring the canvas back into view to watch. */
  const revealStage = () => {
    if (window.matchMedia("(min-width: 1280px)").matches) return;
    // Wait for React to commit the new step, or the re-render cancels the smooth scroll.
    window.setTimeout(() => {
      const el = stage.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.top < 56 || r.bottom > window.innerHeight + 40) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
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
    revealStage();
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
    revealStage();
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
    if (!lab.run(id, arg)) return;
    revealStage();
    evaluate(challenge);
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
    <div className="flex min-h-dvh flex-col xl:h-dvh xl:overflow-hidden">
      <SiteHeader>
        <ModeToggle />
        <PredictToggle />
      </SiteHeader>

      {/*
        Phones: one column, ordered for the thumb: what is it, the canvas, the mission,
        the buttons, then everything to read. The asides use `display: contents` there so
        their sections can be reordered among the canvas; on desktop they are columns again.
      */}
      <main className="flex flex-1 flex-col gap-3 p-2 sm:p-3 md:grid md:grid-cols-2 md:items-start xl:min-h-0 xl:grid-cols-[300px_minmax(0,1fr)_380px] xl:items-stretch">
        {/* ------------------------------------------------ left: operate & learn */}
        <aside className="contents xl:order-1 xl:block xl:min-h-0 xl:space-y-3 xl:overflow-y-auto xl:pr-1">
          <section className="order-1 rounded-xl border bg-panel p-3 sm:p-4 md:col-span-2 xl:order-none">
            <div className="mb-1 flex items-center gap-2">
              <StructureIcon name={structure.meta.icon} className="size-5 text-active" />
              <h1 className="text-lg font-semibold">{l(structure.meta.name)}</h1>
            </div>
            <p className="line-clamp-3 text-sm text-muted xl:line-clamp-none">{mode === "analogy" ? `${structure.analogy.emoji} ${l(structure.analogy.story)}` : l(structure.lesson.summary)}</p>
          </section>

          <div className="order-3 xl:order-none">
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
          </div>

          <div className="order-4 xl:order-none">
            <OperationPanel key={structure.meta.slug} structure={structure} size={lab.size} onRun={onRun} />
          </div>

          <section className="order-6 rounded-xl border bg-panel p-4 xl:order-none">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">{t.lab.history}</h2>
              <div className="flex gap-1">
                {structure.customSeed !== false && (
                  <Button
                    variant={building ? "outline" : "ghost"}
                    size="icon-sm"
                    title={t.lab.build}
                    aria-label={t.lab.build}
                    aria-expanded={building}
                    onClick={() => setBuilding((b) => !b)}
                  >
                    <ListPlus />
                  </Button>
                )}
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
            {building && structure.customSeed !== false && (
              <SeedForm
                key={`${structure.meta.slug}:${lab.seed.join(",")}`}
                structure={structure}
                current={lab.seed}
                onBuild={(seed) => {
                  leaveChallenge(seed);
                  revealStage();
                }}
              />
            )}
          </section>

          <div className="order-10 xl:order-none">
            <LessonCard structure={structure} />
          </div>
        </aside>

        {/* ------------------------------------------------ center: the canvas */}
        <section ref={stage} className="order-2 flex scroll-mt-16 flex-col gap-2 sm:gap-3 md:col-span-2 xl:order-2 xl:col-span-1 xl:min-h-0">
          <div className="dot-grid relative flex flex-col overflow-hidden rounded-xl border bg-bg xl:min-h-[420px] xl:flex-1">
            {/* Phones: the canvas keeps the scene's proportions; desktop: it fills the column. */}
            <div
              className="relative aspect-(--scene-ratio) max-h-[58svh] min-h-[260px] w-full xl:aspect-auto xl:max-h-none xl:min-h-0 xl:flex-1"
              style={{ "--scene-ratio": scene ? `${scene.width} / ${scene.height}` : "4 / 3" } as React.CSSProperties}
            >
              <div className="absolute inset-0 p-2 sm:p-4">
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
            {/* Desktop: floats over the canvas. Phones: sits under it, so it never hides the node in question. */}
            <PredictionCard messages={structure.messages} />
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
          <div className="hidden xl:block">
            <MemoryStrip memory={scene?.memory} mode={mode} />
          </div>
        </section>

        {/* ------------------------------------------------ right: inspector */}
        <aside className="contents xl:order-3 xl:block xl:min-h-0 xl:space-y-3 xl:overflow-y-auto xl:pr-1">
          <div className="order-5 xl:order-none">
            <MissionBoard structure={structure} activeId={challengeId} completed={completed} onStart={startChallenge} />
          </div>
          <div className="order-7 min-w-0 xl:order-none">
            <CodeTracer source={op ? structure.code[op.snippet ?? op.id] : structure.code[structure.operations[0]?.snippet ?? structure.operations[0]?.id ?? ""]} line={step?.line ?? null} />
          </div>
          <div className="order-8 xl:order-none">
            <ComplexityMeter op={op ?? structure.operations[0]} cost={step?.cost ?? null} n={n} history={lab.history} />
          </div>
          {/* On phones the memory strip lives here, with the other engineering details. */}
          <div className="order-9 xl:hidden">
            <MemoryStrip memory={scene?.memory} mode={mode} />
          </div>
        </aside>
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-40 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full text-center border border-success/40 bg-panel px-4 py-2 text-sm font-medium text-success shadow-xl"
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
