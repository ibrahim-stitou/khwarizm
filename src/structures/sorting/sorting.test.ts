import { describe, expect, it } from "vitest";
import { totalCost } from "@/engine/types";
import { createSort, inversions, SORT_OPS, sortOperations, type SortState } from "./logic";

const run = (op: string, s: SortState) => {
  const res = sortOperations.find((o) => o.id === op)!.run(s, null);
  return { ...res, cost: totalCost(res.steps[res.steps.length - 1]!.cost) };
};
const vals = (s: SortState) => s.items.map((i) => i.value);
const rand = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31), seed / 2 ** 31);

describe("sorting", () => {
  it("every algorithm sorts random arrays and keeps the same items", () => {
    const r = rand(11);
    for (let t = 0; t < 40; t++) {
      const seed = Array.from({ length: Math.floor(r() * 11) }, () => 1 + Math.floor(r() * 99));
      for (const op of SORT_OPS) {
        const { state, outcome } = run(op, createSort(seed));
        expect(vals(state), `${op} ${seed}`).toEqual([...seed].sort((a, b) => a - b));
        expect(new Set(state.items.map((i) => i.id)).size).toBe(seed.length);
        expect(outcome === "sorted" || outcome === "lopsided").toBe(true);
      }
    }
  });

  it("insertion sort shifts exactly once per inversion, and is n − 1 on sorted input", () => {
    const seed = [29, 10, 14, 37, 13, 5, 33, 20];
    const shifts = run("insertion", createSort(seed)).steps.filter((s) => s.line === "shift").length;
    expect(shifts).toBe(inversions(seed));
    const sorted = createSort([...seed].sort((a, b) => a - b));
    expect(run("insertion", sorted).cost).toBe(seed.length - 1);
  });

  it("quicksort reports its worst case on sorted input only", () => {
    expect(run("quick", createSort([1, 2, 3, 4, 5, 6, 7, 8])).outcome).toBe("lopsided");
    expect(run("quick", createSort([42, 8, 77, 15, 63, 30, 91, 54])).outcome).toBe("sorted");
  });

  it("shuffle changes the order and is deterministic", () => {
    const s = createSort([1, 2, 3, 4, 5, 6]);
    const a = run("shuffle", s).state;
    expect(vals(a)).not.toEqual([1, 2, 3, 4, 5, 6]);
    expect(vals(run("shuffle", s).state)).toEqual(vals(a));
    expect(vals(run("shuffle", a).state)).not.toEqual(vals(a));
  });

  it("on 10 reversed values only merge sort needs fewer than 30 comparisons", () => {
    const seed = [95, 86, 74, 63, 51, 47, 38, 22, 14, 6];
    const comps = Object.fromEntries(SORT_OPS.map((op) => [op, run(op, createSort(seed)).state.last!.comparisons]));
    for (const op of SORT_OPS) expect(comps[op]! < 30, op).toBe(op === "merge");
  });
});
