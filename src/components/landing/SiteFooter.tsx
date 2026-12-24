"use client";

import { BookOpen, Bug, Compass, Flame, FlaskConical, Plus, Scale, Sigma, SquareTerminal, Swords, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand/BrandMark";
import { GithubMark, REPO_URL } from "@/components/shell/SiteHeader";
import { useI18n } from "@/i18n";

/** The word al-Khwârizmî's name became, in the app's languages and his own. */
const WORDS = [
  { lang: "en", word: "algorithm" },
  { lang: "fr", word: "algorithme" },
  { lang: "ar", word: "خوارزمية" },
] as const;

function FooterLink({ href, icon: Icon, children }: { href: string; icon: LucideIcon | typeof GithubMark; children: ReactNode }) {
  const external = href.startsWith("http");
  const className = "group flex items-center gap-2 py-1 text-sm text-muted transition hover:text-fg";
  const inner = (
    <>
      <Icon className="size-4 shrink-0 text-muted/70 transition group-hover:text-active" />
      {children}
    </>
  );
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={className}>
      {inner}
    </Link>
  );
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <nav aria-label={title}>
      <h2 className="mb-3 text-xs font-semibold tracking-widest text-fg/80 uppercase">{title}</h2>
      <ul className="space-y-0.5">{children}</ul>
    </nav>
  );
}

export function SiteFooter() {
  const { t } = useI18n();
  const f = t.footer;

  return (
    <footer className="relative border-t bg-panel/50">
      {/* A thin brand-coloured line, the same gradient as the hero title. */}
      <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-active/60 to-transparent" />

      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.6fr_1fr_1fr] lg:gap-12">
        <div className="col-span-2 lg:col-span-1">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <BrandMark className="size-8 text-fg" />
            <span className="text-lg font-bold tracking-tight">{t.brand.name}</span>
            <span lang="ar" dir="rtl" className="text-lg text-muted">
              خوارزم
            </span>
          </Link>
          <p className="mt-2 text-sm text-muted">{t.brand.tagline}</p>

          <div className="mt-6 max-w-md rounded-xl border bg-bg/60 p-4">
            <h2 className="text-sm font-semibold">{f.nameTitle}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted">{f.nameBody}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {WORDS.map(({ lang, word }) => (
                <li
                  key={lang}
                  lang={lang}
                  dir={lang === "ar" ? "rtl" : undefined}
                  className="flex items-center gap-1.5 rounded-full border bg-panel px-3 py-1 font-mono text-xs"
                >
                  <span className="text-[10px] text-muted uppercase">{lang}</span>
                  <span className="bg-gradient-to-r from-blue-500 via-emerald-400 to-amber-400 bg-clip-text font-semibold text-transparent">
                    {word}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Column title={f.learn}>
          <li><FooterLink href="/lab/array/" icon={FlaskConical}>{f.lab}</FooterLink></li>
          <li><FooterLink href="/daily/" icon={Flame}>{t.daily.title}</FooterLink></li>
          <li><FooterLink href="/course/" icon={BookOpen}>{f.course}</FooterLink></li>
          <li><FooterLink href="/playground/" icon={SquareTerminal}>{t.run.title}</FooterLink></li>
          <li><FooterLink href="/choose/" icon={Compass}>{f.choose}</FooterLink></li>
          <li><FooterLink href="/duel/" icon={Swords}>{f.duel}</FooterLink></li>
          <li><FooterLink href="/cheatsheet/" icon={Sigma}>{f.sheet}</FooterLink></li>
        </Column>

        <Column title={f.project}>
          <li><FooterLink href={REPO_URL} icon={GithubMark}>{f.source}</FooterLink></li>
          <li><FooterLink href={`${REPO_URL}/issues/new`} icon={Bug}>{f.bug}</FooterLink></li>
          <li><FooterLink href={`${REPO_URL}#contributing-a-data-structure-in-3-steps`} icon={Plus}>{f.contribute}</FooterLink></li>
          <li><FooterLink href={`${REPO_URL}/blob/main/LICENSE`} icon={Scale}>{f.license}</FooterLink></li>
        </Column>
      </div>

      <div className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-5 text-xs text-muted sm:flex-row sm:justify-between sm:px-6">
          <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1">
            {f.facts.map((fact) => (
              <li key={fact} className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-success" />
                {fact}
              </li>
            ))}
          </ul>
          <p className="text-center">
            {f.copyright} · {f.credit}
          </p>
        </div>
      </div>
    </footer>
  );
}
