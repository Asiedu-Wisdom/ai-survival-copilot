"use client";

import { useEffect } from "react";

/** Registers the service worker (production only) and marks the page when it runs as an installed app. */
export function PwaSetup() {
  useEffect(() => {
    const legacyIos = (navigator as Navigator & { standalone?: boolean }).standalone === true;
    // In development, add ?pwa to any URL to preview the installed-app layout in a normal browser tab.
    const preview = process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).has("pwa");
    if (legacyIos || preview) document.documentElement.dataset.display = "standalone";

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
  }, []);
  return null;
}
