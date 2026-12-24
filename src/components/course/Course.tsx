"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, CircleCheck, Download, FileText } from "lucide-react";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { useI18n } from "@/i18n";
import { CHAPTERS, chapterHref, chapterUrl, COURSE, COURSE_PAGES, COURSE_PDF, COURSE_PROBLEMS, readId, solveId } from "@/lib/course";
import { useProgress } from "@/store/progress";

export function Course({ problems }: { problems: Record<number, number[]> }) {
  const { t, l, locale } = useI18n();
  const completed = useProgress((s) => s.completed);
  const read = CHAPTERS.filter((ch) => readId(ch.n) in completed);
  const solved = Object.values(problems).flat().filter((n) => solveId(n) in completed).length;
  // The first unread chapter after the furthest one read, else any still unread.
  const furthest = read[read.length - 1]?.n ?? 0;
  const unread = CHAPTERS.filter((ch) => !(readId(ch.n) in completed));
  const resume = unread.find((ch) => ch.n > furthest) ?? unread[0] ?? CHAPTERS[0]!;
  const started = read.length > 0 || solved > 0;

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-3 py-6 sm:px-4 sm:py-10">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border bg-panel">
            <BookOpen className="size-5 text-active" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-balance sm:text-2xl">{t.course.title}</h1>
        </div>
        <p className="text-sm text-muted text-pretty">{t.course.lead}</p>
        <p className="mt-2 text-xs text-muted">{t.course.facts(CHAPTERS.length, COURSE_PAGES)}</p>

        <div className="mt-4 flex gap-2">
          <Link href={chapterHref(resume)} data-testid="resume" className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl bg-active px-4 py-2 text-white transition hover:brightness-110">
            <span className="min-w-0 flex-1">
              <span className="block text-xs opacity-85">{unread.length === 0 ? t.course.again : started ? t.course.resume(resume.n) : t.course.start}</span>
              <span className="block text-sm font-semibold text-pretty">{l(resume.title)}</span>
            </span>
            <ArrowRight className="size-5 shrink-0" />
          </Link>
          <a
            href={COURSE_PDF[locale]}
            download={t.course.file}
            aria-label={t.course.downloadLabel}
            title={t.course.downloadLabel}
            className="flex min-h-14 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium transition hover:border-active/60"
          >
            <Download className="size-4" />
            {t.course.download}
          </a>
        </div>

        {started && (
          <div className="mt-4">
            <div className="h-1.5 overflow-hidden rounded-full bg-panel-2">
              <div className="h-full rounded-full bg-success transition-all" style={{ width: `${(read.length / CHAPTERS.length) * 100}%` }} />
            </div>
            <p className="mt-1.5 flex justify-between text-xs text-muted">
              <span>{t.course.read(read.length, CHAPTERS.length)}</span>
              <span>{t.course.solved(solved, COURSE_PROBLEMS)}</span>
            </p>
          </div>
        )}

        {COURSE.map((part, i) => (
          <section key={i} className="mt-8">
            <h2 className="mb-2 text-sm font-semibold">
              <span className="text-muted">{t.course.part(i + 1)} ·</span> {l(part.title)}
            </h2>
            <ol className="divide-y overflow-hidden rounded-xl border bg-panel">
              {part.chapters.map((ch) => {
                const own = problems[ch.n] ?? [];
                return (
                  <li key={ch.n} className="flex items-center">
                    <Link href={chapterHref(ch)} prefetch={false} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 py-1.5 ps-3 text-sm hover:text-active">
                      <span className="flex w-6 shrink-0 justify-end font-mono text-xs text-muted">{readId(ch.n) in completed ? <CircleCheck className="size-4 text-success" /> : ch.n}</span>
                      <span className="min-w-0 flex-1 text-pretty">{l(ch.title)}</span>
                      {own.length > 0 && <span className="shrink-0 text-xs text-muted">{t.course.problems(own.filter((n) => solveId(n) in completed).length, own.length)}</span>}
                    </Link>
                    <a
                      href={chapterUrl(ch.page, locale)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={t.course.pdfPage(ch.page)}
                      title={t.course.pdfPage(ch.page)}
                      className="flex size-12 shrink-0 items-center justify-center text-muted hover:text-active"
                    >
                      <FileText className="size-4" />
                    </a>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </main>
    </div>
  );
}
