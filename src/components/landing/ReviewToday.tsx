"use client";

import { motion } from "framer-motion";
import { ArrowRight, CalendarCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StructureIcon } from "@/components/shell/icons";
import { useI18n } from "@/i18n";
import { daysUntil, dueToday } from "@/lib/review";
import { getStructure } from "@/structures/registry";
import { useProgress } from "@/store/progress";

/**
 * The spaced-review nudge. It only appears once a quiz has been passed, so a
 * newcomer's home page stays as simple as before.
 */
export function ReviewToday() {
  const { t, l } = useI18n();
  const review = useProgress((s) => s.review);
  const [now] = useState(() => new Date());
  const slugs = Object.keys(review);
  if (slugs.length === 0) return null;

  const due = dueToday(review, now).flatMap((slug) => getStructure(slug) ?? []);
  const upcoming = slugs
    .map((slug) => ({ slug, days: daysUntil(review[slug]!, now) }))
    .sort((a, b) => a.days - b.days)[0];
  const nextStructure = upcoming ? getStructure(upcoming.slug) : undefined;

  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto mb-10 max-w-6xl px-4 sm:px-6">
      <div className={due.length ? "rounded-xl border border-compare/50 bg-compare/5 p-4 sm:p-5" : "rounded-xl border bg-panel p-4 sm:p-5"}>
        <div className="flex items-center gap-2">
          <CalendarCheck className={due.length ? "size-5 text-compare" : "size-5 text-success"} />
          <h2 className="font-semibold">{t.review.title}</h2>
        </div>
        <p className="mt-1 text-sm text-muted">
          {due.length ? t.review.due(due.length) : nextStructure && upcoming ? t.review.later(l(nextStructure.meta.name), upcoming.days) : null}
        </p>
        {due.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {due.map((s) => (
              <Link
                key={s.meta.slug}
                href={`/lab/${s.meta.slug}/quiz/`}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border bg-panel px-3 text-sm font-medium transition hover:border-compare/60"
              >
                <StructureIcon name={s.meta.icon} className="size-4 text-compare" />
                {l(s.meta.name)}
                <ArrowRight className="size-3.5 text-muted" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </motion.section>
  );
}
