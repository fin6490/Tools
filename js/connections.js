// connections.js — Maths Connections: a daily grouping puzzle. Sixteen tiles hide
// four groups of four; four mistakes allowed. From 28 December 2026 the daily is
// a hand-made grid from connbank.js, one a day, the same for everyone: maths
// words, numbers in disguise, general knowledge and pop culture. Earlier days
// (and practice, once the hand-made ones run out) come from the generators below,
// correct by construction: every tile fits exactly ONE of the four categories.
// Zero deps; spoiler-free shareable result grid. Resumes mid-puzzle.
import { el, escapeHtml } from "./quizkit.js?v=20261227h";
import { getState, save } from "./storage.js?v=20261227h";
import * as sound from "./sound.js?v=20261227h";
import { seaMat, mood } from "./playmat.js?v=20261227h";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261227h";
import { renderNextUp, markDailyDone, lobbyHero } from "./dailies.js?v=20261227h";
import { lobbyStatus, lobbyNext, lobbyLinks, howLink, lobbyStats } from "./lobby.js?v=20261227h";
import { track, shareLink } from "./track.js?v=20261227h";
import { ico } from "./art.js?v=20261227h";
import { GRIDS, SPARES, SPECIAL } from "./connbank.js?v=20261227h";

// Points for a finished puzzle: 1000 for solving, +200 for a flawless run,
// −120 per mistake, −100 for the clue, and a small time penalty (−1 per 2s,
// capped). A failed puzzle still scores for groups found, always below any solve.
function scoreConn(won, mistakes, secs, groupsFound, clue) {
  if (!won) return groupsFound * 60;
  const s = 1000 + (mistakes === 0 ? 200 : 0) - mistakes * 120 - (clue ? 100 : 0) - Math.min(400, Math.floor((secs || 0) / 2));
  return Math.max(200, s);
}

/* ---------- maths helpers (membership tests) ---------- */
const isPrime = (n) => { if (!Number.isInteger(n) || n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const isSquare = (n) => Number.isInteger(n) && n > 0 && Number.isInteger(Math.sqrt(n));
const isCube = (n) => { if (!Number.isInteger(n) || n < 1) return false; const c = Math.round(Math.cbrt(n)); return c * c * c === n; };
const isPow2 = (n) => Number.isInteger(n) && n > 1 && (n & (n - 1)) === 0;
const FIBSET = new Set([2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233]);
const isFib = (n) => FIBSET.has(n);
const isTri = (n) => { if (!Number.isInteger(n) || n < 1) return false; const k = Math.round((Math.sqrt(8 * n + 1) - 1) / 2); return k * (k + 1) / 2 === n; };
const digitSum = (n) => String(Math.abs(n)).split("").reduce((a, d) => a + (+d), 0);
const factorCount = (n) => { if (!Number.isInteger(n) || n < 1) return 0; let c = 0; for (let i = 1; i * i <= n; i++) { if (n % i === 0) { c += (i === n / i) ? 1 : 2; } } return c; };

/* ---------- seeded RNG (shared daily) ---------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rint = (rng, n) => Math.floor(rng() * n);
function shuffleR(rng, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rint(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const dateSeed = () => { const d = new Date(); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
// Puzzle number: days since 2026-01-01, so the title reads "#1, #2…".
const dayNumber = () => Math.max(1, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1);

/* ---------- category libraries ----------
   Each: { id, label, diff (0 easy .. 3 hard), pool, test(n) }. Members are chosen
   from `pool` but filtered so none satisfies another chosen category's `test`,
   which guarantees a unique correct grouping. */
const NUM_CATS = [
  { id: "square", label: "Square numbers", diff: 1, pool: [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144], test: isSquare },
  { id: "cube", label: "Cube numbers", diff: 2, pool: [8, 27, 64, 125, 216], test: isCube },
  { id: "prime", label: "Prime numbers", diff: 1, pool: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97], test: isPrime },
  { id: "fib", label: "Fibonacci numbers", diff: 2, pool: [2, 3, 5, 8, 13, 21, 34, 55, 89, 144], test: isFib },
  { id: "tri", label: "Triangular numbers", diff: 2, pool: [3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78, 91], test: isTri },
  { id: "pow2", label: "Powers of 2", diff: 1, pool: [2, 4, 8, 16, 32, 64, 128, 256], test: isPow2 },
  { id: "m3", label: "Multiples of 3", diff: 0, pool: [3, 6, 9, 12, 15, 18, 24, 30, 33, 39, 42, 48, 51, 57, 60], test: (n) => n % 3 === 0 },
  { id: "m4", label: "Multiples of 4", diff: 0, pool: [4, 8, 12, 20, 24, 28, 32, 40, 44, 52, 56, 60], test: (n) => n % 4 === 0 },
  { id: "m5", label: "Multiples of 5", diff: 0, pool: [5, 10, 15, 20, 30, 35, 40, 55, 65, 70, 85, 95], test: (n) => n % 5 === 0 },
  { id: "m7", label: "Multiples of 7", diff: 1, pool: [7, 14, 28, 35, 42, 56, 63, 70, 77, 84, 91, 98], test: (n) => n % 7 === 0 },
  { id: "m9", label: "Multiples of 9", diff: 1, pool: [9, 18, 27, 45, 54, 63, 72, 90, 99, 108], test: (n) => n % 9 === 0 },
  { id: "m10", label: "Multiples of 10", diff: 0, pool: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], test: (n) => n % 10 === 0 },
  { id: "digsum9", label: "Digits add up to 9", diff: 3, pool: [18, 27, 36, 45, 54, 63, 72, 81, 90, 108, 117, 126, 135], test: (n) => digitSum(n) === 9 },
  { id: "threefac", label: "Exactly three factors", diff: 3, pool: [4, 9, 25, 49, 121, 169], test: (n) => factorCount(n) === 3 },
];
const CONCEPT_CATS = [
  { id: "triangle", label: "Types of triangle", diff: 1, pool: ["Equilateral", "Isosceles", "Scalene", "Right-angled"] },
  { id: "quad", label: "Quadrilaterals", diff: 1, pool: ["Rectangle", "Rhombus", "Trapezium", "Kite", "Parallelogram", "Square"] },
  { id: "solid", label: "3D solids", diff: 1, pool: ["Sphere", "Cone", "Cylinder", "Prism", "Pyramid", "Cuboid", "Tetrahedron"] },
  { id: "greek", label: "Greek letters", diff: 2, pool: ["Alpha", "Beta", "Gamma", "Theta", "Sigma", "Delta", "Lambda", "Omega"] },
  { id: "angle", label: "Types of angle", diff: 1, pool: ["Acute", "Obtuse", "Reflex", "Straight"] },
  { id: "branch", label: "Branches of maths", diff: 2, pool: ["Algebra", "Geometry", "Calculus", "Statistics", "Trigonometry"] },
  { id: "average", label: "Averages & spread", diff: 2, pool: ["Mean", "Median", "Mode", "Range"] },
  { id: "prefix", label: "Metric prefixes", diff: 3, pool: ["Kilo", "Centi", "Milli", "Mega", "Deci", "Giga", "Nano"] },
  { id: "op", label: "The four operations", diff: 0, pool: ["Add", "Subtract", "Multiply", "Divide"] },
  { id: "polygon", label: "Polygons", diff: 2, pool: ["Pentagon", "Hexagon", "Heptagon", "Octagon", "Nonagon", "Decagon"] },
];
// Give concept categories a membership test (word is in the pool) so the same
// exclusion machinery guarantees disjoint groups.
for (const c of CONCEPT_CATS) { const set = new Set(c.pool.map((w) => w.toLowerCase())); c.test = (v) => typeof v === "string" && set.has(v.toLowerCase()); }

const COLORS = ["yellow", "green", "blue", "purple"];

