// dailies.js — ties the SpinDecks daily puzzles together.
//  • DAILIES: today's line-up (one list, used everywhere).
//  • markDailyDone / dailyDone: a per-device "done today" record, so every daily
//    can show what's left and nudge you on to the next one.
//  • renderDailyStrip: the one-line cross-link strip in each daily (expands to chips)
//    and results ("Today's dailies 3/6 · Next: Pips →").
//  • renderComboBoard: the combined "Daily Champion" leaderboard (Today and a
//    "This week" league that adds up each day's points). Each daily is
//    worth up to 100 points — 10 for playing, plus up to 90 for how close you came
//    to that day's top score — so playing ALL the dailies is how you win.
// Safe offline: the strip works from local state; the board just hides.
import { el, escapeHtml, mathHtml, shortList } from "./quizkit.js?v=20261227h";
import { ico, medal, gameIcon } from "./art.js?v=20261227h";
import { ifCrowd } from "./busy.js?v=20261227h";
const TROPHY = ico("trophy", "ico-trophy"), FLAME = ico("flame", "ico-flame");
// A result label for the page (the share card keeps its emoji).
export const uiLabel = (e, d) => { const l = resultLabel(e, d); return l === "✅" ? "done" : l.replace(/✅/g, "✓"); };
import { enabled as supaEnabled, dailyComboRows, dailyComboRowsRange, logDiveStep, myDeviceId } from "./supa.js?v=20261227h";
import { myClass, classRoster, rosterMap } from "./classes.js?v=20261227h";
import { myLeagues, leagueUrl, leagueRoster, forgetLeague, friendTag, nameFriends } from "./leagues.js?v=20261227h";
import { track, shareLink } from "./track.js?v=20261227h";
import { readT, palSvg, dayNum } from "./pals.js?v=20261227h";

// The daily line-up. The first five ("the daily five") are the main games,
// in play order: each one's results point to the first of them still to play, so
// a day's three are Deep Dive, Percentile and Angle. The other five are "more
// dailies": still daily, still on the Champion board, just not pushed.
export const DAILIES = [
  { core: true, id: "deep-dive", name: "Deep Dive (maths Krillion)", short: "Deep Dive", href: "/deep-dive/", icon: "🤿", blurb: "Rarer maths answers dive deeper." },
  { core: true, id: "percentile", name: "Percentile (maths 1% Club)", short: "Percentile", href: "/maths-1-percent-quiz/", icon: "💯", blurb: "The daily maths ladder: one wrong and you're out." },
  { core: true, id: "angle", name: "Daily Angle", short: "Angle", href: "/daily-angle/", icon: "📐", blurb: "Four rounds: guess, draw, compare, spot it." },
  { core: true, id: "connections", name: "Maths Connections", short: "Connections", href: "/maths-connections/", icon: "🟪", blurb: "Sort 16 tiles into 4 hidden groups." },
  { core: true, id: "maths-grid", name: "Maths Grid", short: "Grid", href: "/maths-grid/", icon: "🔢", blurb: "Fill the 3×3 grid: every number fits its row and its column." },
  // More dailies
  { id: "axiom-daily", name: "Axiom Daily (maths daily quiz)", short: "Axiom", href: "/maths-daily-quiz/", icon: "➗", blurb: "Finish the equation crossword from your tile tray." },
  { id: "pips", name: "Maths Pips", short: "Pips", href: "/maths-pips/", icon: "🎲", blurb: "Place the dominoes so every region's rule holds." },
  { id: "chess-puzzle", name: "Daily Chess Puzzle", short: "Chess", href: "/chess-puzzle/", icon: "♞", blurb: "A real tactic every day: easy Monday, tough Saturday." },
  { id: "emoji-algebra", name: "Emoji Algebra", short: "Emoji", href: "/emoji-algebra/", icon: "🍎", blurb: "Picture sums, scales and swaps. Work out what everything is worth." },
  { id: "shoal", name: "Shoal (maths Noillirk)", short: "Shoal", href: "/maths-hivemind/", icon: "🐟", blurb: "The most common answer wins." },
];
const BY_ID = Object.fromEntries(DAILIES.map((d) => [d.id, d]));
export const CORE = DAILIES.filter((d) => d.core);
export const MORE = DAILIES.filter((d) => !d.core);

// The one daily to play next: the first of the daily five not done yet (other
// than the one you're on), then the first of the more dailies. Null when
// everything's done.
export function nextDaily(currentId, done = dailyDone()) {
  const left = (d) => d.id !== currentId && !done[d.id];
  return CORE.find(left) || MORE.find(left) || null;
}
// The day's goal: any three dailies. Pages count to three first, and only then
// bring in the daily five, so two targets never show at once.
export function dayGoal(done = dailyDone()) {
  const n = DAILIES.filter((d) => done[d.id]).length, k = CORE.filter((d) => done[d.id]).length;
  return n < DAILY_SET ? { n, at: n, of: DAILY_SET, met: false } : { n, at: k, of: CORE.length, met: true };
}
// The bonus daily: Lobster Pots' Daily Catch is a longer game, so it's optional.
// It adds up to BONUS_MAX to the Champion board but doesn't count towards "10/10"
// or the daily set. The game ticks itself off (same origin) when a trip ends.
export const BONUS = { id: "lobster-pots", name: "Lobster Pots — Daily Catch", short: "Lobster Pots", href: "/lobster-pots/play/", icon: "🦞", blurb: "Bonus round: one fishing trip a day, and it counts." };
export const BONUS_MAX = 50;
const ANY_BY_ID = { ...BY_ID, [BONUS.id]: BONUS };

// Links from one daily to another carry data-dl-* so a tap can be counted
// ("next_game": which game led to which, and from which bit of the page).
export function tagNext(a, to, from, where) {
  a.dataset.dlTo = to;
  a.dataset.dlFrom = from || "";
  a.dataset.dlWhere = where;
}
if (typeof document !== "undefined" && !window.__sdNextTrack) {
  window.__sdNextTrack = true;
  document.addEventListener("click", (e) => {
    const a = e.target && e.target.closest ? e.target.closest("a[data-dl-to]") : null;
    if (a) track("next_game", { to: a.dataset.dlTo, from: a.dataset.dlFrom, where: a.dataset.dlWhere });
  }, true);
}

// Puzzle number: days since 2026-01-01 (UTC) — the same `day` the boards use.
// Christmas and New Year: festive prompts in the core five on these puzzle days,
// and the Christmas Quiz linked from the dailies through the season.
const FESTIVE_DAYS = {
  358: "🎄 Christmas Eve: festive prompts in today's dailies.",
  359: "🎄 Happy Christmas! Festive prompts in today's dailies.",
  360: "🎄 Boxing Day: festive prompts in today's dailies.",
  365: "🎆 New Year's Eve: festive prompts in today's dailies.",
  366: "🎆 Happy New Year! New Year prompts in today's dailies.",
};
export function festiveNote(day = dayNumber()) {
  const d = new Date(Date.UTC(2026, 0, 1) + (day - 1) * 86400000), m = d.getUTCMonth(), dd = d.getUTCDate();
  const season = (m === 11 && dd >= 1) || (m === 0 && dd <= 6);
  if (!season) return null;
  return { today: FESTIVE_DAYS[day] || "", quiz: true };
}
export const dayNumber = () => Math.max(1, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1);

