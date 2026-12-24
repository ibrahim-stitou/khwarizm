import type { RunLang } from "./runner/types";

export type TokenKind = "comment" | "string" | "keyword" | "number" | "call" | "plain";
export interface Token {
  readonly kind: TokenKind;
  readonly text: string;
}

const words = (s: string) => new Set(s.split(" "));
const JS = "async await break case catch class const continue default delete do else export extends false finally for from function get if import in instanceof let new null of return set static super switch this throw true try typeof undefined var void while yield";
const KEYWORDS: Record<RunLang, ReadonlySet<string>> = {
  python: words("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return self try while with yield"),
  javascript: words(JS),
  typescript: words(`${JS} abstract any as boolean declare enum implements interface keyof never number private protected public readonly string type unknown`),
  cpp: words("auto bool break case char class const constexpr continue default delete do double else enum explicit false float for if inline int long namespace new nullptr operator private protected public return short signed size_t sizeof static struct switch template this true typedef typename union unsigned using virtual void while"),
};

const STRING = `"(?:\\\\.|[^"\\\\\\n])*"?|'(?:\\\\.|[^'\\\\\\n])*'?`;
const NUMBER = `\\b(?:0[xXbB][\\da-fA-F]+|\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)\\b`;
const WORD = `[A-Za-z_$][\\w$]*`;
const pattern = (comment: string, string: string) => new RegExp(`(${comment})|(${string})|(${NUMBER})|(${WORD})`, "g");
const C_COMMENT = `\\/\\/.*|\\/\\*[\\s\\S]*?(?:\\*\\/|$)`;
const PATTERNS: Record<RunLang, RegExp> = {
  python: pattern(`#.*`, `[rbfuRBFU]{0,2}(?:"""[\\s\\S]*?(?:"""|$)|'''[\\s\\S]*?(?:'''|$)|${STRING})`),
  javascript: pattern(C_COMMENT, `${STRING}|\`(?:\\\\.|[^\`\\\\])*\`?`),
  typescript: pattern(C_COMMENT, `${STRING}|\`(?:\\\\.|[^\`\\\\])*\`?`),
  cpp: pattern(`${C_COMMENT}|^[ \\t]*#[ \\t]*\\w+`, STRING),
};
PATTERNS.cpp = new RegExp(PATTERNS.cpp.source, "gm");

/** Splits code into coloured pieces. Joined back together, they are exactly the code. */
export function highlight(code: string, lang: RunLang): Token[] {
  const out: Token[] = [];
  const push = (kind: TokenKind, text: string) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last?.kind === kind) out[out.length - 1] = { kind, text: last.text + text };
    else out.push({ kind, text });
  };
  let at = 0;
  for (const m of code.matchAll(PATTERNS[lang])) {
    push("plain", code.slice(at, m.index));
    at = m.index + m[0].length;
    const [text, comment, string, number] = m;
    if (comment) push(lang === "cpp" && comment.trimStart().startsWith("#") ? "keyword" : "comment", text);
    else if (string) push("string", text);
    else if (number) push("number", text);
    else push(KEYWORDS[lang].has(text) ? "keyword" : code[at] === "(" ? "call" : "plain", text);
  }
  push("plain", code.slice(at));
  return out;
}
