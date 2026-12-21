import { useId } from "react";
import { MARK } from "./mark";

/** The Khwarizm star-and-tree mark (see mark.ts). */
export function BrandMark({ className }: { className?: string }) {
  const id = `mark${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox={MARK.viewBox} className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={MARK.from} />
          <stop offset="1" stopColor={MARK.to} />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${id})`} strokeWidth="1.5" strokeLinejoin="round">
        <path d={MARK.square} />
        <path d={MARK.diamond} />
      </g>
      <path d={MARK.edges} stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" opacity=".55" />
      {MARK.nodes.map((n) => (
        <circle key={n.cx * 100 + n.cy} cx={n.cx} cy={n.cy} r={MARK.r} fill={n.fill} />
      ))}
    </svg>
  );
}
