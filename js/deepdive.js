// deepdive.js — Deep Dive: a Krillion-style maths game, tuned to be the pinnacle
// maths version. Each dive is 7 prompts with (mostly) many valid answers; any
// correct answer scores, but the rarer / cleverer it is, the deeper you sink —
// six tiers from Plankton (10) to One in a krillion (100). Chain scoring answers
// together for a multiplier that can take you past the trench floor into the
// Abyss. Prompts span curated knowledge, insight numbers, one-shot maths facts
// AND drawn SVG diagrams (angles, shapes, fractions, coordinates…). Rarity is
// worked out from the maths, so it's deterministic and fair. Daily & all-time
// global leaderboards. Zero deps, local only.
import { el, escapeHtml, mathHtml } from "./quizkit.js?v=20261211n";
import { getState, save } from "./storage.js?v=20261211n";
import * as sound from "./sound.js?v=20261211n";
import { SUPABASE_ENABLED } from "./supa-config.js?v=20261211n";
import { topDiveScores, submitDiveScore, divePack, gradeDiveAnswer, diveRankPct, isSignedIn, getDiveStats, putDiveStats } from "./supa.js?v=20261211n";
import { mathKeyboard } from "./mathkeyboard.js?v=20261211n";

const N_PROMPTS = 7, SECS = 25;
const MAPMAX = 10000; // metres the depth gauge spans (chains can take you deep)
const DEPTH_CAP = 15000; // leaderboard clamp (matches the dive_scores migration)

// Our Lobster Pots mascot — a friendly, front-facing lobster in a little top hat,
// matching the Lobster Pots game art. Inline SVG so we can animate and tint it,
// and transparent so it composites onto the ocean.
const LOBSTER = `<svg viewBox="0 0 100 116" class="dd-lob-svg" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <path d="M44 32 C34 18 29 12 22 7" fill="none" stroke="#c0392b" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M56 32 C66 18 71 12 78 7" fill="none" stroke="#c0392b" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M30 60 C22 56 17 50 16 44" fill="none" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/>
  <path d="M70 60 C78 56 83 50 84 44" fill="none" stroke="#c0392b" stroke-width="4" stroke-linecap="round"/>
  <g stroke="#c0392b" stroke-width="2.4" stroke-linejoin="round">
    <ellipse cx="14" cy="40" rx="12" ry="14.5" fill="#e86a60" transform="rotate(-14 14 40)"/>
    <ellipse cx="86" cy="40" rx="12" ry="14.5" fill="#e86a60" transform="rotate(14 86 40)"/>
  </g>
  <g fill="none" stroke="#c0392b" stroke-width="2" stroke-linecap="round" opacity=".85">
    <path d="M8 47 C12 44 17 45 19 49"/><path d="M92 47 C88 44 83 45 81 49"/>
  </g>
  <ellipse cx="10" cy="34" rx="3.6" ry="5.5" fill="#fff" opacity=".3" transform="rotate(-14 10 34)"/>
  <ellipse cx="90" cy="34" rx="3.6" ry="5.5" fill="#fff" opacity=".3" transform="rotate(14 90 34)"/>
  <g stroke="#c0392b" stroke-width="2" stroke-linecap="round"><path d="M28 70 l-7 4 M30 78 l-7 3 M72 70 l7 4 M70 78 l7 3"/></g>
  <g stroke="#a52f22" stroke-width="1.4">
    <ellipse cx="50" cy="97" rx="12" ry="6.5" fill="#c0392b"/>
    <ellipse cx="50" cy="104" rx="9" ry="5.5" fill="#b5352a"/>
  </g>
  <path d="M43 108 C38 115 45 117 50 111 C55 117 62 115 57 108 Z" fill="#e2574c" stroke="#c0392b" stroke-width="1.6"/>
  <path d="M50 30 C65 30 75 43 75 61 C75 81 64 93 50 93 C36 93 25 81 25 61 C25 43 35 30 50 30 Z" fill="#e2574c" stroke="#c0392b" stroke-width="2.6"/>
  <g fill="none" stroke="#c0392b" stroke-width="1.5" opacity=".38" stroke-linecap="round">
    <path d="M37 70 Q50 76 63 70"/><path d="M39 78 Q50 83 61 78"/><path d="M42 85 Q50 89 58 85"/>
  </g>
  <ellipse cx="50" cy="31" rx="21" ry="5.5" fill="#1b2233"/>
  <path d="M40 14 h20 a3 3 0 0 1 3 3 v14 h-26 v-14 a3 3 0 0 1 3 -3 Z" fill="#1b2233"/>
  <rect x="47" y="26" width="6" height="5.5" rx="1" fill="#ffcf4d" stroke="#d9a62a" stroke-width=".6"/>
  <circle cx="42" cy="52" r="7.5" fill="#fff" stroke="#c0392b" stroke-width="1"/>
  <circle cx="58" cy="52" r="7.5" fill="#fff" stroke="#c0392b" stroke-width="1"/>
  <circle cx="43.5" cy="53" r="3.4" fill="#2a2330"/><circle cx="56.5" cy="53" r="3.4" fill="#2a2330"/>
  <circle cx="44.6" cy="51.8" r="1.1" fill="#fff"/><circle cx="57.6" cy="51.8" r="1.1" fill="#fff"/>
  <ellipse cx="34" cy="63" rx="4.6" ry="3.2" fill="#ff8f80" opacity=".55"/>
  <ellipse cx="66" cy="63" rx="4.6" ry="3.2" fill="#ff8f80" opacity=".55"/>
  <path d="M44 63 Q50 70 56 63" fill="none" stroke="#7a1f16" stroke-width="2.2" stroke-linecap="round"/>
</svg>`;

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
  { name: "Plankton", pts: 10, cls: "t0" },
  { name: "Too clever", pts: 15, cls: "t1" },
  { name: "Schooler", pts: 30, cls: "t2" },
  { name: "Rare", pts: 60, cls: "t3" },
  { name: "Deep cut", pts: 85, cls: "t4" },
  { name: "One in a krillion", pts: 100, cls: "t5" },
];
// Ocean zones, now reaching past the trench floor into chain territory.
const ZONES = [
  { m: 0, name: "Sunlit shallows" }, { m: 250, name: "Twilight zone" }, { m: 1200, name: "Midnight zone" },
  { m: 3000, name: "The wreck" }, { m: 5000, name: "Hadal zone" }, { m: 7000, name: "Trench floor" },
  { m: 8500, name: "The Abyss" },
];
const zoneFor = (m) => ZONES.reduce((z, x) => (m >= x.m ? x : z), ZONES[0]);
// Chain multiplier: each consecutive scoring answer adds 10%, capped at ×2.
const chainMult = (chain) => Math.min(2.2, 1 + 0.12 * Math.max(0, chain - 1));

