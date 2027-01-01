// rivals.js — "You 3 – 2 Sam": send a friend your Deep Dive and you're rivals from
// then on. A challenge link carries your tag (ten random characters, not your device
// id). When the friend who opened it finishes a daily dive, the two of you are
// paired, and every day you both dive the deeper one takes a point. No codes, no
// set-up, and nobody who hasn't sent or opened a link ever calls the server.
// The points are counted there from the daily board: supabase/rivals.sql.
import { SUPABASE_ENABLED } from "./supa-config.js?v=20270102a";
import { myDeviceId } from "./supa.js?v=20270102a";
import { rpc, secret } from "./leagues.js?v=20270102a";
import { el, escapeHtml } from "./quizkit.js?v=20270102a";
import { ico } from "./art.js?v=20270102a";
import { track } from "./track.js?v=20270102a";

const KEY = "spindeck.rival";   // { t: my tag, on: 1 once the server has it, meet: [[tag, day]], known: [tags I've been shown] }
const TAG = /^[a-z0-9]{10}$/, KEEP_DAYS = 14, SHOW = 3, LIVELY = 7;
const today = () => Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1;
const fmtM = (n) => (n | 0).toLocaleString("en-GB") + " m";

function state() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { /* starts again below */ }
  if (!s || typeof s !== "object") s = {};
  s.meet = (Array.isArray(s.meet) ? s.meet : []).filter((m) => Array.isArray(m) && TAG.test(m[0]) && today() - m[1] <= KEEP_DAYS);
  s.known = Array.isArray(s.known) ? s.known : [];
  return s;
}
const keep = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
function myTag() {
  const s = state();
  if (!TAG.test(s.t || "")) {
    const b = new Uint8Array(10); crypto.getRandomValues(b);
    s.t = Array.from(b, (x) => (x % 36).toString(36)).join("");
    if (!keep(s)) return "";   // private mode: a tag we couldn't keep is no use to anyone
  }
  return s.t;
}

// Has this browser ever sent or opened a challenge?
export const hasRivals = () => { const s = state(); return SUPABASE_ENABLED && !!(s.on || s.meet.length); };

let asking = null;
const sync = (name) => {
  const s = state(), t = myTag();
  if (!SUPABASE_ENABLED || !t) return Promise.resolve([]);
  return rpc("rival_sync", { p_device: myDeviceId(), p_secret: secret(), p_tag: t, p_name: name || "", p_meet: s.meet.map((m) => m[0]).slice(-8) }).then((rows) => {
    const got = (Array.isArray(rows) ? rows : []).map((r) => ({ ...r, isNew: !s.known.includes(r.tag) }));
    const n = state(), tags = new Set(got.map((r) => r.tag));
    n.on = 1; n.meet = n.meet.filter((m) => !tags.has(m[0]));
    keep(n);
    return got.sort((a, b) => (b.theirs != null) - (a.theirs != null) || b.seen - a.seen || (b.won + b.lost) - (a.won + a.lost));
  });
};
// Your rivals, liveliest first (one question to the server at a time; [] when it can't be reached).
export function rivals(name) {
  if (!hasRivals()) return Promise.resolve([]);
  return (asking = asking || sync(name).catch(() => []).finally(() => { asking = null; }));
}

// "&v=<tag>" for a challenge link. The first one tells the server who the tag belongs to.
export function rivalParam(name) {
  const t = SUPABASE_ENABLED ? myTag() : "";
  if (!t) return "";
  if (!state().on) sync(name).catch(() => {});
  return "&v=" + t;
}
export const isMine = (tag) => !!tag && tag === state().t;
// A challenge link was opened: its sender becomes a rival after your next daily dive.
export function meetRival(tag) {
  const s = state();
  if (!TAG.test(tag || "") || tag === s.t) return;
  s.meet = s.meet.filter((m) => m[0] !== tag).concat([[tag, today()]]).slice(-8);
  keep(s);
}

