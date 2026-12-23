// pips.js — Maths Pips: a daily NYT-Pips-style domino-placement puzzle with a
// maths twist. Place every domino onto the board so each coloured region meets
// its rule — a target sum (=N), a target product (×N), or an inequality (<N / >N)
// on the pips inside it. Puzzles are generated correct-by-construction: a random
// domino tiling of the board is the hidden solution, pip values are assigned, and
// every region's rule is read off that solution — so the dominoes you're given
// always have at least one valid placement. Seeded by the date (same for all),
// resumes on refresh, spoiler-free shareable result. Zero deps, local only.
import { el, escapeHtml } from "./quizkit.js?v=20261217o";
import { getState, save } from "./storage.js?v=20261217o";
import * as sound from "./sound.js?v=20261217o";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261217o";
import { renderDailyStrip, markDailyDone, lobbyHero, howToPlay } from "./dailies.js?v=20261217o";
import { track, shareLink } from "./track.js?v=20261217o";

// Points for a solved board: 1000 base, −40 per move spent beyond the minimum
// (one placement per domino), and a small time penalty (−1 per 2s, capped).
// Bigger boards get a little time grace (8s per domino) before the clock bites.
function scorePips(moves, nDominoes, secs, grace = 0) {
  const waste = Math.max(0, (moves || 0) - (nDominoes || 0));
  return Math.max(200, 1000 - waste * 40 - Math.min(400, Math.floor(Math.max(0, (secs || 0) - grace) / 2)));
}

/* ---------- seeded RNG (shared daily) ---------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rint = (rng, n) => Math.floor(rng() * n);
function shuffleR(rng, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rint(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const dateSeed = () => { const d = new Date(); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
const dayNumber = () => Math.max(1, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1);

const key = (r, c) => r + "," + c;

// Board sizes by rotation; all have an even number of cells so a tiling exists.
const SHAPES = [
  { w: 3, h: 2 }, { w: 4, h: 2 }, { w: 3, h: 4 }, { w: 4, h: 3 }, { w: 2, h: 4 },
];

// A random full domino tiling of a w×h rectangle (backtracking, rng-ordered).
function tileRect(w, h, rng) {
  const filled = new Set();
  const dominoes = [];
  const total = w * h;
  function firstEmpty() {
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (!filled.has(key(r, c))) return [r, c];
    return null;
  }
  function solve() {
    if (filled.size === total) return true;
    const [r, c] = firstEmpty();
    // Try right then down (order shuffled for variety).
    const moves = shuffleR(rng, [[r, c + 1], [r + 1, c]]);
    for (const [r2, c2] of moves) {
      if (r2 < 0 || c2 < 0 || r2 >= h || c2 >= w) continue;
      if (filled.has(key(r2, c2))) continue;
      filled.add(key(r, c)); filled.add(key(r2, c2));
      dominoes.push([[r, c], [r2, c2]]);
      if (solve()) return true;
      dominoes.pop(); filled.delete(key(r, c)); filled.delete(key(r2, c2));
    }
    return false;
  }
  return solve() ? dominoes : null;
}

// Grow a contiguous partition into `k` near-equal regions (round-robin BFS, so
// each region claims one cell per round — this keeps region sizes balanced).
function growRegions(cells, w, h, k, rng) {
  const idx = new Map(cells.map((c, i) => [key(c[0], c[1]), i]));
  const region = new Array(cells.length).fill(-1);
  const neigh = (i) => {
    const [r, c] = cells[i]; const out = [];
    [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([nr, nc]) => { const j = idx.get(key(nr, nc)); if (j != null) out.push(j); });
    return out;
  };
  const seeds = shuffleR(rng, cells.map((_, i) => i)).slice(0, k);
  const frontiers = seeds.map((s, ri) => { region[s] = ri; return [s]; });
  let assigned = k, guard = 0;
  while (assigned < cells.length && guard++ < 10000) {
    let progress = false;
    for (let ri = 0; ri < k; ri++) {
      const fr = frontiers[ri];
      // find a frontier cell of this region with an unassigned neighbour
      let claimed = false;
      for (let fi = 0; fi < fr.length && !claimed; fi++) {
        const opts = shuffleR(rng, neigh(fr[fi])).filter((j) => region[j] === -1);
        if (opts.length) { const nb = opts[0]; region[nb] = ri; fr.push(nb); assigned++; progress = true; claimed = true; }
      }
    }
    if (!progress) break;
  }
  for (let i = 0; i < region.length; i++) if (region[i] === -1) { const nb = neigh(i).find((j) => region[j] >= 0); region[i] = nb != null ? region[nb] : 0; }
  const groups = {};
  region.forEach((ri, i) => { (groups[ri] = groups[ri] || []).push(i); });
  return Object.values(groups);
}

const RCOLORS = ["r0", "r1", "r2", "r3", "r4", "r5"];

// Build a solvable puzzle for a seed. With withSol=true (tests only) the hidden
// solution value map is attached, so the generator's own solvability can be checked.
function buildPips(seed, withSol) {
  const rng = mulberry32(seed >>> 0);
  const shape = SHAPES[seed % SHAPES.length];
  const { w, h } = shape;
  const cells = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) cells.push([r, c]);
  const tiling = tileRect(w, h, rng);
  if (!tiling) return null;
  // Assign pip values to each domino (0..6).
  const dominoes = tiling.map((d) => ({ cells: d, a: rint(rng, 7), b: rint(rng, 7) }));
  // Hidden solution values per cell.
  const sol = {};
  dominoes.forEach((d) => { sol[key(d.cells[0][0], d.cells[0][1])] = d.a; sol[key(d.cells[1][0], d.cells[1][1])] = d.b; });
  // Partition into regions and derive a rule for each from the solution values.
  const k = Math.max(2, Math.round(cells.length / 3));
  const groups = growRegions(cells, w, h, k, rng);
  const regions = groups.map((cellIdxs, gi) => {
    const cks = cellIdxs.map((i) => key(cells[i][0], cells[i][1]));
    const vals = cks.map((ck) => sol[ck]);
    const sum = vals.reduce((a, v) => a + v, 0);
    const prod = vals.reduce((a, v) => a * v, 1);
    let type = "sum", target = sum, label = "=" + sum;
    const roll = rng();
    if (roll < 0.18 && cks.length <= 3 && prod > 0 && prod <= 60) { type = "prod"; target = prod; label = "×" + prod; }
    else if (roll < 0.34 && sum >= 2) { type = "gt"; target = sum - (1 + rint(rng, Math.min(2, sum - 1))); label = ">" + target; }
    else if (roll < 0.50) { type = "lt"; target = sum + (1 + rint(rng, 3)); label = "<" + target; }
    return { cells: cks, type, target, label, color: RCOLORS[gi % RCOLORS.length] };
  });
  // The tray the player gets = the solution dominoes (values), shuffled.
  const tray = shuffleR(rng, dominoes.map((d, i) => ({ id: i, a: d.a, b: d.b }))).map((d, i) => ({ ...d, id: i }));
  const out = { seed, w, h, cells: cells.map((c) => key(c[0], c[1])), regions, tray, nDominoes: dominoes.length };
  if (withSol) { out.sol = sol; out.solTiling = dominoes.map((d) => ({ cells: d.cells.map((c) => key(c[0], c[1])), a: d.a, b: d.b })); }
  return out;
}
/* ================= Generation 2 =================
   Daily seeds from GEN2_FROM (and all practice) use shaped boards — L, T, U,
   plus, ring, H, steps, diamond… randomly rotated/mirrored — sized by weekday
   (small on Monday, big on Sunday), with a wider rule set read off the hidden
   solution: all the same, all different, even/odd/prime/square totals,
   multiples, mean and range. Older daily seeds keep generation 1 so a resumed
   puzzle is identical. */
