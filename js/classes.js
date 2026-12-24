// classes.js — class leaderboards. A teacher makes a class (a 6-character code)
// and pupils join it from their own phone or laptop with a first name or a
// nickname. No scores are copied: a class board is the Daily Champion board
// (and the practice dives) filtered down to the class's devices.
//
// What's stored: the class name, and for each member their class nickname,
// the browser's random device id and a hash of a random per-browser secret
// (so only that browser can rename itself or leave). The teacher's browser
// keeps the key that manages the class; the server only has its hash.
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_ENABLED } from "./supa-config.js?v=20261224k";
import { myDeviceId } from "./supa.js?v=20261224k";

const MY_KEY = "spindeck.class";          // { code, name, me } — the class this browser is in
const OWN_KEY = "spindeck.classOwn";      // { CODE: { key, name } } — classes this browser made
const SECRET_KEY = "spindeck.classSecret";

export const enabled = SUPABASE_ENABLED;
export const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
// Pupils may type a code in lower case or with spaces or a dash.
export const normCode = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
export const PAGE = "/class-leaderboard/";
export const classUrl = (code) => `${PAGE}?c=${encodeURIComponent(code)}`;

const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch { return d; } };
const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const randHex = (n) => { const b = new Uint8Array(n); crypto.getRandomValues(b); return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(""); };
function secret() {
  let s = "";
  try { s = localStorage.getItem(SECRET_KEY) || ""; if (!/^[0-9a-f]{32,}$/.test(s)) { s = randHex(16); localStorage.setItem(SECRET_KEY, s); } } catch { s = s || randHex(16); }
  return s;
}

