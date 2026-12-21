"use client";

import { useCallback } from "react";
import type { Locale, LocalizedText, Msg } from "@/engine/types";
import { usePreferences } from "@/store/preferences";
import { en, type Dictionary } from "./en";
import { fr } from "./fr";

const DICTIONARIES: Record<Locale, Dictionary> = { en, fr };

/** Replace `{name}` placeholders. */
export function interpolate(template: string, params?: Readonly<Record<string, string | number>>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in params ? String(params[name]) : whole));
}

/** Resolve a step message against a structure's catalog. Unknown keys render as-is (visible in dev). */
export function formatMsg(m: Msg, catalog: Readonly<Record<string, LocalizedText>>, locale: Locale): string {
  const entry = catalog[m.key];
  return entry ? interpolate(entry[locale], m.params) : m.key;
}

/**
 * The one hook components need:
 *   const { t, l, locale } = useI18n();
 *   t.playback.play        // UI strings
 *   l(structure.meta.name) // co-located LocalizedText
 */
export function useI18n() {
  const locale = usePreferences((s) => s.locale);
  const l = useCallback((text: LocalizedText) => text[locale], [locale]);
  return { t: DICTIONARIES[locale], l, locale };
}
