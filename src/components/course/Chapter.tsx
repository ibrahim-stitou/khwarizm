"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleCheck, ExternalLink, Eye, FileText } from "lucide-react";
import { useMemo, useState } from "react";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/engine/types";
import { useI18n } from "@/i18n";
import { CHAPTERS, chapterHref, chapterUrl, COURSE, readId, solveId } from "@/lib/course";
import { difficultyOf, piecesOf, type Block, type Piece } from "@/lib/courseContent";
import { cn } from "@/lib/utils";
import { CHAPTER_XP } from "@/lib/xp";
import { useProgress } from "@/store/progress";
import { getStructure } from "@/structures/registry";
import { Example, Level, SolveIt } from "./Code";
import { LiveLab } from "./LiveLab";
import { Rich, TextBlock } from "./Text";

/** One chapter of the course, to read, run and solve. */
export function Chapter({ n, text }: { n: number; text: Record<Locale, Block[]> }) {
  const { t, l, locale } = useI18n();
  const at = CHAPTERS.findIndex((c) => c.n === n);
  const chapter = CHAPTERS[at]!;
  const previous = CHAPTERS[at - 1];
  const next = CHAPTERS[at + 1];
  const part = COURSE.findIndex((p) => p.chapters.includes(chapter));
  const pieces = useMemo(() => piecesOf(text[locale]), [text, locale]);
  const read = useProgress((s) => readId(n) in s.completed);
  const structure = getStructure(/^\/lab\/(.+)\/$/.exec(chapter.practice ?? "")?.[1] ?? "");
  // The lab comes after the first diagram (or the key facts): enough to know what you are looking at.
  const figure = pieces.findIndex((p) => p.kind === "block" && p.block.k === "figure");
  const labAfter = figure >= 0 ? figure : pieces.findIndex((p) => p.kind === "block" && p.block.k === "facts");

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
        <nav className="mb-4 flex items-center justify-between gap-3 text-sm">
          <Link href="/course/" className="flex min-h-9 items-center gap-1.5 text-muted hover:text-fg">
            <ArrowLeft className="size-4" /> {t.course.all}
          </Link>
          <a href={chapterUrl(chapter.page, locale)} target="_blank" rel="noreferrer" aria-label={t.course.pdfPage(chapter.page)} title={t.course.pdfPage(chapter.page)} className="flex min-h-9 items-center gap-1.5 text-muted hover:text-fg">
            <FileText className="size-4" /> PDF, {t.course.page(chapter.page)}
          </a>
        </nav>
        <p className="flex items-center gap-2 text-sm text-muted">
          {t.course.chapter(n)} · {l(COURSE[part]!.title)}
          {read && <CircleCheck className="size-4 text-success" />}
        </p>
        <h1 className="mt-1 mb-3 text-2xl font-bold tracking-tight text-balance sm:text-3xl">{l(chapter.title)}</h1>

        {pieces.map((piece, i) => (
          <div key={`${locale}-${i}`}>
            <PieceView piece={piece} />
            {i === 0 && <Contents pieces={pieces} live={structure !== undefined} />}
            {structure && i === labAfter && <LiveLab structure={structure} />}
          </div>
        ))}

        {chapter.practice && !structure && (
          <Link href={chapter.practice} className="mt-8 flex min-h-11 items-center gap-2 rounded-xl border border-dashed p-3 text-sm font-medium hover:border-active/60">
            <span className="flex-1">{t.course.openPractice}</span>
            <ArrowRight className="size-4 text-active" />
          </Link>
        )}

        <footer className="mt-12 flex flex-col gap-3 border-t pt-6 sm:flex-row-reverse sm:items-center sm:justify-between">
          <Link
            href={next ? chapterHref(next) : "/course/"}
            onClick={() => void useProgress.getState().complete(readId(n))}
            data-testid="finish"
            className="flex min-h-14 items-center gap-3 rounded-xl bg-active px-4 py-2 text-white transition hover:brightness-110 sm:max-w-[60%]"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-xs opacity-85">
                {read ? t.course.next : next ? t.course.finish : t.course.finishLast}
                {!read && ` · ${t.course.xp(CHAPTER_XP)}`}
              </span>
              <span className="block text-sm font-semibold text-pretty">{next ? l(next.title) : t.course.all}</span>
            </span>
            <ArrowRight className="size-5 shrink-0" />
          </Link>
          {previous && (
            <Link href={chapterHref(previous)} className="flex min-h-11 items-center gap-2 text-sm text-muted hover:text-fg">
              <ArrowLeft className="size-4 shrink-0" />
              <span>
                <span className="sr-only">{t.course.previous}: </span>
                {l(previous.title)}
              </span>
            </Link>
          )}
        </footer>
      </main>
    </div>
  );
}

