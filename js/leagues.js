// leagues.js — friend leagues: a league for a group chat. Someone makes a league
// (a 6-character code) and shares the link; friends join with a name. Like the
// class boards, no scores are copied: a league board is the Daily Champion
// board (points from all the dailies), with the daily Deep Dive's depths under
// it, filtered down to the league's devices. Unlike classes, a browser can be in
// several leagues (family, friends, work).
//
// What's stored: the league name, and for each member their league name, the
// browser's random device id and a hash of a random per-browser secret (so only
// that browser can rename itself or leave). The maker's browser keeps the key
// that manages the league; the server only has its hash.
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_ENABLED } from "./supa-config.js?v=20261231b";
import { myDeviceId } from "./supa.js?v=20261231b";
import { CODE_RE, normCode, classDives, weekStartIso } from "./classes.js?v=20261231b";
import { ico } from "./art.js?v=20261231b";

export { CODE_RE, normCode };
export const enabled = SUPABASE_ENABLED;
export const PAGE = "/league/";
export const leagueUrl = (code) => `${PAGE}?c=${encodeURIComponent(code)}`;
export const MAX_LEAGUES = 8;

const MINE_KEY = "spindeck.leagues";       // { CODE: { name, me } }: leagues this browser is in
const OWN_KEY = "spindeck.leagueOwn";      // { CODE: { key, name } }: leagues this browser made
const SECRET_KEY = "spindeck.leagueSecret";

const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch { return d; } };
const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const randHex = (n) => { const b = new Uint8Array(n); crypto.getRandomValues(b); return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(""); };
export function secret() {
  let s = "";
  try { s = localStorage.getItem(SECRET_KEY) || ""; if (!/^[0-9a-f]{32,}$/.test(s)) { s = randHex(16); localStorage.setItem(SECRET_KEY, s); } } catch { s = s || randHex(16); }
  return s;
}

