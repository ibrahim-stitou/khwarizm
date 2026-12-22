import { createRecorder, msg } from "@/engine/recorder";
import type { OperationDef, OperationResult, PanelItem, Scene, SceneEdge, SceneNode, Tone } from "@/engine/types";

/**
 * Small graphs ("maps"): three weighted, undirected road maps and one directed,
 * acyclic course plan. The seed picks the map, operations run classic algorithms;
 * the side panels show the auxiliary structure each one relies on (queue, stack,
 * distance table, candidate edges, union-find groups).
 */
interface MapDef {
  readonly name: string;
  /** Edges go one way (a → b): prerequisites, dependencies. */
  readonly directed?: boolean;
  readonly nodes: Record<string, { x: number; y: number }>;
  readonly edges: readonly [string, string, number][];
}

export const MAPS: readonly MapDef[] = [
  {
    name: "city",
    nodes: { A: { x: 80, y: 90 }, B: { x: 240, y: 50 }, C: { x: 400, y: 90 }, D: { x: 130, y: 240 }, E: { x: 300, y: 200 }, F: { x: 470, y: 250 }, G: { x: 260, y: 330 } },
    edges: [
      ["A", "B", 4],
      ["A", "D", 2],
      ["B", "C", 5],
      ["B", "E", 3],
      ["C", "F", 2],
      ["D", "E", 6],
      ["D", "G", 7],
      ["E", "F", 4],
      ["E", "G", 1],
      ["F", "G", 8],
    ],
  },
  {
    name: "trap",
    nodes: { A: { x: 70, y: 190 }, B: { x: 230, y: 70 }, C: { x: 230, y: 310 }, D: { x: 400, y: 70 }, E: { x: 400, y: 310 }, F: { x: 520, y: 190 } },
    edges: [
      ["A", "B", 9],
      ["B", "F", 9],
      ["A", "C", 1],
      ["C", "E", 1],
      ["E", "D", 1],
      ["D", "F", 1],
      ["B", "D", 2],
    ],
  },
  {
    name: "ring",
    nodes: { A: { x: 300, y: 50 }, B: { x: 470, y: 130 }, C: { x: 470, y: 280 }, D: { x: 300, y: 350 }, E: { x: 130, y: 280 }, F: { x: 130, y: 130 }, H: { x: 300, y: 200 } },
    edges: [
      ["A", "B", 3],
      ["B", "C", 3],
      ["C", "D", 3],
      ["D", "E", 3],
      ["E", "F", 3],
      ["F", "A", 3],
      ["H", "A", 5],
      ["H", "C", 5],
      ["H", "E", 5],
    ],
  },
  {
    // A → B means "take A before B".
    name: "courses",
    directed: true,
    nodes: { A: { x: 60, y: 190 }, B: { x: 190, y: 80 }, C: { x: 190, y: 300 }, D: { x: 330, y: 190 }, E: { x: 330, y: 340 }, F: { x: 450, y: 250 }, G: { x: 550, y: 120 } },
    edges: [
      ["A", "B", 1],
      ["A", "C", 1],
      ["B", "D", 1],
      ["C", "D", 1],
      ["C", "E", 1],
      ["D", "F", 1],
      ["E", "F", 1],
      ["D", "G", 1],
      ["F", "G", 1],
    ],
  },
];

export interface GraphState {
  map: number;
}

export const createGraph = (seed: readonly number[]): GraphState => ({ map: (((Math.trunc(seed[0] ?? 0)) % MAPS.length) + MAPS.length) % MAPS.length });

const mapOf = (s: GraphState) => MAPS[s.map] ?? MAPS[0]!;
export const nodeIds = (s: GraphState) => Object.keys(mapOf(s).nodes).sort();

export const isDirected = (s: GraphState) => Boolean(mapOf(s).directed);

/** Neighbours reachable from `id` (outgoing edges only on a directed map). */
export function neighbours(s: GraphState, id: string): { id: string; w: number }[] {
  const directed = isDirected(s);
  const out: { id: string; w: number }[] = [];
  for (const [a, b, w] of mapOf(s).edges) {
    if (a === id) out.push({ id: b, w });
    else if (b === id && !directed) out.push({ id: a, w });
  }
  return out.sort((x, y) => x.id.localeCompare(y.id));
}

