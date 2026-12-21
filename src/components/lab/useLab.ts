"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AnyStructure, OpaqueState } from "@/engine/define";
import { totalCost, type OpArg, type OpRecord, type Step } from "@/engine/types";
import { usePlayback } from "@/store/playback";
import { useProgress } from "@/store/progress";

export interface RunResult {
  readonly record: OpRecord;
  readonly state: OpaqueState;
  readonly history: readonly OpRecord[];
  readonly steps: readonly Step[];
}

interface LabSnapshot {
  readonly seed: readonly number[];
  readonly state: OpaqueState;
  readonly history: readonly OpRecord[];
}

/**
 * Binds a headless structure module to the global playback engine.
 * `live` always holds the latest snapshot (so rapid clicks build on each other);
 * `snap` is the same value as React state, for rendering.
 */
export function useLab(structure: AnyStructure, initialSeed: readonly number[]) {
  const [snap, setSnap] = useState<LabSnapshot>(() => ({ seed: initialSeed, state: structure.create(initialSeed), history: [] }));
  const live = useRef(snap);

  const commit = useCallback((next: LabSnapshot) => {
    live.current = next;
    setSnap(next);
  }, []);

  useEffect(() => {
    usePlayback.getState().rest(structure.render(live.current.state));
  }, [structure]);

  /** Pure step: run an op against a snapshot without touching React or playback. */
  const apply = useCallback(
    (from: LabSnapshot, opId: string, arg: OpArg): { next: LabSnapshot; run: RunResult } | null => {
      const op = structure.operations.find((o) => o.id === opId);
      if (!op) return null;
      const result = op.run(from.state, arg);
      const last = result.steps[result.steps.length - 1];
      const record: OpRecord = {
        op: opId,
        arg: op.input.kind === "none" ? null : arg,
        cost: last ? totalCost(last.cost) : 0,
        n: structure.size(from.state),
        ...(result.outcome ? { outcome: result.outcome } : {}),
      };
      const next: LabSnapshot = { ...from, state: result.state, history: [...from.history, record] };
      return { next, run: { record, state: next.state, history: next.history, steps: result.steps } };
    },
    [structure],
  );

  /** Run an operation and animate it. */
  const run = useCallback(
    (opId: string, arg: OpArg): RunResult | null => {
      const res = apply(live.current, opId, arg);
      if (!res) return null;
      commit(res.next);
      usePlayback.getState().load({ steps: res.run.steps, opId, n: res.run.record.n });
      useProgress.getState().practise(structure.meta.slug);
      return res.run;
    },
    [apply, commit, structure],
  );

  /** Rebuild from a seed, optionally replaying ops silently (deep links). */
  const reset = useCallback(
    (seed: readonly number[], replay: readonly { op: string; arg: OpArg }[] = []) => {
      let current: LabSnapshot = { seed, state: structure.create(seed), history: [] };
      let lastRun: RunResult | null = null;
      for (const r of replay) {
        const res = apply(current, r.op, r.arg);
        if (res) {
          current = res.next;
          lastRun = res.run;
        }
      }
      commit(current);
      const pb = usePlayback.getState();
      pb.rest(structure.render(current.state));
      if (lastRun) {
        pb.load({ steps: lastRun.steps, opId: lastRun.record.op, n: lastRun.record.n, autoplay: false });
        pb.seek(lastRun.steps.length - 1);
      }
    },
    [apply, commit, structure],
  );

  /** Latest snapshot, for callbacks that run outside React's render (subscriptions, timers). */
  const getSnapshot = useCallback(() => live.current, []);

  return { ...snap, size: structure.size(snap.state), run, reset, getSnapshot };
}

/** Parse "8, 3, 10 1" into seed values. Returns an error key when the input can't be used. */
export function parseSeed(
  structure: AnyStructure,
  text: string,
): { ok: true; seed: number[] } | { ok: false; error: "empty" | "number" | "range" | "tooMany" } {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  if (parts.length === 0) return { ok: false, error: "empty" };
  const { valueMin, valueMax, maxSize } = structure.limits;
  const seed: number[] = [];
  for (const p of parts) {
    if (!/^-?\d+$/.test(p)) return { ok: false, error: "number" };
    const v = Number(p);
    if (v < valueMin || v > valueMax) return { ok: false, error: "range" };
    seed.push(v);
  }
  if (seed.length > maxSize) return { ok: false, error: "tooMany" };
  return { ok: true, seed };
}

export function randomSeed(structure: AnyStructure, count = 4): number[] {
  const { valueMin, valueMax } = structure.limits;
  return Array.from({ length: count }, () => valueMin + Math.floor(Math.random() * (valueMax - valueMin + 1)));
}