const GEN2_FROM = 20261221;
// '#' = square, '.' = gap. Every mask has a domino tiling (checked in tests).
const MASKS = [
  ["Rectangle", "####/####"], ["L-board", "##../##../####"], ["T-board", "####/.##./.##."], ["U-board", "#..#/#..#/####"], ["Plus", ".##./####/.##."],
  ["Rectangle", "#####/#####"], ["L-board", "##../##../##../####"], ["T-board", "######/..##../..##.."], ["C-board", "###/##./##./###"], ["Steps", "##./##./.##/.##"],
  ["Rectangle", "####/####/####"], ["Rectangle", "######/######"], ["L-board", "##../##../####/####"], ["Plus", ".##./####/####/.##."], ["Ring", "####/#..#/#..#/####"],
  ["T-board", "####/####/.##./.##."], ["H-board", "#..#/####/####/#..#"], ["Steps", "##.../####./.####/...##"], ["S-board", "##../####/####/..##"],
  ["U-board", "##..##/##..##/######"], ["Ring", "#####/#...#/#...#/#####"], ["Dumbbell", "##..##/######/##..##"], ["Zigzag", "####../######/..####"], ["T-board", "######/######/..##.."],
  ["Square", "####/####/####/####"], ["L-board", "##..../##..../######/######"], ["T-board", "######/######/..##../..##.."], ["Window", "######/#.##.#/######"],
  ["Plus", "..##../######/######/..##.."], ["Ring", "#####/#...#/#...#/#...#/#####"],
  ["Rectangle", "######/######/######"], ["Diamond", "..##../.####./######/.####./..##.."], ["L-board", "###.../###.../######/######"], ["U-board", "##..##/##..##/##..##/######"],
  ["Rectangle", "#####/#####/#####/#####"], ["Cross", "..##../..##../######/######/..##../..##.."], ["Ring", "######/##..##/##..##/######"],
].map(([name, rows]) => { const g = rows.split("/"); return { name, g, n: rows.split("").filter((ch) => ch === "#").length }; });
// Rotate/mirror a mask grid (t: 0..7).
function orientMask(g, t) {
  let rows = g.map((r) => r.split(""));
  for (let i = 0; i < (t & 3); i++) rows = rows[0].map((_, c) => rows.map((r) => r[c]).reverse());
  if (t & 4) rows = rows.map((r) => r.slice().reverse());
  return rows.map((r) => r.join(""));
}
// A random domino tiling of any cell set (first empty square in reading order
// can only pair right or down, so this search is complete).
function tileCells(set, w, h, rng) {
  const filled = new Set(), dominoes = [];
  const order = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (set.has(key(r, c))) order.push([r, c]);
  let guard = 0;
  function solve(i) {
    while (i < order.length && filled.has(key(order[i][0], order[i][1]))) i++;
    if (i >= order.length) return true;
    if (guard++ > 20000) return false;
    const [r, c] = order[i];
    for (const [r2, c2] of shuffleR(rng, [[r, c + 1], [r + 1, c]])) {
      const k2 = key(r2, c2);
      if (!set.has(k2) || filled.has(k2)) continue;
      filled.add(key(r, c)); filled.add(k2); dominoes.push([[r, c], [r2, c2]]);
      if (solve(i + 1)) return true;
      dominoes.pop(); filled.delete(key(r, c)); filled.delete(k2);
    }
    return false;
  }
  return solve(0) ? dominoes : null;
}
// Weekday levels: board size, pip range, and which rules can appear.
//              Mon … Sun
const LEVELS = [
  { name: "Gentle", min: 8, max: 8, pip: 6, rules: ["sum", "lt", "gt", "eq"] },
  { name: "Easy", min: 8, max: 10, pip: 6, rules: ["sum", "lt", "gt", "eq", "prod", "neq"] },
  { name: "Steady", min: 10, max: 12, pip: 6, rules: ["sum", "lt", "gt", "eq", "prod", "neq", "even", "odd"] },
  { name: "Tricky", min: 12, max: 12, pip: 6, rules: ["sum", "lt", "gt", "eq", "prod", "neq", "even", "odd", "mult", "prime"] },
  { name: "Tough", min: 12, max: 14, pip: 6, rules: ["sum", "lt", "gt", "eq", "prod", "neq", "odd", "mult", "prime", "mean"] },
  { name: "Big", min: 14, max: 16, pip: 9, rules: ["sum", "lt", "gt", "eq", "prod", "neq", "even", "mult", "mean", "range", "square"] },
  { name: "Huge", min: 16, max: 20, pip: 9, rules: ["sum", "lt", "gt", "eq", "prod", "neq", "even", "odd", "mult", "prime", "mean", "range", "square"] },
];
const LOOSE = new Set(["lt", "gt", "neq", "even", "odd", "prime", "square", "mult"]);
const TIGHT = new Set(["sum", "prod", "mean"]); // pin down exact values; ≥40% of regions
const RULE_W = { sum: 3, lt: 1.1, gt: 1.1, prod: 1.6, eq: 1.2, neq: 1.1, even: 0.6, odd: 0.6, prime: 1, square: 0.8, mult: 1, mean: 1.2, range: 1 };
const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const isSq = (n) => n > 0 && Number.isInteger(Math.sqrt(n));
// Pick a rule for a region and fill its squares with values that satisfy it.
function makeRule(rng, type, size, P) {
  const rv = (lo = 0) => lo + rint(rng, P + 1 - lo);
  const fill = (lo) => Array.from({ length: size }, () => rv(lo));
  const sumOf = (a) => a.reduce((s, v) => s + v, 0);
  for (let tries = 0; tries < 60; tries++) {
    let vals = fill(0), s = sumOf(vals);
    if (type === "sum") return { vals, type, target: s, label: "=" + s };
    if (type === "lt") { const t = s + 1 + rint(rng, 3); return { vals, type, target: t, label: "<" + t }; }
    if (type === "gt") { if (s < 2) continue; const t = s - 1 - rint(rng, Math.min(2, s - 1)); return { vals, type, target: t, label: ">" + t }; }
    if (type === "prod") { vals = fill(1); const p = vals.reduce((a, v) => a * v, 1); if (p > 72 || p < 2) continue; return { vals, type, target: p, label: "×" + p }; }
    if (type === "eq") { const v = rv(); return { vals: vals.map(() => v), type, target: null, label: "all =" }; }
    if (type === "neq") { vals = shuffleR(rng, Array.from({ length: P + 1 }, (_, i) => i)).slice(0, size); return { vals, type, target: null, label: "all ≠" }; }
    if (type === "even") { if (s % 2) continue; return { vals, type, target: null, label: "even" }; }
    if (type === "odd") { if (s % 2 === 0) continue; return { vals, type, target: null, label: "odd" }; }
    if (type === "prime") { if (!isPrime(s)) continue; return { vals, type, target: null, label: "prime" }; }
    if (type === "square") { if (!isSq(s) || s === 1) continue; return { vals, type, target: null, label: "square" }; }
    if (type === "mult") { const m = 3 + rint(rng, 3); if (s === 0 || s % m || s === m) continue; return { vals, type, target: m, label: "÷" + m }; }
    if (type === "mean") { if (s % size) continue; const m = s / size; if (vals.every((v) => v === m)) continue; return { vals, type, target: m, label: "avg " + m }; }
    if (type === "range") { const r = Math.max(...vals) - Math.min(...vals); if (r === 0) continue; return { vals, type, target: r, label: "range " + r }; }
  }
  const vals = fill(0), s = sumOf(vals);
  return { vals, type: "sum", target: s, label: "=" + s };
}
const RCOLORS2 = ["r0", "r1", "r2", "r3", "r4", "r5", "r6", "r7"];
const weekdayLevel = (seed) => (new Date(Date.UTC(Math.floor(seed / 10000), Math.floor(seed / 100) % 100 - 1, seed % 100)).getUTCDay() + 6) % 7;
function buildPips2(seed, levelIdx, withSol) {
  const rng = mulberry32((seed ^ 0x9175) >>> 0);
  const L = LEVELS[levelIdx];
  const masks = MASKS.filter((m) => m.n >= L.min && m.n <= L.max);
  const mask = masks[rint(rng, masks.length)];
  const g = orientMask(mask.g, rint(rng, 8));
  const h = g.length, w = g[0].length;
  const cells = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (g[r][c] === "#") cells.push([r, c]);
  const set = new Set(cells.map((c) => key(c[0], c[1])));
  const tiling = tileCells(set, w, h, rng);
  if (!tiling) return null;
  // Regions of ~2–3 squares (an occasional single).
  const k = Math.max(3, Math.round(cells.length / (2.1 + rng() * 0.8)));
  const groups = growRegions(cells, w, h, k, rng);
  const sol = {};
  const used = {};
  let loose = 0, tight = 0;
  const tightNeeded = Math.ceil(groups.length * 0.4);
  const regions = groups.map((idxs, gi) => {
    const cks = idxs.map((i) => key(cells[i][0], cells[i][1]));
    const size = cks.length;
    const mustTight = tight < tightNeeded && groups.length - gi <= tightNeeded - tight;
    const opts = L.rules.filter((t) => {
      if (mustTight && !TIGHT.has(t)) return false;
      if ((t === "eq" || t === "neq" || t === "mean" || t === "range") && size < 2) return false;
      if (t === "prod" && size > 3) return false;
      if (t === "neq" && size > L.pip + 1) return false;
      if (LOOSE.has(t) && loose >= Math.floor(groups.length / 2)) return false;
      if (t !== "sum" && (used[t] || 0) >= 2) return false;
      return true;
    });
    let roll = rng() * opts.reduce((a, t) => a + RULE_W[t], 0), type = opts[0];
    for (const t of opts) { roll -= RULE_W[t]; if (roll <= 0) { type = t; break; } }
    const rule = makeRule(rng, type, size, L.pip);
    used[rule.type] = (used[rule.type] || 0) + 1;
    if (LOOSE.has(rule.type)) loose++;
    if (TIGHT.has(rule.type)) tight++;
    cks.forEach((ck, i) => { sol[ck] = rule.vals[i]; });
    return { cells: cks, type: rule.type, target: rule.target, label: rule.label };
  });
  // Colour regions so neighbours never share a colour (greedy, biggest first).
  const regOf = {}; regions.forEach((rg, ri) => rg.cells.forEach((ck) => (regOf[ck] = ri)));
  const adj = regions.map(() => new Set());
  for (const [r, c] of cells) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const a = regOf[key(r, c)], b = regOf[key(r + dr, c + dc)];
    if (b != null && a !== b) { adj[a].add(b); adj[b].add(a); }
  }
  const colour = new Array(regions.length).fill(-1);
  // Six main hues (rotated per puzzle); the last two only if a region needs them.
  const start = rint(rng, 6);
  const prefs = [0, 1, 2, 3, 4, 5].map((k2) => (start + k2) % 6).concat([6, 7]);
  regions.map((_, i) => i).sort((a, b) => adj[b].size - adj[a].size).forEach((ri) => {
    const taken = new Set([...adj[ri]].map((j) => colour[j]));
    const free = prefs.filter((cidx) => !taken.has(cidx));
    const main = free.filter((cidx) => cidx < 6);
    colour[ri] = main.length ? main[rint(rng, main.length)] : (free[0] ?? 0);
  });
  regions.forEach((rg, ri) => (rg.color = RCOLORS2[colour[ri] < 0 ? 0 : colour[ri]]));
  const dominoes = tiling.map((d) => ({ cells: d, a: sol[key(d[0][0], d[0][1])], b: sol[key(d[1][0], d[1][1])] }));
  const tray = shuffleR(rng, dominoes.map((d) => ({ a: d.a, b: d.b }))).map((d, i) => ({ ...d, id: i }));
  const out = { seed, w, h, cells: cells.map((c) => key(c[0], c[1])), regions, tray, nDominoes: dominoes.length,
    gen: 2, level: levelIdx, levelName: L.name, board: mask.name, pipMax: L.pip };
  if (withSol) { out.sol = sol; out.solTiling = dominoes.map((d) => ({ cells: d.cells.map((c) => key(c[0], c[1])), a: d.a, b: d.b })); }
  return out;
}
const useGen1 = (seed) => seed >= 19000101 && seed < GEN2_FROM;
const isDateSeed = (seed) => seed >= 19000101 && seed <= 29991231;
function puzzleForSeed(seed, level) {
  if (useGen1(seed)) { for (let s = seed; s < seed + 40; s++) { const p = buildPips(s); if (p) return { ...p, seed }; } return buildPips(7); }
  const lv = level != null ? level : isDateSeed(seed) ? weekdayLevel(seed) : 3;
  for (let s = seed; s < seed + 40; s++) { const p = buildPips2(s, lv); if (p) return { ...p, seed }; }
  return { ...buildPips2(7, lv), seed };
}
const practiceSeed = () => 30000000 + Math.floor(Math.random() * 2e9);

