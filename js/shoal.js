// shoal.js — Shoal: the hivemind game, and Deep Dive turned upside down. Seven
// questions, 25 seconds each, and the MOST COMMON answer wins: the one most
// people would give scores 1,000 fish and the odd ones barely score. A chain of
// scoring answers builds a multiplier. From day 362 it has questions of its own
// (shoalbank.js) that everybody has an answer to, all about numbers, maths and
// logic: "how many…", riddles, shapes, and numbers in films and music. After each one the top answers and what
// they were worth come up. The daily is the same for everyone and posts to the
// puzzle board. Days before that dealt from Deep Dive's banks with the points
// flipped, and still do (for "Yesterday's Shoal").
import { el, escapeHtml, mathHtml } from "./quizkit.js?v=20261228d";
import { getState, save } from "./storage.js?v=20261228d";
import * as sound from "./sound.js?v=20261228d";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261228d";
import { LOGIC, NUMS, NUMBERY, POP, FIRST_DAY } from "./shoalbank.js?v=20261228d";
import { puzzleDayPicks, myDeviceId, gradeDiveAnswer, logDiveAnswer, logDiveStep, diveStats } from "./supa.js?v=20261228d";
import { markDailyDone, renderNextUp, dayNumber, dailyDone } from "./dailies.js?v=20261228d";
import { lobbyStatus, lobbyNext, lobbyLinks, howLink, lobbyMore } from "./lobby.js?v=20261228d";
import { mathKeyboard } from "./mathkeyboard.js?v=20261228d";
import { DIVE_CORE } from "./deepdive.js?v=20261228d";
import { ico, badge, lockedBadge } from "./art.js?v=20261228d";
import { REEF_FISH, DS, reefHtml, raysHtml, causticsHtml, reefHeroHtml } from "./deepsea-art.js?v=20261228d";
import { pictureButton } from "./resultpic.js?v=20261228d";
const FISHI = ico("fish", "ico-fish"), FLAMEI = ico("flame", "ico-flame");
import { createSeaScene, seaStage, nextKeys } from "./seascene.js?v=20261228d";
import { track, shareLink } from "./track.js?v=20261228d";
import { renderYesterday } from "./yesterday.js?v=20261228d";
import { ifCrowd } from "./busy.js?v=20261228d";
import { renderReminder } from "./remind.js?v=20261228d";

const { keysFor, hasList, listsFor, listsIn, whenLists, ALL_FACTORIES, factoriesForDay, diveDailyFactories, GK_DAY, pickSlots, gkPlanForDay, withFestive, FEST_SHOAL, pkOf, canonAnswer, chainMult, mulberry32, shuffleR, normA, N_PROMPTS, SECS, numify, gkMatcher } = DIVE_CORE;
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
// On the festive days a couple of Christmas prompts took the place
// of general-knowledge ones (the rotation underneath carries on as before).
const shoalDayPlan = (day) => withFestive(gkChosenFor(day), FEST_SHOAL.get(day));