const edgeId = (a: string, b: string) => (a < b ? `${a}-${b}` : `${b}-${a}`);
type PanelDef = { id: string; title: string; kind: "queue" | "stack" | "list" | "table"; items: PanelItem[] };

interface Opts {
  tones?: Record<string, Tone>;
  edgeTones?: Record<string, Tone>;
  subs?: Record<string, string>;
  cur?: string | null;
  panels?: PanelDef[];
  note?: { key: string; tone: Tone; params?: Record<string, string | number> };
}

export function graphScene(s: GraphState, o: Opts = {}): Scene {
  const m = mapOf(s);
  const nodes: SceneNode[] = Object.entries(m.nodes).map(([id, p]) => ({
    id,
    label: id,
    x: p.x,
    y: p.y,
    tone: o.tones?.[id] ?? "idle",
    shape: "circle",
    width: 42,
    height: 42,
    ...(o.subs?.[id] !== undefined ? { sub: o.subs[id] } : {}),
  }));
  const edges: SceneEdge[] = m.edges.map(([a, b, w]) => ({
    id: edgeId(a, b),
    from: a,
    to: b,
    tone: o.edgeTones?.[edgeId(a, b)] ?? "idle",
    // A course plan has no costs: the arrow is the information.
    ...(m.directed ? {} : { label: String(w), undirected: true }),
  }));
  return {
    width: 600,
    height: 390,
    nodes,
    edges,
    pointers: o.cur ? [{ id: "cur", term: "cur", target: o.cur, tone: "active", side: "top" }] : [],
    ...(o.panels ? { panels: o.panels } : {}),
    ...(o.note ? { annotation: { msg: msg(o.note.key, o.note.params), tone: o.note.tone } } : {}),
  };
}

const sanitizeNode = (s: GraphState, raw: unknown): string | null => {
  const id = String(raw ?? "").trim().toUpperCase().slice(0, 1);
  return mapOf(s).nodes[id] ? id : null;
};

function invalid(s: GraphState, raw: unknown): OperationResult<GraphState> {
  const rec = createRecorder();
  const ids = nodeIds(s).join(", ");
  rec.snap(graphScene(s, { note: { key: "graph.badStart", tone: "danger", params: { ids } } }), null, msg("graph.badStart", { ids, raw: String(raw ?? "") }));
  return { state: s, steps: rec.steps, outcome: "invalid" };
}

function traverse(s: GraphState, raw: unknown, kind: "bfs" | "dfs"): OperationResult<GraphState> {
  const start = sanitizeNode(s, raw);
  if (!start) return invalid(s, raw);
  const rec = createRecorder();
  const tones: Record<string, Tone> = {};
  const edgeTones: Record<string, Tone> = {};
  const order: string[] = [];
  const frontier: string[] = [start];
  const discovered = new Set([start]);
  tones[start] = "compare";
  const panels = () => [
    { id: "frontier", title: kind === "bfs" ? "panel.queue" : "panel.stack", kind: kind === "bfs" ? ("queue" as const) : ("stack" as const), items: frontier.map((id) => ({ id: `f-${id}`, label: id, tone: "compare" as Tone })) },
    { id: "order", title: "panel.order", kind: "list" as const, items: order.map((id, i) => ({ id: `o-${id}`, label: id, tone: (i === order.length - 1 ? "active" : "success") as Tone })) },
  ];
  const ids = nodeIds(s);
  const choices = ids.filter((x) => x !== start).slice(0, 4);
  const firstNb = neighbours(s, start)[0]?.id;
  const lastGuess = (() => {
    // simulate to know the order for the prediction
    const sim: string[] = [];
    const seen = new Set([start]);
    const f = [start];
    while (f.length) {
      const n = kind === "bfs" ? f.shift()! : f.pop()!;
      sim.push(n);
      const nbs = neighbours(s, n).map((x) => x.id);
      for (const nb of kind === "bfs" ? nbs : [...nbs].reverse())
        if (!seen.has(nb)) {
          seen.add(nb);
          f.push(nb);
        }
    }
    return sim;
  })();
  const second = lastGuess[1];
  const pool = second ? [...new Set([second, firstNb, ...choices].filter((x): x is string => !!x))].slice(0, 4).sort() : [];
  rec.snap(
    graphScene(s, { tones, cur: start, panels: panels() }),
    "init",
    msg(kind === "bfs" ? "bfs.init" : "dfs.init", { start }),
    second && pool.length > 1 ? { question: msg("trav.predict", { start }), choices: pool, answer: pool.indexOf(second), explain: msg(kind === "bfs" ? "bfs.predict.explain" : "dfs.predict.explain", { node: second }) } : undefined,
  );
  while (frontier.length) {
    const n = kind === "bfs" ? frontier.shift()! : frontier.pop()!;
    rec.read();
    order.push(n);
    tones[n] = "active";
    rec.snap(graphScene(s, { tones, edgeTones, cur: n, panels: panels() }), "visit", msg(kind === "bfs" ? "bfs.visit" : "dfs.visit", { node: n }));
    const nbs = neighbours(s, n).map((x) => x.id);
    // DFS pushes in reverse so the alphabetically first neighbour is explored first
    for (const nb of kind === "bfs" ? nbs : [...nbs].reverse()) {
      rec.compare();
      if (discovered.has(nb)) continue;
      discovered.add(nb);
      frontier.push(nb);
      tones[nb] = "compare";
      edgeTones[edgeId(n, nb)] = "active";
      rec.write();
      rec.snap(graphScene(s, { tones, edgeTones, cur: n, panels: panels() }), "discover", msg(kind === "bfs" ? "bfs.discover" : "dfs.discover", { node: nb, from: n }));
    }
    tones[n] = "success";
  }
  rec.snap(graphScene(s, { tones, edgeTones, panels: panels() }), "done", msg(kind === "bfs" ? "bfs.done" : "dfs.done", { order: order.join(" → "), n: order.length }));
  return { state: s, steps: rec.steps, outcome: kind };
}