// Long single words get a soft hyphen at a sensible point so narrow phone
// tiles break "Trigono-metry" rather than "Trigonometr-y".
const SPLITS = { trigonometry: 7, circumference: 6, parallelogram: 9, equilateral: 4, tetrahedron: 5, millilitre: 5, centimetre: 5, centilitre: 5,
  millimetre: 5, kilometre: 4, millennium: 6, enlargement: 7, translation: 5, reflection: 6, probability: 5, statistics: 6, archimedes: 5,
  pythagoras: 5, isosceles: 4, dodecagon: 6, cotangent: 2, cosecant: 2, altogether: 4, impossible: 5, difference: 6, milligram: 5,
  kilogram: 4, fortnight: 4, pictogram: 5, histogram: 5, rectangle: 4, trapezium: 5, geometry: 3, quotient: 4,
  thoroughbred: 8, comeuppance: 4, retribution: 5, concentrate: 6, strawberry: 5, knackered: 5, undercover: 5, musketeers: 6, codswallop: 4,
  poppycock: 5, blackbirds: 5, doughnuts: 5, pickleball: 6, taskmaster: 4, celebrated: 4, marvellous: 6, triceratops: 4 };
const tileHtml = (text) => escapeHtml(text).split(" ").map((w) => {
  if (w.length < 9 || /[&;]/.test(w)) return w;
  const at = SPLITS[w.toLowerCase()] || Math.ceil(w.length / 2);
  return w.slice(0, at) + "&shy;" + w.slice(at);
}).join(" ");
// Shrink each tile's text until its longest word fits on one line (tiles wrap
// between words). Below 10px it stops shrinking and the soft hyphen takes over.
const fitMemo = new Map();
let ruler = null;
function fitTiles(board) {
  const tiles = [...board.children];
  if (!tiles.length || !tiles[0].clientWidth) return;
  const cs = getComputedStyle(tiles[0]), w = tiles[0].clientWidth - 8, base = parseFloat(cs.fontSize);
  ruler = ruler || document.createElement("canvas").getContext("2d");
  ruler.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
  const sizes = tiles.map((b) => {
    const text = b.textContent.replace(/\u00AD/g, ""), key = w + base + text;
    if (!fitMemo.has(key)) {
      const words = text.split(/ |(?<=-)/), em = Math.max(...words.map((x) => ruler.measureText(x).width)) / 100;
      const fits = w / em, at = fits >= 10 ? Math.min(base, fits) : Math.min(base, 12);
      fitMemo.set(key, words.length > 2 ? Math.min(at, base * .86) : at);
    }
    return fitMemo.get(key);
  });
  tiles.forEach((b, i) => { b.style.fontSize = sizes[i].toFixed(1) + "px"; });
}
// A found group's tiles; the part the link is about ("w*eight*") stands out.
const groupHtml = (g) => (g.show || g.members).map((t) => escapeHtml(t).replace(/\*(.+?)\*/g, "<u>$1</u>")).join(" · ");

// Build a solvable 4×4 puzzle for a seed. Returns { groups:[{label,color,members[]}],
// tiles:[{text,group}], concept }, or null if generation failed (caller retries).
function buildPuzzle(seed) {
  const rng = mulberry32(seed >>> 0);
  const concept = (seed % 3 === 0);
  const lib = concept ? CONCEPT_CATS : NUM_CATS;
  for (let attempt = 0; attempt < 400; attempt++) {
    const chosen = shuffleR(rng, lib).slice(0, 4);
    const groups = [];
    let ok = true;
    for (const cat of chosen) {
      const others = chosen.filter((c) => c !== cat);
      const members = shuffleR(rng, cat.pool).filter((v) => !others.some((o) => o.test(v))).slice(0, 4);
      if (members.length < 4) { ok = false; break; }
      groups.push({ cat, members });
    }
    if (!ok) continue;
    const all = groups.flatMap((g) => g.members.map((m) => ({ m, cat: g.cat })));
    if (new Set(all.map((a) => String(a.m))).size !== 16) continue;           // no duplicate tiles
    if (!all.every(({ m }) => chosen.filter((c) => c.test(m)).length === 1)) continue; // unique membership
    groups.sort((a, b) => a.cat.diff - b.cat.diff || (rng() - 0.5));
    const out = groups.map((g, i) => ({ id: g.cat.id, label: g.cat.label, color: COLORS[i], members: g.members.map(String) }));
    const tiles = shuffleR(rng, out.flatMap((g, gi) => g.members.map((t) => ({ text: t, group: gi }))));
    return { seed, concept, groups: out, tiles };
  }
  return null;
}
/* ================= Generation 2 =================
   Daily seeds from GEN2_FROM (and every practice puzzle) use a much bigger bank:
   more number families, equal-value groups that mix fractions, decimals,
   percentages, powers and roots ("2⁴", "40%", "6/15"), algebra groups that
   simplify to the same expression ("3x − x", "4x ÷ 2"), and far more maths
   vocabulary. Older daily seeds keep generation 1 so a puzzle someone is
   halfway through still regenerates identically.

   Every tile is an item { t: text, v?: value, f?: fn(x), w?: word }. Every
   category test is run against every item, so a tile can only fit ONE chosen
   group: "√64" is never offered as "worth 8" when cube numbers are also on the
   board (8 is a cube), and "Tangent" is never a circle part when trig
   functions are in play. */
const GEN2_FROM = 20261221;
const N = (n) => ({ t: String(n), v: n });
const isFib2 = (n) => n === 1 || FIBSET.has(n);
const isPal = (n) => n >= 10 && String(n) === String(n).split("").reverse().join("");
const isPow = (b) => (n) => { if (!Number.isInteger(n) || n <= 1) return false; while (n % b === 0) n /= b; return n === 1; };
const FACTS = new Set([1, 2, 6, 24, 120, 720]);
const PERFECT = new Set([6, 28, 496, 8128]);
const intCat = (id, label, diff, pool, pred) => ({ id, label, diff, pool: pool.map(N),
  test: (it) => typeof it.v === "number" && Number.isInteger(it.v) && it.v > 0 && pred(it.v) });
