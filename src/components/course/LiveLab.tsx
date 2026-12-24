"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StructureCanvas } from "@/components/canvas/StructureCanvas";
import { OperationPanel } from "@/components/lab/OperationPanel";
import { useLab } from "@/components/lab/useLab";
import { PlaybackBar } from "@/components/playback/PlaybackBar";
import { PredictionCard } from "@/components/playback/PredictionCard";
import { usePlaybackClock } from "@/components/playback/usePlaybackClock";
import type { AnyStructure } from "@/engine/define";
import { formatMsg, useI18n } from "@/i18n";
import { selectScene, selectStep, usePlayback } from "@/store/playback";

/** The lab, in the middle of the chapter: read about the structure, then make it move. */
export function LiveLab({ structure }: { structure: AnyStructure }) {
  const { t, l, locale } = useI18n();
  const lab = useLab(structure, structure.defaultSeed);
  const scene = usePlayback(selectScene);
  const step = usePlayback(selectStep);
  usePlaybackClock();

  return (
    <section id="live" data-testid="live-lab" className="my-8 scroll-mt-20 rounded-2xl border border-active/40 bg-active/5 p-3 sm:p-4">
      <h2 className="text-base font-bold tracking-tight">{t.course.live}</h2>
      <p className="mb-3 text-sm text-muted">{t.course.liveHint}</p>
      <div className="overflow-hidden rounded-xl border bg-panel">
        <div className="dot-grid relative h-60 sm:h-72">
          <PredictionCard messages={structure.messages} />
          {scene && <StructureCanvas scene={scene} mode="engineer" locale={locale} terms={structure.terms} glyph={structure.analogy.glyph} interactive={false} className="p-3" />}
        </div>
        <p className="min-h-16 border-t px-3 py-2.5 text-sm" aria-live="polite">
          {step ? formatMsg(step.caption, structure.messages, locale) : <span className="text-muted">{t.lab.idle}</span>}
        </p>
      </div>
      <PlaybackBar className="mt-2 shadow-none" />
      <OperationPanel structure={structure} size={lab.size} onRun={(op, arg) => void lab.run(op, arg)} className="mt-2" />
      <Link href={`/lab/${structure.meta.slug}/`} className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-active hover:underline">
        {t.course.openLab(l(structure.meta.name))} <ArrowRight className="size-4" />
      </Link>
    </section>
  );
}
