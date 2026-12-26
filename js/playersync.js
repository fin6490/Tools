// playersync.js — free score saving. Sign in with an email code and your streaks,
// bests, pals, today's results, name, leagues and class follow you to any device.
//
// The account holds one small record (supabase/player_state.sql). A sync reads it,
// joins it with what's on this device (playermerge.js has the rules), puts the
// result in this browser and, if that adds anything, saves it back. Each save says
// which version it was built on, so two devices can't overwrite each other.
//
// Signed-in devices share one player id, so the boards and leagues show one person.
// Wheels, quiz sets and branding are the premium copy (account.js), not this.
// Lobster Pots has a save of its own; "spindeck.lobster" is the site's copy of it
// (lobstersave.js, on the game's page, keeps the two in step).
//
// Kept in this browser: "spindeck.sync" = { user, rev, sum, base, at, moves, ask }:
// whose record this device holds and the last copy both sides agreed on.
// "spindeck.sync.stash" = records put aside when someone else signs in here.
import { getState, flush } from "./storage.js?v=20261227a";
import { getSession, isSignedIn, myDeviceId, playerSync, playerSyncNow } from "./supa.js?v=20261227a";
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_ENABLED } from "./supa-config.js?v=20261227a";
import { GAMES, merge, mergeGame, mergePals, mergeLobster, baseOf, moves, stable, daysPlayed } from "./playermerge.js?v=20261227a";

const META = "spindeck.sync", STASH = "spindeck.sync.stash";
const K = { id: "spindeck.device", name: "spindeck.name", ls: "spindeck.leagueSecret", cs: "spindeck.classSecret" };   // plain text
const J = { today: "spindeck.dailies", set: "spindeck.dailyset", leagues: "spindeck.leagues", leagueOwn: "spindeck.leagueOwn", class: "spindeck.class", classOwn: "spindeck.classOwn" };
const LOB = "spindeck.lobster", LOB_ASIDE = "spindeck.lobster.aside";
const PALS = "spindeck.trophies", PAL_PREFS = ["pal", "palOn", "cursor", "eggHidden"];

const text = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" ? v : null; } catch { return null; } };
const put = (k, v) => { try { if (v == null || v === "") localStorage.removeItem(k); else localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)); return true; } catch { return false; } };
const empty = (o) => !o || !Object.keys(o).length;
const copy = (x) => JSON.parse(JSON.stringify(x));
const hex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => x.toString(16).padStart(2, "0")).join("");
const secret = (k) => { let s = text(k); if (!/^[0-9a-f]{32,}$/.test(s)) { s = hex(16); put(k, s); } return s; };
const userId = () => { const s = getSession(); return isSignedIn() && s.user && s.user.id ? String(s.user.id) : ""; };
const fieldsOf = (g) => [...g.max, ...(g.sets || []), ...(g.sums || []), ...g.streak, ...Object.keys(g.day || {}), ...Object.keys(g.best || {})];
const sumOf = (d) => { const s = stable(d); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return s.length + "." + h.toString(36); };

/* ---------- this device's record ---------- */
export function collect() {
  const s = getState(), games = {}, t = read(PALS) || {}, prefs = {};
  Object.keys(GAMES).forEach((id) => { const g = s[id] && typeof s[id] === "object" ? mergeGame(id, s[id], null) : {}; if (!empty(g)) games[id] = g; });
  PAL_PREFS.forEach((k) => { if (t[k] !== undefined && t[k] !== null && t[k] !== "") prefs[k] = t[k]; });
  if (s.deepdive && s.deepdive.theme) prefs.theme = s.deepdive.theme;
  if (s.pips && s.pips.face) prefs.face = s.pips.face;
  const d = { id: myDeviceId(), ls: secret(K.ls), cs: secret(K.cs), games, pals: mergePals(t, null), prefs };
  if (text(K.name)) d.name = text(K.name);
  Object.entries(J).forEach(([k, key]) => { const v = read(key); if (!empty(v)) d[k] = v; });
  const l = read(LOB); if (l && l.save) d.lobster = l.save;
  return copy(d);
}

