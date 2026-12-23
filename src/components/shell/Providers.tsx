"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePreferences } from "@/store/preferences";
import { useDrafts } from "@/store/drafts";
import { useProgress } from "@/store/progress";
import { registerServiceWorker } from "@/lib/install";
import { CommandPalette } from "./CommandPalette";

/** Rehydrates persisted stores after mount and mirrors prefs onto <html>. */
export function Providers({ children }: { children: React.ReactNode }) {
  const theme = usePreferences((s) => s.theme);
  const locale = usePreferences((s) => s.locale);
  const ready = useSyncExternalStore(
    (cb) => usePreferences.persist.onFinishHydration(cb),
    () => usePreferences.persist.hasHydrated(),
    () => false,
  );

  useEffect(() => {
    const hadPrefs = localStorage.getItem("structuraflow:prefs") !== null;
    void usePreferences.persist.rehydrate();
    void useProgress.persist.rehydrate();
    void useDrafts.persist.rehydrate();
    registerServiceWorker();
    // First visit: follow the browser language.
    if (!hadPrefs && navigator.language.toLowerCase().startsWith("fr")) usePreferences.getState().setLocale("fr");
  }, []);

  // Only mirror once persisted prefs are loaded, so we never fight the boot script.
  useEffect(() => {
    if (ready) document.documentElement.classList.toggle("dark", theme === "dark");
  }, [ready, theme]);

  useEffect(() => {
    if (ready) document.documentElement.lang = locale;
  }, [ready, locale]);

  return (
    <>
      {children}
      <CommandPalette />
    </>
  );
}