const DONE_KEY = "spindeck.dailies";
function readDone() {
  try {
    const raw = JSON.parse(localStorage.getItem(DONE_KEY) || "null");
    if (raw && raw.day === dayNumber() && raw.done && typeof raw.done === "object") return raw;
  } catch {}
  return { day: dayNumber(), done: {} };
}
function writeDone(rec) { try { localStorage.setItem(DONE_KEY, JSON.stringify(rec)); } catch {} }

// The daily finished on this visit to the page (not one from earlier today).
let justDone = "";
// Fresh from finishing any of them, the next one opens by itself after a count of
// ten: the daily five first, then the more dailies, until all ten are done. The
// Angle says for itself with `count`: round 1 marks it done, but there are three
// more rounds to play, so it only counts down once all four are finished.
function moveOn(mount, next, currentId, count = justDone === currentId) {
  if (!next || !count || document.querySelector(".dd-classmode")) return;
  import("./autonext.js?v=20261227h").then((m) => m.autoNext(mount, next, currentId)).catch(() => {});
}

// Record that today's daily `id` is finished. `score` is optional; `label` is a
// short, spoiler-free result for the combined share card ("3/6", "4,210 m", "✅").
// Idempotent. Finishing DAILY_SET dailies in a day keeps the daily-set streak.
export function markDailyDone(id, score, label) {
  if (!ANY_BY_ID[id]) return;
  const rec = readDone();
  const prev = rec.done[id];
  if (!prev) justDone = id;
  if (!prev) track("daily_finish", { game: id, done_today: Object.keys(rec.done).filter((k) => BY_ID[k]).length + 1 });
  const entry = { score: Math.max(+score || 0, (prev && prev.score) || 0) };
  const lbl = label || (prev && prev.label);
  if (lbl) entry.label = String(lbl).slice(0, 24);
  rec.done[id] = entry;
  writeDone(rec);
  const setEarned = Object.keys(rec.done).filter((k) => BY_ID[k]).length >= DAILY_SET && bumpSet();
  const count = Object.keys(rec.done).filter((k) => BY_ID[k]).length;
  document.dispatchEvent(new CustomEvent("spindeck:daily-done", { detail: { id, setEarned, count, total: DAILIES.length } }));
}

/* ---------- daily-set streak ---------- */
// Finish any DAILY_SET of the dailies in a (UTC) day to keep the streak going.
export const DAILY_SET = 3;
const SET_KEY = "spindeck.dailyset";
function readSet() {
  try {
    const r = JSON.parse(localStorage.getItem(SET_KEY) || "null");
    if (r && typeof r.streak === "number" && typeof r.last === "number") return r;
  } catch {}
  return { last: 0, streak: 0, best: 0 };
}
// Returns true the first time today's set is completed.
function bumpSet() {
  const r = readSet(), d = dayNumber();
  if (r.last === d) return false;
  r.streak = r.last === d - 1 ? r.streak + 1 : 1;
  r.last = d;
  r.best = Math.max(r.best || 0, r.streak);
  try { localStorage.setItem(SET_KEY, JSON.stringify(r)); } catch {}
  return true;
}
// The live streak: still alive if the last set was today or yesterday.
export function dailySet() {
  const r = readSet(), d = dayNumber();
  return { streak: r.last === d || r.last === d - 1 ? r.streak : 0, best: r.best || 0, doneToday: r.last === d };
}

/* ---------- combined share card ---------- */
// A short, spoiler-free result per daily ("2/6", "3,952 m", "✅"). Drops a trailing
// icon that repeats the game's own ("720 🐟" from 🐟 Shoal reads "720"), and a
// bare tick becomes the points scored.
const resultLabel = (e, d) => {
  let lbl = e && e.label;
  // A bare tick ("✅", "✅ clean") says less than the points it scored: show those.
  if ((!lbl || /^✅/.test(lbl)) && e && e.score > 0) lbl = Math.round(e.score).toLocaleString("en-GB") + " pts";
  lbl = lbl || "✅";
  if (d && d.icon && lbl.endsWith(d.icon)) lbl = lbl.slice(0, -d.icon.length).trim();
  return lbl;
};
// SpinDecks Daily #353 · 3 done 🔥2
// 📐 2/6 · 🔢 9/9 · 🐟 720 · 🟪 ✅
// 🎲 ✅ · ♞ ✅ · 🔤 5/6 · 🤿 3,952 m
// 🦞 Bonus 1,234
// spindecks.app/daily
export function dailySetShareText() {
  const done = dailyDone();
  const list = DAILIES.filter((d) => done[d.id]);
  const { streak } = dailySet();
  const lines = [`SpinDecks Daily #${dayNumber()} · ${list.length === DAILIES.length ? "all " : ""}${list.length} done${streak >= 2 ? ` 🔥${streak}` : ""}`];
  for (let i = 0; i < list.length; i += 4) lines.push(list.slice(i, i + 4).map((d) => `${d.icon} ${resultLabel(done[d.id], d)}`).join(" · "));
  if (!list.length) lines.push("—");
  if (done[BONUS.id]) lines.push(`${BONUS.icon} Bonus ${resultLabel(done[BONUS.id], BONUS)}`);
  lines.push(shareLink("daily"));
  return lines.join("\n");
}
async function shareOrCopy(btn, text, idle) {
  track("share", { game: "daily-set" }); try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
  try { await navigator.clipboard.writeText(text); btn.textContent = "Copied ✓"; setTimeout(() => (btn.textContent = idle), 1600); } catch { btn.textContent = "Copy failed"; }
}
// The first three-in-a-day hatches Puff the Pufferfish (js/pals.js); after that
// it's about days in a row.
const THREE_PAL = "puffer";
const palWaiting = () => { try { const t = readT(); return t.palOn !== false && !t.got[THREE_PAL]; } catch { return false; } };
const NUM = ["No", "One", "Two", "Three"];
function streakPhrase(n, streak, doneToday) {
  if (doneToday) return streak >= 2 ? `${FLAME} <b>${streak} days in a row</b> · today's three done` : "Today's three done ✓";
  const left = DAILY_SET - Math.min(n, DAILY_SET);
  if (!left) return "Three done today ✓";
  const lead = n ? `${NUM[left]} more` : "Play any three today";
  if (palWaiting()) return `${lead} ${n && left === 1 ? "hatches" : n ? "hatch" : "to hatch"} <b>Puff the Pufferfish</b>`;
  if (streak) return `${lead} to make it <b>${streak + 1} days in a row</b> ${FLAME}`;
  return n ? `${lead} to go` : lead;
}
const pipsHtml = (at, of) => Array.from({ length: of }, (_, i) => `<span class="dl-set-pip${i < at ? " on" : ""}"></span>`).join("");

