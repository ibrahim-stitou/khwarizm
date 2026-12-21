"use client";

import { AnimatePresence, motion, type Transition } from "framer-motion";
import { useMemo, useRef, useState } from "react";
import type { Locale, Scene, SceneNode, ScenePointer, Term, Tone, ViewMode } from "@/engine/types";
import { TONE_COLOR } from "@/lib/utils";

const SPRING: Transition = { type: "spring", stiffness: 260, damping: 26, mass: 0.8 };
const NODE_W = 64;
const NODE_H = 40;

interface CanvasProps {
  scene: Scene;
  mode: ViewMode;
  locale: Locale;
  terms: Readonly<Record<string, Term>>;
  glyph?: string;
  annotation?: string;
  /** Disable wheel zoom / drag pan (landing preview). */
  interactive?: boolean;
  className?: string;
}

const sizeOf = (n: SceneNode) => ({ w: n.width ?? (n.shape === "circle" ? NODE_H : NODE_W), h: n.height ?? NODE_H });

/**
 * Generic renderer: draws any Scene. Nodes are keyed by id, so when a step moves a
 * node Framer Motion springs it to the new place: that motion *is* the lesson.
 */
export function StructureCanvas({ scene, mode, locale, terms, glyph, annotation, interactive = true, className }: CanvasProps) {
  const nodeMap = useMemo(() => new Map(scene.nodes.map((n) => [n.id, n])), [scene.nodes]);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);

  const onWheel = (e: React.WheelEvent) => {
    if (!interactive || !e.ctrlKey) return; // plain wheel scrolls the page; ctrl/pinch zooms
    setView((v) => ({ ...v, k: Math.min(3, Math.max(0.4, v.k * (e.deltaY > 0 ? 0.9 : 1.1))) }));
  };

  return (
    <div className={`relative h-full w-full ${className ?? ""}`}>
      <svg
        viewBox={`0 0 ${scene.width} ${scene.height}`}
        preserveAspectRatio="xMidYMid meet"
        className={`h-full w-full select-none ${interactive ? "cursor-grab active:cursor-grabbing" : ""}`}
        onWheel={onWheel}
        onPointerDown={(e) => {
          if (!interactive) return;
          drag.current = { x: e.clientX - view.x, y: e.clientY - view.y };
          (e.target as Element).setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current) setView((v) => ({ ...v, x: e.clientX - drag.current!.x, y: e.clientY - drag.current!.y }));
        }}
        onPointerUp={() => (drag.current = null)}
        onDoubleClick={() => setView({ k: 1, x: 0, y: 0 })}
        role="img"
        aria-label={annotation}
      >
        <defs>
          {(Object.keys(TONE_COLOR) as Tone[]).map((tone) => (
            <marker key={tone} id={`arrow-${tone}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={TONE_COLOR[tone]} />
            </marker>
          ))}
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`} style={{ transformOrigin: "center" }}>
          {/* Edges first so nodes sit on top. */}
          {scene.edges.map((e) => {
            const a = nodeMap.get(e.from);
            const b = nodeMap.get(e.to);
            if (!a || !b) return null;
            const [x1, y1, x2, y2] = clipSegment(a, b);
            return (
              <g key={e.id}>
                <motion.line
                  initial={false}
                  animate={{ x1, y1, x2, y2, stroke: TONE_COLOR[e.tone] }}
                  transition={SPRING}
                  strokeWidth={e.tone === "idle" ? 1.5 : 2.5}
                  strokeDasharray={e.dashed ? "6 5" : undefined}
                  markerEnd={e.undirected ? undefined : `url(#arrow-${e.tone})`}
                />
                {e.label && (
                  <motion.g initial={false} animate={{ x: (x1 + x2) / 2, y: (y1 + y2) / 2 }} transition={SPRING}>
                    <rect x={-(e.label.length * 3.4 + 7)} y={-9} width={e.label.length * 6.8 + 14} height={18} rx={9} className="fill-panel" stroke={TONE_COLOR[e.tone]} strokeWidth={1} />
                    <text textAnchor="middle" dominantBaseline="central" className="fill-fg font-mono text-[10.5px] font-semibold">
                      {e.label}
                    </text>
                  </motion.g>
                )}
              </g>
            );
          })}

          <AnimatePresence>
            {scene.nodes.map((n) => (
              <NodeShape key={n.id} node={n} mode={mode} glyph={glyph} />
            ))}
          </AnimatePresence>

          {scene.pointers.map((p) => (
            <PointerTag key={p.id} pointer={p} target={p.target ? nodeMap.get(p.target) : undefined} label={terms[p.term]?.[mode][locale] ?? p.term} />
          ))}
        </g>
      </svg>
    </div>
  );
}

function NodeShape({ node, mode, glyph }: { node: SceneNode; mode: ViewMode; glyph?: string }) {
  const { w, h } = sizeOf(node);
  const color = TONE_COLOR[node.tone];
  const isSlot = node.label === "";
  const fill = node.tone === "idle" ? "var(--node)" : node.tone === "ghost" ? "transparent" : color;
  const showGlyph = mode === "analogy" && glyph && !isSlot;
  const subPos = node.subPos ?? (node.shape === "box" ? "left" : "below");

  return (
    <motion.g
      initial={{ x: node.x, y: node.y - 24, opacity: 0, scale: 0.6 }}
      animate={{ x: node.x, y: node.y, opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.4, y: node.y - 30, transition: { duration: 0.35 } }}
      transition={SPRING}
      filter={node.tone === "active" ? "url(#glow)" : undefined}
    >
      {node.shape === "circle" ? (
        <motion.circle r={w / 2} animate={{ stroke: color, fill }} fillOpacity={node.tone === "idle" ? 1 : 0.16} strokeWidth={2} />
      ) : (
        <motion.rect
          x={-w / 2}
          y={-h / 2}
          width={w}
          height={h}
          rx={8}
          animate={{ stroke: color, fill }}
          transition={{ duration: 0.25 }}
          fillOpacity={node.tone === "idle" ? 1 : node.tone === "ghost" ? 0 : 0.16}
          strokeWidth={isSlot ? 1 : 2}
          strokeDasharray={node.tone === "ghost" ? "4 4" : undefined}
        />
      )}
      {!isSlot && (
        <text textAnchor="middle" dominantBaseline="central" className="fill-fg font-mono text-[14px] font-semibold">
          {node.label}
        </text>
      )}
      {showGlyph && (
        // Analogy badge: tucked on the corner so it never collides with the value.
        <text x={w / 2 - 3} y={-h / 2 + 3} textAnchor="middle" dominantBaseline="central" fontSize={12} aria-hidden>
          {glyph}
        </text>
      )}
      {node.sub && mode === "engineer" && (
        <text
          x={subPos === "left" ? -w / 2 - 8 : 0}
          y={subPos === "left" ? 0 : subPos === "above" ? -h / 2 - 10 : h / 2 + 13}
          textAnchor={subPos === "left" ? "end" : "middle"}
          dominantBaseline="central"
          className="fill-muted font-mono text-[10px]"
        >
          {node.sub}
        </text>
      )}
    </motion.g>
  );
}

function PointerTag({ pointer, target, label }: { pointer: ScenePointer; target?: SceneNode; label: string }) {
  const color = TONE_COLOR[pointer.tone];
  const anchor = target ?? (pointer.fallback ? { ...pointer.fallback, width: 0, height: 0, shape: "box" as const } : null);
  if (!anchor) return null;
  const w = (anchor.width ?? NODE_W) / 2;
  const h = (anchor.height ?? NODE_H) / 2;
  const gap = 34;
  const pos = {
    right: { x: anchor.x + w + gap, y: anchor.y, dx: -gap + 4, dy: 0, anchor: "start" as const },
    left: { x: anchor.x - w - gap, y: anchor.y, dx: gap - 4, dy: 0, anchor: "end" as const },
    top: { x: anchor.x, y: anchor.y - h - gap, dx: 0, dy: gap - 4, anchor: "middle" as const },
    bottom: { x: anchor.x, y: anchor.y + h + gap, dx: 0, dy: -gap + 4, anchor: "middle" as const },
  }[pointer.side];
  const text = target ? label : `${label} = ∅`;
  const textX = pos.anchor === "start" ? 6 : pos.anchor === "end" ? -6 : 0;
  const textY = pointer.side === "top" ? -8 : pointer.side === "bottom" ? 12 : 0;

  return (
    <motion.g initial={false} animate={{ x: pos.x, y: pos.y }} transition={SPRING}>
      <motion.line
        x1={0}
        y1={0}
        x2={pos.dx}
        y2={pos.dy}
        animate={{ stroke: color }}
        strokeWidth={2}
        strokeDasharray={target ? undefined : "3 3"}
        markerEnd={`url(#arrow-${pointer.tone})`}
      />
      <text x={textX} y={textY} textAnchor={pos.anchor} dominantBaseline="central" className="font-mono text-[12px] font-bold" style={{ fill: color }}>
        {text}
      </text>
    </motion.g>
  );
}

/** Shorten an edge so the arrow stops at the node border instead of its center. */
function clipSegment(a: SceneNode, b: SceneNode): [number, number, number, number] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ra = radius(a, dx / len, dy / len);
  const rb = radius(b, dx / len, dy / len);
  return [a.x + (dx / len) * ra, a.y + (dy / len) * ra, b.x - (dx / len) * (rb + 2), b.y - (dy / len) * (rb + 2)];
}

function radius(n: SceneNode, ux: number, uy: number): number {
  const { w, h } = sizeOf(n);
  if (n.shape === "circle") return w / 2;
  const tx = ux === 0 ? Infinity : w / 2 / Math.abs(ux);
  const ty = uy === 0 ? Infinity : h / 2 / Math.abs(uy);
  return Math.min(tx, ty);
}
