// diveresult.js — "Your result is in": where the player's last daily dive
// finished once its day closed, and how their rarest answer held up. The results
// screen opens the question ("You're #4 of 38 so far…"); the next visit's lobby,
// the /daily/ page and the reminder answer it.
//
// Deep Dive keeps the last finished daily in its saved state as `ydAns`:
//   { seed, m, a: [{ d, k, pk } | null], r: { i, n, d }, at: { p, n } }
// a = what was answered, r = the rarest answer on the day (n = divers who had
// said it, counting you; 0 = too early to tell), at = the place when it posted.
import { el, escapeHtml } from "./quizkit.js?v=20270101b";
import { diveDayBoard, diveStats } from "./supa.js?v=20270101b";
import { SUPABASE_ENABLED } from "./supa-config.js?v=20270101b";
import { ico, medal } from "./art.js?v=20270101b";
import { QUIET, ifCrowd } from "./busy.js?v=20270101b";

const DAY0 = Date.UTC(2026, 0, 1), DAY = 86400000;
const MAX_AGE = 14; // days: older than this and the result is stale news
const fmt = (n) => (n | 0).toLocaleString("en-GB");
const dayOfSeed = (s) => Math.round((Date.UTC(Math.floor(s / 10000), (Math.floor(s / 100) % 100) - 1, s % 100) - DAY0) / DAY) + 1;
const today = () => Math.floor((Date.now() - DAY0) / DAY) + 1;

// The finished daily whose result is waiting: { day, m, a, r, at }, or null when
// there isn't one (never played, today's is already done, or it's too old).
export function pendingResult(dd) {
  const y = SUPABASE_ENABLED && dd && dd.ydAns;
  if (!y || !y.seed) return null;
  const day = dayOfSeed(y.seed), age = today() - day;
  if (!(age >= 1 && age <= MAX_AGE) || y.m === 0) return null;
  return { day, age, m: y.m > 0 ? y.m | 0 : null, a: Array.isArray(y.a) ? y.a : [], r: y.r || null, at: y.at || null };
}

// Your place among everyone who dived a daily: { place, total, beat, depth, top }.
// `depth` stands in if this device's row isn't on the board. null when offline.
const memo = new Map();
export async function divePlaceOn(day, depth = null) {
  const now = day === today(), key = day + ":" + (depth ?? "");
  if (!now && memo.has(key)) return memo.get(key);
  const job = diveDayBoard(day).then((rows) => {
    const me = rows.find((r) => r.me), d = me ? me.depth : depth;
    if (!rows.length || d == null) return null;
    const total = rows.length + (me ? 0 : 1);
    const place = rows.filter((r) => r.depth > d).length + 1;
    return { place, total, beat: total - place - rows.filter((r) => !r.me && r.depth === d).length, depth: d, top: rows[0].depth };
  }).catch(() => null);
  if (!now) { memo.set(key, job); job.then((r) => { if (!r) memo.delete(key); }); }
  return job;
}

// How the answer they were told was rare ended up. `st` is the prompt's stats
// ({ total, top: [[ans, disp, n]…] }), `me` the saved answer. "" if nothing to say.
export function rareOutcome(st, me, n0 = 0) {
  if (!st || !me || !me.k || !((st.total || 0) >= 10)) return "";
  const row = (st.top || []).find((r) => r[0] === me.k);
  if (!row) return "";
  const n = +row[2] || 1, q = `<b>“${escapeHtml(String(me.d))}”</b>`, pc = Math.round((100 * n) / st.total);
  if (n <= 1) return `${q} stayed yours alone: nobody else said it in ${fmt(st.total)} answers.`;
  if (n0 === 1) return `${q} didn't stay secret: ${n - 1 === 1 ? "one other diver has" : `${fmt(n - 1)} other divers have`} said it now.`;
  return pc < 25 ? `${q} stayed rare: only ${pc < 1 ? "under 1" : pc}% of divers said it.` : "";
}

// The line a returning diver opens on: how the rarest answer from their last daily
// turned out. HTML, or "" when there's nothing to tell. Percentages only.
const lines = new Map();
export function lastLine(dd) {
  const res = pendingResult(dd);
  if (!res) return Promise.resolve("");
  if (!lines.has(res.day)) {
    const own = res.a.map((me, i) => ({ me, i })).filter(({ me }) => me && me.k && me.pk);
    const when = res.age === 1 ? "Yesterday's" : "Last time's";
    lines.set(res.day, !own.length ? Promise.resolve("") : diveStats(own.map((x) => x.me.pk)).then((st) => {
      const seen = own.map((x) => {
        const s = st[x.me.pk], row = s && s.total >= 20 && (s.top || []).find((r) => r[0] === x.me.k);
        return row ? { ...x, n: +row[2] || 1, of: s.total } : null;
      }).filter(Boolean);
      // The one the results called their rarest, else whichever it is now.
      const x = (res.r && seen.find((y) => y.i === res.r.i)) || seen.sort((a, b) => a.n / a.of - b.n / b.of)[0];
      if (!x) return "";
      const q = `<b>“${escapeHtml(String(x.me.d))}”</b>`, pc = Math.round((100 * x.n) / x.of);
      if (x.n <= 1) return `${when} ${q} is still yours alone!`;
      return pc < 25 ? `${when} ${q} stayed rare: only ${Math.max(1, pc)}% said it.` : `${q} turned out popular: ${pc}% said it. Go rarer today!`;
    }).catch(() => ""));
  }
  return lines.get(res.day);
}