const mult = (k, diff, pool) => ({ ...intCat("m" + k, "Multiples of " + k, diff, pool, (n) => n % k === 0), kind: "mult" });
const facs = (k, diff, pool) => ({ ...intCat("f" + k, "Factors of " + k, diff, pool, (n) => k % n === 0), kind: "fac" });
// At most this many categories of one kind per grid (three "Multiples of…" is dull).
const KIND_MAX = { mult: 2, fac: 1 };
const NUM2 = [
  intCat("square", "Square numbers", 1, [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196], isSquare),
  intCat("cube", "Cube numbers", 2, [8, 27, 64, 125, 216, 343], isCube),
  intCat("prime", "Prime numbers", 1, [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113], isPrime),
  intCat("fib", "Fibonacci numbers", 2, [2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233], isFib2),
  intCat("tri", "Triangular numbers", 2, [3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78, 91, 105, 120], isTri),
  intCat("pow2", "Powers of 2", 1, [2, 4, 8, 16, 32, 64, 128, 256, 512], isPow(2)),
  intCat("pow3", "Powers of 3", 2, [3, 9, 27, 81, 243, 729], isPow(3)),
  intCat("pow10", "Powers of 10", 1, [10, 100, 1000, 10000], isPow(10)),
  mult(3, 0, [3, 6, 9, 12, 15, 18, 24, 30, 33, 39, 42, 48, 51, 57, 60, 69, 75, 87]),
  mult(4, 0, [4, 8, 12, 20, 24, 28, 32, 40, 44, 52, 56, 60, 68, 76, 92]),
  mult(5, 0, [5, 10, 15, 20, 30, 35, 40, 55, 65, 70, 85, 95, 115, 135]),
  mult(6, 1, [6, 12, 18, 24, 30, 36, 42, 48, 54, 66, 72, 78, 84, 96, 102]),
  mult(7, 1, [7, 14, 28, 35, 42, 56, 63, 70, 77, 84, 91, 98, 105, 119]),
  mult(8, 1, [8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88, 96, 104, 112]),
  mult(9, 1, [9, 18, 27, 45, 54, 63, 72, 90, 99, 108, 117, 126]),
  mult(11, 1, [11, 22, 33, 44, 55, 66, 77, 88, 99, 121, 132, 143]),
  mult(12, 1, [12, 24, 36, 48, 60, 72, 84, 96, 108, 120, 132, 144]),
  mult(13, 2, [13, 26, 39, 52, 65, 78, 91, 104, 117, 130, 143, 169]),
  facs(24, 1, [2, 3, 4, 6, 8, 12, 24]),
  facs(36, 1, [2, 3, 4, 6, 9, 12, 18, 36]),
  facs(60, 2, [2, 3, 4, 5, 6, 10, 12, 15, 20, 30, 60]),
  facs(100, 1, [2, 4, 5, 10, 20, 25, 50, 100]),
  intCat("pal", "Palindromes (2+ digits)", 1, [11, 22, 33, 44, 55, 66, 77, 88, 99, 101, 111, 121, 131, 141, 151, 161, 171, 181, 191], isPal),
  intCat("end7", "Numbers ending in 7", 0, [7, 17, 27, 37, 47, 57, 67, 77, 87, 97, 107, 117, 127], (n) => n % 10 === 7),
  intCat("digsum9", "Digits add up to 9", 3, [18, 27, 36, 45, 54, 63, 72, 81, 90, 108, 117, 126, 135], (n) => digitSum(n) === 9),
  intCat("digsum10", "Digits add up to 10", 3, [19, 28, 37, 46, 55, 64, 73, 82, 91, 109, 118, 127, 136, 145], (n) => digitSum(n) === 10),
  intCat("sqp1", "One more than a square", 3, [2, 5, 10, 17, 26, 37, 50, 65, 82, 101, 122, 145, 170], (n) => isSquare(n - 1)),
  intCat("sqm1", "One less than a square", 3, [3, 8, 15, 24, 35, 48, 63, 80, 99, 120, 143, 168], (n) => isSquare(n + 1)),
  intCat("threefac", "Exactly three factors", 3, [4, 9, 25, 49, 121, 169], (n) => factorCount(n) === 3),
  intCat("fourfac", "Exactly four factors", 3, [6, 8, 10, 14, 15, 21, 22, 26, 27, 33, 34, 35, 38, 39, 46, 51, 55, 57, 58, 62, 65, 69, 74, 77, 85, 86, 87, 91, 93, 94, 95], (n) => factorCount(n) === 4),
  intCat("fact", "Factorials", 3, [2, 6, 24, 120, 720], (n) => FACTS.has(n)),
  intCat("perfect", "Perfect numbers", 3, [6, 28, 496, 8128], (n) => PERFECT.has(n)),
];
// Equal-value groups. Values are computed by the JS itself (no string eval).
// Their tests also see plain number tiles, so "16" and "2⁴" can't be split.
const valCat = (id, label, diff, target, items) => ({ id, label, diff, cluster: Number.isInteger(target) ? "int" : "frac",
  pool: items.map(([t, v]) => ({ t, v })), test: (it) => typeof it.v === "number" && Math.abs(it.v - target) < 1e-9 });
const VAL2 = [
  valCat("v_half", "Worth ½", 0, 0.5, [["0.5", 0.5], ["50%", 50 / 100], ["2/4", 2 / 4], ["5/10", 5 / 10], ["3/6", 3 / 6], ["2⁻¹", 2 ** -1], ["√0.25", Math.sqrt(0.25)]]),
  valCat("v_q", "Worth ¼", 1, 0.25, [["0.25", 0.25], ["25%", 25 / 100], ["2/8", 2 / 8], ["3/12", 3 / 12], ["0.5²", 0.5 ** 2], ["½ × ½", 0.5 * 0.5], ["4⁻¹", 4 ** -1]]),
  valCat("v_3q", "Worth ¾", 1, 0.75, [["0.75", 0.75], ["75%", 75 / 100], ["6/8", 6 / 8], ["9/12", 9 / 12], ["1 − ¼", 1 - 0.25], ["15/20", 15 / 20]]),
  valCat("v_5th", "Worth ⅕", 1, 0.2, [["0.2", 0.2], ["20%", 20 / 100], ["2/10", 2 / 10], ["4/20", 4 / 20], ["5⁻¹", 5 ** -1], ["3/15", 3 / 15]]),
  valCat("v_25th", "Worth ⅖", 2, 0.4, [["0.4", 0.4], ["40%", 40 / 100], ["4/10", 4 / 10], ["6/15", 6 / 15], ["8/20", 8 / 20], ["2/5", 2 / 5]]),
  valCat("v_10th", "Worth 1/10", 1, 0.1, [["0.1", 0.1], ["10%", 10 / 100], ["10⁻¹", 10 ** -1], ["3/30", 3 / 30], ["5/50", 5 / 50], ["0.5 ÷ 5", 0.5 / 5]]),
  valCat("v_20th", "Worth 1/20", 3, 0.05, [["0.05", 0.05], ["5%", 5 / 100], ["5/100", 5 / 100], ["2/40", 2 / 40], ["1/20", 1 / 20]]),
  valCat("v_25", "Worth 1/25", 3, 0.04, [["0.04", 0.04], ["4%", 4 / 100], ["4/100", 4 / 100], ["2/50", 2 / 50], ["0.2²", 0.2 ** 2], ["5⁻²", 5 ** -2]]),
  valCat("v_8th", "Worth ⅛", 2, 0.125, [["0.125", 0.125], ["12.5%", 12.5 / 100], ["2⁻³", 2 ** -3], ["0.5³", 0.5 ** 3], ["3/24", 3 / 24], ["2/16", 2 / 16]]),
  valCat("v_3rd", "Worth ⅓", 2, 1 / 3, [["2/6", 2 / 6], ["5/15", 5 / 15], ["4/12", 4 / 12], ["33⅓%", (100 / 3) / 100], ["0.333…", 1 / 3], ["9/27", 9 / 27]]),
  valCat("v_100th", "Worth 1/100", 3, 0.01, [["0.01", 0.01], ["1%", 1 / 100], ["10⁻²", 10 ** -2], ["0.1²", 0.1 ** 2], ["1/100", 1 / 100]]),
  valCat("v_one", "Worth 1", 1, 1, [["100%", 100 / 100], ["7/7", 7 / 7], ["5⁰", 5 ** 0], ["√1", Math.sqrt(1)], ["2 × ½", 2 * 0.5], ["0.25 × 4", 0.25 * 4]]),
  valCat("v_1h", "Worth 1½", 2, 1.5, [["1.5", 1.5], ["150%", 150 / 100], ["3/2", 3 / 2], ["6/4", 6 / 4], ["9/6", 9 / 6], ["0.75 × 2", 0.75 * 2]]),
  valCat("v8", "Worth 8", 1, 8, [["2³", 2 ** 3], ["∛512", Math.round(Math.cbrt(512))], ["√64", Math.sqrt(64)], ["64 ÷ 8", 64 / 8], ["0.5 × 16", 0.5 * 16], ["32 ÷ 4", 32 / 4]]),
  valCat("v9", "Worth 9", 1, 9, [["3²", 3 ** 2], ["√81", Math.sqrt(81)], ["∛729", Math.round(Math.cbrt(729))], ["27 ÷ 3", 27 / 3], ["4.5 × 2", 4.5 * 2], ["0.9 × 10", 9]]),
  valCat("v12", "Worth 12", 0, 12, [["3 × 4", 3 * 4], ["√144", Math.sqrt(144)], ["36 ÷ 3", 36 / 3], ["25% of 48", 0.25 * 48], ["2 × 6", 2 * 6], ["1.2 × 10", 12]]),
  valCat("v16", "Worth 16", 1, 16, [["2⁴", 2 ** 4], ["4²", 4 ** 2], ["√256", Math.sqrt(256)], ["64 ÷ 4", 64 / 4], ["0.5 × 32", 0.5 * 32], ["8 × 2", 8 * 2]]),
  valCat("v25", "Worth 25", 1, 25, [["5²", 5 ** 2], ["√625", Math.sqrt(625)], ["100 ÷ 4", 100 / 4], ["0.25 × 100", 0.25 * 100], ["50% of 50", 0.5 * 50]]),
  valCat("v27", "Worth 27", 2, 27, [["3³", 3 ** 3], ["√729", Math.sqrt(729)], ["81 ÷ 3", 81 / 3], ["9 × 3", 9 * 3], ["13.5 × 2", 13.5 * 2]]),
  valCat("v32", "Worth 32", 2, 32, [["2⁵", 2 ** 5], ["64 ÷ 2", 64 / 2], ["√1024", Math.sqrt(1024)], ["4 × 8", 4 * 8], ["0.5 × 64", 0.5 * 64]]),
  valCat("v36", "Worth 36", 1, 36, [["6²", 6 ** 2], ["√1296", Math.sqrt(1296)], ["9 × 4", 9 * 4], ["72 ÷ 2", 72 / 2], ["25% of 144", 0.25 * 144], ["3 × 12", 3 * 12]]),
  valCat("v64", "Worth 64", 2, 64, [["2⁶", 2 ** 6], ["4³", 4 ** 3], ["8²", 8 ** 2], ["√4096", Math.sqrt(4096)], ["128 ÷ 2", 128 / 2]]),
  valCat("v81", "Worth 81", 2, 81, [["3⁴", 3 ** 4], ["9²", 9 ** 2], ["√6561", Math.sqrt(6561)], ["27 × 3", 27 * 3], ["162 ÷ 2", 162 / 2]]),
  valCat("v100", "Worth 100", 1, 100, [["10²", 10 ** 2], ["√10000", Math.sqrt(10000)], ["4 × 25", 4 * 25], ["1000 ÷ 10", 1000 / 10], ["50% of 200", 0.5 * 200]]),
];
// Algebra groups: expressions that simplify to the same thing. Equivalence is
// checked numerically at several x values, so "x + x" (2x) and "x × x" (x²)
// can never be confused by the checker — only by the player.
const XS = [2, 3, 5, -1, 0.5, 7];
const algCat = (id, label, diff, target, items) => ({ id, label, diff,
  pool: items.map(([t, f]) => ({ t, f })), test: (it) => typeof it.f === "function" && XS.every((x) => Math.abs(it.f(x) - target(x)) < 1e-9) });