/* ---------- Shoal's own questions (shoalbank.js) ---------- */
const OWN_FROM = 362;
// Little words that don't change an answer: "check my phone" = "check their phone".
const FILLER = new Set("my your their his her our the a an some your of for to in on at up it i you them me is be go going get getting have having do doing very really".split(" "));
const singly = (w) => (w.length >= 4 && /[^su]s$/.test(w) ? w.slice(0, -1) : w);
const coreOf = (s) => s.split(" ").map(singly).filter((w) => !FILLER.has(w)).sort().join(" ");
// A number out of whatever was typed: "about 10", "ten", "a couple", "half an hour", "50p".
function numFrom(raw, e) {
  let s = String(raw).toLowerCase().replace(/(\d),(?=\d{3}\b)/g, "$1").trim();
  if (!/\d/.test(s)) s = /\b(?:none|nothing|never|zero|no|nil)\b/.test(s) ? "0" : /\bcouple\b/.test(s) ? "2" : /\bdozen\b/.test(s) ? "12" : /^(?:a |an )?(?:half|quarter)\b/.test(s) ? s.replace(/^(?:a |an )?half/, "0.5").replace(/^(?:a |an )?quarter/, "0.25") : /^(?:a|an)\b/.test(s) ? numify(s).replace(/^an?\b/, "1") : numify(s);
  if (e.money) { if (/\bshare\b/.test(e.text) && /\bhalf\b|^0\.5\b/.test(s)) return e.hi / 2; s = s.replace(/\bfiver\b/, "5").replace(/\btenner\b/, "10"); }
  const m = s.match(/\d+(?:\.\d+)?/); if (!m) return NaN;
  let n = +m[0];
  if (e.money && /\d\s*p\b|pence|penny/.test(s)) n /= 100;
  if (/\d\s*k\b/.test(s)) n *= 1000;   // "10k" steps
  if (/\bminutes?\b/i.test(e.text) && /\bh(?:ou)?rs?\b/.test(s)) n *= 60;
  return n;
}
// A clock time, as "10:30" (morning or evening is taken as read).
function timeFrom(raw) {
  let s = " " + numify(String(raw).toLowerCase().replace(/[:.](?=\d\d)/g, " ")) + " ";
  if (/midnight|noon|midday/.test(s)) return "12:00";
  let add = 0;
  if (/ half (?:past )?\d/.test(s)) add = 30; else if (/ quarter past \d/.test(s)) add = 15; else if (/ quarter to \d/.test(s)) add = -15;
  const m = s.match(/(\d{1,2}) ?([0-5]\d)?(?!\d)/); if (!m) return "";
  let h = +m[1], min = +(m[2] || 0) + add;
  if (h > 24) return "";
  if (min < 0) { min += 60; h -= 1; }
  h = ((h + 11) % 12) + 1;
  return `${h}:${String(min).padStart(2, "0")}`;
}
// Shown with commas and signs, but a year (up to 2100) as it is.
const showNum = (n, e) => (e.time || e.hi === 2100 ? String(n) : e.money ? (n > 0 && n < 1 ? `${Math.round(n * 100)}p` : `£${n.toLocaleString("en-GB")}`) : `${n.toLocaleString("en-GB")}${e.pct ? "%" : ""}`);
// A sign typed on its own, said in words ("Name a button on a calculator").
const SIGNS = { "=": "equals", "+": "plus", "-": "minus", "−": "minus", "×": "times", "*": "times", "÷": "divide", "/": "divide", "%": "percent", "√": "square root", ".": "decimal point", "π": "pi" };
// One line of the bank → a question that behaves like Deep Dive's (score, match…).
function ownFactory(line, kind) {
  const [head, ...cols] = line.split(" | "), r = head.match(/ \[(£|%)?(time|\d+-\d+)\]$/);
  const e = { kind, text: r ? head.slice(0, r.index) : head, money: !!(r && r[1] === "£"), pct: !!(r && r[1] === "%"), time: !!(r && r[2] === "time"), num: !!r };
  if (r && !e.time) [e.lo, e.hi] = r[2].split("-").map(Number);
  // The board: every listed answer, best first, with the tier it's worth.
  const board = [], also = [];
  cols.forEach((c, i) => c.split(", ").forEach((x) => { const [label, ...rest] = x.split(" = ").map((w) => w.trim()); board.push({ label: e.num && !e.time ? showNum(+label, e) : label, t: Math.min(i, 4), v: label }); also.push(rest); }));
  let find = null;
  if (e.num) {
    const at = new Map(board.map((b) => [e.time ? b.v : String(+b.v), b]));
    find = (raw) => {
      const v = e.time ? timeFrom(raw) : numFrom(raw, e);
      if (e.time ? !v : !Number.isFinite(v)) return { tier: -1, word: "" };
      if (!e.time && (v < e.lo || v > e.hi)) return { tier: -2, word: "" };
      const hit = at.get(String(v));
      return { tier: hit ? hit.t : 5, word: String(v), disp: hit ? hit.label : showNum(v, e) };
    };
  } else {
    const canon = new Map(), core = new Map(), groups = [[], [], [], [], []];
    board.forEach((b, i) => [b.label, ...also[i]].forEach((w) => {
      const k = numify(w); if (!k || canon.has(k)) return;
      canon.set(k, b); groups[b.t].push(w);
      const c = coreOf(k); if (c && !core.has(c)) core.set(c, b);
    }));
    const m = gkMatcher(groups.map((g, i) => [i, g.join(",")]));
    find = (raw) => {
      let b = null;
      const got = m(raw), s = numify(raw), c = coreOf(s), toks = c.split(" ").filter(Boolean);
      if (got.tier >= 0) b = canon.get(got.word);
      if (!b && c) b = core.get(c);
      // Or a listed answer with a word or two around it: "strawberry jam on top".
      if (!b && toks.length > 1 && toks.length < 6) {
        let best = 0;
        core.forEach((x, k) => { const ks = k.split(" "); if (toks.length - ks.length <= 2 && ks.every((w) => toks.includes(w)) && (ks.length > best || (ks.length === best && x.t < b.t))) { best = ks.length; b = x; } });
      }
      return b ? { tier: b.t, word: numify(b.label), disp: b.label } : { tier: -1, word: "" };
    };
  }
  const memo = new Map();
  const match = (raw) => { const k = String(raw); if (!memo.has(k)) memo.set(k, find(SIGNS[k.trim()] || k)); return memo.get(k); };
  const tiers = ["", "", "", "", "", ""]; board.forEach((b) => { tiers[b.t] += (tiers[b.t] ? ", " : "") + b.label; });
  const labels = new Map(board.map((b) => [ownKey(e, e.num ? (e.time ? b.v : String(+b.v)) : numify(b.label)), b.label]));
  const p = { own: true, kind, num: e.num, time: e.time, money: e.money, range: e.num && !e.time ? `${showNum(e.lo, e)} to ${showNum(e.hi, e)}` : "", text: e.text, themed: true, tiers, board, norm: numify, match, score: (raw) => match(raw).tier, _labels: labels, _common: board.slice(0, 3).map((b) => b.label), _commonT: 0,
    theme: kind === "P" ? "" : kind === "L" ? "A quick riddle or pick-one question: accept any sensible reply, right or wrong" : "Everyday question, many right answers: accept any sensible, everyday answer", show: (key) => (e.num && !e.time ? showNum(key, e) : null), key: (word) => ownKey(e, word) };
  return { cat: "own", kind, text: e.text, make: () => p };
}
// The number that stands for an answer in the day's posted picks: a whole number is itself.
const ownKey = (e, word) => (e.num && !e.time && Number.isInteger(+word) && +word < 99991 ? +word : wordKey(word));
const bankOf = (txt, kind) => txt.trim().split("\n").map((l) => ownFactory(l, kind));
let ownBank = null;
const OWN = () => ownBank || (ownBank = { N: ownList(0x6029, NUMS, "N"), L: ownList(0x6316, LOGIC, "L"), M: ownList(0x620d, NUMBERY, "M"), P: ownList(0x65fe, POP, "P") });
// A list in its fixed shuffle (the seeds spread similar questions out, and keep them
// off the day Deep Dive asks much the same), with anything asked on the first day at the very end.
const FIRST_LINES = FIRST_DAY.trim().split("\n");
function ownList(seed, txt, kind) {
  const all = shuffleR(mulberry32(seed), bankOf(txt, kind)), was = (f) => FIRST_LINES.some((l) => l.startsWith(`${kind} ${f.text}`));
  return [...all.filter((f) => !was(f)), ...all.filter(was)];
}
// A daily: how many, a riddle or a pick, shapes and measuring, numbers in pop culture,
// then the first three again in another order. Each list is walked in order, so
// nothing comes back until its list has run out (about a month).
const SLOTS = ["N", "L", "M", "P", "L", "N", "M"], PER = { N: 2, L: 2, M: 2, P: 1 };
const ownMemo = new Map();
function ownDayPlan(day) {
  if (ownMemo.has(day)) return ownMemo.get(day);
  const bank = OWN(), n = Math.max(0, day - OWN_FROM - 1), used = { N: 0, L: 0, M: 0, P: 0 };
  const plan = day <= OWN_FROM ? FIRST_LINES.map((l) => ownFactory(l.slice(2), l[0])) : SLOTS.map((k) => bank[k][(n * PER[k] + used[k]++) % bank[k].length]);
  ownMemo.set(day, plan);
  return plan;
}
// A practice game: the same mix, keeping off yesterday's to next week's dailies.
function ownRandom() {
  const rng = mulberry32((Math.floor(Math.random() * 2 ** 32) >>> 0) || 1), near = new Set(), bank = OWN(), today = Math.max(OWN_FROM, dayNumber());
  for (let d = today - 1; d <= today + 7; d++) if (d >= OWN_FROM) ownDayPlan(d).forEach((f) => near.add(f));
  const pick = Object.fromEntries(Object.keys(bank).map((k) => [k, shuffleR(rng, bank[k].filter((f) => !near.has(f)))]));
  return SLOTS.map((k) => pick[k].pop().make());
}
const planFor = (day) => (day >= OWN_FROM ? ownDayPlan(day) : shoalDayPlan(day));

