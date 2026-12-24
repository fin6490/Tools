// shoal.js — Shoal: the hivemind game with numbers as the theme, and Deep Dive
// turned upside down. The same game: seven "name one of these" prompts (numbers
// in films, places, history and sport, plus two maths prompts), 25 seconds each,
// any valid answer scores, try again if it isn't recognised, and a chain of
// scoring answers builds a multiplier. The difference is that the MOST COMMON
// answer wins: the answer most people would give scores 1,000 fish, while the
// obscure ones barely score. It deals from Deep Dive's tiered answer banks
// (deepdive.js, divebank.js) and flips the points. The daily is the same for
// everyone, ramps from easy to hard, never shares a prompt with today's Deep
// Dive, and posts to the puzzle board.
import { el, escapeHtml, mathHtml } from "./quizkit.js?v=20261224c";
import { getState, save } from "./storage.js?v=20261224c";
import * as sound from "./sound.js?v=20261224c";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261224c";
import { puzzleDayPicks, myDeviceId, gradeDiveAnswer, logDiveAnswer, diveStats } from "./supa.js?v=20261224c";
import { renderDailyStrip, markDailyDone, renderDailyTeaser, dayNumber } from "./dailies.js?v=20261224c";
import { mathKeyboard } from "./mathkeyboard.js?v=20261224c";
import { DIVE_CORE } from "./deepdive.js?v=20261224c";
import { ico, badge, lockedBadge } from "./art.js?v=20261224c";
import { REEF_FISH, DS, reefHtml, raysHtml, causticsHtml, reefHeroHtml } from "./deepsea-art.js?v=20261224c";
import { pictureButton } from "./resultpic.js?v=20261224c";
const FISHI = ico("fish", "ico-fish"), FLAMEI = ico("flame", "ico-flame");
import { createSeaScene, seaStage, ladderHtml, nextKeys } from "./seascene.js?v=20261224c";
import { track, shareLink } from "./track.js?v=20261224c";
import { renderYesterday } from "./yesterday.js?v=20261224c";
import { renderReminder } from "./remind.js?v=20261224c";

const { hasList, listsFor, listsIn, whenLists, ALL_FACTORIES, factoriesForDay, diveDailyFactories, GK_DAY, pickSlots, gkPlanForDay, withFestive, FEST_SHOAL, isFestiveDay, topicsOf, pkOf, canonAnswer, chainMult, mulberry32, shuffleR, normA, N_PROMPTS, SECS } = DIVE_CORE;
const GAME = "shoal";

// Points by Deep Dive's rarity tier (0 = the answer most people give). Flipped:
// the commonest answers score most. The colour class runs the other way too, so
// the best result always wears the brightest badge.
const TIERS = [
  { name: "Hivemind", pts: 100, cls: "t5" },
  { name: "Big shoal", pts: 80, cls: "t4" },
  { name: "Shoal", pts: 60, cls: "t3" },
  { name: "School", pts: 40, cls: "t2" },
  { name: "Stray", pts: 20, cls: "t1" },
  { name: "Lone fish", pts: 5, cls: "t0" },
];
// Fish per point. From day 354 (20 Dec 2026) Shoal uses Deep Dive's ×10 scale
// (a Hivemind answer is 1,000 fish, as Sunken treasure is 1,000 m); earlier
// days stay ×1 so each day's leaderboard compares like with like.
const scaleFor = (day) => (day >= 354 ? 10 : 1);
const fmt = (n) => Math.round(n).toLocaleString("en-GB");
// Seven Hivemind answers in an unbroken chain (in points, before the scale).
const MAXFISH = Array.from({ length: N_PROMPTS }, (_, i) => Math.round(100 * chainMult(i + 1))).reduce((a, b) => a + b, 0);
// Shoal sizes (in points), spaced so a typical daily (about 6,500 fish) makes a
// Shoal, mid-table; a Hivemind needs nearly every answer spot on and chained.
const SIZES = [
  { n: 0, name: "Lone fish" }, { n: 200, name: "Small school" }, { n: 400, name: "School" },
  { n: 550, name: "Shoal" }, { n: 700, name: "Big shoal" }, { n: 820, name: "Bait ball" }, { n: 920, name: "Hivemind" },
];
const sizeAt = (name) => SIZES.find((z) => z.name === name).n;
const sizeFor = (n, scale = 1) => SIZES.reduce((z, x) => (n / scale >= x.n ? x : z), SIZES[0]);
const fishEmoji = (t) => (t < 0 ? "🫧" : t <= 1 ? "🐟" : t <= 3 ? "🐠" : "🦐");

// A little fish, shaded and tinted by `color` (faces left).
const FISH = REEF_FISH;
// A school of fish in a loose arrowhead; `n` fish, positions as % of the box.
function schoolHtml(n, cls = "") {
  const out = [];
  for (let i = 0; i < n; i++) {
    const col = Math.floor(Math.sqrt(i * 2.2)), row = i - Math.round(col * col / 2.2);
    const x = 14 + col * 10 + ((i * 37) % 7) - 3, y = 50 + (row - col / 2) * 13 + ((i * 53) % 5) - 2;
    out.push(`<span class="sh-fish ${cls}" style="left:${Math.min(88, x).toFixed(1)}%;top:${Math.max(6, Math.min(84, y)).toFixed(1)}%;--d:${(i * 0.07).toFixed(2)}s;--h:${(i * 23) % 40}">${FISH}</span>`);
  }
  return out.join("");
}

