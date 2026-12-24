/** The course, as extracted from the PDF by scripts/extract-course.py: one list of blocks per chapter and language. */

export interface FigureBlock {
  readonly k: "figure";
  readonly caption: string;
  readonly w: number;
  readonly h: number;
  /** `d`: a path; `r`: a rounded box [x, y, width, height, radius]. f = fill, s = stroke, w = stroke width, a = dashes. */
  readonly shapes: readonly { readonly d?: string; readonly r?: readonly number[]; readonly f?: string; readonly s?: string; readonly w?: number; readonly a?: string }[];
  /** Centred on x, baseline on y. z = size, c = colour, b = bold, m = monospace. */
  readonly texts: readonly { readonly x: number; readonly y: number; readonly z: number; readonly c: string; readonly t: string; readonly b?: number; readonly m?: number }[];
}

export interface CodeBlockData {
  readonly k: "code";
  readonly code: string;
  /** What it prints (checked against a real Python when extracting). */
  readonly out?: string;
  /** Earlier code of the chapter (by position among its code blocks) that must run first. */
  readonly needs?: readonly number[];
  /** Solved problems: the same program with the function left to write. */
  readonly start?: string;
}

export type Tone = "pitfall" | "interview" | "tip" | "info";
export type Difficulty = "E" | "M" | "H";

/** Inline text may hold **bold** and `code`. */
export type Block =
  | { readonly k: "lead" | "h2" | "h3" | "p" | "q" | "note"; readonly t: string }
  | { readonly k: "ul" | "ol"; readonly items: readonly string[] }
  | { readonly k: "facts"; readonly items: readonly (readonly string[])[] }
  | { readonly k: "table"; readonly head: readonly string[]; readonly rows: readonly (readonly string[])[] }
  | { readonly k: "callout"; readonly tone: Tone; readonly blocks: readonly Block[] }
  | { readonly k: "checks"; readonly items: readonly (readonly string[])[] }
  | { readonly k: "problem"; readonly n: number; readonly title: string; readonly level: string }
  | CodeBlockData
  | FigureBlock;

export interface Solved {
  readonly n: number;
  readonly title: string;
  readonly level: Difficulty;
  readonly statement: string;
  readonly idea: string;
  readonly figure?: FigureBlock;
  readonly code: CodeBlockData;
  readonly prelude?: string;
  readonly complexity: string;
}

export type Piece =
  | { readonly kind: "block"; readonly block: Block; /** Anchor of a heading. */ readonly id?: string; readonly prelude?: string }
  | { readonly kind: "solved"; readonly id: string; readonly problem: Solved }
  | { readonly kind: "card"; readonly n: number; readonly q: string; readonly a: string };

/** "Medium" or "Moyen", "Easy" or "Facile", and their initials. */
export const difficultyOf = (level: string): Difficulty => (/^[EF]/.test(level) ? "E" : level.startsWith("M") ? "M" : "H");

/** "**Idea.** Sort the words" → "Sort the words": the page draws its own labels. */
const unlabel = (t: string) => t.replace(/^\*\*[^*]+\*\*\s*/, "");

/** Groups a chapter's flat blocks into what the reader shows: text, solved problems to try, and question cards. */
export function piecesOf(blocks: readonly Block[]): Piece[] {
  const codes = blocks.filter((b) => b.k === "code");
  const preludeOf = (c: CodeBlockData) => (c.needs?.length ? c.needs.map((i) => `${codes[i]!.code}\n`).join("") : undefined);
  const pieces: Piece[] = [];
  let sections = 0;
  let cards = 0;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]!;
    if (b.k === "problem") {
      // Always in this order: statement, idea, maybe a figure, code, complexity.
      const at = (j: number) => blocks[i + j];
      const statement = at(1);
      const idea = at(2);
      const third = at(3);
      const figure = third?.k === "figure" ? third : undefined;
      const code = at(figure ? 4 : 3);
      const complexity = at(figure ? 5 : 4);
      if (statement?.k !== "p" || idea?.k !== "p" || code?.k !== "code" || complexity?.k !== "p") throw new Error(`Problem ${b.n}: unexpected layout`);
      pieces.push({
        kind: "solved",
        id: `problem-${b.n}`,
        problem: { n: b.n, title: b.title, level: difficultyOf(b.level), statement: unlabel(statement.t), idea: unlabel(idea.t), figure, code, prelude: preludeOf(code), complexity: unlabel(complexity.t) },
      });
      i += figure ? 5 : 4;
    } else if (b.k === "q") {
      // One answer can span several paragraphs.
      const answer: string[] = [];
      for (let next = blocks[i + 1]; next?.k === "p"; next = blocks[i + 1]) {
        answer.push(next.t);
        i++;
      }
      pieces.push({ kind: "card", n: ++cards, q: b.t, a: answer.join("\n") });
    } else if (b.k === "h2") pieces.push({ kind: "block", block: b, id: `section-${++sections}` });
    else if (b.k === "code") pieces.push({ kind: "block", block: b, prelude: preludeOf(b) });
    else pieces.push({ kind: "block", block: b });
  }
  return pieces;
}

export interface Span {
  readonly t: string;
  readonly bold: boolean;
  readonly code: boolean;
}

/** Splits **bold** and `code`; code may sit inside bold, and stars inside code are just stars. */
export function spansOf(text: string): Span[] {
  const spans: Span[] = [];
  let bold = false;
  for (const part of text.split(/(`[^`]+`|\*\*)/)) {
    if (part === "**") bold = !bold;
    else if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) spans.push({ t: part.slice(1, -1), bold, code: true });
    else if (part) spans.push({ t: part, bold, code: false });
  }
  return spans;
}
