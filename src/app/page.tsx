"use client";

import { BrandMark } from "@/components/brand/BrandMark";
import { InstallCard } from "@/components/shell/InstallApp";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Brain, Code2, Compass, Gauge, History, Sigma, Sparkles, Swords } from "lucide-react";
import Link from "next/link";
import { HeroPlayground } from "@/components/landing/HeroPlayground";
import { LearningPath } from "@/components/landing/LearningPath";
import { ReviewToday } from "@/components/landing/ReviewToday";
import { GithubMark, REPO_URL, SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { resumePoint } from "@/lib/guide";
import { useProgress } from "@/store/progress";

const PILLAR_ICONS = [History, Brain, Code2, Gauge, Sparkles, Swords];
const PILLAR_COLORS = ["text-active", "text-compare", "text-active", "text-success", "text-compare", "text-danger"];

export default function Landing() {
  const { t, l } = useI18n();
  const completed = useProgress((s) => s.completed);
  // One obvious first step: the next mission on the learning path, not a page to figure out.
  const resume = resumePoint(completed);

  return (
    <div className="min-h-dvh">
      <SiteHeader />

      <section className="dot-grid relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[880px] -translate-x-1/2 rounded-full bg-active/15 blur-[120px]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:gap-12 sm:px-6 sm:py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <span className="mb-5 inline-flex rounded-full border bg-panel/70 px-3 py-1 text-xs text-muted">{t.landing.eyebrow}</span>
            <h1 className="text-[2.1rem] leading-tight font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              {t.landing.title1}{" "}
              <span className="bg-gradient-to-r from-blue-500 via-emerald-400 to-amber-400 bg-clip-text text-transparent">{t.landing.title2}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-pretty text-muted">{t.landing.subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="primary" size="lg">
                <Link href={resume?.href ?? "/lab/array/"}>
                  {resume ? (resume.started ? t.landing.resume(l(resume.structure.meta.name)) : t.landing.start(l(resume.structure.meta.name))) : t.landing.cta}{" "}
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <a href={REPO_URL} target="_blank" rel="noreferrer">
                  <GithubMark className="size-4" /> {t.landing.secondary}
                </a>
              </Button>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}>
            <HeroPlayground />
          </motion.div>
        </div>
      </section>

      <div className="pt-12 sm:pt-16">
        <ReviewToday />
        <LearningPath />
      </div>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="mb-10 text-3xl font-bold tracking-tight">{t.landing.pillarsTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {t.landing.pillars.map((p, i) => {
            const Icon = PILLAR_ICONS[i] ?? Sparkles;
            return (
              <motion.div
                key={p.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="rounded-xl border bg-panel p-5"
              >
                <Icon className={`mb-3 size-5 ${PILLAR_COLORS[i]}`} />
                <h3 className="font-semibold">{p.title}</h3>
                <p className="mt-1 text-sm text-muted">{p.body}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <footer className="flex flex-col items-center gap-2 border-t px-4 py-8 text-center text-sm text-muted">
        <Link href="/course/" className="flex items-center gap-1.5 text-fg hover:text-active">
          <BookOpen className="size-4" />
          {t.course.title}
        </Link>
        <Link href="/choose/" className="flex items-center gap-1.5 text-fg hover:text-active">
          <Compass className="size-4" />
          {t.choose.title}
        </Link>
        <Link href="/duel/" className="flex items-center gap-1.5 text-fg hover:text-active">
          <Swords className="size-4" />
          {t.duel.title}
        </Link>
        <Link href="/cheatsheet/" className="flex items-center gap-1.5 text-fg hover:text-active">
          <Sigma className="size-4" />
          {t.sheet.title}
        </Link>
        <div className="my-3">
          <InstallCard />
        </div>
        <p className="mt-3 flex max-w-xl items-start gap-2 text-left text-xs leading-relaxed">
          <BrandMark className="mt-0.5 size-5 shrink-0 text-fg" />
          <span>{t.landing.nameStory}</span>
        </p>
        {t.landing.footer}
      </footer>
    </div>
  );
}
