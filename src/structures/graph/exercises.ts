import type { Exercise } from "@/engine/types";

const ring = { A: ["B", "C"], B: ["A", "D"], C: ["A", "D"], D: ["B", "C", "E"], E: ["D"] };
const split = { A: ["B"], B: ["A"], C: [] };

export const exercises: readonly Exercise[] = [
  {
    id: "graph-bfs",
    title: { en: "Breadth-first order", fr: "Ordre en largeur" },
    prompt: {
      en: "The graph is an adjacency list: `{ A: [\"B\", \"C\"], … }`. Return the nodes in the order a breadth-first search from `start` visits them, taking neighbours in listed order.",
      fr: "Le graphe est une liste d'adjacence : `{ A: [\"B\", \"C\"], … }`. Renvoyez les nœuds dans l'ordre où un parcours en largeur depuis `start` les visite, voisins pris dans l'ordre de la liste.",
    },
    entry: "bfsOrder",
    params: [{ name: "graph" }, { name: "start" }],
    starter: `function bfsOrder(graph, start) {
  // …
}
`,
    solution: `function bfsOrder(graph, start) {
  const seen = new Set([start]);
  const queue = [start];
  const order = [];
  while (queue.length) {
    const node = queue.shift();
    order.push(node);
    for (const next of graph[node]) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return order;
}
`,
    hints: [
      { en: "A queue holds the frontier; a Set remembers who was already discovered.", fr: "Une file contient la frontière ; un Set retient qui a déjà été découvert." },
      { en: "Mark a node as seen when you enqueue it, not when you dequeue it, or it gets queued twice.", fr: "Marquez un nœud vu quand vous l'enfilez, pas quand vous le défilez, sinon il est enfilé deux fois." },
    ],
    tests: [
      { args: [ring, "A"], expected: ["A", "B", "C", "D", "E"] },
      { args: [ring, "E"], expected: ["E", "D", "B", "C", "A"] },
      { args: [split, "A"], expected: ["A", "B"] },
      { args: [split, "C"], expected: ["C"] },
    ],
  },
  {
    id: "graph-hops",
    title: { en: "Fewest hops", fr: "Le moins de sauts" },
    prompt: {
      en: "Return the smallest number of edges from `from` to `to`, or `-1` if `to` cannot be reached.",
      fr: "Renvoyez le plus petit nombre d'arêtes de `from` à `to`, ou `-1` si `to` est inaccessible.",
    },
    entry: "hops",
    params: [{ name: "graph" }, { name: "from" }, { name: "to" }],
    starter: `function hops(graph, from, to) {
  // …
}
`,
    solution: `function hops(graph, from, to) {
  const dist = new Map([[from, 0]]);
  const queue = [from];
  while (queue.length) {
    const node = queue.shift();
    if (node === to) return dist.get(node);
    for (const next of graph[node]) {
      if (!dist.has(next)) {
        dist.set(next, dist.get(node) + 1);
        queue.push(next);
      }
    }
  }
  return -1;
}
`,
    hints: [
      { en: "BFS reaches nodes in order of distance: the first time you meet `to` is the shortest.", fr: "Le BFS atteint les nœuds par distance croissante : la première rencontre de `to` est la plus courte." },
      { en: "Store each node's distance: neighbour = distance of the current node + 1.", fr: "Stockez la distance de chaque nœud : voisin = distance du nœud courant + 1." },
    ],
    tests: [
      { args: [ring, "A", "E"], expected: 3 },
      { args: [ring, "B", "C"], expected: 2 },
      { args: [ring, "A", "A"], expected: 0 },
      { args: [split, "A", "C"], expected: -1 },
    ],
  },
];