const ALG2 = [
  algCat("a2x", "Simplifies to 2x", 0, (x) => 2 * x, [["x + x", (x) => x + x], ["4x ÷ 2", (x) => 4 * x / 2], ["3x − x", (x) => 3 * x - x], ["2 × x", (x) => 2 * x], ["6x ÷ 3", (x) => 6 * x / 3], ["5x − 3x", (x) => 5 * x - 3 * x]]),
  algCat("a3x", "Simplifies to 3x", 1, (x) => 3 * x, [["x + x + x", (x) => x + x + x], ["6x ÷ 2", (x) => 6 * x / 2], ["5x − 2x", (x) => 5 * x - 2 * x], ["x + 2x", (x) => x + 2 * x], ["9x ÷ 3", (x) => 9 * x / 3], ["4x − x", (x) => 4 * x - x]]),
  algCat("a4x", "Simplifies to 4x", 1, (x) => 4 * x, [["2x + 2x", (x) => 4 * x], ["x + 3x", (x) => x + 3 * x], ["8x ÷ 2", (x) => 8 * x / 2], ["2(2x)", (x) => 2 * (2 * x)], ["7x − 3x", (x) => 7 * x - 3 * x], ["12x ÷ 3", (x) => 12 * x / 3]]),
  algCat("ax2", "Simplifies to x²", 1, (x) => x * x, [["x × x", (x) => x * x], ["x³ ÷ x", (x) => x ** 3 / x], ["x⁴ ÷ x²", (x) => x ** 4 / x ** 2], ["(−x)²", (x) => (-x) ** 2], ["x⁵ ÷ x³", (x) => x ** 5 / x ** 3]]),
  algCat("ax3", "Simplifies to x³", 2, (x) => x ** 3, [["x × x × x", (x) => x * x * x], ["x² × x", (x) => x * x * x], ["x⁵ ÷ x²", (x) => x ** 5 / x ** 2], ["x⁶ ÷ x³", (x) => x ** 6 / x ** 3], ["x⁴ ÷ x", (x) => x ** 4 / x]]),
  algCat("a2x2", "Simplifies to 2x²", 3, (x) => 2 * x * x, [["x² + x²", (x) => 2 * x * x], ["2 × x²", (x) => 2 * x * x], ["4x² ÷ 2", (x) => 4 * x * x / 2], ["2x × x", (x) => 2 * x * x], ["(2x)² ÷ 2", (x) => (2 * x) ** 2 / 2], ["3x² − x²", (x) => 2 * x * x]]),
  algCat("a4x2", "Simplifies to 4x²", 3, (x) => 4 * x * x, [["(2x)²", (x) => (2 * x) ** 2], ["2x × 2x", (x) => 4 * x * x], ["x² + 3x²", (x) => 4 * x * x], ["8x² ÷ 2", (x) => 8 * x * x / 2], ["4 × x²", (x) => 4 * x * x]]),
  algCat("axp2", "Simplifies to x + 2", 0, (x) => x + 2, [["2 + x", (x) => 2 + x], ["x + 1 + 1", (x) => x + 2], ["3 + x − 1", (x) => 3 + x - 1], ["(2x + 4) ÷ 2", (x) => (2 * x + 4) / 2], ["x + 5 − 3", (x) => x + 5 - 3]]),
  algCat("axm2", "Simplifies to x − 2", 1, (x) => x - 2, [["−2 + x", (x) => -2 + x], ["x − 1 − 1", (x) => x - 2], ["3x − 2 − 2x", (x) => 3 * x - 2 - 2 * x], ["x + 3 − 5", (x) => x + 3 - 5], ["(2x − 4) ÷ 2", (x) => (2 * x - 4) / 2]]),
  algCat("a2xp2", "Simplifies to 2x + 2", 2, (x) => 2 * x + 2, [["2(x + 1)", (x) => 2 * (x + 1)], ["x + x + 2", (x) => 2 * x + 2], ["4x + 2 − 2x", (x) => 4 * x + 2 - 2 * x], ["2 + 2x", (x) => 2 + 2 * x], ["(4x + 4) ÷ 2", (x) => (4 * x + 4) / 2]]),
  algCat("ahalf", "Simplifies to ½x", 1, (x) => x / 2, [["x ÷ 2", (x) => x / 2], ["0.5x", (x) => 0.5 * x], ["2x ÷ 4", (x) => 2 * x / 4], ["3x ÷ 6", (x) => 3 * x / 6], ["x − 0.5x", (x) => x - 0.5 * x]]),
  algCat("ax2p2x", "Equivalent to x² + 2x", 3, (x) => x * x + 2 * x, [["x(x + 2)", (x) => x * (x + 2)], ["x² + x + x", (x) => x * x + 2 * x], ["(x + 1)² − 1", (x) => (x + 1) ** 2 - 1], ["2x + x²", (x) => 2 * x + x * x]]),
  algCat("ax2m1", "Equivalent to x² − 1", 3, (x) => x * x - 1, [["(x + 1)(x − 1)", (x) => (x + 1) * (x - 1)], ["(x − 1)(x + 1)", (x) => (x - 1) * (x + 1)], ["x × x − 1", (x) => x * x - 1], ["x² − 2 + 1", (x) => x * x - 1]]),
];
// Vocabulary. A word listed in two pools (Tangent, Deca, Acute…) is simply
// excluded whenever both categories are chosen.
// `also` words count for the test but are never dealt as members (so "Add"
// can't sit in "Words meaning add", yet still can't be split from it).
const wordCat = (id, label, diff, pool, re, also = []) => {
  const set = new Set([...pool, ...also].map((w) => w.toLowerCase()));
  return { id, label, diff, pool: pool.map((w) => ({ t: w, w: true })),
    test: (it) => it.w === true && (re ? re.test(it.t) : set.has(it.t.toLowerCase())) };
};
const CONCEPT2 = [
  wordCat("triangle", "Types of triangle", 1, ["Equilateral", "Isosceles", "Scalene", "Right-angled", "Acute", "Obtuse"]),
  wordCat("quad", "Quadrilaterals", 1, ["Rectangle", "Rhombus", "Trapezium", "Kite", "Parallelogram", "Square", "Oblong"]),
  wordCat("solid", "3D solids", 1, ["Sphere", "Cone", "Cylinder", "Prism", "Pyramid", "Cuboid", "Tetrahedron", "Cube"]),
  wordCat("polygon", "Polygons with 5+ sides", 2, ["Pentagon", "Hexagon", "Heptagon", "Octagon", "Nonagon", "Decagon", "Dodecagon"]),
  wordCat("angle", "Types of angle", 1, ["Acute", "Obtuse", "Reflex", "Straight", "Right"]),
  wordCat("circle", "Parts of a circle", 1, ["Radius", "Diameter", "Chord", "Arc", "Sector", "Segment", "Tangent", "Circumference", "Secant"]),
  wordCat("trig", "Trig functions", 3, ["Sine", "Cosine", "Tangent", "Secant", "Cosecant", "Cotangent"]),
  wordCat("transform", "Transformations", 1, ["Reflection", "Rotation", "Translation", "Enlargement", "Dilation"]),
  wordCat("greek", "Greek letters", 2, ["Alpha", "Beta", "Gamma", "Theta", "Sigma", "Delta", "Lambda", "Omega", "Epsilon"]),
  wordCat("branch", "Branches of maths", 2, ["Algebra", "Geometry", "Calculus", "Statistics", "Trigonometry", "Probability"]),
  wordCat("average", "Averages & spread", 1, ["Mean", "Median", "Mode", "Range"]),
  wordCat("prob", "Probability words", 1, ["Impossible", "Unlikely", "Even chance", "Likely", "Certain"]),
  wordCat("chart", "Charts & graphs", 1, ["Pictogram", "Histogram", "Bar chart", "Pie chart", "Scatter graph", "Line graph", "Box plot", "Tally chart"]),
  wordCat("op", "The four operations", 0, ["Add", "Subtract", "Multiply", "Divide"]),
  wordCat("w_add", "Words meaning add", 1, ["Sum", "Total", "Plus", "Altogether", "Combined"], null, ["Add"]),
  wordCat("w_sub", "Words meaning subtract", 1, ["Difference", "Minus", "Take away", "Fewer", "Less"], null, ["Subtract"]),
  wordCat("w_mul", "Words meaning multiply", 2, ["Product", "Times", "Lots of", "Groups of", "Double"], null, ["Multiply"]),
  wordCat("w_div", "Words meaning divide", 2, ["Quotient", "Share", "Split", "Per", "Halve"], null, ["Divide"]),
  wordCat("prefix", "Metric prefixes", 2, ["Kilo", "Centi", "Milli", "Mega", "Deci", "Giga", "Nano", "Micro", "Deca"]),
  wordCat("numprefix", "Number prefixes", 2, ["Uni", "Bi", "Tri", "Quad", "Penta", "Hexa", "Octo", "Deca"]),
  wordCat("u_len", "Units of length", 0, ["Metre", "Mile", "Inch", "Foot", "Yard", "Kilometre", "Centimetre", "Millimetre"]),
  wordCat("u_mass", "Units of mass", 1, ["Gram", "Kilogram", "Tonne", "Ounce", "Pound", "Stone", "Milligram"]),
  wordCat("u_time", "Units of time", 0, ["Second", "Minute", "Hour", "Decade", "Century", "Fortnight", "Millennium"]),
  wordCat("u_cap", "Units of capacity", 1, ["Litre", "Millilitre", "Pint", "Gallon", "Centilitre"]),
  wordCat("people", "Famous mathematicians", 2, ["Pythagoras", "Euclid", "Newton", "Euler", "Gauss", "Fibonacci", "Turing", "Lovelace", "Archimedes", "Noether"]),
  wordCat("roman", "Spelt only in Roman numerals", 3, ["Civic", "Livid", "Mimic", "Vivid", "Mix", "Dim", "Mild", "Civil"], /^[ivxlcdm]+$/i),
  wordCat("hidden", "Hidden number words", 3, ["Often", "Weight", "Canine", "Phone", "Freight", "Network", "Money", "Attend", "Height"], /one|two|three|four|five|six|seven|eight|nine|ten/i),
];
// The family is fixed per seed (so tricky families aren't crowded out by
// retries); only the four categories are re-drawn until a grid works.
function pickFamily(rng) {
  const r = rng();
  return r < 0.28 ? "number" : r < 0.50 ? "words" : r < 0.67 ? "value" : r < 0.80 ? "algebra" : "mixed";
}
const FRAC = VAL2.filter((c) => c.cluster === "frac"), WHOLE = VAL2.filter((c) => c.cluster === "int");
function pickCats(rng, family, avoid) {
  // Skip recently used categories while enough remain.
  const fresh = (list, n) => { const f = avoid ? list.filter((c) => !avoid.has(c.id)) : list; return shuffleR(rng, f.length >= n + 2 ? f : list).slice(0, n); };
  if (family === "number") return fresh(NUM2, 4);
  if (family === "words") return fresh(CONCEPT2, 4);
  if (family === "algebra") return fresh(ALG2, 4);
  if (family === "value") {
    // All fractions, all whole numbers, or a blend.
    const cl = rng();
    return cl < 0.45 ? fresh(FRAC, 4) : cl < 0.75 ? fresh(WHOLE, 4) : [...fresh(FRAC, 2), ...fresh(WHOLE, 2)];
  }
  // Mixed: two number families + two "worth N" groups, where "6²" vs "36" is the trap.
  return [...fresh(NUM2, 2), ...fresh(WHOLE, 2)];
}
function buildPuzzle2(seed, fam, avoid, must) {
  const rng = mulberry32((seed ^ 0x2c0ffee) >>> 0);
  const family = fam || pickFamily(rng);
  for (let attempt = 0; attempt < 600; attempt++) {
    const chosen = must ? [must, ...pickCats(rng, family, avoid).filter((c) => c.id !== must.id).slice(0, 3)] : pickCats(rng, family, avoid);
    const kinds = {};
    if (chosen.some((c) => c.kind && (kinds[c.kind] = (kinds[c.kind] || 0) + 1) > KIND_MAX[c.kind])) continue;
    const groups = [];
    let ok = true;
    for (const cat of chosen) {
      const others = chosen.filter((c) => c !== cat);
      const members = shuffleR(rng, cat.pool).filter((it) => cat.test(it) && !others.some((o) => o.test(it))).slice(0, 4);
      if (members.length < 4) { ok = false; break; }
      groups.push({ cat, members });
    }
    if (!ok) continue;
    const all = groups.flatMap((g) => g.members);
    if (new Set(all.map((a) => a.t)).size !== 16) continue;                          // no duplicate tiles
    if (!all.every((it) => chosen.filter((c) => c.test(it)).length === 1)) continue; // unique membership
    const keyed = groups.map((g) => ({ g, k: g.cat.diff + rng() * 0.5 })).sort((a, b) => a.k - b.k).map((x) => x.g);
    const out = keyed.map((g, i) => ({ id: g.cat.id, label: g.cat.label, color: COLORS[i], members: g.members.map((m) => m.t) }));
    const tiles = shuffleR(rng, out.flatMap((g, gi) => g.members.map((t) => ({ text: t, group: gi }))));
    return { seed, family, concept: family === "words", groups: out, tiles, gen: 2 };
  }
  return null;
}
// Dailies follow a weekly theme so every kind of puzzle comes round each week,
// and no category is reused within six days. Each day's puzzle depends on the
// days before it, so the chain restarts every 28 days to stay cheap (≤28 builds,
// memoised).
const isDateSeed = (seed) => seed >= 19000101 && seed <= 29991231;
const useGen1 = (seed) => isDateSeed(seed) && seed < GEN2_FROM;
const seedDays = (s) => Math.floor(Date.UTC(Math.floor(s / 10000), Math.floor(s / 100) % 100 - 1, s % 100) / 86400000);
const daysSeed = (d) => { const t = new Date(d * 86400000); return t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); };
//                 Sun      Mon       Tue      Wed      Thu        Fri      Sat
const DAY_FAMILY = ["words", "number", "value", "words", "algebra", "mixed", "number"];
const FAMILY_INFO = {
  number: { icon: "🔢", name: "Number day", blurb: "primes, squares, multiples, factors & more" },
  words: { icon: "🔤", name: "Word day", blurb: "shapes, units, vocabulary & wordplay" },
  value: { icon: "⚖️", name: "Equal values", blurb: "fractions, decimals, percentages, powers & roots" },
  algebra: { icon: "✖️", name: "Algebra day", blurb: "expressions that simplify to the same thing" },
  mixed: { icon: "🎲", name: "Mixed day", blurb: "number properties meet equal values" },
  festive: { icon: "🎄", name: "Festive day", blurb: "a festive group hides among the maths words" },
};
// Festive days: a Christmas or New Year group hides among three maths-word groups.
const FEST_CONN = {
  20261224: wordCat("x_reindeer", "Santa's reindeer", 0, ["Dasher", "Dancer", "Prancer", "Vixen", "Comet", "Cupid", "Donner", "Blitzen"]),
  20261225: wordCat("x_twelve", "Gifts in The Twelve Days of Christmas", 1, ["Partridge", "Turtle doves", "French hens", "Calling birds", "Gold rings", "Swans", "Drummers", "Pipers"]),
  20261226: wordCat("x_dinner", "Christmas dinner", 0, ["Turkey", "Sprouts", "Stuffing", "Gravy", "Parsnips", "Pigs in blankets", "Cranberry sauce", "Roast potatoes"]),
  20261231: wordCat("x_nye", "New Year's Eve", 0, ["Countdown", "Fireworks", "Midnight", "Resolution", "Auld Lang Syne", "Hogmanay", "Confetti", "Party poppers"]),
  20270101: wordCat("x_cal", "The calendar", 1, ["January", "Leap year", "Weekday", "Solstice", "Equinox", "Leap day", "Calendar", "Weekend"]),
};
const dailyMemo = new Map();
function buildDaily(seed, avoid) {
  const must = FEST_CONN[seed];
  const family = must ? "words" : DAY_FAMILY[new Date(seedDays(seed) * 86400000).getUTCDay()];
  for (let k = 0; k < 40; k++) { const p = buildPuzzle2(seed + k * 7919, family, k < 20 ? avoid : null, must); if (p) return { ...p, seed, ...(must ? { family: "festive" } : {}) }; }
  return { ...buildPuzzle2(1234567), seed };
}
function dailyPuzzle(seed) {
  if (dailyMemo.has(seed)) return dailyMemo.get(seed);
  const day = seedDays(seed), day0 = seedDays(GEN2_FROM);
  const start = day - ((day - day0) % 28);
  const recent = [];
  let p = null;
  for (let d = start; d <= day; d++) {
    const s = daysSeed(d);
    p = dailyMemo.get(s) || buildDaily(s, new Set(recent.slice(-6).flat()));
    dailyMemo.set(s, p);
    recent.push(p.groups.map((g) => g.id));
  }
  return p;
}
// A guaranteed puzzle: a few seeds always generate, so fall back if one is unlucky.
function puzzleForSeed(seed) {
  if (useGen1(seed)) {
    for (let s = seed; s < seed + 50; s++) { const p = buildPuzzle(s); if (p) return { ...p, seed }; }
    return buildPuzzle(1234567);
  }
  if (isDateSeed(seed)) return handDaily(seed) || dailyPuzzle(seed);
  for (let s = seed; s < seed + 50; s++) { const p = buildPuzzle2(s); if (p) return { ...p, seed }; }
  return { ...buildPuzzle2(1234567), seed };
}
// Practice seeds sit above any date so they always use the newest generator.
const practiceSeed = () => 30000000 + Math.floor(Math.random() * 2e9);

