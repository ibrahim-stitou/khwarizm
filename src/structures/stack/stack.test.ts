import { describe, expect, it } from "vitest";
import { parseSnippet } from "@/engine/code";
import { decodeLink, encodeLink } from "@/engine/deeplink";
import { totalCost } from "@/engine/types";
import { stackCode } from "./code";
import { stackMessages } from "./content";
import { createStack, MAX_SIZE, stackOperations } from "./logic";

const op = (id: string) => stackOperations.find((o) => o.id === id)!;

describe("stack", () => {
  it("pushes in O(1) while there is room", () => {
    const r = op("push").run(createStack([1, 2]), 9);
    expect(r.state.items.map((i) => i.value)).toEqual([1, 2, 9]);
    expect(r.outcome).toBe("pushed");
    expect(totalCost(r.steps.at(-1)!.cost)).toBeLessThan(6);
  });

  it("doubles the buffer when full and copies every element", () => {
    const r = op("push").run(createStack([1, 2, 3, 4]), 5);
    expect(r.outcome).toBe("resized");
    expect(r.state.capacity).toBe(8);
    expect(r.steps.filter((s) => s.line === "copy")).toHaveLength(4);
  });

  it("pops LIFO and reports underflow on empty", () => {
    const r = op("pop").run(createStack([1, 2, 3]), null);
    expect(r.state.items.map((i) => i.value)).toEqual([1, 2]);
    const p = r.steps.find((s) => s.prediction)?.prediction;
    expect(p && p.choices[p.answer]).toBe("3");
    expect(op("pop").run(createStack([]), null).outcome).toBe("underflow");
  });

  it("enforces the visual limit", () => {
    const full = createStack(Array.from({ length: MAX_SIZE }, (_, i) => i));
    expect(op("push").run(full, 1).outcome).toBe("limit");
  });

  it("is deterministic (time travel relies on it)", () => {
    const s = createStack([4, 5, 6, 7]);
    expect(JSON.stringify(op("push").run(s, 1))).toBe(JSON.stringify(op("push").run(s, 1)));
  });

  it("only references existing messages and code anchors", () => {
    const anchors = new Set(Object.values(stackCode).flatMap((src) => parseSnippet(src.pseudo ?? "").map((l) => l.anchor)));
    for (const o of stackOperations) {
      for (const arg of [5, null]) {
        for (const seed of [[], [1, 2, 3, 4], [1]]) {
          for (const s of o.run(createStack(seed), arg).steps) {
            expect(stackMessages[s.caption.key], s.caption.key).toBeDefined();
            if (s.line) expect(anchors.has(s.line), s.line).toBe(true);
          }
        }
      }
    }
  });
});

describe("deep links", () => {
  it("round-trips seed and ops", () => {
    const q = encodeLink([1, 2], [{ op: "push", arg: 7, cost: 3, n: 2 }, { op: "pop", arg: null, cost: 2, n: 3 }]);
    expect(decodeLink(new URLSearchParams(q))).toEqual({ seed: [1, 2], ops: [{ op: "push", arg: 7 }, { op: "pop", arg: null }] });
  });
});
