// Writes out/sw.js: the service worker template plus the list of every exported
// file to precache, versioned by a hash of their contents. Runs after `next build`.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const OUT = "out";
/** Share images are for link previews, not for learning offline. */
const SKIP = [/^og\//, /^404/, /^_not-found\//, /^sw\.js$/, /\.map$/];

const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else files.push(relative(OUT, full).split(sep).join("/"));
  }
};
walk(OUT);

const kept = files.filter((f) => !SKIP.some((re) => re.test(f))).sort();
const hash = createHash("sha256");
for (const f of kept) hash.update(f).update(readFileSync(join(OUT, f)));
const version = hash.digest("hex").slice(0, 12);

// index.html is served at its folder's URL (trailingSlash: true), never at /index.html.
const urls = kept.map((f) => (f === "index.html" ? "/" : f.endsWith("/index.html") ? `/${f.slice(0, -"index.html".length)}` : `/${f}`));

const template = readFileSync("scripts/sw-template.js", "utf8");
const fill = (src, marker, value) => {
  if (src.split(marker).length !== 2) throw new Error(`sw-template.js must contain ${marker} exactly once`);
  return src.replace(marker, () => value);
};
const sw = fill(fill(template, '"__VERSION__"', JSON.stringify(version)), "__ASSETS__", JSON.stringify(urls));
writeFileSync(join(OUT, "sw.js"), sw);
console.log(`sw.js: ${urls.length} files precached, version ${version}`);