/* ---------- hand-made grids (connbank.js) ---------- */
const HAND_FROM = 20261228;
function handPuzzle(text, seed) {
  const groups = text.split("\n").map((l, i) => {
    const [label, rest] = l.split(" | "), show = rest.split(", ");
    return { id: "h" + i, label, color: COLORS[i], members: show.map((t) => t.replace(/\*/g, "")), show };
  });
  return { seed, groups, tiles: groups.flatMap((g, gi) => g.members.map((t) => ({ text: t, group: gi }))), gen: 3 };
}
const puzzleDay = (days) => days - seedDays(20260101) + 1;              // the number in the title
const handDay = (seed) => seedDays(seed) - seedDays(HAND_FROM);         // 0 on the first hand-made day
// The grid for a date, or null before the hand-made ones began. A special day's
// own grid takes the day without using one up.
function handText(seed) {
  const n = handDay(seed);
  if (n < 0) return null;
  const day = puzzleDay(seedDays(seed));
  if (SPECIAL[day]) return SPECIAL[day];
  return GRIDS[(n - Object.keys(SPECIAL).filter((d) => +d < day).length) % GRIDS.length];
}
const handDaily = (seed) => { const t = handText(seed); return t && handPuzzle(t, seed); };
// Practice: a hand-made grid this player hasn't had (the spares, then past days'
// — never one still to come), and the generator once they run out.
function practicePuzzle(seen, today) {
  const n = Math.min(handDay(today), GRIDS.length);
  const pool = [...SPARES.map((g, i) => ["s" + i, g])];
  for (let i = 0; i < n; i++) { const s = daysSeed(seedDays(HAND_FROM) + i); pool.push([String(s), handText(s)]); }
  const left = pool.filter(([k]) => !seen.includes(k)), seed = practiceSeed();
  if (!left.length) return { key: "", puzzle: puzzleForSeed(seed) };
  const [key, text] = left[Math.floor(Math.random() * left.length)];
  return { key, puzzle: handPuzzle(text, seed) };
}
// Lay tiles out so no row gives a group away (three or more of it side by side).
function layOut(seed, tiles) {
  for (let k = 0; ; k++) {
    const t = shuffleR(mulberry32((seed + k * 104729) >>> 0), tiles);
    if (k > 30 || tiles.length < 8 || !t.some((_, i) => i % 4 === 0 && Math.max(...t.slice(i, i + 4).map((a) => t.slice(i, i + 4).filter((b) => b.group === a.group).length)) > 2)) return t;
  }
}

