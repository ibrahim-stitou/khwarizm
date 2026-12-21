"use client";

import Link from "next/link";
import { ArrowRight, Printer } from "lucide-react";
import type { BigO } from "@/engine/types";
import { STRUCTURES } from "@/structures/registry";
import { useI18n } from "@/i18n";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Button } from "@/components/ui/button";
import { iconFor } from "@/components/shell/icons";
import { cn } from "@/lib/utils";

/** Fast → slow. The color follows the same semantics as the canvas: green good, amber careful, red costly. */
const SCALE: readonly { o: BigO; cls: string }[] = [
  { o: "O(1)", cls: "border-success/50 bg-success/15 text-success" },
  { o: "O(log n)", cls: "border-success/40 bg-success/10 text-success" },
  { o: "O(k)", cls: "border-active/40 bg-active/10 text-active" },
  { o: "O(n)", cls: "border-compare/50 bg-compare/15 text-compare" },
  { o: "O(V + E)", cls: "border-compare/50 bg-compare/15 text-compare" },
  { o: "O(n log n)", cls: "border-compare/60 bg-compare/20 text-compare" },
  { o: "O(E log V)", cls: "border-compare/60 bg-compare/20 text-compare" },
  { o: "O(n²)", cls: "border-danger/50 bg-danger/15 text-danger" },
];

function Cost({ o }: { o: BigO | undefined }) {
  if (!o) return <span className="text-muted">—</span>;
  const cls = SCALE.find((s) => s.o === o)?.cls;
  return <span className={cn("inline-block rounded-md border px-1.5 py-0.5 font-mono text-xs whitespace-nowrap print:border-zinc-400 print:bg-transparent print:text-black", cls)}>{o}</span>;
}

export function CheatSheet() {
  const { t, l } = useI18n();
  const s = t.sheet;
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="print:hidden">
        <SiteHeader />
      </div>
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12 print:max-w-none print:p-0">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl print:text-2xl">{s.title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base print:text-xs">{s.lead}</p>
          </div>
          <Button variant="outline" onClick={() => window.print()} className="self-start print:hidden">
            <Printer />
            {s.print}
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-muted print:mt-3">
          <span className="mr-1">{s.scale}</span>
          {SCALE.filter((x) => x.o !== "O(E log V)" && x.o !== "O(V + E)").map((x) => (
            <Cost key={x.o} o={x.o} />
          ))}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 print:mt-4 print:grid-cols-2 print:gap-3">
          {STRUCTURES.map((st) => {
            const Icon = iconFor(st.meta.icon);
            const hasAmortized = st.operations.some((op) => op.complexity.amortized);
            return (
              <section key={st.meta.slug} className="break-inside-avoid rounded-xl border bg-panel p-4 print:rounded-lg print:p-2.5">
                <div className="mb-3 flex items-start justify-between gap-3 print:mb-1.5">
                  <div className="min-w-0">
                    <h2 className="flex items-center gap-2 font-semibold print:text-sm">
                      <Icon className="size-4 text-active print:hidden" />
                      {l(st.meta.name)}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted print:hidden">{l(st.meta.tagline)}</p>
                  </div>
                  <Link href={`/lab/${st.meta.slug}/`} className="flex shrink-0 items-center gap-1 text-xs text-active hover:underline print:hidden">
                    {s.open}
                    <ArrowRight className="size-3" />
                  </Link>
                </div>
                <div className="-mx-1 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm print:text-[10px]">
                    <thead>
                      <tr className="text-[11px] tracking-wide text-muted uppercase print:text-[9px]">
                        <th className="px-1 pb-1.5 font-medium">{s.operation}</th>
                        <th className="px-1 pb-1.5 font-medium">{s.best}</th>
                        <th className="px-1 pb-1.5 font-medium">{s.average}</th>
                        <th className="px-1 pb-1.5 font-medium">{s.worst}</th>
                        {hasAmortized && <th className="px-1 pb-1.5 font-medium">{s.amortized}</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {st.operations.map((op) => (
                        <tr key={op.id} className="border-t">
                          <td className="px-1 py-1.5 pr-2 print:py-0.5">{l(op.label)}</td>
                          <td className="px-1 py-1.5 print:py-0.5"><Cost o={op.complexity.best} /></td>
                          <td className="px-1 py-1.5 print:py-0.5"><Cost o={op.complexity.average} /></td>
                          <td className="px-1 py-1.5 print:py-0.5"><Cost o={op.complexity.worst} /></td>
                          {hasAmortized && <td className="px-1 py-1.5 print:py-0.5"><Cost o={op.complexity.amortized} /></td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
        <p className="mt-6 text-xs text-muted print:mt-3 print:text-[9px]">
          {s.footer} · structuraflow-one.vercel.app
        </p>
      </main>
    </div>
  );
}