async function rpc(fn, body) {
  if (!SUPABASE_ENABLED) throw new Error("Class boards need an internet connection.");
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch { throw new Error("Couldn't reach the server. Check your connection and try again."); }
  let d = null;
  try { d = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new Error((d && d.message) || "Something went wrong. Try again.");
  return d;
}

export const myClass = () => { const c = read(MY_KEY, null); return c && CODE_RE.test(c.code || "") ? c : null; };
export const ownedClasses = () => { const o = read(OWN_KEY, {}); return o && typeof o === "object" ? o : {}; };
export const ownsClass = (code) => !!ownedClasses()[code];

// { code, name, members } or null when there's no such class.
export async function classInfo(code) {
  const d = await rpc("class_info", { p_code: code });
  return Array.isArray(d) && d[0] ? { code, name: d[0].name, members: d[0].members } : null;
}

export async function createClass(name) {
  const key = randHex(24);
  const code = await rpc("class_create", { p_name: String(name || "").trim(), p_owner_key: key });
  if (!CODE_RE.test(code || "")) throw new Error("Couldn't make the class. Try again.");
  const own = ownedClasses();
  own[code] = { key, name: String(name).trim() };
  write(OWN_KEY, own);
  return code;
}

// Join (or rename yourself in) a class. A browser is in one class at a time,
// so joining another leaves the old one.
export async function joinClass(code, name) {
  const me = String(name || "").trim();
  const cname = await rpc("class_join", { p_code: code, p_device: myDeviceId(), p_name: me, p_secret: secret() });
  const old = myClass();
  if (old && old.code !== code) rpc("class_leave", { p_code: old.code, p_device: myDeviceId(), p_secret: secret() }).catch(() => {});
  write(MY_KEY, { code, name: String(cname || code), me });
  rosters.delete(code);
  return cname;
}

export async function leaveClass() {
  const c = myClass();
  if (!c) return;
  write(MY_KEY, null);
  rosters.delete(c.code);
  try { await rpc("class_leave", { p_code: c.code, p_device: myDeviceId(), p_secret: secret() }); } catch { /* gone already */ }
}

// The class's members: [{ device_id, name }] (cached for the page's life), or null.
const rosters = new Map();
export function classRoster(code, { fresh = false } = {}) {
  if (!SUPABASE_ENABLED || !CODE_RE.test(code || "")) return Promise.resolve(null);
  if (fresh || !rosters.has(code)) {
    rosters.set(code, rpc("class_roster", { p_code: code })
      .then((d) => (Array.isArray(d) ? d : null))
      .catch(() => { rosters.delete(code); return null; }));
  }
  return rosters.get(code);
}

// Board keys (as computeCombo makes them) → class nicknames.
export const rosterMap = (roster) => new Map((roster || []).map((m) => ["d:" + m.device_id, m.name]));

export async function removeMember(code, device) {
  const own = ownedClasses()[code];
  if (!own) throw new Error("Only the browser that made this class can remove names.");
  await rpc("class_remove", { p_code: code, p_owner_key: own.key, p_device: device });
  rosters.delete(code);
}

export async function deleteClass(code) {
  const own = ownedClasses()[code];
  if (!own) throw new Error("Only the browser that made this class can delete it.");
  await rpc("class_delete", { p_code: code, p_owner_key: own.key });
  const all = ownedClasses(); delete all[code]; write(OWN_KEY, all);
  const mine = myClass(); if (mine && mine.code === code) write(MY_KEY, null);
  rosters.delete(code);
}

// Forget a class this browser made (when it's been deleted elsewhere).
export function forgetOwned(code) { const all = ownedClasses(); delete all[code]; write(OWN_KEY, all); }

// Every dive (daily and practice) the class has posted since `fromIso`.
export async function classDives(roster, fromIso) {
  const ids = (roster || []).map((m) => String(m.device_id || "")).filter((id) => /^[A-Za-z0-9-]{8,64}$/.test(id));
  if (!SUPABASE_ENABLED || !ids.length) return [];
  const list = encodeURIComponent(ids.map((id) => `"${id}"`).join(","));
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/dive_scores?select=depth,mode,device_id,created_at&device_id=in.(${list})&created_at=gte.${encodeURIComponent(fromIso)}&order=depth.desc&limit=5000`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!r.ok) return [];
    const j = await r.json();
    return Array.isArray(j) ? j : [];
  } catch { return []; }
}

export const DIVE_LEVELS = [
  ["daily", "Daily dive"], ["ks3-random", "KS3"], ["gcse-random", "GCSE"], ["alevel-random", "A-level"], ["newyear-random", "New Year"], ["random", "Random dive"],
];
export const BOARD_MODE = { ks3prac: "ks3-random", gcse: "gcse-random", alevel: "alevel-random", newyear: "newyear-random" };

// Drop this browser's class without telling the server (it was deleted, or the teacher removed us).
export function forgetMyClass() { write(MY_KEY, null); }

const escAttr = (s) => String(s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));
const DAY0 = Date.UTC(2026, 0, 1);
// Midnight UTC on the Monday of this puzzle week (the weekly league's week).
export function weekStartIso() {
  const day = Math.max(1, Math.floor((Date.now() - DAY0) / 86400000) + 1);
  const mon = day - ((day + 2) % 7);
  return new Date(DAY0 + (mon - 1) * 86400000).toISOString();
}
// Best depth per device for one dive level: [{ device_id, depth }] deepest first.
export function bestDives(rows, mode) {
  const best = new Map();
  (rows || []).forEach((r) => { if (r.mode === mode && (!best.has(r.device_id) || r.depth > best.get(r.device_id))) best.set(r.device_id, +r.depth || 0); });
  return [...best.entries()].map(([device_id, depth]) => ({ device_id, depth })).sort((a, b) => b.depth - a.depth);
}

// "In 8X3 maths you're #2 of 9 for GCSE dives this week", under a practice dive's
// results, for players in a class. Replaces its own earlier line on a re-post.
export async function renderClassDiveLine(parent, mode) {
  const c = myClass();
  if (!c || !parent) return;
  const roster = await classRoster(c.code);
  const me = myDeviceId();
  if (!roster || !roster.some((m) => m.device_id === me)) return;
  const ranked = bestDives(await classDives(roster, weekStartIso()), mode);
  const idx = ranked.findIndex((r) => r.device_id === me);
  const label = (DIVE_LEVELS.find(([m]) => m === mode) || [mode, "practice"])[1];
  const p = document.createElement("p");
  p.className = "dd-classline";
  const link = `<a href="${classUrl(c.code)}">Class board →</a>`;
  p.innerHTML = idx >= 0
    ? `In <b>${escAttr(c.name)}</b> you're <b>#${idx + 1}</b> of ${ranked.length} for ${escAttr(label)} dives this week. ${link}`
    : `${ranked.length} in <b>${escAttr(c.name)}</b> ${ranked.length === 1 ? "has" : "have"} done a ${escAttr(label)} dive this week. ${link}`;
  parent.querySelectorAll(":scope > .dd-classline").forEach((x) => x.remove());
  parent.appendChild(p);
}