// The streak line + combined share button (used in the strip).
function setLine(n) {
  const { streak, doneToday } = dailySet();
  const box = el("div", "dl-set");
  const pips = pipsHtml(n, DAILY_SET);
  const txt = streakPhrase(n, streak, doneToday);
  box.innerHTML = `<span class="dl-set-pips" aria-hidden="true">${pips}</span><span class="dl-set-txt">${txt}</span>`;
  if (n >= 2) {
    const idle = "Share today's results";
    const b = el("button", "btn ghost dl-set-share", idle);
    b.type = "button";
    b.addEventListener("click", () => shareOrCopy(b, dailySetShareText(), idle));
    box.appendChild(b);
  }
  return box;
}
// The "Today" card at the top of /daily/: progress, streak and one button. The
// puzzles themselves are listed right under it, with today's results on them.
export function renderSetCard(mount) {
  if (!mount) return;
  const draw = () => {
    const done = dailyDone();
    const n = DAILIES.filter((d) => done[d.id]).length;
    const { streak, doneToday } = dailySet();
    mount.innerHTML = "";
    const card = el("section", "dl-today");
    card.setAttribute("aria-label", "Today's results");
    const all = n === DAILIES.length;
    const streakTxt = streakPhrase(n, streak, doneToday);
    const g = dayGoal(done), next = nextDaily("", done);
    card.innerHTML = `<div class="dl-today-head"><span class="dl-today-ttl">Today <span class="muted">#${dayNumber()}</span></span>`
      + `<span class="dl-today-prog${all ? " all" : ""}">${all ? `All ${DAILIES.length} done ✓` : g.met ? `Daily five ${g.at}/${g.of}` : `${n} of ${DAILY_SET}`}</span></div>`
      + `<p class="dl-today-streak">${streakTxt}</p>`;
    // One button: the next puzzle until three are done, then sharing them.
    if (!g.met && next) {
      const a = el("a", "btn primary dl-today-share", n ? `Next: ${escapeHtml(next.short)} →` : `Start with ${escapeHtml(next.short)} →`);
      a.href = next.href;
      tagNext(a, next.id, "daily", "today");
      card.appendChild(a);
    } else {
      const idle = "Share today's results";
      const b = el("button", "btn primary dl-today-share", idle);
      b.type = "button";
      b.addEventListener("click", () => shareOrCopy(b, dailySetShareText(), idle));
      card.appendChild(b);
    }
    mount.appendChild(card);
  };
  draw();
  document.addEventListener("spindeck:daily-done", () => { if (mount.isConnected) draw(); });
}

/* ---------- after a daily: how today's three are going, and the next one ---------- */
// The top of every core game's results: "1 of 3 today", then one card pointing at
// the next daily in the play order. The third daily gets a "that's your three"
// card instead. The Angle, Percentile and Shoal cards show the real first puzzle.
// `reminder` adds the "tell me where I finished" offer to the third's card, for
// pages that don't already have it. `count` is for moveOn. Taps after a dive are logged as a "next" step
// (NEXT_STEP says which game).
const NEXT_STEP = { shoal: 1, angle: 2, percentile: 6, connections: 7 }; // 3 to 5 are challenge links
export async function renderNextUp(mount, currentId, { reminder = false, count } = {}) {
  if (!mount) return;
  const done = dailyDone(), g = dayGoal(done), next = nextDaily(currentId, done);
  const box = el("section", "nx");
  box.setAttribute("aria-label", "Today's puzzles");
  mount.appendChild(box);
  if (g.n === DAILY_SET && done[currentId]) { threeDone(box, done, next, currentId, reminder); catchRow(box, currentId, done); moveOn(box, next, currentId, count); return; }
  if (g.n) {
    const { streak, doneToday } = dailySet();
    const pips = `<span class="dl-set-pips" aria-hidden="true">${pipsHtml(g.at, g.of)}</span>`;
    const bar = el("p", "nx-bar");
    bar.innerHTML = g.met ? `${pips}<span class="nx-n"><b>${g.at === g.of ? `Daily five done ${ico("sparkle", "ico-sparkle")}` : `Daily five: ${g.at} of ${g.of}`}</b></span>`
      : `${pips}<span class="nx-n"><b>${g.at} of ${g.of}</b> today</span><span class="nx-why">${streakPhrase(g.n, streak, doneToday)}</span>`
      + (!g.met && palWaiting() ? `<span class="nx-pal" aria-hidden="true">${palSvg(THREE_PAL)}</span>` : "");
    box.appendChild(bar);
  }
  if (!next) { catchRow(box, currentId, done); return; }
  if (currentId === "deep-dive") box.addEventListener(next.id === "shoal" ? "submit" : "click", (e) => {
    if (e.type === "click" && !e.target.closest("a")) return;
    logDiveStep({ day: dayNumber(), mode: "daily", step: NEXT_STEP[next.id] || 8, outcome: "next" });
  });
  await nextCard(box, next, currentId);
  catchRow(box, currentId, done);
  moveOn(box, next, currentId, count);
}

// Under the next puzzle: something different, for anyone who's had enough puzzles.
// Gone once today's trip is done.
function catchRow(box, currentId, done) {
  if (done[BONUS.id]) return;
  const a = el("a", "nx-catch", `<img src="/assets/shots/lobster-pots.webp?v=20261227h" alt="" width="720" height="394" loading="lazy" decoding="async"><span class="nx-catch-txt"><b>Or go fishing</b><span>Today's Lobster Pots, for up to ${BONUS_MAX} bonus points</span></span><span class="nx-catch-go" aria-hidden="true">→</span>`);
  a.href = BONUS.href;
  tagNext(a, BONUS.id, currentId, "catch");
  box.appendChild(a);
}

// The third daily of the day.
function threeDone(box, done, next, currentId, reminder) {
  let hatched = false;
  try { const t = readT(); hatched = t.palOn !== false && t.got[THREE_PAL] === dayNum(); } catch { /* no storage */ }
  const { streak } = dailySet();
  const card = el("div", "nx-done");
  card.innerHTML = (hatched ? `<span class="nx-done-pal" aria-hidden="true">${palSvg(THREE_PAL)}</span>` : "")
    + `<p class="nx-done-ttl">That's your three for today!</p>`
    + `<p class="nx-done-sub">${hatched ? "<b>Puff the Pufferfish</b> hatched. " : ""}${streak >= 2 ? `${FLAME} <b>${streak} days in a row.</b> Back tomorrow for ${streak + 1}?` : "Come back tomorrow for three new ones."}</p>`
    + `<ul class="nx-done-list">${DAILIES.filter((d) => done[d.id]).map((d) => `<li>${gameIcon(d.id)} <span>${escapeHtml(d.short)}</span> <b>${escapeHtml(uiLabel(done[d.id], d))}</b></li>`).join("")}</ul>`;
  const btns = el("div", "nx-done-btns");
  const idle = "Share my three", b = el("button", "btn primary", idle);
  b.type = "button";
  b.addEventListener("click", () => shareOrCopy(b, dailySetShareText(), idle));
  btns.appendChild(b);
  if (next) {
    const a = el("a", "btn ghost", `One more: ${escapeHtml(next.short)} →`);
    a.href = next.href;
    tagNext(a, next.id, currentId, "after_three");
    btns.appendChild(a);
  }
  card.appendChild(btns);
  box.appendChild(card);
  if (reminder) {
    const rm = el("div", "rm-mount"); box.appendChild(rm);
    import("./remind.js?v=20261227h").then((m) => m.renderReminder(rm, { source: "three" })).catch(() => {});
  }
}

