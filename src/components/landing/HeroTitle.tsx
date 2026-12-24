"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The headline is itself a data structure: the first line is an array, one word per cell,
 * with its index above and a pointer `i` scanning it like a loop would.
 */
export function HeroTitle({ line1, line2 }: { line1: string; line2: string }) {
  const words = line1.split(" ");
  const half = Math.ceil(words.length / 2);
  const still = useReducedMotion();
  const [i, setI] = useState(0);

  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setI((n) => (n + 1) % words.length), 1400);
    return () => clearInterval(id);
  }, [still, words.length]);

  return (
    <h1 aria-label={`${line1} ${line2}`} className="leading-tight font-bold tracking-tight">
      {/* Two rows of two on a phone (no orphan word), one row from a tablet up. */}
      <span aria-hidden className="flex flex-col gap-y-7 pb-6 text-[1.85rem] sm:flex-row sm:gap-x-2 sm:text-4xl lg:text-[2.1rem] xl:text-[2.3rem]">
        {[words.slice(0, half), words.slice(half)].map((row, r) => (
          <span key={r} className="flex gap-x-1.5 sm:gap-x-2">
            {row.map((w, k) => {
              const n = r * half + k;
              return (
              <span key={n} className="relative inline-flex flex-col items-center">
                <span className={cn("mb-1 font-mono text-[10px] font-normal tracking-normal transition-colors sm:text-xs", n === i ? "text-active" : "text-muted/70")}>
                  {n}
                </span>
                <span
                  className={cn(
                    "rounded-lg border px-2 pb-1 transition-colors duration-300 sm:rounded-xl sm:px-3",
                    n === i ? "border-active/70 bg-active/10 shadow-[0_0_24px_-6px] shadow-active/60" : "border-dashed border-border",
                  )}
                >
                  {w}
                </span>
                <span
                  className={cn(
                    "absolute -bottom-6 flex flex-col items-center font-mono text-xs font-semibold tracking-normal text-active transition-all duration-300 sm:-bottom-7",
                    n === i ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
                  )}
                >
                  <span className="leading-none">▲</span>
                  <span className="leading-none">i</span>
                </span>
              </span>
              );
            })}
          </span>
        ))}
      </span>
      <span aria-hidden className="mt-3 block pb-2 leading-[1.12] text-[2.1rem] sm:text-5xl xl:text-[3.4rem] bg-gradient-to-r from-blue-500 via-emerald-400 to-amber-400 bg-clip-text text-balance text-transparent">
        {line2}
      </span>
    </h1>
  );
}
