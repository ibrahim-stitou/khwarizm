import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/** Makes Khwarizm installable (home screen, full screen, offline). No app store needed. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Khwarizm: data structures you can touch",
    short_name: "Khwarizm",
    description: "Learn data structures and algorithms step by step: animations, live code, predictions, missions. English and French, works offline.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#09090b",
    theme_color: "#09090b",
    categories: ["education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Sorting lab", short_name: "Sorting", url: "/lab/sorting/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Duel mode", short_name: "Duel", url: "/duel/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Big-O cheat sheet", short_name: "Big-O", url: "/cheatsheet/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
