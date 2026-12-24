"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Compass, Flame, CornerDownLeft, Download, Languages, Moon, Search, Sigma, SquareTerminal, Swords, Trophy } from "lucide-react";
import { DUELS } from "@/duels";
import { exportProgress } from "./ProgressTransfer";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n";
import { CHAPTERS, chapterHref } from "@/lib/course";
import { cn } from "@/lib/utils";
import { STRUCTURES } from "@/structures/registry";
import { usePreferences } from "@/store/preferences";
import { iconFor } from "./icons";

const OPEN_EVENT = "structuraflow:palette";
export const openPalette = () => window.dispatchEvent(new Event(OPEN_EVENT));

interface Item {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  run(): void;
}

/** Ctrl/Cmd + K: jump anywhere. */
export function CommandPalette() {
  const { t, l, locale } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);

  useEffect(() => {
    // Fresh search every time the palette opens or closes.
    const clear = () => {
      setQuery("");
      setCursor(0);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        clear();
        setOpen((o) => !o);
      } else if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => {
      clear();
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  const items = useMemo<Item[]>(() => {
    const prefs = usePreferences.getState();
    const list: Item[] = STRUCTURES.flatMap((s) => [
      { id: s.meta.slug, group: t.palette.structures, label: l(s.meta.name), hint: l(s.meta.tagline), icon: iconFor(s.meta.icon), run: () => router.push(`/lab/${s.meta.slug}/`) },
      ...s.challenges.map((c) => ({
        id: `${s.meta.slug}:${c.id}`,
        group: t.lab.challenges,
        label: l(c.title),
        hint: l(s.meta.name),
        icon: Trophy,
        run: () => router.push(`/lab/${s.meta.slug}/?challenge=${c.id}`),
      })),
    ]);
    list.push(
      ...DUELS.map((d) => ({ id: `duel-${d.id}`, group: t.duel.title, label: l(d.title), hint: l(d.question), icon: Swords, run: () => router.push(`/duel/${d.id}/`) })),
      { id: "daily", group: t.palette.actions, label: t.daily.title, icon: Flame, run: () => router.push("/daily/") },
      { id: "course", group: t.palette.actions, label: t.course.title, icon: BookOpen, run: () => router.push("/course/") },
      { id: "playground", group: t.palette.actions, label: t.run.title, hint: "Python JavaScript TypeScript C++", icon: SquareTerminal, run: () => router.push("/playground/") },
      { id: "choose", group: t.palette.actions, label: t.choose.title, icon: Compass, run: () => router.push("/choose/") },
      { id: "cheatsheet", group: t.palette.actions, label: t.sheet.title, icon: Sigma, run: () => router.push("/cheatsheet/") },
      { id: "export", group: t.palette.actions, label: t.transfer.export, icon: Download, run: exportProgress },
      { id: "lang", group: t.palette.actions, label: locale === "en" ? "Passer en français" : "Switch to English", icon: Languages, run: () => prefs.setLocale(locale === "en" ? "fr" : "en") },
      { id: "theme", group: t.palette.actions, label: t.nav.theme, icon: Moon, run: () => prefs.setTheme(prefs.theme === "dark" ? "light" : "dark") },
      ...CHAPTERS.map((ch) => ({ id: `chapter-${ch.n}`, group: t.course.nav, label: l(ch.title), hint: t.course.chapter(ch.n), icon: BookOpen, run: () => router.push(chapterHref(ch)) })),
    );
    const q = query.trim().toLowerCase();
    return q ? list.filter((i) => `${i.label} ${i.hint ?? ""}`.toLowerCase().includes(q)) : list;
  }, [query, t, l, locale, router]);

  const choose = (item: Item | undefined) => {
    if (!item) return;
    setOpen(false);
    item.run();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[15vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
          <motion.div
            role="dialog"
            aria-modal
            initial={{ y: -10, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: -10, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border bg-panel shadow-2xl"
          >
            <div className="flex items-center gap-2 border-b px-4">
              <Search className="size-4 text-muted" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setCursor(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") setCursor((c) => Math.min(items.length - 1, c + 1));
                  else if (e.key === "ArrowUp") setCursor((c) => Math.max(0, c - 1));
                  else if (e.key === "Enter") choose(items[cursor]);
                  else return;
                  e.preventDefault();
                }}
                placeholder={t.palette.placeholder}
                className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
              />
            </div>
            <ul className="max-h-80 overflow-y-auto p-2">
              {items.length === 0 && <li className="p-4 text-center text-sm text-muted">{t.palette.empty}</li>}
              {items.map((item, i) => (
                <li key={item.id}>
                  {(i === 0 || items[i - 1]?.group !== item.group) && <div className="px-2 pt-2 pb-1 text-[11px] font-medium tracking-wide text-muted uppercase">{item.group}</div>}
                  <button
                    onMouseEnter={() => setCursor(i)}
                    onClick={() => choose(item)}
                    className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm", i === cursor && "bg-panel-2")}
                  >
                    <item.icon className="size-4 text-muted" />
                    <span className="flex-1 truncate">
                      {item.label}
                      {item.hint && <span className="ml-2 text-xs text-muted">{item.hint}</span>}
                    </span>
                    {i === cursor && <CornerDownLeft className="size-3.5 text-muted" />}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
