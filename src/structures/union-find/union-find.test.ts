import { describe, expect, it } from "vitest";
import { pairOf } from "@/lib/pair";
import { createUnionFind, groupsOf, N, unionFindOperations, type UnionFindState } from "./logic";

const run = (op: string, s: UnionFindState, arg: unknown = null) => unionFindOperations.find((o) => o.id === op)!.run(s, arg as never);
const rootOf = (s: UnionFindState, x: number): number => (s.parent[x] === x ? x : rootOf(s, s.parent[x]!));

describe("union-find", () => {
  it("starts with every element alone", () => {
    const s = createUnionFind([]);
    expect(groupsOf(s)).toHaveLength(N);
  });

  it("union merges two groups and connected sees it", () => {
    const s = run("union", createUnionFind([]), "1 2").state;
    expect(groupsOf(s)).toHaveLength(N - 1);
    expect(run("connected", s, "2 1").outcome).toBe("connected");
    expect(run("connected", s, "1 3").outcome).toBe("apart");
    expect(run("union", s, "2 1").outcome).toBe("same");
  });

  it("union by rank hangs the shorter tree under the taller one", () => {
    const s = createUnionFind([0, 1, 2, 3, 0, 2]); // 0 has rank 2
    const r = run("union", s, "5 3");
    const top = rootOf(r.state, 5);
    expect(top).toBe(0);
    expect(r.state.rank[0]).toBe(2);
  });

  it("find compresses the path it walks", () => {
    const s = createUnionFind([0, 1, 2, 3, 0, 2]); // 3 → 2 → 0
    expect(s.parent[3]).toBe(2);
    const r = run("find", s, 3);
    expect(r.outcome).toBe("compressed");
    expect(r.state.parent[3]).toBe(0);
    expect(run("find", r.state, 3).outcome).toBe("found");
  });

  it("9 useful unions make one group; ranks stay logarithmic", () => {
    let s = createUnionFind([]);
    for (let i = 1; i < N; i++) s = run("union", s, `0 ${i}`).state;
    expect(groupsOf(s)).toHaveLength(1);
    expect(Math.max(...s.rank)).toBeLessThanOrEqual(Math.floor(Math.log2(N)));
  });

  it("reaching rank 3 takes pairs of pairs of pairs", () => {
    let s = createUnionFind([]);
    for (const p of ["0 1", "2 3", "4 5", "6 7", "0 2", "4 6", "0 4"]) s = run("union", s, p).state;
    expect(Math.max(...s.rank)).toBe(3);
  });

  it("rejects bad input", () => {
    const s = createUnionFind([]);
    expect(run("find", s, 12).outcome).toBe("invalid");
    expect(run("union", s, "1").outcome).toBe("invalid");
  });

  it("reads a pair typed in several ways", () => {
    expect(pairOf("3 7", 0, 9)).toEqual([3, 7]);
    expect(pairOf("3,7", 0, 9)).toEqual([3, 7]);
    expect(pairOf("37", 0, 9)).toEqual([3, 7]);
    expect(pairOf("3", 0, 9)).toBeNull();
    expect(pairOf("3 12", 0, 9)).toBeNull();
  });
});