export async function rpc(fn, body) {
  if (!SUPABASE_ENABLED) throw new Error("Leagues need an internet connection.");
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

// [{ code, name, me }] for the leagues this browser is in, oldest first.
export function myLeagues() {
  const m = read(MINE_KEY, {});
  return Object.entries(m && typeof m === "object" ? m : {}).filter(([c]) => CODE_RE.test(c)).map(([code, v]) => ({ code, name: String((v && v.name) || code), me: String((v && v.me) || "") }));
}
export const inLeague = (code) => myLeagues().some((l) => l.code === code);
export const ownedLeagues = () => { const o = read(OWN_KEY, {}); return o && typeof o === "object" ? o : {}; };
export const ownsLeague = (code) => !!ownedLeagues()[code];
const setMine = (code, v) => { const m = read(MINE_KEY, {}); const all = m && typeof m === "object" ? m : {}; if (v) all[code] = v; else delete all[code]; write(MINE_KEY, all); };

// { code, name, members } or null when there's no such league.
export async function leagueInfo(code) {
  const d = await rpc("league_info", { p_code: code });
  return Array.isArray(d) && d[0] ? { code, name: d[0].name, members: d[0].members } : null;
}

export async function createLeague(name) {
  const key = randHex(24);
  const code = await rpc("league_create", { p_name: String(name || "").trim(), p_owner_key: key });
  if (!CODE_RE.test(code || "")) throw new Error("Couldn't make the league. Try again.");
  const own = ownedLeagues();
  own[code] = { key, name: String(name).trim() };
  write(OWN_KEY, own);
  return code;
}

// Join (or rename yourself in) a league. Returns the league's name.
export async function joinLeague(code, name) {
  const me = String(name || "").trim();
  if (!inLeague(code) && myLeagues().length >= MAX_LEAGUES) throw new Error(`You're in ${MAX_LEAGUES} leagues already. Leave one to join another.`);
  const lname = await rpc("league_join", { p_code: code, p_device: myDeviceId(), p_name: me, p_secret: secret() });
  setMine(code, { name: String(lname || code), me });
  rosters.delete(code);
  return lname;
}

export async function leaveLeague(code) {
  setMine(code, null);
  rosters.delete(code);
  try { await rpc("league_leave", { p_code: code, p_device: myDeviceId(), p_secret: secret() }); } catch { /* gone already */ }
}

// The league's members: [{ device_id, name }] (cached for the page's life), or null.
const rosters = new Map();
export function leagueRoster(code, { fresh = false } = {}) {
  if (!SUPABASE_ENABLED || !CODE_RE.test(code || "")) return Promise.resolve(null);
  if (fresh || !rosters.has(code)) {
    rosters.set(code, rpc("league_roster", { p_code: code })
      .then((d) => (Array.isArray(d) ? d : null))
      .catch(() => { rosters.delete(code); return null; }));
  }
  return rosters.get(code);
}

// On the public boards, people in your leagues show by the name you know them by
// (most play under a made-up one). Only on this screen: the board itself keeps
// the name they play under. Name spans carry the player's device: friendTag().
export const friendTag = (id) => `data-dev="${String(id || "").replace(/^d:/, "").replace(/[^\w-]/g, "")}"`;
export async function nameFriends(root) {
  const mine = myLeagues();
  if (!root || !mine.length) return;
  const me = myDeviceId(), names = new Map();
  (await Promise.all(mine.map((l) => leagueRoster(l.code)))).forEach((ros) => (ros || []).forEach((m) => { if (m.device_id !== me && !names.has(m.device_id)) names.set(m.device_id, m.name); }));
  root.querySelectorAll("[data-dev]").forEach((s) => {
    const n = names.get(s.dataset.dev);
    if (!n || s.classList.contains("is-friend")) return;
    s.title = `Plays as ${s.textContent}`;
    s.classList.add("is-friend"); s.innerHTML = ico("crowd"); s.append(" " + n);
  });
}

/* ---------- nudges (js/nudge.js) ---------- */
// Friends in your leagues who haven't dived today: [{ code, device_id, name, push, nudged, depth }]
// (depth is yours). Empty until you've dived yourself, and when it can't be read.
export const leagueToNudge = () => rpc("league_to_nudge", { p_device: myDeviceId(), p_secret: secret() }).then((d) => (Array.isArray(d) ? d : [])).catch(() => []);
// "push", "note", "already" or "dived".
export const leagueNudge = (to) => rpc("league_nudge", { p_device: myDeviceId(), p_secret: secret(), p_to: to });
// Today's nudges to you, deepest first: [{ name, depth }].
export const myNudges = () => rpc("league_my_nudges", { p_device: myDeviceId(), p_secret: secret() }).then((d) => (Array.isArray(d) ? d : [])).catch(() => []);

export async function removeLeagueMember(code, device) {
  const own = ownedLeagues()[code];
  if (!own) throw new Error("Only the browser that made this league can remove names.");
  await rpc("league_remove", { p_code: code, p_owner_key: own.key, p_device: device });
  rosters.delete(code);
}

export async function deleteLeague(code) {
  const own = ownedLeagues()[code];
  if (!own) throw new Error("Only the browser that made this league can delete it.");
  await rpc("league_delete", { p_code: code, p_owner_key: own.key });
  forgetOwnedLeague(code);
  setMine(code, null);
  rosters.delete(code);
}

// Forget a league locally (it was deleted, or the maker removed us).
export function forgetLeague(code) { setMine(code, null); }
export function forgetOwnedLeague(code) { const all = ownedLeagues(); delete all[code]; write(OWN_KEY, all); }

/* ---------- standings ---------- */
const DAY0 = Date.UTC(2026, 0, 1), DAY = 86400000;
const todayIso = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString(); };
const lastWeekIso = () => new Date(Date.parse(weekStartIso()) - 7 * DAY).toISOString();
const dayOf = (iso) => Math.floor((Date.parse(iso) - DAY0) / DAY) + 1;

// Each member's daily dives, scored three ways: today's depth, this week's
// total (best daily dive per day, Monday to Sunday) and last week's total.
// Rows are [{ device_id, depth | total, days }], best first, members only.
export function standings(rows, roster) {
  const ids = new Set((roster || []).map((m) => m.device_id));
  const t0 = todayIso(), w0 = weekStartIso(), l0 = lastWeekIso();
  const perDay = new Map(); // device|day → best depth
  (rows || []).forEach((r) => {
    if (r.mode !== "daily" || !ids.has(r.device_id) || !r.created_at) return;
    const k = r.device_id + "|" + dayOf(r.created_at);
    perDay.set(k, Math.max(perDay.get(k) || 0, +r.depth || 0));
  });
  const today = [], week = new Map(), last = new Map();
  const dToday = dayOf(t0), dWeek = dayOf(w0), dLast = dayOf(l0);
  perDay.forEach((depth, k) => {
    const [id, dStr] = k.split("|"), d = +dStr;
    if (d === dToday) today.push({ device_id: id, depth });
    const bucket = d >= dWeek ? week : d >= dLast ? last : null;
    if (!bucket) return;
    const b = bucket.get(id) || { device_id: id, total: 0, days: 0 };
    b.total += depth; b.days += 1; bucket.set(id, b);
  });
  const byTotal = (a, b) => b.total - a.total || b.days - a.days;
  return { today: today.sort((a, b) => b.depth - a.depth), week: [...week.values()].sort(byTotal), lastWeek: [...last.values()].sort(byTotal) };
}

// The league's daily dives from last Monday on (enough for all three tables).
export const leagueDives = (roster) => classDives(roster, lastWeekIso());
