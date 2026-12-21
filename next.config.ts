import type { NextConfig } from "next";

// Pure static export: the whole app runs in the browser and deploys to Vercel
// (or GitHub Pages, Netlify...) with zero server.
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default config;
