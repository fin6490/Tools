// axiomdaily.js — Axiom Daily, the maths daily quiz: a crossword of crossing
// equations (number, operator, number, =, number), partly filled in. Finish it
// with the tiles in the tray (it holds a few decoys too). Every equation must
// come out true. A finished line glows green when it's right and red when it's
// wrong (a wrong line is a slip). Same puzzle for everyone each day, a warm-up
// on Monday and fiendish by Sunday; every daily is checked to have exactly one
// answer and graded so it needs the right amount of thinking. Score: 1000,
// less 50 a slip, 100 a hint and 1 per 2 seconds after the first 30 (never
// below 50). Random practice puzzles at any level.
import { el, escapeHtml } from "./quizkit.js?v=20261216x";
import { getState, save } from "./storage.js?v=20261216x";
import * as sound from "./sound.js?v=20261216x";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261216x";
import { renderDailyStrip, markDailyDone, dayNumber, renderChampionMini } from "./dailies.js?v=20261216x";
import { enabled as supaEnabled } from "./supa.js?v=20261216x";
import { track, shareLink } from "./track.js?v=20261216x";

const GAME = "axiom-daily";
const COLS = 7, ROWS = 9;
// Monday … Sunday. eqs: equations; blanks: number gaps; opBlanks: operator gaps.
export const LEVELS = [
  { name: "Gentle", eqs: 3, ops: "+−", max: 20, blanks: 3, opBlanks: 0, decoys: 1 },
  { name: "Easy", eqs: 3, ops: "+−", max: 30, blanks: 4, opBlanks: 0, decoys: 2 },
  { name: "Steady", eqs: 4, ops: "+−×", max: 40, blanks: 5, opBlanks: 0, decoys: 2 },
  { name: "Medium", eqs: 4, ops: "+−×÷", max: 50, blanks: 5, opBlanks: 1, decoys: 2 },
  { name: "Tricky", eqs: 5, ops: "+−×÷", max: 60, blanks: 6, opBlanks: 1, decoys: 3 },
  { name: "Hard", eqs: 5, ops: "+−×÷", max: 80, blanks: 7, opBlanks: 1, decoys: 3 },
  { name: "Fiendish", eqs: 6, ops: "+−×÷", max: 100, blanks: 8, opBlanks: 2, decoys: 3 },
];
// From 22 Dec 2026 (day 356) the grids get properly harder, and each one is
// graded by a human-style solver before it's used: "direct" gaps can be worked
// out from their own line straight away; "pair" steps need two gaps on a line
// fitted from the tray together; a "crack" means nothing simple is left and
// you have to reason across lines (or try something). maxDirect caps the easy
// ways in; minPairs/minCracks/maxCracks set how much thinking is needed.
// perEq: most number gaps on one line; opWith: an operator gap only goes on a
// line with at most this many number gaps.
export const AXD_V2_DAY = 356;
export const LEVELS2 = [
  { name: "Warm-up", eqs: 4, ops: "+−×", max: 30, blanks: 5, opBlanks: 0, decoys: 2, maxDirect: 2, minPairs: 0, minCracks: 0, maxCracks: 0, opWith: 1 },
  { name: "Easy", eqs: 4, ops: "+−×", max: 40, blanks: 6, opBlanks: 1, decoys: 3, maxDirect: 2, minPairs: 1, minCracks: 0, maxCracks: 0, opWith: 1 },
  { name: "Steady", eqs: 5, ops: "+−×÷", max: 50, blanks: 7, opBlanks: 1, decoys: 3, maxDirect: 2, minPairs: 1, minCracks: 0, maxCracks: 0, opWith: 1 },
  { name: "Medium", eqs: 5, ops: "+−×÷", max: 60, blanks: 8, opBlanks: 2, decoys: 4, maxDirect: 1, minPairs: 2, minCracks: 0, maxCracks: 0, opWith: 1 },
  { name: "Tricky", eqs: 6, ops: "+−×÷", max: 80, blanks: 9, opBlanks: 2, decoys: 4, maxDirect: 1, minPairs: 2, minCracks: 0, maxCracks: 1, opWith: 2 },
  { name: "Hard", eqs: 6, ops: "+−×÷", max: 100, blanks: 10, opBlanks: 2, decoys: 5, maxDirect: 1, minPairs: 2, minCracks: 1, maxCracks: 2, opWith: 2 },
  { name: "Fiendish", eqs: 7, ops: "+−×÷", max: 120, blanks: 11, opBlanks: 3, decoys: 5, maxDirect: 0, minPairs: 2, minCracks: 1, maxCracks: 3, opWith: 2 },
];
export const levelsFor = (p) => (p && p.v2 ? LEVELS2 : LEVELS);
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const levelForDay = (day) => (((day + 2) % 7) + 7) % 7;   // day 1 (1 Jan 2026) was a Thursday
export const scoreOf = (slips, hints, secs) => Math.max(50, 1000 - 50 * slips - 100 * hints - Math.floor(Math.max(0, secs - 30) / 2));

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const calc = (a, op, b) => (op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : b && a % b === 0 ? a / b : NaN);

