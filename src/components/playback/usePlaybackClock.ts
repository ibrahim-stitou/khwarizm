"use client";

import { useEffect } from "react";
import { usePlayback } from "@/store/playback";
import { usePreferences } from "@/store/preferences";

const BASE_MS = 1100;

/** Drives auto-advance and pauses on unanswered prediction checkpoints. */
export function usePlaybackClock() {
  const playing = usePlayback((s) => s.playing);
  const index = usePlayback((s) => s.index);
  const step = usePlayback((s) => s.steps[s.index]);
  const answered = usePlayback((s) => s.answers[s.index] !== undefined);
  const speed = usePreferences((s) => s.speed);
  const predict = usePreferences((s) => s.predict);

  const blocked = predict && step?.prediction !== undefined && !answered;

  useEffect(() => {
    if (!playing) return;
    if (blocked) {
      usePlayback.getState().pause();
      return;
    }
    const id = window.setTimeout(() => usePlayback.getState().next(), BASE_MS / speed);
    return () => window.clearTimeout(id);
  }, [playing, index, speed, blocked]);

  return { blocked };
}

/** Space = play/pause, ←/→ = step. Ignored while typing in a field. */
export function usePlaybackKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      const pb = usePlayback.getState();
      if (!pb.steps.length) return;
      if (e.key === " ") {
        e.preventDefault();
        pb.toggle();
      } else if (e.key === "ArrowRight") {
        pb.pause();
        pb.next();
      } else if (e.key === "ArrowLeft") pb.prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
