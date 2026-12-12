import type { MetadataRoute } from "next";

/** Makes the site installable ("Add to Home Screen"). Served at /manifest.webmanifest. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Survival Copilot",
    short_name: "Survival Copilot",
    description: "Your move to France, step by step: checklist, answers with official sources, and a scam checker for international students.",
    start_url: "/timeline",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "en",
    categories: ["education", "travel", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "My checklist", url: "/timeline" },
      { name: "Ask a question", url: "/ask" },
      { name: "Scam Checker", url: "/scam" },
    ],
  };
}
