"use client";

import { AnimatePresence, motion, type Transition } from "framer-motion";
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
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
 * Smallest frame holding everything that is drawn (nodes, side labels, pointer tags),
 * so a three-node list fills a phone screen instead of floating in a 640px scene.
 * Scenes that already fill their frame keep it, which keeps the camera still.
 */
function fitViewBox(scene: Scene, labelOf: (p: ScenePointer) => string, showSub: boolean): string {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const add = (ax: number, ay: number, bx: number, by: number) => {
    x0 = Math.min(x0, ax);
    y0 = Math.min(y0, ay);
    x1 = Math.max(x1, bx);
    y1 = Math.max(y1, by);
  };
  const byId = new Map(scene.nodes.map((n) => [n.id, n]));
  for (const n of scene.nodes) {
    const { w, h } = sizeOf(n);
    add(n.x - w / 2, n.y - h / 2, n.x + w / 2, n.y + h / 2);
    if (n.sub && showSub) {
      const pos = n.subPos ?? (n.shape === "box" ? "left" : "below");
      const len = n.sub.length * 7;
      if (pos === "left") add(n.x - w / 2 - 10 - len, n.y - 8, n.x, n.y + 8);
      else if (pos === "above") add(n.x - len / 2, n.y - h / 2 - 20, n.x + len / 2, n.y);
      else add(n.x - len / 2, n.y, n.x + len / 2, n.y + h / 2 + 22);
    }
  }
  for (const p of scene.pointers) {
    const t = p.target ? byId.get(p.target) : undefined;
    const a = t ? { x: t.x, y: t.y, ...sizeOf(t) } : p.fallback ? { ...p.fallback, w: 0, h: 0 } : null;
    if (!a) continue;
    const len = (labelOf(p).length + (t ? 0 : 4)) * 7.5 + 10;
    const reach = 34;
    if (p.side === "right") add(a.x, a.y - 10, a.x + a.w / 2 + reach + len, a.y + 10);
    else if (p.side === "left") add(a.x - a.w / 2 - reach - len, a.y - 10, a.x, a.y + 10);
    else if (p.side === "top") add(a.x - len / 2, a.y - a.h / 2 - reach - 18, a.x + len / 2, a.y);
    else add(a.x - len / 2, a.y, a.x + len / 2, a.y + a.h / 2 + reach + 20);
  }
  if (!Number.isFinite(x0)) return `0 0 ${scene.width} ${scene.height}`;

  const pad = 18;
  let w = x1 - x0 + pad * 2;
  let h = y1 - y0 + pad * 2;
  let x = x0 - pad;
  let y = y0 - pad;
  const inside = x >= 0 && y >= 0 && x + w <= scene.width && y + h <= scene.height;
  if (inside && w >= scene.width * 0.9 && h >= scene.height * 0.9) return `0 0 ${scene.width} ${scene.height}`;
  // Never zoom a lone node to absurd sizes.
  const minW = scene.width / 1.8;
  const minH = scene.height / 1.8;
  if (w < minW) {
    x -= (minW - w) / 2;
    w = minW;
  }
  if (h < minH) {
    y -= (minH - h) / 2;
    h = minH;
  }
  return `${Math.round(x)} ${Math.round(y)} ${Math.round(w)} ${Math.round(h)}`;
}

const clampK = (k: number) => Math.min(3, Math.max(0.5, k));

/**
 * Generic renderer: draws any Scene. Nodes are keyed by id, so when a step moves a
 * node Framer Motion springs it to the new place: that motion *is* the lesson.
 * Mouse: ctrl+wheel zooms, drag pans. Touch: pinch zooms, drag pans once zoomed in.
 */
export function StructureCanvas({ scene, mode, locale, terms, glyph, annotation, interactive = true, className }: CanvasProps) {
  // Unique per canvas: two canvases on one page (Duel mode) must not share filter ids.
  const glowId = `glow${useId().replace(/:/g, "")}`;
  const nodeMap = useMemo(() => new Map(scene.nodes.map((n) => [n.id, n])), [scene.nodes]);
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; k: number } | null>(null);
  const labelOf = (p: ScenePointer) => terms[p.term]?.[mode][locale] ?? p.term;
  const viewBox = fitViewBox(scene, labelOf, mode === "engineer");

  const onWheel = (e: React.WheelEvent) => {
    if (!interactive || !e.ctrlKey) return; // plain wheel scrolls the page; ctrl/pinch zooms
    setView((v) => ({ ...v, k: clampK(v.k * (e.deltaY > 0 ? 0.9 : 1.1)) }));
  };
  const zoom = (factor: number) => setView((v) => ({ ...v, k: clampK(v.k * factor) }));
  const distance = () => {
    const [a, b] = [...touches.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const release = (e: React.PointerEvent) => {
    touches.current.delete(e.pointerId);
    if (touches.current.size < 2) pinch.current = null;
    if (touches.current.size === 0) drag.current = null;
  };

  return (
    <div className={`group/canvas relative h-full w-full ${className ?? ""}`}>
      <motion.svg
        initial={false}
        animate={{ viewBox }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
        preserveAspectRatio="xMidYMid meet"
        className={`h-full w-full select-none ${interactive ? "cursor-grab active:cursor-grabbing" : ""}`}
        // Let the page scroll vertically through the canvas until the learner zooms in.
        style={{ touchAction: interactive && view.k > 1 ? "none" : "pan-y" }}
        onWheel={onWheel}
        onPointerDown={(e) => {
          if (!interactive) return;
          touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (touches.current.size === 2) pinch.current = { dist: distance(), k: view.k };
          drag.current = { x: e.clientX - view.x, y: e.clientY - view.y };
          (e.target as Element).setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!touches.current.has(e.pointerId)) return;
          touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          const p = pinch.current;
          if (p && p.dist > 0) {
            const k = clampK((p.k * distance()) / p.dist);
            setView((v) => ({ ...v, k }));
          } else if (drag.current) {
            const d = drag.current;
            setView((v) => ({ ...v, x: e.clientX - d.x, y: e.clientY - d.y }));
          }
        }}
        onPointerUp={release}
        onPointerCancel={release}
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
          <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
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
              <NodeShape key={n.id} node={n} mode={mode} glyph={glyph} glowId={glowId} />
            ))}
          </AnimatePresence>

          {scene.pointers.map((p) => (
            <PointerTag key={p.id} pointer={p} target={p.target ? nodeMap.get(p.target) : undefined} label={labelOf(p)} />
          ))}
        </g>
      </motion.svg>
      {interactive && (
        <div className="absolute right-0 bottom-0 flex gap-1 opacity-80 transition focus-within:opacity-100 lg:opacity-0 lg:group-hover/canvas:opacity-100">
          {(
            [
              ["+", ZoomIn, () => zoom(1.25)],
              ["−", ZoomOut, () => zoom(0.8)],
              ["1:1", Maximize2, () => setView({ k: 1, x: 0, y: 0 })],
            ] as const
          ).map(([label, Icon, onClick]) => (
            <button
              key={label}
              onClick={onClick}
              aria-label={label}
              className="flex size-8 items-center justify-center rounded-lg border bg-panel/90 text-muted backdrop-blur hover:text-fg [&_svg]:size-3.5"
            >
              <Icon className="size-4" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NodeShape({ node, mode, glyph, glowId }: { node: SceneNode; mode: ViewMode; glyph?: string; glowId: string }) {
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
      filter={node.tone === "active" ? `url(#${glowId})` : undefined}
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
