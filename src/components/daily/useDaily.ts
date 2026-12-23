"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { buildDaily, streakOf, untilTomorrow, type DailyPools } from "@/lib/daily";
import { day } from "@/lib/review";
import { SCENARIOS } from "@/lib/scenarios";
import { STRUCTURES } from "@/structures/registry";
import { useProgress } from "@/store/progress";

const POOLS: DailyPools = {
  questions: STRUCTURES.flatMap((s) => s.quiz.map((question) => ({ slug: s.meta.slug, question }))),
  scenarios: SCENARIOS,
};

/**
 * Today's challenge and the learner's streak. `ready` stays false until saved
 * progress is loaded, so nothing date- or progress-dependent is rendered at build
 * time or flashes the wrong state on load.
 */
export function useDaily() {
  const ready = useSyncExternalStore(
    (cb) => useProgress.persist.onFinishHydration(cb),
    () => useProgress.persist.hasHydrated(),
    () => false,
  );
  // Fixed for the visit: a challenge started before midnight is finished as that day's.
  const [today] = useState(() => day(new Date()));
  const daily = buildDaily(today, POOLS);
  const results = useProgress((s) => s.daily);
  const result = results[today] ?? "";
  return { ready, today, daily, result, results, streak: streakOf(results, today) };
}

/** Hours and minutes until the next challenge, refreshed every 20 seconds. */
export function useCountdown() {
  const [ms, setMs] = useState(() => untilTomorrow(new Date()));
  useEffect(() => {
    const id = setInterval(() => setMs(untilTomorrow(new Date())), 20_000);
    return () => clearInterval(id);
  }, []);
  const minutes = Math.ceil(ms / 60_000);
  return { h: Math.floor(minutes / 60), m: minutes % 60 };
}
