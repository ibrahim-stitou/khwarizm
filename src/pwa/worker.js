/*
 * Khwarizm service worker, served at /sw.js by src/app/sw.js/route.ts, which
 * fills in VERSION (a hash of the build) and ASSETS (every page and build file)
 * at build time, so the whole site works offline.
 */
const VERSION = "__VERSION__";
const CACHE = `khwarizm-${VERSION}`;
const ASSETS = __ASSETS__;
/** Past this, a slow network loses to the cached copy. */
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("khwarizm-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** Cache key without the query string: Next adds cache-busting params (?_rsc=…) to static files. */
const keyOf = (request) => {
  const url = new URL(request.url);
  return url.origin + url.pathname;
};

function fetchAndKeep(request) {
  return fetch(request).then((response) => {
    if (response.ok && response.type === "basic") {
      const copy = response.clone();
      void caches.open(CACHE).then((cache) => cache.put(keyOf(request), copy));
    }
    return response;
  });
}

/** Pages and data: fresh when online, cached when offline or too slow. */
async function networkFirst(request) {
  const network = fetchAndKeep(request);
  try {
    return await Promise.race([network, new Promise((_, reject) => setTimeout(() => reject(new Error("slow")), NETWORK_TIMEOUT_MS))]);
  } catch {
    const hit = await caches.match(keyOf(request));
    if (hit) return hit;
    if (request.mode === "navigate") {
      const home = await caches.match(new URL("/", self.location.origin).href);
      if (home) return home;
    }
    return network;
  }
}

/** Hashed build files never change: serve from cache, fetch once. */
async function cacheFirst(request) {
  return (await caches.match(keyOf(request))) ?? fetchAndKeep(request);
}

/**
 * Web Worker scripts read their bootstrap config from their own URL (?params=…).
 * A worker's location is its response's URL, and a cached response carries the
 * cache key (no query), so hand back a fresh Response: it keeps the requested URL.
 */
async function workerScript(request) {
  const hit = await caches.match(keyOf(request));
  if (!hit) return fetch(request);
  return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers: hit.headers });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.destination === "worker") return event.respondWith(workerScript(request));
  event.respondWith(url.pathname.startsWith("/_next/static/") ? cacheFirst(request) : networkFirst(request));
});