function PieceView({ piece }: { piece: Piece }) {
  if (piece.kind === "solved") return <SolveIt id={piece.id} problem={piece.problem} />;
  if (piece.kind === "card") return <Card n={piece.n} q={piece.q} a={piece.a} />;
  if (piece.block.k === "code") return <Example block={piece.block} prelude={piece.prelude} />;
  if (piece.block.k === "checks") return <Checklist items={piece.block.items} />;
  return <TextBlock block={piece.block} id={piece.id} />;
}

/** Sections and problems of the chapter, folded so the text starts high on a phone. */
function Contents({ pieces, live }: { pieces: readonly Piece[]; live: boolean }) {
  const { t } = useI18n();
  const completed = useProgress((s) => s.completed);
  const links = pieces.flatMap((p) =>
    p.kind === "solved"
      ? [{ id: p.id, text: p.problem.title, solved: solveId(p.problem.n) in completed, problem: true }]
      : p.kind === "block" && p.block.k === "h2"
        ? [{ id: p.id ?? "", text: p.block.t, solved: false, problem: false }]
        : [],
  );
  if (links.length + (live ? 1 : 0) < 3) return null;
  return (
    <details className="group my-5 rounded-xl border bg-panel">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <span className="flex-1">{t.course.inside}</span>
        <ChevronDown className="size-4 text-muted transition group-open:rotate-180" />
      </summary>
      <ul className="border-t px-2 py-2 text-sm">
        {live && (
          <li>
            <a href="#live" className="flex min-h-10 items-center rounded-md px-2 text-active hover:bg-panel-2">{t.course.live}</a>
          </li>
        )}
        {links.map((x) => (
          <li key={x.id}>
            <a href={`#${x.id}`} className="flex min-h-10 items-center gap-2 rounded-md px-2 hover:bg-panel-2">
              <span className="min-w-0 flex-1"><Rich>{x.text}</Rich></span>
              {x.problem && (x.solved ? <CircleCheck className="size-4 text-success" /> : <span className="text-xs text-muted">{t.course.problem}</span>)}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** A theory question: answer in your head, then compare. */
function Card({ n, q, a }: { n: number; q: string; a: string }) {
  const { t } = useI18n();
  const id = `card:${n}`;
  const known = useProgress((s) => id in s.completed);
  const [open, setOpen] = useState(false);
  return (
    <section data-testid="card" className={cn("my-3 rounded-xl border bg-panel p-4", known && "border-success/40")}>
      <h2 className="flex items-start gap-2 font-semibold text-pretty">
        <span className="min-w-0 flex-1"><Rich>{q}</Rich></span>
        {known && <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-label={t.course.known} />}
      </h2>
      {open ? (
        <>
          {a.split("\n").map((p, i) => (
            <p key={i} className="mt-2 leading-relaxed text-pretty text-muted"><Rich>{p}</Rich></p>
          ))}
          <Button variant={known ? "ghost" : "outline"} onClick={() => useProgress.getState().toggle(id)} aria-pressed={known} className="mt-3 max-sm:h-11">
            <Check /> {t.course.knewIt}
          </Button>
        </>
      ) : (
        <Button variant="outline" onClick={() => setOpen(true)} className="mt-3 max-sm:h-11">
          <Eye /> {t.course.answer}
        </Button>
      )}
    </section>
  );
}

/** Problems to tick off, each with its LeetCode page: "Two Sum (1)". */
function Checklist({ items }: { items: readonly (readonly string[])[] }) {
  const { t } = useI18n();
  const completed = useProgress((s) => s.completed);
  const rows = items.map(([level = "", text = ""]) => {
    const [, name = text, number = ""] = /^(.*) \((\d+)\)$/.exec(text) ?? [];
    return { level: difficultyOf(level), name, number, id: `lc:${number || name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` };
  });
  return (
    <div className="mb-5">
      <p className="mb-1.5 text-xs text-muted">{t.course.checked(rows.filter((r) => r.id in completed).length, rows.length)}</p>
      <ul className="divide-y overflow-hidden rounded-xl border bg-panel">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center gap-2 pe-1">
            <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 ps-3 text-sm">
              <input type="checkbox" checked={r.id in completed} onChange={() => useProgress.getState().toggle(r.id)} className="size-4 shrink-0 accent-emerald-500" />
              <span className={cn("min-w-0 flex-1", r.id in completed && "text-muted line-through")}>
                {r.name} {r.number && <span className="font-mono text-xs text-muted">{r.number}</span>}
              </span>
            </label>
            <Level level={r.level} />
            <a
              href={`https://leetcode.com/problemset/?search=${encodeURIComponent(r.number || r.name)}`}
              target="_blank"
              rel="noreferrer"
              aria-label={t.course.onLeetCode(r.name)}
              title={t.course.onLeetCode(r.name)}
              className="flex size-11 shrink-0 items-center justify-center text-muted hover:text-active"
            >
              <ExternalLink className="size-4" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