function dailyPrompts(day) {
  if (day >= OWN_FROM) return ownDayPlan(day).map((f) => f.make());
  if (day >= SHOAL_GK_DAY) { const rng = mulberry32((0x5b0b2 + day * 7919) >>> 0); return shoalDayPlan(day).map((f) => f.make(rng)); }
  const recent = day > EPOCH ? [...chosenFor(day - 1), ...(day - 2 >= EPOCH ? chosenFor(day - 2) : [])] : [];
  const { rng, chosen } = dealDay(day, recent);
  return chosen.map((f) => f.make(rng));
}
const randomPrompts = () => ownRandom();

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
const SPLIT_MIN = 6;   // players before the results show how today's shoal answered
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
// The top answers to a question and what each is worth, best first.
function boardOf(p, st, max) {
  if (crowdTop(st, 1)) return st.top.slice(0, max).map((r) => ({ label: String(r[1] || r[0]), t: crowdTier(st, r[0]) }));
  if (p.board) return p.board.slice(0, max);
  const out = [], seen = [];
  (p.tiers || []).forEach((list, t) => String(list || "").split(",").map((w) => w.trim()).filter(Boolean).forEach((w) => {
    const toks = (p.norm || normA)(w).split(" ").map(singly);
    if (out.length >= max || seen.some((s) => s.every((x) => toks.includes(x)) || toks.every((x) => s.includes(x)))) return;
    seen.push(toks); out.push({ label: pretty(w), t: listTier(p, t) });
  }));
  return out.length ? out : commonOf(p, max).map((label) => ({ label, t: 0 }));
}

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
  if (p.own) { const m = p.match(raw); return m.word ? p.key(m.word) : KEY_OTHER; }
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
  if (p.own) return p.show(key);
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