/* ---------- seeded RNG so a Daily dive is the same for everyone ---------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rint = (rng, n) => Math.floor(rng() * n);
const pick = (rng, arr) => arr[rint(rng, arr.length)];
function shuffleR(rng, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rint(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const dateSeed = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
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
  "types of average", "calculus words", "geometry words", "famous equations",
  "number bases", "transformations in maths", "types of angle", "sorting and sets",
];
const themeForDay = () => DAILY_THEMES[dayNumber() % DAILY_THEMES.length];

// A fun default diver name, so a player can post to the leaderboard with no setup
// (and change it if they like). Adjective + sea creature.
const NAME_ADJ = ["Brave", "Swift", "Sly", "Bold", "Deep", "Lucky", "Mighty", "Jolly", "Wily", "Plucky", "Salty", "Nimble", "Daring", "Fearless", "Curious", "Shimmering"];
const NAME_CREA = ["Barnacle", "Seahorse", "Urchin", "Marlin", "Narwhal", "Lobster", "Octopus", "Pufferfish", "Anglerfish", "Stingray", "Cuttlefish", "Krill", "Dolphin", "Manta", "Eel", "Orca"];
function randomDiverName() { return NAME_ADJ[Math.floor(Math.random() * NAME_ADJ.length)] + " " + NAME_CREA[Math.floor(Math.random() * NAME_CREA.length)]; }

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

// Bounded Levenshtein edit distance — bails out as soon as it exceeds `max`.
function editDistance(a, b, max) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  let prev = Array.from({ length: lb + 1 }, (_, i) => i);
  for (let i = 1; i <= la; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    prev = cur;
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
function tierScorer(groups) {
  const map = new Map();
  groups.forEach(([tier, words]) => String(words).split(",").forEach((w) => { const k = normA(w); if (k) map.set(k, tier); }));
  return (raw) => {
    const s = normA(raw); if (!s) return -1;
    if (map.has(s)) return map.get(s);
    let bestTier = -1, bestDist = Infinity;
    const sa = stripArticles(s);
    for (const [k, t] of map) {
      // article/plural/word-order equivalence counts as a perfect match
      if (sameAnswer(s, k)) { if (bestDist > 0) { bestDist = 0; bestTier = t; } continue; }
      if (k.length < 4) continue;
      const kb = stripArticles(k);
      const budget = kb.length <= 6 ? 1 : kb.length <= 10 ? 2 : 3;
      const d = editDistance(sa, kb, budget);
      if (d <= budget && d < bestDist) { bestDist = d; bestTier = t; }
    }
    return bestTier;
  };
}
// Title-case a bank answer for display ("reduction formula" → "Reduction formula").
const prettyAns = (s) => { s = String(s).trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
// A compact distribution of this week's dive depths, with the player's own bucket
// highlighted — the "where do I sit?" bell-curve-style comparison on the results.
function depthHistogram(depths, me) {
  const N = 9;
  const max = Math.max(me, ...depths, 1);
  const buckets = new Array(N).fill(0);
  depths.forEach((v) => { buckets[Math.min(N - 1, Math.floor(v / max * N))]++; });
  const meB = Math.min(N - 1, Math.floor(me / max * N));
  const peak = Math.max(1, ...buckets);
  const bars = buckets.map((cnt, i) =>
    `<div class="dd-distbar${i === meB ? " me" : ""}" style="height:${Math.max(6, Math.round(cnt / peak * 100))}%" title="${cnt} dive${cnt === 1 ? "" : "s"}">${i === meB ? '<span class="dd-distyou">You</span>' : ""}</div>`).join("");
  return `<p class="dd-dist-ttl">This week's dives — your depth is the highlighted bar</p><div class="dd-distbars">${bars}</div><div class="dd-distaxis"><span>shallow</span><span>deep</span></div>`;
}
// A representative deep answer to reveal when a prompt is missed — teaches the
// player a rare answer they could have given. Prefers a "Deep cut"/"Rare" tier
// (impressive but learnable) over the very rarest, and never the shallowest.
function deepFromGroups(groups) {
  const byTier = new Map();
  groups.forEach(([t, words]) => { const first = String(words).split(",")[0].trim(); if (first && !byTier.has(t)) byTier.set(t, first); });
  if (!byTier.size) return "";
  for (const t of [4, 3, 5, 2, 1, 0]) if (byTier.has(t)) return `💡 You could've said <b>${escapeHtml(prettyAns(byTier.get(t)))}</b> — ${TIERS[t] ? TIERS[t].name : "deeper"}`;
  return "";
}
// Same idea for the numeric factories that score from a value→tier Map.
function deepFromMap(m) {
  const byTier = new Map();
  for (const [val, t] of m) if (!byTier.has(t)) byTier.set(t, val);
  for (const t of [4, 3, 5, 2, 1, 0]) if (byTier.has(t)) return `💡 You could've said <b>${escapeHtml(String(byTier.get(t)))}</b> — ${TIERS[t] ? TIERS[t].name : "deeper"}`;
  return "";
}
// The rarest few accepted answers, for the "deepest answers" review on the
// results screen (so you can see the clever answers after a dive, not just misses).
function topFromGroups(groups) {
  const byTier = new Map();
  groups.forEach(([t, words]) => { const first = String(words).split(",")[0].trim(); if (first && !byTier.has(t)) byTier.set(t, first); });
  const out = [];
  for (const t of [5, 4, 3, 2, 1, 0]) { if (byTier.has(t)) out.push(prettyAns(byTier.get(t)) + (TIERS[t] ? " (" + TIERS[t].name + ")" : "")); if (out.length >= 3) break; }
  return out;
}
const L = (text, example, groups, extra = {}) => () => ({ text, example, score: tierScorer(groups), deep: deepFromGroups(groups), top: topFromGroups(groups), ...extra });

// Turn an AI theme-pack prompt ({ text, example, tiers:[csv×6], reveal? }) into the
// same prompt shape the dive engine plays, scored locally by the shared tier scorer.
function aiPrompt(p) {
  const groups = (p.tiers || []).slice(0, 6).map((csv, i) => [i, csv]);
  // Keep the raw tier banks on the prompt so a practice dive can ask the AI to
  // grade a plausible answer the local matcher didn't recognise.
  return { text: String(p.text || "Name one"), example: p.example || "name one — rarer answers score more", score: tierScorer(groups), deep: deepFromGroups(groups), top: topFromGroups(groups), reveal: p.reveal || "", tiers: (p.tiers || []).slice(0, 6), aiGraded: true };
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
    [2, "yard, micrometre, micron, hand"],
    [3, "nanometre, nautical mile, light year, lightyear, chain"],
    [4, "furlong, fathom, cubit, league, rod, pole, perch"],
    [5, "angstrom, parsec, astronomical unit, planck length, picometre, femtometre"],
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
    return { text: `Name a factor of ${N}`, example: `divides exactly into ${N} — the factors people forget run deepest`,
      deep: dfac ? `💡 You could've said <b>${dfac}</b> — a factor people forget` : "",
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
      deep: `💡 A longer product (e.g. with × and several steps) sinks deeper than a plain sum`,
      score(raw) { const v = evalExpr(raw); if (v === null || Math.abs(v - N) > 1e-9) return -1; const c = opCount(raw); let t = c <= 1 ? 0 : c === 2 ? 2 : c === 3 ? 3 : c === 4 ? 4 : 5; if (/[*/×÷]/.test(String(raw))) t = Math.min(5, t + 1); return t; } }; }),
  F("num", () => ({ text: "Name a Pythagorean triple — whole numbers where a² + b² = c²", example: "3, 4, 5 is the famous one; the rarer triples go deeper",
    deep: "💡 You could've said a primitive like <b>5, 12, 13</b> — Deep cut",
    score(raw) { const parts = String(raw).split(/[\s,]+/).map(Number).filter((x) => Number.isInteger(x) && x > 0); if (parts.length !== 3) return -1; const s = parts.slice().sort((x, y) => x - y); const [a, b, c] = s; if (a * a + b * b !== c * c) return -1; const g = gcdN(a, gcdN(b, c)); if (a / g === 3 && b / g === 4 && c / g === 5) return g === 1 ? 0 : 1; return Math.min(5, 2 + Math.round(Math.min(1, (c / g - 13) / 30) * 3)); } })),
  F("num", () => { const m = new Map([[4, 0], [16, 1], [36, 2], [64, 4]]);
    return { text: "Name a number that is both square and even (under 100)", example: "e.g. 4, 16…", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[1, 1], [64, 3], [729, 5]]);
    return { text: "Name a number that is both a square and a cube (under 1000)", example: "trickier than it looks — e.g. 1, 64…", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[12, 0], [24, 1], [36, 2], [48, 2], [60, 3], [72, 3], [84, 4], [96, 5]]);
    return { text: "Name a number that is a multiple of both 3 and 4 (under 100)", example: "e.g. 12, 24…", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[4, 0], [9, 1], [25, 2], [49, 3], [121, 4], [169, 5]]);
    return { text: "Name a number with exactly three factors", example: "they're the squares of primes — e.g. 4, 9…", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[1, 0], [3, 0], [6, 1], [10, 1], [15, 2], [21, 2], [28, 3], [36, 3], [45, 4], [55, 5], [66, 5]]);
    return { text: "Name a triangular number", example: "1, 3, 6, 10… (dots that stack into a triangle)", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", (rng) => { const K = pick(rng, [6, 8, 12, 18]); const vals = []; for (let n = 10; n <= 99; n++) { const t = Math.floor(n / 10), u = n % 10; if (t * u === K) vals.push(n); }
    const m = new Map(vals.map((v, i) => [v, Math.min(5, 1 + Math.round((i / Math.max(1, vals.length - 1)) * 4))]));
    return { text: `Name a 2-digit number whose digits multiply to ${K}`, example: `e.g. for 6: 16, 23, 32…`, deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[2, 0], [3, 0], [5, 0], [7, 1], [11, 1], [13, 2], [17, 2], [19, 2], [23, 3], [29, 3], [31, 3], [37, 4], [41, 4], [43, 4], [47, 4], [53, 5], [59, 5], [61, 5], [67, 5], [71, 5], [73, 5], [79, 5], [83, 5], [89, 5], [97, 5]]);
    return { text: "Name a two-digit prime number", example: "11, 13, 17… the awkward ones go deeper", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); if (!isPrime(n) || n < 10 || n > 99) return -1; return m.has(n) ? m.get(n) : 5; } }; }),
  // ===== Maths facts — one guess, no second try =====
  F("fact", (rng) => { const [q, ans, reveal] = pick(rng, TF);
    return { text: q, example: "Type true or false — one shot, so think it through", oneShot: true, reveal,
      score(raw) { const s = normA(raw); const t = s === "true" || s === "t" || s === "yes"; const f = s === "false" || s === "f" || s === "no"; if (!t && !f) return -2; return ((t && ans) || (f && !ans)) ? 2 : -1; } }; }),
  F("fact", (rng) => { const [q, ans, reveal, tier] = pick(rng, RECALL);
    return { text: q, example: "One answer — there's no second try", oneShot: true, reveal,
      score(raw) { const s = normA(raw).replace(/[°\s]/g, ""); if (!s) return -1; return ans.some((a) => { const k = normA(a).replace(/[°\s]/g, ""); return k === s || (/^[a-z][a-z'-]*$/.test(k) && closeWord(s, k)); }) ? tier : -1; } }; }),
  // ===== Drawn diagrams (SVG) — read the picture, one guess =====
  F("img", (rng) => {
    const kinds = [["acute", rint(rng, 55) + 20, 2], ["a right angle", 90, 2], ["obtuse", rint(rng, 75) + 100, 2], ["reflex", rint(rng, 110) + 200, 3], ["a straight angle", 180, 3]];
    const [name, deg, tier] = pick(rng, kinds);
    const accept = name === "a right angle" ? ["right", "right angle", "90"] : name === "a straight angle" ? ["straight", "straight angle", "180"] : [name];
    return { text: "What type of angle is this?", example: "acute · right · obtuse · reflex · straight", svg: svgAngle(deg), oneShot: true, tier,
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
    return { text: ask ? "What is the perimeter of this rectangle?" : "What is the area of this rectangle?", example: ask ? "add up all four sides" : "length × width", svg: svgRect(a, b), oneShot: true, tier,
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
    return { text: "What type of triangle is this?", example: "equilateral · isosceles · scalene · right-angled", svg: svgTriangle(pts), oneShot: true, tier,
      reveal: `It's ${article} triangle.`,
      score(raw) { const s = normA(raw); return accept.some((a) => { const k = normA(a); return k === s || closeWord(s, k); }) || (name === "right-angled" && /right/.test(s)) ? tier : -1; } }; }),
];

// Exposed for unit tests (scoring correctness).
export const DD_TEST = { FACTORIES, TIERS, evalExpr, factorsOf, isPrime, mulberry32, gcdN, normA, chainMult, closeWord, tierScorer, sameAnswer, DAILY_THEMES, randomDiverName };

// Build a balanced set of 7: guarantee ≥1 image and ≥1 fact, cap each at 2.
function buildPrompts(rng, factories) {
  const FACTORIES = factories;
  const by = (c) => shuffleR(rng, FACTORIES.filter((f) => f.cat === c));
  const imgs = by("img"), facts = by("fact"), core = shuffleR(rng, FACTORIES.filter((f) => f.cat === "know" || f.cat === "num"));
  const chosen = [];
  if (imgs[0]) chosen.push(imgs[0]);
  if (facts[0]) chosen.push(facts[0]);
  const extra = shuffleR(rng, [...core, imgs[1], facts[1]].filter(Boolean));
  for (const f of extra) { if (chosen.length >= N_PROMPTS) break; if (!chosen.includes(f)) chosen.push(f); }
  return shuffleR(rng, chosen.slice(0, N_PROMPTS)).map((f) => f.make(rng));
}

function createDive(root, CFG) {
  const panel = root.querySelector(CFG.panelSel);
  if (!panel) return;
  const cfg = () => {
    const s = getState(); if (!s[CFG.storeKey]) s[CFG.storeKey] = {};
    const d = s[CFG.storeKey];
    if (typeof d.best !== "number") d.best = 0;
    if (typeof d.daily !== "boolean") d.daily = true;
    if (typeof d.name !== "string" || !d.name.trim()) d.name = randomDiverName();
    if (typeof d.theme !== "string") d.theme = "";
    if (typeof d.dives !== "number") d.dives = 0;
    if (typeof d.bestChain !== "number") d.bestChain = 0;
    if (typeof d.streak !== "number") d.streak = 0;
    if (typeof d.lastDaily !== "number") d.lastDaily = 0;
    if (!Array.isArray(d.achievements)) d.achievements = [];
    return d;
  };
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };
  const randFact = () => CFG.facts[Math.floor(Math.random() * CFG.facts.length)];

  // Yesterday's date seed, for daily-streak continuation.
  const yesterdaySeed = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

  // Unlockable badges. test(ctx) runs on the results screen; ctx = this dive's
  // depth/tiers/chain plus the running totals (dives, streak, best).
  const ACH = [
    { id: "first", icon: "🤿", label: "Maiden dive", desc: "Complete your first dive", test: (c) => c.dives >= 1 },
    { id: "twilight", icon: "🌊", label: "Twilight", desc: "Reach 250 m", test: (c) => c.depth >= 250 },
    { id: "midnight", icon: "🌑", label: "Midnight zone", desc: "Reach 1,200 m", test: (c) => c.depth >= 1200 },
    { id: "wreck", icon: "🚢", label: "The wreck", desc: "Reach 3,000 m", test: (c) => c.depth >= 3000 },
    { id: "hadal", icon: "🦑", label: "Hadal zone", desc: "Reach 5,000 m", test: (c) => c.depth >= 5000 },
    { id: "trench", icon: "⚓", label: "Trench floor", desc: "Reach 7,000 m", test: (c) => c.depth >= 7000 },
    { id: "abyss", icon: "🐙", label: "Into the Abyss", desc: "Reach 8,500 m", test: (c) => c.depth >= 8500 },
    { id: "krillion", icon: "✨", label: "One in a krillion", desc: "Land a top-tier answer", test: (c) => c.tiers.includes(5) },
    { id: "chain", icon: "🔥", label: "Chain reaction", desc: "Chain 5 answers in a row", test: (c) => c.diveChain >= 5 },
    { id: "sweep", icon: "🧹", label: "Clean sweep", desc: "Score on all seven prompts", test: (c) => c.allScored },
    { id: "streak3", icon: "📆", label: "Three-day streak", desc: "Play the daily dive 3 days running", test: (c) => c.streak >= 3 },
    { id: "streak7", icon: "🗓️", label: "Weekly diver", desc: "Keep a 7-day daily streak", test: (c) => c.streak >= 7 },
    { id: "regular", icon: "🦞", label: "Regular", desc: "Complete 10 dives", test: (c) => c.dives >= 10 },
  ];
  const achById = (id) => ACH.find((a) => a.id === id);

  // Pull cloud stats (if signed in) and merge with local — highest wins, badges
  // union, streak follows the most recent daily. Then write the merged set back.
  async function syncStats() {
    if (!CFG.cloudStats || !isSignedIn()) return;
    try {
      const cloud = await getDiveStats();
      const d = cfg();
      if (cloud) {
        d.best = Math.max(d.best, cloud.best | 0);
        d.dives = Math.max(d.dives, cloud.dives | 0);
        d.bestChain = Math.max(d.bestChain, cloud.best_chain | 0);
        if ((cloud.last_daily | 0) > (d.lastDaily | 0)) { d.streak = cloud.streak | 0; d.lastDaily = cloud.last_daily | 0; }
        else if ((cloud.last_daily | 0) === (d.lastDaily | 0)) { d.streak = Math.max(d.streak, cloud.streak | 0); }
        const union = new Set([...(d.achievements || []), ...(Array.isArray(cloud.achievements) ? cloud.achievements : [])]);
        d.achievements = [...union];
        save();
      }
      putDiveStats(cfg());
      if (!game) renderLobby();
    } catch { /* offline — stay local */ }
  }
  const pushStats = () => { if (CFG.cloudStats && isSignedIn()) try { putDiveStats(cfg()); } catch {} };

  // Global leaderboard — daily (today's dives) or all-time. Fails quietly offline.
  async function fillBoard(container, scope, highlight) {
    const rows = await topDiveScores({ limit: 12, scope, board: CFG.board });
    container.querySelector(".dd-boardload")?.remove();
    const old = container.querySelector(".dd-boardlist"); if (old) old.remove();
    const list = el("ol", "dd-boardlist");
    if (!rows.length) list.appendChild(el("li", "muted dd-boardempty", scope === "today" ? "No dives yet today — be the first!" : "No dives yet — be the first!"));
    rows.forEach((r) => {
      const li = el("li", "dd-boardrow");
      if (highlight && r.name === highlight.name && r.depth === highlight.depth) li.classList.add("you");
      li.innerHTML = `<span class="dd-brank"></span><span class="dd-bname">${escapeHtml(r.name)}</span><span class="dd-bmode muted">${r.mode === "daily" ? "daily" : ""}</span><span class="dd-bdepth">${r.depth} m</span>`;
      list.appendChild(li);
    });
    container.appendChild(list);
  }
  // A leaderboard with Today / This week / All-time tabs.
  function makeBoard() {
    const board = el("div", "dd-board");
    let scope = "today";
    const head = el("div", "dd-boardhead");
    head.innerHTML = `<p class="dd-board-ttl">🏆 ${escapeHtml(CFG.boardTitle || "Deepest dives")}</p>`;
    const tabs = el("div", "dd-boardtabs");
    const syncTabs = () => [...tabs.children].forEach((c) => c.classList.toggle("is-active", c.dataset.scope === scope));
    const mk = (s, label) => { const b = el("button", "dd-boardtab" + (s === scope ? " is-active" : ""), label); b.dataset.scope = s; b.addEventListener("click", () => { if (scope === s) return; scope = s; syncTabs(); load(); }); return b; };
    tabs.append(mk("today", "Today"), mk("week", "This week"), mk("all", "All-time"));
    head.appendChild(tabs); board.appendChild(head);
    const body = el("div", "dd-boardbody"); body.innerHTML = `<p class="muted dd-boardload">Loading…</p>`; board.appendChild(body);
    let hl = null;
    const load = () => { body.innerHTML = `<p class="muted dd-boardload">Loading…</p>`; fillBoard(body, scope, hl); };
    board.refresh = (highlight) => { hl = highlight || hl; load(); };
    board.setScope = (s) => { scope = s; syncTabs(); };
    load();
    return board;
  }

  let game = null, timer = null;
  const stopTimer = () => { if (timer) { clearInterval(timer); timer = null; } };

  function buildDive(daily) {
    const seed = daily ? dateSeed() : (Math.floor(Math.random() * 2 ** 32) >>> 0) || 1;
    const rng = mulberry32(seed);
    return { daily, seed, prompts: buildPrompts(rng, CFG.factories), i: 0, results: [], depth: 0, chain: 0, bestChain: 0 };
  }

  // Today's daily dive: a fresh AI "theme of the day" (same for everyone, changes
  // daily so it never feels repetitive), blended with a drawn diagram and a
  // numeric puzzle for variety. All deterministic by the date; falls back to the
  // built-in local dive if the AI is off or offline.
  async function buildDailyDive() {
    const seed = dateSeed();
    const rng = mulberry32(seed);
    const theme = CFG.themeForDay();
    let pack = null;
    if (SUPABASE_ENABLED) { try { pack = await divePack(CFG.aiPrefix ? CFG.aiPrefix + theme : theme); } catch { pack = null; } }
    // Always base the daily on a VARIED local dive (mathematicians, shapes,
    // numbers, facts, diagrams) so the seven prompts never feel same-y, then
    // sprinkle in up to two fresh AI "theme of the day" prompts for daily novelty.
    const base = buildPrompts(rng, CFG.factories);
    if (!pack || pack.length < 3) {
      return { daily: true, seed, theme: null, prompts: base, i: 0, results: [], depth: 0, chain: 0, bestChain: 0 };
    }
    const aiP = shuffleR(rng, pack.map(aiPrompt)).slice(0, 2);
    const keep = base.slice(0, Math.max(0, N_PROMPTS - aiP.length));
    const prompts = shuffleR(rng, [...keep, ...aiP]).slice(0, N_PROMPTS);
    return { daily: true, seed, theme, prompts, i: 0, results: [], depth: 0, chain: 0, bestChain: 0 };
  }

  // An AI theme dive: prompts come from the dive-pack Edge Function, scored locally.
  // These are practice dives — off the shared leaderboard — since each theme's
  // answer banks differ, so they're not comparable between players.
  function buildAiDive(packPrompts, theme) {
    const rng = mulberry32((Math.floor(Math.random() * 2 ** 32) >>> 0) || 1);
    const prompts = shuffleR(rng, packPrompts.map(aiPrompt)).slice(0, N_PROMPTS);
    return { daily: false, ai: true, theme, pack: packPrompts, seed: 0, prompts, i: 0, results: [], depth: 0, chain: 0, bestChain: 0 };
  }

  /* ---------- lobby ---------- */
  function renderLobby(flash) {
    stopTimer(); game = null;
    panel.innerHTML = "";
    const card = el("div", "dd-lobby");
    const hero = el("div", "dd-hero");
    hero.innerHTML = `
      <div class="dd-hero-sea"><div class="dd-hero-bubbles">${"<span></span>".repeat(6)}</div><div class="dd-hero-lob">${LOBSTER}</div></div>
      <p class="dojo-eyebrow">${escapeHtml(CFG.eyebrow)}</p>
      <h2 class="dojo-title dd-hero-ttl">${escapeHtml(CFG.title)}</h2>`;
    card.appendChild(hero);
    card.appendChild(el("p", "dojo-lede", CFG.lede));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));

    // Today's theme — the daily dive is a fresh AI "theme of the day" (same for
    // everyone, changes every day). Shown only in Daily mode when AI is on.
    const brief = el("div", "dd-briefing"); brief.hidden = true;
    brief.innerHTML = `<p class="dd-brief-ttl">✨ Today's twist</p><p class="dd-brief-body">A couple of fresh <b>${escapeHtml(CFG.themeForDay())}</b> prompts, mixed into a varied daily dive. Rarer answers sink deeper!</p>`;
    const syncBrief = () => { brief.hidden = !(cfg().daily && SUPABASE_ENABLED); };

    const modeRow = el("div", "dojo-field dojo-field-inline");
    modeRow.appendChild(el("label", "dojo-lbl", "Mode"));
    const seg = el("div", "seg-toggle");
    const mk = (on, label, title) => { const b = el("button", "seg" + (cfg().daily === on ? " is-active" : ""), label); b.title = title; b.addEventListener("click", () => { cfg().daily = on; save(); [...seg.children].forEach((c) => c.classList.remove("is-active")); b.classList.add("is-active"); syncBrief(); }); return b; };
    seg.append(mk(true, "Daily dive", "A fresh AI theme of the day — same for everyone today"), mk(false, "Random dive", "7 fresh prompts every time"));
    modeRow.appendChild(seg);
    card.appendChild(modeRow);

    // "Diving as" — a name is auto-assigned so finishing a dive posts straight to
    // the leaderboard; players can edit it here or reroll a new one.
    if (SUPABASE_ENABLED) {
      const nameRow = el("div", "dojo-field dojo-field-inline dd-namerow");
      nameRow.appendChild(el("label", "dojo-lbl", "Diving as"));
      const nin = el("input", "dojo-input dd-lobbyname"); nin.maxLength = 24; nin.value = cfg().name; nin.placeholder = "Your name";
      nin.addEventListener("input", () => { cfg().name = nin.value; save(); });
      const reroll = el("button", "btn ghost dd-namereroll", "🎲"); reroll.title = "New random name";
      reroll.addEventListener("click", () => { nin.value = randomDiverName(); cfg().name = nin.value; save(); });
      nameRow.append(nin, reroll);
      card.appendChild(nameRow);
    }

    const go = el("button", "btn primary dojo-begin", "▼ Begin descent ▼");
    go.addEventListener("click", async () => {
      if (go.disabled) return;
      fx(sound.beep);
      if (cfg().daily) { go.disabled = true; go.textContent = "Summoning today's dive…"; try { game = await buildDailyDive(); } finally { go.disabled = false; go.textContent = "▼ Begin descent ▼"; } }
      else game = buildDive(false);
      renderIntro(renderPrompt);
    });
    card.appendChild(go);
    card.appendChild(brief);
    syncBrief();

    // AI theme dive — type any theme and the Dive-Master writes a fresh pack of
    // rarity prompts for it. Scored locally, so it's a practice dive (off the
    // shared board). Hidden entirely when the AI backend isn't available.
    if (SUPABASE_ENABLED) {
      const ai = el("div", "dd-aidive");
      ai.appendChild(el("p", "dd-aidive-ttl", "✨ AI theme dive"));
      ai.appendChild(el("p", "dd-aidive-sub muted", "Type any theme — the Dive-Master writes you a one-off dive on it. Practice mode, just for fun."));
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
      card.appendChild(ai);
    }

    // Stat tiles: best depth, daily streak, dives.
    const stats = cfg();
    const statRow = el("div", "dd-stats");
    const tile = (val, lbl) => `<div class="dd-stat"><span class="dd-stat-val">${val}</span><span class="dd-stat-lbl">${lbl}</span></div>`;
    statRow.innerHTML = tile(stats.best + " m", "Best depth") + tile((stats.streak || 0) + (stats.streak ? " 🔥" : ""), "Day streak") + tile(stats.dives, "Dives");
    card.appendChild(statRow);

    // Achievements: a strip of badges, unlocked in colour, locked greyed out.
    const unlocked = stats.achievements || [];
    const ach = el("div", "dd-ach");
    ach.appendChild(el("p", "dd-ach-ttl", `Badges · ${unlocked.length}/${ACH.length}`));
    const achRow = el("div", "dd-ach-row");
    ACH.forEach((a) => { const on = unlocked.includes(a.id); const b = el("div", "dd-badge" + (on ? "" : " locked")); b.title = `${a.label} — ${a.desc}`; b.innerHTML = `<span class="dd-badge-ico">${on ? a.icon : "🔒"}</span><span class="dd-badge-name">${escapeHtml(on ? a.label : "Locked")}</span>`; achRow.appendChild(b); });
    ach.appendChild(achRow);
    card.appendChild(ach);

    // Gateway: signed-out players can make a free account to keep streaks & badges
    // safe across devices — the on-ramp to premium.
    if (!isSignedIn()) {
      const gw = el("button", "dd-gateway");
      gw.innerHTML = `<span>🔓 Sign in free to save your streak &amp; badges across devices</span><span class="dd-gateway-arrow">→</span>`;
      gw.addEventListener("click", () => document.querySelector("#accountBtn")?.click());
      card.appendChild(gw);
    }

    const leg = el("div", "dd-legend");
    leg.appendChild(el("p", "dd-legend-ttl", "The deeper, the rarer"));
    TIERS.forEach((t) => { const r = el("div", "dd-leg " + t.cls); r.innerHTML = `<span class="dd-leg-name">${t.name}</span><span class="dd-leg-pts">${t.pts * 10} m</span>`; leg.appendChild(r); });
    card.appendChild(leg);

    if (SUPABASE_ENABLED) card.appendChild(makeBoard());
    panel.appendChild(card);
  }

  /* ---------- the dive animation (lobster descending + a maths fact) ---------- */
  function renderIntro(then) {
    stopTimer();
    panel.innerHTML = "";
    const sc = el("div", "dd-intro");
    sc.innerHTML = `
      <div class="dd-intro-sea">
        <div class="dd-sealayer dd-sea1"></div><div class="dd-sealayer dd-sea2"></div>
        <div class="dd-bubbles">${"<span></span>".repeat(10)}</div>
        <div class="dd-intro-lob">${LOBSTER}</div>
      </div>
      <p class="dd-intro-ttl">Down we go…</p>
      <p class="dd-fact"><b>Did you know?</b> ${escapeHtml(randFact())}</p>`;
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
    const g = game, p = g.prompts[g.i];
    panel.innerHTML = "";
    const wrap = el("div", "dd-dive");
    wrap.style.setProperty("--dd-depth", Math.min(1, g.depth / MAPMAX).toFixed(3));
    wrap.appendChild(el("div", "dojo-toprow", `
      <span class="dojo-set">${g.daily ? "Daily dive #" + g.seed : CFG.shareName}</span>
      <span class="dojo-topbtns">
        ${g.chain >= 2 ? `<span class="dd-chain">🔥 ×${chainMult(g.chain).toFixed(1)}</span>` : ""}
        <span class="dd-depth" id="ddDepth">${g.depth} m</span>
        <button class="btn ghost" id="ddQuit">End</button>
      </span>`));
    wrap.appendChild(el("p", "dd-count", `Prompt ${g.i + 1} of ${N_PROMPTS} · ${zoneFor(g.depth).name}`));
    const bar = el("div", "dd-timer"); const fill = el("div", "dd-timer-fill"); bar.appendChild(fill); wrap.appendChild(bar);
    if (p.svg) { const fig = el("div", "dd-figure"); fig.innerHTML = p.svg; wrap.appendChild(fig); }
    wrap.appendChild(el("div", "dd-prompt", mathHtml(p.text)));

    const form = el("div", "dd-inputrow");
    const input = el("input", "dojo-input dd-input"); input.type = "text"; input.autocomplete = "off"; input.placeholder = "Type your answer…"; input.setAttribute("autocapitalize", "off"); input.spellcheck = false;
    const dive = el("button", "btn primary", "Dive");
    const pass = el("button", "btn ghost", "Pass");
    form.append(input, dive, pass);
    wrap.appendChild(form);
    // On-screen maths keyboard for the awkward-to-type symbols (π, √, ², fractions…).
    mathKeyboard(input, { layout: "full", anchor: form });
    const fb = el("p", "dd-feedback"); wrap.appendChild(fb);
    panel.appendChild(wrap);

    panel.querySelector("#ddQuit").addEventListener("click", () => { if (confirm("End this dive?")) renderLobby(); });
    setTimeout(() => input.focus(), 30);

    let done = false; // locked once this prompt is scored/passed
    let grading = false; // awaiting an AI grade on a practice dive
    const finish = (res, msg, cls, hold) => {
      if (done) return; done = true; stopTimer();
      g.results.push(res); if (res.tier >= 0) g.depth += res.gain || 0;
      fb.className = "dd-feedback " + (cls || ""); fb.innerHTML = msg;
      input.disabled = dive.disabled = pass.disabled = true;
      const d = panel.querySelector("#ddDepth"); if (d) d.textContent = g.depth + " m";
      if (res.tier >= 3) { wrap.classList.remove("dd-pulse"); void wrap.offsetWidth; wrap.classList.add("dd-pulse"); }
      const wait = hold != null ? hold : (res.tier >= 0 ? 1300 : 900);
      setTimeout(() => { g.i++; if (g.i >= N_PROMPTS) renderResults(); else renderPrompt(); }, wait);
    };
    // Apply a scoring answer: grow the chain, work out the multiplied gain.
    const applyScore = (tier) => {
      g.chain += 1; if (g.chain > g.bestChain) g.bestChain = g.chain;
      const mult = chainMult(g.chain);
      return { gain: Math.round(TIERS[tier].pts * 10 * mult), mult };
    };
    const breakChain = () => { g.chain = 0; };
    // Score a recognised answer (shared by the local matcher and the AI grader).
    const scoreWith = (tier, extraNote) => {
      const t = TIERS[tier], { gain, mult } = applyScore(tier);
      const multTxt = mult > 1 ? ` <span class="dd-multtag">🔥×${mult.toFixed(1)}</span>` : "";
      const revealTxt = p.oneShot && p.reveal ? ` · <span class="muted">${mathHtml(p.reveal)}</span>` : "";
      finish({ answer: input.value.trim(), tier, gain, mult, prompt: p.text, reveal: p.reveal }, `<b class="dd-${t.cls}">${t.name}</b> · +${gain} m${extraNote || ""}${multTxt}${revealTxt}`, t.cls, p.oneShot && p.reveal ? 2200 : undefined);
      fx(tier >= 3 ? sound.fanfare : sound.beep);
    };
    const submit = () => {
      if (done || grading) return;
      const raw = input.value.trim(); if (!raw) { input.focus(); return; }
      const tier = p.score(raw);
      if (tier === -2) { // couldn't read the answer — let them retry, clock runs on
        fb.className = "dd-feedback bad"; fb.textContent = p.oneShot ? "Type “true” or “false”." : "Not a valid answer — try another.";
        input.classList.remove("shake"); void input.offsetWidth; input.classList.add("shake"); input.select(); fx(sound.buzz); return;
      }
      if (tier < 0) {
        if (p.oneShot) { breakChain(); finish({ answer: raw, tier: -1, gain: 0, prompt: p.text, reveal: p.reveal }, p.reveal ? `<b>Not this time.</b> ${mathHtml(p.reveal)}` : "Not quite · 0 m", "dim", 2200); fx(sound.buzz); return; }
        // Practice (AI theme) dive: the local banks can't list every valid answer,
        // so ask the Dive-Master to judge it. The clock keeps running; if it runs
        // out first the prompt is already locked and the late result is ignored.
        if (g.ai && p.aiGraded) {
          grading = true;
          fb.className = "dd-feedback"; fb.textContent = "Asking the Dive-Master…"; dive.disabled = true;
          gradeDiveAnswer({ theme: g.theme, prompt: p.text, tiers: p.tiers, answer: raw }).then((gt) => {
            grading = false; dive.disabled = false;
            if (done) return;
            if (gt >= 0) scoreWith(gt, ` <span class="muted">(AI-judged)</span>`);
            else { fb.className = "dd-feedback bad"; fb.textContent = "Not a valid answer — the clock's still running, try another."; input.classList.remove("shake"); void input.offsetWidth; input.classList.add("shake"); input.select(); fx(sound.buzz); }
          });
          return;
        }
        fb.className = "dd-feedback bad"; fb.textContent = "Not a valid answer — the clock's still running, try another.";
        input.classList.remove("shake"); void input.offsetWidth; input.classList.add("shake"); input.select(); fx(sound.buzz); return;
      }
      const t = TIERS[tier], { gain, mult } = applyScore(tier);
      const multTxt = mult > 1 ? ` <span class="dd-multtag">🔥×${mult.toFixed(1)}</span>` : "";
      const revealTxt = p.oneShot && p.reveal ? ` · <span class="muted">${mathHtml(p.reveal)}</span>` : "";
      finish({ answer: raw, tier, gain, mult, prompt: p.text, reveal: p.reveal }, `<b class="dd-${t.cls}">${t.name}</b> · +${gain} m${multTxt}${revealTxt}`, t.cls, p.oneShot && p.reveal ? 2200 : undefined);
      fx(tier >= 3 ? sound.fanfare : sound.beep);
    };
    dive.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } });
    pass.addEventListener("click", () => { breakChain(); finish({ answer: null, tier: -1, gain: 0, prompt: p.text }, "Passed · 0 m", "dim"); });

    // 25-second clock
    const start = Date.now();
    timer = setInterval(() => {
      const left = Math.max(0, SECS * 1000 - (Date.now() - start));
      fill.style.width = (left / (SECS * 1000) * 100) + "%";
      fill.classList.toggle("low", left < 6000);
      if (left <= 0) { fx(sound.buzz); breakChain(); finish({ answer: input.value.trim() || null, tier: -1, gain: 0, prompt: p.text }, "Out of time · 0 m", "dim"); }
    }, 100);
  }

  /* ---------- results ---------- */
  function renderResults() {
    stopTimer();
    const g = game, m = g.depth, zone = zoneFor(m);
    const c = cfg(); const best = c.best, isBest = !g.ai && m > best;
    if (isBest) c.best = m;
    c.dives += 1; if (g.bestChain > c.bestChain) c.bestChain = g.bestChain;
    // Daily streak: continues if you last played the daily yesterday, else resets.
    if (g.daily) {
      const today = dateSeed();
      if (c.lastDaily === today) { /* already dived today — keep the streak */ }
      else if (c.lastDaily === yesterdaySeed()) { c.streak = (c.streak || 0) + 1; c.lastDaily = today; }
      else { c.streak = 1; c.lastDaily = today; }
    }
    // Evaluate achievements against this dive + the running totals.
    const actx = { depth: m, tiers: g.results.map((r) => r.tier), diveChain: g.bestChain, allScored: g.results.length === N_PROMPTS && g.results.every((r) => r.tier >= 0), dives: c.dives, streak: c.streak, best: c.best };
    const newBadges = [];
    ACH.forEach((a) => { if (!c.achievements.includes(a.id) && a.test(actx)) { c.achievements.push(a.id); newBadges.push(a); } });
    save();
    pushStats();
    panel.innerHTML = "";
    const wrap = el("div", "dd-results");
    wrap.appendChild(el("p", "dd-count", g.ai ? "✨ AI theme dive · " + (g.theme || "custom") : g.daily ? (g.theme ? "Daily dive · " + g.theme : "Daily dive #" + g.seed) : CFG.shareName));
    const finalEl = el("p", "dd-final", "0 m"); wrap.appendChild(finalEl);
    wrap.appendChild(el("p", "dd-zone", `${zone.name}${isBest ? " · new personal best!" : ""}${g.bestChain >= 3 ? ` · best chain ×${chainMult(g.bestChain).toFixed(1)}` : ""}`));
    if (g.daily && c.streak >= 1) wrap.appendChild(el("p", "dd-streakline", `🔥 ${c.streak}-day daily streak`));
    // Celebrate any badges unlocked by this dive.
    if (newBadges.length) {
      const nb = el("div", "dd-unlocked");
      nb.appendChild(el("p", "dd-unlocked-ttl", newBadges.length === 1 ? "Badge unlocked!" : `${newBadges.length} badges unlocked!`));
      const r = el("div", "dd-unlocked-row");
      newBadges.forEach((a) => { const b = el("div", "dd-badge is-new"); b.title = a.desc; b.innerHTML = `<span class="dd-badge-ico">${a.icon}</span><span class="dd-badge-name">${escapeHtml(a.label)}</span>`; r.appendChild(b); });
      nb.appendChild(r); wrap.appendChild(nb);
    }

    // depth map — the lobster sinks to your depth
    const map = el("div", "dd-map");
    const target = Math.max(2, Math.min(100, m / MAPMAX * 100));
    map.innerHTML = `<div class="dd-map-fill"></div><div class="dd-map-bubbles">${"<span></span>".repeat(6)}</div><div class="dd-diver">${LOBSTER}</div>`;
    ZONES.forEach((z) => { const tick = el("div", "dd-map-tick"); tick.style.top = (z.m / MAPMAX * 100) + "%"; tick.innerHTML = `<span>${z.m} m</span>`; map.appendChild(tick); });
    const mapWrap = el("div", "dd-mapwrap"); mapWrap.appendChild(map); wrap.appendChild(mapWrap);
    const fill = map.querySelector(".dd-map-fill"), diver = map.querySelector(".dd-diver");
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.height = target.toFixed(1) + "%"; diver.style.top = `calc(${target.toFixed(1)}% - 16px)`; }));
    // count the big number up
    { const dur = 900, t0 = performance.now(); const tick = (now) => { const k = Math.min(1, (now - t0) / dur); finalEl.textContent = Math.round(m * (1 - (1 - k) * (1 - k))) + " m"; if (k < 1) requestAnimationFrame(tick); else finalEl.textContent = m + " m"; }; requestAnimationFrame(tick); }

    wrap.appendChild(el("p", "dd-fact", `<b>Did you know?</b> ${escapeHtml(randFact())}`));

    const list = el("div", "dd-breakdown");
    g.results.forEach((r, i) => {
      const t = r.tier >= 0 ? TIERS[r.tier] : null;
      const gain = r.gain || 0;
      const row = el("div", "dd-brow");
      row.innerHTML = `<span class="dd-bnum">${i + 1}</span><span class="dd-bq">${mathHtml(g.prompts[i].text)}</span>`
        + `<span class="dd-ba">${r.answer ? escapeHtml(r.answer) : "<i>—</i>"}</span>`
        + `<span class="dd-bt ${t ? "dd-" + t.cls : "dim"}">${t ? t.name + " · +" + gain + " m" + (r.mult > 1 ? ` ×${r.mult.toFixed(1)}` : "") : "0 m"}</span>`;
      // On a missed/passed prompt, reveal a deeper answer they could have given
      // (the exact answer on one-shot prompts) — turns a miss into a learning moment.
      if (r.tier < 0) {
        const p = g.prompts[i];
        const hint = p.reveal ? `💡 ${mathHtml(p.reveal)}` : (p.deep || "");
        if (hint) { const h = el("p", "dd-bmiss"); h.innerHTML = hint; row.appendChild(h); }
      }
      list.appendChild(row);
    });
    wrap.appendChild(list);

    // "Deepest answers" review — after every dive, see the rarest answers you
    // could have given on each prompt (not just the ones you missed).
    {
      const topBox = el("details", "dd-topans");
      topBox.innerHTML = `<summary>🔑 Deepest answers you could've given</summary>`;
      const tl = el("div", "dd-topans-body");
      g.prompts.forEach((p, i) => {
        let ans = "";
        if (p.top && p.top.length) ans = p.top.join(" · ");
        else if (p.reveal) ans = String(p.reveal).replace(/<[^>]+>/g, "");
        else if (p.deep) ans = String(p.deep).replace(/^💡\s*You could've said\s*/, "").replace(/<\/?b>/g, "");
        if (!ans) return;
        const trow = el("div", "dd-tarow");
        trow.innerHTML = `<span class="dd-taq">${mathHtml(p.text)}</span><span class="dd-taa">${escapeHtml(ans)}</span>`;
        tl.appendChild(trow);
      });
      if (tl.children.length) { topBox.appendChild(tl); wrap.appendChild(topBox); }
    }

    // AI theme dives are practice: no shared board (answer banks differ per theme).
    if (g.ai) {
      wrap.appendChild(el("p", "dd-practice muted", "Practice dive — AI theme dives aren't on the shared leaderboard. Play the Daily or Random dive to post a score."));
    }
    // global leaderboard — your dive auto-posts under your assigned name, so
    // everyone lands on the board. You can tweak the name and re-post.
    if (SUPABASE_ENABLED && m > 0 && !g.ai) {
      const sub = el("div", "dd-submit");
      const status = el("p", "dd-substatus muted", "Posting your dive to the leaderboard…");
      const r = el("div", "dd-submitrow");
      const nameIn = el("input", "dojo-input dd-nameinput"); nameIn.maxLength = 24; nameIn.value = (c.name || "").trim() || randomDiverName();
      const send = el("button", "btn", "Rename & re-post");
      r.append(nameIn, send);
      const rank = el("p", "dd-rank muted"); rank.hidden = true;
      const dist = el("div", "dd-dist"); dist.hidden = true;
      const board = makeBoard();
      sub.append(status, rank, dist, r, board);
      wrap.appendChild(sub);
      const showRank = () => {
        diveRankPct({ depth: m, board: CFG.board, scope: "week" }).then((res) => {
          if (!res) return;
          rank.hidden = false;
          rank.innerHTML = res.pct >= 50
            ? `🌊 You dived deeper than <b>${res.pct}%</b> of this week's ${res.total} divers.`
            : `🫧 Deeper dives await — you're ahead of <b>${res.pct}%</b> of this week's ${res.total} divers.`;
          if (res.depths && res.depths.length >= 5) { dist.hidden = false; dist.innerHTML = depthHistogram(res.depths, m); }
        }).catch(() => {});
      };
      const post = async (nm) => {
        c.name = nm; save();
        send.disabled = true; nameIn.disabled = true; status.classList.remove("ok");
        status.textContent = "Posting your dive to the leaderboard…";
        try {
          await submitDiveScore({ name: nm, depth: m, mode: g.daily ? "daily" : "random", board: CFG.board });
          status.textContent = `Posted as ${nm} ✓`; status.classList.add("ok");
          board.setScope(g.daily ? "today" : "all");
          board.refresh({ name: nm, depth: m });
          showRank();
        } catch (e) { status.textContent = "Couldn't post — tap to try again."; }
        send.disabled = false; nameIn.disabled = false;
      };
      const repost = () => { const nm = nameIn.value.trim(); if (!nm) { nameIn.focus(); return; } post(nm); };
      send.addEventListener("click", repost);
      nameIn.addEventListener("keydown", (e) => { if (e.key === "Enter") repost(); });
      post(nameIn.value.trim() || randomDiverName()); // auto-submit on arrival
    }

    const row = el("div", "dojo-editbtns");
    const again = el("button", "btn primary", g.ai ? "Dive this theme again" : g.daily ? "Random dive" : "Dive again");
    again.addEventListener("click", () => { game = g.ai && g.pack ? buildAiDive(g.pack, g.theme) : buildDive(false); fx(sound.beep); renderIntro(renderPrompt); });
    // Share a Wordle-style result: depth + a tier-coloured square per prompt.
    const share = el("button", "btn ghost", "Share");
    const sq = (t) => (t < 0 ? "⬜" : ["🟩", "🟦", "🟦", "🟪", "🟪", "🟨"][t]);
    const shareLabel = g.ai ? `${CFG.shareName} · ${g.theme}` : g.daily ? (g.theme ? `${CFG.shareName} · ${g.theme}` : `${CFG.shareName} #` + g.seed) : CFG.shareName;
    const shareText = `${shareLabel} — ${m} m\n${g.results.map((r) => sq(r.tier)).join("")}\nHow deep can you go? ${CFG.shareUrl}`;
    share.addEventListener("click", async () => {
      try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(shareText); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const back = el("button", "btn ghost", "Back");
    back.addEventListener("click", () => renderLobby());
    row.append(again, share, back);
    wrap.appendChild(row);

    // Discovery: a few more games to try after a dive.
    const more = el("div", "dd-more");
    more.appendChild(el("p", "dd-more-ttl", "More games to play"));
    const grid = el("div", "dd-more-grid");
    [
      ["🏃", "Quiz Dash", "Run, jump and answer — beat your distance.", "/quiz-dash/"],
      ["🦞", "Lobster Pots", "Our mascot's own fishing game.", "/lobster-pots/play/"],
      ["🔤", "Lexicon", "A new word puzzle every day.", "/lexicon/"],
      ["🔢", "Numberwang", "A daft, fast maths game show.", "/numberwang/"],
    ].forEach(([ico, name, desc, href]) => {
      const a = el("a", "dd-more-card"); a.href = href;
      a.innerHTML = `<span class="dd-more-ico" aria-hidden="true">${ico}</span><span class="dd-more-body"><span class="dd-more-name">${escapeHtml(name)}</span><span class="dd-more-desc">${escapeHtml(desc)}</span></span>`;
      grid.appendChild(a);
    });
    more.appendChild(grid);
    wrap.appendChild(more);

    panel.appendChild(wrap);
    fx(sound.fanfare);
  }

  renderLobby();
  syncStats();
}

/* ============================================================================
   A-LEVEL MATHS pack — the same dive engine, pitched at UK A-level (ages 16–18):
   calculus, trig identities, logs, series, proof, mechanics and statistics.
   Rarity still rules — any correct answer scores, the obscurer ones sink deeper.
   ============================================================================ */

// Parse a radian answer typed as a multiple of π ("pi", "π", "3pi/4", "0.5pi",
// "pi/2") or a decimal. Returns a number of radians, or null.
function parseRadians(raw) {
  let s = String(raw).trim().toLowerCase().replace(/π/g, "pi").replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/");
  if (!s) return null;
  if (s.includes("pi")) {
    s = s.replace(/pi/g, "");
    if (s === "" || s === "+") return Math.PI;
    if (s === "-") return -Math.PI;
    if (/^[*/]/.test(s)) s = "1" + s;   // "pi/2" -> "1/2", "pi*3" -> "1*3"
    s = s.replace(/[*/]$/, "");          // drop a dangling trailing operator
    if (!/^[-+*/(). 0-9]+$/.test(s)) return null;
    try { const c = Function('"use strict";return (' + s + ")")(); return typeof c === "number" && isFinite(c) ? c * Math.PI : null; } catch { return null; }
  }
  const n = numOf(s); return Number.isFinite(n) ? n : null;
}

const ALEVEL_FACTS = [
  "The derivative of eˣ is eˣ — it is the only function (up to a constant multiple) that is its own derivative.",
  "Euler's identity, e^(iπ) + 1 = 0, links five of the most important numbers in maths in a single line.",
  "The fundamental theorem of calculus says differentiation and integration are inverse operations — Newton and Leibniz discovered it independently.",
  "A radian is the angle that cuts off an arc equal in length to the radius. A full circle is exactly 2π radians.",
  "e ≈ 2.71828 is the base of natural logarithms, and the limit of (1 + 1/n)ⁿ as n grows without bound.",
  "The binomial theorem lets you expand (a + b)ⁿ using the numbers in Pascal's triangle as coefficients.",
  "In the normal distribution, about 68% of data lies within one standard deviation of the mean, 95% within two.",
  "Proof by induction works like dominoes: show the first case, then show each case forces the next.",
  "The quadratic formula's discriminant, b² − 4ac, tells you the number of real roots without solving.",
  "i, the imaginary unit, satisfies i² = −1 — it extends the real numbers to the complex plane.",
  "SUVAT equations describe motion under constant acceleration — the backbone of A-level mechanics.",
  "sin²θ + cos²θ = 1 for every angle θ — the Pythagorean identity, straight from the unit circle.",
  "A geometric series with |r| < 1 sums to a/(1 − r), even though it has infinitely many terms.",
  "ln(x) is the area under the curve y = 1/t from t = 1 to t = x.",
];

const ALEVEL_TF = [
  ["True or false: the derivative of eˣ is eˣ.", true, "True — eˣ is its own derivative."],
  ["True or false: ∫ 1/x dx = ln|x| + c.", true, "True — the modulus matters, so it works for negative x too."],
  ["True or false: sin(2x) = 2 sin x cos x.", true, "True — the double-angle identity for sine."],
  ["True or false: the derivative of ln x is 1/x.", true, "True — for x > 0."],
  ["True or false: cos(0) = 0.", false, "False — cos(0) = 1. It's sin(0) that is 0."],
  ["True or false: a function and its inverse are reflections of each other in the line y = x.", true, "True — that's the geometric meaning of an inverse."],
  ["True or false: if the discriminant b² − 4ac is negative, the quadratic has two real roots.", false, "False — a negative discriminant means no real roots (two complex ones)."],
  ["True or false: ∫ from a to a of f(x) dx = 0.", true, "True — zero width, zero area."],
  ["True or false: differentiating a polynomial lowers its degree by one.", true, "True — xⁿ becomes n·xⁿ⁻¹."],
  ["True or false: tan(90°) is undefined.", true, "True — cos(90°) = 0, and you can't divide by zero."],
  ["True or false: log(ab) = log a + log b.", true, "True — the product law of logarithms."],
  ["True or false: at a maximum point, the gradient of the curve is zero.", true, "True — it's a stationary point, so dy/dx = 0."],
  ["True or false: i² = 1.", false, "False — i² = −1. That's the whole point of the imaginary unit."],
  ["True or false: e is a rational number.", false, "False — e is irrational (and in fact transcendental)."],
  ["True or false: the sum of an infinite geometric series always exists.", false, "False — only when the common ratio satisfies |r| < 1."],
];

const ALEVEL_RECALL = [
  ["What is the derivative of sin x?", ["cos x", "cosx", "cos(x)"], "d/dx sin x = cos x.", 2],
  ["What is the derivative of cos x?", ["-sin x", "-sinx", "minus sin x", "negative sin x", "-sin(x)"], "d/dx cos x = −sin x.", 3],
  ["What is the exact value of sin 30°?", ["1/2", "0.5", "½"], "sin 30° = 1/2.", 2],
  ["What is the exact value of cos 60°?", ["1/2", "0.5", "½"], "cos 60° = 1/2.", 2],
  ["What is log base 10 of 1000?", ["3", "three"], "10³ = 1000, so log₁₀1000 = 3.", 2],
  ["What is the value of 0! (zero factorial)?", ["1", "one"], "0! = 1 by definition.", 2],
  ["At most how many real roots can a cubic have?", ["3", "three"], "A cubic has at most 3 real roots.", 2],
  ["What is the derivative of any constant?", ["0", "zero"], "A constant doesn't change, so its derivative is 0.", 1],
  ["What is the gradient of the line y = 3x + 2?", ["3", "three"], "In y = mx + c the gradient is m = 3.", 1],
  ["How many radians are there in a full circle?", ["2pi", "2π", "6.28", "6.28319", "two pi"], "A full turn is 2π radians.", 3],
  ["What is the exact value of tan 45°?", ["1", "one"], "tan 45° = 1.", 2],
  ["In the expansion of (a + b)ⁿ, which triangle gives the coefficients?", ["pascal", "pascals triangle", "pascal's triangle", "pascals"], "Pascal's triangle.", 3],
];

const ALEVEL_FACTORIES = [
  // ===== Breadth of A-level knowledge — obscurer answers sink deeper =====
  F("know", L("Name a method of integration", "e.g. substitution, by parts…", [
    [0, "substitution, by parts, integration by parts, u substitution"],
    [1, "partial fractions, reverse chain rule, trig identities, standard results"],
    [2, "trigonometric substitution, trig substitution, parametric, by inspection"],
    [3, "reduction formula, reduction formulae, weierstrass substitution, t substitution"],
    [4, "differentiation under the integral sign, contour integration, numerical integration"],
    [5, "feynman technique, residue theorem, risch algorithm"],
  ])),
  F("know", L("Name a rule or method of differentiation", "e.g. chain rule, product rule…", [
    [0, "power rule, chain rule, product rule, quotient rule"],
    [1, "implicit differentiation, first principles, parametric differentiation"],
    [2, "logarithmic differentiation, second derivative, differentiating from first principles"],
    [3, "leibniz rule, partial differentiation, total derivative"],
    [4, "faa di bruno, directional derivative"],
    [5, "frechet derivative, gateaux derivative"],
  ])),
  F("know", L("Name a trigonometric identity", "e.g. sin²+cos²=1, double angle…", [
    [0, "pythagorean identity, sin squared plus cos squared, double angle, tan is sin over cos"],
    [1, "compound angle, addition formula, sin2x, cos2x, reciprocal identities"],
    [2, "sec squared identity, cosec squared identity, half angle, r formula, harmonic form"],
    [3, "factor formulae, sum to product, product to sum, triple angle"],
    [4, "mollweide, prosthaphaeresis, weierstrass"],
    [5, "ptolemy, chebyshev identities"],
  ])),
  F("know", L("Name a type of sequence or series", "e.g. arithmetic, geometric…", [
    [0, "arithmetic, geometric, fibonacci"],
    [1, "quadratic sequence, harmonic, binomial series, convergent, divergent"],
    [2, "power series, maclaurin series, taylor series, telescoping"],
    [3, "p series, alternating series, geometric progression, recurrence relation"],
    [4, "fourier series, laurent series, dirichlet series"],
    [5, "grandi series, ramanujan summation, lacunary series"],
  ])),
  F("know", L("Name a named theorem or rule in A-level maths", "e.g. factor theorem, binomial theorem…", [
    [0, "pythagoras, factor theorem, binomial theorem, remainder theorem"],
    [1, "fundamental theorem of calculus, sine rule, cosine rule, quadratic formula"],
    [2, "de moivre, de moivres theorem, mean value theorem, chain rule, intermediate value theorem"],
    [3, "rolles theorem, rolle, taylors theorem, squeeze theorem, sandwich theorem"],
    [4, "lagrange, cauchy mean value theorem, fundamental theorem of algebra"],
    [5, "bolzano weierstrass, heine borel, stokes theorem"],
  ])),
  F("know", L("Name a statistical distribution", "e.g. binomial, normal…", [
    [0, "binomial, normal, uniform"],
    [1, "poisson, geometric, bernoulli"],
    [2, "exponential, continuous uniform, discrete uniform"],
    [3, "negative binomial, hypergeometric, gaussian"],
    [4, "chi squared, students t, t distribution, gamma distribution, beta distribution"],
    [5, "weibull, cauchy distribution, log normal, pareto distribution"],
  ])),
  F("know", L("Name a term used in mechanics", "e.g. velocity, force, friction…", [
    [0, "velocity, acceleration, force, speed, mass, weight"],
    [1, "momentum, friction, tension, gravity, displacement, reaction"],
    [2, "resultant, impulse, thrust, normal reaction, resolving, equilibrium"],
    [3, "coefficient of friction, moment, centre of mass, newtons laws, projectile"],
    [4, "angular velocity, couple, restitution, work energy principle"],
    [5, "hamiltonian, lagrangian, moment of inertia, simple harmonic motion"],
  ])),
  F("know", L("Name a type of function", "e.g. quadratic, exponential…", [
    [0, "linear, quadratic, cubic, exponential"],
    [1, "logarithmic, trigonometric, reciprocal, polynomial, modulus"],
    [2, "rational, piecewise, composite, inverse, even function, odd function"],
    [3, "hyperbolic, implicit, parametric, periodic, surjective, injective"],
    [4, "bijective, transcendental, step function, signum"],
    [5, "gamma function, zeta function, bessel function, dirac delta"],
  ])),
  F("know", L("Name a method of mathematical proof", "e.g. induction, contradiction…", [
    [0, "induction, contradiction, counter example"],
    [1, "deduction, exhaustion, direct proof, proof by induction"],
    [2, "proof by contradiction, proof by exhaustion, disproof by counter example"],
    [3, "strong induction, contrapositive, infinite descent"],
    [4, "diagonal argument, probabilistic method, combinatorial proof"],
    [5, "proof without words, forcing, pigeonhole principle"],
  ])),
  F("know", L("Name a feature you can find on the graph of a function", "e.g. asymptote, turning point…", [
    [0, "root, intercept, gradient, maximum, minimum, turning point"],
    [1, "asymptote, stationary point, y intercept, x intercept, vertex"],
    [2, "point of inflection, inflexion, axis of symmetry, local maximum, local minimum"],
    [3, "horizontal asymptote, vertical asymptote, oblique asymptote, saddle point"],
    [4, "cusp, discontinuity, removable discontinuity, critical point"],
    [5, "singularity, essential singularity, envelope"],
  ])),
  F("know", L("Name a measure used in statistics", "e.g. mean, standard deviation…", [
    [0, "mean, median, mode, range"],
    [1, "standard deviation, variance, quartile, interquartile range"],
    [2, "correlation, regression, outlier, percentile, skew"],
    [3, "covariance, product moment correlation coefficient, spearman, residual"],
    [4, "kurtosis, coefficient of variation, z score, confidence interval"],
    [5, "mahalanobis, heteroscedasticity, mean absolute deviation"],
  ])),
  // ===== Insight numbers — the clever answer is NOT the biggest one =====
  F("num", () => { const m = new Map([[2, 0], [4, 0], [8, 1], [16, 1], [32, 2], [64, 2], [128, 3], [256, 4], [512, 5], [1024, 5]]);
    return { text: "Name a power of 2", example: "2, 4, 8, 16… the bigger ones sink deeper", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const m = new Map([[1, 0], [2, 0], [6, 1], [24, 2], [120, 3], [720, 4], [5040, 5]]);
    return { text: "Name a factorial value (n! for some whole n)", example: "1, 2, 6, 24… (n! = n×(n−1)×…×1)", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const fib = [2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233]; const m = new Map(fib.map((v, i) => [v, Math.min(5, Math.floor(i / 2))]));
    return { text: "Name a term of the Fibonacci sequence (above 1)", example: "2, 3, 5, 8, 13… later terms go deeper", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { // perfect powers a^b (b≥2) up to 400
    const m = new Map();
    for (let a = 2; a <= 20; a++) for (let b = 2, v = a * a; v <= 400; b++, v = Math.pow(a, b)) { const e = Math.round(b); const tier = e === 2 ? (v <= 36 ? 1 : v <= 144 ? 2 : 3) : e === 3 ? 3 : 4; if (!m.has(v) || tier < m.get(v)) m.set(v, Math.max(1, tier)); }
    return { text: "Name a perfect power under 400 (a square, cube, …)", example: "4, 8, 9, 27, 64… higher powers sink deeper", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); return m.has(n) ? m.get(n) : -1; } }; }),
  F("num", () => { const primes = [101, 103, 107, 109, 113, 127, 131, 137, 139, 149, 151, 157, 163, 167, 173, 179, 181, 191, 193, 197, 199];
    const m = new Map(primes.map((p, i) => [p, Math.min(5, 1 + Math.floor(i / 4))]));
    return { text: "Name a prime number between 100 and 200", example: "101, 103, 107… the later ones go deeper", deep: deepFromMap(m),
      score(raw) { const n = numOf(raw); if (!isPrime(n) || n <= 100 || n >= 200) return -1; return m.has(n) ? m.get(n) : 5; } }; }),
  F("num", () => ({ text: "Make 60 — type a calculation that equals 60", example: "cleverer sums sink deeper: 3 × 4 × 5 beats 60 + 0",
    deep: `💡 A longer product (e.g. with × and several steps) sinks deeper than a plain sum`,
    score(raw) { const v = evalExpr(raw); if (v === null || Math.abs(v - 60) > 1e-9) return -1; const c = (String(raw).match(/[-+*/×÷]/g) || []).length; let t = c <= 1 ? 0 : c === 2 ? 2 : c === 3 ? 3 : c === 4 ? 4 : 5; if (/[*/×÷]/.test(String(raw))) t = Math.min(5, t + 1); return t; } })),
  // ===== One-shot facts — no second try =====
  F("fact", (rng) => { const [q, ans, reveal] = pick(rng, ALEVEL_TF);
    return { text: q, example: "Type true or false — one shot, so think it through", oneShot: true, reveal,
      score(raw) { const s = normA(raw); const t = s === "true" || s === "t" || s === "yes"; const f = s === "false" || s === "f" || s === "no"; if (!t && !f) return -2; return ((t && ans) || (f && !ans)) ? 2 : -1; } }; }),
  F("fact", (rng) => { const [q, ans, reveal, tier] = pick(rng, ALEVEL_RECALL);
    return { text: q, example: "One answer — there's no second try", oneShot: true, reveal,
      score(raw) { const s = normA(raw).replace(/[°\s]/g, ""); if (!s) return -1; return ans.some((a) => { const k = normA(a).replace(/[°\s]/g, ""); return k === s || (/^[a-z][a-z'-]*$/.test(k) && closeWord(normA(raw), normA(a))); }) ? tier : -1; } }; }),
  // ===== Drawn diagrams — read the picture, one guess =====
  F("img", (rng) => {
    const kinds = [[90, "π/2", 2], [180, "π", 2], [45, "π/4", 3], [60, "π/3", 3], [30, "π/6", 3], [120, "2π/3", 4], [135, "3π/4", 4], [270, "3π/2", 4]];
    const [deg, rad, tier] = pick(rng, kinds); const target = deg * Math.PI / 180;
    return { text: `This angle is ${deg}°. What is it in radians?`, example: "as a multiple of π — type “pi” for π, e.g. pi/2, 3pi/4", svg: svgAngle(deg), oneShot: true, tier,
      reveal: `${deg}° = ${rad} radians.`,
      score(raw) { const v = parseRadians(raw); return v !== null && Math.abs(v - target) < 1e-3 ? tier : -1; } }; }),
  F("img", (rng) => {
    const n = pick(rng, [5, 6, 7, 8, 9, 10, 12]); const sum = (n - 2) * 180;
    const tier = n <= 6 ? 1 : n <= 8 ? 2 : n <= 10 ? 3 : 4;
    return { text: "What do the interior angles of this polygon add up to? (degrees)", example: "use (n − 2) × 180", svg: svgPolygon(n), oneShot: true, tier,
      reveal: `${n} sides: (${n} − 2) × 180 = ${sum}°.`,
      score(raw) { return numOf(raw) === sum ? tier : -1; } }; }),
  F("img", (rng) => {
    const px = 1 + rint(rng, 5), py = 1 + rint(rng, 5); const g2 = gcdN(px, py); const grad = py / px;
    const tier = py % px === 0 ? 1 : (px === g2 || py === g2) ? 3 : 2;
    const frac = `${py / g2}/${px / g2}`;
    return { text: "A line through the origin passes through this point. What is its gradient?", example: "rise ÷ run — a whole number, fraction (a/b) or decimal", svg: svgGridPoint(px, py), oneShot: true, tier,
      reveal: `Gradient = ${py} ÷ ${px} = ${frac === `${py}/${px}` && py % px === 0 ? py / px : frac}.`,
      score(raw) { const s = String(raw).trim().replace(/\s/g, ""); const mm = s.match(/^(-?\d+)\/(-?\d+)$/); if (mm && +mm[2] !== 0 && Math.abs(+mm[1] / +mm[2] - grad) < 1e-9) return tier; const n = numOf(raw); return Number.isFinite(n) && Math.abs(n - grad) < 1e-9 ? tier : -1; } }; }),
];

// Days-based A-level theme of the day (offset so it doesn't track the KS3 one).
const ALEVEL_THEMES = [
  "methods of integration", "differentiation rules", "trigonometric identities",
  "types of sequence and series", "named theorems in maths", "statistical distributions",
  "terms used in mechanics", "types of function", "methods of mathematical proof",
  "conic sections", "properties of logarithms", "features of a graph",
  "transformations of graphs", "types of stationary point", "famous mathematical constants",
  "terms used in calculus", "hypothesis testing terms", "measures of spread",
  "types of correlation", "standard integrals", "standard derivatives", "exact trig values",
  "parts of a vector", "famous mathematicians", "radian measure", "binomial expansion terms",
  "complex number terms", "the Greek alphabet in maths", "types of matrix", "kinematics terms",
];
const alevelThemeForDay = () => ALEVEL_THEMES[dayNumber() % ALEVEL_THEMES.length];

/* ---------- the two configured games ---------- */
const DEEPDIVE_CFG = {
  panelSel: ".deepdive-panel", storeKey: "deepdive", board: "ks3", cloudStats: true,
  factories: FACTORIES, facts: FACTS, themeForDay, aiPrefix: "",
  eyebrow: "Maths · Krillion-style", title: "Deep Dive",
  lede: "Seven maths prompts, 25 seconds each — numbers, shapes, famous names, true-or-false facts and drawn diagrams. Every right answer scores, but the rarer and cleverer it is, the deeper you sink. Chain good answers together for a multiplier that takes you past the trench floor. How far down can you get?",
  boardTitle: "Deepest dives", shareName: "Deep Dive", shareUrl: "spindecks.app/deep-dive",
};
const ALEVEL_CFG = {
  panelSel: ".aleveldive-panel", storeKey: "alevelDive", board: "alevel", cloudStats: false,
  factories: ALEVEL_FACTORIES, facts: ALEVEL_FACTS, themeForDay: alevelThemeForDay, aiPrefix: "A-level ",
  eyebrow: "A-level Maths · Krillion-style", title: "A-level Maths Krillion",
  lede: "Seven A-level maths prompts, 25 seconds each — calculus, trig identities, logs, series, proof, mechanics and statistics. Every correct answer scores, but the rarer and cleverer it is, the deeper you sink. Chain answers for a multiplier that takes you past the trench floor. How deep can you go?",
  boardTitle: "Deepest A-level dives", shareName: "A-level Maths Krillion", shareUrl: "spindecks.app/a-level-maths-krillion",
};

// Exposed for unit tests.
export const AL_TEST = { ALEVEL_FACTORIES, ALEVEL_THEMES, ALEVEL_TF, ALEVEL_RECALL, parseRadians, alevelThemeForDay };

export function initDeepDive(root) { createDive(root, DEEPDIVE_CFG); }
export function initALevelDive(root) { createDive(root, ALEVEL_CFG); }
