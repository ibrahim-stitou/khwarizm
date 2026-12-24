import type { Block, FigureBlock, Tone } from "@/lib/courseContent";
import { spansOf } from "@/lib/courseContent";
import { cn } from "@/lib/utils";
import { CircleAlert, Info, Lightbulb, MessagesSquare } from "lucide-react";

/** A line of course text, with its bold and code. */
export function Rich({ children }: { children: string }) {
  return spansOf(children).map((s, i) => {
    const text = s.code ? <code className="rounded bg-panel-2 px-1 py-0.5 font-mono text-[0.88em] [overflow-wrap:anywhere]">{s.t}</code> : s.t;
    return s.bold ? <strong key={i} className="font-semibold text-fg">{text}</strong> : <span key={i}>{text}</span>;
  });
}

/** The PDF's colours, by name, so diagrams follow the light and dark themes (see globals.css). */
const INK: Record<string, string> = {
  "#1f2937": "ink", "#94a3b8": "line", "#64748b": "soft", "#2454d6": "blue", "#15803d": "green", "#c2410c": "orange", "#b91c1c": "red", "#7c3aed": "purple", "#0f766e": "teal", "#a16207": "brown",
  "#ffffff": "paper", "#dbe7ff": "blue-bg", "#d0f4dc": "green-bg", "#ffe3c7": "orange-bg", "#ffd6d6": "red-bg", "#fff3bf": "yellow-bg", "#eadcff": "purple-bg", "#e3e7ef": "grey-bg", "#eef1f7": "pale-bg",
};
const ink = (hex: string | undefined) => (hex ? `var(--fig-${INK[hex] ?? "ink"})` : "none");

export function Figure({ figure }: { figure: FigureBlock }) {
  const { w, h, shapes, texts, caption } = figure;
  return (
    <figure className="my-5">
      <div className="overflow-x-auto rounded-xl border bg-panel p-3">
        {/* Never smaller than on paper: a wide diagram scrolls sideways on a phone instead of becoming unreadable. */}
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={caption.replace(/\*\*|`/g, "")} className="mx-auto block w-full" style={{ minWidth: w, maxWidth: w * 1.45 }}>
          {shapes.map((s, i) => {
            const paint = { fill: ink(s.f), stroke: ink(s.s), strokeWidth: s.w, strokeDasharray: s.a };
            return s.r ? <rect key={i} x={s.r[0]} y={s.r[1]} width={s.r[2]} height={s.r[3]} rx={s.r[4]} {...paint} /> : <path key={i} d={s.d} {...paint} />;
          })}
          {texts.map((t, i) => (
            <text key={i} x={t.x} y={t.y} fontSize={t.z} fill={ink(t.c)} textAnchor="middle" fontWeight={t.b ? 600 : undefined} className={t.m ? "font-mono" : undefined}>
              {t.t}
            </text>
          ))}
        </svg>
      </div>
      <figcaption className="mt-2 text-center text-xs text-pretty text-muted">
        <Rich>{caption}</Rich>
      </figcaption>
    </figure>
  );
}

export function Table({ head, rows }: { head: readonly string[]; rows: readonly (readonly string[])[] }) {
  return (
    <div className="my-4 overflow-x-auto rounded-xl border">
      <table className="w-full text-left text-[13px] leading-snug sm:text-sm">
        <thead className="bg-panel-2 text-xs text-muted">
          <tr>
            {head.map((c, i) => (
              <th key={i} className="px-3 py-2 font-semibold">
                <Rich>{c}</Rich>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y bg-panel">
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={cn("px-3 py-2 align-top", j === 0 && "font-medium")}>
                  <Rich>{c}</Rich>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const TONES: Record<Tone, { icon: typeof Info; box: string; ink: string }> = {
  pitfall: { icon: CircleAlert, box: "border-danger/30 bg-danger/5", ink: "text-danger" },
  interview: { icon: MessagesSquare, box: "border-active/30 bg-active/5", ink: "text-active" },
  tip: { icon: Lightbulb, box: "border-compare/40 bg-compare/5", ink: "text-compare" },
  info: { icon: Info, box: "bg-panel", ink: "text-muted" },
};

/** Every kind of block that is only read. */
export function TextBlock({ block: b, id }: { block: Block; id?: string }) {
  switch (b.k) {
    case "lead":
      return <p className="text-base leading-relaxed text-pretty text-muted sm:text-lg"><Rich>{b.t}</Rich></p>;
    case "h2":
      return <h2 id={id} className="mt-10 mb-3 scroll-mt-20 text-lg font-bold tracking-tight text-balance sm:text-xl"><Rich>{b.t}</Rich></h2>;
    case "h3":
      return <h3 className="mt-6 mb-2 text-sm font-semibold"><Rich>{b.t}</Rich></h3>;
    case "p":
      return <p className="my-3 leading-relaxed text-pretty"><Rich>{b.t}</Rich></p>;
    case "note":
      return <p className="my-3 text-sm text-pretty text-muted"><Rich>{b.t}</Rich></p>;
    case "ul":
    case "ol": {
      const List = b.k;
      return (
        <List className={cn("my-3 space-y-1.5 ps-5 leading-relaxed marker:text-muted", b.k === "ul" ? "list-disc" : "list-decimal")}>
          {b.items.map((t, i) => (
            <li key={i} className="ps-1 text-pretty"><Rich>{t}</Rich></li>
          ))}
        </List>
      );
    }
    case "facts":
      return (
        <dl className="my-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
          {b.items.map(([label, value], i) => (
            <div key={i} className="bg-panel px-3 py-2 last:odd:max-sm:col-span-2">
              <dt className="text-xs text-muted"><Rich>{label ?? ""}</Rich></dt>
              <dd className="mt-0.5 text-sm font-semibold text-balance"><Rich>{value ?? ""}</Rich></dd>
            </div>
          ))}
        </dl>
      );
    case "table":
      return <Table head={b.head} rows={b.rows} />;
    case "figure":
      return <Figure figure={b} />;
    case "callout": {
      const tone = TONES[b.tone];
      return (
        <aside className={cn("my-5 rounded-xl border px-4 py-3 text-sm [&_h3]:mt-0 [&_h3]:mb-1.5 [&_p]:my-1.5 [&_ul]:my-1.5", tone.box)}>
          {b.blocks.map((inner, i) =>
            inner.k === "h3" ? (
              <h3 key={i} className={cn("flex items-center gap-2 text-sm font-semibold", tone.ink)}>
                <tone.icon className="size-4 shrink-0" />
                <Rich>{inner.t}</Rich>
              </h3>
            ) : (
              <TextBlock key={i} block={inner} />
            ),
          )}
        </aside>
      );
    }
    default:
      return null;
  }
}