export const SHOAL_TEST = { OWN, OWN_FROM, ownDayPlan, ownFactory, ownRandom, numFrom, timeFrom, labelOf, listTier, TIERS, MAXFISH, SIZES, SHOAL_GK_DAY, gkChosenFor, crowdTier, crowdTop, CROWD_MIN, JUDGED_BEST, shoalKey, scaleFor, POOL, dailyPrompts, randomPrompts, commonOf, chosenFor, sizeFor, answerKey, encodePick, decodePicks, keyLabels, crowdSplit, wordKey };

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
    g.firstEver = !st().games;
    g.statsReq = diveStats([...new Set(g.prompts.map((p) => p.spk))]).then((st) => { if (st) g.stats = st; }).catch(() => {});
    return g;
  };
  // What most people say: the crowd's favourites once there are enough answers,
  // the top of the hand-made list until then.
  // Where players stop in the daily, and why: one anonymous row per question.
  const logStep = (g, step, outcome) => { if (g.daily) logDiveStep({ day: g.day, mode: "shoal", step, outcome, first: !!g.firstEver }); };
  const mostSaidOf = (g, p, max) => crowdTop(g.stats && g.stats[p.spk], max) || commonOf(p, max);

  /* ---------- lobby ---------- */
  function renderLobby() {
    stopTimer(); game = null;
    const s = st(), today = dayNumber(), done = s.dailyDone === today;
    s.daily = true;
    panel.innerHTML = "";
    const card = el("div", "dd-lobby sh-lobby");
    const hero = el("div", "dd-hero");
    hero.innerHTML = `
      ${reefHeroHtml(schoolHtml(15))}
      <h2 class="dojo-title dd-hero-ttl">Shoal <span class="dojo-title-sub">(maths Noillirk)</span></h2>`;
    card.appendChild(hero);
    // Today's first question, ready to answer: the same one that's on Deep Dive's results.
    const q = done ? null : firstPrompt(today);
    let ask = null;
    if (q) {
      ask = el("form", "sh-first"); ask.id = "shFirst";
      ask.innerHTML = `<label class="sh-first-q" for="shFirstIn">${mathHtml(q.text)}</label>
        <span class="sh-first-tip">The answer <b>most people</b> give scores most.</span>
        <input id="shFirstIn" class="dojo-input" type="text" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="Most people would say…" />`;
      card.appendChild(ask);
    } else if (!done) card.appendChild(el("p", "dojo-lede", "Seven quick prompts. The answer <b>most people</b> give scores most."));
    const lr = done && s.lastResult && s.lastResult.day === today ? s.lastResult : null;
    const live = s.lastDaily === today || s.lastDaily === today - 1 ? s.streak || 0 : 0;
    card.appendChild(lobbyStatus({ done: lr ? `${fmt(lr.fish)} fish today` : done ? "Done today" : "", streak: live }));

    // Today's Shoal once a day; after that, a random one.
    const random = () => { fx(sound.beep); game = newGame(false); renderIntro(renderPrompt); };
    const go = el("button", "btn primary dojo-begin sh-go", done ? "Random shoal" : `${FISHI} Join the shoal`);
    if (ask) {
      go.type = "submit"; go.setAttribute("form", ask.id);
      ask.addEventListener("submit", (e) => { e.preventDefault(); fx(sound.beep); game = newGame(true); game.first = ask.querySelector("input").value.trim().slice(0, 60); renderPrompt(); });
    } else go.addEventListener("click", () => {
      if (done) { random(); return; }
      fx(sound.beep); game = newGame(true); renderIntro(renderPrompt);
    });
    if (!done && today < OWN_FROM) listsFor(shoalDayPlan(today));
    card.appendChild(lobbyNext(go, GAME));
    {
      const leg = el("div", "dd-legend");
      TIERS.forEach((t) => { const r = el("div", "dd-leg " + t.cls); r.innerHTML = `<span class="dd-leg-name">${t.name}</span><span class="dd-leg-pts">${fmt(t.pts * S)} fish</span>`; leg.appendChild(r); });
      card.appendChild(lobbyLinks([
        howLink([
        "Type the answer you think most people would give. The more common it is, the more fish you catch.",
        "After each one you see the top answers and what they were worth.",
        "Scoring answers in a row multiply your catch, up to ×2.2.",
        ], [leg]),
        done ? null : { icon: "dice", label: "Practice", cls: "conn-practice", go: random },
        dailyDone()["deep-dive"] ? null : { icon: "mask", label: "Deep Dive", cls: "sh-flip", href: "/deep-dive/" },
      ]));
    }
    const pb = el("div", "sh-board"); card.appendChild(pb);
    renderPuzzleBoard(pb, { game: GAME, day: today, preview: true });

    const more = [];
    // Yesterday's daily, with what the shoal said (and what you said).
    if (today - 1 >= SHOAL_GK_DAY) {
      let yp = null;
      try { yp = dailyPrompts(today - 1); } catch { yp = null; }
      if (yp && yp.length) {
        const mine = s.ydAns && s.ydAns.day === today - 1 ? s.ydAns.a : null;
        const list = yp.map((p, i) => ({ p, me: mine ? mine[i] || null : null })).filter(({ p }) => !p.oneShot && !p.noCrowd);
        const ym = el("div", "yd-mount"); more.push(ym);
        renderYesterday(ym, { game: GAME, day: today - 1, label: "shoal", prompts: list.map(({ p }) => ({ text: p.text, pk: shoalKey(p) })), mine: mine ? list.map((x) => x.me) : null });
      }
    }

    const statRow = el("div", "dd-stats");
    const tile = (val, lbl) => `<div class="dd-stat"><span class="dd-stat-val sh-stat-val">${val}</span><span class="dd-stat-lbl">${lbl}</span></div>`;
    statRow.innerHTML = tile(fmt(s.best) + " " + FISHI, "Best shoal") + tile((s.streak || 0) + (s.streak ? " " + FLAMEI : ""), "Day streak") + tile(s.games, "Games");
    const ach = el("details", "dd-fold dd-ach");
    ach.innerHTML = `<summary>${ico("medal")} Badges · ${s.achievements.filter((id) => ACH.some((a) => a.id === id)).length}/${ACH.length}</summary>`;
    const achRow = el("div", "dd-ach-row");
    ACH.forEach((a) => {
      const on = s.achievements.includes(a.id);
      const b = el("div", "dd-badge" + (on ? "" : " locked")); b.title = `${a.label} — ${a.desc}`;
      b.innerHTML = `<span class="dd-badge-ico">${on ? a.icon : lockedBadge()}</span><span class="dd-badge-name">${escapeHtml(a.label)}</span>`;
      achRow.appendChild(b);
    });
    ach.appendChild(achRow);
    more.push(ach, statRow);
    card.appendChild(lobbyMore(...more));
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
    if (!g.started) { g.started = Date.now(); logStep(g, 0, "start"); }
    const pStart = Date.now();
    // One sea per game: the stage stays put between prompts; only the card changes.
    if (!g.scene) { g.scene = shoalScene(g.scale); const s = seaStage(g.scene, "sh-stage"); g.stage = s.stage; g.slot = s.content; }
    if (g.stage.parentNode !== panel) { panel.innerHTML = ""; panel.appendChild(g.stage); }
    g.slot.innerHTML = "";
    const wrap = el("div", "dd-dive sh-play");
    wrap.appendChild(el("div", "dojo-toprow", `
      <span class="dojo-set">${g.daily ? "Shoal #" + g.day : "Shoal"}</span>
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
    const input = el("input", "dojo-input dd-input"); input.type = "text"; input.autocomplete = "off"; input.placeholder = p.time ? "A time, like 9:30" : p.num ? "A number" : "The most common answer…"; if (p.num) input.inputMode = p.time || p.money ? "decimal" : "numeric"; input.setAttribute("autocapitalize", "off"); input.spellcheck = false;
    const swim = el("button", "btn primary", "Swim");
    const pass = el("button", "btn ghost", "Pass");
    form.append(input, swim, pass);
    wrap.appendChild(form);
    const keys = p.own ? "none" : keysFor(p), pad = keys === "none" ? null : mathKeyboard(input, { layout: "full", anchor: form, tucked: keys === "tucked" });
    const fb = el("p", "dd-feedback"); wrap.appendChild(fb);
    g.slot.appendChild(wrap);

    panel.querySelector("#shQuit").addEventListener("click", () => { if (confirm("End this game?")) renderLobby(); });
    setTimeout(() => input.focus(), 30);

    let done = false;
    const finish = (res) => {
      if (done) return; done = true; stopTimer();
      g.activeMs = (g.activeMs || 0) + (Date.now() - pStart);
      g.results.push(res); if (res.tier >= 0) g.fish += res.gain || 0;
      logStep(g, g.i + 1, res.tier >= 0 ? "hit" : res.why === "pass" ? "pass" : "time");
      fb.className = "dd-feedback"; fb.textContent = ""; fb.hidden = true;
      if (res.tier < 0) { const ch = wrap.querySelector(".dd-chain"); if (ch) ch.remove(); }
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
    // After every answer: how it scored, then the top answers and what each was
    // worth, turned over from the bottom up with yours lit. Next is ready at once.
    const revealCard = (res) => {
      const t = res.tier >= 0 ? TIERS[res.tier] : null;
      const said = res.as || res.answer, cn = said ? canonAnswer(p, said) : null;
      const mine = t ? { label: labelOf(p, answerKey(p, said)) || (cn && cn.disp) || pretty(said), t: res.tier } : null;
      const bare = (w) => normA(w).replace(/^(?:a|an|the|my) /, ""), same = (a, b) => bare(a) === bare(b);
      const rows = boardOf(p, g.stats && g.stats[p.spk], 5);
      const at = mine ? rows.findIndex((x) => same(x.label, mine.label)) : -1;
      if (mine && at < 0) rows.push(mine);
      const lit = at >= 0 ? at : mine ? rows.length - 1 : -1;
      const boardHtml = `<ol class="sh-top" aria-label="The top answers">${rows.map((x, k) => `<li class="${k === lit ? "me" : ""}${mine && at < 0 && k === lit ? " off" : ""}" style="--w:${TIERS[x.t].pts}%;--d:${((rows.length - 1 - k) * 0.11).toFixed(2)}s"><span class="sh-top-a">${escapeHtml(x.label)}</span><span class="sh-top-n">${fmt(TIERS[x.t].pts * g.scale)}</span></li>`).join("")}</ol>`;
      const card = el("div", "qf-card sh-qf");
      const why = t ? `<b class="dd-${t.cls}">${escapeHtml(t.name)}</b>` : `<b class="qf-miss">${res.why === "pass" ? "Passed" : res.why === "time" ? "Out of time" : "Not this time"}</b>`;
      const gain = t ? `+${fmt(res.gain)} ${FISHI}${res.mult > 1 ? ` <span class="dd-multtag">${FLAMEI}×${res.mult.toFixed(1)}</span>` : ""}` : `0 ${FISHI}`;
      card.innerHTML = `<div class="qf-head"><span class="qf-kicker">${why}</span><span class="qf-gain">${gain}</span></div>`
        // What you typed, when it isn't word for word what's lit on the board.
        + (res.answer && !(mine && same(mine.label, res.answer)) ? `<p class="qf-ans sh-said">“${escapeHtml(res.answer)}”${mine ? ` <span class="muted qf-note">counts as ${escapeHtml(mine.label)}</span>` : ""}</p>` : "")
        + boardHtml;
      const last = g.i + 1 >= N_PROMPTS;
      const next = el("button", "btn primary qf-next", last ? "See your shoal ▸" : "Next ▸");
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
      let tier = !judged ? listTier(p, tier0) : lt >= 0 ? listTier(p, lt) : Math.max(tier0, JUDGED_BEST);
      const cn = canonAnswer(p, (judged && judged.as) || raw), stp = g.stats && g.stats[p.spk];
      const ct = cn ? crowdTier(stp, cn.ans) : null;
      if (ct !== null) tier = ct;
      g.chain += 1; if (g.chain > g.bestChain) g.bestChain = g.chain;
      const mult = chainMult(g.chain);
      const gain = Math.round(TIERS[tier].pts * g.scale * mult);
      if (cn) logDiveAnswer({ day: g.day, mode: g.daily ? "daily" : "random", pk: p.spk, ans: cn.ans, disp: cn.disp, tier }).catch(() => {});
      finish({ answer: raw, tier, gain, mult, judged: !!judged, as: (judged && judged.as) || "" });
      fx(tier === 0 ? sound.fanfare : sound.beep);
    };
    const nope = (msg) => { fb.className = "dd-feedback bad"; fb.textContent = msg; shake(); logStep(g, g.i + 1, "try"); };
    const tried = new Set(); let checks = 0, grading = false, pauseAt = 0, pausedMs = 0;
    const submit = () => {
      if (done || grading) return;
      const raw = input.value.trim(); if (!raw) { input.focus(); return; }
      const tier = p.score(raw);
      if (tier === -2) { nope(p.range ? `Pick a number from ${p.range}.` : "Not a valid answer. Try another."); return; }
      if (p.num && tier < 0) { nope(p.time ? "Give a time, like 9 or 9:30." : "Give a number."); return; }
      if (tier < 0) {
        // Not on our list. No list holds every right answer, so check it (the
        // clock stops while we do): a few checks per prompt, never the same twice.
        if (p.tiers && p.tiers.length) {
          const cn = canonAnswer(p, raw), key = cn ? cn.ans : normA(raw);
          if (tried.has(key)) { nope("That one doesn't count. Try a more common answer."); return; }
          if (checks >= 3) { nope("Hardly anyone says that (or it isn't right). Try a more common answer."); return; }
          tried.add(key); checks++; grading = true; pauseAt = Date.now();
          fb.className = "dd-feedback dd-checking"; fb.textContent = "Not on our list. Checking it, clock paused…";
          input.disabled = swim.disabled = pass.disabled = true;
          gradeDiveAnswer({ theme: p.theme || "", prompt: p.text, tiers: p.tiers, answer: raw, pk: p.pk, ans: key }).then((v) => {
            grading = false; pausedMs += Date.now() - pauseAt; pauseAt = 0;
            if (done || game !== g) return;
            input.disabled = swim.disabled = pass.disabled = false;
            if (v.tier >= 0) scoreWith(raw, v.tier, v);
            else if (v.tier === -3) nope("Couldn't check that one just now. Try another answer.");
            else nope("That one doesn't count. Try a more common answer.");
            if (!done) input.focus();
          });
          return;
        }
        nope("Hardly anyone says that (or it isn't right). Try a more common answer.");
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
      Promise.race([g.statsReq, new Promise((r) => setTimeout(r, 1800))]).then(() => { if (!done && game === g) submit(); });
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
    logStep(g, N_PROMPTS, "finish");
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
    wrap.appendChild(el("p", "dd-palnews"));   // js/pal.js: a pal that's just hatched
    if (g.daily && c.streak >= 2) wrap.appendChild(el("p", "dd-streakline", `${FLAMEI} ${c.streak}-day daily streak`));
    // Tomorrow: its first question, and the reminder.
    let tmBox = null;
    if (g.daily) {
      tmBox = el("section", "sh-tomorrow");
      tmBox.appendChild(tomorrowFirst(g.day + 1));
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
    if (g.daily) { teaser = el("div", "dl-teaser-mount"); wrap.appendChild(teaser); renderNextUp(teaser, GAME); }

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

    // How today's players really answered (daily only, once enough have played):
    // fetched after the run, with this player's own answers counted in even if
    // their post is still on its way.
    if (g.daily) {
      const crowd = el("details", "dd-topans sh-crowd");
      crowd.open = true; crowd.hidden = true;
      crowd.innerHTML = `<summary>${ico("chart")} How today's shoal answered</summary>`;
      const cb = el("div", "dd-topans-body");
      crowd.appendChild(cb);
      wrap.appendChild(crowd);
      const mine = { picks: g.results.map((r, i) => encodePick(g.prompts[i], r)).join(",") };
      const meDev = myDeviceId();
      puzzleDayPicks({ game: GAME, day: g.day }).then((rows) => {
        const all = [...rows.filter((r) => r.device_id !== meDev), mine];
        const split = crowdSplit(g.prompts, all);
        const players = Math.max(0, ...split.map((x) => x.total));
        if (players < SPLIT_MIN) return;
        crowd.hidden = false;
        cb.appendChild(el("p", "muted sh-crowd-note", `${ifCrowd(players, (n) => `${n} players so far today. `)}Your answer is outlined.`));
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
      }).catch(() => {});
    }

    // Today's board: the first daily posts (once a day); practice runs just show it.
    const pb = el("div", "sh-board"); wrap.appendChild(pb);
    if (g.daily && firstDaily) {
      renderPuzzleBoard(pb, { game: GAME, day: g.day, score: n, secs, moves: tiers.filter((t) => t >= 0).length, picks: g.results.map((r, i) => encodePick(g.prompts[i], r)).join(",") });
    } else {
      if (!g.daily) wrap.insertBefore(el("p", "dd-practice muted", "Random games are practice. Play the daily to post a score."), pb);
      renderPuzzleBoard(pb, { game: GAME, day: g.day, practice: true });
    }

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
    // next daily, Share, another shoal, then tomorrow's first question and reminder.
    if (g.daily) {
      const anchor = wrap.querySelector(".dd-streakline") || wrap.querySelector(".dd-zone");
      const lift = [teaser, row, nudge, tmBox].filter(Boolean);
      if (anchor && lift.length) anchor.after(...lift);
    }
    panel.appendChild(wrap);
    fx(sound.fanfare);
  }

  // Tomorrow's opening question, to be thinking about.
  function tomorrowFirst(day) {
    const box = el("div", "tm-topics"), p = firstPrompt(day);
    if (p) box.innerHTML = `<p class="tm-kick">Tomorrow starts with</p><p class="sh-tm-q">${mathHtml(p.text)}</p>`;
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
