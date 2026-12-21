import { MARK } from "@/components/brand/mark";
import { ImageResponse } from "next/og";
import type { Scene, Tone } from "@/engine/types";

export const OG_SIZE = { width: 1200, height: 630 };

const TONE: Record<Tone, string> = {
  idle: "#52525b",
  active: "#3B82F6",
  success: "#10B981",
  compare: "#F59E0B",
  danger: "#F43F5E",
  ghost: "#3f3f46",
};

const NODE_W = 64;
const NODE_H = 40;
const CIRCLE = 52;

/** A static, flat drawing of a scene: edges as SVG lines, nodes as boxes on top. */
function MiniScene({ scene, width, height }: { scene: Scene; width: number; height: number }) {
  const nodes = scene.nodes.filter((n) => n.tone !== "ghost" || n.label !== "");
  const half = (n: (typeof nodes)[number]) => ({ w: (n.width ?? (n.shape === "circle" ? CIRCLE : NODE_W)) / 2, h: (n.height ?? (n.shape === "circle" ? CIRCLE : NODE_H)) / 2 });
  const xs = nodes.flatMap((n) => [n.x - half(n).w, n.x + half(n).w]);
  const ys = nodes.flatMap((n) => [n.y - half(n).h, n.y + half(n).h]);
  const minX = Math.min(...xs) - 12;
  const minY = Math.min(...ys) - 12;
  const k = Math.min(width / (Math.max(...xs) + 12 - minX), height / (Math.max(...ys) + 12 - minY), 2.2);
  const ox = (width - (Math.max(...xs) + 12 - minX) * k) / 2;
  const oy = (height - (Math.max(...ys) + 12 - minY) * k) / 2;
  const at = (x: number, y: number) => ({ x: ox + (x - minX) * k, y: oy + (y - minY) * k });
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return (
    <div style={{ position: "relative", display: "flex", width, height }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", left: 0, top: 0 }}>
        {scene.edges.map((e) => {
          const a = byId.get(e.from);
          const b = byId.get(e.to);
          if (!a || !b) return null;
          const p = at(a.x, a.y);
          const q = at(b.x, b.y);
          return <line key={e.id} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#71717a" strokeWidth={2.5} strokeDasharray={e.dashed ? "8 6" : undefined} />;
        })}
      </svg>
      {nodes.map((n) => {
        const { w, h } = half(n);
        const p = at(n.x, n.y);
        const tone = TONE[n.tone];
        return (
          <div
            key={n.id}
            style={{
              position: "absolute",
              left: p.x - w * k,
              top: p.y - h * k,
              width: w * 2 * k,
              height: h * 2 * k,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: n.shape === "circle" ? 999 : 10 * k,
              border: `${Math.max(2, 2 * k)}px solid ${n.tone === "idle" ? "#a1a1aa" : tone}`,
              background: n.tone === "idle" || n.tone === "ghost" ? "#18181b" : `${tone}33`,
              color: "#fafafa",
              fontSize: Math.min(15 * k, 34),
              fontWeight: 700,
            }}
          >
            {n.label === "∅" ? "Ø" : n.label}
          </div>
        );
      })}
    </div>
  );
}

function Logo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 34, fontWeight: 700, color: "#fafafa" }}>
      <svg width="52" height="52" viewBox={MARK.viewBox}>
        <defs>
          <linearGradient id="k" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={MARK.from} />
            <stop offset="1" stopColor={MARK.to} />
          </linearGradient>
        </defs>
        <path d={MARK.square} fill="none" stroke="url(#k)" strokeWidth="1.5" strokeLinejoin="round" />
        <path d={MARK.diamond} fill="none" stroke="url(#k)" strokeWidth="1.5" strokeLinejoin="round" />
        <path d={MARK.edges} stroke="#E5E7EB" strokeWidth="0.9" strokeLinecap="round" opacity="0.6" />
        {MARK.nodes.map((n) => (
          <circle key={n.cx * 100 + n.cy} cx={n.cx} cy={n.cy} r={MARK.r} fill={n.fill} />
        ))}
      </svg>
      <span style={{ backgroundImage: "linear-gradient(90deg, #fafafa 40%, #3B82F6 70%, #A855F7)", backgroundClip: "text", color: "transparent" }}>Khwarizm</span>
    </div>
  );
}

export function ogCard({ title, subtitle, badge, scene }: { title: string; subtitle: string; badge: string; scene?: Scene }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#09090b",
          backgroundImage: "radial-gradient(circle at 80% 30%, rgba(59,130,246,0.22), transparent 55%), radial-gradient(#27272a 1.5px, transparent 1.5px)",
          backgroundSize: "100% 100%, 28px 28px",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: scene ? 520 : 1072 }}>
          <Logo />
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex" }}>
              <div style={{ display: "flex", padding: "6px 16px", borderRadius: 999, border: "2px solid #3B82F6", color: "#93c5fd", fontSize: 22, fontWeight: 600 }}>{badge}</div>
            </div>
            <div style={{ display: "flex", fontSize: scene ? 64 : 76, fontWeight: 800, color: "#fafafa", lineHeight: 1.05 }}>{title}</div>
            <div style={{ display: "flex", fontSize: 28, color: "#a1a1aa", lineHeight: 1.35 }}>{subtitle}</div>
          </div>
          <div style={{ display: "flex", gap: 22, fontSize: 21, color: "#71717a" }}>
            <span style={{ color: "#10B981" }}>● step by step</span>
            <span style={{ color: "#F59E0B" }}>● real cost</span>
            <span style={{ color: "#3B82F6" }}>● EN · FR</span>
          </div>
        </div>
        {scene && (
          <div style={{ display: "flex", marginLeft: 32, alignItems: "center", justifyContent: "center", borderRadius: 28, border: "2px solid #27272a", background: "rgba(24,24,27,0.75)" }}>
            <MiniScene scene={scene} width={520} height={480} />
          </div>
        )}
      </div>
    ),
    OG_SIZE,
  );
}