// Does a region's rule hold for a set of (all-present) values?
function regionOk(region, vals) {
  if (vals.some((v) => v == null)) return false;
  const sum = vals.reduce((a, v) => a + v, 0);
  const t = region.target;
  switch (region.type) {
    case "sum": return sum === t;
    case "prod": return vals.reduce((a, v) => a * v, 1) === t;
    case "lt": return sum < t;
    case "gt": return sum > t;
    case "eq": return vals.every((v) => v === vals[0]);
    case "neq": return new Set(vals).size === vals.length;
    case "even": return sum % 2 === 0;
    case "odd": return sum % 2 === 1;
    case "prime": return isPrime(sum);
    case "square": return isSq(sum);
    case "mult": return sum > 0 && sum % t === 0;
    case "mean": return sum === t * vals.length;
    case "range": return Math.max(...vals) - Math.min(...vals) === t;
    default: return true;
  }
}
// One-line meaning of each rule, for the legend under the board.
const RULE_HELP = {
  sum: ["=N", "pips add up to N"], lt: ["<N", "total less than N"], gt: [">N", "total more than N"], prod: ["×N", "pips multiply to N"],
  eq: ["all =", "every pip the same"], neq: ["all ≠", "no two pips the same"], even: ["even", "total is even"], odd: ["odd", "total is odd"],
  prime: ["prime", "total is a prime number"], square: ["square", "total is a square number"], mult: ["÷N", "total is a multiple of N"],
  mean: ["avg N", "mean of the pips is N"], range: ["range N", "biggest − smallest = N"],
};
// Domino face: a number, or dots on a 3×3 grid (up to 9, like a double-nine set).
const DOTS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8], [0, 2, 3, 4, 5, 6, 8], [0, 1, 2, 3, 5, 6, 7, 8], [0, 1, 2, 3, 4, 5, 6, 7, 8]];
const faceHtml = (v, dots) => dots && DOTS[v]
  ? `<span class="pips-dots" aria-label="${v}">${Array.from({ length: 9 }, (_, i) => `<i${DOTS[v].includes(i) ? ' class="on"' : ""}></i>`).join("")}</span>`
  : String(v);

