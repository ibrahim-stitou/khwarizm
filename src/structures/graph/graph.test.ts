import { describe, expect, it } from "vitest";
import { createGraph, graphOperations, MAPS, type GraphState } from "./logic";

const run = (op: string, s: GraphState, arg: unknown = null) => graphOperations.find((o) => o.id === op)!.run(s, arg as never);
const last = (r: ReturnType<typeof run>) => r.steps[r.steps.length - 1]!.caption;
const undirected = MAPS.map((m, i) => [m.name, i] as const).filter(([, i]) => !MAPS[i]!.directed);

describe("graph: spanning trees", () => {
  it.each(undirected)("Prim and Kruskal agree on the cheapest total on %s", (_name, i) => {
    const s = createGraph([i]);
    const p = last(run("prim", s, "A"));
    const k = last(run("kruskal", s));
    expect(p.key).toBe("mst.done");
    expect(k.params?.total).toBe(p.params?.total);
    expect(k.params?.n).toBe(Object.keys(MAPS[i]!.nodes).length - 1);
  });

  it("City's minimum spanning tree weighs 16 (1 + 2 + 2 + 3 + 4 + 4)", () => {
    expect(last(run("kruskal", createGraph([0]))).params?.total).toBe(16);
  });

  it("refuses to build a spanning tree on the directed course map", () => {
    const courses = MAPS.findIndex((m) => m.directed);
    expect(run("prim", createGraph([courses]), "A").outcome).toBe("invalid");
    expect(run("kruskal", createGraph([courses])).outcome).toBe("invalid");
  });
});

describe("graph: topological sort", () => {
  it("orders every course after all its prerequisites", () => {
    const courses = MAPS.findIndex((m) => m.directed);
    const r = run("topo", createGraph([courses]));
    expect(r.outcome).toBe("topo");
    const order = String(last(r).params?.order).split(" → ");
    expect(order).toHaveLength(Object.keys(MAPS[courses]!.nodes).length);
    for (const [a, b] of MAPS[courses]!.edges) expect(order.indexOf(a)).toBeLessThan(order.indexOf(b));
  });

  it("explains that it needs one-way edges on a road map", () => {
    expect(run("topo", createGraph([0])).outcome).toBe("invalid");
  });

  it("BFS on the directed map only follows arrows forward", () => {
    const courses = MAPS.findIndex((m) => m.directed);
    const r = run("bfs", createGraph([courses]), "D");
    expect(String(last(r).params?.order)).toBe("D → F → G");
  });
});
