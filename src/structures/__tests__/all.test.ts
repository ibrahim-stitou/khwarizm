import { describe, expect, it } from "vitest";
import type { AnyStructure, OpaqueState } from "@/engine/define";
import { decodeLink, encodeLink } from "@/engine/deeplink";
import type { OpArg, OpRecord } from "@/engine/types";
import { totalCost } from "@/engine/types";
import { createAvl, isBalanced, type AvlState } from "../avl/logic";
import { avl } from "../avl";
import { bst } from "../bst";
import { createHeap, isHeap, type HeapState } from "../heap/logic";
import { heap } from "../heap";
import { inorder, type BstState } from "../bst/logic";
import { STRUCTURES } from "../registry";
import { parseSeed } from "@/components/lab/useLab";
import { mergeProgress, parseProgress, serializeProgress } from "@/lib/progressFile";

/** Runs ops headlessly, exactly like the lab does, and returns state + history. */
function play(s: AnyStructure, seed: readonly number[], ops: readonly { op: string; arg: OpArg }[]) {
  let state: OpaqueState = s.create(seed);
  const history: OpRecord[] = [];
  for (const { op, arg } of ops) {
    const def = s.operations.find((o) => o.id === op);
    if (!def) throw new Error(`${s.meta.slug}: unknown op ${op}`);
    const n = s.size(state);
    const res = def.run(state, arg);
    expect(res.steps.length).toBeGreaterThan(0);
    const last = res.steps[res.steps.length - 1];
    history.push({ op, arg: def.input.kind === "none" ? null : arg, cost: last ? totalCost(last.cost) : 0, n, ...(res.outcome ? { outcome: res.outcome } : {}) });
    state = res.state;
  }
  return { state, history };
}

describe("registry", () => {
  it("has unique slugs, sorted by learning order", () => {
    const slugs = STRUCTURES.map((s) => s.meta.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const orders = STRUCTURES.map((s) => s.meta.order);
    expect([...orders].sort((a, b) => a - b)).toEqual(orders);
  });

  it("has unique mission ids across all structures, with all three levels", () => {
    const ids = STRUCTURES.flatMap((s) => s.challenges.map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of STRUCTURES) expect(new Set(s.challenges.map((c) => c.level))).toEqual(new Set([1, 2, 3]));
  });
});

describe.each(STRUCTURES.map((s) => [s.meta.slug, s] as const))("%s", (_slug, s) => {
  it("renders its default seed", () => {
    const scene = s.render(s.create(s.defaultSeed));
    expect(scene.nodes.length).toBeGreaterThan(0);
  });

  it("every operation produces steps with captions that exist in both languages", () => {
    for (const op of s.operations) {
      const arg = op.input.kind === "none" ? null : (s.sampleArg ?? 42);
      const res = op.run(s.create(s.defaultSeed), arg);
      expect(res.steps.length, op.id).toBeGreaterThan(0);
      for (const step of res.steps) {
        const msg = s.messages[step.caption.key];
        expect(msg, `${op.id}: ${step.caption.key}`).toBeDefined();
        expect(msg?.fr, `${op.id}: ${step.caption.key}`).toBeTruthy();
        if (step.prediction) {
          expect(s.messages[step.prediction.question.key], step.prediction.question.key).toBeDefined();
          expect(step.prediction.choices[step.prediction.answer]).toBeDefined();
        }
        for (const p of step.scene.panels ?? []) expect(s.messages[p.title], p.title).toBeDefined();
      }
      expect(s.code[op.snippet ?? op.id], `code for ${op.id}`).toBeDefined();
    }
  });

  it("each 'Show me' demo actually solves its own mission", () => {
    for (const c of s.challenges.filter((x) => x.demo)) {
      const { state, history } = play(s, c.setup ?? s.defaultSeed, c.demo ?? []);
      expect(c.check({ state, history, predicted: 0 }), c.id).toBe(true);
    }
  });

  it("no mission is already solved before the learner does anything", () => {
    for (const c of s.challenges) {
      const state = s.create(c.setup ?? s.defaultSeed);
      expect(c.check({ state, history: [], predicted: 0 }), c.id).toBe(false);
    }
  });
});

describe("invariants under random operations", () => {
  const rand = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31), seed / 2 ** 31);

  it("heap order holds after any inserts and extracts", () => {
    const r = rand(7);
    for (let t = 0; t < 30; t++) {
      const ops = Array.from({ length: 20 }, () => (r() < 0.6 ? { op: "insert", arg: Math.floor(r() * 99) } : { op: "extract", arg: null }));
      const { state } = play(heap, createHeap([]).items.map((i) => i.value), ops);
      expect(isHeap((state as unknown as HeapState).items)).toBe(true);
    }
  });

  it("AVL stays balanced, even with sorted inserts", () => {
    const sorted = Array.from({ length: 14 }, (_, i) => ({ op: "insert", arg: i * 5 }));
    const { state } = play(avl, createAvl([]).root ? [] : [], sorted);
    expect(isBalanced((state as unknown as AvlState).root)).toBe(true);
  });

  it("BST in-order traversal is sorted after inserts and deletes", () => {
    const r = rand(3);
    const ops = Array.from({ length: 40 }, () => ({ op: r() < 0.65 ? "insert" : "delete", arg: Math.floor(r() * 30) }));
    const { state } = play(bst, [15], ops);
    const values = inorder((state as unknown as BstState).root);
    expect(values).toEqual([...values].sort((a, b) => a - b));
  });
});