/* ---------------- puzzle generator ---------------- */
// Every true "a op b = c" for a level, indexed by the value at each number slot.
const listCache = new Map();
function eqIndex(ops, max) {
  const k = ops + max;
  if (listCache.has(k)) return listCache.get(k);
  const idx = new Map(); // "pos:val" (and "any") -> { op: [eq…] }
  const push = (key, eq) => { if (!idx.has(key)) idx.set(key, {}); const m = idx.get(key); (m[eq[1]] = m[eq[1]] || []).push(eq); };
  for (const op of ops) for (let a = 1; a <= max; a++) for (let b = 1; b <= max; b++) {
    if (op === "×" && (a < 2 || b < 2)) continue;
    if (op === "÷" && (b < 2 || a % b)) continue;
    const c = calc(a, op, b);
    if (!(c >= 1 && c <= max) || (op === "÷" && c < 2)) continue;
    const eq = [a, op, b, c];
    push("any", eq); push("0:" + a, eq); push("2:" + b, eq); push("4:" + c, eq);
  }
  listCache.set(k, idx);
  return idx;
}
function pickEq(rng, idx, key) {
  const m = idx.get(key); if (!m) return null;
  const ops = Object.keys(m); if (!ops.length) return null;
  const list = m[ops[Math.floor(rng() * ops.length)]];
  return list[Math.floor(rng() * list.length)];
}

const K = (r, c) => r * COLS + c;
const inside = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;

function tryLayout(rng, L) {
  const idx = eqIndex(L.ops, L.max);
  const grid = new Map(); // key -> { kind: "num"|"op"|"eq", val, eqs: [i], dirs: [] }
  const eqs = [];         // { dir, cells: [key×5], vals: [a, op, b, "=", c] }
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
  const place = (dir, r, c, vals) => {
    const [dr, dc] = dir === "h" ? [0, 1] : [1, 0];
    const cells = [];
    vals.forEach((v, i) => {
      const k = K(r + i * dr, c + i * dc);
      const kind = i === 1 ? "op" : i === 3 ? "eq" : "num";
      const cell = grid.get(k) || { kind, val: v, eqs: [], dirs: [] };
      cell.eqs.push(eqs.length); cell.dirs.push(dir);
      grid.set(k, cell); cells.push(k);
    });
    eqs.push({ dir, cells, vals });
  };
  const canPlace = (dir, r, c, vals, cross) => {
    const [dr, dc] = dir === "h" ? [0, 1] : [1, 0];
    const has = (rr, cc) => inside(rr, cc) && grid.has(K(rr, cc));
    if (has(r - dr, c - dc) || has(r + 5 * dr, c + 5 * dc)) return false;
    for (let i = 0; i < 5; i++) {
      const rr = r + i * dr, cc = c + i * dc;
      if (!inside(rr, cc)) return false;
      const cell = grid.get(K(rr, cc));
      if (i === cross) { if (!cell || cell.kind !== "num" || cell.val !== vals[i] || cell.dirs.includes(dir)) return false; continue; }
      if (cell) return false;
      if (has(rr + dc, cc + dr) || has(rr - dc, cc - dr)) return false;   // nothing touching side-on
    }
    return true;
  };
  const toVals = (e) => [e[0], e[1], e[2], "=", e[3]];
  const first = pickEq(rng, idx, "any");
  const firstH = rng() < 0.5;
  if (firstH) place("h", ri(2, ROWS - 3), ri(0, COLS - 5), toVals(first));
  else place("v", ri(0, ROWS - 5), ri(1, COLS - 2), toVals(first));
  for (let t = 0; t < 400 && eqs.length < L.eqs; t++) {
    const cands = [...grid.entries()].filter(([, v]) => v.kind === "num" && v.dirs.length === 1);
    if (!cands.length) break;
    const [k, cell] = cands[Math.floor(rng() * cands.length)];
    const dir = cell.dirs[0] === "h" ? "v" : "h";
    const cross = [0, 2, 4][ri(0, 2)];
    const e = pickEq(rng, idx, cross + ":" + cell.val);
    if (!e) continue;
    const vals = toVals(e);
    const r0 = Math.floor(k / COLS), c0 = k % COLS;
    const r = dir === "v" ? r0 - cross : r0, c = dir === "h" ? c0 - cross : c0;
    if (canPlace(dir, r, c, vals, cross)) place(dir, r, c, vals);
  }
  return { grid, eqs };
}

