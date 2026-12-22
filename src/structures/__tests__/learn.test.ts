import { describe, expect, it } from "vitest";
import type { LocalizedText } from "@/engine/types";
import { STRUCTURES } from "../registry";

const filled = (t: LocalizedText) => t.en.trim().length > 0 && t.fr.trim().length > 0;

describe.each(STRUCTURES.map((s) => [s.meta.slug, s] as const))("%s learning content", (_slug, s) => {
  it("says when to use it, when not to, and which interview classics it unlocks", () => {
    expect(s.guide.useWhen.length).toBeGreaterThanOrEqual(2);
    expect(s.guide.avoidWhen.length).toBeGreaterThanOrEqual(2);
    expect(s.guide.interview.length).toBeGreaterThanOrEqual(3);
    for (const t of [...s.guide.useWhen, ...s.guide.avoidWhen]) expect(filled(t), t.en).toBe(true);
    for (const p of s.guide.interview) expect(filled(p.title) && filled(p.idea), p.title.en).toBe(true);
  });
});
