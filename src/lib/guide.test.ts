import { describe, expect, it } from "vitest";
import type { OpRecord } from "@/engine/types";
import { STRUCTURES } from "@/structures/registry";
import { nextDemoStep, resumePoint } from "./guide";

const rec = (op: string, arg: OpRecord["arg"]): OpRecord => ({ op, arg, cost: 1, n: 0 });

describe("nextDemoStep", () => {
  const beginner = STRUCTURES.flatMap((s) => s.challenges).find((c) => c.level === 1 && (c.demo?.length ?? 0) >= 2)!;
  const [first, second] = beginner.demo!;

  it("starts with the demo's first action", () => {
    expect(nextDemoStep(beginner, [])).toEqual(first);
  });

  it("moves on once that action is done, even after a detour", () => {
    expect(nextDemoStep(beginner, [rec("__detour__", null), rec(first!.op, first!.arg)])).toEqual(second);
  });

  it("keeps the suggestion when the value is wrong", () => {
    if (first!.arg === null) return;
    expect(nextDemoStep(beginner, [rec(first!.op, typeof first!.arg === "number" ? first!.arg + 1 : `${first!.arg}x`)])).toEqual(first);
  });

  it("gives nothing past the demo or above level 1", () => {
    expect(nextDemoStep(beginner, beginner.demo!.map((d) => rec(d.op, d.arg)))).toBeNull();
    const harder = STRUCTURES.flatMap((s) => s.challenges).find((c) => c.level > 1 && c.demo);
    expect(nextDemoStep(harder, [])).toBeNull();
  });
});

describe("resumePoint", () => {
  it("starts a new learner at the first structure's first mission", () => {
    const r = resumePoint({})!;
    expect(r.structure).toBe(STRUCTURES[0]);
    expect(r.started).toBe(false);
    expect(r.href).toBe(`/lab/${STRUCTURES[0]!.meta.slug}/?challenge=${STRUCTURES[0]!.challenges.find((c) => c.level === 1)!.id}`);
  });

  it("goes back to the structure of the latest mission", () => {
    const later = STRUCTURES[3]!.challenges[0]!;
    expect(resumePoint({ [later.id]: "2026-02-01T10:00:00.000Z" })!.structure).toBe(STRUCTURES[3]);
  });

  it("skips mastered structures", () => {
    const done = Object.fromEntries(STRUCTURES[0]!.challenges.map((c) => [c.id, "2026-01-01"]));
    expect(resumePoint(done)!.structure).toBe(STRUCTURES[1]);
  });
});