function dijkstra(s: GraphState, raw: unknown): OperationResult<GraphState> {
  const start = sanitizeNode(s, raw);
  if (!start) return invalid(s, raw);
  const rec = createRecorder();
  const ids = nodeIds(s);
  const dist: Record<string, number> = Object.fromEntries(ids.map((id) => [id, Infinity]));
  const prev: Record<string, string | null> = Object.fromEntries(ids.map((id) => [id, null]));
  const done = new Set<string>();
  dist[start] = 0;
  const tones: Record<string, Tone> = {};
  const edgeTones: Record<string, Tone> = {};
  const fmt = (d: number) => (d === Infinity ? "∞" : String(d));
  const subs = () => Object.fromEntries(ids.map((id) => [id, fmt(dist[id]!)]));
  const table = (hl?: string) => [
    {
      id: "dist",
      title: "panel.dist",
      kind: "table" as const,
      items: ids.map((id) => ({
        id: `d-${id}`,
        label: id,
        sub: `${fmt(dist[id]!)}${prev[id] ? ` ← ${prev[id]}` : ""}`,
        tone: (id === hl ? "active" : done.has(id) ? "success" : dist[id] === Infinity ? "ghost" : "compare") as Tone,
      })),
    },
  ];
  rec.snap(graphScene(s, { tones: { [start]: "active" }, subs: subs(), cur: start, panels: table(start) }), "init", msg("dij.init", { start }));
  let firstRelax = true;
  for (;;) {
    let u: string | null = null;
    for (const id of ids) {
      rec.compare();
      if (!done.has(id) && dist[id]! < Infinity && (u === null || dist[id]! < dist[u]!)) u = id;
    }
    if (u === null) break;
    done.add(u);
    tones[u] = "active";
    if (prev[u]) edgeTones[edgeId(prev[u]!, u)] = "success";
    rec.read();
    rec.snap(graphScene(s, { tones, edgeTones, subs: subs(), cur: u, panels: table(u) }), "pick", msg("dij.pick", { node: u, d: dist[u]! }));
    for (const { id: v, w } of neighbours(s, u)) {
      if (done.has(v)) continue;
      rec.read();
      rec.compare();
      const cand = dist[u]! + w;
      const better = cand < dist[v]!;
      const old = dist[v]!;
      const prediction =
        firstRelax && old !== Infinity
          ? { question: msg("dij.predict", { v, u, w, old: fmt(old) }), choices: ["✓", "✗"], answer: better ? 0 : 1, explain: msg("dij.predict.explain", { du: dist[u]!, w, cand, old: fmt(old) }) }
          : undefined;
      if (prediction) firstRelax = false;
      if (better) {
        dist[v] = cand;
        prev[v] = u;
        rec.write();
      }
      const et = { ...edgeTones, [edgeId(u, v)]: better ? ("compare" as Tone) : ("danger" as Tone) };
      rec.snap(
        graphScene(s, { tones: { ...tones, [v]: better ? "compare" : "danger" }, edgeTones: et, subs: subs(), cur: u, panels: table(v) }),
        "relax",
        msg(better ? "dij.relax" : "dij.keep", { u, v, du: dist[u]!, w, cand, old: fmt(old) }),
        prediction,
      );
    }
    tones[u] = "success";
  }
  rec.snap(graphScene(s, { tones, edgeTones, subs: subs(), panels: table() }), "done", msg("dij.done", { start }));
  const trap = mapOf(s).name === "trap" && start === "A";
  return { state: s, steps: rec.steps, outcome: trap ? "dijkstra-trap" : "dijkstra" };
}

