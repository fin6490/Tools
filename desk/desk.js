// desk.js: private files for the site owner. The server decides who that is (owner-files function);
// everyone else sees an empty page. The files are kept on this device and served by /desk/sw.js.
import { isSignedIn, getAccessToken } from "/js/supa.js?v=20261226c";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "/js/supa-config.js?v=20261226c";

const KEEP = "keep-desk", BASE = "/desk/", SET = "main";
const $ = (s) => document.querySelector(s);
const note = (t) => { $("#hdNote").textContent = t; };
const query = new URLSearchParams(location.search);
const mb = (n) => (n / 1048576).toFixed(1);

const forget = () => caches.delete(KEEP);
const hex = async (buf) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((x) => x.toString(16).padStart(2, "0")).join("");

async function ask(have) {
  const token = await getAccessToken();
  if (!token) return { code: 401 };
  const res = await fetch(`${SUPABASE_URL}/functions/v1/owner-files`, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ action: "open", set: SET, have }),
  });
  return res.ok ? { code: 200, set: await res.json() } : { code: res.status };
}

// Files are stored by content, and set.json goes in last: a download that stops half way picks up
// where it left off, and never leaves old and new files mixed.
async function bring(cache, have, set) {
  const todo = [...new Map(set.files.filter((f) => !have.has(f.sha)).map((f) => [f.sha, f])).values()].sort((a, b) => b.size - a.size);
  const all = todo.reduce((n, f) => n + f.size, 0); let done = 0;
  const tell = () => all && note(`Getting your files: ${mb(done)} of ${mb(all)} MB`);
  tell();
  const one = async (f) => {
    for (let go = 1; ; go++) {
      try {
        const res = await fetch(f.url, { cache: "no-store" }); if (!res.ok) throw new Error(String(res.status));
        const buf = await res.arrayBuffer(); if ((await hex(buf)) !== f.sha) throw new Error("damaged file");
        await cache.put(BASE + "b/" + f.sha, new Response(buf, { headers: { "Content-Type": f.type, "Content-Length": String(buf.byteLength) } }));
        done += f.size; tell(); return;
      } catch (err) { if (go === 3) throw err; await new Promise((r) => setTimeout(r, 600 * go)); }
    }
  };
  await Promise.all(Array.from({ length: 5 }, async () => { while (todo.length) await one(todo.shift()); }));
  await cache.put(BASE + "set.json", new Response(JSON.stringify({ version: set.version, files: Object.fromEntries(set.files.map((f) => [f.path, f.sha])) }), { headers: { "Content-Type": "application/json" } }));
  const live = new Set(set.files.map((f) => BASE + "b/" + f.sha));
  for (const k of await cache.keys()) { const p = new URL(k.url).pathname; if (p.startsWith(BASE + "b/") && !live.has(p)) await cache.delete(k); }
}

function door(text) {
  const pass = new URLSearchParams(query); pass.delete("go");
  const href = BASE + "play/" + (String(pass) && "?" + pass);
  note(text);
  if (!$("#hdCta a")) { const a = document.createElement("a"); a.className = "btn primary hr-cta-btn"; a.href = href; a.textContent = "Open"; $("#hdCta").append(a); }
  // Straight in when a link asked for it, but never twice in a row, in case this browser won't serve the files.
  const last = Number(sessionStorage.getItem("desk.go") || 0);
  if (query.has("go") && Date.now() - last > 15000) { sessionStorage.setItem("desk.go", String(Date.now())); location.replace(href); }
}

async function start() {
  if (!("caches" in window)) return;
  if (!isSignedIn()) return void forget();
  const kept = (await caches.has(KEEP)) ? await caches.open(KEEP) : null;
  const ready = kept && (await kept.match(BASE + "set.json"));
  const have = new Set(kept ? (await kept.keys()).map((k) => new URL(k.url).pathname).filter((p) => p.startsWith(BASE + "b/")).map((p) => p.slice(BASE.length + 2)) : []);
  let got;
  try { got = await ask([...have]); } catch { got = { code: 0 }; }
  if (got.code === 401 || got.code === 404) return void forget();
  if (got.code === 200) {
    try {
      if (!("serviceWorker" in navigator)) throw new Error("no service worker");
      await navigator.serviceWorker.register(BASE + "sw.js", { scope: BASE, updateViaCache: "none" });
      await navigator.serviceWorker.ready;
    } catch { return note("This browser can't keep the files. Private windows usually can't: try a normal one."); }
    try { await navigator.storage?.persist?.(); } catch { /* fine without */ }
    try { await bring(await caches.open(KEEP), have, got.set); return door("Only your account can open this."); }
    catch { if (!ready) return note("The download stopped. Reload the page to carry on from where it got to."); }
  }
  if (ready) door("Couldn't check for updates, so this is the copy on this device.");
}
start();
