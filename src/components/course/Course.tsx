"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Download, FileText } from "lucide-react";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { useI18n } from "@/i18n";
import { COURSE, COURSE_PAGES, COURSE_PDF, chapterUrl } from "@/lib/course";

export function Course() {
  const { t, l, locale } = useI18n();
  const chapters = COURSE.reduce((n, p) => n + p.chapters.length, 0);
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
        <p className="mt-2 font-mono text-[11px] text-muted">{t.course.facts(chapters, COURSE_PAGES)}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={COURSE_PDF[locale]}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-active px-4 text-sm font-semibold text-white transition hover:brightness-110 sm:flex-none"
          >
            <FileText className="size-4" />
            {t.course.open}
          </a>
          <a
            href={COURSE_PDF[locale]}
            download={t.course.file}
            className="flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-medium transition hover:border-active/60"
          >
            <Download className="size-4" />
            {t.course.download}
          </a>
        </div>

        {COURSE.map((part, i) => (
          <section key={i} className="mt-8">
            <h2 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">
              {t.course.part(i + 1)} · {l(part.title)}
            </h2>
            <ol className="divide-y overflow-hidden rounded-xl border bg-panel">
              {part.chapters.map((ch) => (
                <li key={ch.n} className="flex items-center gap-2 p-1.5 ps-3">
                  <a
                    href={chapterUrl(ch.page, locale)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md text-sm hover:text-active"
                  >
                    <span className="w-6 shrink-0 text-end font-mono text-xs text-muted">{ch.n}</span>
                    <span className="min-w-0 flex-1 text-pretty">{l(ch.title)}</span>
                    <span className="shrink-0 font-mono text-[10px] text-muted">{t.course.page(ch.page)}</span>
                  </a>
                  {ch.practice && (
                    <Link
                      href={ch.practice}
                      className="flex min-h-9 shrink-0 items-center gap-1 rounded-md border px-2 text-xs font-medium text-active transition hover:border-active/60"
                    >
                      {t.course.practise}
                      <ArrowRight className="size-3.5" />
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </main>
    </div>
  );
}