/** An algorithm that needs the other kind of map explains why, instead of failing silently. */
function wrongMap(s: GraphState, key: string): OperationResult<GraphState> {
  const rec = createRecorder();
  rec.snap(graphScene(s, { note: { key, tone: "danger" } }), null, msg(key));
  return { state: s, steps: rec.steps, outcome: "invalid" };
}

/** Kahn's algorithm: repeatedly take a node with no remaining prerequisite. */
function topoSort(s: GraphState): OperationResult<GraphState> {
  if (!isDirected(s)) return wrongMap(s, "topo.undirected");
  const rec = createRecorder();
  const ids = nodeIds(s);
  const indeg: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  for (const [, b] of mapOf(s).edges) indeg[b] = (indeg[b] ?? 0) + 1;
  const tones: Record<string, Tone> = {};
  const edgeTones: Record<string, Tone> = {};
  const order: string[] = [];
  const queue = ids.filter((id) => indeg[id] === 0);
  for (const id of queue) tones[id] = "compare";
  const subs = () => Object.fromEntries(ids.filter((id) => !order.includes(id)).map((id) => [id, `in ${indeg[id]}`]));
  const panels = (): PanelDef[] => [
    { id: "ready", title: "panel.ready", kind: "queue", items: queue.map((id) => ({ id: `q-${id}`, label: id, tone: "compare" as Tone })) },
    { id: "order", title: "panel.topo", kind: "list", items: order.map((id, i) => ({ id: `o-${id}`, label: id, tone: (i === order.length - 1 ? "active" : "success") as Tone })) },
  ];
  // Prediction: the node with the most prerequisites.
  const busiest = [...ids].sort((a, b) => indeg[b]! - indeg[a]! || a.localeCompare(b))[0]!;
  const counts = ["0", "1", "2", "3"];
  rec.snap(
    graphScene(s, { tones, subs: subs(), panels: panels() }),
    "init",
    msg("topo.init", { ready: queue.join(", ") }),
    { question: msg("topo.predict", { node: busiest }), choices: counts, answer: Math.min(indeg[busiest]!, 3), explain: msg("topo.predict.explain", { node: busiest, n: indeg[busiest]! }) },
  );
  while (queue.length) {
    const u = queue.shift()!;
    rec.read();
    order.push(u);
    tones[u] = "active";
    rec.snap(graphScene(s, { tones, edgeTones, subs: subs(), cur: u, panels: panels() }), "take", msg("topo.take", { node: u }));
    for (const { id: v } of neighbours(s, u)) {
      indeg[v] = indeg[v]! - 1;
      edgeTones[edgeId(u, v)] = "success";
      rec.write();
      const ready = indeg[v] === 0;
      if (ready) {
        queue.push(v);
        tones[v] = "compare";
      }
      rec.snap(graphScene(s, { tones, edgeTones, subs: subs(), cur: u, panels: panels() }), "unlock", msg(ready ? "topo.ready" : "topo.dec", { from: u, node: v, n: indeg[v]! }));
    }
    tones[u] = "success";
  }
  const cycle = order.length < ids.length;
  rec.snap(graphScene(s, { tones, edgeTones, panels: panels() }), "done", msg(cycle ? "topo.cycle" : "topo.done", { order: order.join(" → ") }));
  return { state: s, steps: rec.steps, outcome: cycle ? "topo-cycle" : "topo" };
}

const edgeLabel = (a: string, b: string, w: number) => `${a}–${b} · ${w}`;