// Count the ways (up to 2) to fill the blanks from the tray so every equation holds.
function countSolutions(grid, eqs, blanks, tray) {
  const assign = new Map();
  const used = new Array(tray.length).fill(false);
  const valAt = (k) => (assign.has(k) ? assign.get(k) : grid.get(k).val);
  const eqOk = (e) => {
    const v = e.cells.map((k, i) => (i === 3 ? "=" : assign.has(k) || !blanks.includes(k) ? valAt(k) : undefined));
    if (v.some((x) => x === undefined)) return true;   // not complete yet
    return calc(v[0], v[1], v[2]) === v[4];
  };
  let count = 0;
  const go = (i) => {
    if (count > 1) return;
    if (i === blanks.length) { count++; return; }
    const k = blanks[i], kind = grid.get(k).kind, tried = new Set();
    for (let t = 0; t < tray.length; t++) {
      if (used[t] || tray[t].kind !== kind || tried.has(tray[t].val)) continue;
      tried.add(tray[t].val);
      used[t] = true; assign.set(k, tray[t].val);
      if (grid.get(k).eqs.every((ei) => eqOk(eqs[ei]))) go(i + 1);
      assign.delete(k); used[t] = false;
    }
  };
  go(0);
  return count;
}

// How a person would get through it: { direct, pairs, cracks } (see LEVELS2).
function gradePuzzle(grid, eqs, blanks, tray) {
  const isBlank = new Set(blanks), known = new Map();
  const left = tray.map((t) => ({ kind: t.kind, val: t.val, used: false }));
  const val = (k) => (isBlank.has(k) ? known.get(k) : grid.get(k).val);
  const unk = (e) => e.cells.filter((k, i) => i !== 3 && isBlank.has(k) && !known.has(k));
  const take = (kind, v) => { const t = left.find((x) => !x.used && x.kind === kind && x.val === v); if (t) t.used = true; };
  const holds = (vals) => calc(vals[0], vals[1], vals[2]) === vals[4];
  // values the tray could put in cell i of e (the rest of e as currently known)
  const options = (e, i, vals) => {
    const kind = i === 1 ? "op" : "num", out = new Set();
    left.forEach((t) => { if (t.used || t.kind !== kind || out.has(t.val)) return; const v = vals.slice(); v[i] = t.val; if (holds(v)) out.add(t.val); });
    return [...out];
  };
  const lineVals = (e) => e.cells.map((k, j) => (j === 3 ? "=" : val(k)));
  // a line with one gap where only one tray tile fits: [cell, value] or null
  const single = (e) => {
    const u = unk(e); if (u.length !== 1) return null;
    const i = e.cells.indexOf(u[0]), o = options(e, i, lineVals(e));
    return o.length === 1 ? [u[0], o[0], i === 1 ? "op" : "num"] : null;
  };
  const direct = new Set(eqs.map(single).filter(Boolean).map((m) => m[0])).size;   // easy ways in at the start
  let pairs = 0, cracks = 0;
  while (known.size < blanks.length) {
    let moved = false;
    for (const e of eqs) { const m = single(e); if (m) { known.set(m[0], m[1]); take(m[2], m[1]); moved = true; break; } }
    if (moved) continue;
    for (const e of eqs) {   // a line with two gaps: every tray pair that fits agrees on one of them
      const u = unk(e); if (u.length !== 2) continue;
      const [i1, i2] = u.map((k) => e.cells.indexOf(k)), vals = lineVals(e);
      const k1 = i1 === 1 ? "op" : "num", k2 = i2 === 1 ? "op" : "num";
      const fits = [];
      left.forEach((a, ia) => { if (a.used || a.kind !== k1) return; left.forEach((b, ib) => { if (ib === ia || b.used || b.kind !== k2) return; const v = vals.slice(); v[i1] = a.val; v[i2] = b.val; if (holds(v)) fits.push([a.val, b.val]); }); });
      if (!fits.length) continue;
      if (fits.every((f) => f[0] === fits[0][0])) { known.set(u[0], fits[0][0]); take(k1, fits[0][0]); moved = true; break; }
      if (fits.every((f) => f[1] === fits[0][1])) { known.set(u[1], fits[0][1]); take(k2, fits[0][1]); moved = true; break; }
    }
    if (moved) { pairs++; continue; }
    cracks++;                // stuck: fill one gap from the answer and carry on
    const k = blanks.find((b) => !known.has(b));
    known.set(k, grid.get(k).val); take(grid.get(k).kind, grid.get(k).val);
  }
  return { direct, pairs, cracks };
}

