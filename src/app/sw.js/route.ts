import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CHAPTERS, chapterHref } from "@/lib/course";
import { STRUCTURES } from "@/structures/registry";
import { DUELS } from "@/duels";

/**
 * The service worker, generated during `next build` (static export: this
 * becomes the file /sw.js). Built here rather than by a postbuild script so
 * every host that runs `next build` serves it, Vercel included.
 */
export const dynamic = "force-static";

const PAGES = ["/", "/daily/", "/course/", ...CHAPTERS.map(chapterHref), "/playground/", "/choose/", "/cheatsheet/", "/duel/", ...STRUCTURES.map((s) => `/lab/${s.meta.slug}/`), ...DUELS.map((d) => `/duel/${d.id}/`)];
/** From public/ and the app icon conventions. Share images (/og/) stay online only. */
const FILES = ["/manifest.webmanifest", "/icon.svg", "/apple-icon.png", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/maskable-512.png", "/runner/shared.js", "/runner/python.js", "/runner/cpp.js"];

/** Every compiled script, style and font: Next serves .next/static/* at /_next/static/*. */
function buildFiles(): string[] {
  const root = join(process.cwd(), ".next", "static");
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.endsWith(".map"))
    .map((e) => `/_next/static/${join(e.parentPath, e.name).slice(root.length + 1).replaceAll("\\", "/")}`)
    .sort();
}

export function GET() {
  const template = readFileSync(join(process.cwd(), "src", "pwa", "worker.js"), "utf8");
  const assets = [...PAGES, ...FILES, ...buildFiles()];
  // Build file names carry content hashes, so this changes whenever the app does.
  const version = createHash("sha256").update(template).update(assets.join("\n")).digest("hex").slice(0, 12);
  const fill = (src: string, marker: string, value: string) => {
    if (src.split(marker).length !== 2) throw new Error(`worker.js must contain ${marker} exactly once`);
    return src.replace(marker, () => value);
  };
  const body = fill(fill(template, '"__VERSION__"', JSON.stringify(version)), "__ASSETS__", JSON.stringify(assets));
  return new Response(body, {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
