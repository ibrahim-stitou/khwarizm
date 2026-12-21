import type { SceneEdge, SceneNode, Tone } from "./types";

export const hex = (n: number, pad = 4) => `0x${n.toString(16).padStart(pad, "0")}`;

/** Deep copy so operations can mutate freely without touching the caller's state. */
export const clone = <T>(value: T): T => structuredClone(value);

/**
 * Deterministic pseudo-random heap address for a node id: scattered on purpose,
 * so the memory strip shows why linked structures are cache-unfriendly.
 */
export function heapAddress(seq: number): number {
  const mixed = (Math.imul(seq + 1, 2654435761) >>> 0) % 0x3c0;
  return 0x2000 + mixed * 0x10;
}

/** Tone lookup with default. */
export const toneOf = (tones: Readonly<Record<string, Tone>>, id: string, fallback: Tone = "idle"): Tone => tones[id] ?? fallback;

export interface BinaryNode {
  id: string;
  value: number;
  left: BinaryNode | null;
  right: BinaryNode | null;
}

/**
 * Classic "in-order rank" tree layout: x = position in sorted order, y = depth.
 * Never overlaps, and makes the BST property visible (left is literally left).
 */
export function layoutBinaryTree<N extends BinaryNode>(
  root: N | null,
  opts: { width: number; top?: number; levelGap?: number; minGap?: number },
): { positions: Map<string, { x: number; y: number; depth: number }>; height: number } {
  const order: { node: N; depth: number }[] = [];
  const walk = (n: N | null, depth: number) => {
    if (!n) return;
    walk(n.left as N | null, depth + 1);
    order.push({ node: n, depth });
    walk(n.right as N | null, depth + 1);
  };
  walk(root, 0);
  const top = opts.top ?? 50;
  const levelGap = opts.levelGap ?? 72;
  const gap = Math.max(opts.minGap ?? 44, Math.min(80, (opts.width - 60) / Math.max(1, order.length)));
  const totalW = gap * (order.length - 1);
  const startX = opts.width / 2 - totalW / 2;
  const positions = new Map<string, { x: number; y: number; depth: number }>();
  let maxDepth = 0;
  order.forEach(({ node, depth }, i) => {
    maxDepth = Math.max(maxDepth, depth);
    positions.set(node.id, { x: startX + i * gap, y: top + depth * levelGap, depth });
  });
  return { positions, height: top + maxDepth * levelGap + 70 };
}

/** Nodes + parent→child edges for a laid-out binary tree. */
export function binaryTreeScene<N extends BinaryNode>(
  root: N | null,
  positions: Map<string, { x: number; y: number }>,
  tones: Readonly<Record<string, Tone>>,
  sub?: (n: N) => string | undefined,
): { nodes: SceneNode[]; edges: SceneEdge[] } {
  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];
  const walk = (n: N | null) => {
    if (!n) return;
    const p = positions.get(n.id);
    if (!p) return;
    const s = sub?.(n);
    nodes.push({ id: n.id, label: String(n.value), x: p.x, y: p.y, tone: toneOf(tones, n.id), shape: "circle", ...(s ? { sub: s } : {}) });
    for (const child of [n.left, n.right] as (N | null)[]) {
      if (!child) continue;
      const edgeId = `${n.id}->${child.id}`;
      edges.push({ id: edgeId, from: n.id, to: child.id, tone: toneOf(tones, edgeId) });
      walk(child);
    }
  };
  walk(root);
  return { nodes, edges };
}
