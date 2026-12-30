// nudge.js — "Sam hasn't dived yet": once you've done today's Deep Dive, a row of
// the friends in your leagues who haven't, each one tap to nudge. A friend with
// notifications on gets one. For everyone else the tap opens your own chat app
// with a message ready (or copies it), because that's what reaches them. Either
// way they see it on their Deep Dive start screen that day. The rules (your league
// only, once a day each, not at night) are kept by the server: supabase/league_nudges.sql.
import { el, escapeHtml } from "./quizkit.js?v=20261230a";
import { ico } from "./art.js?v=20261230a";
import { track } from "./track.js?v=20261230a";
import { rivalParam } from "./rivals.js?v=20261230a";
import { myLeagues, leagueToNudge, leagueNudge, myNudges } from "./leagues.js?v=20261230a";

const fmtM = (n) => (n | 0).toLocaleString("en-GB") + " m";
const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);
const today = () => Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1;

export function nudgeText(people, depth, me) {
  const who = people.length <= 3 ? list(people.map((p) => p.name)) + ", your turn!" : "Your turn!";
  return `${who} I got to ${fmtM(depth)} on today's Deep Dive. Can you go deeper?\nhttps://spindecks.app/deep-dive/?c=${depth | 0}&n=${encodeURIComponent(me || "A friend")}&d=${today()}${rivalParam(me)}`;
}
// true once it's on its way, "copied" when there's no share sheet, false if they changed their mind.
async function send(text) {
  if (navigator.share) { try { await navigator.share({ text }); return true; } catch (e) { if (e && e.name === "AbortError") return false; } }
  try { await navigator.clipboard.writeText(text); return "copied"; } catch { return false; }
}

// Fills `mount` with the row, or leaves it empty when there's nobody to nudge (not in
// a league, you haven't dived, or they all have). `code` keeps it to one league.
// Resolves to how many are left to dive.
export async function renderNudges(mount, { source = "", code = "", max = 6 } = {}) {
  if (!mount || !myLeagues().length) return 0;
  const seen = new Set();   // a friend in two of your leagues comes twice
  const left = (await leagueToNudge()).filter((p) => (!code || p.code === code) && !seen.has(p.device_id) && seen.add(p.device_id));
  if (!left.length) return 0;
  const me = (myLeagues().find((l) => l.code === left[0].code) || {}).me, depth = left[0].depth;
  const row = el("div", "ng-row"), note = el("p", "ng-note");
  row.setAttribute("role", "group"); row.setAttribute("aria-label", "Nudge friends who haven't dived today");
  note.setAttribute("role", "status");
  const chip = (html, cls = "") => { const b = el("button", "ng-chip" + cls, html); b.type = "button"; row.appendChild(b); return b; };
  row.appendChild(el("span", "ng-lbl", "Still to dive today. Tap to nudge:"));
  const chips = new Map();
  const done = (p) => { p.nudged = true; const b = chips.get(p); if (b) { b.disabled = true; b.innerHTML = `${escapeHtml(p.name)} ✓`; } if (all && left.filter((x) => !x.nudged).length < 2) all.remove(); };
  let all = null;
  const nudge = async (people) => {
    const ask = people.filter((p) => !p.push);
    note.textContent = "";
    if (ask.length) {   // first, while the tap still counts
      const r = await send(nudgeText(ask, depth, me));
      if (!r) return;
      if (r === "copied") note.textContent = `Message copied. Paste it to ${ask.length <= 3 ? list(ask.map((p) => p.name)) : "your group chat"}.`;
    }
    track("league_nudge", { source, push: people.length - ask.length, share: ask.length });
    const said = await Promise.all(people.map((p) => leagueNudge(p.device_id).catch(() => "")));
    people.forEach((p, i) => { if (said[i] || !p.push) done(p); });
    if (people.some((p, i) => p.push && !said[i])) note.textContent = "Couldn't send that just now. Try again.";
    else if (!ask.length) note.textContent = `Nudged ${list(people.map((p) => p.name))}.`;
  };
  left.slice(0, max).forEach((p) => {
    const b = chip(`${ico("bell")} ${escapeHtml(p.name)}`);
    b.setAttribute("aria-label", `Nudge ${p.name}`);
    b.addEventListener("click", async () => { b.disabled = true; await nudge([p]); b.disabled = !!p.nudged; });
    chips.set(p, b);
    if (p.nudged) done(p);
  });
  const waiting = left.filter((p) => !p.nudged);
  if (left.length > 1 && waiting.length > 1) {
    all = chip(left.length > max ? `Everyone (${waiting.length})` : "Everyone", " ng-all");
    all.addEventListener("click", async () => { const b = all; b.disabled = true; await nudge(left.filter((p) => !p.nudged)); b.disabled = false; });
  }
  mount.innerHTML = "";
  mount.append(row, note);
  return left.length;
}

// Who's nudged you today: { name, depth, more } (the deepest, and how many others), or null.
export async function nudgedBy() {
  if (!myLeagues().length) return null;
  const n = await myNudges();
  return n.length ? { name: n[0].name, depth: n[0].depth | 0, more: n.length - 1 } : null;
}
