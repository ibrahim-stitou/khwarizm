import { useMemo } from "react";
import { highlight, type TokenKind } from "@/lib/highlight";
import type { RunLang } from "@/lib/runner/types";

const COLOR: Partial<Record<TokenKind, string>> = {
  comment: "text-muted italic",
  string: "text-emerald-700 dark:text-emerald-400",
  keyword: "text-blue-700 dark:text-blue-400",
  number: "text-amber-700 dark:text-amber-400",
  call: "text-violet-700 dark:text-violet-300",
};

/** Code with colours, as inline text: put it in a `pre`. */
export function Highlighted({ code, lang }: { code: string; lang: RunLang }) {
  const tokens = useMemo(() => highlight(code, lang), [code, lang]);
  return tokens.map((t, i) => (COLOR[t.kind] ? <span key={i} className={COLOR[t.kind]}>{t.text}</span> : t.text));
}
