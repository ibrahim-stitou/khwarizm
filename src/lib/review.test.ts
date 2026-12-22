import { describe, expect, it } from "vitest";
import { STRUCTURES } from "@/structures/registry";
import { day, deal, daysUntil, dueToday, schedule } from "./review";

const at = (iso: string) => new Date(`${iso}T21:30:00`);

describe("spaced review", () => {
  it("passing the quiz the first time schedules a review tomorrow, failing schedules nothing", () => {
    expect(schedule(undefined, true, at("2026-12-22"))).toEqual({ box: 1, due: "2026-12-23", passes: 0 });
    expect(schedule(undefined, false, at("2026-12-22"))).toBeUndefined();
  });

  it("each review passed on time moves up a box and waits longer", () => {
    let card = schedule(undefined, true, at("2026-12-22"))!;
    card = schedule(card, true, at("2026-12-23"))!;
    expect(card).toEqual({ box: 2, due: "2026-12-26", passes: 1 });
    card = schedule(card, true, at("2026-12-26"))!;
    expect(card).toEqual({ box: 3, due: "2027-01-02", passes: 2 });
  });

  it("a failed review goes back to box 1, an early one changes nothing", () => {
    const card = { box: 3, due: "2027-01-02", passes: 2 };
    expect(schedule(card, true, at("2026-12-30"))).toBe(card);
    expect(schedule(card, false, at("2027-01-03"))).toEqual({ box: 1, due: "2027-01-04", passes: 2 });
  });

  it("stays in the top box", () => {
    expect(schedule({ box: 5, due: "2027-01-01", passes: 9 }, true, at("2027-01-01"))).toEqual({ box: 5, due: "2027-01-31", passes: 10 });
  });

  it("lists what is due, most overdue first, and counts days left", () => {
    const review = { bst: { box: 2, due: "2026-12-20", passes: 1 }, heap: { box: 1, due: "2026-12-18", passes: 0 }, avl: { box: 1, due: "2026-12-25", passes: 0 } };
    expect(dueToday(review, at("2026-12-22"))).toEqual(["heap", "bst"]);
    expect(daysUntil(review.avl, at("2026-12-22"))).toBe(3);
    expect(day(at("2026-03-05"))).toBe("2026-03-05");
  });

  it("deals every question once, with each choice kept", () => {
    const pool = STRUCTURES[0]!.quiz;
    const dealt = deal(pool, pool.length);
    expect(new Set(dealt.map((d) => d.question.id)).size).toBe(pool.length);
    for (const d of dealt) expect([...d.order].sort()).toEqual(d.question.choices.map((_, i) => i));
  });
});
