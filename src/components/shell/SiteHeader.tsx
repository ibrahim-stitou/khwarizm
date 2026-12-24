"use client";

import { BrandMark } from "@/components/brand/BrandMark";
import { StreakBadge } from "@/components/daily/StreakBadge";
import { BookOpen, Command, Compass, Sigma, SquareTerminal, Swords } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { LocaleSwitch, ThemeToggle } from "./Controls";
import { openPalette } from "./CommandPalette";
import { InstallButton } from "./InstallApp";
import { XpBadge } from "./XpBadge";

export const REPO_URL = "https://github.com/ibrahim-stitou/khwarizm";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" aria-label="Khwarizm" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight">
      <BrandMark className="size-7" />
      <span className={compact ? "hidden lg:inline" : undefined}>
        Khwa<span className="text-active">rizm</span>
      </span>
    </Link>
  );
}

export function SiteHeader({ children }: { children?: React.ReactNode }) {
  const { t } = useI18n();
  // Lab pages put their own controls in the header: their links stay icons until there is room for words.
  const label = children ? "hidden min-[1700px]:inline" : "hidden xl:inline";
  return (
    <header className="sticky top-0 z-30 border-b bg-bg/80 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="flex h-14 items-center gap-1.5 px-2 sm:gap-3 sm:px-4">
        <Logo compact={Boolean(children)} />
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 sm:gap-2">{children}</div>
        <button
          onClick={openPalette}
          className={cn("hidden shrink-0 items-center gap-2 rounded-lg border bg-panel px-2.5 py-1.5 text-xs text-muted transition hover:text-fg", children ? "xl:flex" : "lg:flex")}
        >
          {t.nav.search}
          <kbd className="flex items-center gap-0.5 rounded border bg-panel-2 px-1 font-mono text-[10px]">
            <Command className="size-3" />K
          </kbd>
        </button>
        <Link
          href="/course/"
          title={t.course.title}
          aria-label={t.course.title}
          className="flex shrink-0 items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs text-muted transition hover:text-fg"
        >
          <BookOpen className="size-4" />
          <span className={label}>{t.course.nav}</span>
        </Link>
        <Link
          href="/playground/"
          title={t.run.title}
          aria-label={t.run.title}
          className="flex shrink-0 items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs text-muted transition hover:text-fg max-[400px]:hidden"
        >
          <SquareTerminal className="size-4" />
          <span className={label}>{t.run.nav}</span>
        </Link>
        <Link
          href="/choose/"
          title={t.choose.title}
          aria-label={t.choose.title}
          className={cn("hidden shrink-0 items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs text-muted transition hover:text-fg", children ? "lg:flex" : "sm:flex")}
        >
          <Compass className="size-4" />
          <span className={label}>{t.choose.nav}</span>
        </Link>
        <Link
          href="/duel/"
          title={t.duel.title}
          aria-label={t.duel.title}
          className={cn("hidden shrink-0 items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs text-muted transition hover:text-fg", children ? "lg:flex" : "sm:flex")}
        >
          <Swords className="size-4" />
          <span className={label}>{t.duel.nav}</span>
        </Link>
        <Link
          href="/cheatsheet/"
          title={t.sheet.nav}
          aria-label={t.sheet.nav}
          className={cn("hidden shrink-0 items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs text-muted transition hover:text-fg", children ? "lg:flex" : "sm:flex")}
        >
          <Sigma className="size-4" />
          <span className={label}>{t.sheet.nav}</span>
        </Link>
        <InstallButton />
        {/* Lab pages fill the header with their own controls: there, the streak waits for wider screens. */}
        <StreakBadge className={children ? "hidden sm:flex" : undefined} />
        <XpBadge />
        <LocaleSwitch />
        <ThemeToggle />
        <a href={REPO_URL} target="_blank" rel="noreferrer" aria-label={t.nav.github} className="hidden text-muted hover:text-fg sm:block">
          <GithubMark className="size-5" />
        </a>
      </div>
    </header>
  );
}

/** Lucide dropped brand icons, so the GitHub mark is inlined. */
export function GithubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.3 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" />
    </svg>
  );
}
