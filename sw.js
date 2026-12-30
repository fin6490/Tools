// sw.js — SpinDecks service worker.
// Strategy: network-first for navigations and same-origin GETs, falling back
// to the cache when offline; the app shell is pre-cached on install so a cold
// offline load still works. Bump CACHE when shipping new assets.
const CACHE = "spindeck-v20261230a";

// Core shell — enough to boot the app offline. Tool-page HTML and JS modules
// are cached lazily on first visit (JS carries ?v= tokens, so a bump re-fetches).
const SHELL = [
  "/",
  "/index.html",
  "/css/styles.css",
  "/site.webmanifest",
  "/assets/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // addAll is atomic; tolerate a missing optional asset by adding individually.
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && !k.startsWith("keep-")).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // let cross-origin pass through
  // The Lobster Pots game engine is ~38 MB: leave it to the browser's own cache
  // rather than copying it into this one on every visit.
  if (url.pathname.startsWith("/lobster-pots/play/game/")) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        // Cache a copy of good responses for offline use.
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        // Offline: serve the cached page/asset, else fall back to the hub.
        caches.match(req).then((hit) => hit || caches.match("/index.html"))
      )
  );
});

// Daily reminder (Web Push from the daily-reminders function). The payload is
// { title, body, url, tag }; tapping it opens (or focuses) that page.
self.addEventListener("push", (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = {}; }
  let title = d.title || "Today's dive is ready", body = d.body || "Deep Dive, then Percentile and Angle: new puzzles, the same for everyone.";
  const tag = d.tag || "daily";
  event.waitUntil((async () => {
    // An egg from an earlier day's dive (js/pal.js leaves the note)? That's the news.
    if (tag.startsWith("daily")) try {
      const note = await caches.match("/egg", { cacheName: "keep-egg" });
      const today = Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1;
      if (note && Number(await note.text()) < today) { body = `Come and meet your new pal. ${title}.`; title = "Your egg is ready to hatch"; }
    } catch (e) { /* the usual message, then */ }
    await self.registration.showNotification(title, { body, tag, icon: "/assets/icon-192.png", badge: "/assets/icon-192.png", data: { url: d.url || "/daily/" } });
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/daily/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if (w.url.split("?")[0] === url.split("?")[0] && "focus" in w) return w.focus();
      }
      return self.clients.openWindow ? self.clients.openWindow(url) : null;
    })
  );
});