export const PIPS_TEST = { buildPips, buildPips2, puzzleForSeed, tileRect, tileCells, growRegions, regionOk, MASKS, LEVELS, orientMask, GEN2_FROM };

export function initPips(root) {
  const panel = root.querySelector(".pips-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };

  const cfg = () => {
    const s = getState(); if (!s.pips) s.pips = {};
    const d = s.pips;
    if (typeof d.played !== "number") d.played = 0;
    if (typeof d.solved !== "number") d.solved = 0;
    if (typeof d.streak !== "number") d.streak = 0;
    if (typeof d.lastWin !== "number") d.lastWin = 0;
    if (typeof d.game !== "object") d.game = null;
    if (d.face !== "dots" && d.face !== "num") d.face = "dots";
    return d;
  };

  let puzzle = null;
  let placements = [];   // [{ dominoId, cells:[ck,ck], vals:[v,v] }]
  let trayLeft = [];     // domino ids still in the tray
  let selId = null;      // selected tray domino id
  let orient = 0;        // 0:h a|b  1:v a/b  2:h b|a  3:v b/a
  let state = null;      // { seed, placements, practice, won }
  let moves = 0;

  const cellVal = () => { const m = {}; placements.forEach((p) => { m[p.cells[0]] = p.vals[0]; m[p.cells[1]] = p.vals[1]; }); return m; };
  const persist = () => { if (state && !state.practice) { state.placements = placements.map((p) => ({ ...p })); state.moves = moves; cfg().game = state; save(); } };

  function startGame(practice, level) {
    const seed = practice ? practiceSeed() : dateSeed();
    puzzle = puzzleForSeed(seed, practice ? level : undefined);
    placements = []; trayLeft = puzzle.tray.map((d) => d.id); selId = null; orient = 0; moves = 0;
    state = { seed, placements: [], practice: !!practice, won: false, startedAt: Date.now() };
    if (!practice) { cfg().game = state; cfg().played += 1; save(); }
    renderGame();
  }

  function resumeOrLobby() {
    const d = cfg();
    if (d.game && d.game.seed === dateSeed() && !d.game.practice) {
      puzzle = puzzleForSeed(d.game.seed);
      placements = (d.game.placements || []).map((p) => ({ ...p }));
      const used = new Set(placements.map((p) => p.dominoId));
      trayLeft = puzzle.tray.map((t) => t.id).filter((id) => !used.has(id));
      state = d.game; selId = null; orient = 0; moves = state.moves || placements.length; renderGame();
      return;
    }
    renderLobby();
  }

  /* ---------- lobby ---------- */
  function renderLobby(flash) {
    panel.innerHTML = "";
    const card = el("div", "pips-lobby");
    card.appendChild(lobbyHero("pips"));
    card.appendChild(el("p", "dojo-eyebrow", "Maths · daily puzzle"));
    card.appendChild(el("h2", "dojo-title", "Maths Pips"));
    card.appendChild(el("p", "dojo-lede", "Place every domino so each coloured region's rule comes true."));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));
    // Never restart today's puzzle: carry on with the board as it was (or show the result).
    const sg = cfg().game, mine = !!(sg && sg.seed === dateSeed() && !sg.practice);
    const go = el("button", "btn primary dojo-begin", mine && sg.won ? "See today's result" : mine ? "Carry on with today's puzzle" : "▶ Play today's puzzle");
    go.addEventListener("click", () => { fx(sound.beep); if (mine) resumeOrLobby(); else startGame(false); });
    card.appendChild(go);
    const today = puzzleForSeed(dateSeed());
    if (today.gen === 2) card.appendChild(el("p", "pips-theme", `Today: <b>${today.levelName}</b> · ${escapeHtml(today.board)} · ${today.cells.length} squares`));
    const strip = el("div", "dl-strip-mount"); card.appendChild(strip); renderDailyStrip(strip, "pips");
    card.appendChild(howToPlay([
      "<b>Drag</b> a domino onto the board, or tap it and then tap a square. Tap it again to pick it back up.",
      "<b>Turn</b> rotates and flips it. The domino you've picked shows how it'll land.",
      "Fill every square and make every region's rule true. Regions glow green when they're right.",
      "A rule can be a <b>sum</b> (=12), a <b>product</b> (×18), <b>less than</b> (&lt;10), <b>all the same</b>, <b>all different</b>, an <b>even, odd, prime or square</b> total, a <b>multiple</b> (÷3), a <b>mean</b> (avg 4) or a <b>range</b>.",
      "Boards come in all shapes: small on Monday, big on Sunday.",
    ]));
    const stats = cfg();
    const sr = el("div", "pips-stats");
    const tile = (v, l) => `<div class="pips-stat"><span class="pips-stat-v">${v}</span><span class="pips-stat-l">${l}</span></div>`;
    sr.innerHTML = tile(stats.played, "Played") + tile(stats.solved, "Solved") + tile((stats.streak || 0) + (stats.streak ? "" : ""), "Streak");
    card.appendChild(sr);
    const prow = el("div", "pips-practice-row");
    prow.appendChild(el("span", "muted", "Practice:"));
    [["Small", 1], ["Medium", 3], ["Big", 6]].forEach(([lbl, lv]) => {
      const b = el("button", "btn ghost pips-practice", lbl);
      b.addEventListener("click", () => { fx(sound.beep); startGame(true, lv); });
      prow.appendChild(b);
    });
    card.appendChild(prow);
    const lbMount = el("div", "pips-board-lb");
    card.appendChild(lbMount);
    renderPuzzleBoard(lbMount, { game: "pips", day: dayNumber(), preview: true });
    panel.appendChild(card);
  }

  /* ---------- game ---------- */
  function renderGame() {
    panel.innerHTML = "";
    const wrap = el("div", "pips-game");
    const top = el("div", "pips-top");
    top.innerHTML = `<span class="pips-ttl">${state.practice ? "Practice puzzle" : "Maths Pips #" + dayNumber()}${puzzle.gen === 2 ? ` <span class="pips-sub">${escapeHtml(puzzle.board)} · ${puzzle.levelName}</span>` : ""}</span>`;
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    top.appendChild(back); wrap.appendChild(top);

    const boardWrap = el("div", "pips-boardwrap");
    const board = el("div", "pips-board");
    board.style.gridTemplateColumns = `repeat(${puzzle.w}, var(--pc))`;
    board.style.setProperty("--cols", puzzle.w);
    boardWrap.appendChild(board); wrap.appendChild(boardWrap);

    // Legend: what each rule on today's board means.
    const types = [...new Set(puzzle.regions.map((r) => r.type))];
    const legend = el("div", "pips-legend");
    legend.innerHTML = types.map((t) => RULE_HELP[t] ? `<span class="pips-leg"><b>${escapeHtml(RULE_HELP[t][0])}</b> ${escapeHtml(RULE_HELP[t][1])}</span>` : "").join("");
    wrap.appendChild(legend);

    const tray = el("div", "pips-tray"); wrap.appendChild(tray);
    const controls = el("div", "pips-controls");
    const turn = el("button", "btn ghost", "↻ Turn");
    const faceBtn = el("button", "btn ghost pips-facebtn", "");
    const syncFace = () => { faceBtn.textContent = cfg().face === "dots" ? "Show numbers" : "Show dots"; };
    faceBtn.addEventListener("click", () => { cfg().face = cfg().face === "dots" ? "num" : "dots"; save(); syncFace(); fx(sound.tick); if (drag) renderGhost(); redraw(); });
    syncFace();
    const msg = el("span", "pips-msg");
    controls.append(turn, faceBtn, msg); wrap.appendChild(controls);
    panel.appendChild(wrap);

    const cellRegion = {}; puzzle.regions.forEach((rg, ri) => rg.cells.forEach((ck) => (cellRegion[ck] = ri)));
    const regionAnchor = puzzle.regions.map((rg) => rg.cells.slice().sort()[0]);

    const flash = (t, cls) => { msg.className = "pips-msg" + (cls ? " " + cls : ""); msg.textContent = t; };

    const dominoOnCell = (ck) => placements.find((p) => p.cells.includes(ck));

    function tryPlace(anchorCk) {
      if (selId == null) { flash("Pick a domino first.", "warn"); return; }
      const [r, c] = anchorCk.split(",").map(Number);
      const horiz = orient % 2 === 0;
      const ck2 = horiz ? key(r, c + 1) : key(r + 1, c);
      const vals = cellRegion; // noop ref
      if (!puzzle.cells.includes(anchorCk) || !puzzle.cells.includes(ck2)) { flash("Doesn't fit there — try Turn.", "bad"); return; }
      if (dominoOnCell(anchorCk) || dominoOnCell(ck2)) { flash("Those squares are taken.", "bad"); return; }
      const d = puzzle.tray.find((t) => t.id === selId);
      const swapped = orient >= 2;
      const v1 = swapped ? d.b : d.a, v2 = swapped ? d.a : d.b;
      placements.push({ dominoId: selId, cells: [anchorCk, ck2], vals: [v1, v2] });
      trayLeft = trayLeft.filter((id) => id !== selId);
      selId = null; moves++; fx(sound.tick); persist(); redraw(); checkWin();
    }
    function pickUp(ck) {
      const p = dominoOnCell(ck); if (!p) return;
      placements = placements.filter((x) => x !== p);
      trayLeft.push(p.dominoId); fx(sound.tick); persist(); redraw();
    }

    // The two cells a domino would cover from an anchor cell in the current
    // orientation, or null if it wouldn't fit (off-board / occupied).
    function targetPair(anchorCk) {
      const [r, c] = anchorCk.split(",").map(Number);
      const horiz = orient % 2 === 0;
      const ck2 = horiz ? key(r, c + 1) : key(r + 1, c);
      if (!puzzle.cells.includes(anchorCk) || !puzzle.cells.includes(ck2)) return null;
      if (dominoOnCell(anchorCk) || dominoOnCell(ck2)) return null;
      return [anchorCk, ck2];
    }

    // Pointer drag: pick a domino up from the tray and drop it on the board, with
    // live highlighting of where it will land. Works for mouse and touch.
    let drag = null;
    const clearHL = () => board.querySelectorAll(".drop-ok, .drop-bad").forEach((c) => c.classList.remove("drop-ok", "drop-bad"));
    function renderGhost() {
      if (!drag) return;
      const d = puzzle.tray.find((t) => t.id === drag.id); if (!d) return;
      let a = d.a, b = d.b; if (orient >= 2) { a = d.b; b = d.a; }
      drag.ghost.className = "pips-dragghost" + (orient % 2 === 1 ? " vert" : "");
      const dots = cfg().face === "dots";
      drag.ghost.innerHTML = `<span class="pips-half">${faceHtml(a, dots)}</span><span class="pips-half">${faceHtml(b, dots)}</span>`;
    }
    function hover(x, y) {
      if (!drag) return;
      clearHL();
      const under = document.elementFromPoint(x, y);
      const cell = under && under.closest ? under.closest(".pips-cell") : null;
      drag.target = null;
      if (!cell || !cell.dataset.cell) return;
      const pair = targetPair(cell.dataset.cell);
      if (pair) { pair.forEach((ck) => board.querySelector(`.pips-cell[data-cell="${ck}"]`)?.classList.add("drop-ok")); drag.target = pair[0]; }
      else cell.classList.add("drop-bad");
    }
    const onMove = (e) => { if (!drag) return; if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true; drag.ghost.style.left = e.clientX + "px"; drag.ghost.style.top = e.clientY + "px"; hover(e.clientX, e.clientY); e.preventDefault(); };
    const onUp = () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      if (!drag) return;
      const { moved, target, id, already } = drag;
      drag.ghost.remove(); clearHL(); drag = null;
      if (moved && target) { selId = id; tryPlace(target); }
      else { selId = already ? null : id; redraw(); }   // a tap toggles selection
    };
    function startDrag(e, id) {
      if (state.won) return;
      drag = { id, already: selId === id, sx: e.clientX, sy: e.clientY, moved: false, target: null, ghost: el("div", "pips-dragghost") };
      selId = id;
      document.body.appendChild(drag.ghost);
      renderGhost();
      drag.ghost.style.left = e.clientX + "px"; drag.ghost.style.top = e.clientY + "px";
      document.addEventListener("pointermove", onMove, { passive: false });
      document.addEventListener("pointerup", onUp);
      redraw();
    }

    function redraw() {
      // board cells
      board.innerHTML = "";
      const vals = cellVal();
      const dots = cfg().face === "dots";
      // region satisfaction (for tinting)
      const regOk = puzzle.regions.map((rg) => regionOk(rg, rg.cells.map((ck) => vals[ck])));
      const regFull = puzzle.regions.map((rg) => rg.cells.every((ck) => vals[ck] != null));
      for (let r = 0; r < puzzle.h; r++) for (let c = 0; c < puzzle.w; c++) {
        const ck = key(r, c);
        if (!puzzle.cells.includes(ck)) { board.appendChild(el("div", "pips-cell pips-void")); continue; }
        const ri = cellRegion[ck];
        // jr/jd bridge the gap to a same-region neighbour so regions read as one blob.
        const join = (cellRegion[key(r, c + 1)] === ri ? " jr" : "") + (cellRegion[key(r + 1, c)] === ri ? " jd" : "");
        const cell = el("div", "pips-cell " + puzzle.regions[ri].color + join + (regFull[ri] ? (regOk[ri] ? " ok" : " nope") : ""));
        cell.dataset.cell = ck;
        const v = vals[ck];
        if (v != null) { const chip = el("div", "pips-pip" + (dots ? " dots" : ""), faceHtml(v, dots)); cell.appendChild(chip); }
        // region badge on its anchor cell
        if (regionAnchor[ri] === ck) { const b = el("span", "pips-badge", puzzle.regions[ri].label); cell.appendChild(b); }
        cell.addEventListener("click", () => { if (state.won) return; if (dominoOnCell(ck)) pickUp(ck); else tryPlace(ck); });
        board.appendChild(cell);
      }
      // tray — the selected domino shows its current orientation (rotated/flipped).
      tray.innerHTML = "";
      if (!trayLeft.length) tray.appendChild(el("p", "muted pips-trayempty", placements.length ? "" : "—"));
      trayLeft.forEach((id) => {
        const d = puzzle.tray.find((t) => t.id === id);
        const sel = id === selId;
        const vert = sel && orient % 2 === 1;
        let a = d.a, b = d.b; if (sel && orient >= 2) { a = d.b; b = d.a; }
        const dom = el("div", "pips-domino" + (sel ? " sel" : "") + (vert ? " vert" : ""));
        dom.setAttribute("role", "button"); dom.tabIndex = 0;
        dom.innerHTML = `<span class="pips-half">${faceHtml(a, dots)}</span><span class="pips-half">${faceHtml(b, dots)}</span>`;
        dom.addEventListener("pointerdown", (e) => { e.preventDefault(); startDrag(e, id); });
        tray.appendChild(dom);
      });
      turn.textContent = "↻ Turn" + (selId != null ? "  (" + ["→", "↓", "←", "↑"][orient] + ")" : "");
    }

    function checkWin() {
      const vals = cellVal();
      const allFilled = puzzle.cells.every((ck) => vals[ck] != null);
      if (!allFilled) return;
      const won = puzzle.regions.every((rg) => regionOk(rg, rg.cells.map((ck) => vals[ck])));
      if (won) { state.won = true; endGame(true); }
      else flash("All placed — but some regions don't match yet.", "warn");
    }

    turn.addEventListener("click", () => { orient = (orient + 1) % 4; fx(sound.tick); if (drag) renderGhost(); redraw(); });

    function endGame(won) {
      state.secs = Math.round((Date.now() - (state.startedAt || Date.now())) / 1000);
      state.score = won ? scorePips(moves, puzzle.nDominoes, state.secs, puzzle.gen === 2 ? puzzle.nDominoes * 8 : 0) : 0;
      if (!state.practice) {
        const d = cfg();
        if (won) {
          d.solved += 1;
          const today = dateSeed(); const y = new Date(); y.setUTCDate(y.getUTCDate() - 1); const yday = y.getUTCFullYear() * 10000 + (y.getUTCMonth() + 1) * 100 + y.getUTCDate();
          d.streak = (d.lastWin === yday) ? (d.streak || 0) + 1 : (d.lastWin === today ? d.streak : 1);
          d.lastWin = today;
        }
        persist(); save();
      }
      renderResults(won);
    }

    redraw();
    if (state.won) renderResults(true);
  }

  /* ---------- results ---------- */
  function renderResults() {
    const wrap = panel.querySelector(".pips-game");
    const old = panel.querySelector(".pips-results"); if (old) old.remove();
    const res = el("div", "pips-results");
    res.appendChild(el("p", "pips-res-ttl", "Solved it!"));
    res.appendChild(el("p", "pips-res-sub muted", `Every region satisfied in ${moves} placement${moves === 1 ? "" : "s"}.`));
    if (typeof state.score === "number") res.appendChild(el("p", "pips-res-score", `${state.score} points`));

    // Spoiler-free share: a green square per solved region + the move count.
    const squares = puzzle.regions.map(() => "🟩").join("");
    const title = state.practice ? "Maths Pips (practice)" : "Maths Pips #" + dayNumber();
    const shareText = `${title}${puzzle.gen === 2 ? " · " + puzzle.board : ""}\n✅ ${puzzle.regions.length} regions · ${moves} moves\n${squares}\n${shareLink("maths-pips")}`;
    const btns = el("div", "pips-res-btns");
    const share = el("button", "btn primary", "Share result");
    share.addEventListener("click", async () => {
      track("share", { game: "pips" }); try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(shareText); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const practice = el("button", "btn ghost", "Practice puzzle");
    practice.addEventListener("click", () => startGame(true, puzzle.level != null ? puzzle.level : 3));
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    btns.append(share, practice, back); res.appendChild(btns);
    if (!state.practice) markDailyDone("pips", state.score || 0, state.score > 0 ? `${state.score.toLocaleString("en-GB")} pts` : "✅");
    const strip = el("div", "dl-strip-mount"); res.appendChild(strip); renderDailyStrip(strip, "pips");

    const lbMount = el("div", "pips-board-lb");
    res.appendChild(lbMount);
    renderPuzzleBoard(lbMount, { game: "pips", day: dayNumber(), score: state.score || 0, secs: state.secs || 0, moves, practice: state.practice });

    wrap.appendChild(res);
    fx(sound.fanfare);
  }

  resumeOrLobby();
}
