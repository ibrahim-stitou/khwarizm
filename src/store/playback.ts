"use client";

import { create } from "zustand";
import type { Scene, Step } from "@/engine/types";

/**
 * The time-travel engine. It knows nothing about stacks or trees: it only holds an
 * ordered list of immutable steps and a cursor. Every UI piece (canvas, tracer,
 * meter, memory strip) is a pure function of `steps[index]`.
 */
interface PlaybackState {
  steps: readonly Step[];
  index: number;
  playing: boolean;
  /** Which operation produced the steps (drives the code tracer & meter). */
  opId: string | null;
  /** Size of the structure when the op started (n for the complexity meter). */
  n: number;
  /** stepIndex → chosen answer, for prediction checkpoints. */
  answers: Readonly<Record<number, number>>;
  /** Scene shown when no operation is loaded. */
  restScene: Scene | null;

  load(payload: { steps: readonly Step[]; opId: string; n: number; autoplay?: boolean }): void;
  rest(scene: Scene): void;
  play(): void;
  pause(): void;
  toggle(): void;
  next(): void;
  prev(): void;
  seek(index: number): void;
  answer(stepIndex: number, choice: number): void;
}

export const usePlayback = create<PlaybackState>()((set, get) => ({
  steps: [],
  index: 0,
  playing: false,
  opId: null,
  n: 0,
  answers: {},
  restScene: null,

  load: ({ steps, opId, n, autoplay = true }) =>
    set({ steps, opId, n, index: 0, answers: {}, playing: autoplay && steps.length > 1 }),
  rest: (scene) => set({ restScene: scene, steps: [], index: 0, opId: null, playing: false, answers: {} }),
  play: () => {
    const { index, steps } = get();
    // Pressing play at the end replays from the start.
    set({ playing: true, index: index >= steps.length - 1 ? 0 : index });
  },
  pause: () => set({ playing: false }),
  toggle: () => (get().playing ? get().pause() : get().play()),
  next: () => {
    const { index, steps } = get();
    if (index < steps.length - 1) set({ index: index + 1 });
    else set({ playing: false });
  },
  prev: () => set((s) => ({ index: Math.max(0, s.index - 1), playing: false })),
  seek: (index) => set((s) => ({ index: Math.min(Math.max(0, index), Math.max(0, s.steps.length - 1)) })),
  answer: (stepIndex, choice) => set((s) => ({ answers: { ...s.answers, [stepIndex]: choice } })),
}));

/** Current scene: the active step's, or the resting scene. */
export const selectScene = (s: PlaybackState): Scene | null => s.steps[s.index]?.scene ?? s.restScene;
export const selectStep = (s: PlaybackState): Step | null => s.steps[s.index] ?? null;