export function buildPuzzle(seed, level, v2 = false) {
  const L = (v2 ? LEVELS2 : LEVELS)[level];
  const rng = mulberry32((seed >>> 0) ^ 0xa710d);
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
  const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  for (let attempt = 0; attempt < 400; attempt++) {
    const { grid, eqs } = tryLayout(rng, L);
    if (eqs.length < L.eqs && !(attempt > 200 && eqs.length >= L.eqs - 1)) continue;
    for (let pick = 0; pick < 25; pick++) {
      const nums = [...grid.entries()].filter(([, v]) => v.kind === "num");
      const cross = shuffle(nums.filter(([, v]) => v.dirs.length === 2).map(([k]) => k));
      const other = shuffle(nums.filter(([, v]) => v.dirs.length === 1).map(([k]) => k));
      const want = Math.min(L.blanks, nums.length - eqs.length);
      const nCross = Math.min(cross.length, Math.ceil(want / 2));
      const order = [...cross.slice(0, nCross), ...shuffle([...cross.slice(nCross), ...other])];
      const perEq = new Array(eqs.length).fill(0);
      const blanks = [];
      for (const k of order) {
        if (blanks.length >= want) break;
        const es = grid.get(k).eqs;
        if (es.some((ei) => perEq[ei] >= (L.perEq || 2))) continue;     // every equation keeps a given number
        es.forEach((ei) => perEq[ei]++); blanks.push(k);
      }
      if (blanks.length < want) continue;
      // operator gaps, in equations with at most one number gap
      const opEqs = shuffle(eqs.map((_, i) => i).filter((i) => perEq[i] <= (L.opWith || 1))).slice(0, L.opBlanks);
      opEqs.forEach((i) => { blanks.push(eqs[i].cells[1]); perEq[i]++; });
      if (perEq.some((n) => n === 0)) continue;           // every equation has something to fill
      const tray = blanks.map((k) => ({ kind: grid.get(k).kind, val: grid.get(k).val }));
      const have = new Set(tray.filter((t) => t.kind === "num").map((t) => t.val));
      const decoys = [];
      for (let d = 0, guard = 0; d < L.decoys && guard < 60; guard++) {
        if (L.opBlanks && d === 0 && L.ops.length > 2) {
          const usedOps = tray.filter((t) => t.kind === "op").map((t) => t.val);
          const spare = [...L.ops].filter((o) => !usedOps.includes(o));
          if (spare.length) { decoys.push({ kind: "op", val: spare[ri(0, spare.length - 1)] }); d++; continue; }
        }
        const base = tray.filter((t) => t.kind === "num")[ri(0, tray.filter((t) => t.kind === "num").length - 1)].val;
        const v = base + [-10, -2, -1, 1, 2, 10][ri(0, 5)];
        if (v < 1 || v > L.max || have.has(v)) continue;
        have.add(v); decoys.push({ kind: "num", val: v }); d++;
      }
      const full = shuffle([...tray, ...decoys]).sort((a, b) => (a.kind === b.kind ? (a.kind === "num" ? a.val - b.val : "+−×÷".indexOf(a.val) - "+−×÷".indexOf(b.val)) : a.kind === "num" ? -1 : 1));
      if (v2 && opEqs.length < L.opBlanks) continue;
      if (countSolutions(grid, eqs, blanks, full) !== 1) continue;
      let grade = null;
      if (v2) {
        grade = gradePuzzle(grid, eqs, blanks, full);
        if (grade.direct > L.maxDirect || grade.pairs < L.minPairs || grade.cracks < L.minCracks || grade.cracks > L.maxCracks) continue;
      }
      const cells = {};
      grid.forEach((v, k) => { cells[k] = { kind: v.kind, val: v.val, eqs: v.eqs.slice(), blank: blanks.includes(k) }; });
      const out = { seed, level, cells, eqs: eqs.map((e) => ({ dir: e.dir, cells: e.cells.slice() })), blanks, tiles: full.map((t, i) => ({ id: i, kind: t.kind, val: t.val })) };
      if (v2) { out.v2 = true; out.grade = grade; }
      return out;
    }
  }
  return null;
}
// Today's puzzle (and a safety net: an easier level if a seed won't build).
export function puzzleForDay(day) {
  const lv = levelForDay(day), v2 = day >= AXD_V2_DAY;
  for (let s = 0; s < 20; s++) {
    const p = buildPuzzle((Math.imul(day, 2654435761) >>> 0) + s * 7919, Math.max(0, lv - Math.floor(s / (v2 ? 8 : 5))), v2);
    if (p) return p;
  }
  return buildPuzzle(day, 0, v2) || buildPuzzle(day, 0);
}
export const AXD_TEST = { buildPuzzle, puzzleForDay, levelForDay, scoreOf, countSolutions, calc, gradePuzzle, LEVELS2 };

