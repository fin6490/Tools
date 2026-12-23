// sw.js for /desk/: serves the owner's private files from this device. They are put in the cache by
// desk.js after the server has checked who is asking; without them every page here is empty.
const KEEP = "keep-desk", SITE = "keep-desk-site", BASE = "/desk/";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

async function kept(path) {
  if (!(await caches.has(KEEP))) return null;
  const c = await caches.open(KEEP), set = await c.match(BASE + "set.json");
  if (!set) return null;
  const f = (await set.json()).files[path];
  return f ? c.match(BASE + "b/" + f) : null;
}

// Everything else on the site: from the network, with a copy kept for playing offline.
async function site(req) {
  try {
    const res = await fetch(req);
    if (res.status === 200 && res.type === "basic") { const copy = res.clone(); caches.open(SITE).then((c) => c.put(req, copy)).catch(() => {}); }
    return res;
  } catch (err) {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  let path = url.pathname.startsWith(BASE) ? decodeURIComponent(url.pathname.slice(BASE.length)) : "";
  if (!path.includes("/")) { e.respondWith(site(e.request)); return; }
  if (path.endsWith("/")) path += "index.html";
  e.respondWith(kept(path).then((hit) => hit || site(e.request)));
});
