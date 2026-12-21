import type { BigO, Tone } from "./types";

/** Theoretical growth for a given n, used to judge observed cost. */
export function expectedGrowth(bigO: BigO, n: number): number {
  const m = Math.max(1, n);
  switch (bigO) {
    case "O(1)":
      return 1;
    case "O(log n)":
      return Math.log2(m + 1);
    case "O(n)":
    case "O(k)":
    case "O(V + E)":
      return m;
    case "O(n log n)":
    case "O(E log V)":
      return m * Math.log2(m + 1);
    case "O(n²)":
      return m * m;
  }
}

/**
 * Traffic light for the live meter: compares observed primitive work against
 * the operation's *best* case. Green = behaving like the best case, amber =
 * typical, rose = we just hit the worst case (resize, degenerate tree, collision chain...).
 */
export function rateCost(observed: number, n: number, best: BigO, worst: BigO): Tone {
  const constant = 6; // primitive work per "abstract step" we tolerate
  if (observed <= expectedGrowth(best, n) * constant) return "success";
  if (best === worst || observed <= (expectedGrowth(best, n) + expectedGrowth(worst, n)) * 0.5 * constant)
    return "compare";
  return "danger";
}