export const CONN_TEST = { handText, handPuzzle, practicePuzzle, layOut, tileHtml, fitTiles, groupHtml, scoreConn, buildPuzzle, buildPuzzle2, puzzleForSeed, DAY_FAMILY, FAMILY_INFO, NUM_CATS, CONCEPT_CATS, NUM2, VAL2, ALG2, CONCEPT2, GEN2_FROM, isPrime, isFib, isTri, factorCount };

export function initConnections(root) {
  const panel = root.querySelector(".connections-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { mood(panel, fn); if (soundOn) try { fn(); } catch {} };

  const cfg = () => {
    const s = getState(); if (!s.connections) s.connections = {};
    const d = s.connections;
    if (typeof d.played !== "number") d.played = 0;
    if (typeof d.solved !== "number") d.solved = 0;
    if (typeof d.streak !== "number") d.streak = 0;
    if (typeof d.lastWin !== "number") d.lastWin = 0;
    if (typeof d.game !== "object" || d.game === null) d.game = null; // { seed, found[], history[], mistakes, over, won, practice }
    return d;
  };

  const MAX_MISTAKES = 4;
  let puzzle = null;          // current puzzle
  let state = null;           // { seed, found:[gi], history:[[gi,gi,gi,gi]], mistakes, over, won, practice }
  let selection = [];         // tile texts currently selected

  // Persist the daily game so a refresh resumes; practice games aren't saved.
  const persist = () => { if (state && !state.practice) { cfg().game = state; save(); } };

  // Time spent on the puzzle: the gaps between moves, none counting for more than
  // a minute and a half, so a phone put down mid-puzzle doesn't run the clock.
  let lastMove = 0;
  const tick = () => { const now = Date.now(); if (lastMove && !state.over) state.ms = (state.ms || 0) + Math.min(now - lastMove, 90000); lastMove = now; };

  function startGame(practice) {
    const d = cfg();
    const had = (k) => { if (k) d.had = [...(d.had || []), k].slice(-200); };   // grids this player has seen
    if (practice) {
      const p = practicePuzzle(d.had || [], dateSeed());
      puzzle = p.puzzle; had(p.key); save();
    } else { puzzle = puzzleForSeed(dateSeed()); if (puzzle.gen === 3) had(String(puzzle.seed)); }
    state = { seed: puzzle.seed, found: [], history: [], mistakes: 0, over: false, won: false, practice: !!practice, ms: 0, tried: [] };
    selection = [];
    if (!practice) { d.game = state; d.played += 1; save(); }
    renderGame();
  }

  function resumeOrLobby() {
    const d = cfg();
    if (d.game && d.game.seed === dateSeed() && !d.game.practice) {
      state = d.game; puzzle = puzzleForSeed(state.seed); selection = []; renderGame(); return;
    }
    renderLobby();
  }

  /* ---------- lobby ---------- */
  function renderLobby(flash) {
    panel.innerHTML = "";
    const card = el("div", "conn-lobby");
    // Today's puzzle is one go: coming back here mid-game carries on where it was.
    const c = cfg(), dg = c.game && c.game.seed === dateSeed() && !c.game.practice ? c.game : null, done = !!(dg && dg.over);
    card.appendChild(lobbyHero("connections"));
    card.appendChild(el("h2", "dojo-title", "Maths Connections"));
    if (!done) card.appendChild(el("p", "dojo-lede", "Sort 16 tiles into four hidden groups."));
    card.appendChild(lobbyStatus({ done: done ? "Done today" : "", streak: c.streak }));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));
    const go = el("button", "btn primary dojo-begin", done ? "See today's result" : dg ? "Carry on" : "Play today's puzzle");
    go.addEventListener("click", () => { fx(sound.beep); if (dg) resumeOrLobby(); else startGame(false); });
    card.appendChild(lobbyNext(go, "connections"));
    card.appendChild(lobbyLinks([
      howLink([
      "Tap <b>four</b> tiles that belong together, then press <b>Submit</b>. It could be <b>types of average</b>, <b>Greek gods</b> or <b>words hiding a number</b> (w<b>eight</b>).",
      "Get all four and the group locks in: yellow is the easiest, purple the trickiest.",
      "<b>Four mistakes</b> and it's over. Three out of four right and you'll be told “one away”.",
      "Watch for traps. Some tiles look right in two groups, but there's only one way to place all sixteen.",
      "Stuck? After two mistakes you can take a clue, for 100 points.",
    ]),
      { icon: "dice", label: "Practice", cls: "conn-practice", go: () => { fx(sound.beep); startGame(true); } },
    ]));
    const lbMount = el("div", "conn-board-lb");
    card.appendChild(lbMount);
    renderPuzzleBoard(lbMount, { game: "connections", day: dayNumber(), preview: true });
    card.appendChild(lobbyStats(c.played ? `${c.played} played` : "", c.played ? `${c.solved} solved` : ""));
    panel.appendChild(card);
  }

  /* ---------- game ---------- */
  function renderGame() {
    panel.innerHTML = "";
    const wrap = el("div", "conn-game");
    const top = el("div", "conn-top");
    const fam = FAMILY_INFO[puzzle.family];
    top.innerHTML = `<span class="conn-ttl">${state.practice ? "Practice puzzle" : "Connections #" + dayNumber()}${fam ? ` <small class="conn-fam">${fam.name}</small>` : ""}</span>`;
    const quit = el("button", "btn ghost conn-quit", "Back");
    quit.addEventListener("click", () => renderLobby());
    top.appendChild(quit);
    wrap.appendChild(top);

    // Solved groups (locked rows, in the order found).
    const solvedBox = el("div", "conn-solved");
    wrap.appendChild(solvedBox);

    // The live board of remaining tiles.
    const board = el("div", "conn-board");
    wrap.appendChild(board);

    const msg = el("p", "conn-msg"); msg.hidden = true; wrap.appendChild(msg);
    const clueBox = el("div", "conn-clue"), clueBtn = el("button", "conn-clue-btn", `${ico("bulb")} Give me a clue <small>−100</small>`), clueTxt = el("p", "conn-clue-txt");
    clueBtn.type = "button"; clueBox.append(clueBtn, clueTxt); clueBox.hidden = true;
    wrap.appendChild(clueBox);

    // Mistakes + controls.
    const bar = el("div", "conn-bar");
    const dots = el("div", "conn-mistakes");
    bar.appendChild(dots);
    const controls = el("div", "conn-controls");
    const shuffleBtn = el("button", "btn ghost", "Shuffle");
    const clearBtn = el("button", "btn ghost", "Deselect");
    const submitBtn = el("button", "btn primary", "Submit");
    controls.append(shuffleBtn, clearBtn, submitBtn);
    bar.appendChild(controls);
    wrap.appendChild(bar);
    seaMat(wrap, "connections");
    panel.appendChild(wrap);

    const remainingTiles = () => layOut(state.seed + state.found.length, puzzle.tiles.filter((t) => !state.found.includes(t.group)));
    let display = remainingTiles();
    let busy = false; // true during the correct-group lock-in animation

    const renderSolved = () => {
      solvedBox.innerHTML = "";
      state.found.forEach((gi) => {
        const g = puzzle.groups[gi];
        const row = el("div", "conn-group conn-" + g.color);
        row.innerHTML = `<span class="conn-group-ttl">${escapeHtml(g.label)}</span><span class="conn-group-items">${groupHtml(g)}</span>`;
        solvedBox.appendChild(row);
      });
    };
    const renderDots = () => {
      dots.innerHTML = `<span class="conn-mistakes-lbl">Mistakes</span>`;
      for (let i = 0; i < MAX_MISTAKES; i++) { const d = el("span", "conn-dot" + (i < state.mistakes ? " used" : "")); dots.appendChild(d); }
    };
    const renderBoard = () => {
      board.innerHTML = "";
      display.forEach((t) => {
        const b = el("button", "conn-tile" + (selection.includes(t.text) ? " sel" : ""), tileHtml(t.text));
        b.disabled = state.over;
        b.addEventListener("click", () => {
          if (state.over || busy) return;
          const i = selection.indexOf(t.text);
          if (i >= 0) selection.splice(i, 1);
          else { if (selection.length >= 4) return; selection.push(t.text); }
          tick(); fx(sound.tick); renderBoard(); syncSubmit();
        });
        board.appendChild(b);
      });
      fitTiles(board);
    };
    const refit = () => { if (!board.isConnected) { window.removeEventListener("resize", refit); return; } board.querySelectorAll(".conn-tile").forEach((b) => { b.style.fontSize = ""; }); fitTiles(board); };
    window.addEventListener("resize", refit);
    const syncSubmit = () => { submitBtn.disabled = state.over || selection.length !== 4; };
    const flash = (text, cls) => { msg.hidden = false; msg.className = "conn-msg" + (cls ? " " + cls : ""); msg.textContent = text; };

    const endGame = (won) => {
      tick(); state.over = true; state.won = won;
      state.secs = Math.round((state.ms || 0) / 1000);
      state.score = scoreConn(won, state.mistakes, state.secs, state.found.length, state.clue != null);
      if (!state.practice) {
        const d = cfg();
        if (won) {
          d.solved += 1;
          const today = dateSeed();
          const y = new Date(); y.setUTCDate(y.getUTCDate() - 1); const yday = y.getUTCFullYear() * 10000 + (y.getUTCMonth() + 1) * 100 + y.getUTCDate();
          d.streak = (d.lastWin === yday) ? (d.streak || 0) + 1 : (d.lastWin === today ? d.streak : 1);
          d.lastWin = today;
        }
        persist(); save();
      }
      renderResults(won);
    };

    // Three found means the last four can only be the last group: lock it in.
    const lastGroup = () => {
      const gi = [0, 1, 2, 3].find((i) => !state.found.includes(i));
      busy = true; submitBtn.disabled = true;
      setTimeout(() => {
        busy = false;
        if (state.over || !wrap.isConnected) return;
        state.history.push([gi, gi, gi, gi]); state.found.push(gi); persist();
        display = []; renderSolved(); renderBoard();
        endGame(true);
      }, 900);
    };

    const submit = () => {
      if (state.over || busy || selection.length !== 4) return;
      tick();
      const key = selection.slice().sort().join("|");
      if ((state.tried = state.tried || []).includes(key)) { flash("You've tried those four already.", "warn"); return; }
      state.tried.push(key);
      const picks = selection.map((txt) => puzzle.tiles.find((t) => t.text === txt));
      const groupsHit = picks.map((t) => t.group);
      state.history.push(groupsHit.slice());
      const counts = {};
      groupsHit.forEach((g) => (counts[g] = (counts[g] || 0) + 1));
      const best = Math.max(...Object.values(counts));
      if (best === 4) {
        const gi = groupsHit[0];
        fx(sound.fanfare);
        // Pop the four tiles in a quick wave, then lock the group in.
        busy = true; submitBtn.disabled = true;
        [...board.querySelectorAll(".conn-tile.sel")].forEach((b, i) => { b.style.animationDelay = (i * 70) + "ms"; b.classList.add("correct"); });
        setTimeout(() => {
          busy = false;
          state.found.push(gi); selection = [];
          persist();
          display = remainingTiles();
          renderSolved(); renderBoard(); syncSubmit(); syncClue();
          if (state.found.length >= 3) { flash("And that leaves…", "ok"); lastGroup(); return; }
          flash(["Nice!", "Got it!"][state.found.length - 1], "ok");
        }, 560);
      } else {
        state.mistakes += 1; fx(sound.buzz);
        persist();
        renderDots();
        // jump + shake the four selected tiles
        [...board.querySelectorAll(".conn-tile.sel")].forEach((b, i) => { b.classList.remove("wrong"); void b.offsetWidth; b.style.animationDelay = (i * 40) + "ms"; b.classList.add("wrong"); });
        if (best === 3) flash("One away…", "warn"); else flash("Not a group — try again.", "bad");
        syncClue();
        if (state.mistakes >= MAX_MISTAKES) { selection = []; busy = true; setTimeout(() => endGame(false), 500); }
      }
    };

    // One clue a puzzle, once two mistakes are in: what links the easiest group left.
    const syncClue = () => {
      const has = state.clue != null, live = !state.over && state.found.length < 3;
      clueBox.hidden = !live || (has ? state.found.includes(state.clue) : state.mistakes < 2 || state.mistakes >= MAX_MISTAKES);
      clueBtn.hidden = has; clueTxt.hidden = !has;
      if (has) clueTxt.innerHTML = `${ico("bulb")} <span>One group: <b>${escapeHtml(puzzle.groups[state.clue].label)}</b></span>`;
    };
    clueBtn.addEventListener("click", () => {
      if (busy || state.over || state.clue != null) return;
      tick(); state.clue = [0, 1, 2, 3].find((i) => !state.found.includes(i));
      persist(); fx(sound.beep); syncClue(); track("hint", { game: "connections" });
    });

    shuffleBtn.addEventListener("click", () => { if (busy) return; display = shuffleR(mulberry32((Math.random() * 2 ** 31) >>> 0), display); fx(sound.tick); renderBoard(); });
    clearBtn.addEventListener("click", () => { if (busy) return; selection = []; fx(sound.tick); renderBoard(); syncSubmit(); });
    submitBtn.addEventListener("click", submit);

    lastMove = state.over ? 0 : Date.now();
    renderSolved(); renderDots(); renderBoard(); syncSubmit(); syncClue();
    if (state.over) renderResults(state.won);
    else if (state.found.length === 3) lastGroup();
  }

  /* ---------- results ---------- */
  function renderResults(won) {
    // Reveal any unsolved groups so the solution is always shown.
    const solvedBox = panel.querySelector(".conn-solved");
    if (solvedBox) {
      const unsolved = puzzle.groups.map((g, i) => i).filter((i) => !state.found.includes(i));
      unsolved.forEach((gi) => {
        const g = puzzle.groups[gi];
        const row = el("div", "conn-group conn-" + g.color + " conn-missed");
        row.innerHTML = `<span class="conn-group-ttl">${escapeHtml(g.label)}</span><span class="conn-group-items">${groupHtml(g)}</span>`;
        solvedBox.appendChild(row);
      });
    }
    panel.querySelector(".conn-clue")?.remove();
    const board = panel.querySelector(".conn-board"); if (board) board.remove();
    const bar = panel.querySelector(".conn-bar"); if (bar) bar.remove();
    const msg = panel.querySelector(".conn-msg"); if (msg) msg.hidden = true;

    const wrap = panel.querySelector(".conn-game");
    const res = el("div", "conn-results");
    res.appendChild(el("p", "conn-res-ttl", won ? "Solved it!" : "Out of guesses"));
    res.appendChild(el("p", "conn-res-sub muted", won
      ? (state.mistakes === 0 ? "Flawless — no mistakes!" : `Solved with ${state.mistakes} mistake${state.mistakes === 1 ? "" : "s"}.`)
      : state.practice ? "Now you know. Have another go?" : "There's a new one tomorrow."));
    if (typeof state.score === "number") res.appendChild(el("p", "conn-res-score", `${state.score} points`));

    // Today's dailies: tick this one off and point at the next.
    if (!state.practice) {
      markDailyDone("connections", state.score || 0, state.score > 0 ? `${state.score.toLocaleString("en-GB")} pts` : "❌");
      const nx = el("div", "dl-teaser-mount"); res.appendChild(nx); renderNextUp(nx, "connections", { reminder: true });
    }

    // Spoiler-free share grid: a square per tile in each guess, coloured by its
    // true group — no numbers or category names revealed.
    const EMO = { yellow: "🟨", green: "🟩", blue: "🟦", purple: "🟪" };
    const grid = state.history.map((guess) => guess.map((gi) => EMO[puzzle.groups[gi].color]).join("")).join("\n");
    const title = state.practice ? "Maths Connections (practice)" : "Maths Connections #" + dayNumber();
    const shareText = `${title}\n${won ? (state.mistakes === 0 ? "Flawless! " : "") + "✅" : "❌"}${state.clue != null ? " 💡" : ""}\n${grid}\n${shareLink("maths-connections")}`;

    const btns = el("div", "conn-res-btns");
    const share = el("button", state.practice ? "btn primary" : "btn", "Share result");
    share.addEventListener("click", async () => {
      track("share", { game: "connections" }); try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(shareText); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const practice = el("button", "btn ghost", "Practice puzzle");
    practice.addEventListener("click", () => startGame(true));
    btns.append(share, practice);
    res.appendChild(btns);


    // Preview of the share grid.
    const prev = el("pre", "conn-sharegrid", grid || "—");
    res.appendChild(prev);

    // Daily leaderboard (auto-posts your score; practice runs show it read-only).
    const lbMount = el("div", "conn-board-lb");
    res.appendChild(lbMount);
    renderPuzzleBoard(lbMount, { game: "connections", day: dayNumber(), score: state.score || 0, secs: state.secs || 0, moves: state.mistakes || 0, practice: state.practice, picks: state.history.map((g) => g.join("")).join(",") });

    wrap.appendChild(res);
    fx(won ? sound.fanfare : sound.buzz);
  }

  resumeOrLobby();
}