/** Prim: grow one tree, always adding the cheapest edge that leaves it. */
function prim(s: GraphState, raw: unknown): OperationResult<GraphState> {
  if (isDirected(s)) return wrongMap(s, "mst.directed");
  const start = sanitizeNode(s, raw);
  if (!start) return invalid(s, raw);
  const rec = createRecorder();
  const ids = nodeIds(s);
  const inTree = new Set([start]);
  const tones: Record<string, Tone> = { [start]: "success" };
  const edgeTones: Record<string, Tone> = {};
  let total = 0;
  const crossing = () =>
    mapOf(s)
      .edges.filter(([a, b]) => inTree.has(a) !== inTree.has(b))
      .sort((x, y) => x[2] - y[2] || edgeId(x[0], x[1]).localeCompare(edgeId(y[0], y[1])));
  const panels = (pick?: string): PanelDef[] => [
    {
      id: "cand",
      title: "panel.crossing",
      kind: "table",
      items: crossing().map(([a, b, w]) => ({ id: `c-${edgeId(a, b)}`, label: edgeLabel(a, b, w), tone: (edgeId(a, b) === pick ? "active" : "compare") as Tone })),
    },
  ];
  const first = crossing();
  const firstChoices = first.slice(0, 4).map(([a, b, w]) => edgeLabel(a, b, w));
  rec.snap(
    graphScene(s, { tones, edgeTones: Object.fromEntries(first.map(([a, b]) => [edgeId(a, b), "compare" as Tone])), cur: start, panels: panels() }),
    "init",
    msg("prim.init", { start }),
    firstChoices.length > 1
      ? { question: msg("prim.predict", { start }), choices: [...firstChoices].sort(), answer: [...firstChoices].sort().indexOf(firstChoices[0]!), explain: msg("prim.predict.explain", { edge: firstChoices[0]! }) }
      : undefined,
  );
  while (inTree.size < ids.length) {
    const cands = crossing();
    for (let i = 0; i < cands.length; i++) rec.compare();
    const best = cands[0];
    if (!best) break;
    const [a, b, w] = best;
    const outside = inTree.has(a) ? b : a;
    inTree.add(outside);
    total += w;
    tones[outside] = "success";
    edgeTones[edgeId(a, b)] = "success";
    rec.write();
    const view = { ...edgeTones, ...Object.fromEntries(crossing().map(([x, y]) => [edgeId(x, y), "compare" as Tone])) };
    rec.snap(graphScene(s, { tones, edgeTones: view, cur: outside, panels: panels(edgeId(a, b)) }), "add", msg("prim.add", { edge: edgeLabel(a, b, w), node: outside, total }));
  }
  rec.snap(graphScene(s, { tones, edgeTones, panels: [] }), "done", msg("mst.done", { total, n: inTree.size - 1 }));
  return { state: s, steps: rec.steps, outcome: "prim" };
}