// "You 3 – 2 Sam"
export const scoreHtml = (r) => `<span class="rv-score">You <b>${r.won | 0} – ${r.lost | 0}</b> ${escapeHtml(r.name)}</span>`;
const lively = (r) => r.isNew || r.seen >= today() - LIVELY;
const noteFor = (r) => {
  const who = escapeHtml(r.name);
  if (r.mine != null && r.theirs != null) { const d = r.mine - r.theirs; return d > 0 ? `You won today by ${fmtM(d)}` : d < 0 ? `${who} won today by ${fmtM(-d)}` : "Dead level today"; }
  if (r.theirs != null) return `${who} got to ${fmtM(r.theirs)} today`;
  if (r.mine != null) return `${who} hasn't dived yet`;
  return "The deeper dive today takes the point";
};
// The one line that goes on the start screen before today's dive, or "".
export function rivalLine(list) {
  const r = (list || []).filter(lively)[0];
  if (!r) return "";
  return `${ico("flag")} ${scoreHtml(r)}. ${r.theirs != null ? `<b>${escapeHtml(r.name)}</b> got to <b>${fmtM(r.theirs)}</b> today.` : "Today's point is up for grabs."}`;
}

// Up to three rivals in `mount`: the score, how today went, and a button to send
// yours to one who hasn't dived. `skip` is a tag already shown above; `send(r, btn)`
// opens the share sheet. Resolves to how many rows went in.
export function renderRivals(mount, list, { skip = "", send = null, source = "" } = {}) {
  const rows = (list || []).filter((r) => r.tag !== skip && lively(r));
  const s = state(), news = (list || []).filter((r) => !s.known.includes(r.tag));
  if (news.length) { s.known = s.known.concat(news.map((r) => r.tag)).slice(-60); keep(s); track("rival_new", { source, n: news.length }); }
  if (!mount || !rows.length) return 0;
  const box = el("div", "rv");
  rows.slice(0, SHOW).forEach((r) => {
    const row = el("div", "rv-row" + (r.mine != null && r.theirs != null && r.mine > r.theirs ? " won" : ""));
    row.innerHTML = `${scoreHtml(r)}<span class="rv-note">${r.isNew && r.theirs != null && r.mine != null ? `New rival! ${noteFor(r)}` : noteFor(r)}</span>`;
    if (send && r.mine != null && r.theirs == null) {
      const b = el("button", "rv-send", "Send yours"); b.type = "button"; b.setAttribute("aria-label", `Send your dive to ${r.name}`);
      b.addEventListener("click", () => send(r, b));
      row.appendChild(b);
    }
    box.appendChild(row);
  });
  mount.innerHTML = ""; mount.appendChild(box);
  return Math.min(SHOW, rows.length);
}

// Every rival with a way to stop, for the start screen's More section.
export function rivalsFold(list) {
  if (!list || !list.length) return null;
  const d = el("details", "dd-fold rv-fold");
  d.innerHTML = `<summary>${ico("flag")} Your rivals · ${list.length}</summary>`;
  const body = el("div", "rv rv-all");
  list.forEach((r) => {
    const row = el("div", "rv-row", scoreHtml(r));
    const b = el("button", "rv-send", "Remove"); b.type = "button"; b.setAttribute("aria-label", `Remove ${r.name}`);
    let sure = false;
    b.addEventListener("click", async () => {
      if (!sure) { sure = true; b.textContent = "Sure?"; setTimeout(() => { sure = false; if (b.isConnected && !b.disabled) b.textContent = "Remove"; }, 4000); return; }
      b.disabled = true;
      try { await rpc("rival_drop", { p_device: myDeviceId(), p_secret: secret(), p_tag: r.tag }); row.remove(); track("rival_drop", {}); }
      catch { b.disabled = false; b.textContent = "Try again"; }
    });
    row.appendChild(b); body.appendChild(row);
  });
  body.appendChild(el("p", "rv-foot", "Each day you both dive, the deeper one takes a point. Challenge a friend to add another."));
  d.appendChild(body);
  return d;
}