// The daily's picture from /daily/: each one is named after the puzzle's address.
const teaserPic = (d) => `<span class="dl-teaser-pic" aria-hidden="true"><img src="/assets/shots/${d.href.split("/")[1]}.webp?v=20261227h" alt="" width="720" height="381" decoding="async"></span>`;
async function nextCard(box, next, currentId) {
  const kicker = (name) => `<span class="dl-teaser-kicker">${gameIcon(next.id)} Next up · ${escapeHtml(name || next.short)}</span>`;
  if (next.id === "angle") {
    try {
      const { anglePuzzle, ANGLE_TEST } = await import("./angle.js?v=20261227h");
      const d = new Date();
      const pz = anglePuzzle(d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate());
      const a = el("a", "dl-teaser");
      a.href = "/daily-angle/?go=1"; // straight into the puzzle
      tagNext(a, "angle", currentId, "teaser");
      a.innerHTML = `<span class="dl-teaser-fig" aria-hidden="true">${ANGLE_TEST.angleSvg(pz)}</span><span class="dl-teaser-body">${kicker()}<span class="dl-teaser-q">How big is this angle?</span><span class="dl-teaser-sub">Six guesses, with hot-or-cold hints. Takes under a minute.</span><span class="btn primary dl-teaser-go">Guess it →</span></span>`;
      box.appendChild(a);
      return;
    } catch {}
  }
  // Percentile's first question; the link opens the ladder on it.
  if (next.id === "percentile") {
    try {
      const { ladderForDay } = await import("./percentile-data.js?v=20261227h");
      const q = ladderForDay(dayNumber())[0];
      const a = el("a", "dl-teaser" + (q.svg ? "" : " has-pic"));
      a.href = "/maths-1-percent-quiz/?go=1";
      tagNext(a, "percentile", currentId, "teaser");
      a.innerHTML = `${q.svg ? `<span class="dl-teaser-fig is-pc" aria-hidden="true">${q.svg}</span>` : teaserPic(next)}<span class="dl-teaser-body">${kicker()}<span class="dl-teaser-q">${escapeHtml(q.text)}</span><span class="dl-teaser-sub">Too easy? By question 11 it's the 1% question. One wrong and you're out.</span><span class="btn primary dl-teaser-go">Climb it →</span></span>`;
      box.appendChild(a);
      return;
    } catch {}
  }
  // Shoal's first question, right here: type an answer and the game opens on it.
  if (next.id === "shoal") {
    try {
      const { firstPrompt, FIRST_KEY } = await import("./shoal.js?v=20261227h");
      const day = dayNumber(), p = firstPrompt(day);
      if (p) {
        const f = el("form", "dl-teaser dl-first");
        f.innerHTML = `<span class="dl-first-art" aria-hidden="true"></span>${kicker()}`
          + `<label class="dl-first-q" for="dlFirstIn">${mathHtml(p.text)}</label>`
          + `<span class="dl-first-tip">This time the <b>most common</b> answer wins. What would most people say?</span>`
          + `<span class="dl-first-row"><input id="dlFirstIn" class="dojo-input" type="text" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Most people would say…" /><button class="btn primary" type="submit">Play Shoal →</button></span>`;
        f.addEventListener("submit", (e) => {
          e.preventDefault();
          const v = f.querySelector("input").value.trim();
          try { if (v) sessionStorage.setItem(FIRST_KEY, JSON.stringify({ day, a: v })); } catch {}
          track("next_game", { to: "shoal", from: currentId || "", where: v ? "first_answer" : "first_card" });
          location.href = next.href;
        });
        box.appendChild(f);
        return;
      }
    } catch {}
  }
  const a = el("a", "dl-teaser dl-teaser-plain has-pic");
  a.href = next.href;
  tagNext(a, next.id, currentId, "teaser");
  // Deep Dive and Shoal are opposites: say so when one leads to the other.
  const pair = PAIRS[currentId + ">" + next.id];
  a.innerHTML = `${teaserPic(next)}<span class="dl-teaser-body"><span class="dl-teaser-kicker">Next up${pair ? ` · ${escapeHtml(next.short)}` : ""}</span><span class="dl-teaser-q">${escapeHtml(pair ? pair[0] : next.short)}</span><span class="dl-teaser-sub">${escapeHtml(pair ? pair[1] : next.blurb)}</span><span class="btn primary dl-teaser-go">Play →</span></span>`;
  box.appendChild(a);
}
const PAIRS = {
  "shoal>deep-dive": ["Played it safe? Now go deep", "In Deep Dive the rarer your right answer, the deeper you dive."],
};
// { id: { score } } for the dailies finished today on this device.
export const dailyDone = () => readDone().done;

/* ---------- today's dailies, after a game ---------- */
// Under the "Next up" card: the daily five as a compact row (ticks for the ones
// done), and the more dailies tucked behind a toggle. Re-draws itself when
// another daily is marked done.
const MORE_OPEN_KEY = "spindeck.dlMoreOpen";
export function renderDailyGrid(mount, currentId) {
  if (!mount) return;
  const draw = () => {
    const done = dailyDone();
    const n = DAILIES.filter((d) => done[d.id]).length;
    const k = CORE.filter((d) => done[d.id]).length, goal = dayGoal(done);
    mount.innerHTML = "";
    const box = el("section", "dl-grid");
    box.setAttribute("aria-label", "Today's daily puzzles");
    box.innerHTML = `<div class="dl-grid-head"><h3 class="dl-grid-ttl">${k === CORE.length ? `Daily five done ${ico("sparkle", "ico-sparkle")}` : "Today's puzzles"}</h3>`
      + `<span class="dl-grid-prog">${goal.met ? `${goal.at}/${goal.of}` : `${n} of ${DAILY_SET}`}</span></div>`;
    const card = (d, bonus, i) => {
      const e = done[d.id];
      const a = el("a", "dl-gcard" + (e ? " done" : "") + (bonus ? " bonus" : "") + (d.id === currentId ? " cur" : ""));
      a.href = d.href;
      tagNext(a, d.id, currentId, "grid");
      a.innerHTML = `<span class="dl-gcard-ico" aria-hidden="true">${gameIcon(d.id)}</span>`
        + `<span class="dl-gcard-body"><span class="dl-gcard-name">${i ? `<span class="dl-gcard-n">${i}</span>` : ""}${bonus ? "Bonus: " : ""}${escapeHtml(d.short)}</span>`
        + `<span class="dl-gcard-blurb">${escapeHtml(d.blurb)}</span></span>`
        + `<span class="dl-gcard-go">${e ? "✓ " + escapeHtml(uiLabel(e, d)) : "Play →"}</span>`;
      return a;
    };
    const five = el("div", "dl-grid-cards dl-five");
    CORE.forEach((d, i) => five.appendChild(card(d, false, i + 1)));
    box.appendChild(five);
    // More dailies: open by default once the daily five are done.
    let open = k === CORE.length;
    try { const v = localStorage.getItem(MORE_OPEN_KEY); if (v) open = v === "1" || open; } catch {}
    const det = document.createElement("details");
    det.className = "dl-more";
    det.open = open;
    const leftMore = MORE.filter((d) => !done[d.id]).length;
    det.innerHTML = `<summary class="dl-more-sum">More dailies <span class="muted">${leftMore ? `${leftMore} to play` : "all done"}</span></summary>`;
    const cards = el("div", "dl-grid-cards");
    MORE.forEach((d) => cards.appendChild(card(d, false, 0)));
    cards.appendChild(card(BONUS, true, 0));
    det.appendChild(cards);
    det.addEventListener("toggle", () => { try { localStorage.setItem(MORE_OPEN_KEY, det.open ? "1" : "0"); } catch {} });
    box.appendChild(det);
    box.appendChild(setLine(n));
    const board = el("a", "dl-grid-board", `${TROPHY} Today's Daily Champion board →`);
    board.href = BOARD_HREF;
    box.appendChild(board);
    mount.appendChild(box);
  };
  draw();
  if (!mount._dlGridListen) {
    mount._dlGridListen = true;
    document.addEventListener("spindeck:daily-done", () => { if (mount.isConnected) draw(); });
  }
}