/** Kruskal: cheapest edges first, skipping any that would close a cycle (union-find decides). */
function kruskal(s: GraphState): OperationResult<GraphState> {
  if (isDirected(s)) return wrongMap(s, "mst.directed");
  const rec = createRecorder();
  const ids = nodeIds(s);
  const parent: Record<string, string> = Object.fromEntries(ids.map((id) => [id, id]));
  // `root` is for drawing the panel; `find` is the algorithm, and the only one that counts as work.
  const root = (x: string): string => (parent[x] === x ? x : root(parent[x]!));
  const find = (x: string): string => {
    while (parent[x] !== x) {
      rec.read();
      x = parent[x]!;
    }
    return x;
  };
  const sorted = [...mapOf(s).edges].sort((x, y) => x[2] - y[2] || edgeId(x[0], x[1]).localeCompare(edgeId(y[0], y[1])));
  const tones: Record<string, Tone> = {};
  const edgeTones: Record<string, Tone> = {};
  let total = 0;
  let kept = 0;
  const groups = (): PanelItem[] => {
    const by: Record<string, string[]> = {};
    for (const id of ids) (by[root(id)] ??= []).push(id);
    return Object.values(by).map((m) => ({ id: `g-${m.join("")}`, label: `{${m.join(", ")}}`, tone: (m.length > 1 ? "success" : "ghost") as Tone }));
  };
  const panels = (i: number): PanelDef[] => [
    { id: "edges", title: "panel.sorted", kind: "list", items: sorted.slice(i).map(([a, b, w], k) => ({ id: `e-${edgeId(a, b)}`, label: edgeLabel(a, b, w), tone: (k === 0 ? "active" : "idle") as Tone })) },
    { id: "groups", title: "panel.groups", kind: "list", items: groups() },
  ];
  rec.snap(graphScene(s, { tones, edgeTones, panels: panels(0) }), "init", msg("kru.init", { n: sorted.length }));
  let asked = false;
  for (let i = 0; i < sorted.length && kept < ids.length - 1; i++) {
    const [a, b, w] = sorted[i]!;
    const ra = find(a);
    const rb = find(b);
    rec.compare();
    const joins = ra !== rb;
    // Ask once, on the first edge that would close a loop: the heart of Kruskal.
    const prediction =
      !joins && !asked ? { question: msg("kru.predict", { edge: edgeLabel(a, b, w) }), choices: ["✓", "✗"], answer: 1, explain: msg("kru.predict.explain", { a, b }) } : undefined;
    if (prediction) asked = true;
    const look = { ...edgeTones, [edgeId(a, b)]: "active" as Tone };
    rec.snap(graphScene(s, { tones: { ...tones, [a]: "compare", [b]: "compare" }, edgeTones: look, panels: panels(i) }), "consider", msg("kru.consider", { edge: edgeLabel(a, b, w), ra, rb }), prediction);
    if (joins) {
      parent[rb] = ra;
      rec.write();
      total += w;
      kept++;
      tones[a] = "success";
      tones[b] = "success";
      edgeTones[edgeId(a, b)] = "success";
      rec.snap(graphScene(s, { tones, edgeTones, panels: panels(i + 1) }), "join", msg("kru.join", { edge: edgeLabel(a, b, w), total }));
    } else {
      edgeTones[edgeId(a, b)] = "ghost";
      rec.snap(graphScene(s, { tones, edgeTones: { ...edgeTones, [edgeId(a, b)]: "danger" }, panels: panels(i + 1) }), "skip", msg("kru.skip", { edge: edgeLabel(a, b, w), a, b }));
    }
  }
  rec.snap(graphScene(s, { tones, edgeTones, panels: [] }), "done", msg("mst.done", { total, n: kept }));
  return { state: s, steps: rec.steps, outcome: "kruskal" };
}

function nextMap(s: GraphState): OperationResult<GraphState> {
  const rec = createRecorder();
  const next = { map: (s.map + 1) % MAPS.length };
  rec.snap(graphScene(next), null, msg(`map.${mapOf(next).name}`));
  return { state: next, steps: rec.steps, outcome: `map-${mapOf(next).name}` };
}

const node = { kind: "text", maxLength: 1 } as const;

export const graphOperations: readonly OperationDef<GraphState>[] = [
  { id: "bfs", label: { en: "BFS from", fr: "BFS depuis" }, input: node, complexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)" }, run: (s, a) => traverse(s, a, "bfs") },
  { id: "dfs", label: { en: "DFS from", fr: "DFS depuis" }, input: node, complexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)" }, run: (s, a) => traverse(s, a, "dfs") },
  { id: "dijkstra", label: { en: "Dijkstra from", fr: "Dijkstra depuis" }, input: node, complexity: { best: "O(E log V)", average: "O(E log V)", worst: "O(E log V)" }, run: (s, a) => dijkstra(s, a) },
  { id: "topo", label: { en: "Topological sort", fr: "Tri topologique" }, input: { kind: "none" }, complexity: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)" }, run: (s) => topoSort(s) },
  { id: "prim", label: { en: "Prim from", fr: "Prim depuis" }, input: node, complexity: { best: "O(E log V)", average: "O(E log V)", worst: "O(E log V)" }, run: (s, a) => prim(s, a) },
  { id: "kruskal", label: { en: "Kruskal", fr: "Kruskal" }, input: { kind: "none" }, complexity: { best: "O(E log V)", average: "O(E log V)", worst: "O(E log V)" }, run: (s) => kruskal(s) },
  { id: "nextMap", label: { en: "Next map", fr: "Carte suivante" }, input: { kind: "none" }, complexity: { best: "O(1)", average: "O(1)", worst: "O(1)" }, snippet: "bfs", run: (s) => nextMap(s) },
];