/* ---------------- the game ---------------- */
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function initAxiomDaily(root) {
  const panel = root.querySelector(".axiomdaily-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };
  const cfg = () => { const s = getState(); if (!s.axiomDaily) s.axiomDaily = { streak: 0, last: 0, played: 0, solved: 0 }; return s.axiomDaily; };
  const savedDaily = () => { const d = cfg().daily; return d && d.day === dayNumber() ? d : null; };

  let g = null, tick = null;

  function persist() {
    if (!g || g.mode !== "daily") return;
    cfg().daily = { day: g.day, place: { ...g.place }, locked: g.locked.slice(), slips: g.slips, hints: g.hints, startedAt: g.startedAt, secs: g.secs, over: g.over, solved: g.solved, score: g.score };
    save();
  }

  /* ----- lobby ----- */
  function renderLobby() {
    stopTick();
    panel.innerHTML = "";
    g = null;
    const day = dayNumber(), lv = levelForDay(day), LV = day >= AXD_V2_DAY ? LEVELS2 : LEVELS;
    const card = el("div", "axd-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Maths daily quiz"));
    card.appendChild(el("h2", "dojo-title", `Axiom Daily <span class="dojo-title-sub">(maths daily quiz)</span>`));
    const strip = el("div", "dl-strip-mount"); card.appendChild(strip); renderDailyStrip(strip, GAME);
    card.appendChild(el("p", "dojo-lede", "A crossword made of sums. Each line across or down is an equation, and some tiles are missing. Finish the grid using <b>only the tiles in the tray</b> (watch out, a few are decoys) so every equation is true."));
    card.appendChild(sampleFig());
    const sd = savedDaily();
    card.appendChild(el("p", "axd-level", `Today: <b>${LV[lv].name}</b> <span class="muted">(${WEEKDAYS[lv]}'s level · ${LV === LEVELS2 ? "a warm-up on Monday, fiendish by Sunday" : "gentle on Monday, fiendish by Sunday"})</span>`));
    const btns = el("div", "mg-lobby-btns");
    const go = el("button", "btn primary dojo-begin", sd && sd.over ? "See today's result" : sd ? "Carry on with today's grid" : "▶ Play today's quiz");
    go.addEventListener("click", () => { fx(sound.beep); startDaily(); });
    btns.appendChild(go);
    card.appendChild(btns);
    const prac = el("div", "axd-prac");
    prac.appendChild(el("span", "muted", "Practice:"));
    [0, 3, 6].forEach((l) => {
      const b = el("button", "btn ghost axd-pracbtn", LEVELS2[l].name);
      b.addEventListener("click", () => { fx(sound.beep); startPractice(l); });
      prac.appendChild(b);
    });
    card.appendChild(prac);
    const cs = cfg();
    if (sd && sd.over) card.appendChild(el("p", "dojo-hint", sd.solved ? `✓ Solved today in ${fmtTime(sd.secs)}: ${sd.score} points. A new grid comes at midnight (UK time).` : "Today's grid is done. A new one comes at midnight (UK time)."));
    if (cs.streak > 0) card.appendChild(el("p", "dojo-hint", `Daily streak: ${cs.streak} ${cs.streak === 1 ? "day" : "days"}.`));
    const lb = el("div", "axd-board-lb"); card.appendChild(lb);
    renderPuzzleBoard(lb, { game: GAME, day, preview: true });
    panel.appendChild(card);
  }
  // A little worked example for the lobby (not today's puzzle).
  function sampleFig() {
    const fig = el("div", "axd-sample");
    fig.setAttribute("aria-hidden", "true");
    const row = (cells) => `<div class="axd-srow">${cells.map((c) => `<span class="axd-s ${c[0]}">${c[1]}</span>`).join("")}</div>`;
    fig.innerHTML = row([["n", "6"], ["o", "×"], ["slot", "?"], ["o", "="], ["n", "24"]]) + `<span class="axd-sarrow">tray:</span>` + row([["t", "3"], ["t on", "4"], ["t", "5"]]);
    return fig;
  }

  /* ----- game ----- */
  function newGame(mode, puzzle, day) {
    return { mode, day, p: puzzle, place: {}, locked: [], slips: 0, hints: 0, startedAt: Date.now(), secs: 0, over: false, solved: false, score: 0, selTile: null, selSlot: null, bad: new Set() };
  }
  // Today's grid, built once and kept (the hardest days take a moment to build).
  function todaysPuzzle(day) {
    const KEY = "spindeck.axdToday";
    try { const c = JSON.parse(localStorage.getItem(KEY) || "null"); if (c && c.day === day && c.v === 2 && c.p) return c.p; } catch {}
    const p = puzzleForDay(day);
    try { localStorage.setItem(KEY, JSON.stringify({ day, v: 2, p })); } catch {}
    return p;
  }
  function startDaily() {
    const day = dayNumber();
    const p = todaysPuzzle(day);
    g = newGame("daily", p, day);
    const sd = savedDaily();
    if (sd) Object.assign(g, { place: { ...(sd.place || {}) }, locked: (sd.locked || []).slice(), slips: sd.slips || 0, hints: sd.hints || 0, startedAt: sd.startedAt || g.startedAt, secs: sd.secs || 0, over: !!sd.over, solved: !!sd.solved, score: sd.score || 0 });
    else { cfg().played = (cfg().played || 0) + 1; persist(); }
    buildShell();
  }
  function startPractice(level) {
    let p = null;
    for (let i = 0; i < 10 && !p; i++) p = buildPuzzle((Math.random() * 2 ** 31) >>> 0, level, true);
    for (let i = 0; i < 10 && !p; i++) p = buildPuzzle((Math.random() * 2 ** 31) >>> 0, Math.max(0, level - 1), true);
    g = newGame("practice", p, 0);
    buildShell();
  }

  const q = (s) => panel.querySelector(s);
  const tileById = (id) => g.p.tiles[id];
  const valAt = (k) => { const c = g.p.cells[k]; if (!c.blank) return c.val; const id = g.place[k]; return id == null ? undefined : tileById(id).val; };
  const placedIds = () => new Set(Object.values(g.place));
  // "ok" | "bad" | "" for each equation
  const eqState = (e) => {
    const v = e.cells.map((k, i) => (i === 3 ? "=" : valAt(k)));
    if (v.some((x) => x === undefined)) return "";
    return calc(v[0], v[1], v[2]) === v[4] ? "ok" : "bad";
  };
  const solution = (k) => g.p.cells[k].val;

  function stopTick() { if (tick) { clearInterval(tick); tick = null; } }
  function buildShell() {
    stopTick();
    panel.innerHTML = "";
    const L = levelsFor(g.p)[g.p.level];
    const wrap = el("div", "axd-game");
    wrap.innerHTML = `
      <div class="dojo-toprow">
        <span class="dojo-set">${g.mode === "daily" ? `Axiom Daily #${g.day}` : "Practice"} · ${escapeHtml(L.name)}</span>
        <span class="axd-clock" aria-label="Time">0:00</span>
        <button class="btn ghost axd-back" type="button">Back</button>
      </div>
      <p class="axd-help muted">Tap a tile, then a gap. Tap a placed tile to take it back.</p>
      <div class="axd-board" role="grid" aria-label="Equation grid"></div>
      <p class="axd-status" aria-live="polite"></p>
      <div class="axd-tray" aria-label="Your tiles"></div>
      <div class="axd-actions"></div>
      <div class="axd-results"></div>`;
    panel.appendChild(wrap);
    q(".axd-back").addEventListener("click", () => { fx(sound.beep); renderLobby(); });
    paint();
    if (g.over) renderResults();
    else {
      const clock = q(".axd-clock");
      const upd = () => { if (clock && g && !g.over) clock.textContent = fmtTime(Math.round((Date.now() - g.startedAt) / 1000)); };
      upd(); tick = setInterval(() => { if (!clock.isConnected) { stopTick(); return; } upd(); }, 1000);
    }
  }

  function paint() {
    const board = q(".axd-board"); if (!board) return;
    const keys = Object.keys(g.p.cells).map(Number);
    const rs = keys.map((k) => Math.floor(k / COLS)), cs = keys.map((k) => k % COLS);
    const r0 = Math.min(...rs), r1 = Math.max(...rs), c0 = Math.min(...cs), c1 = Math.max(...cs);
    board.style.setProperty("--axd-cols", c1 - c0 + 1);
    const state = g.p.eqs.map(eqState);
    board.innerHTML = "";
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const k = K(r, c), cell = g.p.cells[k];
      if (!cell) { board.appendChild(el("span", "axd-cell void")); continue; }
      const st = cell.eqs.map((i) => state[i]);
      const lineCls = st.includes("bad") ? " bad" : st.includes("ok") ? " ok" : "";
      if (!cell.blank) {
        const sym = cell.kind === "num" ? cell.val : cell.val;
        board.appendChild(el("span", `axd-cell given ${cell.kind}${lineCls}`, String(sym)));
        continue;
      }
      const id = g.place[k];
      const b = el("button", `axd-cell slot ${cell.kind}${lineCls}${id != null ? " filled" : ""}${g.locked.includes(k) ? " locked" : ""}${g.selSlot === k ? " sel" : ""}${g.over && !g.solved ? " reveal" : ""}`);
      b.type = "button";
      b.dataset.k = k;
      if (g.over && !g.solved && id == null) b.textContent = String(solution(k));
      else b.textContent = id != null ? String(tileById(id).val) : "";
      b.setAttribute("aria-label", id != null ? `Gap holding ${tileById(id).val}` : cell.kind === "op" ? "Empty operator gap" : "Empty number gap");
      if (g.over) b.disabled = true;
      b.addEventListener("click", () => tapSlot(k));
      board.appendChild(b);
    }
    paintTray();
    paintActions();
  }

  function paintTray() {
    const tray = q(".axd-tray"); if (!tray) return;
    tray.innerHTML = "";
    if (g.over) return;
    const used = placedIds();
    g.p.tiles.forEach((t) => {
      const b = el("button", `axd-tile ${t.kind}${used.has(t.id) ? " used" : ""}${g.selTile === t.id ? " sel" : ""}`, String(t.val));
      b.type = "button";
      b.disabled = used.has(t.id);
      b.setAttribute("aria-pressed", g.selTile === t.id ? "true" : "false");
      b.addEventListener("click", () => tapTile(t.id));
      tray.appendChild(b);
    });
  }
  function paintActions() {
    const box = q(".axd-actions"); if (!box) return;
    box.innerHTML = "";
    if (g.over) return;
    const hint = el("button", "btn ghost axd-hint", `💡 Hint <span class="muted">(−100)</span>`);
    hint.type = "button";
    hint.addEventListener("click", useHint);
    const give = el("button", "btn ghost axd-giveup", "Show answer");
    give.type = "button";
    give.addEventListener("click", () => { if (confirm("Show the answer? Today's quiz will end with no points.")) finish(false); });
    box.append(hint, give);
  }
  function setStatus(msg, cls = "") { const s = q(".axd-status"); if (s) { s.textContent = msg; s.className = "axd-status " + cls; } }

  function tapTile(id) {
    if (g.over) return;
    if (g.selSlot != null) { const k = g.selSlot; g.selSlot = null; put(k, id); return; }
    g.selTile = g.selTile === id ? null : id;
    fx(sound.tick);
    paint();
  }
  function tapSlot(k) {
    if (g.over || g.locked.includes(k)) { if (g.locked.includes(k)) setStatus("That one's a hint, so it stays.", "warn"); return; }
    if (g.selTile != null) { const id = g.selTile; g.selTile = null; put(k, id); return; }
    if (g.place[k] != null) { delete g.place[k]; g.selSlot = null; fx(sound.tick); setStatus(""); persist(); paint(); return; }
    g.selSlot = g.selSlot === k ? null : k;
    paint();
  }
  function put(k, id) {
    const t = tileById(id), cell = g.p.cells[k];
    if (t.kind !== cell.kind) { setStatus(cell.kind === "op" ? "That gap needs an operator: + − × or ÷." : "That gap needs a number.", "warn"); fx(sound.buzz); paint(); return; }
    const before = g.p.eqs.map(eqState);
    // move the tile if it was already placed somewhere else
    Object.keys(g.place).forEach((kk) => { if (g.place[kk] === id) delete g.place[kk]; });
    g.place[k] = id;
    const after = g.p.eqs.map(eqState);
    let newBad = 0, newOk = 0;
    after.forEach((s, i) => { if (s === "bad" && before[i] !== "bad" && cell.eqs.includes(i)) newBad++; if (s === "ok" && before[i] !== "ok") newOk++; });
    if (newBad) { g.slips += newBad; fx(sound.buzz); setStatus(newBad > 1 ? "✗ Those two don't add up." : "✗ That line doesn't work.", "bad"); }
    else if (newOk) { fx(sound.beep); setStatus("✓ That line works!", "ok"); }
    else { fx(sound.tick); setStatus(""); }
    if (after.every((s) => s === "ok") && g.p.blanks.every((b) => g.place[b] != null)) { finish(true); return; }
    persist();
    paint();
    if (newBad) cell.eqs.forEach((i) => g.p.eqs[i].cells.forEach((kk) => { const n = q(`.axd-cell[data-k="${kk}"]`); if (n) n.classList.add("shake"); }));
  }
  function useHint() {
    if (g.over) return;
    // the first gap (in reading order) that's empty or wrong
    const k = g.p.blanks.slice().sort((a, b) => a - b).find((b) => g.place[b] == null || tileById(g.place[b]).val !== solution(b));
    if (k == null) return;
    const used = placedIds();
    // a tray tile with the right value: prefer a free one, else take it from a wrong spot
    let t = g.p.tiles.find((x) => x.kind === g.p.cells[k].kind && x.val === solution(k) && !used.has(x.id));
    if (!t) t = g.p.tiles.find((x) => x.kind === g.p.cells[k].kind && x.val === solution(k));
    Object.keys(g.place).forEach((kk) => { if (g.place[kk] === t.id) delete g.place[kk]; });
    g.place[k] = t.id;
    g.locked.push(k);
    g.hints += 1;
    g.selTile = null; g.selSlot = null;
    fx(sound.beep);
    setStatus(`💡 That gap is ${t.val}.`, "ok");
    if (g.p.eqs.every((e) => eqState(e) === "ok") && g.p.blanks.every((b) => g.place[b] != null)) { finish(true); return; }
    persist();
    paint();
  }

  function finish(solved) {
    stopTick();
    g.over = true; g.solved = solved; g.selTile = null; g.selSlot = null;
    g.secs = Math.round((Date.now() - g.startedAt) / 1000);
    g.score = solved ? scoreOf(g.slips, g.hints, g.secs) : 0;
    if (g.mode === "daily") {
      const cs = cfg();
      if (solved) {
        cs.solved = (cs.solved || 0) + 1;
        if (cs.last !== g.day) { cs.streak = cs.last === g.day - 1 ? (cs.streak || 0) + 1 : 1; cs.last = g.day; }
      }
      persist();
    }
    fx(solved ? sound.fanfare : sound.buzz);
    setStatus("");
    paint();
    renderResults();
  }

  function shareText() {
    const keys = Object.keys(g.p.cells).map(Number);
    const rs = keys.map((k) => Math.floor(k / COLS)), cs = keys.map((k) => k % COLS);
    const rows = [];
    for (let r = Math.min(...rs); r <= Math.max(...rs); r++) {
      let s = "";
      for (let c = Math.min(...cs); c <= Math.max(...cs); c++) {
        const cell = g.p.cells[K(r, c)];
        s += !cell ? "⬛" : !cell.blank ? "⬜" : g.locked.includes(K(r, c)) ? "🟨" : g.solved ? "🟩" : "🟥";
      }
      rows.push(s);
    }
    const title = g.mode === "daily" ? `Axiom Daily #${g.day}` : "Axiom Daily (practice)";
    const line = g.solved ? `${fmtTime(g.secs)} · ${g.slips} slip${g.slips === 1 ? "" : "s"}${g.hints ? ` · ${g.hints} hint${g.hints === 1 ? "" : "s"}` : ""} · ${g.score} pts` : "not solved";
    return `${title} · ${levelsFor(g.p)[g.p.level].name}\n${line}\n${rows.join("\n")}\n${shareLink("maths-daily-quiz")}`;
  }

  function renderResults() {
    const box = q(".axd-results"); if (!box) return;
    box.innerHTML = "";
    const help = q(".axd-help"); if (help) help.hidden = true;
    if (g.solved) {
      box.appendChild(el("p", "conn-res-ttl", g.slips === 0 && g.hints === 0 ? "🌟 Flawless!" : "Solved!"));
      box.appendChild(el("p", "conn-res-score", `${g.score} points`));
      box.appendChild(el("p", "muted axd-res-sub", `${fmtTime(g.secs)} · ${g.slips} slip${g.slips === 1 ? "" : "s"} (−${50 * g.slips}) · ${g.hints} hint${g.hints === 1 ? "" : "s"} (−${100 * g.hints}) · time −${Math.floor(Math.max(0, g.secs - 30) / 2)}`));
    } else {
      box.appendChild(el("p", "conn-res-ttl", "Here's the answer"));
      box.appendChild(el("p", "muted axd-res-sub", "The missing tiles are filled in above. Try a practice grid, and come back for tomorrow's."));
    }
    const btns = el("div", "conn-res-btns");
    const share = el("button", "btn primary", "Share result");
    share.addEventListener("click", async () => {
      const text = shareText();
      track("share", { game: "axiom-daily" }); try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(text); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const again = el("button", "btn ghost", "Practice grid");
    again.addEventListener("click", () => startPractice(g.p.level));
    const back = el("button", "btn ghost", "Back");
    back.addEventListener("click", () => renderLobby());
    btns.append(share, again, back);
    box.appendChild(btns);
    if (g.mode === "daily") {
      markDailyDone(GAME, g.score, g.solved ? `✓ ${fmtTime(g.secs)}` : "✗");
      const lb = el("div", "axd-board-lb"); box.appendChild(lb);
      const champ = el("div", "dl-champ-mount"); champ.hidden = true;
      const strip = el("div", "dl-strip-mount");
      box.append(champ, strip);
      renderDailyStrip(strip, GAME);
      let shown = false;
      const showChamp = () => { if (!shown && supaEnabled) { shown = true; renderChampionMini(champ, { currentId: GAME }).catch(() => {}); } };
      renderPuzzleBoard(lb, { game: GAME, day: g.day, score: g.score, secs: g.secs, moves: g.slips, onPosted: showChamp });
      setTimeout(showChamp, 4000);
    }
  }

  renderLobby();
}