/* ---------- cross-link strip ---------- */

// Render the strip into `mount`. currentId = the daily this page is showing.
// Re-renders itself when another daily is marked done (e.g. on the results screen).
const STRIP_OPEN_KEY = "spindeck.dlStripOpen";
const BOARD_HREF = "/daily/#dailyComboBoard";

// The picture at the top of a daily's start screen (assets/art/<name>.webp) and
// its rules, folded away under one line.
export function lobbyHero(name) {
  const d = document.createElement("div"); d.className = "lobby-hero"; d.setAttribute("aria-hidden", "true");
  d.innerHTML = `<img src="/assets/art/${name}.webp?v=${name === "chess" ? 2 : 1}" alt="" width="1320" height="600" />`;
  return d;
}

export function renderDailyStrip(mount, currentId, { nextButton = true } = {}) {
  if (!mount) return;
  const draw = () => {
    const done = dailyDone();
    const n = DAILIES.filter((d) => done[d.id]).length;
    const next = nextDaily(currentId, done);
    const bigNext = !!(done[currentId] && next && nextButton);
    let open = false;
    try { open = localStorage.getItem(STRIP_OPEN_KEY) === "1"; } catch { /* private mode */ }
    mount.innerHTML = "";
    const strip = el("nav", "dl-strip" + (open ? " open" : ""));
    strip.setAttribute("aria-label", "Today's daily puzzles");
    // One line: "Dailies 3/8 ●●●○○○○○ ▾ · Next: Pips →". The chips, set
    // progress and Share sit behind the toggle.
    const line = el("div", "dl-strip-line");
    const tog = el("button", "dl-strip-toggle");
    tog.type = "button";
    tog.setAttribute("aria-expanded", open ? "true" : "false");
    const goal = dayGoal(done);
    const dots = goal.met ? CORE.map((d) => `<span class="dl-mini${done[d.id] ? " on" : ""}${d.id === currentId ? " cur" : ""}"></span>`).join("")
      : Array.from({ length: DAILY_SET }, (_, i) => `<span class="dl-mini${i < n ? " on" : ""}"></span>`).join("");
    tog.innerHTML = `<span class="dl-strip-ttl">${goal.met ? `Daily five <b>${goal.at}/${goal.of}</b>` : `Today <b>${n} of ${DAILY_SET}</b>`}</span><span class="dl-minis" aria-hidden="true">${dots}</span><span class="dl-strip-caret" aria-hidden="true">▾</span>`;
    tog.title = open ? "Hide today's dailies" : "Show all of today's dailies";
    line.appendChild(tog);
    let go;
    if (next && !done[currentId]) {
      go = el("a", "dl-strip-go", `<span class="dl-go-lbl">Next:</span> ${gameIcon(next.id)} ${escapeHtml(next.short)} →`);
      go.href = next.href;
      tagNext(go, next.id, currentId, "strip");
    } else {
      go = el("a", "dl-strip-go board", `${TROPHY}<span class="dl-strip-golbl"> Board</span>`);
      go.href = BOARD_HREF;
      go.title = "Today's Champion board"; go.setAttribute("aria-label", "Today's Champion board");
    }
    line.appendChild(go);
    if (!go.classList.contains("board")) {
      const cup = el("a", "dl-strip-cup", TROPHY);
      cup.href = BOARD_HREF; cup.title = "Today's Daily Champion board"; cup.setAttribute("aria-label", "Today's Daily Champion board");
      line.appendChild(cup);
    }
    strip.appendChild(line);
    const more = el("div", "dl-strip-more");
    more.hidden = !open;
    const chips = el("div", "dl-chips");
    const chipsMore = el("div", "dl-chips dl-chips-more");
    DAILIES.forEach((d) => {
      const isDone = !!done[d.id];
      const a = el("a", "dl-chip" + (isDone ? " done" : "") + (d.id === currentId ? " current" : ""));
      a.href = d.href;
      a.title = d.name + (isDone ? " — done today" : "");
      a.innerHTML = `<span class="dl-chip-ico" aria-hidden="true">${gameIcon(d.id)}</span><span class="dl-chip-name">${escapeHtml(d.short)}</span>${isDone ? '<span class="dl-chip-tick" aria-label="done">✓</span>' : ""}`;
      if (d.id === currentId) a.setAttribute("aria-current", "page");
      tagNext(a, d.id, currentId, "chips");
      (d.core ? chips : chipsMore).appendChild(a);
    });
    {
      const isDone = !!done[BONUS.id];
      const a = el("a", "dl-chip dl-chip-bonus" + (isDone ? " done" : "") + (BONUS.id === currentId ? " current" : ""));
      a.href = BONUS.href;
      a.title = `Bonus: ${BONUS.name}${isDone ? " — done today" : ` (up to +${BONUS_MAX} on the Champion board)`}`;
      a.innerHTML = `<span class="dl-chip-ico" aria-hidden="true">${gameIcon(BONUS.id)}</span><span class="dl-chip-name">Bonus</span>${isDone ? '<span class="dl-chip-tick" aria-label="done">✓</span>' : ""}`;
      chipsMore.appendChild(a);
    }
    more.appendChild(el("p", "dl-chips-lbl", "The daily five"));
    more.appendChild(chips);
    more.appendChild(el("p", "dl-chips-lbl", "More dailies"));
    more.appendChild(chipsMore);
    more.appendChild(setLine(n));
    if (go.classList.contains("board") === false) {
      const board = el("a", "dl-strip-board", `${TROPHY} Champion board`);
      board.href = BOARD_HREF;
      more.appendChild(board);
    }
    strip.appendChild(more);
    tog.addEventListener("click", () => {
      const isOpen = more.hidden;
      more.hidden = !isOpen;
      strip.classList.toggle("open", isOpen);
      tog.setAttribute("aria-expanded", isOpen ? "true" : "false");
      tog.title = isOpen ? "Hide today's dailies" : "Show all of today's dailies";
      try { localStorage.setItem(STRIP_OPEN_KEY, isOpen ? "1" : "0"); } catch { /* private mode */ }
    });
    if (bigNext) {
      const nx = el("a", "btn primary dl-next", `Next up: ${gameIcon(next.id)} ${escapeHtml(next.short)} →`);
      nx.href = next.href;
      tagNext(nx, next.id, currentId, "next");
      strip.appendChild(nx);
      requestAnimationFrame(() => moveOn(mount, next, currentId));
    } else if (done[currentId] && !next) {
      strip.appendChild(el("p", "dl-alldone", ico("sparkle", "ico-sparkle") + " All of today's dailies done — see where you rank on the champion board."));
    }
    mount.appendChild(strip);
  };
  draw();
  if (!mount._dlListen) {
    mount._dlListen = true;
    document.addEventListener("spindeck:daily-done", () => { if (mount.isConnected) draw(); });
  }
}

/* ---------- combined "Daily Champion" board ---------- */

