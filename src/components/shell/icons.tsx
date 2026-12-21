import {
  ArrowRightLeft,
  Boxes,
  ChartColumnIncreasing,
  GitFork,
  Hash,
  Layers,
  Link,
  Rows3,
  Scale,
  Share2,
  Spline,
  Triangle,
  Type,
  Waypoints,
  type LucideIcon,
} from "lucide-react";
import { createElement } from "react";

/** Structures reference icons by name so their modules stay React-free. */
const ICONS: Record<string, LucideIcon> = {
  ArrowRightLeft,
  ChartColumnIncreasing,
  GitFork,
  Hash,
  Layers,
  Link,
  Rows3,
  Scale,
  Share2,
  Spline,
  Triangle,
  Type,
  Waypoints,
};

export const iconFor = (name: string): LucideIcon => ICONS[name] ?? Boxes;

/** Render-safe wrapper (avoids creating component references during render). */
export function StructureIcon({ name, className }: { name: string; className?: string }) {
  return createElement(iconFor(name), { className });
}