describe("deep links", () => {
  it("round-trips numbers and text arguments", () => {
    const history: OpRecord[] = [
      { op: "insert", arg: 12, cost: 1, n: 0 },
      { op: "search", arg: "care", cost: 1, n: 1 },
      { op: "pop", arg: null, cost: 1, n: 1 },
    ];
    const link = decodeLink(new URLSearchParams(encodeLink([3, 8], history)));
    expect(link.seed).toEqual([3, 8]);
    expect(link.ops).toEqual([
      { op: "insert", arg: 12 },
      { op: "search", arg: "care" },
      { op: "pop", arg: null },
    ]);
  });
});

describe("custom starting values", () => {
  it("parses commas, spaces and semicolons", () => {
    expect(parseSeed(bst, "8, 3 10;1")).toEqual({ ok: true, seed: [8, 3, 10, 1] });
  });
  it("rejects junk, out-of-range and oversize input", () => {
    expect(parseSeed(bst, "  ")).toEqual({ ok: false, error: "empty" });
    expect(parseSeed(bst, "8, x")).toEqual({ ok: false, error: "number" });
    expect(parseSeed(bst, String(bst.limits.valueMax + 1))).toEqual({ ok: false, error: "range" });
    const many = Array.from({ length: bst.limits.maxSize + 1 }, () => bst.limits.valueMin).join(",");
    expect(parseSeed(bst, many)).toEqual({ ok: false, error: "tooMany" });
  });
  it("every structure that allows custom values can build from its own default seed text", () => {
    for (const s of STRUCTURES.filter((x) => x.customSeed !== false)) {
      const res = parseSeed(s, s.defaultSeed.join(", "));
      expect(res.ok, s.meta.slug).toBe(true);
    }
  });
});

describe("progress file", () => {
  const sample = { completed: { "bst:plant": "2026-12-01T10:00:00.000Z" }, practice: { bst: 4 }, predictions: { right: 3, total: 5 }, review: { bst: { box: 2, due: "2026-12-05", passes: 1 } }, daily: { "2026-12-23": "101", "2026-12-24": "1" } };
  it("round-trips", () => {
    expect(parseProgress(serializeProgress(sample))).toEqual(sample);
  });
  it("rejects foreign files and drops malformed entries", () => {
    expect(parseProgress("not json")).toBeNull();
    expect(parseProgress(JSON.stringify({ completed: {} }))).toBeNull();
    const dirty = JSON.stringify({ kind: "structuraflow/progress", completed: { "bst:plant": "nope", "<script>": "2026-01-01" }, practice: { bst: -2, avl: 3 }, predictions: { right: 9, total: 2 }, daily: { "2026-12-23": "1111", tomorrow: "1", "2026-12-24": "01" } });
    expect(parseProgress(dirty)).toEqual({ completed: {}, practice: { avl: 3 }, predictions: { right: 2, total: 2 }, review: {}, daily: { "2026-12-24": "01" } });
  });
  it("merges without losing work", () => {
    const other = { completed: { "bst:plant": "2026-11-01T10:00:00.000Z", "avl:rotate": "2026-12-02T10:00:00.000Z" }, practice: { bst: 2, avl: 7 }, predictions: { right: 1, total: 2 }, review: { bst: { box: 1, due: "2026-12-09", passes: 0 }, avl: { box: 3, due: "2026-12-20", passes: 2 } }, daily: { "2026-12-23": "1", "2026-12-24": "110", "2026-12-22": "000" } };
    expect(mergeProgress(sample, other)).toEqual({
      completed: { "bst:plant": "2026-11-01T10:00:00.000Z", "avl:rotate": "2026-12-02T10:00:00.000Z" },
      practice: { bst: 4, avl: 7 },
      predictions: { right: 3, total: 5 },
      review: { bst: { box: 2, due: "2026-12-05", passes: 1 }, avl: { box: 3, due: "2026-12-20", passes: 2 } },
      daily: { "2026-12-22": "000", "2026-12-23": "101", "2026-12-24": "110" },
    });
  });
});