// Collapse raw rows into one best score per player per game, then normalise each
// game so its top scorer gets 100 and anyone who played gets at least 10.
export function computeCombo({ puzzles = [], dives = [], lobster = [] } = {}) {
  const per = {};   // game -> Map(key -> { score, name, at })
  const names = {}; // key -> { name, at } (most recent name wins)
  const add = (game, devId, name, score, at, rawKey) => {
    const key = rawKey || (devId ? "d:" + devId : "n:" + String(name || "").trim().toLowerCase());
    if (!per[game]) per[game] = new Map();
    const m = per[game];
    const cur = m.get(key);
    // The Lobster Pots bonus can score below zero (a season that loses money),
    // so it keeps its sign; the dailies never go below 0.
    const s = game === BONUS.id ? (+score || 0) : Math.max(0, +score || 0);
    const t = Date.parse(at || "") || 0;
    // Lobster Pots is one go a day with random dice: the first one recorded counts,
    // so a second device isn't a second chance. The puzzles keep the best score.
    if (!cur || (game === BONUS.id ? t < cur.at : s > cur.score)) m.set(key, { score: s, at: t });
    if (!names[key] || t >= names[key].at) names[key] = { name: String(name || "Anon"), at: t };
  };
  puzzles.forEach((r) => { if (BY_ID[r.game]) add(r.game, r.device_id, r.name, r.score, r.created_at); });
  dives.forEach((r) => add("deep-dive", r.device_id, r.name, r.depth, r.created_at));
  // Bonus: Lobster Pots posts the site's device id with each score, so it lands
  // on the same player. Older scores (and the phone app's) only have `player`, a
  // tag of the game's own id: fold those into a web player with the same name.
  lobster.forEach((r) => add(BONUS.id, r.site_id, r.name, r.score, r.created_at, r.site_id || !r.player ? "" : "p:" + r.player));
  const lob = per[BONUS.id];
  if (lob) {
    const webKeys = new Set();
    Object.entries(per).forEach(([g, m]) => { if (g !== BONUS.id) m.forEach((_, k) => webKeys.add(k)); });
    const byName = {};
    webKeys.forEach((k) => { const nm = ((names[k] && names[k].name) || "").trim().toLowerCase(); if (nm) byName[nm] = byName[nm] || k; });
    [...lob.entries()].forEach(([k, v]) => {
      if (webKeys.has(k)) return;
      const nm = ((names[k] && names[k].name) || "").trim().toLowerCase();
      const target = nm && byName[nm];
      if (target && target !== k) {
        lob.delete(k);
        const cur = lob.get(target);
        if (!cur || v.at < cur.at) lob.set(target, v);
      }
    });
  }

  const players = new Map();
  Object.entries(per).forEach(([game, m]) => {
    let top = 0; m.forEach((v) => { if (v.score > top) top = v.score; });
    const bonus = game === BONUS.id;
    // The bonus is scored from the day's lowest catch (or 0) up to the best, so
    // the best catch gets the full bonus even on a day when everyone lost money.
    let lo = 0;
    if (bonus) { top = -Infinity; m.forEach((v) => { if (v.score > top) top = v.score; if (v.score < lo) lo = v.score; }); }
    m.forEach((v, key) => {
      const k = bonus ? (top > lo ? (v.score - lo) / (top - lo) : 1) : top > 0 ? v.score / top : 0;
      // A daily: 10 for playing + up to 90. The bonus: 5 + up to 45 (max BONUS_MAX).
      const pts = bonus ? Math.round(5 + (BONUS_MAX - 5) * k) : Math.round(10 + 90 * k);
      if (!players.has(key)) players.set(key, { key, name: (names[key] && names[key].name) || "Anon", total: 0, games: {}, raw: {}, played: 0 });
      const p = players.get(key);
      p.games[game] = pts; p.raw[game] = v.score; p.total += pts; if (!bonus) p.played += 1;
    });
  });
  return [...players.values()].sort((a, b) => b.total - a.total || b.played - a.played || a.name.localeCompare(b.name));
}

// Render the combined board into `mount`. Resolves with { rows, me } (me = this
// device's entry or null) so pages can sync "done" ticks from the server too.
// The /daily/ leaderboards: "Today" (the Daily Champion) and "This week" (the
// weekly league), as two tabs. Returns today's rows so the page can sync ticks.
const BOARD_TAB_KEY = "spindeck.dlBoardTab";
// With `only` (a Map of board key → name, from a class roster) it draws the same
// two boards for just those players: the class leaderboard.
// `group` names the filtered group in the board's wording ("class" or "league").
export async function renderComboBoard(mount, { limit = 50, only = null, idPrefix = "dl", tabKey = BOARD_TAB_KEY, label = "", group = "class" } = {}) {
  if (!mount) return { rows: [], me: null };
  if (!supaEnabled) { mount.hidden = true; return { rows: [], me: null }; }
  mount.hidden = false;
  mount.innerHTML = "";
  const tabs = el("div", "dl-btabs");
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Champion boards");
  const panels = {}, buttons = {};
  [["today", `${TROPHY} Today`], ["week", `${ico("calendar")} This week`]].forEach(([id, label]) => {
    const b = el("button", "dl-btab", label);
    b.type = "button";
    b.id = `${idPrefix}Tab-${id}`;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", `${idPrefix}Panel-${id}`);
    const pnl = el("div", "dl-bpanel");
    pnl.id = `${idPrefix}Panel-${id}`;
    pnl.setAttribute("role", "tabpanel");
    pnl.setAttribute("aria-labelledby", b.id);
    buttons[id] = b; panels[id] = pnl;
    tabs.appendChild(b);
  });
  mount.append(tabs, panels.today, panels.week);
  let weekLoaded = false;
  const show = (id) => {
    Object.keys(buttons).forEach((k) => {
      const on = k === id;
      buttons[k].setAttribute("aria-selected", on ? "true" : "false");
      buttons[k].tabIndex = on ? 0 : -1;
      panels[k].hidden = !on;
    });
    if (id === "week" && !weekLoaded) { weekLoaded = true; renderWeekBoard(panels.week, { limit, only, label, group }).catch(() => {}); }
    try { localStorage.setItem(tabKey, id); } catch { /* private mode */ }
  };
  Object.keys(buttons).forEach((k) => buttons[k].addEventListener("click", () => show(k)));
  tabs.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const next = buttons.today.getAttribute("aria-selected") === "true" ? "week" : "today";
    show(next); buttons[next].focus(); e.preventDefault();
  });
  let saved = "today";
  try { if (localStorage.getItem(tabKey) === "week") saved = "week"; } catch { /* private mode */ }
  show(saved);
  return renderTodayBoard(panels.today, only ? { limit, only, group, title: `${TROPHY} ${escapeHtml(label || "Class")} — today` } : { limit });
}

// Keep only a class's players, under the names they joined the class with.
const onlyClass = (rows, only) => (only ? rows.filter((r) => only.has(r.key)).map((r) => ({ ...r, name: only.get(r.key) || r.name })) : rows);