const placeLine = (r, was) => {
  if (r.place === 1) return r.total > 1 ? "The deepest diver of the day!" : "";
  const moved = was && was.n && was.p ? was.p - r.place : 0;
  const beat = r.beat > 0 ? `Deeper than ${fmt(r.beat)} other diver${r.beat === 1 ? "" : "s"}` : `The deepest went to ${fmt(r.top)} m`;
  if (moved < 0 && was.p <= 10) return `${beat}. You were #${was.p} when you surfaced.`;
  return `${beat}.${r.place > r.total * 0.7 ? " Today's dive is a fresh start." : ""}`;
};

// The lobby card. `res` from pendingResult; `stats` is a promise of the day's
// prompt stats, `prompts` the day's prompt keys (null where the crowd isn't
// counted), `onAnswers` opens the day's answers.
export function resultCard(res, { stats = null, prompts = [], onAnswers = null } = {}) {
  const box = el("section", "dr");
  box.setAttribute("aria-label", "Your last daily dive's result");
  box.appendChild(el("p", "dr-kick", `Your result is in · Dive #${res.day}`));
  const line = el("p", "dr-place", `<span class="dr-n">#…</span><span class="dr-of">${res.m ? `${fmt(res.m)} m` : "&nbsp;"}</span>`);
  const sub = el("p", "dr-sub muted", "Counting up the divers…");
  const rare = el("p", "dr-rare"); rare.hidden = true;
  box.append(line, sub, rare);
  divePlaceOn(res.day, res.m).then((r) => {
    if (!r && !res.m) { box.remove(); return; } // saved before depths were kept, and not on the board
    if (!r) { line.innerHTML = `<span class="dr-n">${res.m ? fmt(res.m) + " m" : "Done"}</span>`; sub.textContent = "Couldn't load the final board just now."; return; }
    line.innerHTML = `${r.place <= 3 ? `<span class="dr-medal">${medal(r.place)}</span>` : ""}<span class="dr-n">#${fmt(r.place)}</span><span class="dr-of">of ${fmt(r.total)} diver${r.total === 1 ? "" : "s"} · ${fmt(r.depth)} m</span>`;
    sub.textContent = placeLine(r, res.at);
    sub.hidden = !sub.textContent;
  });
  if (stats) stats.then((st) => {
    // The answer they were told about, else the one the fewest divers gave.
    const own = res.a.map((me, i) => ({ me, i, st: prompts[i] && me && (!me.pk || me.pk === prompts[i]) ? (st || {})[prompts[i]] : null })).filter((x) => x.st && x.me.k);
    const share = (x) => { const row = (x.st.top || []).find((r) => r[0] === x.me.k); return row && x.st.total ? row[2] / x.st.total : 9; };
    const pick = (res.r && own.find((x) => x.i === res.r.i)) || own.sort((p, q) => share(p) - share(q))[0];
    const txt = pick ? rareOutcome(pick.st, pick.me, res.r && res.r.i === pick.i ? res.r.n : 0) : "";
    if (txt) { rare.innerHTML = `${ico("gem")} <span>${txt}</span>`; rare.hidden = false; }
  }).catch(() => {});
  if (onAnswers) {
    const b = el("button", "dr-more", "See what everyone said ▾");
    b.type = "button"; b.addEventListener("click", onAnswers);
    box.appendChild(b);
  }
  return box;
}

// One line for the /daily/ page, linking to the lobby card.
export function renderResultLine(mount, dd) {
  const res = !QUIET && mount && pendingResult(dd);
  if (!res) return;
  divePlaceOn(res.day, res.m).then((r) => {
    if (!r) return;
    mount.innerHTML = `<a class="dr-line" href="/deep-dive/"><span>${ico("trophy")} <b>Your Dive #${res.day} result is in:</b> #${fmt(r.place)} of ${fmt(r.total)}</span><span aria-hidden="true">→</span></a>`;
  });
}

// Results screen: the open question for tomorrow. `r` is divePlaceOn() for today
// (null until the dive has posted), `rare` = { d, n } the rarest answer. With the
// result box away, tomorrow answers it with what everyone said.
export function tomorrowLoop(r, rare) {
  const lead = r && r.total > 1 && r.place <= Math.max(3, Math.ceil(r.total / 2)) ? `<b>You're #${fmt(r.place)}${ifCrowd(r.total, (n) => ` of ${n}`)} so far.</b> ` : "";
  const q = rare ? `“${escapeHtml(String(rare.d))}”` : "";
  return `${lead}Come back tomorrow to see ${QUIET ? "what everyone said" : "where you finish"}${rare ? (rare.n === 1 ? ` and whether ${q} stays yours alone` : ` and how rare ${q} turned out`) : ""}.`;
}