// Put a joined record into this browser. Existing objects are changed in place:
// a game that's open holds on to its own.
function apply(m) {
  const s = getState(), was = collect();
  Object.entries(m.games || {}).forEach(([id, g]) => {
    if (!GAMES[id]) return;
    const cur = s[id] && typeof s[id] === "object" ? s[id] : (s[id] = {});
    fieldsOf(GAMES[id]).forEach((k) => {
      if (g[k] === undefined) { if (k === "run") delete cur.run; }
      else if (stable(cur[k]) !== stable(g[k])) cur[k] = copy(g[k]);
    });
  });
  const p = m.prefs || {};
  if (s.deepdive) s.deepdive.theme = p.theme || "";
  if (p.face && s.pips) s.pips.face = p.face;
  flush();
  const t = { ...(read(PALS) || {}), ...copy(m.pals || {}) };
  PAL_PREFS.forEach((k) => { if (p[k] === undefined) delete t[k]; else t[k] = p[k]; });
  if (m.id && m.id !== was.id) delete t.checked;   // read the boards again as this player
  if (stable(t) !== stable(read(PALS))) put(PALS, t);
  Object.entries(K).forEach(([k, key]) => { if (m[k] && m[k] !== text(key)) put(key, m[k]); });
  Object.entries(J).forEach(([k, key]) => { const v = empty(m[k]) ? null : m[k]; if (stable(v) !== stable(read(key))) put(key, v); });
  if (m.lobster && stable(m.lobster) !== stable(was.lobster)) { const l = read(LOB) || {}; put(LOB, { ...l, tag: l.tag || hex(4), save: m.lobster }); }
  // Finished on another device: it's on the board already, so don't post it again.
  if (m.today) Object.keys(m.today.done || {}).forEach((id) => { if (!was.today || was.today.day !== m.today.day || !was.today.done[id]) put(`spindeck.lb.${id}.${m.today.day}`, "1"); });
  const now = collect();
  return { changed: stable(now) !== stable(was), moved: now.id !== was.id, sum: sumOf(now) };
}

// Someone else's records come off this device (they're in the stash, and in their account).
function clear() {
  const s = getState();
  Object.entries(GAMES).forEach(([id, g]) => { if (s[id]) [...fieldsOf(g), "name"].forEach((k) => { delete s[id][k]; }); });
  if (s.deepdive) s.deepdive.theme = "";
  flush();
  [PALS, ...Object.values(K), ...Object.values(J)].forEach((k) => put(k, null));
  put(LOB, { tag: hex(4), cleared: 1 });   // the game sees the new tag and swaps saves
}
const setAside = (key, base) => { const all = read(STASH) || {}; all[key] = { data: collect(), base, at: Date.now() }; put(STASH, all); };
const takeBack = (key) => { const all = read(STASH) || {}, v = all[key]; if (v) { delete all[key]; put(STASH, empty(all) ? null : all); } return v; };

/* ---------- syncing ---------- */
let running = null, timer = 0, ready = false, answer = "";
export const syncInfo = () => { const m = read(META) || {}; return { at: m.user === userId() ? m.at || 0 : 0, ask: m.ask && m.ask === userId() && m.days ? { days: m.days } : null }; };

// Resolves { ok, changed } | { ask: { days } } when a person has to say whose the
// scores on this device are | { ok: false } offline or signed out.
export function sync({ fresh = false } = {}) {
  if (running) return running;
  running = run(fresh).catch(() => ({ ok: false })).finally(() => { running = null; });
  return running;
}
async function run(fresh) {
  const uid = userId();
  if (!SUPABASE_ENABLED || !uid) return { ok: false };
  let meta = read(META) || {};
  const mineAlready = meta.user === uid;
  // Until the first sync is through, a new sign-in stays "new", even across pages.
  if (!mineAlready && fresh && meta.ask !== uid) { meta = { ...meta, ask: uid, days: 0 }; put(META, meta); }
  let r = await playerSync();
  if (!r) return { ok: false };
  let changed = false;
  if (!mineAlready) {
    const here = collect(), acc = r.data || {}, days = daysPlayed(here), other = !!meta.user;
    if (days && here.id !== acc.id && (other || (meta.ask === uid && acc.id && daysPlayed(acc))) && !answer) {
      put(META, { ...meta, ask: uid, days });
      return { ok: false, ask: { days } };
    }
    if (answer === "no" || (other && !days)) { if (days) setAside(meta.user || "", meta.base); clear(); changed = true; }
    answer = "";
    meta = { moves: other ? [] : meta.moves };
  }
  let kept = mineAlready ? null : takeBack(uid);   // played here before, then someone else signed in
  let out = null, idMoved = false;
  for (let i = 0; i < 5; i++) {
    const saved = r.data || {}, theirs = kept ? merge(kept.data, saved, kept.base) : saved;
    const mine = collect(), m = merge(mine, theirs, mineAlready ? meta.base : undefined);
    const todo = [...moves(mine, m), ...moves(theirs, m)];
    kept = null;
    out = apply(m);
    changed = changed || out.changed; idMoved = idMoved || out.moved;
    if (todo.length) { meta.moves = [...(meta.moves || []), ...todo]; put(META, { ...(read(META) || {}), moves: meta.moves }); }
    let rev = r.rev;
    if (stable(m) !== stable(saved)) {
      const w = await playerSync(m, r.rev);
      if (!w) return { ok: false, changed };
      if (!w.ok) { r = w; continue; }   // another device got in first: join with that
      rev = w.rev;
    }
    put(META, { user: uid, rev, base: baseOf(m), sum: out.sum, at: Date.now(), moves: meta.moves && meta.moves.length ? meta.moves : undefined });
    makeMoves();
    if (idMoved) import("./remind.js?v=20261227a").then((x) => x.movePush()).catch(() => {});
    return { ok: true, changed };
  }
  return { ok: false, changed };
}
// The answer to "are these scores yours?": yes adds them, no puts them aside.
export function answerAsk(yes) { answer = yes ? "yes" : "no"; return sync({ fresh: true }); }