async function renderTodayBoard(mount, { limit = 50, title = `${TROPHY} Daily Champion — today`, only = null, group = "class" } = {}) {
  mount.innerHTML = "";
  const box = el("div", "lb dl-combo");
  box.appendChild(el("p", "lb-ttl", title));
  box.appendChild(el("p", "muted dl-combo-sub", "Up to 100 points for each daily."));
  const summary = el("p", "dl-combo-me"); summary.hidden = true;
  const list = el("div", "lb-list dl-combo-list");
  list.appendChild(el("p", "muted lb-empty", "Loading…"));
  box.append(summary, list);
  mount.appendChild(box);

  const rows = onlyClass(computeCombo(await dailyComboRows(dayNumber())), only);
  const meKey = "d:" + myDeviceId();
  const meIdx = rows.findIndex((r) => r.key === meKey);
  const me = meIdx >= 0 ? rows[meIdx] : null;
  list.innerHTML = "";
  if (only) box.querySelector(".dl-combo-sub").textContent = `${rows.length} of ${only.size} in the ${group} ${rows.length === 1 ? "has" : "have"} played today.`;
  if (!rows.length) { list.appendChild(el("p", "muted lb-empty", only ? `No one in the ${group} has played today's dailies yet. Be the first!` : "Today's board is open. Play any daily to get on it.")); return { rows, me }; }
  if (me) {
    summary.hidden = false;
    const left = DAILIES.length - me.played;
    summary.innerHTML = `You're <b>#${meIdx + 1}</b>${only ? ` of ${rows.length}` : ifCrowd(rows.length, (n) => ` of ${n}`)} with <b>${me.total}</b> pts from ${me.played} ${me.played === 1 ? "daily" : "dailies"}${me.games[BONUS.id] != null ? ` + ${BONUS.icon} bonus` : ""}${left > 0 ? ` — ${left} more to play today.` : " — all done!"}`;
  }
  rows.slice(0, limit).forEach((r, i) => {
    const row = el("div", "lb-row dl-combo-row" + (r.key === meKey ? " me" : ""));
    const dots = [...DAILIES, BONUS].filter((d) => r.games[d.id] != null)
      .map((d) => `<span class="dl-dot on" title="${escapeHtml(d.short)}: ${r.games[d.id]} pts">${d.icon}</span>`).join("");
    row.innerHTML = `<span class="lb-rank">${i + 1}.</span><span class="lb-name" ${friendTag(r.key)}>${escapeHtml(r.name)}</span><span class="dl-dots">${dots}</span><span class="lb-score">${r.total}</span>`;
    list.appendChild(row);
  });
  if (!only) nameFriends(list).catch(() => {});
  shortList(box, list, Math.min(rows.length, limit));
  const mine = list.querySelector(".me");
  if (mine) requestAnimationFrame(() => { if (list.scrollHeight > list.clientHeight + 2) list.scrollTop += mine.getBoundingClientRect().top - list.getBoundingClientRect().top - (list.clientHeight - mine.offsetHeight) / 2; });
  return { rows, me };
}

// A compact "Daily Champion" card for a daily's results screen: where you stand
// on today's combined board, the top three, and links to the full board and the
// next daily. Call it after the score has posted so it counts.
export async function renderChampionMini(mount, { currentId } = {}) {
  if (!mount) return;
  if (!supaEnabled) { mount.hidden = true; return; }
  mount.hidden = false;
  mount.innerHTML = "";
  const box = el("div", "dl-champ");
  box.appendChild(el("p", "dl-champ-ttl", `${TROPHY} Daily Champion · today`));
  const meLine = el("p", "dl-champ-me", "Counting today's dailies…");
  const list = el("ol", "dl-champ-list");
  const foot = el("div", "dl-champ-foot");
  box.append(meLine, list, foot);
  mount.appendChild(box);
  const done = dailyDone();
  const next = nextDaily(currentId, done);
  if (next) { const a = el("a", "btn primary dl-champ-next", `Next: ${gameIcon(next.id)} ${escapeHtml(next.short)} →`); a.href = next.href; foot.appendChild(a); }
  const full = el("a", "btn ghost dl-champ-full", "Full board →"); full.href = BOARD_HREF; foot.appendChild(full);
  let rows = [];
  try { rows = computeCombo(await dailyComboRows(dayNumber())); } catch { meLine.textContent = "Couldn't load today's board. Check your connection."; return; }
  const meKey = "d:" + myDeviceId();
  const idx = rows.findIndex((r) => r.key === meKey);
  const me = idx >= 0 ? rows[idx] : null;
  if (me) {
    const left = DAILIES.length - me.played;
    meLine.innerHTML = `You're <b>#${idx + 1}</b>${ifCrowd(rows.length, (n) => ` of ${n}`)} with <b>${fmtPts(me.total)}</b> pts from ${me.played} of ${DAILIES.length} dailies.`
      + (left > 0 ? ` Each daily you add is worth up to 100 more.` : " Every daily done!");
    // How many places the next daily could lift you (each is worth up to 100).
    const reach = next && idx > 0 ? rows.slice(0, idx).filter((r) => r.total < me.total + 100).length : 0;
    if (reach > 0) meLine.innerHTML += ` <span class="dl-champ-climb">Play ${escapeHtml(next.short)} to climb up to ${reach} place${reach === 1 ? "" : "s"}.</span>`;
  } else {
    meLine.textContent = rows.length ? `${ifCrowd(rows.length, (n) => `${n} players on today's board. `)}Your score is on its way.` : "Be the first on today's board.";
  }
  const shown = rows.slice(0, 3);
  if (me && idx >= 3) shown.push(me);
  classLine(box, rows, meKey).catch(() => {});
  if (currentId !== "deep-dive") { const at = el("div", "dl-champ-leagues"); box.insertBefore(at, foot); renderLeagueLines(at, rows).catch(() => {}); } // (Deep Dive has its own, by its board)
  shown.forEach((r) => {
    const i = rows.indexOf(r);
    const li = el("li", "dl-champ-row" + (r === me ? " me" : ""));
    li.innerHTML = `<span class="dl-champ-rank">${i < 3 ? medal(i + 1) : "#" + (i + 1)}</span><span class="dl-champ-name" ${friendTag(r.key)}>${escapeHtml(r.name)}</span><span class="dl-champ-pts">${fmtPts(r.total)}</span>`;
    list.appendChild(li);
  });
  nameFriends(list).catch(() => {});
}

// "In 7B: you're #3 of 12 today" under the Champion card, for players in a class.
async function classLine(box, rows, meKey) {
  const cls = myClass();
  if (!cls) return;
  const roster = await classRoster(cls.code);
  if (!roster) return;
  const only = new Map(roster.map((m) => ["d:" + m.device_id, m.name]));
  const mine = onlyClass(rows, only);
  const idx = mine.findIndex((r) => r.key === meKey);
  const p = el("p", "dl-champ-class");
  const link = `<a href="/class-leaderboard/">${escapeHtml(cls.name)} board →</a>`;
  p.innerHTML = idx >= 0
    ? `${ico("crowd")} In <b>${escapeHtml(cls.name)}</b> you're <b>#${idx + 1}</b> of ${mine.length} today. ${link}`
    : `${ico("crowd")} ${mine.length} of ${only.size} in <b>${escapeHtml(cls.name)}</b> have played today. ${link}`;
  box.insertBefore(p, box.querySelector(".dl-champ-list"));
}

