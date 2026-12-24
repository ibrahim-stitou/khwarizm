"use client";

import { Eraser, Play, RotateCcw, Square, SquareTerminal } from "lucide-react";
import { useState } from "react";
import { CodeEditor } from "@/components/code/CodeEditor";
import { RunOutput } from "@/components/code/RunOutput";
import { useRunner } from "@/components/code/useRunner";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { SAMPLES } from "@/lib/runner/samples";
import { FIRST_DOWNLOAD_MB, LANG_NAME, RUN_LANGS, type RunLang } from "@/lib/runner/types";
import { cn } from "@/lib/utils";
import { useDrafts } from "@/store/drafts";

/** Write and run code in four languages. Each sample exists in all of them, so tabs compare. */
export function Playground() {
  const { t, l } = useI18n();
  const [lang, setLang] = useState<RunLang>("python");
  const [sampleId, setSampleId] = useState(SAMPLES[0]!.id);
  const sample = SAMPLES.find((s) => s.id === sampleId)!;
  const [stdin, setStdin] = useState<string | null>(null);
  const input = stdin ?? sample.stdin ?? "";

  const key = `play:${lang}:${sample.id}`;
  const draft = useDrafts((s) => s.code[key]);
  const code = draft ?? sample.code[lang];
  const runner = useRunner();
  const run = () => void runner.run(lang, { code, stdin: input });

  const pick = (id: string) => {
    setSampleId(id);
    setStdin(null);
    runner.stop();
    runner.clear();
  };

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-3 py-5 sm:px-4 sm:py-8">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border bg-panel">
            <SquareTerminal className="size-5 text-active" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-balance sm:text-2xl">{t.run.title}</h1>
        </div>
        <p className="max-w-3xl text-sm text-pretty text-muted">{t.run.lead}</p>

        <div role="tablist" aria-label={t.run.language} className="mt-5 grid grid-cols-4 gap-1 rounded-xl border bg-panel p-1 sm:inline-grid">
          {RUN_LANGS.map((x) => (
            <button
              key={x}
              role="tab"
              aria-selected={x === lang}
              onClick={() => {
                setLang(x);
                runner.stop();
                runner.clear();
              }}
              className={cn(
                "min-h-10 rounded-lg px-1 text-xs font-medium text-muted transition sm:px-5 sm:text-sm",
                x === lang ? "bg-active text-white" : "hover:text-fg",
              )}
            >
              {LANG_NAME[x]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">{FIRST_DOWNLOAD_MB[lang] ? t.run.firstTime(LANG_NAME[lang], FIRST_DOWNLOAD_MB[lang]) : t.run.instant(LANG_NAME[lang])}</p>

        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section className="min-w-0">
            <div className="mb-2 flex items-center gap-2">
              <label className="flex min-w-0 flex-1 items-center gap-2 text-xs text-muted">
                {t.run.sample}
                <select
                  value={sampleId}
                  onChange={(e) => pick(e.target.value)}
                  className="h-9 min-w-0 rounded-lg border bg-panel px-2 text-base text-fg outline-none focus:border-active sm:text-sm"
                >
                  {SAMPLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {l(s.title)}
                    </option>
                  ))}
                </select>
              </label>
              <Button variant="ghost" size="sm" disabled={!code} onClick={() => useDrafts.getState().save(key, "")}>
                <Eraser /> <span className="max-sm:sr-only">{t.run.blank}</span>
              </Button>
              <Button variant="ghost" size="sm" disabled={draft === undefined} onClick={() => useDrafts.getState().discard(key)}>
                <RotateCcw /> <span className="max-sm:sr-only">{t.exercise.reset}</span>
              </Button>
            </div>
            <CodeEditor
              value={code}
              lang={lang}
              label={t.exercise.editor}
              onChange={(v) => useDrafts.getState().save(key, v)}
              onRun={run}
              className="max-h-[60vh] min-h-64 lg:max-h-[68vh]"
            />
          </section>

          <section className="min-w-0 space-y-3">
            <div className="flex items-center gap-3">
              {runner.stage ? (
                <Button variant="danger" size="lg" className="flex-1 lg:flex-none" onClick={runner.stop}>
                  <Square /> {t.run.stop}
                </Button>
              ) : (
                <Button variant="primary" size="lg" className="flex-1 lg:flex-none" onClick={run}>
                  <Play /> {t.run.run}
                </Button>
              )}
              <span className="hidden text-xs text-muted sm:inline">{t.run.keys}</span>
            </div>
            <RunOutput state={runner} />
            <label className="block text-xs text-muted">
              {t.run.input}
              <textarea
                value={input}
                onChange={(e) => setStdin(e.target.value)}
                rows={3}
                spellCheck={false}
                autoCapitalize="off"
                className="mt-1 block w-full resize-y rounded-lg border bg-panel-2 px-3 py-2 font-mono text-base text-fg outline-none focus:border-active sm:text-[13px]"
              />
            </label>
            <p className="text-xs text-pretty text-muted">{t.run.notes[lang]}</p>
          </section>
        </div>
      </main>
    </div>
  );
}