/* ---------- dealing the prompts ---------- */
// Every open Deep Dive prompt except "Make N", where the commonest answer is
// just typing N itself.
const poolOf = (factories) => factories.filter((f) => (f.cat === "know" || f.cat === "num") && !/^Make /.test(f.make(mulberry32(1)).text));
const POOL = poolOf(ALL_FACTORIES);
// A daily deals from the bank as it stood that day (new prompts join on day 354).
const poolMemo = new Map();
const poolForDay = (day) => { const fs = factoriesForDay(day); if (!poolMemo.has(fs)) poolMemo.set(fs, poolOf(fs)); return poolMemo.get(fs); };
// Shoal never repeats one of the prompts in today's Deep Dive daily, so the two
// dailies always feel different.
const EPOCH = 350; // the first day of this version; the no-repeat chain starts here
function dealDay(day, recent) {
  const rng = mulberry32((0x5a0a1 + day * 7919) >>> 0);
  const skip = new Set([...diveDailyFactories(day), ...recent]);
  const pool = shuffleR(rng, poolForDay(day).filter((f) => !skip.has(f)));
  return { rng, chosen: pool.slice(0, N_PROMPTS) };
}
const chosenMemo = new Map();
function chosenFor(day) {
  if (day <= EPOCH) return dealDay(day, []).chosen;
  for (let d = EPOCH; d <= day; d++) {
    if (chosenMemo.has(d)) continue;
    chosenMemo.set(d, dealDay(d, [...(chosenMemo.get(d - 1) || []), ...(chosenMemo.get(d - 2) || [])]).chosen);
  }
  return chosenMemo.get(day);
}
// From SHOAL_GK_DAY the daily is the general-knowledge line-up: two easy, two
// medium and one hard prompt plus an easy and a medium maths one, rotating
// least-recently-used and never sharing a prompt with that day's Deep Dive.
// "Make N" is left out (the commonest answer is just N).
const SHOAL_GK_DAY = Math.max(GK_DAY, 356);
const MAKE = new Set(ALL_FACTORIES.filter((f) => { try { return /^Make /.test(f.make(mulberry32(1)).text); } catch { return false; } }));
const gkMemo = new Map(), gkLast = new Map();
let gkUpTo = SHOAL_GK_DAY - 1;
function gkChosenFor(day) {
  while (gkUpTo < day) {
    const d = ++gkUpTo, plan = pickSlots(mulberry32((0x5a0a1 + d * 7919) >>> 0), d, gkLast, new Set([...gkPlanForDay(d), ...MAKE]));
    plan.forEach((f) => gkLast.set(f, d));
    gkMemo.set(d, plan);
  }
  return gkMemo.get(day) || [];
}
// On the festive days a couple of Christmas or New Year prompts take the place
// of general-knowledge ones (the rotation underneath carries on as before).
const shoalDayPlan = (day) => withFestive(gkChosenFor(day), FEST_SHOAL.get(day));
// For Pass the phone, which keeps off the coming days' daily prompts.
export const shoalPlanFor = (day) => (day >= SHOAL_GK_DAY ? shoalDayPlan(day) : []);
function dailyPrompts(day) {
  if (day >= SHOAL_GK_DAY) { const rng = mulberry32((0x5b0b2 + day * 7919) >>> 0); return shoalDayPlan(day).map((f) => f.make(rng)); }
  const recent = day > EPOCH ? [...chosenFor(day - 1), ...(day - 2 >= EPOCH ? chosenFor(day - 2) : [])] : [];
  const { rng, chosen } = dealDay(day, recent);
  return chosen.map((f) => f.make(rng));
}
function randomPrompts() {
  const rng = mulberry32((Math.floor(Math.random() * 2 ** 32) >>> 0) || 1);
  return pickSlots(rng, null, null, MAKE).map((f) => f.make(rng));
}

