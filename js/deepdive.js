// deepdive.js — Deep Dive: the rarest-answer game, with numbers as the theme.
// Each dive is 7 open "name one of these" prompts — numbers, shapes and counting
// in films, songs, places, sport and history, plus two maths prompts. Every
// prompt takes many valid answers and any correct one scores, but the rarer it
// is, the deeper you sink — six tiers from Tiddler (10) to Sunken treasure
// (100). Chain scoring answers together for a multiplier that can take you past
// the trench floor into the Abyss. When an answer isn't in the local list it is checked automatically
// (the clock pauses) and, if genuine, rated for rarity. Accepted answers are
// saved anonymously, and once a prompt has enough of them its rarity comes from
// the share of players who gave each answer ("what divers said"). Daily &
// all-time global leaderboards. Zero deps.
import { el, escapeHtml, mathHtml, playTop } from "./quizkit.js?v=20270101b";
import { US, us } from "./locale.js?v=20270101b";
import { getState, save } from "./storage.js?v=20270101b";
import * as sound from "./sound.js?v=20270101b";
import { SUPABASE_ENABLED } from "./supa-config.js?v=20270101b";
import { topDiveScores, submitDiveScore, divePack, gradeDiveAnswer, logDiveAnswer, logDiveStep, diveStats, diveRankPct, divePlayPlace, diveDayBoard, myDeviceId } from "./supa.js?v=20270101b";
import { saveOffer } from "./account.js?v=20270101b";
import { randomDiverName, siteName, setSiteName, settleName, isAutoName } from "./myname.js?v=20270101b";
import { lobbyStatus, lobbyNext, lobbyLinks, howLink, lobbyMore } from "./lobby.js?v=20270101b";
import { markDailyDone, renderNextUp, dayGoal, DAILY_SET, dailyDone, dayNumber as puzzleDay, renderLeagueLines } from "./dailies.js?v=20270101b";
import { renderClassDiveLine, BOARD_MODE, myClass, ownedClasses, classInfo, classUrl, normCode, CODE_RE, PAGE as CLASS_PAGE } from "./classes.js?v=20270101b";
import { myLeagues, leagueUrl, friendTag, nameFriends } from "./leagues.js?v=20270101b";
import { installOffer, promptInstall, onInstallChange } from "./install.js?v=20270101b";
import { mathKeyboard } from "./mathkeyboard.js?v=20270101b";
import { ico, badge, lockedBadge, medal } from "./art.js?v=20270101b";
import { subSvg, DS, wallHtml, raysHtml, heroHtml } from "./deepsea-art.js?v=20270101b";
import { readT, currentPal, palSvg, hasEgg, tomorrowPal } from "./pals.js?v=20270101b";
import { GK_BANK, GK_FILES } from "./divebank.js?v=20270101b";
import { FESTIVE_DIVE, FESTIVE_SHOAL } from "./festivebank.js?v=20270101b";
import { ALEVEL_BANK } from "./alevelbank.js?v=20270101b";
const BULB = ico("bulb", "ico-bulb"), FLAME = ico("flame", "ico-flame");
import { createSeaScene, seaStage, ladderHtml, nextKeys } from "./seascene.js?v=20270101b";
import { track } from "./track.js?v=20270101b";
import { renderYesterday } from "./yesterday.js?v=20270101b";
import { pendingResult, resultCard, divePlaceOn, tomorrowLoop, lastLine } from "./diveresult.js?v=20270101b";
import { QUIET, ifCrowd } from "./busy.js?v=20270101b";
import { renderReminder } from "./remind.js?v=20270101b";
import { renderNudges, nudgedBy } from "./nudge.js?v=20270101b";
import { rivals, hasRivals, meetRival, isMine, rivalParam, renderRivals, rivalLine, rivalsFold, scoreHtml as rivalScore } from "./rivals.js?v=20270101b";

const N_PROMPTS = 7, SECS = 25;
const MAPMAX = 10000; // metres the depth gauge spans (chains can take you deep)
const DEPTH_CAP = 15000; // leaderboard clamp (matches the dive_scores migration)

// The diver: a little submersible with your pal at the porthole (Pinch the
// Lobster until you've earned one), drawn fresh each time for unique ids.
const eggWaiting = () => { try { return hasEgg(readT()); } catch { return false; } };
const myPalId = () => { try { return currentPal(readT()) || "lobster"; } catch { return "lobster"; } };
const myPal = () => palSvg(myPalId());
const SUB = (cls = "") => subSvg(myPal(), cls);

// Maths facts & history — the surprising, the niche and the famous. Shown while
// you dive and on the results screen.
const FACTS = [
  "The equals sign (=) was invented in 1557 by Welsh mathematician Robert Recorde — two parallel lines, because “no two things can be more equal”.",
  "Zero was first used as a number in India, around 628 AD, by the mathematician Brahmagupta.",
  "A “googol” is 1 followed by 100 zeros. The search engine Google is named after a misspelling of it.",
  "0! (zero factorial) equals 1 — there's exactly one way to arrange nothing.",
  "The Möbius strip has only one side and one edge. Trace it with a pen and you'll never lift off.",
  "There are exactly five Platonic solids — and the Ancient Greeks proved there can never be a sixth.",
  "A “jiffy” is a real unit of time: in physics it can mean the time light takes to travel one centimetre.",
  "0.999… recurring is exactly equal to 1. Not nearly — exactly.",
  "When Gauss was a boy, he added 1+2+…+100 in seconds by pairing them into fifties: 50 pairs of 101 = 5050.",
  "π (pi) is the ratio of a circle's circumference to its diameter — about 3.14159, and the digits never repeat.",
  "1729 is the “taxicab number”: the smallest number that's the sum of two cubes in two different ways (1³+12³ and 9³+10³).",
  "The Fibonacci sequence (1, 1, 2, 3, 5, 8, 13…) appears in sunflowers, pinecones and spiral shells.",
  "Any even number bigger than 2 is believed to be the sum of two primes — Goldbach's conjecture, still unproven after 280 years.",
  "You only ever need four colours to colour any map so no two neighbours match — proven in 1976, partly by computer.",
  "The golden ratio, φ ≈ 1.618, turns up in art, architecture and the spiral of a nautilus shell.",
  "A “perfect number” equals the sum of its factors (not itself). 6 = 1 + 2 + 3. The next is 28.",
  "The Collatz conjecture: halve a number if it's even or triple-plus-one if it's odd, and repeat — everyone ends at 1, but no one can prove it always does.",
  "In a room of just 23 people, there's a better-than-even chance two share a birthday.",
  "The biggest known prime (a Mersenne prime) has over 41 million digits — printed out, it would fill thousands of books.",
  "The word “hundred” once meant 120 in old English counting — the “long hundred”.",
  "“Googolplex” is 1 followed by a googol of zeros — you could never write it out; there isn't enough room in the universe.",
  "The % sign grew out of the Italian “per cento” — per hundred.",
  "There are more ways to shuffle a deck of 52 cards than there are atoms on Earth — about 8 × 10^67.",
  "Consecutive square numbers differ by the odd numbers: 1, 4, 9, 16… jump by 3, 5, 7, 9…",
  "A “myriad” originally meant exactly 10,000 to the Ancient Greeks, before it came to mean “loads”.",
  "Roman numerals have no symbol for zero — which made arithmetic with them famously painful.",
  "The number 4 is the only number in English spelled with as many letters as its own value.",
  "Negative numbers were once dismissed as “absurd” and “fictitious” by European mathematicians.",
  "A circle has an infinite number of lines of symmetry — every line through its centre is one.",
  "The word “algebra” comes from the Arabic “al-jabr”, meaning “the reunion of broken parts”.",
];
// Six rarity tiers (points; base depth = points × 10 m, before any chain bonus).
const TIERS = [
  { name: "Tiddler", pts: 10, cls: "t0" },
  { name: "Keeper", pts: 15, cls: "t1" },
  { name: "Good catch", pts: 30, cls: "t2" },
  { name: "Rare catch", pts: 60, cls: "t3" },
  { name: "Prize catch", pts: 85, cls: "t4" },
  { name: "Sunken treasure", pts: 100, cls: "t5" },
];
// Ocean zones, spaced so a typical dive (about 2,000 m) reaches the wreck,
// half-way down; the top quarter reach the hadal zone and beyond.
const ZONES = [
  { m: 0, name: "Sunlit shallows" }, { m: 400, name: "Twilight zone" }, { m: 1000, name: "Midnight zone" },
  { m: 1800, name: "The wreck" }, { m: 3000, name: "Hadal zone" }, { m: 4500, name: "Trench floor" },
  { m: 6500, name: "The Abyss" },
];
const ZONE_COLS = ["#8fdcff", "#3d8fe0", "#1d3f93", "#10225f", "#0a1338", "#070b24", "#05061a"];
// The depth gauge reads on a square-root scale, so the busy first few thousand
// metres get room and a typical dive sits mid-gauge.
const mapPos = (m) => Math.sqrt(Math.max(0, Math.min(MAPMAX, m)) / MAPMAX) * 100;
// Endless Dive goes on past the bottom of the sea.
const ZONES_END = [...ZONES, { m: 10900, name: "Challenger Deep" }, { m: 13000, name: "Under the sea bed" }, { m: 16500, name: "The magma caves" }];
const END_MAX = 20000;
const zoneFor = (m, endless) => (endless ? ZONES_END : ZONES).reduce((z, x) => (m >= x.m ? x : z), ZONES[0]);
// Chain multiplier: each consecutive scoring answer adds 12%, capped at ×2.2.
const chainMult = (chain) => Math.min(2.2, 1 + 0.12 * Math.max(0, chain - 1));

/* ---------- seeded RNG so a Daily dive is the same for everyone ---------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rint = (rng, n) => Math.floor(rng() * n);
const pick = (rng, arr) => arr[rint(rng, arr.length)];
function shuffleR(rng, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rint(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const dateSeed = () => { const d = new Date(); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
// Days since epoch — rotates the daily theme so a different one comes up each day.
const dayNumber = () => Math.floor(Date.now() / 86400000);

// A big pool of "name one of these" themes the Dive-Master can write a fresh pack
// for. The daily dive picks one deterministically by the day, so everyone gets the
// same themed dive and it changes every day (ending the repetition). Maths-leaning
// with some STEM/general for variety — all work well with rarity (common→obscure).
const DAILY_THEMES = [
  "prime numbers", "2D shapes", "3D solids", "types of number", "units of length",
  "famous mathematicians", "maths symbols", "number sequences", "Greek letters in maths",
  "branches of maths", "maths constants", "famous theorems", "metric prefixes",
  "angles and lines", "types of triangle", "types of quadrilateral", "fractions and decimals",
  "measuring instruments", "Roman numerals", "square numbers", "units of time",
  "units of mass", "statistics terms", "probability words", "algebra words",
  "chemical elements", "the planets and moons", "famous scientists", "SI units",
  "types of graph or chart", "polygons", "ways to measure temperature", "coins and money",
  "famous number puzzles", "shapes with symmetry", "big numbers", "ways to show data",
  "types of average", "geometry words", "famous equations",
  "number bases", "transformations in maths", "types of angle", "sorting and sets",
];
const themeForDay = () => DAILY_THEMES[dayNumber() % DAILY_THEMES.length];

// A fun default diver name, so a player can post to the leaderboard with no setup
// (and change it if they like). Adjective + sea creature.

/* ---------- maths helpers ---------- */
const rankTier = (frac) => { frac = Math.max(0, Math.min(0.999, frac)); return frac < 0.14 ? 0 : frac < 0.28 ? 1 : frac < 0.5 ? 2 : frac < 0.72 ? 3 : frac < 0.9 ? 4 : 5; };
const factorsOf = (N) => { const f = []; for (let i = 1; i <= N; i++) if (N % i === 0) f.push(i); return f; };
const isPrime = (n) => { if (!Number.isInteger(n) || n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const numOf = (raw) => { const s = String(raw).replace(/[\s,]/g, ""); return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; };
function evalExpr(raw) {
  const s = String(raw).replace(/×/g, "*").replace(/÷/g, "/").trim();
  if (!/^[-+*/(). 0-9]+$/.test(s) || !/[-+*/]/.test(s)) return null;
  try { const v = Function('"use strict";return (' + s + ")")(); return typeof v === "number" && isFinite(v) ? v : null; } catch { return null; }
}
const opCount = (raw) => (String(raw).match(/[-+*/×÷]/g) || []).length;
const gcdN = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; };
// Map maths/Greek symbols to their English names so a typed symbol matches a
// word answer (π ↔ "pi", φ ↔ "phi", ∞ ↔ "infinity"…). Applied after lower-casing,
// which already folds uppercase Greek (Σ→σ, Δ→δ) down to these keys.
const SYMBOLS = { "α": "alpha", "β": "beta", "γ": "gamma", "δ": "delta", "ε": "epsilon", "ζ": "zeta", "η": "eta", "θ": "theta", "ϑ": "theta", "ι": "iota", "κ": "kappa", "λ": "lambda", "μ": "mu", "ν": "nu", "ξ": "xi", "ο": "omicron", "π": "pi", "ϖ": "pi", "ρ": "rho", "σ": "sigma", "ς": "sigma", "τ": "tau", "υ": "upsilon", "φ": "phi", "ϕ": "phi", "χ": "chi", "ψ": "psi", "ω": "omega", "∞": "infinity", "√": "root" };
const SYM_RE = new RegExp("[" + Object.keys(SYMBOLS).join("") + "]", "g");
const normA = (s) => String(s).trim().toLowerCase()
  .replace(SYM_RE, (m) => SYMBOLS[m] || m)  // π → pi, √ → root, etc.
  .replace(/\bsquare root of\b/g, "root")   // "square root of 6" → "root 6"
  .replace(/\bsqrt\b/g, "root")             // "sqrt 6" → "root 6"
  .replace(/['’`]/g, "")          // drop apostrophes: "fermat's" ↔ "fermats"
  .replace(/[-_/]+/g, " ")          // hyphens/slashes → space: "right-angled" ↔ "right angled"
  .replace(/[.,!?;:]+/g, "")        // drop sentence punctuation anywhere
  // American spellings count the same: "liters", "kilometer", "color", "math"
  .replace(/\b(centi|milli|kilo|micro|nano|deci|deca|hecto|)(met|lit)er(s?)\b/g, "$1$2re$3")
  .replace(/\bmath\b/g, "maths").replace(/\bcolor/g, "colour").replace(/\bgray\b/g, "grey").replace(/\bcenter(s?)\b/g, "centre$1")
  .replace(/\broot\s*(\d)/g, "root $1")   // "root6" / "√6" → "root 6" (match the banks)
  .replace(/\s+/g, " ").trim();
const stripArticles = (s) => s.replace(/^(?:the|a|an)\s+/, "");
// Order- and plural-insensitive "same answer" test (both already normA'd).
const singular = (w) => (w.length >= 4 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us")) ? w.slice(0, -1) : w;
const tokenKey = (s) => stripArticles(s).split(" ").filter(Boolean).map(singular).sort().join(" ");
function sameAnswer(a, b) {           // a, b already normA'd
  if (a === b) return true;
  if (stripArticles(a) === stripArticles(b)) return true;
  const ka = tokenKey(a), kb = tokenKey(b);
  return !!ka && ka === kb;
}

// Bounded edit distance: a wrong, missing or extra letter counts one, and so do two
// swapped ("freind"). Bails out as soon as it exceeds `max`.
function editDistance(a, b, max) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  let prev = Array.from({ length: lb + 1 }, (_, i) => i), before = null, bestWas = 0;
  for (let i = 1; i <= la; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], before[j - 2] + 1);
      if (cur[j] < best) best = cur[j];
    }
    if (best > max && bestWas > max - 1) return max + 1;
    before = prev; prev = cur; bestWas = best;
  }
  return prev[lb];
}
// Is a typed word a close-enough spelling of a target word? Thresholds scale with
// length; only for real words (≥4 chars) so single letters / symbols stay exact.
function closeWord(input, target) {
  if (sameAnswer(input, target)) return true;
  const a = stripArticles(input), b = stripArticles(target);
  if (b.length < 4 || a.length < 3) return false;
  const budget = b.length <= 6 ? 1 : b.length <= 10 ? 2 : 3; // more slack for longer words
  return editDistance(a, b, budget) <= budget;
}

// Curated "name one of these" prompt — rarity is how obscure the answer is, not
// how big. groups = [[tier, "comma,separated,accepted,answers"], …]. Accepts an
// exact match, or the nearest accepted answer within a spelling-tolerance budget
// (so "pythagorus" or "isosolese" still score).
// Build a rarity scorer from tiered answer banks. groups = [[tier, "a,b,c"], …].
// Accepts an exact match, or the nearest accepted answer within a spelling budget.
// Match a typed answer against a tiered bank: { tier, word } where word is the
// bank entry it matched (Shoal records it to show the real crowd split).
function bankMatcher(groups) {
  // Read on the first answer, not when the question is made: opening the page
  // makes every question once just to see its wording.
  let map = null;
  const read = () => { map = new Map(); groups.forEach(([tier, words]) => String(words).split(",").forEach((w) => { const k = normA(w); if (k) map.set(k, tier); })); };
  return (raw) => {
    const s = normA(raw); if (!s) return { tier: -1, word: "" };
    if (!map) read();
    if (map.has(s)) return { tier: map.get(s), word: s };
    let bestTier = -1, bestDist = Infinity, bestWord = "";
    const sa = stripArticles(s);
    for (const [k, t] of map) {
      // article/plural/word-order equivalence counts as a perfect match
      if (sameAnswer(s, k)) { if (bestDist > 0) { bestDist = 0; bestTier = t; bestWord = k; } continue; }
      if (k.length < 4) continue;
      const kb = stripArticles(k);
      const budget = kb.length <= 6 ? 1 : kb.length <= 10 ? 2 : 3;
      const d = editDistance(sa, kb, budget);
      if (d <= budget && d < bestDist) { bestDist = d; bestTier = t; bestWord = k; }
    }
    return { tier: bestTier, word: bestWord };
  };
}
function tierScorer(groups) { const m = bankMatcher(groups); return (raw) => m(raw).tier; }
// Title-case a bank answer for display ("reduction formula" → "Reduction formula").
const prettyAns = (s) => { s = String(s).trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
// A compact distribution of this week's dive depths, with the player's own bucket
// highlighted — the "where do I sit?" bell-curve-style comparison on the results.
function depthHistogram(depths, me, title = "This week's dives") {
  const N = 9;
  const max = Math.max(me, ...depths, 1);
  const buckets = new Array(N).fill(0);
  depths.forEach((v) => { buckets[Math.min(N - 1, Math.floor(v / max * N))]++; });
  const meB = Math.min(N - 1, Math.floor(me / max * N));
  const peak = Math.max(1, ...buckets);
  const bars = buckets.map((cnt, i) =>
    `<div class="dd-distbar${i === meB ? " me" : ""}" style="height:${Math.max(6, Math.round(cnt / peak * 100))}%" title="${cnt} dive${cnt === 1 ? "" : "s"}">${i === meB ? '<span class="dd-distyou">You</span>' : ""}</div>`).join("");
  return `<p class="dd-dist-ttl">${title} — your depth is the highlighted bar</p><div class="dd-distbars">${bars}</div><div class="dd-distaxis"><span>shallow</span><span>deep</span></div>`;
}
// A representative deep answer to reveal when a prompt is missed — teaches the
// player a rare answer they could have given. Prefers a "Prize catch"/"Rare catch" tier
// (impressive but learnable) over the very rarest, and never the shallowest.
function deepFromGroups(groups) {
  const byTier = new Map();
  groups.forEach(([t, words]) => { const first = String(words).split(",")[0].trim(); if (first && !byTier.has(t)) byTier.set(t, first); });
  if (!byTier.size) return "";
  for (const t of [4, 3, 5, 2, 1, 0]) if (byTier.has(t)) return `${BULB} You could've said <b>${escapeHtml(prettyAns(byTier.get(t)))}</b> — ${TIERS[t] ? TIERS[t].name : "deeper"}`;
  return "";
}
// Same idea for the numeric factories that score from a value→tier Map.
function deepFromMap(m) {
  const byTier = new Map();
  for (const [val, t] of m) if (!byTier.has(t)) byTier.set(t, val);
  for (const t of [4, 3, 5, 2, 1, 0]) if (byTier.has(t)) return `${BULB} You could've said <b>${escapeHtml(String(byTier.get(t)))}</b> — ${TIERS[t] ? TIERS[t].name : "deeper"}`;
  return "";
}
const TIER_M = new Map(TIERS.map((t) => [t.name, t.pts * 10]));
// "Diplomacy (Sunken treasure)" as "Diplomacy 1,000 m": what it would have scored.
const metresOf = (x) => { const m = /\(([^)]*)\)$/.exec(x); return (m && TIER_M.get(m[1])) || Infinity; };
const inMetres = (x) => { const m = /^(.*?)\s*\(([^)]*)\)$/.exec(x), v = m && TIER_M.get(m[2]); return v ? `<b>${escapeHtml(m[1])}</b> ${v.toLocaleString("en-GB")} m` : `<b>${escapeHtml(x)}</b>`; };
// The rarest few accepted answers, for the "deepest answers" review on the
// results screen (so you can see the clever answers after a dive, not just misses).
function topFromGroups(groups) {
  const byTier = new Map();
  groups.forEach(([t, words]) => { const first = String(words).split(",")[0].trim(); if (first && !byTier.has(t)) byTier.set(t, first); });
  const out = [];
  for (const t of [5, 4, 3, 2, 1, 0]) { if (byTier.has(t)) out.push(prettyAns(byTier.get(t)) + (TIERS[t] ? " (" + TIERS[t].name + ")" : "")); if (out.length >= 3) break; }
  return out;
}
// Flatten tiered groups into the 6-slot CSV array the AI grader expects, so a
// built-in open prompt can ask the Dive-Master to rate a valid-but-unlisted
// answer against the same rarity examples the local matcher uses.
const tiersOf = (groups) => { const a = ["", "", "", "", "", ""]; groups.forEach(([t, w]) => { if (t >= 0 && t < 6) a[t] = String(w); }); return a; };
// The on-screen maths keys go with prompts you answer in numbers or symbols:
// "tucked" (a button to open them) on maths prompts answered in
// words, and "none" on general knowledge and themed ones, unless their answers
// are maths symbols (a famous constant).
const KEYS_GK = /[π√²³^=×÷]/, KEYED = /[π√²³^=+×÷]|^[\d.,/ ]+$/;
function keysFor(p) {
  if (p.numeric || (p.score && p.score.numeric)) return "none";   // a whole number: the ordinary keypad does
  const words = (p.tiers || []).join(",").split(",").map((w) => w.trim()).filter(Boolean), re = p.themed ? KEYS_GK : KEYED;
  const need = words.length ? words.filter((w) => re.test(w)).length > words.length / 20 : !p.worded && !p.themed;
  return need ? "open" : p.themed ? "none" : "tucked";
}
// A line of help under the questions that could be read more than one way.
const TIPS = { "Name a word for the result of a calculation": "Such as “sum”", "Name a word used in algebra": "Such as “equation”", "Name a word used in probability": "Such as “chance”",
  "Name a type of number": "Such as even or prime" };
const L = (text, example, groups, extra = {}) => () => { const match = bankMatcher(groups); return { text, example, score: (raw) => match(raw).tier, match, deep: deepFromGroups(groups), top: topFromGroups(groups), tiers: tiersOf(groups), tip: TIPS[text] || "", ...extra }; };

/* ---------- crowd rarity: what everyone said ----------
   Every accepted answer is saved anonymously, so once a prompt has enough
   answers its rarity comes from real players: the fewer people who gave your
   answer, the deeper it sinks. Until then the hand-made tiers stand in. */
