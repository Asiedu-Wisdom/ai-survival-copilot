import { readFileSync } from "node:fs";

// Shown in Settings > About.
const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: { NEXT_PUBLIC_APP_VERSION: version },
  // 75 is the default; 60 is for the hero pictures, which are always under a dark layer.
  images: { qualities: [60, 75] },
  async headers() {
    return [
      {
        // The browser must always check for a new service worker, or app updates get stuck.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
};
export default nextConfig;
