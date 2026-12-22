import { describe, expect, it } from "vitest";
import { getStructure } from "@/structures/registry";
import { SCENARIOS } from "./scenarios";

const filled = (t: { en: string; fr: string }) => t.en.trim().length > 0 && t.fr.trim().length > 0;

describe("which-structure scenarios", () => {
  it("have unique ids, enough of them, and a fair spread of answers", () => {
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(16);
    expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(SCENARIOS.length);
    expect(new Set(SCENARIOS.map((s) => s.answer)).size).toBeGreaterThanOrEqual(9);
  });

  it.each(SCENARIOS.map((s) => [s.id, s] as const))("%s offers 4 real structures, including the answer", (_id, s) => {
    expect(s.options).toHaveLength(4);
    expect(new Set(s.options).size).toBe(4);
    expect(s.options).toContain(s.answer);
    for (const slug of s.options) expect(getStructure(slug), slug).toBeDefined();
    expect(filled(s.prompt) && filled(s.explain)).toBe(true);
  });
});
