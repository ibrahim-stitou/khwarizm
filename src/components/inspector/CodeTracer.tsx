"use client";

import { useEffect, useMemo, useRef } from "react";
import { parseSnippet, pickLang } from "@/engine/code";
import { CODE_LANGS, type CodeLang, type SnippetSource } from "@/engine/types";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/store/preferences";

const LANG_LABEL: Record<CodeLang, string> = { pseudo: "Pseudo", typescript: "TS", python: "Python", java: "Java" };

/** Shows the snippet of the running operation and lights up the executing line(s). */
export function CodeTracer({ source, line }: { source: SnippetSource | undefined; line: string | null }) {
  const wanted = usePreferences((s) => s.codeLang);
  const setLang = usePreferences((s) => s.setCodeLang);
  const lang = source ? pickLang(source, wanted) : null;
  const lines = useMemo(() => (source && lang ? parseSnippet(source[lang] ?? "") : []), [source, lang]);
  const activeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [line]);

  return (
    <div className="overflow-hidden rounded-xl border bg-panel">
      <div className="flex border-b bg-panel-2/60 p-1" role="tablist">
        {CODE_LANGS.map((l) => (
          <button
            key={l}
            role="tab"
            aria-selected={lang === l}
            disabled={!source?.[l]}
            onClick={() => setLang(l)}
            className={cn(
              "flex-1 rounded-md px-2 py-1 text-xs font-medium text-muted transition disabled:opacity-30",
              lang === l && "bg-panel text-fg shadow-sm",
            )}
          >
            {LANG_LABEL[l]}
          </button>
        ))}
      </div>
      <pre className="max-h-72 overflow-auto py-2 font-mono text-[12.5px] leading-6">
        {lines.length === 0 && <div className="px-4 text-muted">…</div>}
        {lines.map((l, i) => {
          const active = line !== null && l.anchor === line;
          return (
            <div
              key={i}
              ref={active && lines.findIndex((x) => x.anchor === line) === i ? activeRef : undefined}
              className={cn(
                "flex border-l-2 border-transparent pr-4 transition-colors duration-200",
                active && "border-active bg-[var(--code-hl)]",
              )}
            >
              <span className="w-9 shrink-0 select-none pr-3 text-right text-muted/50">{i + 1}</span>
              <code className={cn("whitespace-pre", active ? "text-fg" : "text-muted")}>{l.text || " "}</code>
            </div>
          );
        })}
      </pre>
    </div>
  );
}
