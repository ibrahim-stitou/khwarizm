"use client";

import { motion } from "framer-motion";
import { rateCost } from "@/engine/complexity";
import { totalCost, type Cost, type OperationDef, type OpRecord, type Tone } from "@/engine/types";
import { useI18n } from "@/i18n";
import { cn, TONE_COLOR } from "@/lib/utils";

interface MeterProps<S> {
  op: OperationDef<S> | undefined;
  cost: Cost | null;
  n: number;
  history: readonly OpRecord[];
}

/**
 * Theory vs reality. Badges show the textbook bounds; the live counter shows the
 * work actually done so far; the bar chart reveals amortization across operations.
 */
export function ComplexityMeter<S>({ op, cost, n, history }: MeterProps<S>) {
  const { t } = useI18n();
  const observed = cost ? totalCost(cost) : 0;
  const tone: Tone = op && cost ? rateCost(observed, n, op.complexity.best, op.complexity.worst) : "idle";
  const recent = history.slice(-24);
  const max = Math.max(1, ...recent.map((h) => h.cost));
  const avg = recent.length ? recent.reduce((a, h) => a + h.cost, 0) / recent.length : 0;

  const badges: [string, string | undefined][] = op
    ? [
        [t.inspector.best, op.complexity.best],
        [t.inspector.average, op.complexity.average],
        [t.inspector.worst, op.complexity.worst],
        [t.inspector.amortized, op.complexity.amortized],
      ]
    : [];

  return (
    <div className="space-y-3 rounded-xl border bg-panel p-3">
      <div className="flex flex-wrap gap-1.5">
        {badges
          .filter((b): b is [string, string] => b[1] !== undefined)
          .map(([label, value]) => (
            <span key={label} className="rounded-md border bg-panel-2 px-2 py-0.5 text-[11px] text-muted">
              {label} <b className="font-mono text-fg">{value}</b>
            </span>
          ))}
      </div>

      <div className="flex items-end justify-between">
        <div>
          <div className="text-[11px] tracking-wide text-muted uppercase">{t.inspector.observed}</div>
          <motion.div
            key={observed}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            className="font-mono text-3xl font-bold tabular-nums"
            style={{ color: TONE_COLOR[tone] }}
          >
            {observed}
          </motion.div>
        </div>
        {cost && (
          <div className="grid grid-cols-2 gap-x-3 text-right font-mono text-[11px] text-muted">
            <span>{cost.reads} {t.inspector.reads}</span>
            <span>{cost.writes} {t.inspector.writes}</span>
            <span>{cost.comparisons} {t.inspector.comparisons}</span>
            <span>{cost.allocations} {t.inspector.allocations}</span>
          </div>
        )}
      </div>

      <div>
        <div className="mb-1 flex justify-between text-[11px] text-muted">
          <span>{t.inspector.costHistory}</span>
          {recent.length > 0 && <span className="font-mono">avg {avg.toFixed(1)}</span>}
        </div>
        <div className="relative flex h-14 items-end gap-[3px] rounded-lg bg-panel-2/60 p-1.5">
          {recent.length > 0 && (
            <div className="absolute inset-x-1.5 border-t border-dashed border-muted/50" style={{ bottom: `${6 + (avg / max) * 44}px` }} />
          )}
          {recent.map((h, i) => (
            <motion.div
              key={i}
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(6, (h.cost / max) * 100)}%` }}
              title={`${h.op}${h.arg !== null ? `(${h.arg})` : ""}: ${h.cost}`}
              className={cn("flex-1 rounded-sm")}
              style={{ background: TONE_COLOR[h.outcome === "resized" || h.outcome === "underflow" ? "danger" : h.cost > avg * 1.5 ? "compare" : "active"], opacity: 0.85 }}
            />
          ))}
        </div>
        <p className="mt-1 text-[11px] leading-snug text-muted">{t.inspector.costHistoryHint}</p>
      </div>
    </div>
  );
}
