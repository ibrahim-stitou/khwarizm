import { describe, expect, it } from "vitest";
import { STRUCTURES } from "@/structures/registry";
import {
  buildDaily,
  dailyNumber,
  dailyXp,
  isRight,
  rotate,
  seeded,
  shareText,
  shiftDay,
  streakOf,
  untilTomorrow,
  DAILY_EPOCH,
  PERFECT_XP,
  DAILY_XP,
} from "./daily";
import { SCENARIOS } from "./scenarios";
import { TRACE_KINDS, tracePuzzle } from "./trace";

const pools = {
  questions: STRUCTURES.flatMap((s) => s.quiz.map((question) => ({ slug: s.meta.slug, question }))),
  scenarios: SCENARIOS,
};

describe("trace puzzles", () => {
  it("every kind gives four distinct choices with the answer among them, for many seeds", () => {
    for (const kind of TRACE_KINDS)
      for (let i = 0; i < 300; i++) {
        const p = tracePuzzle(kind, seeded(`${kind}:${i}`));
        expect(p.choices, `${kind} #${i}`).toHaveLength(4);
        expect(new Set(p.choices).size, `${kind} #${i}`).toBe(4);
        expect(p.choices[p.answer], `${kind} #${i}`).toBeDefined();
        expect(p.steps.length).toBeGreaterThan(0);
        expect(getSlug(p.slug), p.slug).toBe(true);
      }
  });

  it("answers are what the real operations give", () => {
    for (let i = 0; i < 100; i++) {
      const stack = tracePuzzle("stack", seeded(`s${i}`));
      const st: number[] = [];
      for (const op of stack.ops) if (op === "pop()") st.pop();
      else st.push(Number(/\d+/.exec(op)![0]));
      expect(stack.choices[stack.answer]).toBe(String(st.at(-1)));

      const queue = tracePuzzle("queue", seeded(`q${i}`));
      const q: number[] = [];
      for (const op of queue.ops) if (op === "dequeue()") q.shift();
      else q.push(Number(/\d+/.exec(op)![0]));
      expect(queue.choices[queue.answer]).toBe(String(q[0]));

      const hash = tracePuzzle("hash", seeded(`h${i}`));
      const slots = Array<number | null>(7).fill(null);
      let last = -1;
      for (const op of hash.ops) {
        const k = Number(/\d+/.exec(op)![0]);
        let s = k % 7;
        while (slots[s] !== null) s = (s + 1) % 7;
        slots[s] = k;
        last = s;
      }
      expect(hash.choices[hash.answer]).toBe(String(last));
    }
  });

  it("the BFS answer starts at A and visits every vertex once", () => {
    for (let i = 0; i < 100; i++) {
      const p = tracePuzzle("bfs", seeded(`b${i}`));
      const order = p.choices[p.answer]!.split(" → ");
      expect(order[0]).toBe("A");
      expect(new Set(order).size).toBe(6);
      // Never offers the right answer as the "other" traversal.
      expect(p.explain.en.endsWith(`${p.choices[p.answer]}.`)).toBe(false);
    }
  });
});

const getSlug = (slug: string) => STRUCTURES.some((s) => s.meta.slug === slug);

describe("daily challenge", () => {
  it("is the same for everyone on a day, and different the next day", () => {
    const a = buildDaily("2027-01-10", pools);
    const b = buildDaily("2027-01-10", pools);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    const c = buildDaily("2027-01-11", pools);
    expect(c.number).toBe(a.number + 1);
    expect(c.rounds[0].question.id === a.rounds[0].question.id && c.rounds[1].scenario.id === a.rounds[1].scenario.id).toBe(false);
  });

  it("numbers days from the epoch", () => {
    expect(dailyNumber(DAILY_EPOCH)).toBe(1);
    expect(dailyNumber("2027-01-01")).toBe(10);
    expect(shiftDay("2027-03-31", 1)).toBe("2027-04-01");
    expect(shiftDay("2028-03-01", -1)).toBe("2028-02-29");
  });

  it("walks every item of a pool before repeating one", () => {
    const pool = ["a", "b", "c", "d", "e"];
    const firstCycle = new Set(Array.from({ length: 5 }, (_, n) => rotate(pool, n, "x")));
    expect(firstCycle.size).toBe(5);
  });

  it("checks answers against the shuffled display order", () => {
    const d = buildDaily("2027-02-02", pools);
    const [concept, choose, trace] = d.rounds;
    const shown = concept.order.indexOf(concept.question.answer);
    expect(isRight(concept, shown)).toBe(true);
    expect(isRight(concept, (shown + 1) % concept.order.length)).toBe(false);
    expect(isRight(choose, choose.scenario.answer)).toBe(true);
    expect(isRight(trace, trace.puzzle.answer)).toBe(true);
  });

  it("counts the streak, forgives an unplayed today, and remembers the best", () => {
    const daily = { "2027-01-01": "111", "2027-01-02": "000", "2027-01-03": "101", "2027-01-05": "110", "2027-01-06": "011", "2027-01-07": "1" };
    expect(streakOf(daily, "2027-01-06")).toEqual({ current: 2, best: 3, doneToday: true, atRisk: false });
    // Today half done: yesterday's streak is still alive, but at risk.
    expect(streakOf(daily, "2027-01-07")).toEqual({ current: 2, best: 3, doneToday: false, atRisk: true });
    // A missed day breaks it.
    expect(streakOf(daily, "2027-01-08").current).toBe(0);
    expect(streakOf({}, "2027-01-08")).toEqual({ current: 0, best: 0, doneToday: false, atRisk: false });
  });

  it("gives XP per right answer and a bonus for a perfect day", () => {
    expect(dailyXp("101")).toBe(2 * DAILY_XP);
    expect(dailyXp("111")).toBe(3 * DAILY_XP + PERFECT_XP);
    expect(dailyXp(undefined)).toBe(0);
  });

  it("shares a spoiler-free grid", () => {
    const d = buildDaily("2027-01-01", pools);
    expect(shareText(d, "101", 4, "Khwarizm")).toBe("Khwarizm #10 · 2/3 · 🔥 4\n🧠🟩 🧭🟥 🔍🟩\nhttps://khwarizm-one.vercel.app/daily/");
  });

  it("opens the next challenge at local midnight", () => {
    expect(untilTomorrow(new Date(2027, 0, 1, 23, 0, 0))).toBe(3_600_000);
  });
});
