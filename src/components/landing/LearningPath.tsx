"use client";

import { ProgressTransfer } from "@/components/shell/ProgressTransfer";
import { motion } from "framer-motion";
import { ArrowRight, Compass, Crown, Eye, GitPullRequest, Star } from "lucide-react";
import Link from "next/link";
import { REPO_URL } from "@/components/shell/SiteHeader";
import { StructureIcon } from "@/components/shell/icons";
import { LEVELS } from "@/engine/types";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { levelProgress, nextMission } from "@/lib/xp";
import { ROADMAP, STRUCTURES } from "@/structures/registry";
import { useProgress } from "@/store/progress";

const LEVEL_ICONS = [Eye, Compass, Crown];
const LEVEL_TONES = ["text-success border-success/40 bg-success/5", "text-active border-active/40 bg-active/5", "text-compare border-compare/40 bg-compare/5"];

/** The landing's "metro line": ten stations, three stars each, with the next stop highlighted. */
export function LearningPath() {
  const { t, l } = useI18n();
  const completed = useProgress((s) => s.completed);
  const rows = STRUCTURES.map((s) => {
    const levels = levelProgress(s, completed);
    const done = levels.reduce((a, p) => a + p.done, 0);
    return { s, levels, done, mastered: levels.every((p) => p.star) };
  });
  const currentIndex = rows.findIndex((r) => !r.mastered);

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <h2 className="mb-6 text-3xl font-bold tracking-tight">{t.landing.levelsTitle}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {LEVELS.map((lv) => {
            const Icon = LEVEL_ICONS[lv - 1] ?? Eye;
            return (
              <div key={lv} className={cn("rounded-xl border p-5", LEVEL_TONES[lv - 1])}>
                <div className="mb-2 flex items-center gap-2 font-semibold">
                  <Icon className="size-5" /> {lv}. {t.lab.levels[lv - 1]}
                </div>
                <p className="text-sm text-muted">{t.lab.levelBlurbs[lv - 1]}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        <h2 className="text-3xl font-bold tracking-tight">{t.landing.pathTitle}</h2>
        <p className="mt-2 mb-10 max-w-2xl text-muted">{t.landing.pathSubtitle}</p>

        <ol className="relative">
          {/* The line itself: solid up to the current station, dashed after. */}
          <div className="absolute top-4 bottom-4 left-5 w-0.5 border-l-2 border-dashed border-border md:left-1/2 md:-translate-x-1/2" aria-hidden />
          <div
            className="absolute top-4 left-5 w-0.5 bg-gradient-to-b from-emerald-400 to-blue-500 md:left-1/2 md:-translate-x-1/2"
            style={{ height: `${(Math.max(0, currentIndex === -1 ? rows.length - 1 : currentIndex) / Math.max(1, rows.length - 1)) * 100}%` }}
            aria-hidden
          />
          {rows.map(({ s, levels, done, mastered }, i) => {
            const current = i === currentIndex;
            const left = i % 2 === 0;
            const upcoming = nextMission(s, completed);
            const href = upcoming && current ? `/lab/${s.meta.slug}/?challenge=${upcoming.id}` : `/lab/${s.meta.slug}/`;
            return (
              <motion.li
                key={s.meta.slug}
                initial={{ opacity: 0, x: left ? -16 : 16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                className={cn("relative mb-4 flex items-center pl-12 sm:mb-5 sm:pl-14 md:pl-0", left ? "md:flex-row" : "md:flex-row-reverse")}
              >
                <span
                  className={cn(
                    "absolute left-5 z-10 flex size-9 -translate-x-1/2 items-center justify-center rounded-full border-2 bg-bg font-mono text-sm font-bold md:left-1/2",
                    mastered ? "border-success text-success" : current ? "border-active text-active shadow-[0_0_0_6px_rgba(59,130,246,0.15)]" : "text-muted",
                  )}
                >
                  {mastered ? "✓" : i + 1}
                </span>
                <Link
                  href={href}
                  className={cn(
                    "group block w-full rounded-xl border bg-panel p-3 transition hover:border-active/60 hover:bg-panel-2 sm:p-4 md:w-[calc(50%-2.5rem)]",
                    current && "border-active/60 ring-1 ring-active/30",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="hidden size-10 shrink-0 items-center justify-center rounded-lg border bg-panel-2 min-[400px]:flex">
                      <StructureIcon name={s.meta.icon} className={cn("size-5", mastered ? "text-success" : "text-active")} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-medium">{l(s.meta.name)}</span>
                        {current && (
                          <span className="rounded-full bg-active px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-white">
                            {done === 0 ? t.landing.startHere : t.landing.continueHere}
                          </span>
                        )}
                        {mastered && <span className="text-[10px] font-semibold text-success uppercase">{t.landing.mastered}</span>}
                      </div>
                      <div className="line-clamp-2 text-xs text-muted md:line-clamp-1">
                        {t.landing.categories[s.meta.category]} · {l(s.meta.tagline)}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="flex">
                        {levels.map((p) => (
                          <Star key={p.level} className={cn("size-3.5 sm:size-4", p.star ? "fill-compare text-compare" : "text-muted/40")} />
                        ))}
                      </span>
                      <span className="font-mono text-[10px] text-muted">
                        {done}/{s.challenges.length}
                      </span>
                    </div>
                    <ArrowRight className="hidden size-4 shrink-0 text-muted sm:block transition group-hover:translate-x-0.5 group-hover:text-active" />
                  </div>
                </Link>
              </motion.li>
            );
          })}
        </ol>
        <ProgressTransfer />
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <h2 className="mb-6 flex items-center gap-2 text-xl font-semibold tracking-tight">
          <GitPullRequest className="size-5 text-compare" /> {t.landing.helpWanted}
        </h2>
        <div className="flex flex-wrap gap-2">
          {ROADMAP.map((r) => (
            <a key={r.slug} href={REPO_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-full border border-dashed bg-panel px-3 py-1.5 text-sm text-muted transition hover:border-compare/60 hover:text-fg">
              <StructureIcon name={r.icon} className="size-4" /> {l(r.name)}
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
