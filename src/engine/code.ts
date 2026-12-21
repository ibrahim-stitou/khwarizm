import type { CodeLang, SnippetSource } from "./types";

export interface CodeLine {
  readonly text: string;
  readonly anchor: string | null;
}

const ANCHOR = /\s*@@([\w.-]+)\s*$/;

/**
 * Snippets are authored as plain strings; a trailing `@@anchor` tags a line so the
 * tracer can light it up when a step with `line: "anchor"` plays. Several lines may
 * share an anchor (they all glow). Leading/trailing blank lines are trimmed.
 */
export function parseSnippet(source: string): CodeLine[] {
  const lines = source.replace(/^\n+|\s+$/g, "").split("\n");
  const indent = Math.min(
    ...lines.filter((l) => l.trim().length > 0).map((l) => l.length - l.trimStart().length),
  );
  return lines.map((raw) => {
    const line = raw.slice(Number.isFinite(indent) ? indent : 0);
    const match = ANCHOR.exec(line);
    return match ? { text: line.replace(ANCHOR, ""), anchor: match[1] ?? null } : { text: line, anchor: null };
  });
}

/** Best available language for a snippet, falling back to pseudocode. */
export function pickLang(source: SnippetSource, wanted: CodeLang): CodeLang | null {
  if (source[wanted]) return wanted;
  if (source.pseudo) return "pseudo";
  const first = (Object.keys(source) as CodeLang[])[0];
  return first ?? null;
}