const CROWD_MIN = 30;  // answers on a prompt before the crowd sets the rarity
const CROWD_SHOW = 5;  // answers before the "what divers said" chart appears
// A short key for a prompt: FNV-1a of its normalised text.
const pkOf = (text) => { let h = 0x811c9dc5; for (const ch of normA(String(text).replace(/<[^>]+>/g, ""))) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0"); };
// One spelling per answer, so "pythagorus", "Pythagoras" and "pythagoras " count
// together: the bank entry it matched, the number, the sorted numbers of a
// triple, or else the tidied text.
function canonAnswer(p, raw) {
  const t = String(raw || "").trim().slice(0, 60); if (!t) return null;
  if (p.match) { const m = p.match(t); if (m && m.word) return { ans: m.word.slice(0, 60), disp: prettyAns(m.disp || m.word).slice(0, 60) }; }
  const n = numOf(t); if (Number.isFinite(n)) return { ans: String(n), disp: n.toLocaleString("en-GB") };
  if (/^[\d\s,;.+×x*-]+$/.test(t)) { const ns = (t.match(/\d+(?:\.\d+)?/g) || []).map(Number).sort((a, b) => a - b); if (ns.length > 1) return { ans: ns.join(","), disp: ns.join(", ") }; }
  const s = (p.norm || normA)(t); if (!s) return null;
  return { ans: s.slice(0, 60), disp: prettyAns(t) };
}
// Rarity tier from the share of players who gave this answer; null = not enough answers yet.
function crowdTier(st, ans) {
  if (!st || !(st.total >= CROWD_MIN) || !ans) return null;
  const row = (st.top || []).find((r) => r[0] === ans);
  const n = row ? +row[2] || 0 : 0;
  if (!n) return st.total >= 100 ? 5 : 4;
  const share = n / st.total;
  return share >= 0.2 ? 0 : share >= 0.1 ? 1 : share >= 0.05 ? 2 : share >= 0.02 ? 3 : 4;
}
// An answer the lists don't have, once the checker has said what it means
// ({ tier, as }): it scores and counts as that, so "issocles" is worth what
// "isosceles" is. Nobody else having said it only makes it rare if the checker
// doesn't call it an everyday answer: that's one in other words. Returns
// { tier, canon, crowd } (crowd: how many answers set the tier, or 0).
function judgedScore(p, raw, v, st) {
  let t = -1; if (v.as) { try { t = p.score(v.as); } catch {} }
  const canon = canonAnswer(p, v.as || raw), known = t >= 0, tier = known ? t : v.tier;
  const ct = canon ? crowdTier(st, canon.ans) : null;
  if (ct === null || (!known && v.tier <= 1 && !(st.top || []).some((r) => r[0] === canon.ans))) return { tier, canon, crowd: 0 };
  return { tier: ct, canon, crowd: st.total };
}
// Answers are checked before they're saved, but keep the chart clean regardless.
const RUDE = /\b(?:fuck|shit|cunt|bitch|wank|twat|bollock|bastard|nigg|fag|slut|whore|rape|porn|nazi|hitler|dildo|ballsack|sperm|negro)\w*|\b(?:sex|sexy|cum|cock|piss|tits?|arse|ass|poo|poop|willy)\b/i;
// Unlisted answers that can't be right, so the checker needn't be asked: a rude word,
// "idk", a run of keys, a bare number or a single letter where the list has none, a
// name with no number in it where the prompt asks for one ("a film with a number in its
// title"), the wrong count of letters ("a country with five letters in its name"), a
// name without the word that has to be in it ("something with 'half' in its name"), and
// anything unlisted when the list has every right answer (`full`). Anything that might
// be right still gets checked.
const SHRUG = /^(?:i )?(?:idk|dk|idc|dunno|dont know|do not know|no idea|not sure|no|nope|yes|help|help me|pass|skip|hi|hello|hey|nothing|something|anything|lol|haha+|what|test|testing|hint|ok|okay|bye|please|h+m+|u+m+|me|you|your mum|ur mum|your mom|blah|blah blah|whatever)$/;
const MASH = /([a-z])\1{3}|asdf|sdfg|dfgh|fghj|ghjk|hjkl|qwert|wertyu|zxcv|xcvb|cvbn|^[^aeiouy\d\s]{6,}$/;
const NUM_IN = /\bwith a number (?:in|after)\b/i;
const NUM_WORDS = ["half", "double", "triple", "treble", "dozen", "once", "twice", "pair", "couple", "both", "trio", "quarter", "third", "billion", "million", "thousand", "hundred", "trillion", "zillion", "googol", "infinity", "infinite", "nought", "nil", "none", "solo", "single", "minus", "plus", "percent"];
const NUM_START = /^(?:uni|mono|bi|di|tri|quad|quat|pent|quin|hex|sex|sept|hept|oct|non|deca|deci|duo|cent|kilo|milli|mega|giga|zero|pi$)/;
function hasNumber(raw) {
  const s = numify(raw); if (/\d/.test(s)) return true;
  return s.split(" ").some((w) => NUM_START.test(w) || (w && ROMAN_RE.test(w)) || (w.length >= 3 && [...Object.keys(NW_ALL), ...NUM_WORDS].some((n) => editDistance(w, n, 1) <= (n.length > 3 ? 1 : 0))));
}
const RUDER = /\b(?:fuck|cunt|wank|twat|bollock|nigg|fag|slut|whore|rape|porn|dildo|ballsack|negro)\w*/i; // no title has these; "Sex Education" and "Free Willy" are fair
const LETTERS = /\bwith (?:a )?(three|four|five|six)[- ]letters?\b/i, QUOTED = /\bwith ('[^']+'.*) in (?:it|its|the)\b/i;
function lacksWord(t, raw) {
  const q = QUOTED.exec(t); if (!q) return false;
  const s = normA(raw), n = numify(raw), ws = [...s.split(" "), ...n.split(" ")];
  return ![...q[1].matchAll(/'([^']+)'/g)].some(([, w]) => { const a = normA(w), b = numify(w); return s.includes(a) || n.includes(b) || (b === "100" && /\bcent/.test(s)) || (a.length > 3 && ws.some((x) => x.length > 2 && editDistance(x, a, 1) <= 1)); });
}
function cantBe(p, raw) {
  const s = normA(raw), t = p.text || "";
  if (!s || p.full || (RUDE.test(s) && (!s.includes(" ") || RUDER.test(s))) || SHRUG.test(s) || MASH.test(s)) return true;
  const len = LETTERS.exec(t), abc = stripArticles(s).replace(/[^a-z]/g, "");
  if (len && abc.length !== NW_UNIT[len[1].toLowerCase()]) return true;
  if (/\bpalindrome\b/i.test(t) && [...abc].reverse().join("") !== abc) return true;
  if (lacksWord(t, raw)) return true;
  const words = (p.tiers || []).join(",").split(",").map((w) => normA(w)).filter(Boolean); if (!words.length) return false;
  if (/^\d{1,6}$/.test(String(raw).trim()) && !/number|year|date|day|code|scor|time|measure|temperature|digit|button|fraction|angle|hundred|decimal|unit|song|film|show|book|album/i.test(t) && !words.some((w) => /^\d+$/.test(w))) return true;
  if (p.themed && !/[a-z\d]/i.test(raw)) return true;
  if (/^[a-z]$/.test(s) && !/letter|symbol|prefix|unit|button|numeral|constant|maths|algebra|formula|size/i.test(t) && !words.some((w) => w.length === 1)) return true;
  return NUM_IN.test(t) && !hasNumber(raw);
}
// The counts with your own answer added (the snapshot was taken before you answered).
function crowdRows(st, mine) {
  const rows = ((st && st.top) || []).map(([a, d, n]) => ({ a: String(a), d: String(d || a), n: +n || 0 }));
  let total = (st && st.total) || 0;
  if (mine) { const r = rows.find((x) => x.a === mine.ans); if (r) r.n++; else rows.push({ a: mine.ans, d: mine.disp, n: 1 }); total++; }
  rows.sort((x, y) => y.n - x.n);
  return { rows, total };
}
const pctTxt = (n, total) => { const v = n / Math.max(1, total) * 100; return v >= 1 ? Math.round(v) + "%" : "<1%"; };
function crowdHtml(st, mine) {
  const base = (st && st.total) || 0;
  if (base < CROWD_SHOW) return "";
  const { rows, total } = crowdRows(st, mine);
  const shown = rows.filter((r) => (mine && r.a === mine.ans) || !RUDE.test(r.d)).slice(0, 5);
  const peak = Math.max(1, ...shown.map((r) => r.n));
  const bars = shown.map((r) => {
    const me = mine && r.a === mine.ans;
    return `<div class="dd-cbar${me ? " me" : ""}"><span class="dd-cbar-lbl">${escapeHtml(r.d)}${me ? ' <i>you</i>' : ""}</span><span class="dd-cbar-track"><span class="dd-cbar-fill" style="width:${Math.max(3, Math.round(r.n / peak * 100))}%"></span></span><span class="dd-cbar-pct">${pctTxt(r.n, total)}</span></div>`;
  }).join("");
  let foot = "";
  if (mine && !shown.some((r) => r.a === mine.ans)) {
    const meRow = rows.find((r) => r.a === mine.ans);
    foot = `<p class="dd-crowd-you">${meRow && meRow.n > 1 ? `<b>${escapeHtml(mine.disp)}</b>: ${pctTxt(meRow.n, total)} of divers said it.` : `Nobody else has said <b>${escapeHtml(mine.disp)}</b> yet.`}</p>`;
  }
  return `<p class="dd-crowd-ttl">What divers said${ifCrowd(total, (n) => ` <span>${n} answers</span>`)}</p><div class="dd-cbars">${bars}</div>${foot}`;
}
// "12%" for the results list (your answer counted in).
function saidPct(st, mine) {
  if (!mine || !st || (st.total || 0) < CROWD_SHOW) return "";
  const { rows, total } = crowdRows(st, mine);
  const r = rows.find((x) => x.a === mine.ans);
  return r && r.n > 1 ? pctTxt(r.n, total) : "only you";
}

// The first prompt's four answers to tap (build/divebank.mjs `tap`, common to rare)
// for half of new divers, by the last figure of the browser's own id. ?tap=1 or
// ?tap=0 on the address shows one or the other.
const tapsOf = (p) => { const l = String(p.tap || "").split("|").filter(Boolean).map((w) => ({ w, tier: p.score(w) })); return l.length === 4 && l.every((t, i) => t.tier >= 0 && (!i || t.tier > l[i - 1].tier)) ? l : null; };
const tapFirst = (p) => { if (!p.tap) return false; const q = /[?&]tap=([01])/.exec(location.search); return q ? q[1] === "1" : parseInt(myDeviceId().slice(-1), 16) % 2 === 1; };

// The player's rarest answer in a dive: the smallest share of divers who gave it
// (their own answer counted in), else the highest tier while a prompt has too few
// answers for shares. Only open prompts count (not true/false ones).
function rarestOf(g) {
  let best = null;
  (g.results || []).forEach((r, i) => {
    const p = g.prompts[i];
    if (!r || r.tier < 0 || !r.answer || r.tapped || r.helped || !p || p.oneShot || p.noCrowd) return;
    const st = g.stats && g.stats[p.pk];
    let share = null, n = 0, total = 0;
    if (r.canon && st && (st.total || 0) >= CROWD_SHOW) {
      const cr = crowdRows(st, r.canon), row = cr.rows.find((x) => x.a === r.canon.ans);
      n = row ? row.n : 1; total = cr.total; share = n / Math.max(1, total);
    }
    const c = { i, answer: String(r.answer), tier: r.tier, share, n, total, prompt: p.text };
    const better = !best
      || (c.share != null && (best.share == null || c.share < best.share || (c.share === best.share && c.tier > best.tier)))
      || (c.share == null && best.share == null && c.tier > best.tier);
    if (better) best = c;
  });
  return best;
}
// "only 3% of divers said it" / "nobody else has said it yet"; null when it isn't rare.
function rareStat(rr) {
  if (!rr) return null;
  const tierLine = () => (rr.tier >= 3 ? `a ${TIERS[rr.tier].name.toLowerCase()} answer` : null);
  if (rr.share == null) return tierLine();
  if (rr.n <= 1) return "nobody else has said it yet";
  if (rr.total < 20) return tierLine(); // too few answers for a fair percentage
  return rr.share < 0.25 ? `only ${pctTxt(rr.n, rr.total)} of divers said it` : null;
}
const plainPrompt = (t, max = 70) => { const s = String(us(t || "")).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(); return s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s; };

// Turn an AI theme-pack prompt ({ text, example, tiers:[csv×6], reveal? }) into the
// same prompt shape the dive engine plays, scored locally by the shared tier scorer.
function aiPrompt(p) {
  const groups = (p.tiers || []).slice(0, 6).map((csv, i) => [i, csv]);
  // Keep the raw tier banks on the prompt so a practice dive can ask the AI to
  // grade a plausible answer the local matcher didn't recognise.
  const match = bankMatcher(groups);
  return { text: String(p.text || "Name one"), themed: true, example: p.example || "name one — rarer answers score more", score: (raw) => match(raw).tier, match, deep: deepFromGroups(groups), top: topFromGroups(groups), reveal: p.reveal || "", tiers: (p.tiers || []).slice(0, 6), aiGraded: true };
}

/* ---------- SVG diagram helpers (theme-aware via currentColor) ---------- */
const ACC = "#4f96e6"; // accent used for shading / markers in both themes
function svgWrap(inner, vb = "0 0 220 160") { return `<svg viewBox="${vb}" class="dd-svg" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`; }
// An angle at a vertex: ray along the +x axis and a second ray `deg` above it.
function svgAngle(deg) {
  const vx = 34, vy = 118, len = 150, rad = deg * Math.PI / 180;
  const x3 = (vx + len * Math.cos(rad)).toFixed(1), y3 = (vy - len * Math.sin(rad)).toFixed(1);
  const ar = 30, ax = vx + ar, ay = vy, bx = (vx + ar * Math.cos(rad)).toFixed(1), by = (vy - ar * Math.sin(rad)).toFixed(1);
  const large = deg > 180 ? 1 : 0;
  const marker = Math.abs(deg - 90) < 0.5
    ? `<path d="M${vx + 16} ${vy} L${vx + 16} ${vy - 16} L${vx} ${vy - 16}" fill="none" stroke="${ACC}" stroke-width="2.4"/>`
    : `<path d="M ${ax} ${ay} A ${ar} ${ar} 0 ${large} 0 ${bx} ${by}" fill="none" stroke="${ACC}" stroke-width="2.6"/>`;
  return svgWrap(`
    <line x1="${vx}" y1="${vy}" x2="${vx + len}" y2="${vy}" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
    <line x1="${vx}" y1="${vy}" x2="${x3}" y2="${y3}" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
    ${marker}<circle cx="${vx}" cy="${vy}" r="3.6" fill="currentColor"/>`, "0 0 200 150");
}
// A regular polygon with n sides, centred.
function svgPolygon(n, rot = -90) {
  const cx = 100, cy = 78, r = 58, pts = [];
  for (let i = 0; i < n; i++) { const a = (rot + i * 360 / n) * Math.PI / 180; pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`); }
  return svgWrap(`<polygon points="${pts.join(" ")}" fill="${ACC}22" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>`, "0 0 200 156");
}
// A bar split into `parts` equal pieces with `shaded` filled.
function svgFractionBar(parts, shaded) {
  const x0 = 18, y0 = 54, w = 184, h = 52, pw = w / parts, cells = [];
  for (let i = 0; i < parts; i++) cells.push(`<rect x="${(x0 + i * pw).toFixed(1)}" y="${y0}" width="${pw.toFixed(1)}" height="${h}" fill="${i < shaded ? ACC : "transparent"}" stroke="currentColor" stroke-width="2"/>`);
  return svgWrap(cells.join(""), "0 0 220 160");
}
// A triangle given three vertices [[x,y],…].
function svgTriangle(pts) {
  return svgWrap(`<polygon points="${pts.map((p) => p.join(",")).join(" ")}" fill="${ACC}22" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>`, "0 0 200 150");
}
// A labelled rectangle (a wide × b tall, in "units").
function svgRect(a, b) {
  const x0 = 28, y0 = 26, w = Math.min(150, 20 + a * 11), h = Math.min(104, 16 + b * 11);
  return svgWrap(`
    <rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${ACC}1f" stroke="currentColor" stroke-width="3"/>
    <text x="${x0 + w / 2}" y="${y0 + h + 20}" text-anchor="middle" fill="currentColor" font-size="17" font-weight="700">${a}</text>
    <text x="${x0 + w + 16}" y="${y0 + h / 2 + 5}" text-anchor="middle" fill="currentColor" font-size="17" font-weight="700">${b}</text>`, "0 0 210 160");
}
// A small coordinate grid (0..g) with one plotted point.
function svgGridPoint(px, py, g = 6) {
  const o = 24, step = 168 / g, X = (v) => o + v * step, Y = (v) => o + (g - v) * step, lines = [];
  for (let i = 0; i <= g; i++) { lines.push(`<line x1="${X(i)}" y1="${Y(0)}" x2="${X(i)}" y2="${Y(g)}" stroke="currentColor" stroke-width="${i === 0 ? 2.4 : 1}" opacity="${i === 0 ? 1 : .3}"/>`); lines.push(`<line x1="${X(0)}" y1="${Y(i)}" x2="${X(g)}" y2="${Y(i)}" stroke="currentColor" stroke-width="${i === 0 ? 2.4 : 1}" opacity="${i === 0 ? 1 : .3}"/>`); }
  return svgWrap(`${lines.join("")}<circle cx="${X(px)}" cy="${Y(py)}" r="6" fill="${ACC}" stroke="currentColor" stroke-width="2"/>`, "0 0 216 216");
}

/* ---------- maths facts (one shot) ---------- */
const TF = [
  ["True or false: zero is an even number.", true, "True — zero is even. It's a multiple of 2 and sits between two odd numbers."],
  ["True or false: every prime number is odd.", false, "False — 2 is prime and even. It's the only even prime."],
  ["True or false: the angles inside a triangle always add up to 180°.", true, "True on flat paper — in ordinary (Euclidean) geometry a triangle's angles total 180°."],
  ["True or false: 1 is a prime number.", false, "False — a prime has exactly two factors. 1 has only one, so it's not prime."],
  ["True or false: 0.999… (going on forever) is exactly equal to 1.", true, "True — they are two ways of writing the very same number."],
  ["True or false: a square is also a rectangle.", true, "True — a square is a rectangle that happens to have all sides equal."],
  ["True or false: multiplying two negative numbers gives a negative.", false, "False — two negatives multiply to a positive."],
  ["True or false: pi is exactly equal to 22/7.", false, "False — 22/7 is just a handy approximation. Pi never ends or repeats."],
  ["True or false: there is a largest prime number.", false, "False — Euclid proved over 2000 years ago that the primes never run out."],
  ["True or false: all squares are rhombuses.", true, "True — a rhombus has four equal sides, and so does a square."],
  ["True or false: apart from 5 itself, a prime number can end in a 5.", false, "False — anything else ending in 5 divides by 5, so it can't be prime."],
  ["True or false: a googol is bigger than the number of atoms in the observable universe.", true, "True — a googol is about 10^100, well past the roughly 10^80 atoms out there."],
  ["True or false: there are exactly five Platonic solids.", true, "True — the cube, tetrahedron, octahedron, dodecahedron and icosahedron. There can be no sixth."],
  ["True or false: a Möbius strip has two sides.", false, "False — it has only one side and one edge. That's what makes it famous."],
  ["True or false: 0! (zero factorial) equals 1.", true, "True — by convention, and because there's exactly one way to arrange nothing."],
  ["True or false: every map can be coloured with just four colours so no neighbours match.", true, "True — the four colour theorem, proved in 1976."],
  ["True or false: a prime number can be negative.", false, "False — primes are defined among the whole numbers greater than 1."],
  ["True or false: the diagonals of a rhombus cross at right angles.", true, "True — a rhombus's diagonals always meet at 90°."],
];
const RECALL = [
  ["How many degrees are there in a full turn?", ["360"], "A full turn is 360°.", 2],
  ["How many sides does a hexagon have?", ["6", "six"], "A hexagon has 6 sides.", 1],
  ["What is pi to the nearest whole number?", ["3"], "Pi ≈ 3.14159…, which rounds to 3.", 2],
  ["Each angle of an equilateral triangle is how many degrees?", ["60"], "180 ÷ 3 = 60° in each corner.", 2],
  ["How many faces does a cube have?", ["6", "six"], "A cube has 6 square faces.", 1],
  ["What is the only even prime number?", ["2", "two"], "2 — every other even number divides by 2.", 2],
  ["The angles inside a quadrilateral add up to how many degrees?", ["360"], "Any four-sided shape's angles total 360°.", 2],
  ["How many millimetres are there in one metre?", ["1000"], "1000 mm make a metre.", 2],
  ["What is the name for the longest side of a right-angled triangle?", ["hypotenuse"], "The hypotenuse — always opposite the right angle.", 3],
  ["How many lines of symmetry does a regular pentagon have?", ["5", "five"], "A regular pentagon has 5 lines of symmetry.", 3],
  ["How many edges does a cube have?", ["12", "twelve"], "A cube has 12 edges.", 3],
  ["What is 3 cubed (3³)?", ["27"], "3 × 3 × 3 = 27.", 2],
  ["Angles on a straight line add up to how many degrees?", ["180"], "Angles on a straight line total 180°.", 1],
  ["How many vertices (corners) does a cube have?", ["8", "eight"], "A cube has 8 vertices.", 2],
  ["What is the next prime number after 7?", ["11", "eleven"], "11 — 8, 9 and 10 all have other factors.", 2],
  ["How many degrees in a right angle?", ["90"], "A right angle is 90°.", 1],
];

/* ---------- prompt factories, tagged by category for a balanced dive ----------
   cat: "know" (breadth), "num" (insight numbers), "fact" (one-shot facts),
   "img" (drawn SVG diagrams). make: rng -> { text, example, score, svg?, oneShot?, reveal? } */
const F = (cat, make) => ({ cat, make });
const FACTORIES = [
  // ===== Breadth of knowledge — the deepest answer is the most obscure one =====
  F("know", L("Name a famous mathematician", "e.g. Pythagoras, Newton, Ada Lovelace…", [
    [0, "pythagoras, newton, isaac newton, einstein, albert einstein"],
    [1, "euclid, archimedes, galileo, fibonacci"],
    [2, "pascal, blaise pascal, descartes, rene descartes, ada lovelace, lovelace, alan turing, turing, florence nightingale, nightingale, katherine johnson"],
    [3, "gauss, carl gauss, euler, leonhard euler, leibniz, fermat, pierre de fermat, napier, john napier, mandelbrot, benoit mandelbrot, babbage, charles babbage, boole, george boole"],
    [4, "hypatia, ramanujan, srinivasa ramanujan, cantor, georg cantor, riemann, bernhard riemann, al-khwarizmi, al khwarizmi, hilbert, david hilbert, bernoulli, laplace, sophie germain, germain, poincare, henri poincare"],
    [5, "emmy noether, noether, godel, gödel, kurt godel, maryam mirzakhani, mirzakhani, galois, evariste galois, andrew wiles, wiles, grothendieck, erdos, paul erdos"],
  ])),
  F("know", L("Name a 2D shape", "e.g. triangle, square, hexagon…", [
    [0, "triangle, square, circle"],
    [1, "rectangle, pentagon, hexagon, oval, star"],
    [2, "octagon, rhombus, trapezium, parallelogram, kite, ellipse, semicircle, diamond"],
    [3, "heptagon, nonagon, decagon, quadrilateral, trapezoid, crescent"],
    [4, "hendecagon, dodecagon, undecagon, scalene triangle, isosceles triangle, equilateral triangle"],
    [5, "icosagon, chiliagon, reuleaux triangle, annulus, pentadecagon"],
  ])),
  F("know", L("Name a 3D shape (a solid)", "e.g. cube, sphere, cylinder…", [
    [0, "cube, sphere, cylinder"],
    [1, "cone, pyramid, cuboid, prism"],
    [2, "triangular prism, square-based pyramid, square based pyramid, hemisphere, tetrahedron"],
    [3, "octahedron, torus, pentagonal prism, hexagonal prism"],
    [4, "dodecahedron, icosahedron, frustum, ellipsoid"],
    [5, "icosidodecahedron, rhombicuboctahedron, stellated dodecahedron"],
  ])),
  F("know", L("Name a type of number", "e.g. even, odd, prime, square…", [
    [0, "even, odd, prime, whole"],
    [1, "square, negative, decimal, fraction, positive, integer, cube"],
    [2, "multiple, factor, rational, mixed number, improper fraction, natural, real"],
    [3, "irrational, triangular, fibonacci, factorial, surd, recurring, imaginary"],
    [4, "perfect, palindromic, abundant, deficient, complex, transcendental, happy"],
    [5, "mersenne, mersenne prime, amicable, narcissistic, catalan, pronic, vampire, taxicab"],
  ])),
  F("know", L("Name a unit of length", "e.g. metre, centimetre, mile…", [
    [0, "metre, meter, centimetre, centimeter, cm, kilometre, kilometer, km"],
    [1, "millimetre, millimeter, mm, mile, inch, foot, feet"],
    [2, "yard, micrometre, micron, hand, decimetre, decimeter"],
    [3, "nanometre, nautical mile, light year, lightyear, chain, thou, mil, hectometre, decametre"],
    [4, "furlong, fathom, cubit, league, rod, pole, perch, span, ell, link"],
    [5, "angstrom, parsec, astronomical unit, planck length, picometre, femtometre, barleycorn, pica, megaparsec"],
  ])),
  F("know", L("Name a maths symbol or operation", "e.g. plus, minus, equals…", [
    [0, "plus, +, minus, -, times, ×, multiply, divide, ÷, add, subtract"],
    [1, "equals, =, percent, %, percentage, square root, √, root, decimal point, point"],
    [2, "pi, π, infinity, ∞, degree, degrees, °, less than, <, greater than, >, squared, power, index"],
    [3, "sigma, σ, sum, factorial, !, plus minus, ±, plus-minus, theta, θ, delta, δ, not equal, ≠, approximately, ≈"],
    [4, "integral, ∫, therefore, ∴, proportional, ∝, congruent, ≅, intersection, ∩, union, ∪, nabla, ∇"],
    [5, "aleph, ℵ, partial, ∂, contour integral, ∮, for all, ∀, there exists, ∃"],
  ])),
  F("know", L("Name a branch of maths you could study", "e.g. algebra, geometry, statistics…", [
    [0, "algebra, geometry, arithmetic, fractions, shape"],
    [1, "trigonometry, statistics, probability, ratio, measures, number, graphs, data"],
    [2, "calculus, sequences, vectors, mensuration, coordinate geometry"],
    [3, "mechanics, matrices, differentiation, integration, logarithms, surds"],
    [4, "topology, number theory, set theory, combinatorics, game theory, graph theory"],
    [5, "group theory, chaos theory, cryptography, non-euclidean geometry, measure theory, abstract algebra"],
  ])),
  F("know", L("Name a metric prefix", "e.g. kilo, centi, milli…", [
    [0, "kilo, centi, milli"],
    [1, "mega, giga, micro"],
    [2, "deci, deca, deka, nano, tera"],
    [3, "pico, peta, hecto"],
    [4, "femto, exa, atto"],
    [5, "zetta, yotta, zepto, yocto, ronna, quetta"],
  ])),
  F("know", L("Name a famous maths constant or number", "e.g. pi, zero, e…", [
    [0, "pi, π, zero, one"],
    [1, "e, infinity, ∞, ten"],
    [2, "golden ratio, phi, φ, googol"],
    [3, "tau, τ, root two, square root of two, √2, imaginary unit, i, euler's number"],
    [4, "euler-mascheroni, euler mascheroni, gamma constant, silver ratio, aleph, aleph null"],
    [5, "feigenbaum, feigenbaum constant, apery, apéry, apery's constant, catalan's constant, graham's number, chaitin's constant"],
  ])),
  F("know", L("Name a mathematical theorem", "e.g. Pythagoras' theorem…", [
    [0, "pythagoras, pythagoras theorem, pythagoras' theorem, pythagorean theorem"],
    [1, "fermat's last theorem, fermats last theorem, binomial theorem"],
    [2, "remainder theorem, factor theorem, angle sum, circle theorems, triangle inequality"],
    [3, "four colour theorem, four color theorem, fundamental theorem of arithmetic, fundamental theorem of calculus, intermediate value theorem"],
    [4, "godel's incompleteness, gödel's incompleteness, incompleteness theorem, central limit theorem, bayes theorem, bayes' theorem, green's theorem"],
    [5, "bolzano-weierstrass, stokes theorem, stokes' theorem, noether's theorem, fermat's little theorem, chinese remainder theorem, ham sandwich theorem"],
  ])),
  F("know", L("Name a Greek letter used in maths", "e.g. pi, theta, sigma…", [
    [0, "pi, π, theta, θ"],
    [1, "alpha, α, beta, β, delta, δ, sigma, σ, omega, ω"],
    [2, "gamma, γ, lambda, λ, mu, μ, phi, φ, tau, τ"],
    [3, "epsilon, ε, rho, ρ, psi, ψ, chi, χ, eta, η, zeta, ζ"],
    [4, "xi, ξ, upsilon, υ, nu, ν, iota, ι, kappa, κ"],
    [5, "digamma, koppa, sampi, stigma, omicron"],
  ])),
  F("know", L("Name a famous number sequence", "e.g. Fibonacci, square numbers…", [
    [0, "fibonacci, even numbers, odd numbers, counting numbers"],
    [1, "square numbers, prime numbers, multiples, powers of two, powers of 2"],
    [2, "triangular numbers, cube numbers, arithmetic sequence, geometric sequence"],
    [3, "lucas, lucas numbers, catalan, catalan numbers, pascal's triangle, factorials"],
    [4, "padovan, pell, pell numbers, perfect numbers, harmonic sequence"],
    [5, "recaman, recamán, look and say, sylvester, golomb, kolakoski"],
  ])),
  F("know", L("Name a maths paradox or famous puzzle", "e.g. the Monty Hall problem…", [
    [0, "monty hall, monty hall problem"],
    [1, "birthday problem, birthday paradox, zeno, zeno's paradox"],
    [2, "prisoner's dilemma, pigeonhole, pigeonhole principle, tower of hanoi, towers of hanoi"],
    [3, "russell's paradox, russell paradox, grandfather paradox, simpson's paradox, simpsons paradox"],
    [4, "banach-tarski, banach tarski, hilbert's hotel, hilbert hotel, st petersburg paradox"],
    [5, "berry paradox, grelling, richard paradox, two envelopes, newcomb's paradox"],
  ])),
  F("know", L("Name a mathematical or measuring instrument", "e.g. ruler, protractor, compass…", [
    [0, "ruler, calculator, protractor"],
    [1, "compass, compasses, pair of compasses, set square, abacus"],
    [2, "slide rule, callipers, caliper, calipers, dividers, tape measure"],
    [3, "sextant, planimeter, theodolite, nomogram"],
    [4, "astrolabe, pantograph, spirograph, napier's bones, napiers bones"],
    [5, "quadrant, armillary sphere, slide chart, opisometer"],
  ])),
  // ===== Insight-based numbers — the clever answer is NOT the biggest one =====
  F("num", (rng) => { const N = pick(rng, [16, 18, 20, 24, 28, 30, 36, 40, 42, 48, 60]); const facs = factorsOf(N);
    const dfac = facs.filter((f) => ![1, 2, 3, 5, 10, N, N / 2].includes(f)).sort((a, b) => Math.abs(a - Math.sqrt(N)) - Math.abs(b - Math.sqrt(N)))[0];
    return { text: `Name a factor of ${N}`, example: `divides exactly into ${N} — the factors people forget run deepest`, numeric: true,
      deep: dfac ? `${BULB} You could've said <b>${dfac}</b> — a factor people forget` : "",
      score(raw) { const n = numOf(raw); if (!Number.isInteger(n) || n < 1 || N % n !== 0) return -1;
        if (n === 1 || n === 2) return 0;
        if (n === N || n === N / 2) return 1;
        if (n === 3 || n === 5 || n === 10) return 2;
        const inner = facs.filter((f) => ![1, 2, 3, 5, 10, N, N / 2].includes(f)).sort((a, b) => Math.abs(a - Math.sqrt(N)) - Math.abs(b - Math.sqrt(N)));
        const i = inner.indexOf(n); if (i < 0) return 3;
        return Math.min(5, 3 + Math.round((i / Math.max(1, inner.length - 1)) * 2));
      } }; }),
  F("num", (rng) => { const N = pick(rng, [12, 16, 20, 24, 36, 40, 48, 100]);
    return { text: `Make ${N} — type a calculation that equals ${N}`, example: "cleverer sums sink deeper: 2 × 3 × 4 beats 50 − 2",
      deep: `${BULB} A longer product (e.g. with × and several steps) sinks deeper than a plain sum`, noCrowd: true,
      score(raw) { const v = evalExpr(raw); if (v === null || Math.abs(v - N) > 1e-9) return -1; const c = opCount(raw); let t = c <= 1 ? 0 : c === 2 ? 2 : c === 3 ? 3 : c === 4 ? 4 : 5; if (/[*/×÷]/.test(String(raw))) t = Math.min(5, t + 1); return t; } }; }),
  F("num", () => ({ text: "Name a Pythagorean triple — whole numbers where a² + b² = c²", example: "3, 4, 5 is the famous one; the rarer triples go deeper",
    deep: `${BULB} You could've said a primitive like <b>5, 12, 13</b> — Prize catch`,
    score(raw) { const parts = String(raw).split(/[\s,]+/).map(Number).filter((x) => Number.isInteger(x) && x > 0); if (parts.length !== 3) return -1; const s = parts.slice().sort((x, y) => x - y); const [a, b, c] = s; if (a * a + b * b !== c * c) return -1; const g = gcdN(a, gcdN(b, c)); if (a / g === 3 && b / g === 4 && c / g === 5) return g === 1 ? 0 : 1; return Math.min(5, 2 + Math.round(Math.min(1, (c / g - 13) / 30) * 3)); } })),
  F("num", () => { const m = new Map([[4, 0], [16, 1], [36, 2], [64, 4]]);
    return { text: "Name a number that is both square and even (under 100)", example: "e.g. 4, 16…", deep: deepFromMap(m), numeric: true,
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[1, 1], [64, 3], [729, 5]]);
    return { text: "Name a number that is both a square and a cube (under 1000)", example: "trickier than it looks — e.g. 1, 64…", deep: deepFromMap(m), numeric: true,
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[12, 0], [24, 1], [36, 2], [48, 2], [60, 3], [72, 3], [84, 4], [96, 5]]);
    return { text: "Name a number that is a multiple of both 3 and 4 (under 100)", example: "e.g. 12, 24…", deep: deepFromMap(m), numeric: true,
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[4, 0], [9, 1], [25, 2], [49, 3], [121, 4], [169, 5]]);
    return { text: "Name a number with exactly three factors", example: "they're the squares of primes — e.g. 4, 9…", tip: "4 works: 1, 2 and 4", deep: deepFromMap(m), numeric: true, score: mapScore(m, (n) => n < 1e12 && isPrime(Math.sqrt(n))) }; }),
  F("num", () => { const m = new Map([[1, 0], [3, 0], [6, 1], [10, 1], [15, 2], [21, 2], [28, 3], [36, 3], [45, 4], [55, 5], [66, 5]]);
    return { text: "Name a triangular number", example: "1, 3, 6, 10… (dots that stack into a triangle)", tip: "Dots that stack in a triangle: 1, 3, 6…", deep: deepFromMap(m), numeric: true, score: mapScore(m, (n) => n > 0 && n < 1e12 && Number.isInteger(Math.sqrt(8 * n + 1))) }; }),
  F("num", (rng) => { const K = pick(rng, [6, 8, 12, 18]); const vals = []; for (let n = 10; n <= 99; n++) { const t = Math.floor(n / 10), u = n % 10; if (t * u === K) vals.push(n); }
    const m = new Map(vals.map((v, i) => [v, Math.min(5, 1 + Math.round((i / Math.max(1, vals.length - 1)) * 4))]));
    return { text: `Name a 2-digit number whose digits multiply to ${K}`, example: `e.g. for 6: 16, 23, 32…`, deep: deepFromMap(m), numeric: true,
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[2, 0], [3, 0], [5, 0], [7, 1], [11, 1], [13, 2], [17, 2], [19, 2], [23, 3], [29, 3], [31, 3], [37, 4], [41, 4], [43, 4], [47, 4], [53, 5], [59, 5], [61, 5], [67, 5], [71, 5], [73, 5], [79, 5], [83, 5], [89, 5], [97, 5]]);
    return { text: "Name a two-digit prime number", example: "11, 13, 17… the awkward ones go deeper", deep: deepFromMap(m), numeric: true,
      score(raw) { const n = numOf(raw); if (!isPrime(n) || n < 10 || n > 99) return -1; return m.has(n) ? m.get(n) : 5; } }; }),
  // ===== More breadth — part of the open rarity pool =====
  F("know", L("Name a part of a circle", "e.g. radius, diameter, circumference…", [
    [0, "radius, diameter, circumference, centre, center"],
    [1, "arc, sector, chord"],
    [2, "segment, tangent, semicircle"],
    [3, "secant, quadrant, apothem"],
    [4, "annulus, latus rectum, circular sector"],
    [5, "osculating circle, radical axis, power of a point, directrix"],
  ])),
  F("know", L("Name a type of triangle", "e.g. equilateral, isosceles, scalene…", [
    [0, "equilateral, isosceles, scalene"],
    [1, "right, right-angled, right angled, acute"],
    [2, "obtuse, equiangular"],
    [3, "acute-angled, obtuse-angled, oblique"],
    [4, "degenerate, pedal, medial"],
    [5, "heronian, orthic, golden triangle"],
  ])),
  F("know", L("Name a type of quadrilateral", "e.g. square, rectangle, rhombus…", [
    [0, "square, rectangle"],
    [1, "rhombus, parallelogram, trapezium, trapezoid"],
    [2, "kite, oblong"],
    [3, "isosceles trapezium, right trapezium, cyclic quadrilateral"],
    [4, "tangential quadrilateral, orthodiagonal quadrilateral, crossed quadrilateral"],
    [5, "bicentric quadrilateral, harmonic quadrilateral, ex-tangential quadrilateral"],
  ])),
  F("know", L("Name a trigonometric function", "e.g. sine, cosine, tangent…", [
    [0, "sin, sine, cos, cosine, tan, tangent"],
    [1, "cosec, cosecant, csc, sec, secant, cot, cotangent"],
    [2, "arcsin, arccos, arctan, inverse sine, inverse cosine, inverse tangent"],
    [3, "sinh, cosh, tanh, hyperbolic sine, hyperbolic cosine"],
    [4, "arsinh, arcosh, artanh, cosech, sech, coth"],
    [5, "versine, haversine, exsecant, coversine"],
  ])),
  F("know", L("Name an average or a measure of spread", "e.g. mean, median, mode, range…", [
    [0, "mean, average, median, mode, range"],
    [1, "quartile, interquartile range, iqr"],
    [2, "variance, standard deviation, percentile"],
    [3, "weighted mean, geometric mean, harmonic mean"],
    [4, "mean absolute deviation, root mean square, midrange"],
    [5, "skewness, kurtosis, trimmed mean, winsorized mean"],
  ])),
  F("know", L("Name a type of graph or chart", "e.g. bar chart, pie chart, line graph…", [
    [0, "bar chart, bar graph, pie chart, line graph"],
    [1, "pictogram, scatter graph, scatter plot, frequency table"],
    [2, "histogram, frequency polygon, dot plot"],
    [3, "box plot, box and whisker, cumulative frequency, stem and leaf"],
    [4, "bubble chart, radar chart, population pyramid"],
    [5, "violin plot, ogive, pareto chart, nightingale rose"],
  ])),
  F("know", L("Name a geometric transformation", "e.g. translation, rotation, reflection…", [
    [0, "translation, rotation, reflection"],
    [1, "enlargement, scaling, dilation"],
    [2, "stretch, shear"],
    [3, "glide reflection, spiral similarity"],
    [4, "homothety, similarity transformation"],
    [5, "inversion, mobius transformation, affine transformation"],
  ])),
  F("know", L("Name a famous maths problem or conjecture", "e.g. the Goldbach conjecture…", [
    [0, "goldbach, goldbach conjecture, goldbach's conjecture"],
    [1, "collatz, collatz conjecture, twin prime, twin prime conjecture"],
    [2, "riemann hypothesis, p versus np, p vs np"],
    [3, "navier-stokes, navier stokes, poincare conjecture, hodge conjecture"],
    [4, "birch and swinnerton-dyer, yang-mills, yang mills, abc conjecture"],
    [5, "beal conjecture, legendre's conjecture, erdos-straus, four exponentials"],
  ])),
  F("know", L("Name a number base or numeral system", "e.g. binary, decimal, hexadecimal…", [
    [0, "binary, decimal, base 10, base ten, base 2, base two"],
    [1, "hexadecimal, hex, base 16, octal, base 8"],
    [2, "roman numerals, tally, unary"],
    [3, "duodecimal, base 12, ternary, base 3, quaternary"],
    [4, "vigesimal, base 20, senary, base 6, septenary"],
    [5, "sexagesimal, base 60, balanced ternary, negabinary, factorial base"],
  ])),
  F("know", L("Name a type of angle", "e.g. acute, right, obtuse, reflex…", [
    [0, "acute, right, obtuse"],
    [1, "reflex, straight"],
    [2, "full turn, complete angle, complementary, supplementary"],
    [3, "vertically opposite, alternate, corresponding, co-interior"],
    [4, "exterior, interior, adjacent, oblique"],
    [5, "dihedral, solid angle, subtended, inscribed angle"],
  ])),
  F("know", L("Name a set theory or logic term", "e.g. union, intersection, subset…", [
    [0, "set, element, union, intersection"],
    [1, "subset, empty set, null set, member"],
    [2, "complement, universal set, venn diagram, disjoint"],
    [3, "cardinality, power set, proper subset, superset"],
    [4, "bijection, injection, surjection, countable"],
    [5, "aleph null, continuum, well-ordering, transfinite, axiom of choice"],
  ])),
  F("know", L("Name a word for the result of a calculation", "e.g. sum, difference, product…", [
    [0, "sum, difference, product, total"],
    [1, "quotient, remainder, factor, multiple"],
    [2, "power, square, cube, root, square root"],
    [3, "reciprocal, modulus, absolute value"],
    [4, "residue, determinant, logarithm"],
    [5, "cross product, dot product, wedge product"],
  ])),
  F("know", L("Name a type of symmetry", "e.g. line symmetry, rotational symmetry…", [
    [0, "line symmetry, reflective symmetry, rotational symmetry"],
    [1, "reflection symmetry, mirror symmetry, point symmetry"],
    [2, "translational symmetry, axis of symmetry, order of rotational symmetry"],
    [3, "plane of symmetry, radial symmetry, bilateral symmetry"],
    [4, "glide symmetry, scale symmetry, chiral symmetry"],
    [5, "fractal symmetry, gauge symmetry, crystallographic symmetry"],
  ])),
  F("know", L("Name a named large number", "e.g. million, billion, googol…", [
    [0, "hundred, thousand, million"],
    [1, "billion, trillion, milliard"],
    [2, "quadrillion, quintillion, googol"],
    [3, "sextillion, septillion, octillion, googolplex"],
    [4, "nonillion, decillion, centillion"],
    [5, "graham's number, tree three, tree(3), skewes number, moser's number"],
  ])),
  F("know", L("Name a unit of angle", "e.g. degree, radian…", [
    [0, "degree, degrees, radian, radians"],
    [1, "right angle, turn, revolution"],
    [2, "gradian, grad, gon, arcminute, minute of arc"],
    [3, "arcsecond, second of arc, milliradian, mil"],
    [4, "quadrant, sextant, octant, point"],
    [5, "binary radian, brad, angular mil"],
  ])),
  // ===== More insight numbers — part of the open rarity pool =====
  F("num", () => { const m = new Map([[1, 0], [4, 0], [9, 0], [16, 0], [25, 1], [36, 1], [49, 1], [64, 2], [81, 2], [100, 2], [121, 3], [144, 3], [169, 4], [196, 5]]);
    return { text: "Name a square number (under 200)", example: "1, 4, 9, 16… the bigger ones go deeper", deep: deepFromMap(m), numeric: true,
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[1, 0], [8, 0], [27, 1], [64, 2], [125, 3], [216, 3], [343, 4], [512, 4], [729, 5]]);
    return { text: "Name a cube number (under 1000)", example: "1, 8, 27, 64…", tip: "Like 8, which is 2 × 2 × 2", deep: deepFromMap(m), numeric: true, score: mapScore(m, (n) => m.has(n)) }; }),
  F("num", () => { const m = new Map([[2, 0], [4, 0], [8, 0], [16, 1], [32, 1], [64, 2], [1, 3], [128, 3], [256, 3], [512, 4], [1024, 5]]);
    return { text: "Name a power of 2", example: "2, 4, 8, 16… doubling each time", tip: "Keep doubling: 2, 4, 8…", deep: deepFromMap(m), numeric: true, score: mapScore(m, isPow2) }; }),
  F("num", () => { const vals = [9, 18, 27, 36, 45, 54, 63, 72, 81, 90, 99]; const m = new Map(vals.map((v, i) => [v, Math.min(5, Math.round(i / (vals.length - 1) * 5))]));
    return { text: "Name a multiple of 9 (under 100)", example: "9, 18, 27…", deep: deepFromMap(m), numeric: true,
      score(raw) { const n = numOf(raw); return n % 9 === 0 && n >= 9 && n < 100 ? (m.has(n) ? m.get(n) : 3) : -1; } }; }),
  F("num", () => { const m = new Map([[1, 0], [2, 0], [3, 0], [5, 1], [8, 1], [13, 2], [21, 2], [0, 3], [34, 3], [55, 3], [89, 4], [144, 4], [233, 5], [377, 5]]);
    return { text: "Name a Fibonacci number", example: "1, 2, 3, 5, 8, 13… add the last two", tip: "Add the last two: 1, 2, 3, 5…", deep: deepFromMap(m), numeric: true, score: mapScore(m, isFib) }; }),
  F("num", () => { const m = new Map([[6, 0], [28, 1], [496, 3], [8128, 5]]);
    return { text: "Name a perfect number — it equals the sum of its factors", example: "6 = 1 + 2 + 3…", tip: "6 works: 1 + 2 + 3", deep: deepFromMap(m), numeric: true, score: mapScore(m, (n) => m.has(n) || n === 33550336 || n === 8589869056 || n === 137438691328) }; }),
  F("num", () => { const m = new Map([[1, 0], [2, 0], [6, 1], [24, 2], [120, 3], [720, 4], [5040, 5]]);
    return { text: "Name a factorial (1, 2, 6, 24…)", example: "1×2×3×… — 3! = 6", tip: "Like 6, which is 1 × 2 × 3", deep: deepFromMap(m), numeric: true, score: mapScore(m, isFactorial) }; }),
  F("num", () => { const primes = [53, 59, 61, 67, 71, 73, 79, 83, 89, 97]; const m = new Map(primes.map((v, i) => [v, Math.min(5, 1 + Math.round(i / (primes.length - 1) * 4))]));
    return { text: "Name a prime number between 50 and 100", example: "53, 59, 61…", deep: deepFromMap(m), numeric: true,
      score(raw) { const n = numOf(raw); return isPrime(n) && n > 50 && n < 100 ? (m.has(n) ? m.get(n) : 3) : -1; } }; }),
  // ===== Maths facts — one guess, no second try =====
  F("fact", (rng) => { const [q, ans, reveal] = pick(rng, TF);
    return { text: q, example: "Type true or false — one shot, so think it through", oneShot: true, worded: true, reveal,
      score(raw) { const s = normA(raw); const t = s === "true" || s === "t" || s === "yes"; const f = s === "false" || s === "f" || s === "no"; if (!t && !f) return -2; return ((t && ans) || (f && !ans)) ? 2 : -1; } }; }),
  F("fact", (rng) => { const [q, ans, reveal, tier] = pick(rng, RECALL);
    return { text: q, example: "One answer — there's no second try", oneShot: true, reveal, numeric: ans.some((a) => /^\d+$/.test(a)), worded: !ans.some((a) => /\d/.test(a)),
      score(raw) { const s = normA(raw).replace(/[°\s]/g, ""); if (!s) return -1; return ans.some((a) => { const k = normA(a).replace(/[°\s]/g, ""); return k === s || (/^[a-z][a-z'-]*$/.test(k) && closeWord(s, k)); }) ? tier : -1; } }; }),
  // ===== Drawn diagrams (SVG) — read the picture, one guess =====
  F("img", (rng) => {
    const kinds = [["acute", rint(rng, 55) + 20, 2], ["a right angle", 90, 2], ["obtuse", rint(rng, 75) + 100, 2], ["reflex", rint(rng, 110) + 200, 3], ["a straight angle", 180, 3]];
    const [name, deg, tier] = pick(rng, kinds);
    const accept = name === "a right angle" ? ["right", "right angle", "90"] : name === "a straight angle" ? ["straight", "straight angle", "180"] : [name];
    return { text: "What type of angle is this?", example: "acute · right · obtuse · reflex · straight", svg: svgAngle(deg), oneShot: true, worded: true, tier,
      reveal: /angle/.test(name) ? `It's ${name}.` : `It's ${name} — ${deg}°.`,
      score(raw) { const s = normA(raw); return accept.some((a) => { const k = normA(a); return k === s || (/^[a-z]/.test(k) && closeWord(s, k)); }) ? tier : -1; } }; }),
  F("img", (rng) => {
    const n = pick(rng, [3, 4, 5, 6, 7, 8, 9, 10, 12]);
    const tier = n <= 4 ? 0 : n <= 6 ? 1 : n <= 8 ? 2 : n <= 10 ? 3 : 4;
    const names = { 3: "triangle", 4: "square", 5: "pentagon", 6: "hexagon", 7: "heptagon", 8: "octagon", 9: "nonagon", 10: "decagon", 12: "dodecagon" };
    return { text: "How many sides does this shape have?", example: "count them — a number", svg: svgPolygon(n), oneShot: true, tier,
      reveal: `${n} sides — it's a ${names[n]}.`,
      score(raw) { return numOf(raw) === n ? tier : -1; } }; }),
  F("img", (rng) => {
    const parts = pick(rng, [2, 3, 4, 5, 6, 8]); const shaded = 1 + rint(rng, parts - 1); const g = gcdN(shaded, parts);
    const simp = `${shaded / g}/${parts / g}`, raw0 = `${shaded}/${parts}`, dec = +(shaded / parts).toFixed(4);
    const tier = parts <= 3 ? 1 : parts <= 5 ? 2 : parts <= 6 ? 3 : 4;
    return { text: "What fraction of this bar is shaded?", example: "type it as a/b (e.g. 3/4)", svg: svgFractionBar(parts, shaded), oneShot: true, tier,
      reveal: `${raw0}${simp !== raw0 ? ` (which simplifies to ${simp})` : ""}.`,
      score(r) { const s = normA(r).replace(/\s/g, ""); if (s === raw0 || s === simp) return tier; const mm = s.match(/^(\d+)\/(\d+)$/); if (mm && +mm[2] !== 0 && Math.abs(+mm[1] / +mm[2] - shaded / parts) < 1e-9) return tier; if (numOf(r) === dec) return tier; return -1; } }; }),
  F("img", (rng) => {
    const a = 3 + rint(rng, 8), b = 2 + rint(rng, 7), area = a * b, perim = 2 * (a + b); const ask = rint(rng, 2);
    const tier = (a * b > 40 || ask === 1) ? 3 : 2;
    return { text: ask ? "What is the perimeter of this rectangle?" : "What is the area of this rectangle?", example: ask ? "add up all four sides" : "length × width", svg: svgRect(a, b), oneShot: true, numeric: true, tier,
      reveal: ask ? `Perimeter = 2 × (${a} + ${b}) = ${perim}.` : `Area = ${a} × ${b} = ${area}.`,
      score(r) { return numOf(r) === (ask ? perim : area) ? tier : -1; } }; }),
  F("img", (rng) => {
    const x = 1 + rint(rng, 5), y = 1 + rint(rng, 5);
    const tier = (x + y >= 7) ? 3 : 2;
    return { text: "What are the coordinates of the point?", example: "write it as (x, y)", svg: svgGridPoint(x, y), oneShot: true, tier,
      reveal: `The point is at (${x}, ${y}) — ${x} across, ${y} up.`,
      score(r) { const mm = String(r).match(/-?\d+/g); return mm && mm.length >= 2 && +mm[0] === x && +mm[1] === y ? tier : -1; } }; }),
  F("img", (rng) => {
    const kinds = [
      ["equilateral", [[100, 20], [45, 120], [155, 120]], 1],
      ["right-angled", [[40, 30], [40, 125], [165, 125]], 2],
      ["isosceles", [[100, 24], [50, 126], [150, 126]], 2],
      ["scalene", [[55, 34], [40, 126], [172, 112]], 3],
    ];
    const [name, pts, tier] = pick(rng, kinds);
    const accept = [name, name.replace("-angled", ""), name.replace("-angled", " angled")];
    const article = name === "equilateral" || name === "isosceles" ? `an ${name}` : name === "right-angled" ? "a right-angled" : `a ${name}`;
    return { text: "What type of triangle is this?", example: "equilateral · isosceles · scalene · right-angled", svg: svgTriangle(pts), oneShot: true, worded: true, tier,
      reveal: `It's ${article} triangle.`,
      score(raw) { const s = normA(raw); return accept.some((a) => { const k = normA(a); return k === s || closeWord(s, k); }) || (name === "right-angled" && /right/.test(s)) ? tier : -1; } }; }),
];

// ===== More prompts, added 20 Dec 2026 =====
// Dealt into the dailies from puzzle day NEW_BANK_DAY, so earlier days' puzzles
// never change; random (practice) dives use them straight away.
const NEW_BANK_DAY = 354;
// Tagged numeric so the answer box can ask phones for the number keypad.
const isPow2 = (n) => { while (n > 1 && n % 2 === 0) n /= 2; return n === 1; };
const isFib = (n) => { let a = 0, b = 1; while (b < n) [a, b] = [b, a + b]; return n >= 0 && (n === b || n === 0); };
const isFactorial = (n) => { let f = 1; for (let k = 2; f < n; k++) f *= k; return n > 0 && f === n; };
// Two answers most people would give, for someone who's stuck: the commonest in
// the question's own list, or the easiest numbers that work.
function easyTwo(p) {
  if (p.tiers) {
    // Two different ones: no word in common, and other names for a thing sit next to
    // it in the lists ("PlayStation 5, PS5"), so look a little further along first.
    const l = [0, 1].flatMap((t) => String(p.tiers[t] || "").split(",")).map((w) => w.trim()).filter((w) => /[a-z0-9]/i.test(w)), a = l[0];
    const asked = normA(p.text).replace(/"/g, " ").split(" ");
    const words = (w) => normA(w).replace(/\b(united states|america)\b/, "usa").split(" ").filter((k) => /\d|.{3}/.test(k) && !/^(the|and|for|with)$/.test(k) && !asked.includes(k)).map((k) => (/\d/.test(k) ? parseFloat(k) + "" : k.slice(0, 4)));
    const apart = (w) => w !== a && !words(w).some((k) => words(a).includes(k));
    const other = (w) => apart(w) && normA(w)[0] !== normA(a)[0];
    const b = a && (l.slice(2, 8).find(other) || l.find(other) || l.find(apart) || l.find((w) => normA(w) !== normA(a)));
    return b ? [a, b] : [];
  }
  if (!p.numeric && !(p.score && p.score.numeric)) return [];
  const out = []; for (const t of [0, 1, 2]) for (let n = 1; n < 1000 && out.length < 2; n++) if (p.score(String(n)) === t) out.push(String(n));
  return out.length > 1 ? out : [];
}
const mapScore = (m, ok = () => true) => Object.assign((raw) => { const n = numOf(raw); if (!Number.isInteger(n) || !ok(n)) return -1; return m.has(n) ? m.get(n) : 5; }, { numeric: true });
const FACTORIES_V2 = [
  F("know", L("Name a unit of mass or weight", "e.g. gram, kilogram, pound…", [
    [0, "gram, kilogram, kg, g"],
    [1, "tonne, ton, pound, ounce, milligram, kilo, lb, oz, mg"],
    [2, "stone, microgram, carat"],
    [3, "hundredweight, grain, metric ton, megagram"],
    [4, "dram, pennyweight, troy ounce, slug, dalton, atomic mass unit"],
    [5, "scruple, solar mass, planck mass, long ton, short ton, quintal"],
  ])),
  F("know", L("Name a unit of time", "e.g. second, minute, hour…", [
    [0, "second, minute, hour"],
    [1, "day, week, month, year"],
    [2, "decade, century, millisecond, fortnight"],
    [3, "millennium, microsecond, nanosecond, leap year, quarter"],
    [4, "picosecond, aeon, eon, era, epoch, olympiad, lustrum"],
    [5, "jiffy, shake, planck time, sidereal day, femtosecond, attosecond, galactic year"],
  ])),
  F("know", L("Name a unit of volume or capacity", "e.g. litre, millilitre, pint…", [
    [0, "litre, millilitre, liter, milliliter, ml"],
    [1, "pint, gallon, cubic metre, cubic centimetre, cubic meter, cubic centimeter"],
    [2, "centilitre, cup, teaspoon, tablespoon"],
    [3, "fluid ounce, quart, cubic inch, barrel, cubic foot, decilitre"],
    [4, "bushel, hectolitre, peck, cubic yard, kilolitre"],
    [5, "gill, minim, hogshead, firkin, acre-foot, kilderkin"],
  ])),
  F("know", L("Name a unit of area", "e.g. square metre, hectare…", [
    [0, "square metre, square centimetre, square meter, square centimeter"],
    [1, "hectare, acre, square kilometre, square mile, square kilometer"],
    [2, "square foot, square inch, square millimetre, square feet, square millimeter"],
    [3, "square yard, are"],
    [4, "rood, perch, dunam, section"],
    [5, "barn, township, hide, oxgang"],
  ])),
  F("know", L("Name a type of fraction", "e.g. proper, improper, mixed…", [
    [0, "proper fraction, improper fraction, mixed number, proper, improper, mixed fraction, mixed"],
    [1, "unit fraction, equivalent fraction, simplified fraction, unit, equivalent, simplest form"],
    [2, "decimal fraction, vulgar fraction, top heavy, top-heavy, common fraction"],
    [3, "compound fraction, complex fraction, algebraic fraction, recurring decimal"],
    [4, "egyptian fraction, continued fraction, partial fraction"],
    [5, "farey fraction, dyadic fraction, mediant, sexagesimal fraction"],
  ])),
  F("know", L("Name a type of line", "e.g. straight, parallel, perpendicular…", [
    [0, "straight, parallel, perpendicular, straight line"],
    [1, "diagonal, horizontal, vertical, curved, zigzag"],
    [2, "line segment, ray, tangent, dotted, dashed, line of symmetry, segment"],
    [3, "transversal, bisector, chord, number line, axis"],
    [4, "skew lines, asymptote, normal, secant, median, skew"],
    [5, "geodesic, directrix, generatrix, isocline, contour line, loxodrome"],
  ])),
  F("know", L("Name a word used in probability", "e.g. likely, impossible, certain…", [
    [0, "likely, unlikely, impossible, certain, chance"],
    [1, "even chance, evens, fifty fifty, probable, odds, random"],
    [2, "outcome, event, fair, biased, trial, experiment"],
    [3, "independent, sample space, expected value, relative frequency, tree diagram, mutually exclusive"],
    [4, "conditional probability, complement, exhaustive, expectation, distribution, venn diagram, conditional"],
    [5, "bayesian, posterior, prior, likelihood, stochastic, markov chain, martingale"],
  ])),
  F("know", L("Name a word used in algebra", "e.g. equation, variable, expression…", [
    [0, "equation, variable, unknown, letter, x"],
    [1, "expression, formula, term, solve, simplify"],
    [2, "coefficient, expand, factorise, substitute, inequality, brackets, factorize"],
    [3, "quadratic, linear, identity, indices, like terms, constant, index"],
    [4, "polynomial, simultaneous equations, function, inverse, rearrange, subject, simultaneous"],
    [5, "monomial, binomial, trinomial, discriminant, completing the square, cubic"],
  ])),
  F("know", L("Name a famous female mathematician", "e.g. Ada Lovelace, Hypatia…", [
    [0, "ada lovelace, lovelace, ada"],
    [1, "katherine johnson, hypatia, florence nightingale, nightingale"],
    [2, "emmy noether, sophie germain, mary somerville, maryam mirzakhani, hannah fry, noether, germain, somerville, mirzakhani"],
    [3, "dorothy vaughan, mary jackson, grace hopper, sofia kovalevskaya, emilie du chatelet, kovalevskaya, du chatelet"],
    [4, "maria agnesi, julia robinson, karen uhlenbeck, ingrid daubechies, mary cartwright, agnesi, uhlenbeck, daubechies"],
    [5, "olga ladyzhenskaya, hertha ayrton, grace chisholm young, cathleen morawetz, dusa mcduff, ladyzhenskaya, morawetz, mcduff"],
  ])),
  F("know", L("Name a famous British mathematician", "e.g. Isaac Newton, Alan Turing…", [
    [0, "isaac newton, alan turing, newton, turing"],
    [1, "ada lovelace, charles babbage, lovelace, babbage"],
    [2, "florence nightingale, george boole, john napier, andrew wiles, nightingale, boole, napier, wiles"],
    [3, "thomas bayes, john venn, lewis carroll, charles dodgson, roger penrose, hannah fry, bayes, venn, penrose"],
    [4, "g h hardy, augustus de morgan, arthur cayley, brook taylor, mary somerville, james clerk maxwell, hardy, de morgan, cayley, somerville, maxwell"],
    [5, "john wallis, james sylvester, john littlewood, mary cartwright, henry briggs, william oughtred, isaac barrow, wallis, sylvester, littlewood, briggs, oughtred"],
  ])),
  F("know", L("Name a curve", "e.g. parabola, circle, sine wave…", [
    [0, "circle, parabola, wave"],
    [1, "sine wave, ellipse, oval, spiral, bell curve, arc, sine curve"],
    [2, "hyperbola, cubic, exponential, cosine curve, helix, s-curve, s curve"],
    [3, "catenary, cycloid, logarithmic spiral, cardioid, reciprocal, spiral of archimedes"],
    [4, "lemniscate, astroid, deltoid, involute, tractrix, limacon, limaçon"],
    [5, "witch of agnesi, folium of descartes, brachistochrone, clothoid, cissoid, conchoid, nephroid"],
  ])),
  F("know", L("Name a maths word beginning with P", "e.g. pi, prime, percentage…", [
    [0, "pi, prime, plus, percentage, percent"],
    [1, "perimeter, parallel, pentagon, product, pyramid, protractor, place value"],
    [2, "polygon, prism, power, probability, perpendicular, parallelogram, proportion, positive"],
    [3, "parabola, polynomial, pythagoras, polyhedron, pie chart, prime factor"],
    [4, "permutation, plane, point, proof, pascal's triangle, periodic, pentagram"],
    [5, "parametric, polar, palindrome, partition, pigeonhole, poisson, pandigital, polyomino"],
  ])),
  F("know", L("Name a maths word beginning with T", "e.g. triangle, times, total…", [
    [0, "triangle, times, total, ten, two, three"],
    [1, "take away, thousand, times table, tally, third, table"],
    [2, "term, tangent, trapezium, tetrahedron, translation, tenth"],
    [3, "transformation, trigonometry, theorem, tessellation, tree diagram, torus"],
    [4, "transversal, transpose, trillion, tau, theta, trapezoid"],
    [5, "topology, tensor, transcendental, tautology, tetration, triangular number"],
  ])),
  F("know", L("Name a button on a scientific calculator", "e.g. equals, plus, square root…", [
    [0, "equals, plus, minus, times, divide, add, subtract, multiply"],
    [1, "clear, delete, square root, percent, decimal point, on, off, ac, del"],
    [2, "sin, cos, tan, squared, shift, ans, power, pi, x squared, answer"],
    [3, "memory, mode, log, ln, exp, fraction, brackets, negative, reciprocal"],
    [4, "store, recall, ncr, npr, factorial, inverse, hyp, cube root, sto, rcl"],
    [5, "eng, drg, rand, abs, alpha, setup, calc, solve, integration, base-n"],
  ])),
  F("know", L("Name a word for a set number of things", "e.g. pair, dozen, trio…", [
    [0, "pair, dozen, couple"],
    [1, "trio, half dozen, score, duo, twins, twin"],
    [2, "gross, quartet, baker's dozen, decade, century, triple, double, bakers dozen"],
    [3, "brace, quintet, sextet, octet, hat-trick, quadruple, hat trick"],
    [4, "ream, great gross, septet, nonet, chiliad, myriad, quire"],
    [5, "lakh, crore, googol, small gross, long hundred, shock"],
  ])),
  F("know", L("Name a money maths word", "e.g. profit, interest, discount…", [
    [0, "money, profit, cost, price, change, pound, pence, sale"],
    [1, "interest, discount, loss, tax, budget, wage, salary, savings"],
    [2, "vat, percentage increase, percentage decrease, loan, debt, credit, exchange rate"],
    [3, "simple interest, compound interest, depreciation, mortgage, inflation, commission, apr, overdraft"],
    [4, "dividend, insurance, premium, revenue, appreciation, mark-up, markup"],
    [5, "amortisation, annuity, equity, yield, aer, compound annual growth rate, gilt, amortization"],
  ])),
  F("know", L("Name an imperial unit", "e.g. inch, foot, mile, pound…", [
    [0, "inch, foot, mile, pound, feet"],
    [1, "yard, stone, pint, ounce, gallon"],
    [2, "acre, ton, fluid ounce, quart, hundredweight"],
    [3, "furlong, chain, fathom, square mile, cubic foot, league"],
    [4, "rod, perch, pole, peck, bushel, dram, grain, rood"],
    [5, "gill, scruple, minim, hand, link, firkin, hogshead, barleycorn"],
  ])),
  F("know", L("Name a polygon with more than four sides", "e.g. pentagon, hexagon…", [
    [0, "pentagon, hexagon, octagon"],
    [1, "heptagon, decagon, nonagon"],
    [2, "dodecagon, septagon, hendecagon, undecagon"],
    [3, "icosagon, pentadecagon, pentagram, irregular pentagon"],
    [4, "tetradecagon, hexadecagon, octadecagon, enneagon, hexagram, chiliagon"],
    [5, "megagon, myriagon, googolgon, apeirogon, triacontagon, enneadecagon"],
  ])),
  F("know", L("Name something you can count or measure on a 3D shape", "e.g. faces, edges, volume…", [
    [0, "faces, edges, vertices, corners"],
    [1, "volume, surface area, height, sides"],
    [2, "length, width, depth, base, net, cross-section, cross section"],
    [3, "slant height, apex, diagonal, plane of symmetry, lateral surface area"],
    [4, "euler characteristic, dihedral angle, circumradius, inradius"],
    [5, "solid angle, genus, midradius, schlafli symbol, schläfli symbol"],
  ])),
  F("num", () => { const vals = [7, 14, 21, 28, 35, 42, 49, 56, 63, 70, 77, 84, 91, 98]; const m = new Map(vals.map((v, i) => [v, Math.min(5, Math.round(i / (vals.length - 1) * 5))]));
    return { text: "Name a multiple of 7 (under 100)", example: "7, 14, 21…", deep: deepFromMap(m), numeric: true, score: mapScore(m, (n) => n % 7 === 0 && n >= 7 && n < 100) }; }),
  F("num", () => { const m = new Map([[2, 0], [3, 0], [5, 0], [7, 0], [11, 1], [13, 1], [17, 2], [19, 2], [23, 3], [29, 3], [31, 3], [37, 4], [41, 4], [43, 4], [47, 5]]);
    return { text: "Name a prime number less than 50", example: "2, 3, 5, 7… (1 isn't prime)", deep: deepFromMap(m), numeric: true, score: mapScore(m, (n) => isPrime(n) && n < 50) }; }),
  F("num", () => { const m = new Map([[6, 0], [8, 0], [10, 1], [14, 1], [15, 1], [21, 2], [22, 2], [26, 3], [27, 3], [33, 3], [34, 4], [35, 4], [38, 4], [39, 5], [46, 5]]);
    return { text: "Name a number with exactly four factors (under 50)", example: "6 works: 1, 2, 3 and 6", deep: deepFromMap(m), numeric: true, score: mapScore(m, (n) => n > 0 && n < 50 && factorsOf(n).length === 4) }; }),
  F("num", () => { const m = new Map([[60, 0], [90, 0], [120, 1], [108, 2], [135, 2], [140, 3], [144, 3], [150, 4]]);
    return { text: "Name the interior angle of a regular polygon, in degrees", example: "a square's is 90°; more sides, bigger angle", deep: deepFromMap(m), numeric: true,
      score: mapScore(m, (n) => n >= 60 && n < 180 && 360 % (180 - n) === 0) }; }),
  F("num", () => { const m = new Map([[12, 0], [18, 1], [20, 1], [28, 2], [32, 2], [44, 3], [45, 3], [50, 3], [52, 4], [63, 4], [68, 4], [75, 4]]);
    return { text: "Name a number with exactly six factors (under 100)", example: "12 works: 1, 2, 3, 4, 6 and 12", tip: "12 works: 1, 2, 3, 4, 6 and 12", deep: deepFromMap(m), numeric: true, score: mapScore(m, (n) => n > 0 && n < 100 && factorsOf(n).length === 6) }; }),
  F("num", () => { const m = new Map([[24, 0], [48, 1], [72, 2], [96, 2], [120, 3], [144, 3], [168, 4], [192, 5]]);
    return { text: "Name a common multiple of 6 and 8 (under 200)", example: "it's in both times tables", deep: deepFromMap(m), numeric: true, score: mapScore(m, (n) => n > 0 && n < 200 && n % 24 === 0) }; }),
  F("num", () => { const m = new Map([[19, 0], [55, 0], [28, 1], [91, 1], [37, 2], [46, 2], [64, 3], [73, 3], [82, 4]]);
    return { text: "Name a two-digit number whose digits add up to 10", example: "e.g. 19, because 1 + 9 = 10", deep: deepFromMap(m), numeric: true, score: mapScore(m, (n) => n >= 10 && n <= 99 && Math.floor(n / 10) + (n % 10) === 10) }; }),
  F("num", () => { const pal = (n) => String(n) === String(n).split("").reverse().join("");
    const tierOf = (n) => { const a = Math.floor(n / 100), b = Math.floor(n / 10) % 10; if (n === 101 || n === 111) return 0; if (n === 121 || n === 555 || n === 999) return 1; if (a === b || a === 1) return 2; if (b === 0) return 3; return a + b < 10 ? 4 : 5; };
    return { text: "Name a three-digit palindromic number", example: "it reads the same both ways, like 101", tip: "It reads the same both ways, like 101", deep: `${BULB} You could've said <b>868</b> — Sunken treasure`,
      score(raw) { const n = numOf(raw); if (!Number.isInteger(n) || n < 100 || n > 999 || !pal(n)) return -1; return tierOf(n); } }; }),
  F("num", () => { const m = new Map([[2, 0], [5, 0], [10, 1], [17, 2], [26, 2], [37, 3], [50, 3], [65, 4], [82, 5], [1, 5]]);
    return { text: "Name a number that is one more than a square number (under 100)", example: "e.g. 5, because 4 + 1 = 5", tip: "Like 5, because 4 + 1 = 5", deep: deepFromMap(m), numeric: true, score: mapScore(m, (n) => n >= 1 && n < 100 && Number.isInteger(Math.sqrt(n - 1))) }; }),
];
const ALL_FACTORIES = [...FACTORIES, ...FACTORIES_V2];
const factoriesForDay = (day) => (day >= NEW_BANK_DAY ? ALL_FACTORIES : FACTORIES);
const dayOfSeed = (seed) => Math.round((Date.UTC(Math.floor(seed / 10000), Math.floor(seed / 100) % 100 - 1, seed % 100) - Date.UTC(2026, 0, 1)) / 86400000) + 1;


/* ---------- the general-knowledge bank (Deep Dive only) ----------
   Numbers, shapes and counting in films, songs, places, sport, money and
   history (build/divebank.mjs), dealt from puzzle day GK_DAY: each daily is two easy,
   two medium and one hard general-knowledge prompt plus an easy and a medium maths
   one, ramping up. Shoal keeps its own pool (DIVE_CORE is untouched). */
const GK_DAY = 356;
// Number-aware spelling: "Ocean's Eleven" = "oceans 11", "Henry the Eighth" =
// "Henry VIII", "twenty one pilots" = "21 Pilots", "nineteen eighty-four" = "1984".
const NW_UNIT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
const NW_TEEN = { ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const NW_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const NW_ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20 };
const NW_ALL = { zero: 0, ...NW_UNIT, ...NW_TEEN, ...NW_TENS, ...NW_ORD };
const W_UNIT = Object.keys(NW_UNIT).join("|"), W_TEEN = Object.keys(NW_TEEN).join("|"), W_TENS = Object.keys(NW_TENS).join("|");
const ROMAN_RE = /^(?:xc|xl|l?x{0,3})(?:ix|iv|v?i{0,3})$/;
const romanVal = (r) => { const v = { i: 1, v: 5, x: 10, l: 50, c: 100 }; let n = 0; for (let i = 0; i < r.length; i++) { const a = v[r[i]], b = v[r[i + 1]] || 0; n += a < b ? -a : a; } return n; };
function numify(raw) {
  let s = normA(String(raw).replace(/&/g, " and ").replace(/%/g, " percent ").replace(/½/g, " and a half "));
  s = s.replace(/\ba (hundred|thousand|million)\b/g, "one $1");
  // years said as words: "nineteen eighty four", "twenty twelve"
  s = s.replace(new RegExp(`\\b(${W_TEEN}|twenty) (?:(${W_TENS})(?: (${W_UNIT}))?|(${W_TEEN}))\\b`, "g"),
    (m, a, t, u, tn) => String(NW_ALL[a] * 100 + (t ? NW_TENS[t] + (u ? NW_UNIT[u] : 0) : NW_TEEN[tn])));
  s = s.replace(new RegExp(`\\b(${W_TENS}) (${W_UNIT})\\b`, "g"), (m, t, u) => String(NW_TENS[t] + NW_UNIT[u]));
  s = s.replace(/\b[a-z]+\b/g, (w) => (w in NW_ALL ? String(NW_ALL[w]) : w));
  s = s.replace(/\b(\d+)(?:st|nd|rd|th)\b/g, "$1");
  s = s.replace(/\b(\d+) hundred(?: and)? (\d{1,2})\b/g, (m, a, b) => String(+a * 100 + +b)).replace(/\b(\d+) hundred\b/g, (m, a) => String(+a * 100)).replace(/\bhundred\b/g, "100");
  s = s.replace(/\b(\d+) thousand(?: and)? (\d{1,3})\b/g, (m, a, b) => String(+a * 1000 + +b)).replace(/\b(\d+) thousand\b/g, (m, a) => String(+a * 1000)).replace(/\bthousand\b/g, "1000");
  s = s.replace(/\b(\d+) million\b/g, (m, a) => String(+a * 1e6)).replace(/\bmillion\b/g, "1000000");
  // Roman numerals after a word: "Henry VIII" → "henry 8", "GTA V" → "gta 5"
  s = s.split(" ").map((w, i) => (i > 0 && w && ROMAN_RE.test(w) ? String(romanVal(w)) : w)).join(" ");
  s = s.replace(/\b(?:number|no) (\d+)/g, "$1").replace(/\bthe (\d+)/g, "$1");
  return s.replace(/\s+/g, " ").trim();
}
// Like bankMatcher, on number-aware spellings. A near-miss only counts when the
// digits agree, so "Apollo 18" is never taken for "Apollo 13", and when it starts with
// the same sound: people slip in the middle of a word ("hexigon", "jiraffe"), and
// "toaster" isn't a slip for "coaster". `exact` prompts (hidden words, prefixes) take
// no near-misses at all.
const startSound = (w) => { const s = w.replace(/^(?:kn|gn)/, "n").replace(/^wr/, "r").replace(/^ph/, "f").replace(/^ps/, "s").replace(/^wh/, "w"), c = s[0] || ""; return /^c[hz]/.test(s) ? "cs" : /^(?:c[eiy]|[szx])/.test(s) ? "s" : /[ckq]/.test(c) ? "c" : /[gj]/.test(c) ? "g" : /[aeiouhy]/.test(c) ? "a" : c; };
// Word by word in a phrase, so "Black Monday" is never "Black Friday".
const soundOut = (s) => s.replace(/ph/g, "f").replace(/ck/g, "k").replace(/([b-df-hj-np-tv-z])\1/g, "$1"); // "dolfin", "cofee"
const slipFor = (len) => (len <= 6 ? 1 : len <= 10 ? 2 : 3);
const wordsAgree = (a, b) => { const x = a.split(" "), y = b.split(" "); return x.length < 2 || x.length !== y.length || x.every((w, i) => { const n = Math.min(w.length, y[i].length), m = n === 6 ? 2 : slipFor(n); return editDistance(w, y[i], m) <= m; }); };
const sameStart = (a, b) => { const y = startSound(b); return y ? [...startSound(a)].some((c) => y.includes(c)) : !startSound(a); };
const nearStart = (a, b) => sameStart(a, b) || (a.length > 5 && (a.slice(1) === b || b.slice(1) === a || (a[0] === b[1] && a[1] === b[0])));
function gkMatcher(groups, exact) {
  const map = new Map(), disp = new Map();
  groups.forEach(([tier, words]) => String(words).split(",").forEach((w) => { const k = numify(w); if (k && !map.has(k)) { map.set(k, tier); disp.set(k, w.trim()); } }));
  const digits = (x) => x.replace(/\D/g, "");
  const hit = (k) => ({ tier: map.get(k), word: k, disp: disp.get(k) });
  return (raw) => {
    const s = numify(raw); if (!s) return { tier: -1, word: "" };
    if (map.has(s)) return hit(s);
    let best = "", bestDist = Infinity;
    const sa = soundOut(stripArticles(s)), ds = digits(s);
    for (const k of map.keys()) {
      if (sameAnswer(s, k)) { if (bestDist > 0) { bestDist = 0; best = k; } continue; }
      if (exact || k.length < 4 || digits(k) !== ds) continue;
      const kb = soundOut(stripArticles(k)); if (!nearStart(sa, kb)) continue;
      const budget = slipFor(Math.min(sa.length, kb.length)), d = editDistance(sa, kb, budget);
      if (d <= budget && d < bestDist && wordsAgree(sa, kb)) { bestDist = d; best = k; }
    }
    return best ? hit(best) : { tier: -1, word: "" };
  };
}
// The answer lists are most of the bank's weight, so they come in small files
// (js/gk/) and only the ones a game is dealt are fetched, as soon as it's dealt.
// whenLists(prompts, go) runs `go` once those are in: at once, nearly always. If
// one can't be fetched the game goes on, and the answer checker does the marking.
const GK_LISTS = {}, gkFiles = new Map(), gkOff = new Set();
const hasList = (p) => !p || !p.k || p.k in GK_LISTS;
function fetchList(k) {
  const n = parseInt(k, 36) % GK_FILES;
  if (!gkFiles.has(n)) {
    const get = (again) => import(`./gk/${n}.js?v=20270101b${again}`).then((m) => { Object.assign(GK_LISTS, m.default); });
    gkFiles.set(n, get("").catch(() => new Promise((r) => setTimeout(r, 1000)).then(() => get("&again"))).catch(() => { gkFiles.delete(n); }));
  }
  return gkFiles.get(n);
}
const listsFor = (ps) => Promise.all(ps.filter((p) => !hasList(p)).map((p) => fetchList(p.k)));
const listsIn = (ps) => ps.every((p) => hasList(p) || gkOff.has(p.k));
const whenLists = (ps, go) => { if (listsIn(ps)) { go(); return; } Promise.race([listsFor(ps), new Promise((r) => setTimeout(r, 8000))]).then(() => { ps.forEach((p) => { if (!hasList(p)) gkOff.add(p.k); }); go(); }); };
const gkFactory = (e) => ({ cat: "gk", lvl: e.lvl, fam: e.fam, gen: !!e.gen, start: !!e.start, text: e.text, k: e.g ? "" : e.k, from: e.from || 0, until: e.until || 0, make: () => {
  const groups = () => (e.g || GK_LISTS[e.k] || []).map((w, i) => [i, w]);
  let m = null;
  const match = (raw) => { if (!m) { const g = groups(); if (!g.length) return { tier: -1, word: "" }; m = gkMatcher(g, e.exact); } return m(raw); };
  return { text: e.text, example: e.example, themed: true, full: !!e.full, tap: e.tap || "", k: e.g ? "" : e.k, score: (raw) => match(raw).tier, match, norm: numify,
    get deep() { return deepFromGroups(groups()); }, get top() { return topFromGroups(groups()); }, get tiers() { return tiersOf(groups()); } };
} });
const GK = GK_BANK.map(gkFactory);
// Festive days (js/festivebank.js): on 24 to 26 December 2026 a few festive
// prompts took the place of
// general-knowledge ones of the same level. The rotation underneath is left
// alone, so the days either side deal exactly as before.
const festiveOf = (bank) => { const o = new Map(); for (const d of Object.keys(bank)) o.set(+d, bank[d].map((e) => ({ ...gkFactory(e), fam: "festive", festive: true }))); return o; };
const FEST_DIVE = festiveOf(FESTIVE_DIVE), FEST_SHOAL = festiveOf(FESTIVE_SHOAL);
function withFestive(plan, list) {
  if (!list) return plan;
  const out = plan.slice(), taken = new Set();
  list.forEach((f) => { const i = out.findIndex((g, j) => !taken.has(j) && g.cat === "gk" && !g.festive && g.lvl === f.lvl); if (i >= 0) { out[i] = f; taken.add(i); } });
  return out;
}
const isFestiveDay = (day) => FEST_DIVE.has(day);
// The hardest prompt came last, and more than half of divers missed it, so most
// dives ended on a miss. It's fifth now, and the last one is a friendlier one.
const END_FRIENDLY = 359;
const endFriendly = (plan) => { if (plan.length !== N_PROMPTS) return plan; const out = plan.slice(); out.splice(4, 0, out.pop()); return out; };
// From NUM_DAY the daily's general-knowledge prompts are all about numbers, shapes,
// dates and maths, in films, music, sport and history as much as in class. The
// general ones (`gen` in build/divebank.mjs) are only dealt for days before that. And the first
// prompt, which decides whether a new diver stays, is always a `start` one:
// something anyone can answer at once.
const NUM_DAY = 363;
// The first prompts of the two days before that, picked another way.
const FIRST_WAS = { 361: "Name a girl group or boy band", 362: "Name a character from Super Mario" };
const kindDays = new Map();
function kindStart(day, plan) {
  const f = FIRST_WAS[day] && GK.find((x) => x.text === FIRST_WAS[day]);
  return f ? [f, ...(plan[1] === f ? [plan[0]] : []), ...plan.slice(plan[1] === f ? 2 : 1)] : plan;
}
function diveDayPlan(day) {
  if (kindDays.has(day)) return kindDays.get(day);
  const base = withFestive(gkPlanForDay(day), FEST_DIVE.get(day)), plan = kindStart(day, day >= END_FRIENDLY ? endFriendly(base) : base);
  kindDays.set(day, plan); return plan;
}
const diveTopics = (day) => (day >= GK_DAY ? topicsOf(diveDayPlan(day), day) : []);
// What a day's prompts are about, for the "tomorrow" teaser: no prompt text,
// just the topics ("Sport · Money · The calendar · Maths").
const FAM_TOPIC = { title: "Titles with numbers", count: "Things that come in sets", shape: "Shapes", words: "Word play", measure: "Measures", sport: "Sport", place: "Places",
  history: "History", game: "Games", calendar: "The calendar", animal: "Animals", everyday: "Everyday life", time: "Time", tech: "Tech", money: "Money", space: "Space",
  science: "Science", vehicle: "Transport", people: "Famous people", group: "Groups", music: "Music", kids: "Childhood", school: "School", food: "Food", body: "The body",
  motion: "Motion", jobs: "Jobs", flag: "Flags", brand: "Brands", film: "Films", tv: "TV" };
function topicsOf(plan, day) {
  const out = [];
  const add = (t) => { if (t && !out.includes(t)) out.push(t); };
  plan.forEach((f) => { if (f.festive) add("Christmas"); });
  plan.forEach((f) => { if (!f.festive && f.cat === "gk") add(FAM_TOPIC[f.fam] || "General knowledge"); });
  if (plan.some((f) => f.cat !== "gk")) add("Maths");
  return out;
}
// The two maths slots come from the existing banks: everyday maths first, then
// a step up. Matched by prompt wording (some prompts pick their own numbers).
const MATHS_EASY = ["Name a 2D shape", "Name a 3D shape", "Name a unit of length", "Name a unit of time", "Name a unit of mass", "Name a unit of volume", "Name a type of triangle", "Name a type of quadrilateral", "Name a type of graph or chart", "Name a square number", "Name a multiple of 9", "Name a multiple of 7", "Name a famous mathematician", "Name a maths symbol", "Name a type of angle", "Name a part of a circle", "Name a polygon with more than four sides", "Name a factor of", "Make ", "Name a two-digit prime", "Name a word for the result", "Name a money maths word", "Name a button on a scientific calculator", "Name a cube number"];
const MATHS_MED = ["Name a type of number", "Name a famous maths constant", "Name a metric prefix", "Name a Greek letter", "Name a branch of maths", "Name a triangular number", "Name a power of 2", "Name a Fibonacci number", "Name a word used in probability", "Name a word used in algebra", "Name a type of fraction", "Name an average", "Name a geometric transformation", "Name a type of symmetry", "Name a named large number", "Name a famous female mathematician", "Name a famous British mathematician", "Name a prime number less than 50", "Name a prime number between 50", "Name a number that is a multiple of both 3 and 4", "Name a 2-digit number whose digits multiply", "Name a two-digit number whose digits add", "Name a three-digit palindromic", "Name a unit of area", "Name an imperial unit", "Name a curve", "Name a type of line", "Name a mathematical or measuring instrument", "Name a number that is both square and even", "Name a common multiple of 6 and 8"];
const RETIRED_MATHS = ["Name a unit of volume", "Name a unit of area", "Name a metric prefix", "Name a type of symmetry", "Name a geometric transformation", "Name an average", "Name a type of line", "Name a curve", "Name a famous female mathematician",
  "Name a three-digit palindromic", "Name a common multiple of 6 and 8"]; // one in five ran out of time on these two
let mathsPools = null;
function getMathsPools() {
  if (mathsPools) return mathsPools;
  const textOf = (f) => { try { return String(f.make(mulberry32(1)).text || ""); } catch { return ""; } };
  const open = ALL_FACTORIES.filter((f) => f.cat === "know" || f.cat === "num").map((f) => ({ f, t: textOf(f) }));
  const pool = (list) => open.filter((x) => list.some((pre) => x.t.startsWith(pre))).map((x) => x.f);
  mathsPools = { easy: pool(MATHS_EASY), med: pool(MATHS_MED) };
  // Retired like the bank's `until` prompts: still dealt for the days that had them.
  mathsPools.med.forEach((f) => { if (textOf(f) === "Name a famous British mathematician") f.until = 357; });
  // "Make 24" beat 18 of its 33 new divers: too much to type against a clock.
  mathsPools.easy.forEach((f) => { if (textOf(f).startsWith("Make ")) f.until = 363; });
  // Half the answers people gave to most of these were refused: they need a school
  // term that many have forgotten. They stay in the GCSE and KS3 dives.
  [...mathsPools.easy, ...mathsPools.med].forEach((f) => { if (RETIRED_MATHS.some((t) => textOf(f).startsWith(t))) f.until = 363; });
  return mathsPools;
}
// GCSE maths dive (the /gcse-maths-krillion/ page): seven maths prompts from the
// banks above, across the GCSE content areas, fresh every dive (practice only, no
// daily). Matched by prompt wording, like the maths slots.
const GCSE_AREAS = {
  number: ["Name a type of number", "Name a factor of", "Name a number with exactly", "Name a two-digit prime", "Name a prime number", "Name a square number", "Name a cube number",
    "Name a power of 2", "Name a common multiple", "Name a number that is a multiple of both", "Name a number that is both", "Name a multiple of", "Name a type of fraction", "Make "],
  algebra: ["Name a word used in algebra", "Name a famous number sequence", "Name a triangular number", "Name a Fibonacci number", "Name a curve", "Name a maths symbol or operation",
    "Name a number that is one more than a square number"],
  geometry: ["Name a 2D shape", "Name a 3D shape", "Name a part of a circle", "Name a type of triangle", "Name a type of quadrilateral", "Name a trigonometric function",
    "Name a geometric transformation", "Name a type of angle", "Name a type of symmetry", "Name a polygon with more than four sides", "Name something you can count or measure on a 3D shape",
    "Name the interior angle of a regular polygon", "Name a Pythagorean triple", "Name a unit of area", "Name a unit of volume", "Name a unit of length", "Name a unit of mass",
    "Name a type of line", "Name a metric prefix", "Name a unit of angle"],
  data: ["Name an average or a measure of spread", "Name a type of graph or chart", "Name a word used in probability"],
  extra: ["Name a money maths word", "Name a famous mathematician", "Name a button on a scientific calculator", "Name a maths word beginning with", "Name a famous female mathematician",
    "Name a famous British mathematician", "Name a word for the result of a calculation"],
};
const GCSE_SLOTS = ["number", "geometry", "algebra", "data", "number", "geometry", "extra"];
// KS3 maths dive (the /ks3-maths-krillion/ page): Years 7 to 9, so the easier
// number prompts, shapes and measures, and no trigonometry or harder factor puzzles.
const KS3_AREAS = {
  number: ["Name a factor of", "Name a multiple of 9", "Name a multiple of 7", "Name a square number", "Name a cube number", "Name a prime number less than 50", "Name a two-digit prime",
    "Name a type of number", "Name a number that is a multiple of both", "Name a number that is both square and even", "Name a 2-digit number whose digits multiply",
    "Name a two-digit number whose digits add up", "Name a three-digit palindromic number", "Name a type of fraction", "Make "],
  algebra: ["Name a word used in algebra", "Name a famous number sequence", "Name a maths symbol or operation", "Name a triangular number", "Name a Fibonacci number"],
  geometry: ["Name a 2D shape", "Name a 3D shape", "Name a part of a circle", "Name a type of triangle", "Name a type of quadrilateral", "Name a type of angle", "Name a type of symmetry",
    "Name a polygon with more than four sides", "Name something you can count or measure on a 3D shape", "Name a geometric transformation", "Name a type of line"],
  measures: ["Name a unit of length", "Name a unit of mass", "Name a unit of time", "Name a unit of volume", "Name a unit of area", "Name an imperial unit", "Name a metric prefix",
    "Name a mathematical or measuring instrument"],
  data: ["Name an average or a measure of spread", "Name a type of graph or chart", "Name a word used in probability"],
  extra: ["Name a money maths word", "Name a famous mathematician", "Name a famous female mathematician", "Name a famous British mathematician", "Name a button on a scientific calculator",
    "Name a maths word beginning with", "Name a word for the result of a calculation", "Name a word for a set number of things"],
};
const KS3_SLOTS = ["number", "geometry", "algebra", "measures", "number", "data", "extra"];
// A dive dealt by area: one prompt per slot from that area's pool, no repeats.
function areaDive(areas, slots) {
  let pools = null;
  const getPools = () => {
    if (pools) return pools;
    const textOf = (f) => { try { return String(f.make(mulberry32(1)).text || ""); } catch { return ""; } };
    const open = ALL_FACTORIES.filter((f) => f.cat === "know" || f.cat === "num").map((f) => ({ f, t: textOf(f) }));
    pools = {};
    for (const [k, pres] of Object.entries(areas)) pools[k] = open.filter((x) => pres.some((pre) => x.t.startsWith(pre))).map((x) => x.f);
    return pools;
  };
  const deal = (rng) => {
    const ps = getPools(), used = new Set(), out = [];
    for (const area of slots) {
      const f = shuffleR(rng, ps[area].filter((x) => !used.has(x)))[0] || shuffleR(rng, Object.values(ps).flat().filter((x) => !used.has(x)))[0];
      if (!f) continue;
      used.add(f); out.push(f.make(rng));
    }
    return out;
  };
  return { getPools, deal };
}
const GCSE_DIVE = areaDive(GCSE_AREAS, GCSE_SLOTS), KS3_DIVE = areaDive(KS3_AREAS, KS3_SLOTS);
const dealGcseDive = GCSE_DIVE.deal, getGcsePools = GCSE_DIVE.getPools;
const dealKs3Dive = KS3_DIVE.deal, getKs3Pools = KS3_DIVE.getPools;

// A-level maths dive (the /a-level-maths-krillion/ page): the open prompts in
// js/alevelbank.js plus a few number prompts, a fresh set every dive (practice
// only, no daily): two pure, one calculus, one statistics, one mechanics, one
// number and one wildcard.
const ALEVEL_NUM = [
  F("num", () => { const m = new Map([[1, 0], [2, 0], [6, 1], [24, 2], [120, 3], [720, 4], [5040, 5], [40320, 5], [362880, 5], [3628800, 5]]);
    return { text: "Name a factorial (n! for a whole number n)", example: "1, 2, 6, 24… (n! = n × (n − 1) × … × 1)", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[0, 0], [180, 1], [360, 2], [540, 3], [-180, 4], [1080, 5]]);
    return { text: "Name an angle x, in degrees, where sin x = 0", example: "0, 180… negative and bigger angles sink deeper", deep: deepFromMap(m),
      score(raw) { const n = numOf(String(raw).replace(/°|degrees?/gi, "")); if (!Number.isInteger(n) || n % 180 !== 0) return -1;
        return m.has(n) ? m.get(n) : Math.abs(n) > 720 ? 5 : n < 0 ? 4 : 3; } }; }),
  F("num", () => { const m = new Map(); for (let k = 1; k <= 20; k++) m.set(2 ** k - 1, k <= 2 ? 0 : k === 3 ? 1 : k === 4 ? 2 : k === 5 ? 3 : k <= 7 ? 4 : 5);
    return { text: "Name a term of the sequence u₁ = 1, uₙ₊₁ = 2uₙ + 1", example: "1, 3, 7… later terms sink deeper", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map(); for (let v = 7; v < 200; v += 4) m.set(v, v <= 15 ? 0 : v < 40 ? 1 : v < 80 ? 2 : v < 120 ? 3 : v < 160 ? 4 : 5);
    return { text: "Name a term of the arithmetic sequence 7, 11, 15, … (under 200)", example: "uₙ = 4n + 3: terms further along sink deeper", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
];
const ALEVEL_SLOTS = ["pure", "calc", "stats", "pure", "mech", "num", "extra"];
let alevelPools = null;
function getAlevelPools() {
  if (alevelPools) return alevelPools;
  alevelPools = { num: ALEVEL_NUM };
  for (const e of ALEVEL_BANK) (alevelPools[e.area] = alevelPools[e.area] || []).push(F("know", L(e.text, e.example, e.g)));
  return alevelPools;
}
function dealAlevelDive(rng) {
  const pools = getAlevelPools(), used = new Set(), out = [];
  for (const area of ALEVEL_SLOTS) {
    const f = shuffleR(rng, (pools[area] || []).filter((x) => !used.has(x)))[0] || shuffleR(rng, pools.pure.filter((x) => !used.has(x)))[0];
    if (!f) continue;
    used.add(f); out.push(f.make(rng));
  }
  return out;
}
const ALEVEL_FACTS = [
  "The derivative of eˣ is eˣ: it is the only function (up to a constant multiple) that is its own derivative.",
  "Euler's identity, e^(iπ) + 1 = 0, links five of the most important numbers in maths in a single line.",
  "The fundamental theorem of calculus says differentiation and integration are inverse operations. Newton and Leibniz found it independently.",
  "A radian is the angle that cuts off an arc equal in length to the radius. A full circle is exactly 2π radians.",
  "e ≈ 2.71828 is the base of natural logarithms, and the limit of (1 + 1/n)ⁿ as n grows without bound.",
  "The binomial theorem expands (a + b)ⁿ using the numbers in Pascal's triangle as coefficients.",
  "In a normal distribution, about 68% of data lies within one standard deviation of the mean, and 95% within two.",
  "Proof by induction works like dominoes: show the first case, then show each case forces the next.",
  "The discriminant, b² − 4ac, tells you how many real roots a quadratic has without solving it.",
  "i, the imaginary unit, satisfies i² = −1. It extends the real numbers to the complex plane.",
  "The SUVAT equations describe motion under constant acceleration: the backbone of A-level mechanics.",
  "sin²θ + cos²θ = 1 for every angle θ: the Pythagorean identity, straight from the unit circle.",
  "A geometric series with |r| < 1 sums to a/(1 − r), even though it has infinitely many terms.",
  "ln x is the area under the curve y = 1/t from t = 1 to t = x.",
];

// New Year Dive (the /new-year-maths-quiz/ page): prompts about 2027, the new
// year's number. A fresh set of seven every dive (two easy, three medium, two
// hard), practice only, with its own leaderboard. Every number answer is worked
// out here, so the lists are complete; the "turns 30 / turns 50" prompts take
// any right answer, and an unlisted one is checked automatically.
const NY = 2027;
const nyMap = (vals, tierOf) => new Map(vals.map((v) => [v, tierOf(v)]));
const nyNum = (text, example, m) => F("num", () => ({ text, example, deep: deepFromMap(m),
  score(raw) { const n = numOf(String(raw).replace(/^(?:year|the year)\s*/i, "")); return m.has(n) ? m.get(n) : -1; } }));
const nyYears = (a, b, test) => { const out = []; for (let y = a; y <= b; y++) if (test(y)) out.push(y); return out; };
const byGap = (cuts) => (v) => { const d = Math.abs(v - NY); const i = cuts.findIndex((c) => d <= c); return i < 0 ? 5 : i; };
const digitSum = (n) => String(n).split("").reduce((a, c) => a + Number(c), 0);
const ROMAN_NY = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
const romanOf = (n) => { let s = ""; for (const [v, c] of ROMAN_NY) while (n >= v) { s += c; n -= v; } return s; };
// "Another way to write 2027": words, Roman numerals, standard form, other bases,
// or a calculation that comes to 2027 (the fancier the sum, the deeper).
function nyWaysScore(raw) {
  const w = String(raw).trim().toLowerCase().replace(/-/g, " ").replace(/\band\b/g, " ").replace(/\s+/g, " ").trim();
  if (w === "two thousand twenty seven" || w === "twenty twenty seven") return 0;
  const t = String(raw).toLowerCase().replace(/[\s,]/g, "").replace(/[−–]/g, "-");
  if (t === "2027") return -2; // that's just 2027: try another way
  // An optional label after the answer: "(binary)", "in hex", "base 12"…
  const lm = t.match(/\(?(?:in)?(binary|base2|hexadecimal|hex|base16|octal|base8|base12|standardform|romannumerals)\)?$/);
  const label = lm ? lm[1] : "", core = lm ? t.slice(0, lm.index) : t;
  if (core === "mmxxvii") return 1;
  if (/^2\.027(x|×|\*)10(\^|\*\*)?(3|³)$/.test(core) || core === "2.027e3") return 2;
  if (/^(0b)?11111101011(₂|\(2\))?$/.test(core)) return 3;
  if (/^(0x)?7eb(₁₆|\(16\))?$/.test(core)) return 4;
  // 3753 is 2027 only in base 8, so it needs saying; 120B can't be anything else.
  if (/^0o3753$/.test(core) || /^3753(₈|\(8\))$/.test(core) || (core === "3753" && /octal|base8/.test(label))) return 5;
  if (/^120b(₁₂|\(12\))?$/.test(core)) return 5;
  if (label) return -1;
  // A calculation: digits and + − × ÷ ^ ² ³ ( ) only, so it's safe to work out.
  const ex = t.replace(/[x×]/g, "*").replace(/÷/g, "/").replace(/\^/g, "**").replace(/²/g, "**2").replace(/³/g, "**3");
  if (!/^[\d.+\-*/()]+$/.test(ex) || !/[+\-*/]/.test(ex.replace(/^-/, ""))) return -1;
  let v; try { v = Function(`"use strict";return (${ex});`)(); } catch { return -1; }
  if (typeof v !== "number" || Math.abs(v - NY) > 1e-9) return -1;
  return /\*\*/.test(ex) ? 3 : /[*/]/.test(ex) ? 2 : 1;
}
const NY_POOLS = {
  easy: [
    nyNum("Name a four-digit number you can make by rearranging the digits of 2027", "use 2, 0, 2 and 7 once each (no zero at the front)",
      new Map([[2027, 0], [7220, 1], [2072, 1], [2207, 2], [2720, 2], [2270, 3], [2702, 3], [7202, 4], [7022, 5]])),
    nyNum("2027 is just below 2048, which is 2¹¹. Name a power of 2", "1, 2, 4, 8… bigger powers sink deeper",
      (() => { const m = new Map(); for (let k = 0; k <= 40; k++) m.set(2 ** k, k <= 4 ? 0 : k <= 7 ? 1 : k <= 10 ? 2 : k <= 13 ? 3 : k <= 16 ? 4 : 5); m.set(2048, 0); return m; })()),
    nyNum("2027 ends in 27, which is 3 × 3 × 3. Name a cube number", "1, 8, 27… bigger cubes sink deeper",
      (() => { const m = new Map(); for (let k = 1; k <= 30; k++) m.set(k ** 3, k <= 3 ? 0 : k <= 5 ? 1 : k <= 10 ? 2 : k <= 15 ? 3 : k <= 20 ? 4 : 5); return m; })()),
    F("know", () => {
      const groups = [[0, "two thousand and twenty-seven, twenty twenty-seven"], [1, "MMXXVII, 2000 + 27"], [2, "2.027 × 10³ (standard form), 2028 − 1, 1000 × 2 + 27"],
        [3, "11111101011 (binary), 45² + 2"], [4, "7EB (hexadecimal)"], [5, "120B (base 12), 3753 (octal)"]];
      return { text: "Name another way to write or make 2027", example: "in words, Roman numerals, a calculation, another base…", tiers: tiersOf(groups),
        score: nyWaysScore, deep: deepFromGroups(groups), top: topFromGroups(groups) };
    }),
  ],
  mid: [
    nyNum("2027 is a prime number. Name a prime-numbered year from 1900 to 2100", "2027 counts; years further away sink deeper",
      nyMap(nyYears(1900, 2100, isPrime), byGap([0, 12, 35, 60, 90]))),
    nyNum("2027's only factors are 1 and itself, but 2028 has 18. Name a factor of 2028", "1, 2, 3, 4… the less obvious ones sink deeper",
      new Map([[1, 0], [2, 0], [2028, 0], [4, 1], [3, 1], [1014, 1], [6, 2], [12, 2], [507, 2], [676, 2], [13, 3], [169, 3], [338, 3], [156, 3], [26, 4], [39, 4], [52, 4], [78, 5]])),
    nyNum("2025 was a square year (45 × 45). Name a square number between 2000 and 3000", "the next square year is 2116",
      new Map([[2025, 0], [2500, 1], [2116, 1], [2401, 2], [2209, 3], [2304, 3], [2601, 4], [2704, 4], [2809, 5], [2916, 5]])),
    F("num", () => {
      const m = nyMap(nyYears(1901, 2099, (y) => y % 4 === 0), (y) => (y === 2028 || y === 2024 ? 0 : y === 2000 ? 2 : byGap([0, 9, 30, 55, 80])(y)));
      return { text: "2027 isn't a leap year, but 2028 is. Name a leap year from 1900 to 2100", example: "careful: 1900 and 2100 aren't leap years, though 2000 was", deep: deepFromMap(m),
        score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } };
    }),
    F("gk", () => gkFactory({ text: "Name something that turns 30 in 2027 (it first came out in 1997)", example: "a book, film, song, game, TV show or event from 1997", g: [
      "Harry Potter and the Philosopher's Stone, Harry Potter, Philosopher's Stone, Titanic",
      "Teletubbies, Men in Black, Spice World, Barbie Girl, Hercules, Austin Powers",
      "GoldenEye 007, GoldenEye, Tomorrow Never Dies, The Lost World: Jurassic Park, The Lost World, South Park, Netflix, Final Fantasy VII, Buffy the Vampire Slayer, MMMBop, the Pokémon cartoon, Pokémon anime",
      "Anastasia, Good Will Hunting, The Fifth Element, Liar Liar, Face/Off, Bitter Sweet Symphony, OK Computer, Gran Turismo, Deep Blue beating Kasparov, Hong Kong handover, Tony Blair becoming Prime Minister",
      "Princess Mononoke, Starship Troopers, Contact, Con Air, The Full Monty, Wag the Dog, Cassini, Scottish devolution referendum, Tubthumping, Candle in the Wind 1997, Spiceworld",
      "Jackie Brown, Gattaca, Boogie Nights, L.A. Confidential, Kyoto Protocol, Fallout, Diddy Kong Racing, Star Fox 64, Castlevania: Symphony of the Night",
    ] }).make()),
  ],
  hard: [
    nyNum("2 + 0 + 2 + 7 = 11. Name another year from 1900 to 2100 whose digits add up to 11", "not 2027: try nearby years first",
      nyMap(nyYears(1900, 2100, (y) => y !== NY && digitSum(y) === 11), byGap([9, 18, 27, 45, 63]))),
    nyNum("2027 is MMXXVII: seven Roman numerals. Name another year from 2001 to 2099 written with exactly seven", "not 2027: work out a few nearby years",
      nyMap(nyYears(2001, 2099, (y) => y !== NY && romanOf(y).length === 7), byGap([5, 10, 20, 35, 50]))),
    F("gk", () => gkFactory({ text: "Name something that turns 50 in 2027 (it first came out in 1977)", example: "a film, song, game, gadget or event from 1977", g: [
      "Star Wars, Star Wars: A New Hope, A New Hope",
      "Queen's Silver Jubilee, Silver Jubilee, Voyager 1, Voyager 2, Voyager, We Will Rock You, We Are the Champions, Apple II",
      "Atari 2600, Close Encounters of the Third Kind, Saturday Night Fever, Stayin' Alive, The Spy Who Loved Me, Rumours, Annie Hall, Smokey and the Bandit",
      "Heroes, Mull of Kintyre, Dreams, Don't Stop, I Feel Love, Bat Out of Hell, The Rescuers, Pete's Dragon",
      "The Many Adventures of Winnie the Pooh, A Bridge Too Far, Eraserhead, Commodore PET, TRS-80, Apple Computer incorporated",
      "Wow! signal, Centre Pompidou, Trans-Alaska Pipeline, Concorde to New York",
    ] }).make()),
  ],
};
const NY_SLOTS = ["easy", "easy", "mid", "mid", "mid", "hard", "hard"];
function dealNewYearDive(rng) {
  const out = [], used = new Set();
  for (const lv of NY_SLOTS) {
    const f = shuffleR(rng, NY_POOLS[lv].filter((x) => !used.has(x)))[0];
    if (!f) continue;
    used.add(f); out.push(f.make(rng));
  }
  return out;
}
const NY_FACTS = [
  "2027 is a prime number: nothing divides it except 1 and 2027.",
  "2027 and 2029 are twin primes: two primes with just one number between them.",
  "In Roman numerals, 2027 is MMXXVII.",
  "2027 in binary is 11111101011: eleven digits, nine of them 1s.",
  "1 January 2027 is a Friday, and the only Friday the 13th of 2027 is in August.",
  "2027 has 365 days. 2028 is a leap year, with 366.",
  "2025 was a square year (45²). The next one is 2116 (46²).",
  "2027 = 45² + 2. It can't be made by adding two square numbers, because it leaves 3 when divided by 4.",
  "The digits of 2027 add up to 11, and 2027 is the 307th prime number.",
];

// A day's line-up: [easy, easy, easy maths, medium, medium maths, medium, hard].
// Dailies rotate least-recently-used, so a prompt doesn't come back until most of
// its pool has had a turn, and two of one family (two "shaped like…", two
// "there are N of…") never share a day. Practice dives pick at random, steering
// round `skip`: a list of sets to leave out, each only while there's enough left.
const SLOTS = [["gk", 1], ["gk", 1], ["m", "easy"], ["gk", 2], ["m", "med"], ["gk", 2], ["gk", 3]];
// The number rhymes all joined at once: from #364 they come round one at a time.
// (A later `from` would have changed the dives already dealt with them.)
const REST = new Map([["two", 373], ["ten", 380], ["six", 387], ["three", 394], ["four", 401]].map(([w, d]) => [`Name a word that rhymes with ${w}`, d]));
const resting = (f, day) => day > 363 && day < (REST.get(f.text) || 0);
// The first question decides whether somebody new stays: nearly everyone answered "a
// famous number", while half left at "a fairy tale or children's book with a number in
// its title". So from #367 a dive only opens with something anybody can answer at once.
// These openers want a title, two things at the same time or some thought: they can
// still come up second.
const EASY_OPEN = 367;
const NOT_FIRST = new Set(["a film with a number in its title", "a song with a number in its title", "a nursery rhyme or kids' song with a number in it",
  "a fairy tale or children's book with a number in its title", "a famous trio (a group of three)", "something that happens every four years", "something there are three of",
  "something there are seven of", "something there are twelve of", "something there's only one of", "an animal that can run, swim or fly faster than a human can run",
  "something with 'double' in its name", "something that takes less than a minute", "something that's very unlikely to happen to you", "a number your phone tells you",
  "something that goes on forever", "something too small to see without a microscope"].map((t) => "Name " + t));
const opens = (f, day) => f.start && (day == null || day < EASY_OPEN || !NOT_FIRST.has(f.text));
// One of the two medium prompts is always popular culture (the one a dive ends on).
const POP = new Set("title film music tv game sport group history people tech brand kids".split(" "));
function pickSlots(rng, day, last, exclude, skip = []) {
  const mp = getMathsPools(), fams = new Set(), used = new Set(), out = [];
  const nums = day == null || day >= NUM_DAY; // numbers, shapes, dates and maths only
  for (const [kind, lv] of SLOTS) {
    let pool = kind === "gk" ? GK.filter((f) => f.lvl === lv && (day == null ? !f.until && !f.gen : f.from <= day && (!f.until || day <= f.until) && !resting(f, day))) : mp[lv].filter((f) => !f.until || (day != null && day <= f.until));
    pool = pool.filter((f) => !used.has(f) && !(exclude && exclude.has(f)));
    // The first two are the easy ones: an opener, then one that isn't.
    if (nums && kind === "gk") pool = pool.filter((f) => !f.gen && (lv === 1 ? opens(f, day) === !out.length : lv !== 2 || POP.has(f.fam) === (out.length === 5)));
    for (const s of skip) { const left = pool.filter((f) => !s.has(f)); if (left.length) pool = left; }
    const keyed = pool.map((f) => ({ f, r: rng(), u: last ? (last.has(f) ? last.get(f) : -1e9) : 0 }));
    keyed.sort((a, b) => a.u - b.u || a.r - b.r);
    const win = keyed.slice(0, last ? Math.min(keyed.length, 3) : keyed.length);
    const ok = win.filter((x) => !(x.f.fam && fams.has(x.f.fam)));
    // Two of a family on one day only if nothing else is left in the pool.
    const okAll = ok.length ? ok : keyed.filter((x) => !(x.f.fam && fams.has(x.f.fam)));
    const choice = (okAll.length ? okAll : win.length ? win : keyed)[0];
    if (!choice) continue;
    used.add(choice.f); if (choice.f.fam) fams.add(choice.f.fam); out.push(choice.f);
  }
  return out;
}
// Each day's plan depends on every day before it, so build them in order once.
const planCache = new Map(), planLast = new Map();
let planUpTo = GK_DAY - 1;
function gkPlanForDay(day) {
  while (planUpTo < day) {
    const d = ++planUpTo, plan = pickSlots(mulberry32((d * 2654435761) >>> 0), d, planLast);
    plan.forEach((f) => planLast.set(f, d));
    planCache.set(d, plan);
  }
  return planCache.get(day) || [];
}
// Deep Dive's dealer: the GK line-up for a daily from GK_DAY, or a random one for
// practice; null means "use the old maths-only deal" (earlier dailies).
function dealGkDive(rng, day, skip) {
  if (day != null && day < GK_DAY) return null;
  const fs = day == null ? endFriendly(pickSlots(rng, null, null, null, skip)) : diveDayPlan(day);
  return fs.map((f) => { const p = f.make(rng); p.ek = endKey(f); return p; });
}
// The factories behind the questions a device has seen lately (their endKeys).
const factoriesOf = (keys) => { const k = new Set(keys); return new Set([...GK, ...ALL_FACTORIES].filter((f) => k.has(endKey(f)))); };

/* ---------- Endless Dive: the deal ----------
   Questions keep coming until three misses (three tanks of air), starting easy
   and getting harder and quicker. Least recently seen on this device first, no
   two of a family close together, and nothing from this week's dailies. */
const END_TANKS = 3;
const endSecs = (i) => (i < 10 ? 25 : i < 20 ? 20 : 15);
const END_RAMP = [
  [["gk", 1], ["gk", 1], ["m", "easy"], ["gk", 1]],                          // the first four
  [["gk", 2], ["gk", 1], ["gk", 2], ["m", "easy"], ["gk", 2], ["gk", 1]],      // up to ten
  [["gk", 2], ["gk", 3], ["gk", 2], ["m", "med"], ["gk", 2]],                  // up to twenty
  [["gk", 3], ["gk", 2], ["m", "med"], ["gk", 3], ["gk", 2]],                  // and beyond
];
const endSlot = (i) => (i < 4 ? END_RAMP[0][i] : i < 10 ? END_RAMP[1][i - 4] : i < 20 ? END_RAMP[2][(i - 10) % 5] : END_RAMP[3][(i - 20) % 5]);
const endKey = (f) => f.text || "m" + ALL_FACTORIES.indexOf(f);
function pickEndless(i, used, fams, seen, skip) {
  const [kind, lv] = endSlot(i);
  const all = kind === "gk" ? GK.filter((f) => f.lvl === lv && !f.until && !f.gen) : getMathsPools()[lv].filter((f) => !f.until);
  const left = all.filter((f) => !used.has(f)), free = left.filter((f) => !(skip && skip.has(f)));
  const base = free.length ? free : left.length ? left : all, apart = base.filter((f) => !(f.fam && fams.includes(f.fam)));
  return (apart.length ? apart : base).map((f) => ({ f, u: seen.lastIndexOf(endKey(f)), r: Math.random() })).sort((a, b) => a.u - b.u || a.r - b.r)[0].f;
}

// Exposed for unit tests (scoring correctness).
export const DD_TEST = { NOT_FIRST, EASY_OPEN, cantBe, easyTwo, keysFor, listsFor, hasList, pickEndless, endSlot, endSecs, endKey, diveDayPlan, rarestOf, rareStat, dealNewYearDive, NY_POOLS, nyWaysScore, NUM_DAY, tapsOf, dealGcseDive, getGcsePools, dealKs3Dive, getKs3Pools, dealAlevelDive, getAlevelPools, FACTORIES, FACTORIES_V2, ALL_FACTORIES, factoriesForDay, GK, GK_DAY, numify, gkMatcher, gkPlanForDay, dealGkDive, getMathsPools, ZONES, mapPos: (m) => mapPos(m), canonAnswer, TIERS, evalExpr, factorsOf, isPrime, mulberry32, gcdN, normA, chainMult, closeWord, tierScorer, sameAnswer, DAILY_THEMES, randomDiverName };

// Build a dive of N open "name one — rarer answers score more" prompts. Only the
// open rarity factories (know/num) are dealt: every prompt takes any valid answer
// and scores by how obscure it is, and an unlisted answer can be escalated to the
// Dive-Master. The old one-shot fact/img prompts are kept in FACTORIES for the unit
// tests but are no longer dealt into a dive.
function dealFactories(rng, factories) {
  const core = shuffleR(rng, factories.filter((f) => f.cat === "know" || f.cat === "num"));
  return shuffleR(rng, core.slice(0, N_PROMPTS));
}
function buildPrompts(rng, factories) { return dealFactories(rng, factories).map((f) => f.make(rng)); }

// Shared with Shoal (the opposite game): the same prompt banks, dealt the same
// way, with the points flipped there so the commonest answers score most.
// The bank prompts Deep Dive's daily uses on a puzzle day (Shoal skips them so
// the two dailies never share a prompt): the old seven-prompt deal before GK_DAY,
// then just the two maths slots (the general-knowledge bank is Deep Dive's own).
const ymdOfDay = (day) => { const d = new Date(Date.UTC(2026, 0, 1) + (day - 1) * 86400000); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
// The archive: past daily dives, replayable. It starts at #355, the first daily
// that rebuilds exactly (checked against the answers players gave that day);
// before it, the prompt banks and theme packs changed under the same day numbers.
const ARCHIVE_FROM = 355;
// The AI "twist" theme a pre-GK_DAY daily used: themeForDay() as it ran on that date.
const themeOnDay = (day) => DAILY_THEMES[(Date.UTC(2026, 0, 1) / 86400000 + day - 1) % DAILY_THEMES.length];
const dayLabel = (day) => new Date(Date.UTC(2026, 0, 1) + (day - 1) * 86400000).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const diveDailyFactories = (day) => (day >= GK_DAY ? gkPlanForDay(day).filter((f) => f.cat !== "gk") : dealFactories(mulberry32(ymdOfDay(day)), factoriesForDay(day)));
// Shoal deals the same general-knowledge line-up (most common answer wins),
// skipping whatever Deep Dive has that day.
export const DIVE_CORE = { cantBe, keysFor, hasList, listsFor, listsIn, whenLists, FACTORIES, ALL_FACTORIES, factoriesForDay, dealFactories, diveDailyFactories, GK_DAY, pickSlots, gkPlanForDay, withFestive, FEST_SHOAL, isFestiveDay, topicsOf, pkOf, canonAnswer, judgedScore, chainMult, mulberry32, shuffleR, normA, N_PROMPTS, SECS, numify, gkMatcher,
  // …and with the group games (js/partydive.js and js/diveroom.js).
  TIERS, GK, POP, gkFactory, crowdTier, diveDayPlan };

// The sea a dive sinks through: sunlight shafts and shoals near the surface,
// silhouettes in the twilight, glowing life in the dark, then canyon walls
// that close into a trench, with the wreck, the vents and the abyss below.
function diveScene(endless) {
  const zs = endless ? ZONES_END : ZONES, max = endless ? END_MAX : MAPMAX;
  const D = (at, x, html, cls = "") => ({ at, x, html, cls });
  const decor = [
    { at: "sky", top: 58, x: 74, html: DS.ship(), cls: "sea-boat" },
    D(70, 27, DS.school(11)), D(175, 70, DS.turtle(), "sea-flip"), D(265, 24, DS.school(7), "sea-flip"), D(330, 52, DS.manta(.9)),
    D(560, 40, DS.whale(.8), "ds-far"), D(730, 72, DS.shark(.75), "sea-flip"), D(840, 24, DS.lantern()), D(960, 28, DS.squid(), "sea-flip"),
    D(1130, 58, DS.jelly()), D(1290, 30, DS.siphon()), D(1470, 70, DS.angler(), "sea-flip"), D(1640, 30, DS.jelly("violet")), D(1760, 64, DS.lantern()),
    D(1960, 72, DS.anchor(), "sea-still"), D(2280, 19, DS.wreck(), "sea-still ds-wreckwrap"), D(2640, 66, DS.chest(), "sea-still"), D(2900, 34, DS.jelly()),
    D(3250, 60, DS.snail(), "sea-flip"), D(3620, 30, DS.isopod(), "sea-still sea-flip"), D(3920, 56, DS.siphon()), D(4280, 40, DS.eyes(), "sea-eyes"),
    D(4820, 18, DS.vents(), "sea-still ds-ventwrap"), D(5320, 40, DS.angler()), D(5820, 60, DS.snail()), D(6220, 44, DS.jelly("violet")),
    D(7100, 58, DS.eyes(), "sea-eyes"), D(7800, 42, DS.angler()), D(8500, 56, DS.siphon()), D(9200, 44, DS.eyes(), "sea-eyes"), D(9700, 56, DS.snail()),
  ];
  if (endless) decor.push(D(10950, 34, DS.wreck(), "sea-still ds-wreckwrap"), D(11900, 60, DS.eyes(), "sea-eyes"), D(12500, 28, DS.chest(), "sea-still"), D(13500, 66, DS.vents(), "sea-still ds-ventwrap"), D(14600, 30, DS.eyes(), "sea-eyes"), D(15600, 62, DS.chest(), "sea-still"),
    D(16900, 24, DS.vents(), "sea-still ds-ventwrap"), D(17900, 64, DS.eyes(), "sea-eyes"), D(18900, 40, DS.vents(), "sea-still ds-ventwrap"));
  for (let i = 0; i < 18; i++) decor.push({ at: 1050 + i * 480 + ((i * 137) % 220), x: 24 + ((i * 47) % 52), html: '<span class="sea-dot"></span>', cls: "sea-dotwrap" });
  return createSeaScene({
    dir: "down", max, pxPer: 0.34,
    stops: [...ZONES.map((z, i) => [z.m, ZONE_COLS[i]]), [MAPMAX, "#020210"], ...(endless ? [[13000, "#1a0c14"], [15000, "#38130f"], [17500, "#5e1c0e"], [END_MAX, "#8a3310"]] : [])],
    marks: zs.map((z) => ({ at: z.m, label: z.name, sub: z.m ? z.m.toLocaleString("en-GB") + " m" : "" })),
    ticks: { every: 1000, fmt: (v) => v.toLocaleString("en-GB") + " m" },
    bands: [
      { at: 0, to: 520, cls: "ds-rayband", html: raysHtml() },
      ...(endless ? [{ at: 13600, to: max + 460, cls: "ds-magma", html: "" }] : []),
      { at: 1650, to: max + 300, cls: "ds-wallband l", html: () => wallHtml("l") },
      { at: 1650, to: max + 300, cls: "ds-wallband r", html: () => wallHtml("r") },
      ...(endless ? [{ at: 12800, to: max + 460, cls: "ds-heat", html: "" }] : []),
    ],
    decor, actorHtml: SUB(), cls: "dd-sea",
  });
}

function createDive(root, CFG) {
  const panel = root.querySelector(CFG.panelSel);
  if (!panel) return;
  let named = false;
  const cfg = () => {
    const s = getState(); if (!s[CFG.storeKey]) s[CFG.storeKey] = {};
    const d = s[CFG.storeKey];
    if (typeof d.best !== "number") d.best = 0;
    if (typeof d.daily !== "boolean") d.daily = true;
    if (typeof d.name !== "string" || !d.name.trim()) d.name = siteName() || randomDiverName();
    if (!named) { named = true; d.name = settleName(d.name); }   // one name across the site
    if (typeof d.theme !== "string") d.theme = "";
    if (typeof d.dives !== "number") d.dives = 0;
    if (typeof d.bestChain !== "number") d.bestChain = 0;
    if (typeof d.streak !== "number") d.streak = 0;
    if (typeof d.lastDaily !== "number") d.lastDaily = 0;
    if (typeof d.dailyDone !== "number") d.dailyDone = 0; // day-seed of the daily we've already completed (one attempt a day)
    if (!Array.isArray(d.achievements)) d.achievements = [];
    return d;
  };
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };
  const randFact = () => CFG.facts[Math.floor(Math.random() * CFG.facts.length)];

  // Yesterday's date seed, for daily-streak continuation.
  const yesterdaySeed = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() - 1); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };

  // Unlockable badges. test(ctx) runs on the results screen; ctx = this dive's
  // depth/tiers/chain plus the running totals (dives, streak, best).
  const ACH = [
    { id: "first", icon: badge("mask", "depth"), label: "Maiden dive", desc: "Complete your first dive", test: (c) => c.dives >= 1 },
    { id: "twilight", icon: badge("wave", "depth"), label: "Twilight", desc: "Reach 400 m", test: (c) => c.depth >= 400 },
    { id: "midnight", icon: badge("moon", "depth"), label: "Midnight zone", desc: "Reach 1,000 m", test: (c) => c.depth >= 1000 },
    { id: "wreck", icon: badge("ship", "depth"), label: "The wreck", desc: "Reach 1,800 m", test: (c) => c.depth >= 1800 },
    { id: "hadal", icon: badge("squid", "depth"), label: "Hadal zone", desc: "Reach 3,000 m", test: (c) => c.depth >= 3000 },
    { id: "trench", icon: badge("anchor", "depth"), label: "Trench floor", desc: "Reach 4,500 m", test: (c) => c.depth >= 4500 },
    { id: "abyss", icon: badge("octopus", "depth"), label: "Into the Abyss", desc: "Reach 6,500 m", test: (c) => c.depth >= 6500 },
    { id: "challenger", icon: badge("down", "depth"), label: "Challenger Deep", desc: "Reach 9,000 m", test: (c) => c.depth >= 9000 },
    { id: "krillion", icon: badge("sparkle", "rare"), label: "Sunken treasure", desc: "Land a top-tier answer", test: (c) => c.tiers.includes(5) },
    { id: "rarefind", icon: badge("pearl", "rare"), label: "Prize catch", desc: "Land a Prize catch or better", test: (c) => c.tiers.some((t) => t >= 4) },
    { id: "doublekrill", icon: badge("gem", "rare"), label: "Treasure trove", desc: "Land two top-tier answers in one dive", test: (c) => c.tiers.filter((t) => t === 5).length >= 2 },
    { id: "chain", icon: badge("flame", "chain"), label: "Chain reaction", desc: "Chain 5 answers in a row", test: (c) => c.diveChain >= 5 },
    { id: "unbroken", icon: badge("chain", "chain"), label: "Unbroken", desc: "Chain all seven answers", test: (c) => c.diveChain >= 7 },
    { id: "sweep", icon: badge("check", "chain"), label: "Clean sweep", desc: "Score on all seven prompts", test: (c) => c.allScored },
    { id: "streak3", icon: badge("calendar", "streak", 3), label: "Three-day streak", desc: "Play the daily dive 3 days running", test: (c) => c.streak >= 3 },
    { id: "streak7", icon: badge("calendar", "streak", 7), label: "Weekly diver", desc: "Keep a 7-day daily streak", test: (c) => c.streak >= 7 },
    { id: "fortnight", icon: badge("calendar", "streak", 14), label: "Fortnight diver", desc: "Keep a 14-day daily streak", test: (c) => c.streak >= 14 },
    { id: "regular", icon: badge("lobster", "dives"), label: "Regular", desc: "Complete 10 dives", test: (c) => c.dives >= 10 },
    { id: "seasoned", icon: badge("star", "dives"), label: "Seasoned", desc: "Complete 25 dives", test: (c) => c.dives >= 25 },
    { id: "veteran", icon: badge("medal", "dives"), label: "Veteran diver", desc: "Complete 50 dives", test: (c) => c.dives >= 50 },
    { id: "endless10", icon: badge("bubble", "chain", 10), label: "Deep breath", desc: "Get 10 answers in one Endless dive", test: (c) => c.endless >= 10 },
    { id: "endless25", icon: badge("bubble", "chain", 25), label: "Iron lungs", desc: "Get 25 answers in one Endless dive", test: (c) => c.endless >= 25 },
    { id: "endless50", icon: badge("bubble", "chain", 50), label: "Sea legend", desc: "Get 50 answers in one Endless dive", test: (c) => c.endless >= 50 },
    { id: "earlybird", icon: badge("sunrise", "early"), label: "Early bird", desc: "Among the first three to take today's daily dive", test: (c) => c.place >= 1 && c.place <= 3 },
    { id: "firstlight", icon: badge("bird", "early"), label: "First light", desc: "First to take today's daily dive", test: (c) => c.place === 1 },
  ];
  const achById = (id) => ACH.find((a) => a.id === id);

  /* ---------- coming back tomorrow: countdown, challenge links, install ---------- */
  const KS3 = CFG.board === "ks3";
  const fmtM = (n) => (n | 0).toLocaleString("en-GB") + " m";
  // The daily flips at midnight UTC (the same moment for everyone).
  const msToReset = () => { const d = new Date(); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - d.getTime(); };
  const clock = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = t % 60; return `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`; };
  const resetLocal = () => { try { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1)).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); } catch { return ""; } };
  // A live "H:MM:SS" that stops itself once its element leaves the page.
  const tickInto = (node, onZero) => {
    let seen = false, waits = 0;
    const step = () => {
      // Built before it's on the page: wait for it to be attached, then tick
      // until it's removed again.
      if (!node.isConnected) { if (!seen && waits++ < 100) setTimeout(step, 50); return; }
      seen = true;
      const left = msToReset();
      node.textContent = clock(left);
      if (left <= 1000) { if (onZero) onZero(); return; }
      setTimeout(step, 1000 - (Date.now() % 1000) + 5);
    };
    step();
  };
  // Is the daily streak still alive (dived today or yesterday)?
  const liveStreak = () => { const c = cfg(); return c.lastDaily === dateSeed() || c.lastDaily === yesterdaySeed() ? c.streak || 0 : 0; };

  // Challenge links: /deep-dive/?c=<depth>&n=<name>&d=<day>&v=<their rival tag>. Read once, kept for
  // this tab (so the results screen can say who won), and tidied out of the URL.
  const CH_KEY = "deepdive.challenge";
  const readChallenge = () => {
    if (!KS3) return null;
    try {
      const q = new URLSearchParams(location.search);
      let tidy = q.has("src");
      q.delete("src");
      if (q.has("c")) {
        const depth = Math.max(0, Math.min(99999, parseInt(q.get("c"), 10) || 0));
        const name = (q.get("n") || "").replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 24) || "A friend";
        const day = Math.max(0, parseInt(q.get("d"), 10) || 0);
        // Their rarest answer: r = % of divers who gave it (0 = nobody else), q = which prompt.
        const r = q.has("r") ? Math.max(0, Math.min(100, parseInt(q.get("r"), 10) || 0)) : null;
        const qi = Math.max(0, Math.min(N_PROMPTS, parseInt(q.get("q"), 10) || 0));
        const tag = q.get("v") || "";   // whose link it is: your rival, once you've dived (js/rivals.js)
        meetRival(tag);
        // Trying out your own link isn't a challenge.
        if (!isMine(tag)) sessionStorage.setItem(CH_KEY, JSON.stringify({ depth, name, day, r: qi ? r : null, q: qi, tag }));
        track("challenge_open", { game: "deep-dive", rare: qi ? 1 : 0 });
        logDiveStep({ day: puzzleDay(), mode: "daily", step: 3, outcome: "next" });
        ["c", "n", "d", "r", "q", "v"].forEach((k) => q.delete(k));
        tidy = true;
      }
      if (tidy) history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
      const ch = JSON.parse(sessionStorage.getItem(CH_KEY) || "null");
      return ch && typeof ch.depth === "number" ? ch : null;
    } catch { return null; }
  };
  let challenge = readChallenge();
  let nudger = null, nudgeAsked = 0;   // a league friend who's nudged you today: { name, depth, more }, and the day we asked
  const clearChallenge = () => { challenge = null; try { sessionStorage.removeItem(CH_KEY); } catch {} };
  const challengeUrl = (m, rr = null) => {
    const nm = (cfg().name || "").trim();
    const rare = rr && rareStat(rr) && rr.share != null && (rr.n <= 1 || rr.total >= 20) ? `&r=${rr.n <= 1 ? 0 : Math.max(1, Math.round(rr.share * 100))}&q=${rr.i + 1}` : "";
    return `https://${CFG.shareUrl}/?c=${m | 0}${nm ? "&n=" + encodeURIComponent(nm) : ""}&d=${puzzleDay()}${rare}${KS3 ? rivalParam(nm) : ""}`;
  };
  // Today's daily depth on this device, if it's been played.
  const divedToday = () => cfg().dailyDone === dateSeed();
  const todaysDepth = () => { const e = dailyDone()["deep-dive"]; return divedToday() && e ? e.score | 0 : null; };

  // Start today's daily dive (the lobby button and the challenge card share this).
  // A daily dive in progress survives leaving the page (closing the tab, the
  // phone killing it, or End): it's saved after each prompt, and starting
  // today's daily again carries on from there. That also means a restart can't
  // be used to replay prompts you've already seen.
  const runOn = (g) => !!(g && g.daily && !g.ai && !g.classMode && !g.archive && !g.replay);
  const saveRun = (g, openAt = 0) => {
    if (g && g.endless) {
      cfg().endRun = { at: Date.now(), i: g.i, q: g.prompts[g.i] ? g.prompts[g.i].text : "", depth: g.depth, chain: g.chain, bestChain: g.bestChain, tanks: g.tanks, results: g.results, openAt };
      save(); return;
    }
    if (!runOn(g)) return;
    cfg().run = { seed: dateSeed(), i: g.i, depth: g.depth, chain: g.chain, bestChain: g.bestChain, results: g.results, openAt };
    save();
  };
  const clearRun = () => { const c = cfg(); if (c.run) { delete c.run; save(); } };
  const savedRun = () => {
    const r = cfg().run;
    if (!r || r.seed !== dateSeed() || divedToday() || !Array.isArray(r.results) || r.results.length >= N_PROMPTS) return null;
    return r;
  };
  const ranOut = (r) => SECS * 1000 - (Date.now() - r.openAt) <= 3000;
  // Where divers stop and why: one anonymous row per prompt outcome.
  const logStep = (g, step, outcome) => {
    if (!KS3 || CFG.practiceOnly || !g || g.ai || g.classMode || g.archive || g.replay) return;
    logDiveStep({ day: puzzleDay(), mode: g.endless ? "endless" : g.daily ? "daily" : "random", step, outcome, first: !!g.firstDive });
  };
  async function resumeDaily(btn) {
    const r = savedRun();
    if (btn) { btn.disabled = true; btn.dataset.idle = btn.textContent; btn.textContent = "Finding your dive…"; }
    try { game = await buildDailyDive(); } finally { if (btn) { btn.disabled = false; btn.textContent = btn.dataset.idle; } }
    const g = game;
    // Same prompts as when it was saved? (A new bank deploy could change them.)
    if (!r || !r.results.every((res, k) => res && g.prompts[k] && res.prompt === g.prompts[k].text)) { clearRun(); renderIntro(renderPrompt); return; }
    g.results = r.results; g.depth = r.depth | 0; g.chain = r.chain | 0; g.bestChain = r.bestChain | 0; g.i = r.results.length;
    // Left part-way through a prompt: carry on with the time that was left, or
    // count it as out of time once the clock would have run out.
    if (r.openAt && r.i === r.results.length && g.i < N_PROMPTS) {
      if (ranOut(r)) { g.results.push({ answer: null, tier: -1, gain: 0, prompt: g.prompts[g.i].text, why: "time" }); g.chain = 0; g.i++; g.resumedLate = true; }
      else g.resumeOpenAt = r.openAt;
    }
    prepDive(g);
    g.started = true; // logged when it first began
    if (g.resumedLate) { logStep(g, g.i, "time"); saveRun(g, 0); }
    logStep(g, g.i, "resume");
    track("dive_resume", { game: "deep-dive", at: g.i });
    if (g.i >= N_PROMPTS) renderResults(); else renderPrompt();
  }

  /* ---------- Endless Dive ---------- */
  const ENDLESS_ON = KS3 && !!CFG.deal && !CFG.practiceOnly;
  let wantEndless = ENDLESS_ON && /[?&]endless=1\b/.test(location.search);
  const TANK = '<svg class="dd-tank" viewBox="0 0 14 24" aria-hidden="true"><rect x="4.6" y=".8" width="4.8" height="2.6" rx="1"/><rect x="2" y="4" width="10" height="19" rx="4.6"/></svg>';
  const tanksHtml = (n) => `<span class="dd-tanks" role="img" aria-label="${n} of ${END_TANKS} tanks of air left">${Array.from({ length: END_TANKS }, (_, k) => `<span class="dd-tankwrap${k < n ? "" : " spent"}">${TANK}</span>`).join("")}</span>`;
  const hitsOf = (g) => g.results.filter((r) => r.tier >= 0).length;
  const savedEnd = () => {
    const r = ENDLESS_ON ? cfg().endRun : null;
    return r && Array.isArray(r.results) && r.results.length && r.tanks > 0 && Date.now() - r.at < 86400000 ? r : null;
  };
  // This week's dailies stay out of it, and out of "Dive again". (Shoal has questions of its own.)
  let endSkip = null;
  function weekSkip() {
    const day = puzzleDay();
    if (endSkip && endSkip.day === day) return endSkip.set;
    const set = new Set();
    for (let d = Math.max(GK_DAY, day - 2); d <= day + 5; d++) diveDayPlan(d).forEach((f) => set.add(f));
    endSkip = { day, set };
    return set;
  }
  // Keep a few questions dealt ahead, with what the crowd said about each.
  function topUpEndless(g) {
    const seen = cfg().endSeen || [], fresh = [];
    while (g.prompts.length < g.i + 4) {
      const f = pickEndless(g.prompts.length, g.used, g.fams.slice(-5), seen, g.skip);
      if (g.used.has(f)) g.used.clear();
      g.used.add(f); g.fams.push(f.fam || "");
      const p = f.make(Math.random); p.pk = pkOf(p.text); p.ek = endKey(f); listsFor([p]);
      g.prompts.push(p); if (!p.oneShot && !p.noCrowd) fresh.push(p.pk);
    }
    if (fresh.length && SUPABASE_ENABLED) diveStats(fresh).then((st) => { if (st) Object.assign(g.stats, st); }).catch(() => {});
  }
  async function startEndless(btn, from, intro = true) {
    const r = savedEnd();
    if (btn) { btn.disabled = true; btn.dataset.idle = btn.innerHTML; btn.textContent = "Filling the tanks…"; }
    const skip = weekSkip();
    if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.idle; }
    fx(sound.beep);
    const g = game = { endless: true, daily: false, seed: 0, skip, used: new Set(), fams: [], prompts: [], stats: {}, prepped: true, replay: false, firstDive: !cfg().dives, i: 0, results: [], depth: 0, chain: 0, bestChain: 0, tanks: END_TANKS };
    track(r ? "endless_resume" : "endless_start", { game: "deep-dive", from });
    if (!r) { topUpEndless(g); if (intro) renderIntro(renderPrompt); else renderPrompt(); return; }
    // Carrying on: the question they left has run out of time, so it's a miss.
    Object.assign(g, { started: true, results: r.results, depth: r.depth | 0, chain: r.chain | 0, bestChain: r.bestChain | 0, tanks: r.tanks | 0 });
    if (r.openAt && r.i === r.results.length) { g.results.push({ answer: null, tier: -1, gain: 0, prompt: r.q, why: "time" }); g.chain = 0; g.tanks--; g.resumedLate = true; logStep(g, g.results.length, "time"); }
    g.prompts = g.results.map((x) => ({ text: x.prompt, pk: pkOf(x.prompt) })); g.fams = g.prompts.map(() => "");
    g.i = g.results.length;
    logStep(g, g.i, "resume");
    if (g.tanks <= 0) { renderEndResults(); return; }
    topUpEndless(g); saveRun(g, 0); renderPrompt();
  }

  async function startDaily(btn) {
    if (savedRun()) { resumeDaily(btn); return; }
    if (btn) { btn.disabled = true; btn.dataset.idle = btn.textContent; btn.textContent = "Summoning today's dive…"; }
    cfg().daily = true; save();
    fx(sound.beep);
    const newbie = !cfg().dives;
    try {
      game = await buildDailyDive();
      if (newbie) await new Promise((go) => whenLists([game.prompts[0]], go));
    } finally { if (btn) { btn.disabled = false; btn.textContent = btn.dataset.idle; } }
    // Somebody new came to see what this is, so they go straight to a question.
    if (newbie) renderPrompt(); else renderIntro(renderPrompt);
  }

  // Share (or copy) a result. Challenges and replies are counted, anonymously.
  async function sendShare(btn, idle, kind, makeText, rare = 0) {
    const text = makeText();
    track("share", { game: "deep-dive", kind, rare });
    if (kind !== "result") logDiveStep({ day: puzzleDay(), mode: "daily", step: 5, outcome: "next" });
    try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(text); btn.textContent = "Copied ✓"; setTimeout(() => (btn.innerHTML = idle), 1600); } catch { btn.textContent = "Copy failed"; }
  }

  const rivalTally = (r) => (r.won === r.lost ? (r.won ? `We're level at ${r.won}–${r.lost}. ` : "") : r.won > r.lost ? `I'm ${r.won}–${r.lost} up. ` : `You're ${r.lost}–${r.won} up. `);
  // Today's depth to a rival who hasn't dived yet, with the score so far.
  const sendToRival = (r, btn, depth, rr = null) => sendShare(btn, "Send yours", "rival", () => `${r.name}, I got to ${fmtM(depth)} on today's Deep Dive. ${rivalTally(r)}Your turn!\n${challengeUrl(depth, rr)}`);

  // The lobby's challenge card: "Sam dived to 4,210 m today. Can you go deeper?"
  function challengeCard() {
    if (!challenge) return null;
    const ch = challenge, mine = todaysDepth(), today = ch.day === puzzleDay();
    const box = el("div", "dd-challenge");
    const who = `<b>${escapeHtml(ch.name)}</b>`;
    let main, sub, cta = null;
    if (divedToday() && mine == null) {
      main = `${who} dived to <b>${fmtM(ch.depth)}</b>${today ? " today" : ""}.`;
      sub = "You've already taken today's dive. New prompts tomorrow.";
    } else if (mine != null) {
      main = `${who} dived to <b>${fmtM(ch.depth)}</b>${today ? " today" : ""}. You reached <b>${fmtM(mine)}</b>.`;
      sub = mine > ch.depth ? `You win by ${fmtM(mine - ch.depth)}!` : mine === ch.depth ? "Dead level!" : `They're ahead by ${fmtM(ch.depth - mine)}. New dive tomorrow.`;
    } else {
      main = `${who} dived to <b>${fmtM(ch.depth)}</b> in ${today ? "today's" : "a"} daily dive.`;
      if (today && ch.q && ch.r != null) main += ` Their rarest answer, on prompt ${ch.q}: <b>${ch.r === 0 ? "nobody else had said it" : `only ${ch.r}% of divers said it`}</b>.`;
      sub = today ? "Same seven prompts, 25 seconds each. Can you go deeper?" : "Today's dive is a new one. Can you beat their depth?";
      cta = el("button", "btn primary dd-challenge-go", "Take the challenge ▼");
      cta.addEventListener("click", () => startDaily(cta));
    }
    box.innerHTML = `<p class="dd-challenge-kick">${ico("flag")} You've been challenged</p><p class="dd-challenge-main">${main}</p><p class="dd-challenge-sub">${sub}</p>`;
    if (cta) box.appendChild(cta);
    const x = el("button", "dd-challenge-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Dismiss challenge");
    x.addEventListener("click", () => { clearChallenge(); box.remove(); });
    box.appendChild(x);
    return box;
  }

  // A challenge link opens on just the dare: how deep they went, how rare their
  // best answer was, and one button to beat them. "Look around first" is the lobby.
  let dareSkipped = false;
  function renderDare() {
    const ch = challenge, today = ch.day === puzzleDay();
    panel.innerHTML = "";
    const card = el("div", "dd-lobby dd-dare");
    const rare = ch.q && ch.r != null
      ? `<p class="dd-dare-rare">${ico("gem")}<span>Their rarest answer: <b>${ch.r === 0 ? "nobody else had said it" : `only ${ch.r}% of divers said it`}</b></span></p>` : "";
    card.innerHTML = `${heroHtml(myPal())}<p class="dd-challenge-kick">${ico("flag")} You've been challenged</p>`
      + `<h2 class="dd-dare-who">${escapeHtml(ch.name)} dived to</h2><p class="dd-dare-depth">${fmtM(ch.depth)}</p><p class="dd-dare-zone">${escapeHtml(zoneFor(ch.depth).name)}</p>${rare}`;
    const go = el("button", "btn primary dd-dare-go", savedRun() ? "Carry on your dive ▼" : `Beat ${escapeHtml(ch.name)} ▼`);
    go.addEventListener("click", () => { track("challenge_take", { game: "deep-dive" }); logDiveStep({ day: puzzleDay(), mode: "daily", step: 4, outcome: "next" }); startDaily(go); });
    card.append(go, el("p", "dd-dare-sub", `${today ? "You get the same seven questions." : "Today's seven questions are new."} Any right answer takes you down, and the rarer it is, the deeper you go.`));
    const look = el("button", "dd-textbtn", "Look around first"); look.type = "button";
    look.addEventListener("click", () => { dareSkipped = true; renderLobby(); });
    card.appendChild(look);
    panel.appendChild(card);
  }

  // "Add Deep Dive to your home screen": the browser's own prompt where there is
  // one (Chrome/Android/Edge), else the Share → Add to Home Screen steps (iPhone).
  const INSTALL_NO = "spindeck.installNo";
  function installRow() {
    const wrap = el("div", "dd-install");
    const draw = () => {
      wrap.innerHTML = "";
      let snoozed = false;
      try { snoozed = Date.now() - (+localStorage.getItem(INSTALL_NO) || 0) < 14 * 864e5; } catch {}
      const kind = installOffer();
      wrap.hidden = !kind || snoozed;
      if (wrap.hidden) return;
      const b = el("button", "btn ghost dd-install-btn", `${ico("phone")} Add Deep Dive to your home screen`);
      b.type = "button";
      const no = el("button", "dd-install-no", "Not now"); no.type = "button";
      no.addEventListener("click", () => { try { localStorage.setItem(INSTALL_NO, String(Date.now())); } catch {} wrap.hidden = true; });
      const how = el("p", "dd-install-how"); how.hidden = true;
      how.innerHTML = `Tap <b>Share</b> <span class="dd-install-share" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span> in Safari's toolbar, then <b>Add to Home Screen</b>. Tomorrow's dive is one tap away.`;
      b.addEventListener("click", async () => {
        if (kind === "ios") { how.hidden = !how.hidden; return; }
        const r = await promptInstall();
        if (r === "accepted") { wrap.innerHTML = `<p class="dd-install-ok">✓ Added. See you tomorrow!</p>`; wrap.hidden = false; }
      });
      wrap.append(b, no, how);
    };
    draw();
    const off = onInstallChange(() => { if (!wrap.isConnected) { off(); return; } if (!wrap.querySelector(".dd-install-ok")) draw(); });
    return wrap;
  }

  // The "come back tomorrow" card on the results screen: the countdown to the
  // next daily, a reminder and the home-screen install.
  // `asked`: the egg at the top has the reminder's button already.
  function tomorrowCard(g, asked) {
    const c = cfg();
    const doneToday = c.dailyDone === dateSeed();
    let loop = false, egg = false;
    const box = el("section", "dd-tomorrow");
    box.setAttribute("aria-label", "Tomorrow's dive");
    if (!g.daily && !doneToday) {
      // A random dive, with today's daily still untouched: send them to it.
      const s = liveStreak();
      box.classList.add("dd-tomorrow-today");
      box.innerHTML = `<p class="dd-tm-kick">${ico("mask")} Today's daily dive is waiting</p>`
        + `<p class="dd-tm-line">Seven prompts, the same for everyone today. It goes on the daily leaderboard${s ? ` and keeps your <b>${FLAME} ${s}-day streak</b> alive` : " and starts your streak"}.</p>`
        + `<p class="dd-tm-small">Closes in <span class="dd-tm-clock"></span></p>`;
      const b = el("button", "btn primary dd-tm-go", "Take today's dive ▼");
      b.addEventListener("click", () => startDaily(b));
      box.appendChild(b);
    } else {
      const at = resetLocal();
      // A posted daily leaves a question open until tomorrow: where it finishes.
      loop = SUPABASE_ENABLED && g.daily && !g.replay && !!c.ydAns && c.ydAns.seed === dateSeed() && c.ydAns.m > 0;
      // Better than either: an egg that opens tomorrow, or the pal another day in a row earns.
      egg = doneToday && eggWaiting();
      const t = readT(), pal = !egg && doneToday && t.palOn !== false ? tomorrowPal(t) : null;
      if (egg || pal) { loop = false; box.classList.add("has-pal"); }
      box.innerHTML = (egg || pal ? `<span class="dd-tm-pal" aria-hidden="true">${palSvg(egg ? "egg" : pal.id)}</span>` : "")
        + `<p class="dd-tm-kick">${egg ? "Your egg hatches in" : "Next daily dive in"}</p><p class="dd-tm-clock dd-tm-big"></p>`
        + (egg || pal ? `<p class="dd-tm-small">${egg ? `Come back to meet your new pal${g.daily && c.ydAns && c.ydAns.seed === dateSeed() && c.ydAns.r ? ` and see if “${escapeHtml(c.ydAns.r.d)}” stays rare` : ""}.` : `Dive tomorrow and <b>${escapeHtml(pal.name)}</b> joins you.`}</p>` : loop ? `<p class="dd-tm-loop">${tomorrowLoop(null, c.ydAns.r)}</p>` : `<p class="dd-tm-small">New prompts at ${at ? at + " your time" : "midnight UTC"}, the same for everyone.</p>`);
    }
    const clk = box.querySelector(".dd-tm-clock");
    tickInto(clk, () => {
      const p = el("button", "btn primary dd-tm-go", "A new dive is ready ▼");
      p.addEventListener("click", () => location.reload());
      box.appendChild(p);
    });
    // The offer sits right under the open question ("come back to see where you finish").
    { const rm = el("div", "rm-mount"), under = box.querySelector(".dd-tm-loop") || box.querySelector(".dd-tm-small"); if (under && (loop || box.classList.contains("has-pal"))) under.after(rm); else box.appendChild(rm); if (!asked) renderReminder(rm, { source: "deep-dive", result: loop || doneToday, egg }); }
    box.appendChild(installRow());
    return box;
  }

  // Global leaderboard — daily (today's dives) or all-time. Fails quietly offline.
  async function fillBoard(container, scope, highlight, bd = CFG.board) {
    const rows = await topDiveScores({ limit: 50, scope, board: bd });
    container.querySelector(".dd-boardload")?.remove();
    const old = container.querySelector(".dd-boardlist"); if (old) old.remove();
    const list = el("ol", "dd-boardlist");
    if (!rows.length) list.appendChild(el("li", "muted dd-boardempty", scope === "today" ? "Today's board is open. Dive in!" : "This board is open. Dive in!"));
    let youIdx = -1;
    rows.forEach((r, i) => {
      const li = el("li", "dd-boardrow");
      if (highlight && youIdx < 0 && r.name === highlight.name && r.depth === highlight.depth) { li.classList.add("you"); youIdx = i; }
      li.innerHTML = `<span class="dd-brank" data-n="${i + 1}"></span><span class="dd-bname" ${friendTag(r.device_id)}>${escapeHtml(r.name)}</span><span class="dd-bmode muted">${r.mode === "daily" ? "daily" : ""}</span><span class="dd-bdepth">${r.depth} m</span>`;
      list.appendChild(li);
    });
    container.appendChild(list);
    nameFriends(list).catch(() => {});
    if (youIdx >= 0) {
      const you = list.children[youIdx];
      requestAnimationFrame(() => { if (list.scrollHeight > list.clientHeight + 2) list.scrollTop += you.getBoundingClientRect().top - list.getBoundingClientRect().top - (list.clientHeight - you.offsetHeight) / 2; });
    }
    return { total: rows.length, youIdx };
  }
  // A leaderboard with Today / This week / All-time tabs. `short`: today's top five
  // (and you), with the rest and the tabs a tap away.
  function makeBoard(bd = CFG.board, { short = false } = {}) {
    const board = el("div", "dd-board" + (short ? " is-short" : ""));
    let scope = "today";
    const head = el("div", "dd-boardhead");
    head.innerHTML = `<p class="dd-board-ttl">${ico("trophy", "ico-trophy")} ${bd === "endless" ? "Endless board" : escapeHtml(CFG.boardTitle || "Deepest dives")}</p>`;
    const tabs = el("div", "dd-boardtabs");
    const syncTabs = () => [...tabs.children].forEach((c) => c.classList.toggle("is-active", c.dataset.scope === scope));
    const mk = (s, label) => { const b = el("button", "dd-boardtab" + (s === scope ? " is-active" : ""), label); b.dataset.scope = s; b.addEventListener("click", () => { if (scope === s) return; scope = s; syncTabs(); load(); }); return b; };
    tabs.append(mk("today", "Today"), mk("week", "This week"), mk("all", "All-time"));
    head.appendChild(tabs); board.appendChild(head);
    const body = el("div", "dd-boardbody"); body.innerHTML = `<p class="muted dd-boardload">Loading…</p>`; board.appendChild(body);
    let hl = null;
    const load = () => { body.innerHTML = `<p class="muted dd-boardload">Loading…</p>`; fillBoard(body, scope, hl, bd).then((info) => { if (board.onLoaded) board.onLoaded(info, scope); }).catch(() => {}); };
    board.refresh = (highlight) => { hl = highlight || hl; load(); };
    board.setScope = (s) => { scope = s; syncTabs(); };
    if (short) {
      const c = cfg(); // today's own dive, picked out on the board
      if (bd !== "endless" && c.ydAns && c.ydAns.seed === dateSeed() && c.ydAns.m > 0) hl = { name: c.name, depth: c.ydAns.m };
      const all = el("button", "dd-textbtn dd-boardmore", "See the full board"); all.type = "button";
      all.addEventListener("click", () => { board.classList.remove("is-short"); all.remove(); });
      board.appendChild(all);
    }
    load();
    return board;
  }

  let game = null, timer = null, resSeen = false;
  const stopTimer = () => { if (timer) { clearInterval(timer); timer = null; } };

  function buildDive(daily) {
    const seed = daily ? dateSeed() : (Math.floor(Math.random() * 2 ** 32) >>> 0) || 1;
    const rng = mulberry32(seed), day = daily ? dayOfSeed(seed) : null;
    const skip = !daily && CFG.deal === dealGkDive ? [weekSkip(), factoriesOf((cfg().endSeen || []).slice(-49))] : undefined;   // the last seven dives' worth
    const prompts = (CFG.deal && CFG.deal(rng, day, skip)) || buildPrompts(rng, CFG.factoriesFor(day));
    return { daily, seed, prompts, i: 0, results: [], depth: 0, chain: 0, bestChain: 0 };
  }

  // Today's daily dive: a fresh AI "theme of the day" (same for everyone, changes
  // daily so it never feels repetitive), blended with a drawn diagram and a
  // numeric puzzle for variety. All deterministic by the date; falls back to the
  // built-in local dive if the AI is off or offline.
  async function buildDailyDive(day) {
    // `day` rebuilds a past daily for the archive (default: today's).
    const seed = day ? ymdOfDay(day) : dateSeed();
    const rng = mulberry32(seed);
    // From GK_DAY the daily is a fixed line-up (no AI theme prompts).
    if (CFG.deal) { const fixed = CFG.deal(rng, dayOfSeed(seed)); if (fixed) return { daily: true, seed, theme: null, prompts: fixed, i: 0, results: [], depth: 0, chain: 0, bestChain: 0 }; }
    const theme = day ? themeOnDay(day) : CFG.themeForDay();
    let pack = null;
    if (SUPABASE_ENABLED) { try { pack = await divePack(CFG.aiPrefix ? CFG.aiPrefix + theme : theme); } catch { pack = null; } }
    // Always base the daily on a VARIED local dive (mathematicians, shapes,
    // number types, insight numbers…) so the seven prompts never feel same-y, then
    // sprinkle in up to two fresh AI "theme of the day" prompts for daily novelty.
    const base = buildPrompts(rng, CFG.factoriesFor(dayOfSeed(seed)));
    if (!pack || pack.length < 3) {
      // A past day without its theme pack wouldn't be that day's dive.
      if (day) throw new Error("no pack");
      return { daily: true, seed, theme: null, prompts: base, i: 0, results: [], depth: 0, chain: 0, bestChain: 0 };
    }
    const aiP = shuffleR(rng, pack.map(aiPrompt)).slice(0, 2);
    const keep = base.slice(0, Math.max(0, N_PROMPTS - aiP.length));
    const prompts = shuffleR(rng, [...keep, ...aiP]).slice(0, N_PROMPTS);
    return { daily: true, seed, theme, prompts, i: 0, results: [], depth: 0, chain: 0, bestChain: 0 };
  }

  // A past daily from the archive: the same seven prompts as on the day, played
  // as practice (no streak, no answers logged), ranked against that day's divers.
  async function buildArchiveDive(day) {
    const g = await buildDailyDive(day);
    return { ...g, daily: false, archive: day };
  }

  // An AI theme dive: prompts come from the dive-pack Edge Function, scored locally.
  // These are practice dives — off the shared leaderboard — since each theme's
  // answer banks differ, so they're not comparable between players.
  function buildAiDive(packPrompts, theme) {
    const rng = mulberry32((Math.floor(Math.random() * 2 ** 32) >>> 0) || 1);
    const prompts = shuffleR(rng, packPrompts.map(aiPrompt)).slice(0, N_PROMPTS);
    return { daily: false, ai: true, theme, pack: packPrompts, seed: 0, prompts, i: 0, results: [], depth: 0, chain: 0, bestChain: 0 };
  }

  /* ---------- the archive: past daily dives ----------
     Every daily from ARCHIVE_FROM to yesterday, newest first. Your first go at
     each is kept (depth + squares) and ranked against that day's divers; later
     goes are practice. Main Deep Dive only (the level dives have no daily). */
  const ARCHIVE_ON = KS3 && !!CFG.deal && !CFG.practiceOnly;
  const archiveDays = () => { const out = []; if (!ARCHIVE_ON) return out; for (let d = puzzleDay() - 1; d >= ARCHIVE_FROM; d--) out.push(d); return out; };
  const archMine = () => { const a = cfg().arch; return a && typeof a === "object" ? a : {}; };
  const archTopics = (day) => (day >= GK_DAY ? diveTopics(day).slice(0, 3).join(" · ") : "Maths · " + themeOnDay(day));
  const archiveLink = () => (archiveDays().length ? { icon: "calendar", label: "Past dives", cls: "dd-archentry", go: () => { fx(sound.beep); renderArchive(); } } : null);
  // Play with friends: a live room with a phone each (js/diveroom.js), or Pass the
  // phone for 2 to 6 round one (js/partydive.js). Either loads when asked for.
  const PARTY_ON = ARCHIVE_ON;
  // Today's dive in a live room: the same seven prompts and the same scoring, and
  // each player's dive counts as their own daily. The room hands back what they said.
  const together = {
    day: puzzleDay,
    done: divedToday,
    // Today's line-up; `had` is what this player has already answered in a dive
    // they left part-way (a prompt they'd run out of time on counts as a miss).
    async open(sameRoom) {
      const g = await buildDailyDive(), r = savedRun();
      if (g.prompts.length !== N_PROMPTS || g.prompts.some((p) => p.svg || p.oneShot || p.text.length < 4 || p.text.length > 160)) return null;
      game = g; prepDive(g);
      g.had = r && r.results.every((x, k) => x && x.prompt === g.prompts[k].text) ? r.results.slice() : [];
      if (r && !sameRoom && g.had.length && r.openAt && r.i === r.results.length && ranOut(r)) g.had.push({ answer: null, tier: -1, gain: 0, prompt: g.prompts[r.i].text, why: "time" });
      return g;
    },
    start: (g) => logStep(g, 0, "start"),
    keep: (g, openAt = 0) => saveRun(g, openAt), // leave the room and carry on alone later
    step(g, k) {
      const r = g.results[k], p = g.prompts[k];
      logStep(g, k + 1, r.tier >= 0 ? "hit" : r.why === "pass" ? "pass" : r.why === "time" ? "time" : "miss");
      if (r.tier >= 0 && r.canon && !p.noCrowd && SUPABASE_ENABLED) logDiveAnswer({ day: puzzleDay(), mode: "daily", pk: p.pk, ans: r.canon.ans, disp: r.canon.disp, tier: r.tier }).catch(() => {});
    },
    // On the board and in the streak straight away; the results screen can wait.
    finish(g, name) {
      const c = cfg(), m = g.depth; game = g;
      if (name && isAutoName(c.name)) { c.name = name; setSiteName(name); }
      g.rec = recordDive(g);
      markDailyDone("deep-dive", m, m.toLocaleString("en-GB") + " m");
      if (SUPABASE_ENABLED && m > 0) { g.posted = submitDiveScore({ name: (c.name || "").trim() || randomDiverName(), depth: m, mode: "daily", board: CFG.board }); g.posted.catch(() => {}); }
    },
    show(g) { game = g; renderResults(); },
  };
  async function openParty(from, room = null) {
    stopTimer(); game = { party: true }; panel.classList.remove("dd-classmode");
    panel.innerHTML = `<p class="muted dd-boardload">Loading…</p>`;
    try {
      const o = { fx, sound, from, code: room || "", onExit: () => renderLobby(), daily: divedToday() ? null : () => startDaily(), together };
      if (room != null) (await import("./diveroom.js?v=20270101b")).startRoom(panel, o); else (await import("./partydive.js?v=20270101b")).startParty(panel, o);
    } catch { renderLobby("Couldn't load that. Check your connection and try again."); }
  }
  const partyLink = () => (PARTY_ON ? { icon: "phone", label: "Friends", cls: "dd-partyentry", go: () => { fx(sound.beep); openParty("lobby", ""); } } : null);
  // Friend leagues: members see theirs; everyone else can make one.
  function leagueLink() {
    if (!ARCHIVE_ON || !SUPABASE_ENABLED) return null;
    const ls = myLeagues();
    return { icon: "crowd", label: ls.length > 1 ? "Leagues" : "League", cls: "dd-leagueentry", href: ls.length === 1 ? leagueUrl(ls[0].code) : ls.length ? "/league/" : "/league/?new=1", go: () => track("league_entry", { game: "deep-dive", member: ls.length ? 1 : 0 }) };
  }
  async function startArchive(day, btn) {
    const idle = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = "Loading…"; }
    try { game = await buildArchiveDive(day); }
    catch { if (btn) { btn.disabled = false; btn.textContent = "Try again"; } return; }
    if (btn) { btn.disabled = false; btn.textContent = idle; }
    track("archive_start", { game: "deep-dive", day, replay: !!archMine()[day] });
    fx(sound.beep);
    renderIntro(renderPrompt);
  }
  function renderArchive(focusDay) {
    stopTimer(); game = null; panel.classList.remove("dd-classmode");
    panel.innerHTML = "";
    track("archive_open", { game: "deep-dive" });
    const wrap = el("div", "dd-arch");
    wrap.appendChild(el("p", "dojo-eyebrow", "Deep Dive archive"));
    wrap.appendChild(el("h2", "dojo-title dd-arch-ttl", "Past dives"));
    wrap.appendChild(el("p", "dojo-lede", `Every daily dive since #${ARCHIVE_FROM}, the same seven prompts as on the day. Your first go at each one shows where you'd have ranked that day.`));
    const mine = archMine(), today = puzzleDay();
    const list = el("div", "dd-arch-list");
    let focusRow = null;
    archiveDays().forEach((day) => {
      const me = mine[day];
      const row = el("div", "dd-arch-row" + (me ? " is-done" : "") + (day === focusDay ? " is-focus" : ""));
      row.innerHTML = `<span class="dd-arch-num">#${day}</span><span class="dd-arch-body"><span class="dd-arch-date">${dayLabel(day)}${day === today - 1 ? " · yesterday" : ""}</span><span class="dd-arch-topics muted">${escapeHtml(archTopics(day))}</span></span>`
        + (me ? `<span class="dd-arch-mine"><b>${fmtM(me.m)}</b><span class="dd-arch-sq" aria-hidden="true">${escapeHtml(String(me.sq || ""))}</span></span>` : "");
      const btn = el("button", "btn " + (me ? "ghost" : "primary") + " dd-arch-go", me ? "Replay" : "Dive ▼");
      btn.addEventListener("click", () => startArchive(day, btn));
      row.appendChild(btn);
      list.appendChild(row);
      if (day === focusDay) focusRow = row;
    });
    wrap.appendChild(list);
    wrap.appendChild(el("p", "dd-arch-note muted", "Archive dives are practice: they don't touch your streak or today's leaderboard. A new dive joins the archive each day."));
    const row = el("div", "dojo-editbtns");
    if (!divedToday()) { const td = el("button", "btn primary", `Today's daily (#${today}) ▼`); td.addEventListener("click", () => startDaily(td)); row.appendChild(td); }
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    row.appendChild(back);
    wrap.appendChild(row);
    panel.appendChild(wrap);
    if (focusRow) requestAnimationFrame(() => { try { focusRow.scrollIntoView({ block: "center" }); } catch {} });
  }
  // Results: how this depth would have ranked among everyone who dived that day.
  function archiveRankBox(g, m, first) {
    const box = el("div", "dd-archrank");
    const when = dayLabel(g.archive);
    const line = el("p", "dd-archrank-line muted", `Checking how divers did on ${escapeHtml(when)}…`);
    box.appendChild(line);
    if (!first) {
      const prev = archMine()[g.archive];
      box.appendChild(el("p", "dd-archrank-note muted", prev ? `A replay: your first go (${fmtM(prev.m)}) is the one on your archive list.` : "A replay, just for practice."));
    }
    if (!SUPABASE_ENABLED) { line.textContent = "Leaderboards are offline."; return box; }
    diveDayBoard(g.archive).then((rows) => {
      if (!box.isConnected) return;
      if (!rows.length) { line.textContent = "There's no board for that day."; return; }
      // Ranked as if you'd dived that day: one more diver in the field.
      const deeper = rows.filter((r) => r.depth > m).length, total = rows.length + 1;
      const pct = Math.round((100 * rows.filter((r) => r.depth < m).length) / rows.length);
      line.classList.remove("muted");
      line.innerHTML = `<span class="dd-rankhero-n">#${deeper + 1}</span><span class="dd-rankhero-t">${ifCrowd(total, (n) => `of ${n} `)}on ${escapeHtml(when)}</span>`;
      line.className = "dd-rankhero dd-archrank-line";
      const sub = el("p", "dd-rank muted");
      sub.innerHTML = deeper === 0 ? `${ico("wave", "ico-wave")} Deeper than everyone who dived it on the day.`
        : `${ico(pct >= 50 ? "wave" : "bubble", "ico-wave")} ${pct > 0 ? `${pct >= 50 ? "Deeper than" : "Ahead of"} <b>${pct}%</b> of that day's divers. ` : ""}The deepest went to ${fmtM(rows[0].depth)}.`;
      box.appendChild(sub);
      const top = el("ol", "dd-archrank-top");
      rows.slice(0, 3).forEach((r) => { const li = el("li", ""); li.innerHTML = `<span>${escapeHtml(String(r.name || "Diver"))}</span><b>${fmtM(r.depth)}</b>`; top.appendChild(li); });
      box.appendChild(el("p", "dd-archrank-toph", `Deepest on ${escapeHtml(when)}`));
      box.appendChild(top);
      if (rows.length >= 5) { const dist = el("div", "dd-dist"); dist.innerHTML = depthHistogram(rows.map((r) => r.depth), m, `Dives on ${escapeHtml(when)}`); box.appendChild(dist); }
    }).catch(() => { line.textContent = "Couldn't load that day's board."; });
    return box;
  }

  /* ---------- class code box ----------
     Most players arrive from school, so the lobby offers the class board up
     front: pupils type their teacher's code (and pick a name on the class
     page), teachers get a link to make a class. Members just see their class. */
  function classBox() {
    const box = el("div", "dd-classbox");
    const mine = myClass();
    if (mine) {
      box.classList.add("is-member");
      box.innerHTML = `<p class="dd-classbox-ttl">${ico("crowd")} <span>Your class: <b>${escapeHtml(mine.name || mine.code)}</b></span></p>`
        + `<a class="dd-classbox-link" href="${classUrl(mine.code)}">See the class board →</a>`;
      return box;
    }
    box.appendChild(el("p", "dd-classbox-ttl", `${ico("crowd")} <span>Playing with your class?</span>`));
    const form = el("form", "dd-classbox-row");
    const inp = el("input", "dojo-input dd-classbox-in");
    inp.placeholder = "Class code"; inp.maxLength = 9; inp.autocomplete = "off"; inp.spellcheck = false;
    inp.setAttribute("autocapitalize", "characters"); inp.setAttribute("aria-label", "Class code");
    const join = el("button", "btn dd-classbox-go", "Join"); join.type = "submit";
    form.append(inp, join);
    const msg = el("p", "dd-classbox-msg"); msg.hidden = true; msg.setAttribute("role", "status");
    const say = (t) => { msg.hidden = false; msg.textContent = t; };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (join.disabled) return;
      const code = normCode(inp.value);
      if (!CODE_RE.test(code)) { say("A class code is 6 letters and numbers, like K7M2QX."); inp.focus(); return; }
      join.disabled = true; say("Finding your class…");
      try {
        const info = await classInfo(code);
        if (!info) { say("No class has that code. Check it with your teacher."); join.disabled = false; inp.select(); return; }
        track("class_code_box", { from: CFG.board });
        location.href = classUrl(code);
      } catch (err) { say((err && err.message) || "Couldn't check that code. Try again."); join.disabled = false; }
    });
    const owned = Object.keys(ownedClasses()).length;
    const teach = el("p", "dd-classbox-teach", owned
      ? `<a href="${CLASS_PAGE}">Your class boards →</a>`
      : `Teaching? <a href="${CLASS_PAGE}?new=1">Make a free class leaderboard</a> and give your class the code.`);
    box.append(form, msg, teach);
    return box;
  }

  /* ---------- lobby ---------- */
  function renderLobby(flash) {
    stopTimer(); game = null; panel.classList.remove("dd-classmode");
    if (challenge && !dareSkipped && !flash && !divedToday()) { renderDare(); return; }
    panel.innerHTML = "";
    // The big button is today's dive until that's done, then a fresh one (or the Endless
    // dive that's still going). A practice-only dive (the GCSE page) has no daily: every
    // dive is fresh.
    const c = cfg(), done = !CFG.practiceOnly && c.dailyDone === dateSeed();
    const endless = ENDLESS_ON && (wantEndless || (done && !!savedEnd())); wantEndless = false;
    if (CFG.practiceOnly) { if (c.daily) { c.daily = false; save(); } } else c.daily = !endless && !done;
    const run = c.daily ? savedRun() : null, er = endless ? savedEnd() : null;
    const newHere = !c.dives && !run;

    const card = el("div", "dd-lobby");
    const hero = el("div", "dd-hero");
    hero.innerHTML = `
      ${heroHtml(myPal())}
      <h2 class="dojo-title dd-hero-ttl">${escapeHtml(CFG.title)}${CFG.titleSub ? ` <span class="dojo-title-sub">${escapeHtml(CFG.titleSub)}</span>` : ""}</h2>`;
    card.appendChild(hero);
    { const chc = challengeCard(); if (chc) card.appendChild(chc); }
    const more = []; // everything that isn't needed to start playing
    // Back after a finished daily: its result takes the place of the intro line.
    // "See what everyone said" opens that day's answers, under More.
    const res = !QUIET && KS3 && CFG.deal ? pendingResult(c) : null;
    let ym = null, moreBox = null, resPrompts = null;
    if (res && res.day >= GK_DAY) { try { resPrompts = CFG.deal(mulberry32(ymdOfDay(res.day)), res.day); } catch { resPrompts = null; } }
    const said = resPrompts ? resPrompts.map((p) => (p.oneShot || p.noCrowd ? null : pkOf(p.text))) : [];
    if (res) {
      card.classList.add("has-result"); // a shorter picture, so Begin stays in view
      card.appendChild(resultCard(res, {
        prompts: said, stats: said.some(Boolean) ? diveStats(said.filter(Boolean)) : null,
        onAnswers: !resPrompts ? null : () => { const d = ym && ym.querySelector("details"); if (!d) return; moreBox.open = d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); },
      }));
      if (!resSeen) { resSeen = true; track("result_card", { game: "deep-dive", age: res.age }); }
    } else if (!done) {
      const lede = el("p", "dojo-lede", endless ? "Questions keep coming until you've missed three." : CFG.lede);
      card.appendChild(lede);
      // Back another day? How their rarest answer turned out takes the intro line's place.
      if (KS3 && CFG.deal && !endless && !challenge && !run && pendingResult(c)) {
        lede.classList.add("dd-last"); lede.textContent = "";
        lastLine(c).then((l) => { if (!lede.classList.contains("dd-nudged")) lede.innerHTML = l ? `<span>${ico("gem")} ${l}</span>` : `<span>${CFG.lede}</span>`; });
      }
      // A league friend is waiting? Their depth takes the intro line's place.
      if (KS3 && !endless && !challenge && myLeagues().length) {
        const say = () => { if (!nudger) return; lede.classList.add("dd-nudged"); lede.innerHTML = `${ico("bell")} <b>${escapeHtml(nudger.name)}</b> got to <b>${fmtM(nudger.depth)}</b> today${nudger.more ? `, and ${nudger.more === 1 ? "another friend is" : `${nudger.more} more friends are`} waiting` : ""}. Your turn!`; };
        if (nudgeAsked === puzzleDay()) say();
        else { nudger = null; nudgeAsked = puzzleDay(); nudgedBy().then((n) => { nudger = n; if (n) { track("nudged_seen", {}); say(); } }).catch(() => {}); }
      }
      // A running score with someone? That goes there instead.
      if (KS3 && !endless && !challenge && hasRivals()) rivals(c.name).then((list) => { const l = rivalLine(list); if (l && !nudger) { lede.classList.add("dd-nudged"); lede.innerHTML = l; } });
    }
    card.appendChild(lobbyStatus({ done: done ? "Done today" : "", streak: KS3 ? liveStreak() : 0 }));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));

    // Play.
    const go = el("button", "btn primary dojo-begin", endless ? (er ? "Carry on your Endless dive" : "▼ Endless dive ▼") : run ? "▼ Carry on today's dive ▼" : done ? "▼ Dive again ▼" : "▼ Begin descent ▼");
    go.addEventListener("click", async () => {
      if (go.disabled) return;
      if (endless) { fx(sound.beep); startEndless(go, "lobby"); return; }
      if (cfg().daily) { startDaily(go); return; }
      if (done) track("again_click", { game: "deep-dive", from: "lobby" });
      fx(sound.beep); game = buildDive(false); renderIntro(renderPrompt);
    });
    if (c.daily && CFG.deal === dealGkDive) listsFor(diveDayPlan(puzzleDay())); // ready before the first question
    const play = KS3 ? lobbyNext(go, "deep-dive", { keep: true }) : el("div", "lob-play"); if (!KS3) play.appendChild(go);
    const line = run ? `<b>${run.results.length} of ${N_PROMPTS}</b> done, <b>${fmtM(run.depth | 0)}</b> so far.`
      : er ? `<b>${fmtM(er.depth | 0)}</b> so far, ${er.tanks} ${er.tanks === 1 ? "tank" : "tanks"} of air left.`
      : endless && done ? (c.endBest ? `Your best: <b>${fmtM(c.endBest)}</b>` : "Keep going until you've missed three.") : done ? "Seven new questions." : "";
    if (line) go.after(el("p", "dd-resumeline", line));
    if (endless && !done) { const b = el("button", "dd-textbtn", "Play today's dive"); b.type = "button"; b.addEventListener("click", () => startDaily(b)); go.after(b); }
    card.appendChild(play);
    if (KS3 && done) {
      const rv = el("div", "rv-mount"), ng = el("div", "ng-mount"); card.append(rv, ng);
      if (hasRivals()) rivals(c.name).then((list) => renderRivals(rv, list, { source: "lobby", send: (r, b) => sendToRival(r, b, todaysDepth()) }));
      renderNudges(ng, { source: "lobby" }).catch(() => {});
    }

    // The small links under it.
    {
      const leg = el("div", "dd-legend");
      TIERS.forEach((t) => { const r = el("div", "dd-leg " + t.cls); r.innerHTML = `<span class="dd-leg-name">${t.name}</span><span class="dd-leg-pts">${t.pts * 10} m</span>`; leg.appendChild(r); });
      card.appendChild(lobbyLinks([
        partyLink(), newHere ? null : archiveLink(), newHere && !myLeagues().length ? null : leagueLink(),
        howLink([
        "Type anything that fits the prompt. Any right answer scores, and a wrong one only costs you time.",
        "The rarer your answer, the deeper you dive. Once enough people have answered, the crowd decides what's rare.",
        "Right answers in a row multiply your depth.",
        ], [leg]),
      ]));
    }
    if (SUPABASE_ENABLED && myClass()) card.appendChild(classBox());
    // A first visit is the picture, one line and the button: the board, the badges and the
    // rest come once there's a dive to put on them.
    const bare = newHere && !CFG.practiceOnly && !/[?&]class=1\b/.test(location.search);
    if (SUPABASE_ENABLED && !bare) card.appendChild(makeBoard(endless && !done ? "endless" : CFG.board, { short: true }));

    /* ---- under More ---- */
    // The name on the leaderboard: made up at first, changed here.
    if (SUPABASE_ENABLED) {
      const nameRow = el("div", "dojo-field dojo-field-inline dd-namerow");
      nameRow.appendChild(el("label", "dojo-lbl", "Your name"));
      const nin = el("input", "dojo-input dd-lobbyname"); nin.maxLength = 24; nin.value = c.name; nin.placeholder = "Your name"; nin.setAttribute("aria-label", "Your name");
      nin.addEventListener("input", () => { cfg().name = nin.value; setSiteName(nin.value); save(); });
      const reroll = el("button", "btn ghost dd-namereroll", ico("dice")); reroll.title = "New random name"; reroll.setAttribute("aria-label", "New random name");
      reroll.addEventListener("click", () => { nin.value = randomDiverName(); cfg().name = nin.value; setSiteName(nin.value); save(); });
      nameRow.append(nin, reroll);
      more.push(nameRow);
    }
    // Other ways to dive.
    if (!CFG.practiceOnly) {
      const ways = el("div", "dd-ways");
      const way = (cls, label, fn) => { const b = el("button", "btn ghost " + cls, label); b.type = "button"; b.addEventListener("click", () => fn(b)); ways.appendChild(b); };
      if (ENDLESS_ON && !endless) way("dd-way-endless", "Endless dive", (b) => startEndless(b, "lobby"));
      if (ways.children.length) more.push(ways);
    }
    // Yesterday's daily, with what everyone said (and what you said). With a
    // result waiting, it's the day that result is for.
    if (KS3 && CFG.deal && SUPABASE_ENABLED) {
      const ys = res && resPrompts ? ymdOfDay(res.day) : yesterdaySeed(), yday = dayOfSeed(ys);
      let yp = null;
      if (yday >= GK_DAY) { try { yp = CFG.deal(mulberry32(ys), yday); } catch { yp = null; } }
      if (yp && yp.length) {
        const c0 = cfg(), mine = c0.ydAns && c0.ydAns.seed === ys ? c0.ydAns.a : null;
        const list = yp.map((p, i) => ({ p, me: mine && mine[i] && (!mine[i].pk || mine[i].pk === pkOf(p.text)) ? mine[i] : null })).filter(({ p }) => !p.oneShot && !p.noCrowd);
        ym = el("div", "yd-mount"); more.push(ym);
        renderYesterday(ym, { game: "deep-dive", day: yday, label: "dive", kick: res && res.age > 1 ? `Dive #${yday} · ${dayLabel(yday)}` : "", prompts: list.map(({ p }) => ({ text: p.text, pk: pkOf(p.text) })), mine: mine ? list.map((x) => x.me) : null });
      }
    }
    // AI theme dive: type any theme and the Dive-Master writes a fresh pack of
    // rarity prompts for it. Scored locally, so it's a practice dive (off the
    // shared board). On the GCSE, KS3 and A-level pages, where every dive is practice;
    // hardly anyone on the daily's page opened it.
    if (SUPABASE_ENABLED && CFG.practiceOnly) {
      const ai = el("div", "dd-aidive");
      ai.appendChild(el("p", "dd-aidive-sub muted", "Any theme, written for you on the spot. A one-off practice dive, off the leaderboard."));
      const row = el("div", "dd-aidive-row");
      const inp = el("input", "dojo-input"); inp.maxLength = 60; inp.placeholder = "e.g. space · prime numbers · Greek myths · the periodic table"; inp.value = cfg().theme || "";
      inp.addEventListener("input", () => { cfg().theme = inp.value; save(); });
      const dive = el("button", "btn dd-aidive-go", "Dive this theme");
      const note = el("p", "muted dd-aidive-note"); note.hidden = true;
      const startAi = () => {
        const theme = (inp.value || "").trim();
        if (!theme) { note.hidden = false; note.textContent = "Type a theme first."; inp.focus(); return; }
        note.hidden = false; note.textContent = "Summoning a dive on “" + theme + "”…"; dive.disabled = true;
        divePack(theme).then((pack) => {
          dive.disabled = false;
          if (!pack) { note.textContent = "Couldn't write a dive for that theme — try another, like “prime numbers” or “space”."; return; }
          note.hidden = true; game = buildAiDive(pack, theme); fx(sound.beep); renderIntro(renderPrompt);
        }).catch(() => { dive.disabled = false; note.textContent = "The Dive-Master is offline — try again, or play the daily dive."; });
      };
      dive.addEventListener("click", startAi);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") startAi(); });
      row.append(inp, dive);
      ai.append(row, note);
      const aiFold = el("details", "dd-fold dd-aifold");
      aiFold.innerHTML = `<summary>${ico("sparkle", "ico-sparkle")} Pick your own theme</summary>`;
      aiFold.appendChild(ai);
      more.push(aiFold);
    }
    // For teachers: play on a projector with no clock, or print the prompts.
    let classFold;
    {
      const tp = el("details", "dd-fold dd-teach");
      tp.innerHTML = `<summary>${ico("crowd")} Playing in class</summary>`;
      const body = el("div", "dd-teach-body");
      body.appendChild(el("p", "dd-teach-txt", CFG.practiceOnly ? "Class mode plays the dive with no timer and bigger text, so a class can debate each prompt and agree the rarest answer. Each class dive is a fresh set of prompts, and class scores aren't posted to the leaderboard." : "Class mode plays the dive with no timer and bigger text, so a class can debate each prompt and agree the rarest answer. It's today's dive, or a random one if you've done that, and class scores aren't posted."));
      const btns = el("div", "dd-teach-btns");
      const cm = el("button", "btn primary", "Start in class mode");
      cm.addEventListener("click", async () => {
        if (cm.disabled) return;
        fx(sound.beep);
        if (cfg().daily) { cm.disabled = true; try { game = await buildDailyDive(); } finally { cm.disabled = false; } }
        else game = buildDive(false);
        game.classMode = true;
        track("class_start", { game: "deep-dive", daily: !!game.daily });
        renderIntro(renderPrompt);
      });
      btns.appendChild(cm);
      if (!CFG.practiceOnly && todaysPrompts()) { const pr = el("button", "btn ghost", "Print today's prompts"); pr.addEventListener("click", printPrompts); btns.appendChild(pr); }
      body.appendChild(btns);
      if (SUPABASE_ENABLED && !myClass()) body.appendChild(classBox());
      tp.appendChild(body);
      more.push(tp); classFold = tp;
    }
    // Achievements: a strip of badges, unlocked in colour, locked greyed out.
    const stats = cfg();
    const statRow = el("div", "dd-stats");
    const tile = (val, lbl) => `<div class="dd-stat"><span class="dd-stat-val">${val}</span><span class="dd-stat-lbl">${lbl}</span></div>`;
    if (stats.endBest) statRow.classList.add("four");
    statRow.innerHTML = tile(stats.best + " m", "Best depth") + (stats.endBest ? tile(fmtM(stats.endBest), "Best Endless") : "") + (CFG.practiceOnly ? tile(stats.bestChain ? "×" + chainMult(stats.bestChain).toFixed(1) : "—", "Best chain") : tile((stats.streak || 0) + (stats.streak ? " " + FLAME : ""), "Day streak")) + tile(stats.dives, "Dives");
    const unlocked = stats.achievements || [];
    const ach = el("details", "dd-fold dd-ach");
    ach.innerHTML = `<summary>${ico("medal")} Badges · ${unlocked.length}/${ACH.length}</summary>`;
    const achRow = el("div", "dd-ach-row");
    ACH.forEach((a) => { const on = unlocked.includes(a.id); const b = el("div", "dd-badge" + (on ? "" : " locked")); b.title = `${a.label} — ${a.desc}`; b.innerHTML = `<span class="dd-badge-ico">${on ? a.icon : lockedBadge()}</span><span class="dd-badge-name">${escapeHtml(on ? a.label : "Locked")}</span>`; achRow.appendChild(b); });
    ach.appendChild(achRow);
    more.push(ach, statRow);
    if (KS3 && hasRivals()) { const rf = el("div", "rv-foldmount"); more.push(rf); rivals(c.name).then((list) => { const f = rivalsFold(list); if (f) rf.appendChild(f); }); }
    // Signed-out players can make a free account to keep streaks and badges safe.
    const offer = saveOffer("Keep your streak and badges on any device");
    if (offer) more.push(offer);
    moreBox = lobbyMore(...more);
    if (!bare) card.appendChild(moreBox);
    panel.appendChild(card);
    if (/[?&]class=1\b/.test(location.search)) { moreBox.open = classFold.open = true; classFold.scrollIntoView({ block: "center" }); }
  }

  // Give each prompt its key and fetch what earlier divers said (non-blocking;
  // until it arrives the hand-made tiers score).
  function prepDive(g) {
    if (!g || g.prepped) return; g.prepped = true;
    g.replay = !!(g.daily && cfg().dailyDone === dateSeed());
    g.firstDive = !cfg().dives;
    g.stats = {};
    g.prompts.forEach((p) => { p.pk = pkOf(p.text); });
    listsFor(g.prompts);
    if (g.ai || !SUPABASE_ENABLED) return;
    const pks = [...new Set(g.prompts.filter((p) => !p.oneShot && !p.noCrowd).map((p) => p.pk))];
    diveStats(pks).then((st) => { if (game === g && st) Object.assign(g.stats, st); }).catch(() => {});
  }

  /* ---------- the dive animation (lobster descending + a maths fact) ---------- */
  function renderIntro(then) {
    stopTimer();
    prepDive(game);
    panel.innerHTML = "";
    const sc = el("div", "dd-intro");
    sc.innerHTML = `
      <div class="dd-intro-sea">
        <div class="dd-sealayer dd-sea1"></div><div class="dd-sealayer dd-sea2"></div>
        <div class="dd-bubbles">${"<span></span>".repeat(10)}</div>
        <div class="dd-intro-lob">${SUB()}</div>
      </div>
      <p class="dd-intro-ttl">Down we go…</p>`;
    const skip = el("button", "btn ghost dd-skip", "Start diving ▸");
    sc.appendChild(skip);
    panel.appendChild(sc);
    let went = false;
    const go = () => { if (went) return; went = true; clearTimeout(t); then(); };
    skip.addEventListener("click", go);
    const t = setTimeout(go, 2600);
  }

  /* ---------- a prompt ---------- */
  function renderPrompt() {
    stopTimer();
    if (!listsIn([game.prompts[game.i]])) { whenLists([game.prompts[game.i]], renderPrompt); return; }
    const g = game, p = g.prompts[g.i];
    prepDive(g);
    // One sea per dive: the stage stays put between prompts so the lobster's
    // position (and its idle animation) carries on; only the card is rebuilt.
    const secs = g.endless ? endSecs(g.i) : SECS;
    if (g.endless) topUpEndless(g);
    if (p.ek) { const c = cfg(); c.endSeen = (c.endSeen || []).filter((k) => k !== p.ek).concat(p.ek).slice(-400); }   // Endless and "Dive again" deal what hasn't been seen lately
    if (!g.scene) { g.scene = diveScene(g.endless); const s = seaStage(g.scene, "dd-stage"); g.stage = s.stage; g.slot = s.content; if (g.depth) g.scene.set(g.depth); }
    if (g.i === 0 && !g.results.length && !g.started) { g.started = true; logStep(g, 0, "start"); }
    // A new diver's very first prompt has no clock: they're still working out how
    // the game goes, and nearly half were running out of time or passing on it.
    const noClock = !!(g.firstDive && g.i === 0 && !g.classMode && !g.archive);
    // The prompt's clock starts now (or carries on, after a resume part-way through it).
    g.openAt = g.resumeOpenAt || Date.now(); g.resumeOpenAt = 0;
    saveRun(g, noClock ? 0 : g.openAt);
    if (g.stage.parentNode !== panel) { panel.innerHTML = ""; panel.appendChild(g.stage); }
    g.slot.innerHTML = "";
    const wrap = el("div", "dd-dive");
    wrap.appendChild(el("div", "dojo-toprow", `
      <span class="dojo-set">${g.endless ? "Endless dive" : g.archive ? "Dive #" + g.archive + " · archive" : g.daily ? "Daily dive #" + dayOfSeed(g.seed) : CFG.shareName}</span>
      <span class="dojo-topbtns">
        ${g.chain >= 2 ? `<span class="dd-chain">${FLAME} ×${chainMult(g.chain).toFixed(1)}</span>` : ""}
        <span class="dd-depth" id="ddDepth">${g.depth.toLocaleString("en-GB")} m</span>
        <button class="btn ghost" id="ddQuit">End</button>
      </span>`));
    wrap.appendChild(el("p", "dd-count", `${g.endless ? `Question ${g.i + 1}` : g.i + 1 === N_PROMPTS ? "Last prompt" : `Prompt ${g.i + 1} of ${N_PROMPTS}`} · ${zoneFor(g.depth, g.endless).name}`));
    // A pip per prompt, coloured by how each went: the dive so far at a glance.
    const pipCls = (r) => (r.tier >= 0 ? "dd-" + TIERS[r.tier].cls : "miss");
    const pips = el("div", "dd-pips"); pips.setAttribute("aria-hidden", "true");
    if (g.endless) { pips.className = "dd-air"; pips.removeAttribute("aria-hidden"); pips.innerHTML = tanksHtml(g.tanks); }
    else pips.innerHTML = Array.from({ length: N_PROMPTS }, (_, k) => `<span class="dd-pip ${g.results[k] ? pipCls(g.results[k]) : k === g.i ? "now" : ""}"></span>`).join("");
    wrap.appendChild(pips);
    if (g.resumedLate) { g.resumedLate = false; wrap.appendChild(el("p", "dd-resumenote", g.endless ? "Welcome back. The question you left ran out of time, so it cost a tank of air." : "Welcome back. The prompt you left ran out of time, so it scored 0 m. On you go.")); }
    const bar = el("div", "dd-timer"); const fill = el("div", "dd-timer-fill"); bar.appendChild(fill); wrap.appendChild(bar);
    // Class mode (projector): no clock, bigger text, so a class can talk it over.
    panel.classList.toggle("dd-classmode", !!g.classMode);
    if (g.classMode) { bar.hidden = true; wrap.appendChild(el("p", "dd-classnote", "Class mode · no timer. Agree an answer, then type it in.")); }
    if (noClock) bar.hidden = true;
    if (g.firstDive && g.i === 1) logStep(g, 2, "show");
    if (p.svg) { const fig = el("div", "dd-figure"); fig.innerHTML = p.svg; wrap.appendChild(fig); }
    wrap.appendChild(el("div", "dd-prompt", mathHtml(p.text)));
    // Only the questions that need a word of explaining have one.
    if (p.tip) wrap.appendChild(el("p", "dd-tip", mathHtml(p.tip)));

    const form = el("div", "dd-inputrow");
    const input = el("input", "dojo-input dd-input"); input.type = "text"; input.autocomplete = "off"; input.placeholder = "Type your answer…"; input.setAttribute("autocapitalize", "off"); input.spellcheck = false;
    // Number-only prompts bring up the phone's number keypad.
    if (p.numeric || (p.score && p.score.numeric)) { input.inputMode = "numeric"; input.setAttribute("pattern", "[0-9]*"); }
    const dive = el("button", "btn primary", "Dive");
    const pass = el("button", "btn ghost", "Pass");
    form.append(input, dive, pass);
    wrap.appendChild(form);
    // On-screen maths keyboard for the awkward-to-type symbols (π, √, ², fractions…).
    const keys = keysFor(p), pad = keys === "none" ? null : mathKeyboard(input, { layout: "full", anchor: form, tucked: keys === "tucked" });
    const fb = el("p", "dd-feedback"); wrap.appendChild(fb);
    // Under a new diver's first question: how scoring works, and a couple of
    // answers to tap if nothing comes to mind.
    const firstBits = [];
    let ideas = null;
    // Half of new divers get four answers to tap instead, one common, one rare and
    // two in between, so the first tap shows how the game works. A tapped answer
    // scores as the list has it and isn't counted in what divers say.
    const taps = noClock && tapFirst(p) ? tapsOf(p) : null;
    if (taps) {
      const box = el("div", "dd-taps");
      shuffleR(Math.random, taps).forEach((t) => {
        const b = el("button", "btn ghost dd-tap", escapeHtml(t.w)); b.type = "button";
        b.addEventListener("click", () => {
          if (done || grading) return;
          logStep(g, 1, "hint");
          finish({ answer: t.w, tier: t.tier, ...applyScore(t.tier), prompt: p.text, reveal: p.reveal, tapped: true, canon: canonAnswer(p, t.w) });
          fx(t.tier >= 3 ? sound.fanfare : sound.beep);
        });
        box.appendChild(b);
      });
      const lead = el("p", "dd-taplead", "Tap the one fewest people would say"), or = el("p", "dd-tapor", "or type your own");
      form.before(lead, box, or); firstBits.push(lead, box, or);
      pass.hidden = true; dive.className = "btn ghost";
      logStep(g, 1, "show");
    } else if (noClock) {
      const common = ((p.tiers || [])[0] || "").split(",").map((w) => w.trim()).filter(Boolean).slice(0, 2);
      if (common.length === 2) {
        pass.textContent = "Stuck?";
        ideas = (asked) => {
          if (done || ideas.shown) return; ideas.shown = true;
          const row = el("div", "dd-ideas", `<span>${asked ? "Try one of these" : "Stuck? Try one of these"}</span>`);
          common.forEach((w) => { const b = el("button", "btn ghost dd-idea", escapeHtml(prettyAns(w))); b.addEventListener("click", () => { if (done || grading) return; logStep(g, g.i + 1, "hint"); input.value = prettyAns(w); submit(); }); row.appendChild(b); });
          (fb.textContent ? fb : form).after(row); firstBits.push(row); pass.textContent = "Pass";
        };
        setTimeout(() => { if (game === g && g.i === 0 && !input.value.trim()) ideas(false); }, 15000);
      }
      const tip = el("div", "dd-firsttip", `<p>No clock on this one. Rarer goes deeper:</p>`
        + `<p class="dd-firstdemo" style="--w:14%"><span>Name a fruit: <b>apple</b></span><i></i><em>100 m</em></p>`
        + `<p class="dd-firstdemo deep" style="--w:85%"><span>Name a fruit: <b>lychee</b></span><i></i><em>850 m</em></p>`);
      form.after(tip); firstBits.push(tip);
    } else if (!g.endless && !g.classMode && !p.oneShot) {
      // Stuck on a later question: two answers turned down, or the clock nearly out
      // with nothing typed. The easy answers score a plain 100 m, so finding your
      // own always beats them, and they aren't counted in what divers say.
      const easy = easyTwo(p);
      if (easy.length) ideas = () => {
        if (done || ideas.shown) return; ideas.shown = true;
        const row = el("div", "dd-ideas", "<span>Stuck? Tap one for 100 m</span>");
        easy.forEach((w) => { const b = el("button", "btn ghost dd-idea", escapeHtml(prettyAns(w))); b.type = "button"; b.addEventListener("click", () => {
          if (done || grading) return;
          logStep(g, g.i + 1, "hint"); breakChain();
          finish({ answer: prettyAns(w), tier: 0, gain: TIERS[0].pts * 10, mult: 1, prompt: p.text, reveal: p.reveal, helped: true, canon: canonAnswer(p, w) }); fx(sound.beep);
        }); row.appendChild(b); });
        (fb.textContent ? fb : form).after(row); firstBits.push(row);
        setTimeout(() => { try { row.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch {} }, 80);
      };
    }
    g.slot.appendChild(wrap);
    // Reading the last result can leave the top of the dive under the header.
    if (!playTop(g.stage) && g.i > 0 && g.stage.getBoundingClientRect().top < 60) { try { g.stage.scrollIntoView({ block: "start" }); } catch {} }

    panel.querySelector("#ddQuit").addEventListener("click", () => {
      if (g.endless) {
        if (!g.results.length) { delete cfg().endRun; save(); renderLobby(); return; }
        if (confirm(`Finish this dive here? Your ${fmtM(g.depth)} still counts.`)) renderEndResults();
        return;
      }
      if (runOn(g)) { if (confirm("Leave this dive? It's saved, so you can carry on later today." + (noClock ? "" : " (The clock on this prompt keeps running.)"))) { stopTimer(); renderLobby(); } return; }
      if (confirm("End this dive?")) renderLobby();
    });
    // With answers to tap, a phone's keyboard would only cover them.
    if (!taps) setTimeout(() => input.focus(), 30);

    let done = false; // locked once this prompt is scored/passed
    let grading = false; // waiting for the answer checker
    let nopes = 0, refused = null; // answers turned down on this prompt, and the last of them
    let checks = 0; const tried = new Set(); // unlisted answers sent to the checker on this prompt
    let pausedMs = 0, pauseAt = 0; // the clock stops while an answer is being checked
    const pauseClock = () => { if (!pauseAt) pauseAt = Date.now(); };
    const resumeClock = () => { if (pauseAt) { pausedMs += Date.now() - pauseAt; pauseAt = 0; } };
    const crowdOn = !p.oneShot && !p.noCrowd && !g.ai;
    const finish = (res) => {
      if (done) return; done = true; stopTimer();
      g.results.push(res); if (res.tier >= 0) g.depth += res.gain || 0;
      logStep(g, g.i + 1, res.tier >= 0 ? "hit" : res.why === "pass" ? "pass" : res.why === "time" ? "time" : "miss");
      // Endless: a miss uses a tank of air; a Sunken treasure fills one back up.
      if (g.endless) {
        if (res.tier < 0) g.tanks--;
        else if (res.tier === 5 && g.tanks < END_TANKS) { g.tanks++; res.air = true; }
        pips.innerHTML = tanksHtml(g.tanks);
        const w = pips.querySelectorAll(".dd-tankwrap")[res.tier < 0 ? g.tanks : g.tanks - 1];
        if (w && (res.tier < 0 || res.air)) w.classList.add(res.air ? "filled" : "popped");
      } else { const pip = pips.children[g.i]; if (pip) pip.className = "dd-pip " + pipCls(res); }
      // Save the answer (anonymously) so rarity can come from what people really say.
      if (crowdOn && res.tier >= 0 && res.answer && !res.tapped && !res.helped) {
        if (!res.canon) res.canon = canonAnswer(p, res.answer);
        if (res.canon && !g.replay && !g.classMode && !g.archive && SUPABASE_ENABLED) logDiveAnswer({ day: puzzleDay(), mode: g.endless ? "endless" : g.daily ? "daily" : "random", pk: p.pk, ans: res.canon.ans, disp: res.canon.disp, tier: res.tier }).catch(() => {});
      }
      fb.className = "dd-feedback"; fb.textContent = ""; fb.hidden = true;
      input.disabled = dive.disabled = pass.disabled = true;
      saveRun(g, 0);
      const d = panel.querySelector("#ddDepth"); if (d) d.textContent = g.depth.toLocaleString("en-GB") + " m";
      if (res.tier >= 3) { wrap.classList.remove("dd-pulse"); void wrap.offsetWidth; wrap.classList.add("dd-pulse"); }
      // The sea: sink by the gain, or shrug on a miss.
      if (res.tier >= 0) g.scene.set(g.depth, { pop: `+${res.gain.toLocaleString("en-GB")} m`, kind: TIERS[res.tier].cls, big: res.tier >= 3 });
      else g.scene.miss("0 m");
      form.hidden = true; if (pad) pad.hidden = true; firstBits.forEach((n) => n.remove());
      const card = revealCard(res);
      wrap.appendChild(card);
      try { card.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch {}
    };
    // After every answer: how it scored, where it sits on the tier ladder, a
    // deeper answer to learn, then Next when ready.
    const revealCard = (res) => {
      const t = res.tier >= 0 ? TIERS[res.tier] : null;
      const card = el("div", "qf-card");
      const why = t ? `<b class="dd-${t.cls}">${escapeHtml(t.name)}</b>` : `<b class="qf-miss">${res.why === "pass" ? "Passed" : res.why === "time" ? "Out of time" : "Not this time"}</b>`;
      const gain = t ? `+${res.gain.toLocaleString("en-GB")} m${res.mult > 1 ? ` <span class="dd-multtag">${FLAME}×${res.mult.toFixed(1)}</span>` : ""}` : "0 m";
      card.innerHTML = `<div class="qf-head"><span class="qf-kicker">${why}</span><span class="qf-gain">${gain}</span></div>`
        + (res.answer ? `<p class="qf-ans">“${escapeHtml(res.answer)}”${res.note ? ` <span class="muted qf-note">${escapeHtml(res.note)}</span>` : ""}</p>` : "")
        + (res.tapped ? taps.map((x) => `<p class="dd-firstdemo${x.tier === res.tier ? " mine" : ""}${x.tier >= 3 ? " deep" : ""}" style="--w:${TIERS[x.tier].pts}%"><span>${escapeHtml(x.w)}</span><i></i><em>${TIERS[x.tier].pts * 10} m</em></p>`).join("")
          : p.oneShot ? "" : ladderHtml(TIERS, res.tier, [0, 1, 2, 3, 4, 5]));
      if (crowdOn && !res.tapped) {
        const html = crowdHtml(g.stats && g.stats[p.pk], res.tier >= 0 ? res.canon : null);
        if (html) card.appendChild(el("div", "dd-crowd", html));
        if (res.crowd && !noClock) card.appendChild(el("p", "dd-crowd-note muted", `Rarity set by ${ifCrowd(res.crowd, (n) => `${n} divers' answers`, "real divers' answers")}.`));
      }
      let hint = "";
      if (res.tapped) hint = "";
      else if (p.oneShot && p.reveal) hint = `${BULB} ${mathHtml(p.reveal)}`;
      else if (res.tier === 5) hint = `${ico("trophy", "ico-trophy")} One of the deepest answers there is.`;
      else if (p.top && p.top.length) {
        const mine = normA(res.answer || "");
        const deeper = p.top.filter((x) => !mine || normA(x.replace(/\s*\([^)]*\)\s*$/, "")) !== mine && (res.tier < 0 || metresOf(x) > TIERS[res.tier].pts * 10)).slice(0, 2);
        if (deeper.length) hint = `${BULB} ${res.tier >= 0 ? "Deeper" : "You could've said"}: ${deeper.map(inMetres).join(" · ")}`;
      } else if (p.deep) hint = p.deep;
      // The first score a new diver ever sees: say what it means.
      if (noClock) card.appendChild(el("p", "dd-firstwhy", res.tier < 0 ? "No harm done. Six more to come." : res.tier === 0 ? "Lots of people say that, so it's a short dive. Think rarer." : res.tier < 3 ? "Fewer people say that, so you go further down." : "Hardly anyone says that. That's how you win!"));
      if (hint) card.appendChild(el("p", "qf-hint", hint));
      if (noClock) card.appendChild(el("p", "dd-firstclock", `The rest have a ${SECS}-second clock.`));
      if (g.endless) {
        const air = res.air ? "Sunken treasure! That fills a tank of air back up." : res.tier >= 0 ? "" : g.tanks <= 0 ? "That was your last tank of air." : `That cost a tank of air. ${g.tanks === 1 ? "One" : "Two"} left.`;
        if (air) card.appendChild(el("p", "dd-airline" + (res.air ? " good" : ""), air));
        if (g.tanks > 0 && endSecs(g.i + 1) < endSecs(g.i)) card.appendChild(el("p", "dd-firstclock", `Faster now: ${endSecs(g.i + 1)} seconds each, and harder questions.`));
      }
      const last = g.endless ? g.tanks <= 0 : g.i + 1 >= N_PROMPTS;
      const next = el("button", "btn primary qf-next", last ? "See your dive ▸" : g.endless ? "Next question ▸" : noClock ? "Go deeper ▸" : "Next prompt ▸");
      card.appendChild(next);
      nextKeys(next, () => { g.i++; if (last) { if (g.endless) renderEndResults(); else renderResults(); } else renderPrompt(); });
      setTimeout(() => { try { next.focus({ preventScroll: true }); } catch {} }, 60);
      return card;
    };
    // Apply a scoring answer: grow the chain, work out the multiplied gain.
    const applyScore = (tier) => {
      g.chain += 1; if (g.chain > g.bestChain) g.bestChain = g.chain;
      const mult = chainMult(g.chain);
      return { gain: Math.round(TIERS[tier].pts * 10 * mult), mult };
    };
    const breakChain = () => { g.chain = 0; };
    // Score a recognised answer (shared by the local matcher and the answer
    // checker, whose verdict comes as `judged`). Once enough people have answered
    // this prompt, the crowd decides how rare it is; until then the hand-made tier
    // stands.
    const scoreWith = (raw, tier0, judged) => {
      let tier = tier0, crowd = 0, canon = null, note = "";
      if (judged) {
        const j = judgedScore(p, raw, judged, crowdOn && g.stats && g.stats[p.pk]);
        tier = j.tier; crowd = j.crowd; canon = j.canon;
        note = canon && normA(canon.disp) !== normA(raw) ? `counted as ${canon.disp}` : "checked and accepted";
      } else if (crowdOn) {
        const st = g.stats && g.stats[p.pk], cn = canonAnswer(p, raw), ct = cn ? crowdTier(st, cn.ans) : null;
        if (ct !== null) { tier = ct; crowd = st.total; }
      }
      const { gain, mult } = applyScore(tier);
      finish({ answer: raw, tier, gain, mult, prompt: p.text, reveal: p.reveal, note, crowd, canon });
      fx(tier >= 3 ? sound.fanfare : sound.beep);
    };
    const nope = (msg) => {
      fb.className = "dd-feedback bad"; fb.textContent = msg;
      input.classList.remove("shake"); void input.offsetWidth; input.classList.add("shake"); input.select(); fx(sound.buzz);
      logStep(g, g.i + 1, "try");
      refused = input.value; nopes++;
      if (ideas && (noClock || nopes > 1)) { ideas(false); firstBits.filter((n) => n.className === "dd-firsttip").forEach((n) => n.remove()); }
      // A phone's keyboard can cover the words, so bring them up above it.
      setTimeout(() => { try { ((ideas && ideas.shown && wrap.querySelector(".dd-ideas")) || fb).scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch {} }, 80);
    };
    // No clock on a first question, so no talk of one.
    const again = noClock ? "Try another, there's no rush." : "The clock's running, try another.";
    const submit = () => {
      if (done || grading) return;
      const raw = input.value.trim(); if (!raw) { input.focus(); return; }
      const tier = p.score(raw);
      if (tier === -2) { // couldn't read the answer — let them retry, clock runs on
        fb.className = "dd-feedback bad"; fb.textContent = p.oneShot ? "Type “true” or “false”." : "Not a valid answer — try another.";
        input.classList.remove("shake"); void input.offsetWidth; input.classList.add("shake"); input.select(); fx(sound.buzz); return;
      }
      if (tier < 0) {
        if (p.oneShot) { breakChain(); finish({ answer: raw, tier: -1, gain: 0, prompt: p.text, reveal: p.reveal, why: "wrong" }); fx(sound.buzz); return; }
        // An open prompt and an answer our lists don't have. No list can hold
        // every right answer, so check it: the clock stops while we do. A few
        // checks per prompt, never the same answer twice.
        if (p.tiers && p.tiers.length) {
          const cn = canonAnswer(p, raw), key = cn ? cn.ans : normA(raw);
          if (tried.has(key)) { nope("Already checked: that one doesn't count. Try another."); return; }
          if (cantBe(p, raw)) { tried.add(key); nope(`That one doesn't count. ${again}`); return; }
          if (checks >= 3) { nope(`Not one we can count. ${again}`); return; }
          tried.add(key); checks++; grading = true; pauseClock();
          fb.className = "dd-feedback dd-checking"; fb.textContent = noClock ? "Checking that one…" : "Not in our list. Checking it, clock paused…";
          input.disabled = dive.disabled = pass.disabled = true;
          gradeDiveAnswer({ theme: g.theme || "", prompt: p.text, tiers: p.tiers, answer: raw, pk: p.pk, ans: key }).then((v) => {
            grading = false; resumeClock();
            if (done || game !== g) return;
            input.disabled = dive.disabled = pass.disabled = false;
            if (v.tier >= 0) scoreWith(raw, v.tier, v);
            else if (v.tier === -3) { nope("Couldn't check that one just now. Try another answer."); }
            else nope(`That one doesn't count. ${again}`);
            if (!done) input.focus();
          });
          return;
        }
        nope(`Not a valid answer. ${again}`);
        return;
      }
      scoreWith(raw, tier, false);
    };
    dive.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } });
    pass.addEventListener("click", () => { if (noClock && ideas && !ideas.shown) { ideas(true); return; } breakChain(); finish({ answer: null, tier: -1, gain: 0, prompt: p.text, why: "pass" }); });

    // 25-second clock (none in class mode, or on a new diver's first prompt)
    if (g.classMode || noClock) return;
    const start = g.openAt;
    const tick = () => {
      if (pauseAt || done) return;
      const left = Math.max(0, secs * 1000 - (Date.now() - start - pausedMs));
      fill.style.width = (left / (secs * 1000) * 100) + "%";
      fill.classList.toggle("low", left < 6000);
      if (ideas && !ideas.shown && !grading && left < 8000 && (!input.value.trim() || input.value === refused)) ideas(false);
      if (left <= 0) {
        // An answer typed but not sent still counts, if it's one we know.
        const typed = input.value.trim();
        if (typed && !grading) { let t = -1; try { t = p.score(typed); } catch {} if (t >= 0) { stopTimer(); scoreWith(typed, t, false); return; } }
        fx(sound.buzz); breakChain(); finish({ answer: typed || null, tier: -1, gain: 0, prompt: p.text, why: "time" });
      }
    };
    timer = setInterval(tick, 100);
    tick();
  }

  /* ---------- results ---------- */
  // Today's daily prompts, for the printable sheet (null before the fixed bank).
  function todaysPrompts() {
    const seed = dateSeed();
    try { return (CFG.deal && CFG.deal(mulberry32(seed), dayOfSeed(seed))) || null; } catch { return null; }
  }
  // A printable "Do Now" sheet of today's seven prompts with answer lines. The
  // answers aren't on it: play it together in class mode afterwards for the reveal.
  function printPrompts() {
    const ps = todaysPrompts(); if (!ps) return;
    const date = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const sheet = el("div", "dd-printsheet");
    sheet.innerHTML = `<h1>${escapeHtml(CFG.shareName)} #${puzzleDay()} · Do Now</h1>
      <p class="dd-ps-sub">${escapeHtml(date)}. Seven prompts. Rarer correct answers dive deeper, so aim for an answer few people would think of.</p>
      <ol>${ps.map((p) => `<li><p class="dd-ps-q">${mathHtml(p.text)}</p>${p.svg ? `<div class="dd-ps-fig">${p.svg}</div>` : ""}<p class="dd-ps-eg">${escapeHtml(p.example || "")}</p><div class="dd-ps-line"></div></li>`).join("")}</ol>
      <p class="dd-ps-foot">Then play it together on the board: spindecks.app/deep-dive/ → For teachers → Class mode.</p>`;
    document.body.appendChild(sheet);
    document.documentElement.classList.add("dd-printing");
    const done = () => { document.documentElement.classList.remove("dd-printing"); sheet.remove(); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    track("print_prompts", { game: "deep-dive" });
    try { window.print(); } catch {}
    setTimeout(() => { if (!window.matchMedia || !window.matchMedia("print").matches) done(); }, 1500);
  }
  // Class mode results: the class's depth, each answer, and the deepest answers
  // to talk about. Nothing is posted, and answers aren't added to the crowd's.
  function renderClassResults() {
    if (!listsIn(game.prompts)) { whenLists(game.prompts, renderClassResults); return; }
    const g = game;
    // Seeing today's answers uses up this device's own daily for today.
    if (g.daily && !g.ai) { const c = cfg(); if (c.dailyDone !== dateSeed()) { c.dailyDone = dateSeed(); save(); } }
    panel.classList.remove("dd-classmode");
    panel.innerHTML = "";
    const wrap = el("div", "dd-classres");
    wrap.appendChild(el("p", "dojo-eyebrow", "Class mode"));
    wrap.appendChild(el("h2", "dojo-title", `Your class dived to ${g.depth.toLocaleString("en-GB")} m`));
    wrap.appendChild(el("p", "dd-classsub", `${zoneFor(g.depth).name}. Class dives aren't posted to the leaderboard.`));
    const ol = el("ol", "dd-classlist");
    g.prompts.forEach((p, i) => {
      const r = g.results[i] || { tier: -1 };
      const t = r.tier >= 0 ? TIERS[r.tier] : null;
      let deep = "";
      if (p.top && p.top.length) deep = p.top.join(" · ");
      else if (p.reveal) deep = String(p.reveal).replace(/<[^>]+>/g, "");
      else if (p.deep) deep = String(p.deep).replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/^\s*You could've said\s*/, "").replace(/<[^>]+>/g, "").trim();
      const li = el("li", "dd-classrow");
      li.innerHTML = `<p class="dd-classq">${mathHtml(p.text)}</p>`
        + `<p class="dd-classa">${r.answer ? `“${escapeHtml(String(r.answer))}” · ` : ""}<b>${t ? escapeHtml(t.name) + (r.gain ? " · +" + Math.round(r.gain).toLocaleString("en-GB") + " m" : "") : r.why === "pass" ? "Passed" : "No catch"}</b></p>`
        + (deep ? `<p class="dd-classdeep">Deepest answers: ${escapeHtml(deep)}</p>` : "");
      ol.appendChild(li);
    });
    wrap.appendChild(ol);
    const row = el("div", "dd-classbtns");
    const back = el("button", "btn primary", "Back to the lobby"); back.addEventListener("click", () => renderLobby());
    row.appendChild(back);
    if (g.daily && todaysPrompts()) { const pr = el("button", "btn ghost", "Print today's prompts"); pr.addEventListener("click", printPrompts); row.appendChild(pr); }
    wrap.appendChild(row);
    panel.appendChild(wrap);
    track("class_finish", { game: "deep-dive", daily: !!g.daily, depth: g.depth });
  }

  // The books for a finished dive, done once: best depth, the daily's one go,
  // the streak and any new badges. A dive in a live room does this at the podium,
  // before its results screen is opened.
  function recordDive(g) {
    const m = g.depth;
    if (runOn(g)) clearRun();
    logStep(g, N_PROMPTS, "finish");
    const c = cfg(); const best = c.best, isBest = !g.ai && m > best;
    if (isBest) c.best = m;
    c.dives += 1; if (g.bestChain > c.bestChain) c.bestChain = g.bestChain;
    // The daily counts once a day. Finishing it (whatever you score) locks it —
    // the results reveal the "deepest answers" review, so a replay would be
    // farming known answers. Only the first daily each day posts to the board.
    const todaySeed = dateSeed();
    const dailyReplay = !!g.daily && c.dailyDone === todaySeed;
    // Archive: the first go at a past daily is kept for the archive list; later
    // goes are practice.
    const archFirst = !!(g.archive && !archMine()[g.archive]);
    if (archFirst) {
      if (!c.arch || typeof c.arch !== "object") c.arch = {};
      c.arch[g.archive] = { m, sq: g.results.map((r) => (r.tier < 0 ? "⬜" : ["🟩", "🟦", "🟦", "🟪", "🟪", "🟨"][r.tier] || "🟩")).join("") };
    }
    if (g.archive) track("archive_finish", { game: "deep-dive", day: g.archive, depth: m, first: archFirst });
    if (g.daily && !dailyReplay) {
      c.dailyDone = todaySeed;
      // Kept for the next visit's lobby: the answers ("Yesterday's dive: you
      // said …"), the depth and the rarest answer ("Your result is in").
      if (KS3 && !g.ai) {
        const rr0 = rarestOf(g);
        c.ydAns = {
          seed: todaySeed, m,
          a: g.prompts.map((p, i) => { const r = g.results[i], cn = r && r.answer ? r.canon || canonAnswer(p, r.answer) : null; return r && r.answer ? { d: String(r.answer).slice(0, 40), k: cn ? cn.ans : "", pk: pkOf(p.text) } : null; }),
          r: rr0 && rareStat(rr0) ? { i: rr0.i, n: rr0.share == null ? 0 : rr0.n, d: rr0.answer.slice(0, 40) } : null,
        };
      }
      save();
    }
    // Daily streak: continues if you last played the daily yesterday, else resets.
    if (g.daily) {
      const today = dateSeed();
      if (c.lastDaily === today) { /* already dived today — keep the streak */ }
      else if (c.lastDaily === yesterdaySeed()) { c.streak = (c.streak || 0) + 1; c.lastDaily = today; }
      else { c.streak = 1; c.lastDaily = today; }
    }
    // Evaluate achievements against this dive + the running totals. `place` is
    // filled in later (async) once we know how early the player was today.
    const actx = { depth: m, tiers: g.results.map((r) => r.tier), diveChain: g.bestChain, allScored: g.results.length === N_PROMPTS && g.results.every((r) => r.tier >= 0), dives: c.dives, streak: c.streak, best: c.best, place: 0 };
    const newBadges = newlyWon(actx);
    save();
    return { isBest, todaySeed, dailyReplay, archFirst, actx, newBadges };
  }
  const newlyWon = (ctx) => { const c = cfg(), got = []; ACH.forEach((a) => { if (!c.achievements.includes(a.id)) { let ok = false; try { ok = a.test(ctx); } catch {} if (ok) { c.achievements.push(a.id); got.push(a); } } }); return got; };

  function renderResults() {
    if (!listsIn(game.prompts)) { whenLists(game.prompts, renderResults); return; }
    stopTimer();
    if (game && game.classMode) { renderClassResults(); return; }
    const g = game, m = g.depth, zone = zoneFor(m), c = cfg();
    const { isBest, todaySeed, dailyReplay, archFirst, actx, newBadges } = g.rec || (g.rec = recordDive(g));
    // Build the "badge unlocked" celebration node for a set of newly-won badges.
    const celebrate = (badges) => {
      if (!badges.length) return null;
      const nb = el("details", "dd-fold dd-unlocked-fold dd-unlocked-compact");
      nb.innerHTML = `<summary>${ico("medal")} ${badges.length === 1 ? "New badge: " + escapeHtml(badges[0].label) : `${badges.length} new badges`}</summary>`;
      const r = el("div", "dd-unlocked-row");
      badges.forEach((a) => { const b = el("div", "dd-badge is-new"); b.title = a.desc; b.innerHTML = `<span class="dd-badge-ico">${a.icon}</span><span class="dd-badge-name">${escapeHtml(a.label)}</span>`; r.appendChild(b); });
      nb.appendChild(r); return nb;
    };
    panel.innerHTML = "";
    const wrap = el("div", "dd-results");
    wrap.appendChild(el("p", "dd-count", g.ai ? ico("sparkle", "ico-sparkle") + " AI theme dive · " + escapeHtml(g.theme || "custom") : g.archive ? `Dive #${g.archive} · ${escapeHtml(dayLabel(g.archive))}` : g.daily ? (g.theme ? "Daily dive · " + g.theme : "Daily dive #" + dayOfSeed(g.seed)) : CFG.shareName));
    const finalEl = el("p", "dd-final", "0 m"); wrap.appendChild(finalEl);
    wrap.appendChild(el("p", "dd-zone", `${zone.name}${isBest ? " · new personal best!" : ""}${g.bestChain >= 3 ? ` · best chain ×${chainMult(g.bestChain).toFixed(1)}` : ""}`));
    wrap.appendChild(el("p", "dd-palnews"));   // js/pal.js: a pal that's just hatched
    if (g.daily && c.streak >= 2) wrap.appendChild(el("p", "dd-streakline", `${FLAME} ${c.streak}-day streak. Dive tomorrow for ${c.streak + 1}.`));
    // Your rarest answer, up top: the thing worth telling people about.
    const rr = g.ai ? null : rarestOf(g), rs = rareStat(rr);
    if (rr && rs) {
      const hero = el("div", "dd-rarest");
      hero.innerHTML = `<span class="dd-rarest-kick">${ico("gem")} Your rarest answer</span><span class="dd-rarest-ans">“${escapeHtml(rr.answer)}”</span>`
        + `<span class="dd-rarest-stat">${rs.charAt(0).toUpperCase() + rs.slice(1)}${rr.share != null ? ifCrowd(rr.total, (n) => ` <span class="muted">(${n} answers)</span>`) : ""}</span>`
        + `<span class="dd-rarest-q">${mathHtml(rr.prompt)}</span>`;
      wrap.appendChild(hero);
    }
    // Friends in your leagues who haven't dived yet, a tap each to nudge (once this dive has posted).
    const ngBox = el("div", "ng-mount"); wrap.appendChild(ngBox);
    // Celebrate any badges unlocked by this dive.
    { const nb = celebrate(newBadges); if (nb) wrap.appendChild(nb); }
    // Came from a challenge link (or a league friend's nudge)? Say who won, right under the depth.
    if (KS3 && g.daily && !g.ai && !dailyReplay && !challenge && nudger && nudgeAsked === puzzleDay()) challenge = { depth: nudger.depth, name: nudger.name, day: puzzleDay(), r: null, q: 0 };
    let chLine = null, rivalTag = "", rivalSay = "";
    if (KS3 && g.daily && !g.ai && challenge) {
      rivalTag = challenge.tag || "";
      const ch = challenge, mine = dailyReplay ? (todaysDepth() ?? m) : m, d = mine - ch.depth, who = escapeHtml(ch.name), top = Math.max(1, mine, ch.depth);
      chLine = el("div", "dd-duel" + (d > 0 ? " won" : ""));
      const bar = (cls, nm, v) => `<p class="dd-duel-row${cls}"><span>${nm}</span><span>${fmtM(v)}</span><span class="dd-duel-bar"><i style="width:${Math.max(2, Math.round(v / top * 100))}%"></i></span></p>`;
      const rows = [bar(" me", "You", mine), bar("", who, ch.depth)];
      chLine.innerHTML = `<p class="dd-duel-ttl">${ico("flag")} ${d > 0 ? `You beat ${who} by ${fmtM(d)}!` : d === 0 ? `Dead level with ${who}!` : `${who} wins by ${fmtM(-d)}`}</p>${(d >= 0 ? rows : rows.reverse()).join("")}`;
      const idle = `Send it back to ${who}`, send = el("button", "btn primary", idle);
      send.addEventListener("click", () => sendShare(send, idle, "reply", () => `${ch.name}, you dived to ${fmtM(ch.depth)}. I got ${fmtM(mine)}. ${rivalSay}${d >= 0 ? "Your move!" : "I'll get you tomorrow!"}\n${challengeUrl(mine, dailyReplay ? null : rarestOf(g))}`));
      chLine.appendChild(send);
      clearChallenge();
    }
    // The running score with each rival, once this dive has counted.
    const rvBox = el("div", "rv-mount");
    const showRivals = () => {
      if (!KS3 || !g.daily || g.ai || !hasRivals()) return;
      rivals(c.name).then((list) => {
        const r = chLine && rivalTag && list.find((x) => x.tag === rivalTag);
        if (r) {
          let t = chLine.querySelector(".dd-duel-tally");
          if (!t) { t = el("p", "dd-duel-tally"); chLine.insertBefore(t, chLine.querySelector(".btn")); }
          t.innerHTML = `${rivalScore(r)}<span>${r.won + r.lost < 2 ? "From now on, the deeper dive each day takes a point." : "Next point: tomorrow's dive."}</span>`;
          rivalSay = rivalTally(r);
        }
        renderRivals(rvBox, list, { source: "results", skip: r ? r.tag : "", send: (x, b) => sendToRival(x, b, dailyReplay ? (todaysDepth() ?? m) : m, dailyReplay ? null : rr) });
      });
    };

    // count the big number up
    { const dur = 900, t0 = performance.now(); const tick = (now) => { const k = Math.min(1, (now - t0) / dur); finalEl.textContent = Math.round(m * (1 - (1 - k) * (1 - k))) + " m"; if (k < 1) requestAnimationFrame(tick); else finalEl.textContent = m + " m"; }; requestAnimationFrame(tick); }


    const list = el("div", "dd-breakdown");
    g.results.forEach((r, i) => {
      const t = r.tier >= 0 ? TIERS[r.tier] : null;
      const gain = r.gain || 0;
      const row = el("div", "dd-brow");
      row.innerHTML = `<span class="dd-bnum">${i + 1}</span><span class="dd-bq">${mathHtml(g.prompts[i].text)}</span>`
        + `<span class="dd-ba"><span class="dd-batxt">${r.answer ? escapeHtml(r.answer) : "<i>—</i>"}</span>${(() => { const sp = r.tier >= 0 ? saidPct(g.stats && g.stats[g.prompts[i].pk], r.canon) : ""; return sp ? ` <span class="dd-bpct" title="Share of divers who gave this answer">${sp === "only you" ? "only you" : sp + " said it"}</span>` : ""; })()}</span>`
        + `<span class="dd-bt ${t ? "dd-" + t.cls : "dim"}">${t ? t.name + " · +" + gain + " m" + (r.mult > 1 ? ` ×${r.mult.toFixed(1)}` : "") : "0 m"}</span>`;
      // On a missed/passed prompt, reveal a deeper answer they could have given
      // (the exact answer on one-shot prompts) — turns a miss into a learning moment.
      if (r.tier < 0) {
        const p = g.prompts[i];
        const hint = p.reveal ? `${BULB} ${mathHtml(p.reveal)}` : (p.deep || "");
        if (hint) { const h = el("p", "dd-bmiss"); h.innerHTML = hint; row.appendChild(h); }
      }
      list.appendChild(row);
    });
    // Folded behind a tap so the next daily and the board stay near the top.
    {
      const fold = el("details", "dd-breakfold");
      const said = g.results.map((r) => (r.tier < 0 ? "⬜" : ["🟩", "🟦", "🟦", "🟪", "🟪", "🟨"][r.tier] || "🟩")).join("");
      fold.innerHTML = `<summary><span>Your 7 answers and what others said</span><span class="dd-breaksq" aria-hidden="true">${said}</span></summary>`;
      fold.appendChild(list);
      wrap.appendChild(fold);
    }

    // In the same fold: the rarest answers you could have given on each prompt
    // (not just the ones you missed).
    {
      const topBox = el("div", "dd-topans is-in");
      topBox.innerHTML = `<p class="dd-topans-ttl">${ico("key")} Deepest answers you could've given</p>`;
      const tl = el("div", "dd-topans-body");
      g.prompts.forEach((p, i) => {
        let ans = "";
        if (p.top && p.top.length) ans = p.top.join(" · ");
        else if (p.reveal) ans = String(p.reveal).replace(/<[^>]+>/g, "");
        else if (p.deep) ans = String(p.deep).replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/^\s*You could've said\s*/, "").replace(/<[^>]+>/g, "").trim();
        if (!ans) return;
        const trow = el("div", "dd-tarow");
        trow.innerHTML = `<span class="dd-taq">${mathHtml(p.text)}</span><span class="dd-taa">${escapeHtml(ans)}</span>`;
        tl.appendChild(trow);
      });
      if (tl.children.length) { topBox.appendChild(tl); wrap.querySelector(".dd-breakfold").appendChild(topBox); }
    }

    // AI theme dives are practice: no shared board (answer banks differ per theme).
    if (g.ai) {
      wrap.appendChild(el("p", "dd-practice muted", "Practice dive — AI theme dives aren't on the shared leaderboard. Play the Daily or Random dive to post a score."));
    }
    // global leaderboard — your dive auto-posts under your assigned name, so
    // everyone lands on the board. The DAILY counts once: only your first daily
    // dive each day posts, so you can't learn the answers and replay to top the
    // board. A replay still plays (and shows the board), just doesn't post.
    let subEl = null;
    if (g.archive) subEl = archiveRankBox(g, m, archFirst);
    else if (SUPABASE_ENABLED && !g.ai && (dailyReplay || m > 0)) {
      const sub = el("div", "dd-submit"); subEl = sub;
      if (dailyReplay) {
        sub.appendChild(el("p", "dd-substatus ok", "✓ You've already taken today's daily — this run was just for practice, so it won't post. Come back tomorrow for a new daily dive."));
        const board = makeBoard();
        sub.appendChild(board);
        wrap.appendChild(sub);
        board.setScope("today");
        board.refresh();
        showRivals();
      } else {
        const status = el("p", "dd-substatus muted", "Posting your dive to the leaderboard…");
        const r = el("div", "dd-submitrow");
        const nameIn = el("input", "dojo-input dd-nameinput"); nameIn.maxLength = 24; nameIn.value = (c.name || "").trim() || randomDiverName();
        const send = el("button", "btn", "Rename & re-post");
        r.append(nameIn, send);
        const rank = el("p", "dd-rank muted"); rank.hidden = true;
        const early = el("p", "dd-early"); early.hidden = true;
        const dist = el("div", "dd-dist"); dist.hidden = true;
        const board = makeBoard();
        // Your place, big, above the board (follows whichever tab is showing).
        const hero = el("p", "dd-rankhero"); hero.hidden = true;
        board.onLoaded = (info, scope) => {
          if (!info || info.youIdx < 0) { hero.hidden = true; return; }
          const when = scope === "today" ? "today" : scope === "week" ? "this week" : "on the all-time board";
          hero.hidden = false;
          hero.innerHTML = `<span class="dd-rankhero-n">#${info.youIdx + 1}</span><span class="dd-rankhero-t">${when}</span>`;
        };
        board.classList.add("dd-board-hero");
        sub.append(hero, board, status, r, rank, early, dist);
        wrap.appendChild(sub);
        const showRank = () => {
          diveRankPct({ depth: m, board: CFG.board, scope: "week" }).then((res) => {
            if (!res) return;
            rank.hidden = false;
            rank.innerHTML = res.pct >= 50
              ? `${ico("wave", "ico-wave")} You dived deeper than <b>${res.pct}%</b> of this week's ${ifCrowd(res.total, (n) => `${n} `)}divers.`
              : `${ico("bubble", "ico-wave")} Deeper dives await — you're ahead of <b>${res.pct}%</b> of this week's ${ifCrowd(res.total, (n) => `${n} `)}divers.`;
            if (res.depths && res.depths.length >= 5) { dist.hidden = false; dist.innerHTML = depthHistogram(res.depths, m); }
          }).catch(() => {});
          // How early you were to today's daily — and the early-bird badges.
          if (g.daily) {
            divePlayPlace({ board: CFG.board }).then((pl) => {
              if (!pl || !pl.place) return;
              if (!QUIET && pl.place <= 3) {
                early.hidden = false;
                early.innerHTML = `${medal(pl.place)} You were the ${pl.place === 1 ? "1st" : pl.place === 2 ? "2nd" : "3rd"} to dive today!`;
              }
              const extra = newlyWon({ ...actx, place: pl.place });
              if (extra.length) { save(); const nb = celebrate(extra); if (nb) sub.appendChild(nb); }
            }).catch(() => {});
          }
        };
        const post = async (nm) => {
          c.name = nm; setSiteName(nm); save();
          send.disabled = true; nameIn.disabled = true; status.classList.remove("ok");
          status.textContent = "Posting your dive to the leaderboard…";
          try {
            const sent = g.posted; g.posted = null; // a room's dive went up from the podium
            await (sent || submitDiveScore({ name: nm, depth: m, mode: g.daily ? "daily" : "random", board: CFG.board }));
            status.textContent = `Posted as ${nm} ✓`; status.classList.add("ok");
            board.setScope(g.daily ? "today" : "all");
            board.refresh({ name: nm, depth: m });
            showRank();
            // Today's place so far, for "come back to see where you finish".
            if (g.daily && KS3) divePlaceOn(puzzleDay(), m).then((r) => {
              if (!r) return;
              if (c.ydAns && c.ydAns.seed === todaySeed) { c.ydAns.at = { p: r.place, n: r.total }; save(); }
              const lp = wrap.querySelector(".dd-tm-loop"); if (lp) lp.innerHTML = tomorrowLoop(r, c.ydAns && c.ydAns.r);
            }).catch(() => {});
            // Players in a class: where this dive puts them in the class this week (after the daily there's a link to the class board).
            if (!g.daily) renderClassDiveLine(sub, BOARD_MODE[CFG.board] || "random").catch(() => {});
            // Players in friend leagues: their place in each league today.
            if (g.daily && KS3) { showRivals(); renderLeagueLines(sub).catch(() => {}); renderNudges(ngBox, { source: "results" }).catch(() => {}); }
          } catch (e) { status.textContent = "Couldn't post — tap to try again."; }
          send.disabled = false; nameIn.disabled = false;
        };
        const repost = () => { const nm = nameIn.value.trim(); if (!nm) { nameIn.focus(); return; } post(nm); };
        send.addEventListener("click", repost);
        nameIn.addEventListener("keydown", (e) => { if (e.key === "Enter") repost(); });
        post(nameIn.value.trim() || randomDiverName()); // auto-submit on arrival
      }
    }

    // Today's dailies: the KS3 daily dive counts towards the combined daily board.
    if (CFG.board === "ks3" && g.daily && !g.ai) {
      if (!dailyReplay) markDailyDone("deep-dive", m, m.toLocaleString("en-GB") + " m");
    }
    // Coming back: tomorrow's countdown + streak + install, then today's other
    // dailies (the next one first), so nobody leaves without seeing them.
    let tomorrow = null, nextUp = null, others = null;
    if (KS3 && g.daily && !g.ai && !dailyReplay && eggWaiting()) {   // just found (js/pal.js)
      wrap.querySelector(".dd-palnews").after(el("p", "dd-egg", `${palSvg("egg")}<span><b>An egg!</b> It hatches tomorrow.</span>`));
      { const rm = el("span", "rm-mount"); wrap.querySelector(".dd-egg").appendChild(rm); renderReminder(rm, { source: "egg-line", mini: true });
        if (rm.children.length) rm.previousElementSibling.innerHTML = "<b>Hatches tomorrow</b>"; }   // short enough for one row
      const s = wrap.querySelector(".dd-streakline"); if (s) s.innerHTML = `${FLAME} ${c.streak}-day streak`;
    }
    if (KS3 && !g.ai && !g.archive) {
      tomorrow = tomorrowCard(g, !!wrap.querySelector(".dd-egg .rm-mini"));
      nextUp = el("div", "dd-nextup");
      const tz = el("div", "dl-teaser-mount"); nextUp.appendChild(tz); renderNextUp(tz, "deep-dive", g.daily ? {} : { count: false });   // no hurrying on from a dive they chose
      // The rest of today's dailies and the Champion board are on /daily/: the Next
      // up card above already points at the next one.
      const cl = myClass();
      others = el("a", "dd-allday", `${ico("trophy")} ${cl ? "Your class board" : "Today's puzzles and leaderboard"} →`);
      others.href = cl ? classUrl(cl.code) : "/daily/";
      // By the name and score it would keep. (The day's third puzzle makes the offer itself.)
      const offer = g.daily && subEl && dayGoal().n !== DAILY_SET && saveOffer("Keep your scores and streak on any device");
      if (offer) subEl.appendChild(offer);
    }
    const row = el("div", "dojo-editbtns");
    // A fresh seven, straight away: one tap from the daily's results, and from its own.
    const again = el("button", "btn " + (KS3 && g.daily && !g.ai ? "" : "primary"), g.ai ? "Dive this theme again" : g.archive ? "More past dives" : "Dive again");
    const goAgain = () => { game = g.ai && g.pack ? buildAiDive(g.pack, g.theme) : buildDive(false); fx(sound.beep); renderIntro(renderPrompt); };
    again.addEventListener("click", g.archive ? () => renderArchive() : () => { if (KS3 && !g.ai) track("again_click", { game: "deep-dive", from: g.daily ? "row" : "random" }); goAgain(); });
    // After an archive dive: the next unplayed past day, or today's daily.
    if (g.archive) {
      nextUp = el("div", "dd-archnext");
      const nextDay = archiveDays().find((d) => !archMine()[d]);
      if (!divedToday()) { const td = el("button", "btn primary", `Play today's daily (#${puzzleDay()}) ▼`); td.addEventListener("click", () => startDaily(td)); nextUp.appendChild(td); }
      if (nextDay) { const nx = el("button", "btn " + (divedToday() ? "primary" : "ghost"), `Next past dive: #${nextDay} ▼`); nx.addEventListener("click", () => startArchive(nextDay, nx)); nextUp.appendChild(nx); }
      if (!nextUp.children.length) nextUp = null;
      // What everyone said on each of that day's prompts (and what you said).
      const ym = el("div", "yd-mount");
      const said = g.prompts.map((p, i) => { const r = g.results[i], cn = r && r.answer ? r.canon || canonAnswer(p, r.answer) : null; return r && r.answer ? { d: String(r.answer).slice(0, 40), k: cn ? cn.ans : "" } : null; });
      const list2 = g.prompts.map((p, i) => ({ p, me: said[i] })).filter(({ p }) => !p.oneShot && !p.noCrowd);
      others = ym;
      renderYesterday(ym, { game: "deep-dive", day: g.archive, label: "dive", kick: `Dive #${g.archive} · ${dayLabel(g.archive)}`, foot: "The answers most people gave were the shallow ones.", prompts: list2.map(({ p }) => ({ text: p.text, pk: pkOf(p.text) })), mine: list2.map((x) => x.me) });
    }
    // The daily can be sent to a friend as a challenge: they land on today's dive
    // with "<you> dived to N m. Can you go deeper?" It's a small link, as few send it.
    const isChallenge = KS3 && g.daily && !g.ai;
    // A replay of the daily is practice (answers seen), so challenge with the real score.
    const chDepth = dailyReplay ? (todaysDepth() ?? m) : m;
    const send = el("button", "dd-textbtn", "Challenge a friend");
    const sq = (t) => (t < 0 ? "⬜" : ["🟩", "🟦", "🟦", "🟪", "🟪", "🟨"][t]);
    // The hook: your rarest answer's prompt and how few said it, never the answer itself.
    const rareLine = rr && rs && !dailyReplay ? `🤿 My rarest answer to “${plainPrompt(rr.prompt)}”: ${rs}.\n` : "";
    const shareText = () => `${CFG.shareName}${g.theme ? ` · ${g.theme}` : ` #${dayOfSeed(g.seed)}`} — ${fmtM(chDepth)}\n${dailyReplay ? "" : g.results.map((r) => sq(r.tier)).join("") + "\n"}${rareLine}${rareLine ? "Can you find a rarer one?" : `I dived to ${fmtM(chDepth)}. Can you go deeper?`}\n${challengeUrl(chDepth, dailyReplay ? null : rr)}`;
    send.addEventListener("click", () => sendShare(send, "Challenge a friend", "challenge", shareText, rareLine ? 1 : 0));
    const back = el("button", "btn ghost", "Back");
    back.addEventListener("click", () => renderLobby());
    // One button, and the quieter ones as links.
    if (KS3 && !g.archive) { row.classList.add("dd-sharerow"); back.className = "dd-textbtn"; }
    row.append(again, ...(isChallenge ? [send] : []), back);
    wrap.appendChild(row);

    // Order under the depth, chosen from play data: when the board sat first,
    // far fewer divers went on to a second daily. So: league friends to nudge (two
    // short lines, only for people in a league), the next daily, the
    // buttons, tomorrow's countdown and reminder, then the board. The review and
    // badges follow, with a link to the day's other puzzles last.
    {
      const anchor = wrap.querySelector(".dd-rarest") || wrap.querySelector(".dd-streakline") || wrap.querySelector(".dd-egg") || wrap.querySelector(".dd-palnews");
      const lift = [chLine, rvBox, ngBox, nextUp, row, tomorrow, subEl, wrap.querySelector(".dd-breakfold"), wrap.querySelector(".dd-unlocked-fold")].filter(Boolean);
      if (anchor && lift.length) anchor.after(...lift);
      if (others) wrap.appendChild(others);
    }
    panel.appendChild(wrap);
    // However far down the last answer left them, open on the depth.
    { const y = finalEl.getBoundingClientRect().top; if (y < 60) window.scrollBy(0, y - 150); }
    fx(sound.fanfare);
  }

  // Out of air (or stopped): how deep, how many answers, the Endless board, and again.
  function renderEndResults() {
    if (!listsIn(game.prompts)) { whenLists(game.prompts, renderEndResults); return; }
    stopTimer();
    const g = game, m = g.depth, hits = hitsOf(g), c = cfg(), prev = c.endBest | 0, isBest = m > prev;
    delete c.endRun;
    logStep(g, g.results.length, "finish");
    if (isBest) c.endBest = m;
    c.endMost = Math.max(c.endMost | 0, hits);
    c.dives += 1; if (g.bestChain > c.bestChain) c.bestChain = g.bestChain;
    track("endless_finish", { game: "deep-dive", depth: m, answers: hits });
    const actx = { depth: 0, tiers: g.results.map((r) => r.tier), diveChain: g.bestChain, allScored: false, dives: c.dives, streak: c.streak, best: 0, place: 0, endless: hits };
    const got = ACH.filter((a) => !c.achievements.includes(a.id) && a.test(actx));
    got.forEach((a) => c.achievements.push(a.id));
    save();
    panel.innerHTML = "";
    const wrap = el("div", "dd-results dd-endresults");
    wrap.appendChild(el("p", "dd-count", "Endless dive"));
    const finalEl = el("p", "dd-final", "0 m"); wrap.appendChild(finalEl);
    { const dur = 900, t0 = performance.now(); const tick = (now) => { const k = Math.min(1, (now - t0) / dur); finalEl.textContent = fmtM(Math.round(m * (1 - (1 - k) * (1 - k)))); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
    wrap.appendChild(el("p", "dd-zone", `${hits} ${hits === 1 ? "answer" : "answers"} · ${zoneFor(m, true).name}${isBest && prev ? " · new personal best!" : ""}`));
    if (!isBest && prev) wrap.appendChild(el("p", "dd-endgap", `${fmtM(prev - m)} short of your best, ${fmtM(prev)}.`));
    const rr = rarestOf(g), rs = rareStat(rr);
    if (rr && rs) {
      const hero = el("div", "dd-rarest");
      hero.innerHTML = `<span class="dd-rarest-kick">${ico("gem")} Your rarest answer</span><span class="dd-rarest-ans">“${escapeHtml(rr.answer)}”</span>`
        + `<span class="dd-rarest-stat">${rs.charAt(0).toUpperCase() + rs.slice(1)}${rr.share != null ? ifCrowd(rr.total, (n) => ` <span class="muted">(${n} answers)</span>`) : ""}</span>`
        + `<span class="dd-rarest-q">${mathHtml(rr.prompt)}</span>`;
      wrap.appendChild(hero);
    }
    if (got.length) {
      const nb = el("div", "dd-unlocked dd-unlocked-compact");
      nb.appendChild(el("p", "dd-unlocked-ttl", got.length === 1 ? "Badge unlocked!" : `${got.length} badges unlocked!`));
      const r = el("div", "dd-unlocked-row");
      got.slice(0, 3).forEach((a) => { const b = el("div", "dd-badge is-new"); b.title = a.desc; b.innerHTML = `<span class="dd-badge-ico">${a.icon}</span><span class="dd-badge-name">${escapeHtml(a.label)}</span>`; r.appendChild(b); });
      nb.appendChild(r); wrap.appendChild(nb);
    }
    // Again first; then today's daily if it's still to play, else the next one.
    const keep = el("div", "dd-keep");
    const again = el("button", "btn primary dd-keep-go", "Dive again ▼");
    again.addEventListener("click", () => startEndless(again, "again", false));
    keep.appendChild(again); wrap.appendChild(keep);
    const nextUp = el("div", "dd-nextup");
    if (!divedToday()) {
      const td = el("button", "btn ghost dd-end-daily", savedRun() ? "Carry on today's daily dive ▼" : "Play today's daily dive ▼");
      td.addEventListener("click", () => startDaily(td)); nextUp.appendChild(td);
    } else { const tz = el("div", "dl-teaser-mount"); nextUp.appendChild(tz); renderNextUp(tz, "deep-dive", { count: false }); }
    const row = el("div", "dojo-editbtns");
    const back = el("button", "btn ghost", "Back");
    back.addEventListener("click", () => { wantEndless = true; renderLobby(); });
    row.append(back);
    // With today's daily still to play, that comes before the buttons; the next daily's teaser after.
    if (divedToday()) wrap.append(row, nextUp); else wrap.append(nextUp, row);
    if (SUPABASE_ENABLED && m > 0) {
      const sub = el("div", "dd-submit");
      const hero = el("p", "dd-rankhero"); hero.hidden = true;
      const board = makeBoard("endless"); board.classList.add("dd-board-hero");
      board.onLoaded = (info, scope) => {
        if (!info || info.youIdx < 0) { hero.hidden = true; return; }
        hero.hidden = false;
        hero.innerHTML = `<span class="dd-rankhero-n">#${info.youIdx + 1}</span><span class="dd-rankhero-t">${scope === "all" ? "on the all-time board" : scope === "today" ? "today" : "this week"}</span>`;
      };
      const status = el("p", "dd-substatus muted", "");
      const r = el("div", "dd-submitrow");
      const nameIn = el("input", "dojo-input dd-nameinput"); nameIn.maxLength = 24; nameIn.value = (c.name || "").trim() || randomDiverName();
      const send = el("button", "btn", "Rename & re-post"); r.append(nameIn, send);
      const post = async (nm) => {
        c.name = nm; setSiteName(nm); save(); send.disabled = nameIn.disabled = true; status.classList.remove("ok"); status.textContent = "Posting your dive to the leaderboard…";
        try { await submitDiveScore({ name: nm, depth: m, mode: "random", board: "endless" }); status.textContent = `Posted as ${nm} ✓`; status.classList.add("ok"); board.setScope("today"); board.refresh({ name: nm, depth: m }); }
        catch { status.textContent = "Couldn't post — tap to try again."; }
        send.disabled = nameIn.disabled = false;
      };
      const repost = () => { const nm = nameIn.value.trim(); if (!nm) { nameIn.focus(); return; } post(nm); };
      send.addEventListener("click", repost); nameIn.addEventListener("keydown", (e) => { if (e.key === "Enter") repost(); });
      sub.append(hero, board, status, r); wrap.appendChild(sub);
      post(nameIn.value.trim() || randomDiverName());
    }
    const fold = el("details", "dd-breakfold");
    fold.innerHTML = `<summary><span>All ${g.results.length} questions</span></summary>`;
    const list = el("div", "dd-breakdown");
    g.results.forEach((r, i) => {
      const t = r.tier >= 0 ? TIERS[r.tier] : null, p = g.prompts[i] || {}, b = el("div", "dd-brow");
      b.innerHTML = `<span class="dd-bnum">${i + 1}</span><span class="dd-bq">${mathHtml(r.prompt)}</span><span class="dd-ba"><span class="dd-batxt">${r.answer ? escapeHtml(r.answer) : "<i>—</i>"}</span></span>`
        + `<span class="dd-bt ${t ? "dd-" + t.cls : "dim"}">${t ? t.name + " · +" + r.gain + " m" + (r.mult > 1 ? ` ×${r.mult.toFixed(1)}` : "") : "0 m"}</span>`;
      if (!t && p.top && p.top.length) b.appendChild(el("p", "dd-bmiss", `${BULB} You could've said ${p.top.slice(0, 3).map((x) => `<b>${escapeHtml(x.replace(/\s*\([^)]*\)\s*$/, ""))}</b>`).join(", ")}`));
      list.appendChild(b);
    });
    fold.appendChild(list); wrap.appendChild(fold);
    panel.appendChild(wrap);
    try { const hd = document.querySelector("header"), top = panel.getBoundingClientRect().top - (hd ? hd.offsetHeight : 0) - 8; if (top < 0) window.scrollBy({ top, behavior: "instant" }); } catch {}
    fx(sound.fanfare);
  }

  // /deep-dive/?day=355 (an archive share link) opens the archive at that dive.
  const qDay = ARCHIVE_ON ? parseInt(new URLSearchParams(location.search).get("day"), 10) : NaN;
  // /deep-dive/?party=1 opens Pass the phone; ?room=1 a live room, ?room=BDGH
  // that one, and ?room=0 (from spindecks.app/join) asks for a code.
  const qRoom = PARTY_ON && (location.search.match(/[?&]room=([01]|[a-z]{4})(?![a-z0-9])/i) || [])[1];
  if (PARTY_ON && /[?&]party=1\b/.test(location.search)) { renderLobby(); openParty("link"); }
  else if (qRoom) { renderLobby(); openParty("link", qRoom === "1" ? "" : qRoom); }
  else if (archiveDays().includes(qDay)) renderArchive(qDay); else renderLobby();
}


/* ---------- the configured game ---------- */
const DEEPDIVE_CFG = {
  panelSel: ".deepdive-panel", storeKey: "deepdive", board: "ks3",
  // Dailies deal from the bank as it stood that day; practice gets every prompt.
  factoriesFor: (day) => (day == null ? ALL_FACTORIES : factoriesForDay(day)), facts: FACTS, themeForDay, aiPrefix: "",
  // Daily and practice dives deal the general-knowledge line-up (dailies before
  // GK_DAY fall back to the maths-only deal above).
  deal: dealGkDive,
  eyebrow: "Numbers & pop culture · the rarest answer wins", title: "Deep Dive", titleSub: "(maths Krillion)",
  lede: "Seven quick prompts. The rarer your answer, the deeper you dive.",
  boardTitle: "Deepest dives", shareName: "Deep Dive", shareUrl: US ? "spindecks.app/math-krillion" : "spindecks.app/deep-dive",
};

export function initDeepDive(root) { createDive(root, DEEPDIVE_CFG); }

// GCSE Deep Dive: the same game with GCSE maths prompts only, a fresh set every
// dive (no daily) and its own leaderboard.
const GCSE_CFG = {
  panelSel: ".gcsedive-panel", storeKey: "gcsedive", board: "gcse", practiceOnly: true,
  factoriesFor: () => ALL_FACTORIES, facts: FACTS, themeForDay, aiPrefix: "",
  deal: (rng) => dealGcseDive(rng),
  eyebrow: "GCSE maths · the rarest answer wins", title: "GCSE Deep Dive", titleSub: "(GCSE maths Krillion)",
  lede: "Seven GCSE maths prompts. The rarer your answer, the deeper you dive.",
  boardTitle: "Deepest GCSE dives", shareName: "GCSE Deep Dive", shareUrl: "spindecks.app/gcse-maths-krillion",
};
export function initGcseDive(root) { createDive(root, GCSE_CFG); }

// KS3 Deep Dive: the same game with Years 7 to 9 maths prompts, a fresh set
// every dive and its own leaderboard.
const KS3_CFG = {
  panelSel: ".ks3dive-panel", storeKey: "ks3dive", board: "ks3prac", practiceOnly: true,
  factoriesFor: () => ALL_FACTORIES, facts: FACTS, themeForDay, aiPrefix: "",
  deal: (rng) => dealKs3Dive(rng),
  eyebrow: "KS3 maths · the rarest answer wins", title: "KS3 Deep Dive", titleSub: "(KS3 maths Krillion)",
  lede: "Seven KS3 maths prompts. The rarer your answer, the deeper you dive.",
  boardTitle: "Deepest KS3 dives", shareName: "KS3 Deep Dive", shareUrl: "spindecks.app/ks3-maths-krillion",
};
export function initKs3Dive(root) { createDive(root, KS3_CFG); }

// A-level Deep Dive: the same game with A-level maths prompts (pure, calculus,
// statistics, mechanics), a fresh set every dive and its own leaderboard.
const ALEVEL_CFG = {
  panelSel: ".aleveldive-panel", storeKey: "alevelDive", board: "alevel", practiceOnly: true,
  factoriesFor: () => ALL_FACTORIES, facts: ALEVEL_FACTS, themeForDay, aiPrefix: "A-level maths ",
  deal: (rng) => dealAlevelDive(rng),
  eyebrow: "A-level maths · the rarest answer wins", title: "A-level Deep Dive", titleSub: "(A-level maths Krillion)",
  lede: "Seven A-level maths prompts. The rarer your answer, the deeper you dive.",
  boardTitle: "Deepest A-level dives", shareName: "A-level Deep Dive", shareUrl: "spindecks.app/a-level-maths-krillion",
};
export function initALevelDive(root) { createDive(root, ALEVEL_CFG); }

// New Year Dive: seven prompts about 2027 (primes, powers, Roman numerals,
// leap years, what turns 30 and 50), a fresh set every dive and its own board.
const NEWYEAR_CFG = {
  panelSel: ".newyeardive-panel", storeKey: "newyearDive", board: "newyear", practiceOnly: true,
  factoriesFor: () => ALL_FACTORIES, facts: NY_FACTS, themeForDay, aiPrefix: "",
  deal: (rng) => dealNewYearDive(rng),
  eyebrow: "New Year 2027 · the rarest answer wins", title: "New Year Dive 2027", titleSub: "(a 2027 maths quiz)",
  lede: "Seven maths prompts about 2027. The rarer your answer, the deeper you dive.",
  boardTitle: "Deepest New Year dives", shareName: "New Year Dive 2027", shareUrl: "spindecks.app/new-year-maths-quiz",
};
export function initNewYearDive(root) { createDive(root, NEWYEAR_CFG); }