// "In The Smiths you're #2 of 5 today", one line per friend league (up to three):
// points from all of today's dailies, as on the league's own page. Goes on a
// daily's results once the score has posted; replaces its own earlier lines.
export async function renderLeagueLines(parent, rows = null) {
  const mine = myLeagues().slice(0, 3);
  if (!mine.length || !parent) return;
  const all = rows || computeCombo(await dailyComboRows(dayNumber())), me = myDeviceId();
  const lines = await Promise.all(mine.map(async (l) => {
    const roster = await leagueRoster(l.code, { fresh: true });
    if (!roster) return null;
    if (!roster.some((m) => m.device_id === me)) { forgetLeague(l.code); return null; }
    const st = onlyClass(all, rosterMap(roster)), idx = st.findIndex((r) => r.key === "d:" + me), waiting = roster.length - st.length;
    const link = `<a href="${leagueUrl(l.code)}">League →</a>`;
    return el("p", "dd-leagueline", idx >= 0
      ? `In <b>${escapeHtml(l.name)}</b> you're <b>#${idx + 1}</b> of ${st.length} today with ${fmtPts(st[idx].total)} pts${waiting > 0 ? ` (${waiting} still to play)` : ""}. ${link}`
      : `${st.length} in <b>${escapeHtml(l.name)}</b> ${st.length === 1 ? "has" : "have"} played today. ${link}`);
  }));
  parent.querySelectorAll(":scope > .dd-leagueline").forEach((x) => x.remove());
  lines.filter(Boolean).forEach((p) => parent.appendChild(p));
}

/* ---------- weekly league ---------- */

// Monday (UTC) of the week holding puzzle day `d`. Day 1 (1 Jan 2026) was a Thursday.
export const weekStartDay = (d = dayNumber()) => d - ((d + 2) % 7);
const dayDate = (n) => new Date(Date.UTC(2026, 0, 1) + (n - 1) * 86400000);
const fmtDay = (n) => dayDate(n).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const fmtPts = (n) => Math.round(n).toLocaleString("en-GB");

// Add up each day's Champion points into one total per player for days
// fromDay..toDay. Each day is scored on its own, exactly as the Today board.
export function computeWeek(byDay, fromDay, toDay) {
  const players = new Map();
  for (let n = fromDay; n <= toDay; n++) {
    if (!byDay || !byDay[n]) continue;
    computeCombo(byDay[n]).forEach((r) => {
      if (!players.has(r.key)) players.set(r.key, { key: r.key, name: r.name, total: 0, days: {}, nDays: 0, played: 0 });
      const p = players.get(r.key);
      p.name = r.name; p.total += r.total; p.days[n] = r.total; p.nDays += 1; p.played += r.played;
    });
  }
  return [...players.values()].sort((a, b) => b.total - a.total || b.nDays - a.nDays || a.name.localeCompare(b.name));
}

async function renderWeekBoard(mount, { limit = 50, only = null, label = "", group = "class" } = {}) {
  const today = dayNumber();
  const mon = weekStartDay(today);
  const left = mon + 6 - today;
  mount.innerHTML = "";
  const box = el("div", "lb dl-combo dl-week");
  box.appendChild(el("p", "lb-ttl", only ? `${ico("calendar")} ${escapeHtml(label || "Class")} — week of ${fmtDay(mon)}` : `${ico("calendar")} Weekly Champion — week of ${fmtDay(mon)}`));
  box.appendChild(el("p", "muted dl-combo-sub", left > 0 ? `Every day adds up. ${left} more ${left === 1 ? "day" : "days"} to go.` : "Every day adds up. Today is the last day."));
  const summary = el("p", "dl-combo-me"); summary.hidden = true;
  const list = el("div", "lb-list dl-combo-list");
  list.appendChild(el("p", "muted lb-empty", "Loading…"));
  const podium = el("p", "dl-week-last"); podium.hidden = true;
  const lastFull = el("details", "dl-week-lastfull"); lastFull.hidden = true;
  box.append(summary, list, podium, lastFull);
  mount.appendChild(box);

  const byDay = await dailyComboRowsRange(mon - 7, today);
  const rows = onlyClass(computeWeek(byDay, mon, today), only);
  const last = onlyClass(computeWeek(byDay, mon - 7, mon - 1), only);
  const meKey = "d:" + myDeviceId();
  const meIdx = rows.findIndex((r) => r.key === meKey);
  list.innerHTML = "";
  if (meIdx >= 0) {
    const me = rows[meIdx];
    summary.hidden = false;
    summary.innerHTML = `You're <b>#${meIdx + 1}</b>${only ? ` of ${rows.length}` : ifCrowd(rows.length, (n) => ` of ${n}`)} this week with <b>${fmtPts(me.total)}</b> pts over ${me.nDays} ${me.nDays === 1 ? "day" : "days"}${me.days[today] == null ? " — play today's dailies to add more." : "."}`;
  } else if (rows.length) {
    summary.hidden = false;
    summary.textContent = "Play any of today's dailies to join this week's league.";
  }
  if (!rows.length) list.appendChild(el("p", "muted lb-empty", only ? `No one in the ${group} has played this week yet. Play today's dailies to start the ${group === "class" ? "class league" : "week"}!` : "No scores yet this week — play today's dailies to start the league!"));
  const weekRow = (r, i, days) => {
    const row = el("div", "lb-row dl-combo-row" + (r.key === meKey ? " me" : ""));
    const cells = days.map((n, j) => {
      const pts = r.days[n];
      const lvl = pts == null ? "" : pts >= 600 ? " l3" : pts >= 300 ? " l2" : " l1";
      const cls = "dl-wkd" + lvl + (n > today ? " future" : "") + (n === today ? " today" : "");
      const tip = `${WEEKDAYS[j]} ${fmtDay(n).replace(/^\w+ /, "")}: ${pts == null ? (n > today ? "to come" : "not played") : fmtPts(pts) + " pts"}`;
      return `<span class="${cls}" title="${tip}">${WEEKDAYS[j][0]}</span>`;
    }).join("");
    row.innerHTML = `<span class="lb-rank">${i + 1}.</span><span class="lb-name" ${friendTag(r.key)}>${escapeHtml(r.name)}</span><span class="dl-wk" aria-label="${r.nDays} of 7 days played">${cells}</span><span class="lb-score">${fmtPts(r.total)}</span>`;
    return row;
  };
  const days = Array.from({ length: 7 }, (_, i) => mon + i);
  rows.slice(0, limit).forEach((r, i) => list.appendChild(weekRow(r, i, days)));
  if (last.length) {
    podium.hidden = false;
    const medals = [1, 2, 3].map(medal);
    podium.innerHTML = `<b>Last week's champions:</b> ` + last.slice(0, 3).map((r, i) => `${medals[i]} <span ${friendTag(r.key)}>${escapeHtml(r.name)}</span> <span class="muted">${fmtPts(r.total)}</span>`).join(" · ");
    // The whole of last week's final table, folded away (handy on a Monday,
    // when this week's league has only just started).
    lastFull.hidden = false;
    const lastMe = last.findIndex((r) => r.key === meKey);
    lastFull.appendChild(el("summary", "", `Last week's final table${only ? ` (${last.length} ${last.length === 1 ? "player" : "players"})` : ifCrowd(last.length, (n) => ` (${n} players)`)}${lastMe >= 0 ? ` · you were #${lastMe + 1}` : ""}`));
    const lastList = el("div", "lb-list dl-combo-list");
    const lastDays = Array.from({ length: 7 }, (_, i) => mon - 7 + i);
    last.slice(0, limit).forEach((r, i) => lastList.appendChild(weekRow(r, i, lastDays)));
    lastFull.appendChild(lastList);
  }
  if (!only) nameFriends(box).catch(() => {});
  return { rows, last };
}

// Ask the server which of today's dailies this device has played and fold them
// into the local "done" record (catches the Lobster Pots bonus, which posts from its own app).
export function syncDoneFromBoard(me) {
  if (!me) return;
  Object.keys(me.games || {}).forEach((id) => { if (!dailyDone()[id]) markDailyDone(id, (me.raw && me.raw[id]) || 0); });
}
