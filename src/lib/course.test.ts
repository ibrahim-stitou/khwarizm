import { describe, expect, it } from "vitest";
import { getStructure } from "@/structures/registry";
import { CHAPTERS, chapterFor, chapterSlug, COURSE_PROBLEMS } from "./course";
import { piecesOf, spansOf, type Block } from "./courseContent";
import { readChapter } from "./courseFiles";
import { parseProgress, serializeProgress } from "./progressFile";
import { xpOf } from "./xp";

const all = CHAPTERS.map((ch) => ({ ch, text: readChapter(ch.n) }));

describe("course", () => {
  it("gives every chapter its own address", () => {
    const slugs = CHAPTERS.map(chapterSlug);
    expect(new Set(slugs).size).toBe(36);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(chapterSlug(chapterFor("hash-table")!)).toBe("hash-tables");
  });

  it("has the same structure in both languages", () => {
    for (const { text } of all) {
      const shape = (blocks: Block[]) => piecesOf(blocks).map((p) => (p.kind === "block" ? p.block.k : `${p.kind}`));
      expect(shape(text.fr)).toEqual(shape(text.en));
    }
  });

  it("turns every solved problem into an exercise", () => {
    for (const locale of ["en", "fr"] as const) {
      const solved = all.flatMap(({ text }) => piecesOf(text[locale])).filter((p) => p.kind === "solved");
      expect(solved.map((p) => p.problem.n)).toEqual(Array.from({ length: COURSE_PROBLEMS }, (_, i) => i + 1));
      for (const { problem } of solved) {
        expect(problem.code.start, problem.title).toBeTruthy();
        expect(problem.code.out, problem.title).toBeTruthy();
        expect(problem.statement).not.toMatch(/^\*\*/);
      }
    }
  });

  it("loses no text when grouping", () => {
    const strings = (v: unknown): string[] => (typeof v === "string" ? v.split("\n") : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
    for (const { ch, text } of all) {
      const kept = new Set(strings(piecesOf(text.en)));
      const lost = text.en
        .flatMap((b) => strings(b.k === "problem" ? b.title : b))
        .filter((s) => !kept.has(s) && !kept.has(s.replace(/^\*\*(Problem|Idea|Complexity)\.\*\*\s*/, "")));
      // Card questions lose only their block kind.
      expect(lost.filter((s) => s !== "q" && s !== "p"), `chapter ${ch.n}`).toEqual([]);
    }
  });

  it("links only to labs that exist", () => {
    for (const { practice } of CHAPTERS) {
      const slug = practice && /^\/lab\/(.+)\/$/.exec(practice)?.[1];
      if (slug) expect(getStructure(slug), slug).toBeDefined();
    }
  });

  it("splits bold and code", () => {
    expect(spansOf("**Use `a**b`** now")).toEqual([
      { t: "Use ", bold: true, code: false },
      { t: "a**b", bold: true, code: true },
      { t: " now", bold: false, code: false },
    ]);
    for (const { text } of all) for (const b of [...text.en, ...text.fr]) if ("t" in b) expect(spansOf(b.t).filter((s) => !s.code).map((s) => s.t).join("")).not.toMatch(/\*\*|`/);
  });

  it("counts course work as progress, and keeps it in the progress file", () => {
    const completed = { "chapter:1": "2026-01-01T00:00:00.000Z", "solve:3": "2026-01-01T00:00:00.000Z", "card:2": "2026-01-01T00:00:00.000Z", "lc:217": "2026-01-01T00:00:00.000Z" };
    const data = { completed, practice: {}, predictions: { right: 0, total: 0 }, review: {}, daily: {} };
    expect(xpOf([], data)).toBe(30);
    expect(parseProgress(serializeProgress(data))?.completed).toEqual(completed);
  });
});
