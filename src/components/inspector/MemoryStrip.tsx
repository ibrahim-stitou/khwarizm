"use client";

import { motion } from "framer-motion";
import { Cpu } from "lucide-react";
import type { MemoryView, ViewMode } from "@/engine/types";
import { useI18n } from "@/i18n";
import { TONE_COLOR } from "@/lib/utils";

/**
 * A miniature RAM bar. Contiguous structures fill neighbouring cells; scattered ones
 * (lists, trees) are placed at their real addresses with gaps, which is exactly why
 * they are cache-unfriendly.
 */
export function MemoryStrip({ memory, mode }: { memory: MemoryView | undefined; mode: ViewMode }) {
  const { t } = useI18n();
  if (!memory) return null;
  const cells = [...memory.cells].sort((a, b) => a.address - b.address);

  return (
    <div className="rounded-xl border bg-panel/80 px-3 py-2 backdrop-blur">
      <div className="mb-1.5 flex items-center gap-2 text-[11px] text-muted">
        <Cpu className="size-3.5" />
        <span className="font-medium tracking-wide uppercase">{t.inspector.memory}</span>
        <span>· {memory.layout === "contiguous" ? t.inspector.contiguous : t.inspector.scattered}</span>
      </div>
      <div className="flex gap-1 overflow-x-auto pb-1">
        {cells.map((c, i) => {
          const gap = memory.layout === "scattered" && i > 0 ? Math.min(40, (c.address - (cells[i - 1]?.address ?? c.address)) / memory.stride) : 0;
          return (
            <motion.div
              key={`${c.address}`}
              layout
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex shrink-0 flex-col items-center"
              style={{ marginLeft: gap > 1 ? gap * 2 : 0 }}
            >
              <motion.div
                animate={{ borderColor: TONE_COLOR[c.tone], backgroundColor: c.nodeId ? "var(--panel-2)" : "transparent" }}
                className="flex h-8 w-10 items-center justify-center rounded-md border-2 font-mono text-xs font-semibold"
                style={{ borderStyle: c.nodeId ? "solid" : "dashed" }}
              >
                {c.label}
              </motion.div>
              {mode === "engineer" && <span className="mt-0.5 font-mono text-[9px] text-muted">{c.address.toString(16)}</span>}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
