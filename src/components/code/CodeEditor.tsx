import { useRef } from "react";
import { cn } from "@/lib/utils";

const INDENT = "  ";

/**
 * A deliberately small code editor: a textarea with line numbers, Tab to indent,
 * Enter that keeps the indentation, and Ctrl/⌘ + Enter to run. On phones the font
 * stays at 16 px so focusing it does not zoom the page.
 * Escape, then Tab, leaves the editor (Tab is otherwise captured for indenting).
 */
export function CodeEditor({
  value,
  onChange,
  onRun,
  label,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  onRun: () => void;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const escaped = useRef(false);
  const lines = value.split("\n");
  const longest = Math.max(20, ...lines.map((l) => l.length));

  const replace = (text: string, start: number, end: number, caret: number) => {
    const el = ref.current;
    if (!el) return;
    el.setRangeText(text, start, end, "end");
    el.selectionStart = el.selectionEnd = caret;
    onChange(el.value);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const { selectionStart: start, selectionEnd: end, value: v } = el;
    if (e.key === "Escape") {
      escaped.current = true;
      return;
    }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      onRun();
      return;
    }
    if (e.key === "Tab" && !escaped.current) {
      e.preventDefault();
      const lineStart = v.lastIndexOf("\n", start - 1) + 1;
      if (e.shiftKey) {
        if (v.startsWith(INDENT, lineStart)) replace("", lineStart, lineStart + INDENT.length, Math.max(lineStart, start - INDENT.length));
      } else replace(INDENT, start, end, start + INDENT.length);
      return;
    }
    escaped.current = false;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const lineStart = v.lastIndexOf("\n", start - 1) + 1;
      const indent = /^[ \t]*/.exec(v.slice(lineStart, start))![0];
      const opens = /[{[(]\s*$/.test(v.slice(lineStart, start));
      const closes = /^\s*[}\])]/.test(v.slice(end));
      if (opens && closes) {
        // Between braces: open an indented line and push the closer down.
        const text = `\n${indent}${INDENT}\n${indent}`;
        replace(text, start, end, start + 1 + indent.length + INDENT.length);
      } else {
        const text = `\n${indent}${opens ? INDENT : ""}`;
        replace(text, start, end, start + text.length);
      }
      return;
    }
    if (e.key === "}" && start === end) {
      // Typing a closing brace on a blank indented line dedents it.
      const lineStart = v.lastIndexOf("\n", start - 1) + 1;
      if (/^ +$/.test(v.slice(lineStart, start)) && start - lineStart >= INDENT.length) {
        e.preventDefault();
        replace("}", start - INDENT.length, start, start - INDENT.length + 1);
      }
    }
  };

  return (
    <div className={cn("overflow-auto rounded-lg border bg-panel-2 focus-within:border-active", className)}>
      <div className="flex w-max min-w-full font-mono text-base leading-6 sm:text-[13px] sm:leading-5">
        <div aria-hidden className="sticky left-0 shrink-0 select-none border-r bg-panel-2 py-2.5 pr-2 pl-2.5 text-right text-muted/60">
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <textarea
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          aria-label={label}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          wrap="off"
          rows={lines.length}
          style={{ width: `calc(${longest + 2}ch + 1.5rem)` }}
          className="shrink-0 grow resize-none overflow-hidden bg-transparent px-3 py-2.5 whitespace-pre outline-none"
        />
      </div>
    </div>
  );
}