// Take the kept player's place in each league and class, then give up the other one.
async function makeMoves() {
  const list = (read(META) || {}).moves || [];
  if (!list.length) return;
  const rpc = (fn, body) => fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((x) => x.status, () => 0);
  const left = [];
  for (const m of list) {
    const st = m.join && m.to.s ? await rpc(`${m.k}_join`, { p_code: m.code, p_device: m.to.id, p_name: String(m.name).slice(0, 24), p_secret: m.to.s }) : 200;
    if (!st || st >= 500) { left.push(m); continue; }           // offline: next time
    if (st < 300) { const go = await rpc(`${m.k}_leave`, { p_code: m.code, p_device: m.from.id, p_secret: m.from.s }); if (!go || go >= 500) left.push(m); }
  }
  put(META, { ...(read(META) || {}), moves: left.length ? left : undefined });
}

const dirty = () => { const m = read(META); return !!m && m.user === userId() && m.sum !== sumOf(collect()); };
const soon = () => { if (!ready || !userId()) return; clearTimeout(timer); timer = setTimeout(() => { if (dirty()) sync(); }, 1500); };

// Before signing out: a last save, then hand back what was here before, if it was
// put aside. Otherwise the scores simply stay on this device.
export async function beforeSignOut() {
  if (read(META) && dirty()) await Promise.race([sync(), new Promise((r) => setTimeout(r, 4000))]);
}
export function afterSignOut() {
  const kept = takeBack("");
  if (!kept || !kept.data) return false;
  clear(); apply(merge({ ...kept.data, lobster: mergeLobster(kept.data.lobster, read(LOB_ASIDE)) }, {}, undefined)); put(META, null); put(LOB_ASIDE, null);
  return true;
}

// Called once per page by account.js. `onResult` gets the first sync's result.
export function startSync({ fresh = false, onResult = () => {} } = {}) {
  if (!SUPABASE_ENABLED) return;
  ready = true;
  window.addEventListener("spindeck:saved", soon);
  window.addEventListener("spindeck:trophies", soon);
  document.addEventListener("spindeck:daily-done", soon);
  // Leaving the page with something unsaved: send it on the way out. If the page
  // is still here when the answer comes, note the new version.
  let sent = "";
  const leaving = () => {
    if (running || !dirty()) return;
    const data = collect(), sum = sumOf(data);
    if (sum === sent) return;
    sent = sum;
    playerSyncNow(data, read(META).rev).then((w) => { const m = read(META); if (w && w.ok && m && m.user === userId()) put(META, { ...m, rev: w.rev, base: baseOf(data), sum, at: Date.now() }); });
  };
  window.addEventListener("pagehide", leaving);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") { clearTimeout(timer); leaving(); return; }
    const m = read(META);
    sent = "";
    if (userId() && m && (Date.now() - (m.at || 0) > 60000 || dirty())) sync().then(onResult);   // back after playing elsewhere
  });
  if (!userId()) return;
  const m = read(META);
  if (!fresh && m && m.user === userId() && Date.now() - (m.at || 0) < 8000 && !dirty() && !(m.moves || []).length) return;   // just moved between pages
  sync({ fresh }).then(onResult);
}
