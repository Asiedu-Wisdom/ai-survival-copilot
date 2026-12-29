/* Survival Copilot service worker: lets the installed app open without a connection.
 *
 * - App pages (home, journey and its task pages, documents, setup, ask, scam, resources, privacy): network first, saved copy when offline
 *   or when the network takes longer than a few seconds (airports, arrival day without a SIM).
 * - Build files (/_next/static, icons, images, and photos resized by /_next/image): saved on first use.
 *   Their names change with every build (photos are content-hashed), so a saved copy is never stale.
 *   A photo that isn't saved simply doesn't show offline: components/Photo.tsx hides it.
 * - Never touched: /api (AI answers), /auth (sign-in), videos (the demo clip: large, and browsers
 *   fetch it in byte ranges), other sites (Supabase, Google), and anything that isn't a GET.
 *
 * Bump VERSION to drop everything saved by an older worker.
 */
const VERSION = "v6";
const PAGES = `sc-pages-${VERSION}`;
const STATIC = `sc-static-${VERSION}`;
const PRECACHE = ["/home", "/journey", "/documents", "/start", "/profile", "/settings", "/timeline", "/ask", "/scam", "/resources", "/offline"];
const SAVED_PAGES = new Set(["/", "/home", "/journey", "/documents", "/start", "/profile", "/settings", "/timeline", "/ask", "/scam", "/resources", "/privacy", "/offline"]);
// Journey stages and task pages (/journey/<stage>, /journey/task/<id>). Their HTML holds no personal
// data: the journey is filled in by the browser from this device's storage.
const isSavedPage = (path) => SAVED_PAGES.has(path) || /^\/journey\/(task\/)?[a-z0-9-]+$/.test(path);
const STATIC_LIMIT = 300;
const NETWORK_WAIT_MS = 4000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const pages = await caches.open(PAGES);
      const assets = new Set();
      await Promise.all(
        PRECACHE.map(async (path) => {
          try {
            const res = await fetch(path, { credentials: "same-origin" });
            // A redirect means the welcome screen came first: save the page on a later visit instead.
            if (!res.ok || res.redirected) return;
            const html = await res.clone().text();
            for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) assets.add(m[0]);
            await pages.put(path, res);
          } catch {}
        }),
      );
      const statics = await caches.open(STATIC);
      await Promise.all([...assets].map((url) => statics.add(url).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith("sc-") && key !== PAGES && key !== STATIC) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/") || url.pathname === "/sw.js") return;
  // Videos go straight to the network and are never saved (the poster .jpg is saved like other images).
  if (/\.(?:mp4|webm)$/.test(url.pathname)) return;

  if (req.mode === "navigate") {
    event.respondWith(page(req, url.pathname));
  } else if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/_next/image" ||
    /\.(?:png|jpg|jpeg|svg|webp|woff2)$/.test(url.pathname)
  ) {
    event.respondWith(saved(req));
  }
  // Everything else (page data for in-app navigation, the manifest) goes to the network as usual.
  // If in-app navigation fails offline, Next.js falls back to a full page load, which page() answers.
});

async function page(req, path) {
  const cache = await caches.open(PAGES);
  const network = fetch(req).then((res) => {
    // Only save real pages: not redirects (welcome screen) or errors.
    if (isSavedPage(path) && res.ok && res.type === "basic" && !res.redirected) {
      cache.put(path, res.clone()).catch(() => {});
    }
    return res;
  });
  const copy = await cache.match(path);
  if (!copy) return network.catch(async () => (await cache.match("/offline")) || Response.error());
  const slow = new Promise((resolve) => setTimeout(() => resolve(copy), NETWORK_WAIT_MS));
  return Promise.race([network, slow]).catch(() => copy);
}

async function saved(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === "basic") {
    await cache.put(req, res.clone());
    trim(cache);
  }
  return res;
}

async function trim(cache) {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - STATIC_LIMIT))) await cache.delete(key);
}
