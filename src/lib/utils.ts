import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Tone } from "@/engine/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** The one place the semantic color language is defined. */
export const TONE_COLOR: Record<Tone, string> = {
  idle: "var(--node-border)",
  active: "#3B82F6",
  success: "#10B981",
  compare: "#F59E0B",
  danger: "#F43F5E",
  ghost: "var(--ghost)",
};

export const TONE_TEXT: Record<Tone, string> = {
  idle: "text-fg",
  active: "text-blue-500",
  success: "text-emerald-500",
  compare: "text-amber-500",
  danger: "text-rose-500",
  ghost: "text-muted",
};
