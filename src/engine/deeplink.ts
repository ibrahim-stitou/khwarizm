import type { OpArg, OpRecord } from "./types";

/**
 * Shareable state lives in the URL: /lab/stack/?seed=3,8&ops=push:5,pop
 * Seed rebuilds the starting structure; ops replays the learner's history.
 */
export interface LabLink {
  readonly seed: number[] | null;
  readonly ops: { op: string; arg: OpArg }[];
}

const MAX_OPS = 64;

export function encodeLink(seed: readonly number[], history: readonly OpRecord[]): string {
  const params = new URLSearchParams();
  if (seed.length) params.set("seed", seed.join(","));
  if (history.length)
    params.set(
      "ops",
      history
        .slice(-MAX_OPS)
        .map((h) => (h.arg === null ? h.op : `${h.op}:${encodeURIComponent(String(h.arg))}`))
        .join(","),
    );
  return params.toString();
}

export function decodeLink(search: URLSearchParams): LabLink {
  const seedRaw = search.get("seed");
  const seed = seedRaw
    ? seedRaw
        .split(",")
        .map(Number)
        .filter((n) => Number.isFinite(n))
    : null;
  const ops = (search.get("ops") ?? "")
    .split(",")
    .filter(Boolean)
    .slice(0, MAX_OPS)
    .map((token) => {
      const [op = "", raw] = token.split(":");
      if (raw === undefined) return { op, arg: null };
      const decoded = decodeURIComponent(raw);
      const asNumber = Number(decoded);
      return { op, arg: decoded !== "" && Number.isFinite(asNumber) ? asNumber : decoded };
    });
  return { seed, ops };
}
