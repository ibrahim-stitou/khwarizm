"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { LocalizedText, ScenePanel } from "@/engine/types";
import { formatMsg, useI18n } from "@/i18n";
import { cn, TONE_COLOR } from "@/lib/utils";

/**
 * Side views a structure can attach to a scene: the BFS queue, the DFS stack,
 * Dijkstra's distance table, the hash table's load factor, a traversal's output...
 * Rendered as HTML (not SVG) so they wrap nicely on any screen width.
 */
export function ScenePanels({ panels, messages }: { panels: readonly ScenePanel[] | undefined; messages: Readonly<Record<string, LocalizedText>> }) {
  const { locale } = useI18n();
  if (!panels?.length) return null;
  return (
    <div className="mx-3 mb-2 flex flex-wrap gap-2">
      {panels.map((p) => (
        <div key={p.id} className="min-w-0 rounded-lg border bg-panel/90 px-3 py-2 backdrop-blur">
          <div className="mb-1.5 text-[10px] font-semibold tracking-wide text-muted uppercase">{formatMsg({ key: p.title }, messages, locale)}</div>
          {p.kind === "table" ? (
            <div className="grid auto-cols-min grid-flow-col gap-1 font-mono text-xs">
              {p.items.map((it) => (
                <div key={it.id} className="flex min-w-9 flex-col items-center rounded-md border px-1.5 py-1" style={{ borderColor: TONE_COLOR[it.tone] }}>
                  <span className="font-semibold">{it.label}</span>
                  <span className="text-muted">{it.sub ?? ""}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className={cn("flex flex-wrap items-center gap-1 font-mono text-xs", p.kind === "stack" && "flex-row-reverse justify-end")}>
              {p.items.length === 0 && <span className="text-muted">∅</span>}
              <AnimatePresence initial={false}>
                {p.items.map((it, i) => (
                  <motion.span
                    key={it.id}
                    layout
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    className="flex items-center gap-1"
                  >
                    {p.kind === "queue" && i > 0 && <span className="text-muted">›</span>}
                    <span className="rounded-md border-2 bg-panel-2 px-1.5 py-0.5" style={{ borderColor: TONE_COLOR[it.tone] }}>
                      {it.label}
                      {it.sub && <span className="ml-1 text-muted">{it.sub}</span>}
                    </span>
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
