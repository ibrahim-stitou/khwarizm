import { describe, expect, it } from "vitest";
import type { Exercise } from "@/engine/types";
import { STRUCTURES } from "@/structures/registry";
import { codeOnly, fromList, fromTree, fromTrie, judge, show, toList, toTree, toTrie } from "./judge";

const all = STRUCTURES.flatMap((s) => s.exercises.map((e) => [s.meta.slug, e] as const));
const passes = (e: Exercise, src: string) => {
  const r = judge(e, src);
  return r.kind === "ran" && r.tests.every((t) => t.pass);
};

describe("exercises", () => {
  it("every structure has at least 2, with unique ids", () => {
    for (const s of STRUCTURES) expect(s.exercises.length, s.meta.slug).toBeGreaterThanOrEqual(2);
    const ids = all.map(([, e]) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(all)("%s: %o — the solution passes, the starter does not", (_slug, e) => {
    expect(e.title.en && e.title.fr && e.prompt.en && e.prompt.fr).toBeTruthy();
    expect(e.hints.length).toBeGreaterThanOrEqual(2);
    expect(e.tests.length).toBeGreaterThanOrEqual(3);
    const r = judge(e, e.solution);
    expect(r.kind).toBe("ran");
    if (r.kind === "ran") for (const t of r.tests) expect(t.got, t.call).toBe(t.expected);
    expect(passes(e, e.starter)).toBe(false);
    expect(judge(e, e.starter).kind).toBe("ran");
  });
});

describe("judge", () => {
  const e = all.find(([, x]) => x.id === "sort-insertion")![1];

  it("refuses a forbidden shortcut, but not in a comment or a string", () => {
    expect(judge(e, "function insertionSort(a) { a.sort((x, y) => x - y); }").kind).toBe("forbidden");
    const ok = "function insertionSort(a) {\n  // a.sort() would be cheating\n  const s = 'a.sort()';\n}";
    expect(judge(e, ok).kind).toBe("ran");
  });

  it("reports syntax errors and a missing function", () => {
    expect(judge(e, "function insertionSort(a) {").kind).toBe("syntax");
    expect(judge(e, "function sortIt(a) {}")).toEqual({ kind: "missing", entry: "insertionSort" });
  });

  it("turns a thrown error into a failed test with its message, and captures logs", () => {
    const r = judge(e, "function insertionSort(a) { console.log('len', a.length); throw new Error('boom'); }");
    expect(r.kind).toBe("ran");
    if (r.kind !== "ran") return;
    expect(r.tests[0]!.pass).toBe(false);
    expect(r.tests[0]!.error).toBe("Error: boom");
    expect(r.tests[0]!.logs).toEqual(["len 6"]);
  });

  it("round-trips lists, trees and tries, and stops on a cycle", () => {
    expect(fromList(toList([1, 2, 3]))).toEqual([1, 2, 3]);
    expect(fromTree(toTree([5, 3, 8, null, 4]))).toEqual([5, 3, 8, null, 4]);
    expect(fromTrie(toTrie(["cat", "car", "ca"]))).toEqual(["ca", "car", "cat"]);
    const loop = toList([1, 2])!;
    loop.next!.next = loop;
    expect(() => fromList(loop)).toThrow(/cycle/);
  });

  it("shows values in a stable way", () => {
    expect(show({ b: 1, a: [true, null, "x"] })).toBe('{ a: [true, null, "x"], b: 1 }');
    expect(show(-0)).toBe("0");
    expect(codeOnly('x = "a.sort()" // .sort(')).not.toMatch(/sort/);
  });
});