// The answers most people would give to a prompt: its tier-0 bank (or the next
// tier down if that's empty). Number prompts have no bank, so try the numbers.
const pretty = (s) => { s = String(s).trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
function commonOf(p, max = 3) {
  if (p._common) return p._common.slice(0, max);
  let res = [];
  for (const t of [0, 1, 2]) {
    const out = [];
    if (p.tiers) {
      const seen = [];
      String(p.tiers[t] || "").split(",").map((w) => w.trim()).filter(Boolean).forEach((w) => {
        const toks = (p.norm || normA)(w).split(" ").map((x) => (x.length >= 4 && /[^su]s$/.test(x) ? x.slice(0, -1) : x));
        // Skip aliases of an answer already listed ("isaac newton" after "newton").
        if (seen.some((s) => s.every((x) => toks.includes(x)) || toks.every((x) => s.includes(x)))) return;
        seen.push(toks); out.push(pretty(w));
      });
    } else {
      for (let n = 0; n <= 1100 && out.length < 4; n++) { try { if (p.score(String(n)) === t) out.push(String(n)); } catch {} }
      ["3, 4, 5", "6, 8, 10", "5, 12, 13"].forEach((c) => { try { if (out.length < 4 && p.score(c) === t) out.push(c); } catch {} });
    }
    if (out.length) { res = out; p._commonT = t; break; }
  }
  if (hasList(p)) p._common = res;
  return res.slice(0, max);
}

/* ---------- the crowd decides ----------
   Every accepted answer is saved anonymously, as in Deep Dive, but under
   Shoal's own prompt keys: Deep Dive players chase rare answers, so their split
   isn't what most people say. Once a prompt has CROWD_MIN answers, your score
   comes from how many players gave the same answer, measured against the
   favourite: the favourite is a Hivemind answer, half as popular is a Big
   shoal, and so on down to a Lone fish for an answer nobody else gave. Until
   then the hand-made tiers stand in. */
const CROWD_MIN = 30;
const shoalKey = (p) => "s" + pkOf(p.text);
function crowdTier(st, ans) {
  if (!st || !(st.total >= CROWD_MIN) || !ans) return null;
  const top = st.top || [], peak = top.length ? +top[0][2] || 0 : 0;
  const row = top.find((r) => r[0] === ans), n = row ? +row[2] || 0 : 0;
  if (!n || !peak) return 5;
  if (n >= peak) return 0;
  const r = n / peak;
  return r >= 0.5 ? 1 : r >= 0.25 ? 2 : r >= 0.1 ? 3 : 4;
}
// The crowd's favourites, once there are enough answers; null until then.
function crowdTop(st, max) {
  if (!st || !(st.total >= CROWD_MIN)) return null;
  const top = (st.top || []).slice(0, max).map((r) => String(r[1] || r[0]));
  return top.length ? top : null;
}
// An answer that isn't on the list but the checker accepts was clearly not the
// obvious one, so until the crowd says otherwise it scores no better than School.
const JUDGED_BEST = 3;
// Some number prompts have nothing in the top tier, so the best answer on the
// list would cap at Big shoal: shift them up so the commonest answers are a Hivemind.
const listTier = (p, t) => { commonOf(p); return Math.max(0, t - (p._commonT || 0)); };

/* ---------- real answers ---------- */
// Each daily answer is posted as a number so the results can show how today's
// players really answered: (tier + 1) × 100000 + key, or 9 for a miss. The key
// is a 5-digit hash of the bank entry matched (aliases are merged for display),
// a whole number itself for number prompts, or 99999 for anything else. Older
// posts stored just the tier (one digit) and carry no key.
const KEY_OTHER = 99999;
const fnv = (str) => { let h = 0x811c9dc5; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
const wordKey = (w) => fnv(normA(w)) % 99991;
const tripleText = (raw) => { const ns = (String(raw).match(/\d+/g) || []).map(Number).sort((a, b) => a - b); return ns.length > 1 ? ns.join(",") : ""; };
function answerKey(p, raw) {
  if (!raw) return KEY_OTHER;
  if (p.match) { const m = p.match(raw); return m && m.word ? wordKey(m.word) : KEY_OTHER; }
  const t = String(raw).trim();
  if (/^\d+$/.test(t)) return +t < 99991 ? +t : KEY_OTHER;
  const tri = tripleText(t);
  return tri ? wordKey(tri) : KEY_OTHER;
}
const encodePick = (p, r) => (r.tier >= 0 ? (r.tier + 1) * 100000 + answerKey(p, r.as || r.answer) : 9);
function decodePicks(str) {
  return String(str || "").split(",").map((x) => {
    const v = +x;
    if (!x || !Number.isFinite(v)) return null;
    if (v >= 100000) return { tier: Math.floor(v / 100000) - 1, key: v % 100000 };
    return { tier: v === 9 ? -1 : v, key: null };
  });
}
// key → the answer to show, aliases merged ("Isaac Newton" and "Newton" both
// show as the first one listed in the bank).
function keyLabels(p) {
  if (p._labels) return p._labels;
  const map = new Map();
  if (p.tiers) {
    p.tiers.forEach((csv) => {
      const groups = []; // aliases always share a tier, so group within each tier
      String(csv || "").split(",").map((w) => w.trim()).filter(Boolean).forEach((w) => {
        const toks = (p.norm || normA)(w).split(" ").map((x) => (x.length >= 4 && /[^su]s$/.test(x) ? x.slice(0, -1) : x));
        let g = groups.find((gr) => gr.toks.every((x) => toks.includes(x)) || toks.every((x) => gr.toks.includes(x)));
        if (!g) { g = { toks, label: pretty(w) }; groups.push(g); }
        // The matcher reports its number-aware spelling ("oceans 11"), so key on that.
        const k = wordKey(p.norm ? p.norm(w) : w);
        if (!map.has(k)) map.set(k, g.label);
      });
    });
  } else if (/pythagorean/i.test(p.text)) {
    for (let c = 5; c <= 100; c++) for (let a = 3; a < c; a++) { const b = Math.sqrt(c * c - a * a); if (Number.isInteger(b) && b > a) map.set(wordKey(`${a},${b},${c}`), `${a}, ${b}, ${c}`); }
  }
  if (hasList(p)) p._labels = map;
  return map;
}
const labelOf = (p, key) => {
  if (key == null || key === KEY_OTHER) return null;
  const m = keyLabels(p);
  if (m.has(key)) return m.get(key);
  return p.tiers ? null : String(key);
};
// Tally today's posts into, per prompt, [{ label, n }] (most first) and the
// number of players who answered with a recorded key.
function crowdSplit(prompts, rows) {
  return prompts.map((p, i) => {
    const counts = new Map(); let total = 0;
    rows.forEach((r) => {
      const dec = decodePicks(r.picks);
      if (!dec.some((x) => x && x.key != null)) return; // an older post: tiers only
      const d = dec[i];
      if (!d) return;
      total += 1;
      const lbl = d.tier < 0 ? "No answer" : (labelOf(p, d.key) || "Something else");
      counts.set(lbl, (counts.get(lbl) || 0) + 1);
    });
    return { total, top: [...counts.entries()].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n) };
  });
}

// The sea a shoal rises through: from the reef (a lone fish) to the sunlit
// surface (a hivemind), gathering fish on the way. Values are in points.
function shoalScene(scale) {
  const D = (at, x, html, cls = "") => ({ at, x, html, cls });
  const decor = [
    { at: "sky", top: 14, x: 18, html: '<span class="ds-sun"></span>', cls: "sea-still" },
    { at: "sky", top: 56, x: 74, html: DS.sail(), cls: "sea-boat" }, { at: "sky", top: 26, x: 44, html: DS.gull(), cls: "sea-gull" },
    { at: 0, x: 50, off: 24, html: reefHtml(), cls: "sea-still sh-reefwrap" },
    D(130, 22, DS.tangs("gold")), D(230, 76, DS.turtle(), "sea-flip"), D(330, 26, DS.manta()),
    D(430, 74, DS.jelly(), "sh-moon"), D(520, 28, DS.school(9)), D(620, 74, DS.dolphin()),
    D(720, 26, DS.tangs(), "sea-flip"), D(800, 72, DS.school(7), "sea-flip"), D(890, 24, DS.dolphin(), "sea-flip"),
  ];
  return createSeaScene({
    dir: "up", max: MAXFISH, pxPer: 3.2,
    stops: [[0, "#0d4a5e"], [sizeAt("Small school"), "#136a85"], [sizeAt("Shoal"), "#1c8fae"], [sizeAt("Big shoal"), "#3cb4cf"], [sizeAt("Hivemind"), "#86dde6"], [MAXFISH, "#c9f3f7"]],
    marks: SIZES.map((z) => ({ at: z.n, label: z.name, sub: z.n ? fmt(z.n * scale) + " fish" : "" })),
    bands: [
      { at: 560, to: MAXFISH, cls: "ds-rayband sh-rayband", html: raysHtml() },
      { at: 800, to: MAXFISH, cls: "sh-causticband", html: causticsHtml() },
    ],
    decor, actorHtml: `<div class="sea-school">${schoolHtml(1)}</div>`, cls: "sh-sea-scene",
  });
}
// How many fish swim in the school for a score (in points): a lone fish to 28.
const schoolSize = (pts) => 1 + Math.round(Math.min(1, Math.max(0, pts) / MAXFISH) * 27);
function growSchool(scene, pts) {
  const box = scene.actor.querySelector(".sea-school"); if (!box) return;
  const have = box.children.length, want = schoolSize(pts);
  if (want <= have) return;
  const tmp = document.createElement("div"); tmp.innerHTML = schoolHtml(want, "sea-join");
  [...tmp.children].slice(have).forEach((f, i) => { f.style.setProperty("--jd", (i * 0.06).toFixed(2) + "s"); box.appendChild(f); });
}

export const SHOAL_TEST = { listTier, TIERS, MAXFISH, SIZES, SHOAL_GK_DAY, gkChosenFor, crowdTier, crowdTop, CROWD_MIN, JUDGED_BEST, shoalKey, scaleFor, POOL, dailyPrompts, randomPrompts, commonOf, chosenFor, sizeFor, answerKey, encodePick, decodePicks, keyLabels, crowdSplit, wordKey };

// The daily's first question, for the card on Deep Dive's results. Null when it
// can't stand alone (it comes with a picture). An answer typed there is handed
// over in sessionStorage and the game opens on it.
export const FIRST_KEY = "spindeck.shoalFirst";
export function firstPrompt(day) { const p = dailyPrompts(day)[0]; return p && p.text && !p.svg ? p : null; }
function takeFirst(day) {
  try { const v = JSON.parse(sessionStorage.getItem(FIRST_KEY) || "null"); sessionStorage.removeItem(FIRST_KEY); return v && v.day === day && typeof v.a === "string" ? v.a.trim().slice(0, 60) : ""; } catch { return ""; }
}

export function initShoal(root) {
  const panel = root.querySelector(".shoal-panel");
  if (!panel) return;
  const st = () => {
    const s = getState();
    if (!s.shoalgame || typeof s.shoalgame !== "object") s.shoalgame = {};
    const d = s.shoalgame;
    if (typeof d.best !== "number") d.best = 0;
    if (typeof d.daily !== "boolean") d.daily = true;
    if (typeof d.games !== "number") d.games = 0;
    if (typeof d.bestChain !== "number") d.bestChain = 0;
    if (typeof d.streak !== "number") d.streak = 0;
    if (typeof d.lastDaily !== "number") d.lastDaily = 0;
    if (typeof d.dailyDone !== "number") d.dailyDone = 0; // day number of the daily already played (one go a day)
    if (!Array.isArray(d.achievements)) d.achievements = [];
    return d;
  };
  const soundOn = () => getState().soundOn !== false;
  const fx = (fn) => { if (soundOn()) try { fn(); } catch {} };

  const S = scaleFor(dayNumber());
  const reach = (n) => `Reach ${fmt(n * S)} fish`;
  const ACH = [
    { id: "first", icon: badge("fish", "dives"), label: "First swim", desc: "Finish your first game", test: (c) => c.games >= 1 },
    { id: "school", icon: badge("fish2", "depth"), label: "School", desc: reach(sizeAt("School")), test: (c) => c.fish >= sizeAt("School") },
    { id: "shoal", icon: badge("puffer", "depth"), label: "Shoal", desc: reach(sizeAt("Shoal")), test: (c) => c.fish >= sizeAt("Shoal") },
    { id: "bigshoal", icon: badge("wave", "depth"), label: "Big shoal", desc: reach(sizeAt("Big shoal")), test: (c) => c.fish >= sizeAt("Big shoal") },
    { id: "baitball", icon: badge("swirl", "depth"), label: "Bait ball", desc: reach(sizeAt("Bait ball")), test: (c) => c.fish >= sizeAt("Bait ball") },
    { id: "hivemind", icon: badge("crowd", "rare"), label: "Hivemind", desc: reach(sizeAt("Hivemind")), test: (c) => c.fish >= sizeAt("Hivemind") },
    { id: "mindreader", icon: badge("eye", "rare"), label: "Mind reader", desc: "Three Hivemind answers in one game", test: (c) => c.tiers.filter((t) => t === 0).length >= 3 },
    { id: "onemind", icon: badge("gem", "rare"), label: "One mind", desc: "A Hivemind answer on all seven prompts", test: (c) => c.tiers.length === N_PROMPTS && c.tiers.every((t) => t === 0) },
    { id: "sync", icon: badge("flame", "chain"), label: "In sync", desc: "Chain 5 answers in a row", test: (c) => c.chain >= 5 },
    { id: "unbroken", icon: badge("chain", "chain"), label: "Unbroken", desc: "Chain all seven answers", test: (c) => c.chain >= 7 },
    { id: "streak3", icon: badge("calendar", "streak", 3), label: "Three-day streak", desc: "Play the daily Shoal 3 days running", test: (c) => c.streak >= 3 },
    { id: "streak7", icon: badge("calendar", "streak", 7), label: "Weekly regular", desc: "Keep a 7-day daily streak", test: (c) => c.streak >= 7 },
    { id: "regular", icon: badge("lobster", "dives"), label: "Regular", desc: "Finish 10 games", test: (c) => c.games >= 10 },
    { id: "oldsalt", icon: badge("medal", "dives"), label: "Old salt", desc: "Finish 25 games", test: (c) => c.games >= 25 },
  ];

  let game = null, timer = null;
  const stopTimer = () => { if (timer) { clearInterval(timer); timer = null; } };
  const newGame = (daily) => {
    const day = dayNumber();
    const g = { daily, day, scale: scaleFor(day), prompts: daily ? dailyPrompts(day) : randomPrompts(), i: 0, results: [], fish: 0, chain: 0, bestChain: 0, started: 0, stats: {} };
    // Everyone's answers so far, fetched once at the start (this game's own
    // answers are added when they're saved, not to this snapshot).
    g.prompts.forEach((p) => { p.pk = pkOf(p.text); p.spk = shoalKey(p); });
    listsFor(g.prompts);
    g.statsReq = diveStats([...new Set(g.prompts.map((p) => p.spk))]).then((st) => { if (st) g.stats = st; }).catch(() => {});
    return g;
  };
  // What most people say: the crowd's favourites once there are enough answers,
  // the top of the hand-made list until then.
  const mostSaidOf = (g, p, max) => crowdTop(g.stats && g.stats[p.spk], max) || commonOf(p, max);

  /* ---------- lobby ---------- */
  function renderLobby() {
    stopTimer(); game = null;
    const s = st(), today = dayNumber();
    panel.innerHTML = "";
    const card = el("div", "dd-lobby sh-lobby");
    const hero = el("div", "dd-hero");
    hero.innerHTML = `
      ${reefHeroHtml(schoolHtml(15))}
      <p class="dojo-eyebrow">Numbers &amp; pop culture · the most common answer wins</p>
      <h2 class="dojo-title dd-hero-ttl">Shoal <span class="dojo-title-sub">(maths Noillirk)</span></h2>`;
    card.appendChild(hero);
    card.appendChild(el("p", "dojo-lede", "Seven quick prompts: films, music, places, history and a little maths. Think like the crowd: the answer <b>most people</b> would give scores most."));

    const modeRow = el("div", "dojo-field dojo-field-inline");
    modeRow.appendChild(el("label", "dojo-lbl", "Mode"));
    const seg = el("div", "seg-toggle");
    const mk = (on, label, title) => {
      const b = el("button", "seg" + (s.daily === on ? " is-active" : ""), label); b.title = title;
      b.addEventListener("click", () => { st().daily = on; save(); [...seg.children].forEach((c) => c.classList.toggle("is-active", c === b)); syncDone(); });
      return b;
    };
    seg.append(mk(true, "Daily shoal", "Seven prompts, the same for everyone today"), mk(false, "Random shoal", "Seven fresh prompts every time"));
    modeRow.appendChild(seg);

    const doneNote = el("p", "dd-donenote muted"); doneNote.hidden = true;
    card.appendChild(doneNote);
    const go = el("button", "btn primary dojo-begin sh-go", `${FISHI} Join the shoal`);
    go.addEventListener("click", () => {
      if (go.disabled) return;
      fx(sound.beep);
      game = newGame(st().daily);
      renderIntro(renderPrompt);
    });
    // Play first, on the first screen of a phone; the mode and the other dailies after.
    card.appendChild(go);
    if (s.games || !s.daily) card.appendChild(modeRow);
    { const strip = el("div", "dl-strip-mount"); card.appendChild(strip); renderDailyStrip(strip, GAME); }
    const syncDone = () => {
      const c = st(), done = c.daily && c.dailyDone === today;
      doneNote.hidden = !done;
      if (!done && c.daily && today >= SHOAL_GK_DAY) listsFor(shoalDayPlan(today));
      if (done) {
        const lr = c.lastResult && c.lastResult.day === today ? c.lastResult : null;
        doneNote.textContent = `✓ You've played today's Shoal${lr ? ` — ${fmt(lr.fish)} fish (${sizeFor(lr.fish, lr.scale || 1).name})` : ""}. Play Random to keep practising, or come back tomorrow for a new one.`;
      }
      go.disabled = done;
      go.innerHTML = done ? "✓ Today's Shoal is done" : `${FISHI} Join the shoal`;
    };
    syncDone();
    // The streak, up front: what today's Shoal is worth to it.
    {
      const live = s.lastDaily === today || s.lastDaily === today - 1 ? s.streak || 0 : 0, doneToday = s.lastDaily === today;
      const txt = doneToday ? `${FLAMEI} <b>${live}-day streak.</b> Come back tomorrow to make it ${live + 1}.`
        : live ? `${FLAMEI} <b>${live}-day streak.</b> Play today's Shoal to make it ${live + 1}.`
        : s.games ? `${FLAMEI} Play today's Shoal to start a new streak.` : "";
      if (txt) card.appendChild(el("p", "dd-lobbystreak" + (live && !doneToday ? " at-stake" : ""), txt));
    }
    // Yesterday's daily, with what the shoal said (and what you said).
    if (today - 1 >= SHOAL_GK_DAY) {
      let yp = null;
      try { yp = dailyPrompts(today - 1); } catch { yp = null; }
      if (yp && yp.length) {
        const mine = s.ydAns && s.ydAns.day === today - 1 ? s.ydAns.a : null;
        const list = yp.map((p, i) => ({ p, me: mine ? mine[i] || null : null })).filter(({ p }) => !p.oneShot && !p.noCrowd);
        const ym = el("div", "yd-mount"); card.appendChild(ym);
        renderYesterday(ym, { game: GAME, day: today - 1, label: "shoal", prompts: list.map(({ p }) => ({ text: p.text, pk: shoalKey(p) })), mine: mine ? list.map((x) => x.me) : null });
      }
    }

    const statRow = el("div", "dd-stats");
    const tile = (val, lbl) => `<div class="dd-stat"><span class="dd-stat-val sh-stat-val">${val}</span><span class="dd-stat-lbl">${lbl}</span></div>`;
    statRow.innerHTML = tile(fmt(s.best) + " " + FISHI, "Best shoal") + tile((s.streak || 0) + (s.streak ? " " + FLAMEI : ""), "Day streak") + tile(s.games, "Games");
    card.appendChild(statRow);

    const ach = el("div", "dd-ach");
    ach.appendChild(el("p", "dd-ach-ttl", `Badges · ${s.achievements.filter((id) => ACH.some((a) => a.id === id)).length}/${ACH.length}`));
    const achRow = el("div", "dd-ach-row");
    ACH.forEach((a) => {
      const on = s.achievements.includes(a.id);
      const b = el("div", "dd-badge" + (on ? "" : " locked")); b.title = `${a.label} — ${a.desc}`;
      b.innerHTML = `<span class="dd-badge-ico">${on ? a.icon : lockedBadge()}</span><span class="dd-badge-name">${escapeHtml(a.label)}</span>`;
      achRow.appendChild(b);
    });
    ach.appendChild(achRow);
    card.appendChild(ach);

    const leg = el("div", "dd-legend");
    leg.appendChild(el("p", "dd-legend-ttl", "The more common, the more fish"));
    TIERS.forEach((t) => { const r = el("div", "dd-leg " + t.cls); r.innerHTML = `<span class="dd-leg-name">${t.name}</span><span class="dd-leg-pts">${fmt(t.pts * S)} fish</span>`; leg.appendChild(r); });
    leg.appendChild(el("p", "sh-legnote muted", "Chain scoring answers in a row for up to ×2.2. Not on our list? Then hardly anyone says it, so try a more common answer while the clock runs."));
    card.appendChild(leg);

    const pb = el("div", "sh-board"); card.appendChild(pb);
    renderPuzzleBoard(pb, { game: GAME, day: today, preview: true });

    const flip = el("a", "sh-flip");
    flip.href = "/deep-dive/";
    flip.innerHTML = `<span>${ico("mask", "ico-mask")} Prefer the rare answers? <b>Deep Dive (maths Krillion)</b> is the opposite game</span><span aria-hidden="true">→</span>`;
    card.appendChild(flip);
    panel.appendChild(card);
  }

  /* ---------- the shoal gathers ---------- */
  function renderIntro(then) {
    stopTimer();
    panel.innerHTML = "";
    const sc = el("div", "dd-intro");
    sc.innerHTML = `<div class="sh-sea sh-intro-sea">${raysHtml()}<div class="sh-hero-caustics">${causticsHtml()}</div><div class="sh-hero-reef">${reefHtml(22)}</div><div class="sh-school sh-swimin">${schoolHtml(15)}</div></div>
      <p class="dd-intro-ttl">Join the shoal…</p><p class="muted sh-intro-sub">Give the answer most people would give.</p>`;
    const skip = el("button", "btn ghost dd-skip", "Start ▸");
    sc.appendChild(skip);
    panel.appendChild(sc);
    let went = false;
    const go = () => { if (went) return; went = true; clearTimeout(t); then(); };
    const t = setTimeout(go, 1900);
    skip.addEventListener("click", go);
  }

  /* ---------- a prompt ---------- */
  function renderPrompt() {
    stopTimer();
    if (!listsIn([game.prompts[game.i]])) { whenLists([game.prompts[game.i]], renderPrompt); return; }
    const g = game, p = g.prompts[g.i];
    if (!g.started) g.started = Date.now();
    const pStart = Date.now();
    // One sea per game: the stage stays put between prompts; only the card changes.
    if (!g.scene) { g.scene = shoalScene(g.scale); const s = seaStage(g.scene, "sh-stage"); g.stage = s.stage; g.slot = s.content; }
    if (g.stage.parentNode !== panel) { panel.innerHTML = ""; panel.appendChild(g.stage); }
    g.slot.innerHTML = "";
    // The daily's live board: today's other players' answers, fetched once.
    if (g.daily && !g.crowdReq) {
      const meDev = myDeviceId();
      g.crowdReq = puzzleDayPicks({ game: GAME, day: g.day }).then((rows) => { g.crowd = crowdSplit(g.prompts, rows.filter((r) => r.device_id !== meDev)); }).catch(() => {});
    }
    const wrap = el("div", "dd-dive sh-play");
    wrap.appendChild(el("div", "dojo-toprow", `
      <span class="dojo-set">${g.daily ? "Daily Shoal #" + g.day : "Shoal"}</span>
      <span class="dojo-topbtns">
        ${g.chain >= 2 ? `<span class="dd-chain">${FLAMEI} ×${chainMult(g.chain).toFixed(1)}</span>` : ""}
        <span class="dd-depth sh-count" id="shFish">${fmt(g.fish)} ${FISHI}</span>
        <button class="btn ghost" id="shQuit">End</button>
      </span>`));
    wrap.appendChild(el("p", "dd-count", `Prompt ${g.i + 1} of ${N_PROMPTS} · ${sizeFor(g.fish, g.scale).name}`));
    const bar = el("div", "dd-timer"); const fill = el("div", "dd-timer-fill sh-timer-fill"); bar.appendChild(fill); wrap.appendChild(bar);
    if (p.svg) { const fig = el("div", "dd-figure"); fig.innerHTML = p.svg; wrap.appendChild(fig); }
    wrap.appendChild(el("div", "dd-prompt", mathHtml(p.text)));
    wrap.appendChild(el("p", "sh-nudge muted", "What would most people say?"));

    const form = el("div", "dd-inputrow");
    const input = el("input", "dojo-input dd-input"); input.type = "text"; input.autocomplete = "off"; input.placeholder = "The most common answer…"; input.setAttribute("autocapitalize", "off"); input.spellcheck = false;
    const swim = el("button", "btn primary", "Swim");
    const pass = el("button", "btn ghost", "Pass");
    form.append(input, swim, pass);
    wrap.appendChild(form);
    const pad = mathKeyboard(input, { layout: "full", anchor: form });
    const fb = el("p", "dd-feedback"); wrap.appendChild(fb);
    g.slot.appendChild(wrap);

    panel.querySelector("#shQuit").addEventListener("click", () => { if (confirm("End this game?")) renderLobby(); });
    setTimeout(() => input.focus(), 30);

    let done = false;
    const finish = (res) => {
      if (done) return; done = true; stopTimer();
      g.activeMs = (g.activeMs || 0) + (Date.now() - pStart);
      g.results.push(res); if (res.tier >= 0) g.fish += res.gain || 0;
      fb.className = "dd-feedback"; fb.textContent = "";
      input.disabled = swim.disabled = pass.disabled = true;
      const c = panel.querySelector("#shFish"); if (c) c.innerHTML = fmt(g.fish) + " " + FISHI;
      if (res.tier === 0) { wrap.classList.remove("dd-pulse"); void wrap.offsetWidth; wrap.classList.add("dd-pulse"); }
      // The sea: the school gathers fish and rises, or shivers on a miss.
      if (res.tier >= 0) { g.scene.set(g.fish / g.scale, { pop: `+${fmt(res.gain)} fish`, kind: TIERS[res.tier].cls, big: res.tier === 0 }); growSchool(g.scene, g.fish / g.scale); }
      else g.scene.miss("0 fish");
      form.hidden = true; if (pad) pad.hidden = true;
      const card = revealCard(res);
      wrap.appendChild(card);
      try { card.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch {}
    };
    // After every answer: how it scored, the live board of today's answers on the
    // daily (once three players have answered), then Next.
    const revealCard = (res) => {
      const t = res.tier >= 0 ? TIERS[res.tier] : null;
      const myLabel = t ? (labelOf(p, answerKey(p, res.as || res.answer)) || "Something else") : null;
      let boardHtml = "", rankTxt = "";
      const sp = g.crowd && g.crowd[g.i];
      if (sp) {
        const counts = new Map(sp.top.map((x) => [x.label, x.n]));
        const mineLbl = myLabel || "No answer";
        counts.set(mineLbl, (counts.get(mineLbl) || 0) + 1);
        const total = sp.total + 1;
        if (total >= 3) {
          const list = [...counts.entries()].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n);
          const rankOf = (x) => 1 + list.filter((y) => y.n > x.n).length;
          const shown = list.filter((x) => x.label !== "No answer").slice(0, 3);
          const me = myLabel && list.find((x) => x.label === myLabel);
          if (me && !shown.includes(me)) shown.push(me);
          if (me && myLabel !== "Something else") rankTxt = `#${rankOf(me)} on the board`;
          boardHtml = `<ol class="qf-board">${shown.map((x) => { const pc = Math.round(x.n / total * 100); return `<li class="${x === me ? "me" : ""}"><span class="qf-rank">${rankOf(x)}</span><span class="qf-bar" style="--w:${Math.max(4, pc)}%"><span>${escapeHtml(x.label)}${x === me ? " ←" : ""}</span></span><span class="qf-pc">${pc}%</span></li>`; }).join("")}</ol>`
            + `<p class="qf-note muted">${fmt(total)} answers today, yours included</p>`;
        }
      }
      const card = el("div", "qf-card sh-qf");
      const why = t ? `<b class="dd-${t.cls}">${escapeHtml(t.name)}</b>${rankTxt ? ` <span class="qf-rankt">${rankTxt}</span>` : ""}` : `<b class="qf-miss">${res.why === "pass" ? "Passed" : res.why === "time" ? "Out of time" : "Not this time"}</b>`;
      const gain = t ? `+${fmt(res.gain)} ${FISHI}${res.mult > 1 ? ` <span class="dd-multtag">${FLAMEI}×${res.mult.toFixed(1)}</span>` : ""}` : `0 ${FISHI}`;
      card.innerHTML = `<div class="qf-head"><span class="qf-kicker">${why}</span><span class="qf-gain">${gain}</span></div>`
        + (res.answer ? `<p class="qf-ans">“${escapeHtml(res.answer)}”${res.note ? ` <span class="muted qf-note">${escapeHtml(res.note)}</span>` : ""}</p>` : "")
        + ladderHtml(TIERS, res.tier, [5, 4, 3, 2, 1, 0]) + boardHtml
        + (res.crowd ? `<p class="qf-note muted">Scored by ${fmt(res.crowd)} real answers to this prompt</p>` : res.judged && !res.note ? `<p class="qf-note muted">Not on our list, so we checked it: it counts.</p>` : "");
      if (!boardHtml) {
        const common = mostSaidOf(g, p, 2);
        const hint = res.tier === 0 ? `${FISHI} Spot on: that's what most people say.` : common.length ? `${FISHI} Most people say ${common.map((x) => `<b>${escapeHtml(x)}</b>`).join(" or ")}` : "";
        if (hint) card.appendChild(el("p", "qf-hint", hint));
      }
      const last = g.i + 1 >= N_PROMPTS;
      const next = el("button", "btn primary qf-next", last ? "See your shoal ▸" : "Next prompt ▸");
      card.appendChild(next);
      nextKeys(next, () => { g.i++; if (g.i >= N_PROMPTS) renderResults(); else renderPrompt(); });
      setTimeout(() => { try { next.focus({ preventScroll: true }); } catch {} }, 60);
      return card;
    };
    const shake = () => { input.classList.remove("shake"); void input.offsetWidth; input.classList.add("shake"); input.select(); fx(sound.buzz); };
    // Score an accepted answer: the crowd's verdict once a prompt has enough
    // answers, else the list's tier (or the checker's, capped). Saved for the crowd.
    const scoreWith = (raw, tier0, judged) => {
      // A checked answer counts as what it means ("issocles" is "isosceles").
      let lt = -1; if (judged && judged.as) { try { lt = p.score(judged.as); } catch {} }
      let tier = !judged ? listTier(p, tier0) : lt >= 0 ? listTier(p, lt) : Math.max(tier0, JUDGED_BEST), crowd = 0;
      const cn = canonAnswer(p, (judged && judged.as) || raw), stp = g.stats && g.stats[p.spk];
      const ct = cn ? crowdTier(stp, cn.ans) : null;
      if (ct !== null) { tier = ct; crowd = stp.total; }
      g.chain += 1; if (g.chain > g.bestChain) g.bestChain = g.chain;
      const mult = chainMult(g.chain);
      const gain = Math.round(TIERS[tier].pts * g.scale * mult);
      if (cn) logDiveAnswer({ day: g.day, mode: g.daily ? "daily" : "random", pk: p.spk, ans: cn.ans, disp: cn.disp, tier }).catch(() => {});
      finish({ answer: raw, tier, gain, mult, crowd, judged: !!judged, as: (judged && judged.as) || "", note: judged && cn && normA(cn.disp) !== normA(raw) ? `counted as ${cn.disp}` : "" });
      fx(tier === 0 ? sound.fanfare : sound.beep);
    };
    const nope = (msg) => { fb.className = "dd-feedback bad"; fb.textContent = msg; shake(); };
    const tried = new Set(); let checks = 0, grading = false, pauseAt = 0, pausedMs = 0;
    const submit = () => {
      if (done || grading) return;
      const raw = input.value.trim(); if (!raw) { input.focus(); return; }
      const tier = p.score(raw);
      if (tier === -2) { nope("Not a valid answer — try another."); return; }
      if (tier < 0) {
        // Not on our list. No list holds every right answer, so check it (the
        // clock stops while we do): a few checks per prompt, never the same twice.
        if (p.tiers && p.tiers.length) {
          const cn = canonAnswer(p, raw), key = cn ? cn.ans : normA(raw);
          if (tried.has(key)) { nope("Already checked: that one doesn't count. Try a more common answer."); return; }
          if (checks >= 3) { nope("Hardly anyone says that (or it isn't right). Try a more common answer."); return; }
          tried.add(key); checks++; grading = true; pauseAt = Date.now();
          fb.className = "dd-feedback dd-checking"; fb.textContent = "Not on our list. Checking it, clock paused…";
          input.disabled = swim.disabled = pass.disabled = true;
          gradeDiveAnswer({ theme: "", prompt: p.text, tiers: p.tiers, answer: raw, pk: p.pk, ans: key }).then((v) => {
            grading = false; pausedMs += Date.now() - pauseAt; pauseAt = 0;
            if (done || game !== g) return;
            input.disabled = swim.disabled = pass.disabled = false;
            if (v.tier >= 0) scoreWith(raw, v.tier, v);
            else if (v.tier === -3) nope("Couldn't check that one just now. Try another answer.");
            else nope("Checked: that one doesn't count. The clock's running again, so try a more common answer.");
            if (!done) input.focus();
          });
          return;
        }
        nope("Hardly anyone says that (or it isn't right). The clock's still running, so try a more common answer.");
        return;
      }
      scoreWith(raw, tier, false);
    };
    swim.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } });
    // An answer typed on Deep Dive's results: score it once the crowd's answers
    // are in (or after a moment without them), as if typed here.
    if (g.first && g.i === 0) {
      input.value = g.first; g.first = "";
      Promise.race([Promise.all([g.statsReq, g.crowdReq]), new Promise((r) => setTimeout(r, 1800))]).then(() => { if (!done && game === g) submit(); });
    }
    pass.addEventListener("click", () => { g.chain = 0; finish({ answer: null, tier: -1, gain: 0, why: "pass" }); });

    const start = Date.now();
    timer = setInterval(() => {
      if (pauseAt) return;
      const left = Math.max(0, SECS * 1000 - (Date.now() - start - pausedMs));
      fill.style.width = (left / (SECS * 1000) * 100) + "%";
      fill.classList.toggle("low", left < 6000);
      if (left <= 0) {
        // An answer typed but not sent still counts, if it's one we know.
        const typed = input.value.trim();
        if (typed && !grading) { let t = -1; try { t = p.score(typed); } catch {} if (t >= 0) { scoreWith(typed, t); return; } }
        fx(sound.buzz); g.chain = 0; finish({ answer: input.value.trim() || null, tier: -1, gain: 0, why: "time" });
      }
    }, 100);
  }

  /* ---------- results ---------- */
  function renderResults() {
    if (!listsIn(game.prompts)) { whenLists(game.prompts, renderResults); return; }
    stopTimer();
    const g = game, n = g.fish, size = sizeFor(n, g.scale), c = st();
    // Time spent answering (reading the feedback cards between prompts doesn't count).
    const secs = Math.round((g.activeMs != null ? g.activeMs : Date.now() - (g.started || Date.now())) / 1000);
    const isBest = n > c.best;
    if (isBest) c.best = n;
    c.games += 1; if (g.bestChain > c.bestChain) c.bestChain = g.bestChain;
    const firstDaily = g.daily && c.dailyDone !== g.day;
    if (firstDaily) {
      c.dailyDone = g.day;
      c.streak = c.lastDaily === g.day - 1 ? (c.streak || 0) + 1 : 1;
      c.lastDaily = g.day;
      c.lastResult = { day: g.day, fish: n, scale: g.scale };
      // Kept for tomorrow's lobby ("Yesterday's Shoal: you said …").
      c.ydAns = { day: g.day, a: g.prompts.map((p, i) => { const r = g.results[i], cn = r && r.answer ? canonAnswer(p, r.as || r.answer) : null; return r && r.answer ? { d: String(r.answer).slice(0, 40), k: cn ? cn.ans : "" } : null; }) };
    }
    const tiers = g.results.map((r) => r.tier);
    const actx = { fish: n / g.scale, tiers, chain: g.bestChain, games: c.games, streak: c.streak };
    const newBadges = [];
    ACH.forEach((a) => { if (!c.achievements.includes(a.id)) { let ok = false; try { ok = a.test(actx); } catch {} if (ok) { c.achievements.push(a.id); newBadges.push(a); } } });
    save();
    if (firstDaily) markDailyDone(GAME, n, `${fmt(n)} fish`);

    panel.innerHTML = "";
    const wrap = el("div", "dd-results sh-results");
    wrap.appendChild(el("p", "dd-count", g.daily ? "Daily Shoal #" + g.day : "Random shoal"));
    const finalEl = el("p", "dd-final sh-final", `0 ${FISHI}`); wrap.appendChild(finalEl);
    wrap.appendChild(el("p", "dd-zone", `${size.name}${isBest ? " · new personal best!" : ""}${g.bestChain >= 3 ? ` · best chain ×${chainMult(g.bestChain).toFixed(1)}` : ""}`));
    if (g.daily && c.streak >= 1) wrap.appendChild(el("p", "dd-streakline", `${FLAMEI} ${c.streak}-day daily streak`));
    // Tomorrow: its topics (no spoilers) and the reminder.
    let tmBox = null;
    if (g.daily) {
      tmBox = el("section", "sh-tomorrow");
      tmBox.appendChild(tomorrowTopics(g.day + 1));
      const rm = el("div", "rm-mount"); tmBox.appendChild(rm); renderReminder(rm, { source: "shoal" });
      wrap.appendChild(tmBox);
    }
    if (newBadges.length) {
      const nb = el("div", "dd-unlocked");
      nb.appendChild(el("p", "dd-unlocked-ttl", newBadges.length === 1 ? "Badge unlocked!" : `${newBadges.length} badges unlocked!`));
      const r = el("div", "dd-unlocked-row");
      newBadges.forEach((a) => { const b = el("div", "dd-badge is-new"); b.title = a.desc; b.innerHTML = `<span class="dd-badge-ico">${a.icon}</span><span class="dd-badge-name">${escapeHtml(a.label)}</span>`; r.appendChild(b); });
      nb.appendChild(r); wrap.appendChild(nb);
    }
    let teaser = null;
    if (g.daily) { teaser = el("div", "dl-teaser-mount"); wrap.appendChild(teaser); renderDailyTeaser(teaser, GAME); }

    // The shoal you gathered: one fish for every ~40.
    const tank = el("div", "sh-sea sh-tank");
    tank.innerHTML = `${raysHtml()}<div class="sh-hero-caustics">${causticsHtml()}</div><div class="sh-hero-reef">${reefHtml(78)}</div><div class="sh-school sh-gather">${schoolHtml(Math.max(1, Math.min(24, Math.round(n / (MAXFISH * g.scale) * 24))))}</div>`;
    wrap.appendChild(tank);
    { const dur = 900, t0 = performance.now(); const tick = (now) => { const k = Math.min(1, (now - t0) / dur); finalEl.innerHTML = fmt(n * (1 - (1 - k) * (1 - k))) + " " + FISHI; if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }

    const list = el("div", "dd-breakdown");
    g.results.forEach((r, i) => {
      const t = r.tier >= 0 ? TIERS[r.tier] : null, p = g.prompts[i];
      const row = el("div", "dd-brow");
      row.innerHTML = `<span class="dd-bnum">${i + 1}</span><span class="dd-bq">${mathHtml(p.text)}</span>`
        + `<span class="dd-ba">${r.answer ? escapeHtml(r.answer) : "<i>—</i>"}</span>`
        + `<span class="dd-bt ${t ? "dd-" + t.cls : "dim"}">${t ? t.name + " · +" + fmt(r.gain) + (r.mult > 1 ? ` ×${r.mult.toFixed(1)}` : "") : "0"}</span>`;
      if (r.tier !== 0) { const common = mostSaidOf(g, p, 2); if (common.length) { const h = el("p", "dd-bmiss"); h.innerHTML = `${FISHI} Most people say <b>${escapeHtml(common.join(" or "))}</b>`; row.appendChild(h); } }
      list.appendChild(row);
    });
    wrap.appendChild(list);

    // How today's players really answered (daily only): fetched after the run,
    // with this player's own answers counted in even if their post is still on its way.
    if (g.daily) {
      const crowd = el("details", "dd-topans sh-crowd");
      crowd.open = true;
      crowd.innerHTML = `<summary>${ico("chart")} How today's shoal answered</summary>`;
      const cb = el("div", "dd-topans-body");
      cb.appendChild(el("p", "muted sh-crowd-note", "Counting today's answers…"));
      crowd.appendChild(cb);
      wrap.appendChild(crowd);
      const mine = { picks: g.results.map((r, i) => encodePick(g.prompts[i], r)).join(",") };
      const meDev = myDeviceId();
      puzzleDayPicks({ game: GAME, day: g.day }).then((rows) => {
        const all = [...rows.filter((r) => r.device_id !== meDev), mine];
        const split = crowdSplit(g.prompts, all);
        const players = Math.max(0, ...split.map((x) => x.total));
        cb.innerHTML = "";
        if (players < 3) {
          cb.appendChild(el("p", "muted sh-crowd-note", `You're one of the first ${players > 1 ? players + " players" : "players"} today. Check back later to see how the shoal answered.`));
          return;
        }
        cb.appendChild(el("p", "muted sh-crowd-note", `${fmt(players)} players so far today. Your answer is outlined.`));
        g.prompts.forEach((p, i) => {
          const sp = split[i]; if (!sp.total) return;
          const r = g.results[i];
          const myLabel = r.tier >= 0 ? (labelOf(p, answerKey(p, r.as || r.answer)) || "Something else") : "No answer";
          const row = el("div", "dd-tarow sh-crowd-row");
          const shown = sp.top.slice(0, 3);
          const mineEntry = sp.top.find((x) => x.label === myLabel);
          if (mineEntry && !shown.includes(mineEntry)) shown.push(mineEntry);
          const bar = (x) => { const pc = Math.round(x.n / sp.total * 100); return `<span class="sh-bar${x.label === myLabel ? " me" : ""}" style="--w:${pc}%"><span>${escapeHtml(x.label)}</span><span>${pc}%</span></span>`; };
          row.innerHTML = `<span class="dd-taq">${mathHtml(p.text)}</span><span class="sh-split">${shown.map(bar).join("")}</span>`;
          cb.appendChild(row);
        });
      }).catch(() => { cb.innerHTML = ""; cb.appendChild(el("p", "muted sh-crowd-note", "Couldn't load today's answers. Check your connection.")); });
    }

    {
      const box = el("details", "dd-topans");
      box.innerHTML = `<summary>${FISHI} What the shoal says</summary>`;
      const body = el("div", "dd-topans-body");
      g.prompts.forEach((p) => {
        const common = mostSaidOf(g, p, 3); if (!common.length) return;
        const row = el("div", "dd-tarow");
        row.innerHTML = `<span class="dd-taq">${mathHtml(p.text)}</span><span class="dd-taa">${escapeHtml(common.join(" · "))}</span>`;
        body.appendChild(row);
      });
      if (body.children.length) { box.appendChild(body); wrap.appendChild(box); }
    }

    // Today's board: the first daily posts (once a day); practice runs just show it.
    const pb = el("div", "sh-board"); wrap.appendChild(pb);
    if (g.daily && firstDaily) {
      renderPuzzleBoard(pb, { game: GAME, day: g.day, score: n, secs, moves: tiers.filter((t) => t >= 0).length, picks: g.results.map((r, i) => encodePick(g.prompts[i], r)).join(",") });
    } else {
      if (!g.daily) wrap.insertBefore(el("p", "dd-practice muted", "Random games are practice. Play the daily to post a score."), pb);
      renderPuzzleBoard(pb, { game: GAME, day: g.day, practice: true });
    }
    if (g.daily) { const strip = el("div", "dl-strip-mount"); wrap.appendChild(strip); renderDailyStrip(strip, GAME, { nextButton: false }); }

    const row = el("div", "dojo-editbtns");
    const again = el("button", "btn " + (g.daily ? "ghost" : "primary"), g.daily ? "Random shoal" : "Play again");
    const goAgain = () => { game = newGame(false); fx(sound.beep); renderIntro(renderPrompt); };
    again.addEventListener("click", () => { if (g.daily) track("again_click", { game: "shoal", from: "row" }); goAgain(); });
    const nudge = null;
    const share = el("button", "btn ghost", "Share");
    const shareText = `${g.daily ? "Shoal #" + g.day : "Shoal"} — ${fmt(n)} fish 🐟\n${tiers.map(fishEmoji).join("")}\nCan you think like the crowd? ${shareLink("maths-hivemind")}`;
    share.addEventListener("click", async () => {
      track("share", { game: "shoal" }); try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(shareText); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const back = el("button", "btn ghost", "Back");
    back.addEventListener("click", () => renderLobby());
    const PICS = ["#3d8bff", "#3d8bff", "#ff9a3d", "#ff9a3d", "#ff7d7d", "#ff7d7d"];
    const picture = pictureButton({
      row, game: "shoal", name: "shoal-result.jpg", text: () => shareText,
      draw: () => ({ game: "shoal", kick: g.daily ? "Shoal #" + g.day : "Shoal", big: `${fmt(n)} fish`, sub: sizeFor(n, g.scale).name, squares: tiers.map((t) => (t < 0 ? "rgba(255,255,255,.22)" : PICS[t])), line: null, fish: Math.round(n / (MAXFISH * g.scale) * 17), ask: "Can you think like the crowd?", url: "spindecks.app/maths-hivemind" }),
    });
    if (g.daily) { share.className = "btn primary"; row.append(share, picture, again, back); } else row.append(again, share, picture, back);
    wrap.appendChild(row);

    // The daily's results lead with what to do next, as Deep Dive's do: the
    // next daily, Share, another shoal, then tomorrow's topics and reminder.
    if (g.daily) {
      const anchor = wrap.querySelector(".dd-streakline") || wrap.querySelector(".dd-zone");
      const lift = [teaser, row, nudge, tmBox].filter(Boolean);
      if (anchor && lift.length) anchor.after(...lift);
    }
    panel.appendChild(wrap);
    fx(sound.fanfare);
  }

  // Tomorrow's topics, no spoilers, and a heads-up for a Christmas or New Year special.
  function tomorrowTopics(day) {
    const box = el("div", "tm-topics");
    let tp = [];
    try { tp = day >= SHOAL_GK_DAY ? topicsOf(shoalDayPlan(day), day) : []; } catch { tp = []; }
    if (!tp.length) return box;
    const fest = isFestiveDay(day) ? (day >= 365 ? "New Year" : "Christmas") : "";
    box.innerHTML = `<p class="tm-kick">${fest ? `${ico("sparkle")} Tomorrow's Shoal is a ${fest} special` : "Tomorrow's topics"}</p>`
      + `<p class="tm-chips">${tp.map((t) => `<span class="tm-chip${t === fest ? " fest" : ""}">${escapeHtml(t)}</span>`).join("")}</p>`;
    return box;
  }

  renderLobby();
  // Arriving with an answer to today's first question: straight into the game.
  const first = takeFirst(dayNumber());
  if (first && st().dailyDone !== dayNumber()) {
    st().daily = true; save();
    game = newGame(true); game.first = first;
    renderPrompt();
  }
}
