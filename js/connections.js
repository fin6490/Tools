// connections.js — Maths Connections: a daily NYT-Connections-style puzzle with a
// maths twist. Sixteen tiles hide four groups of four (square numbers, primes,
// multiples of 7, types of triangle…). Find all four groups; four mistakes
// allowed. Puzzles are generated correct-by-construction and seeded by the date,
// so everyone gets the same daily and it's always uniquely solvable: every tile
// belongs to exactly ONE of the four chosen categories (checked with real maths
// predicates), while still looking like it could belong to others — the traps.
// Zero deps, local only; spoiler-free shareable result grid. Resumes mid-puzzle.
import { el, escapeHtml } from "./quizkit.js?v=20261214y";
import { getState, save } from "./storage.js?v=20261214y";
import * as sound from "./sound.js?v=20261214y";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261214y";
import { renderDailyStrip, markDailyDone } from "./dailies.js?v=20261214y";

// Points for a finished puzzle: 1000 for solving, +200 for a flawless run,
// −120 per mistake, and a small time penalty (−1 per 2s, capped). A failed
// puzzle still scores for groups found, always below any solve.
function scoreConn(won, mistakes, secs, groupsFound) {
  if (!won) return groupsFound * 60;
  const s = 1000 + (mistakes === 0 ? 200 : 0) - mistakes * 120 - Math.min(400, Math.floor((secs || 0) / 2));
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
const dateSeed = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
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
  { id: "average", label: "Types of average", diff: 2, pool: ["Mean", "Median", "Mode", "Range"] },
  { id: "prefix", label: "Metric prefixes", diff: 3, pool: ["Kilo", "Centi", "Milli", "Mega", "Deci", "Giga", "Nano"] },
  { id: "op", label: "The four operations", diff: 0, pool: ["Add", "Subtract", "Multiply", "Divide"] },
  { id: "polygon", label: "Polygons", diff: 2, pool: ["Pentagon", "Hexagon", "Heptagon", "Octagon", "Nonagon", "Decagon"] },
];
// Give concept categories a membership test (word is in the pool) so the same
// exclusion machinery guarantees disjoint groups.
for (const c of CONCEPT_CATS) { const set = new Set(c.pool.map((w) => w.toLowerCase())); c.test = (v) => typeof v === "string" && set.has(v.toLowerCase()); }

const COLORS = ["yellow", "green", "blue", "purple"];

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
// A guaranteed puzzle: a few seeds always generate, so fall back if one is unlucky.
function puzzleForSeed(seed) {
  for (let s = seed; s < seed + 50; s++) { const p = buildPuzzle(s); if (p) return { ...p, seed }; }
  return buildPuzzle(1234567);
}

export const CONN_TEST = { buildPuzzle, puzzleForSeed, NUM_CATS, CONCEPT_CATS, isPrime, isFib, isTri, factorCount };

export function initConnections(root) {
  const panel = root.querySelector(".connections-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };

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

  function startGame(practice) {
    const seed = practice ? ((Math.floor(Math.random() * 2 ** 31) >>> 0) || 7) : dateSeed();
    puzzle = puzzleForSeed(seed);
    state = { seed, found: [], history: [], mistakes: 0, over: false, won: false, practice: !!practice, startedAt: Date.now() };
    selection = [];
    if (!practice) { cfg().game = state; cfg().played += 1; save(); }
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
    card.appendChild(el("p", "dojo-eyebrow", "Maths · daily puzzle"));
    card.appendChild(el("h2", "dojo-title", "Maths Connections"));
    const strip = el("div", "dl-strip-mount"); card.appendChild(strip); renderDailyStrip(strip, "connections");
    card.appendChild(el("p", "dojo-lede", "Find four hidden groups of four. Every tile — a number, shape or term — belongs to exactly one group, like <b>square numbers</b>, <b>primes</b>, <b>multiples of 7</b> or <b>types of triangle</b>. But some tiles look like they'd fit elsewhere: those are the traps. You get four mistakes. A new puzzle every day."));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));

    const how = el("div", "conn-how");
    how.innerHTML = `<p class="conn-how-ttl">How to play</p>
      <ul class="conn-how-list">
        <li>Pick <b>four</b> tiles you think share a hidden maths connection, then press <b>Submit</b>.</li>
        <li>Get all four right and the group locks in, colour-coded from easiest (yellow) to trickiest (purple).</li>
        <li><b>Four mistakes</b> and the puzzle ends. If three of your four are in one group, you'll be told “one away”.</li>
        <li>Watch out — many tiles look like they belong in more than one group. Only one is correct.</li>
      </ul>`;
    card.appendChild(how);

    const go = el("button", "btn primary dojo-begin", "▶ Play today's puzzle");
    go.addEventListener("click", () => { fx(sound.beep); startGame(false); });
    card.appendChild(go);

    const stats = cfg();
    const sr = el("div", "conn-stats");
    const tile = (v, l) => `<div class="conn-stat"><span class="conn-stat-v">${v}</span><span class="conn-stat-l">${l}</span></div>`;
    sr.innerHTML = tile(stats.played, "Played") + tile(stats.solved, "Solved") + tile((stats.streak || 0) + (stats.streak ? "" : ""), "Streak");
    card.appendChild(sr);

    const practice = el("button", "btn ghost conn-practice", "Random practice puzzle");
    practice.addEventListener("click", () => { fx(sound.beep); startGame(true); });
    card.appendChild(practice);

    const lbMount = el("div", "conn-board-lb");
    card.appendChild(lbMount);
    renderPuzzleBoard(lbMount, { game: "connections", day: dayNumber(), preview: true });

    panel.appendChild(card);
  }

  /* ---------- game ---------- */
  function renderGame() {
    panel.innerHTML = "";
    const wrap = el("div", "conn-game");
    const top = el("div", "conn-top");
    top.innerHTML = `<span class="conn-ttl">${state.practice ? "Practice puzzle" : "Maths Connections #" + dayNumber()}</span>`;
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
    panel.appendChild(wrap);

    const remainingTiles = () => shuffleR(mulberry32((state.seed + state.found.length) >>> 0), puzzle.tiles.filter((t) => !state.found.includes(t.group)));
    let display = remainingTiles();
    let busy = false; // true during the correct-group lock-in animation

    const renderSolved = () => {
      solvedBox.innerHTML = "";
      state.found.forEach((gi) => {
        const g = puzzle.groups[gi];
        const row = el("div", "conn-group conn-" + g.color);
        row.innerHTML = `<span class="conn-group-ttl">${escapeHtml(g.label)}</span><span class="conn-group-items">${g.members.map(escapeHtml).join(" · ")}</span>`;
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
        const b = el("button", "conn-tile" + (selection.includes(t.text) ? " sel" : ""), escapeHtml(t.text));
        b.disabled = state.over;
        b.addEventListener("click", () => {
          if (state.over || busy) return;
          const i = selection.indexOf(t.text);
          if (i >= 0) selection.splice(i, 1);
          else { if (selection.length >= 4) return; selection.push(t.text); }
          fx(sound.tick); renderBoard(); syncSubmit();
        });
        board.appendChild(b);
      });
    };
    const syncSubmit = () => { submitBtn.disabled = state.over || selection.length !== 4; };
    const flash = (text, cls) => { msg.hidden = false; msg.className = "conn-msg" + (cls ? " " + cls : ""); msg.textContent = text; };

    const endGame = (won) => {
      state.over = true; state.won = won;
      state.secs = Math.round((Date.now() - (state.startedAt || Date.now())) / 1000);
      state.score = scoreConn(won, state.mistakes, state.secs, state.found.length);
      if (!state.practice) {
        const d = cfg();
        if (won) {
          d.solved += 1;
          const today = dateSeed();
          const y = new Date(); y.setDate(y.getDate() - 1); const yday = y.getFullYear() * 10000 + (y.getMonth() + 1) * 100 + y.getDate();
          d.streak = (d.lastWin === yday) ? (d.streak || 0) + 1 : (d.lastWin === today ? d.streak : 1);
          d.lastWin = today;
        }
        persist(); save();
      }
      renderResults(won);
    };

    const submit = () => {
      if (state.over || selection.length !== 4) return;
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
          renderSolved(); renderBoard(); syncSubmit();
          if (state.found.length === 4) { endGame(true); return; }
          flash(["Nice!", "Got it!", "Sharp!", "Deep cut!"][state.found.length - 1] || "Solved!", "ok");
        }, 560);
      } else {
        state.mistakes += 1; fx(sound.buzz);
        persist();
        renderDots();
        // jump + shake the four selected tiles
        [...board.querySelectorAll(".conn-tile.sel")].forEach((b, i) => { b.classList.remove("wrong"); void b.offsetWidth; b.style.animationDelay = (i * 40) + "ms"; b.classList.add("wrong"); });
        if (best === 3) flash("One away…", "warn"); else flash("Not a group — try again.", "bad");
        if (state.mistakes >= MAX_MISTAKES) { selection = []; setTimeout(() => endGame(false), 500); }
      }
    };

    shuffleBtn.addEventListener("click", () => { display = shuffleR(mulberry32((Math.random() * 2 ** 31) >>> 0), display); fx(sound.tick); renderBoard(); });
    clearBtn.addEventListener("click", () => { selection = []; fx(sound.tick); renderBoard(); syncSubmit(); });
    submitBtn.addEventListener("click", submit);

    renderSolved(); renderDots(); renderBoard(); syncSubmit();
    if (state.over) renderResults(state.won);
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
        row.innerHTML = `<span class="conn-group-ttl">${escapeHtml(g.label)}</span><span class="conn-group-items">${g.members.map(escapeHtml).join(" · ")}</span>`;
        solvedBox.appendChild(row);
      });
    }
    const board = panel.querySelector(".conn-board"); if (board) board.remove();
    const bar = panel.querySelector(".conn-bar"); if (bar) bar.remove();
    const msg = panel.querySelector(".conn-msg"); if (msg) msg.hidden = true;

    const wrap = panel.querySelector(".conn-game");
    const res = el("div", "conn-results");
    res.appendChild(el("p", "conn-res-ttl", won ? "Solved it!" : "Out of guesses"));
    res.appendChild(el("p", "conn-res-sub muted", won
      ? (state.mistakes === 0 ? "Flawless — no mistakes!" : `Solved with ${state.mistakes} mistake${state.mistakes === 1 ? "" : "s"}.`)
      : "Here's the full solution above. Come back tomorrow for a new puzzle!"));
    if (typeof state.score === "number") res.appendChild(el("p", "conn-res-score", `${state.score} points`));

    // Spoiler-free share grid: a square per tile in each guess, coloured by its
    // true group — no numbers or category names revealed.
    const EMO = { yellow: "🟨", green: "🟩", blue: "🟦", purple: "🟪" };
    const grid = state.history.map((guess) => guess.map((gi) => EMO[puzzle.groups[gi].color]).join("")).join("\n");
    const title = state.practice ? "Maths Connections (practice)" : "Maths Connections #" + dayNumber();
    const shareText = `${title}\n${won ? (state.mistakes === 0 ? "Flawless! " : "") + "✅" : "❌"}\n${grid}\nspindecks.app/maths-connections`;

    const btns = el("div", "conn-res-btns");
    const share = el("button", "btn primary", "Share result");
    share.addEventListener("click", async () => {
      try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(shareText); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const practice = el("button", "btn ghost", "Practice puzzle");
    practice.addEventListener("click", () => startGame(true));
    const back = el("button", "btn ghost", "Back");
    back.addEventListener("click", () => renderLobby());
    btns.append(share, practice, back);
    res.appendChild(btns);

    // Today's dailies: tick this one off and point at the next.
    if (!state.practice) markDailyDone("connections", state.score || 0);
    const strip = el("div", "dl-strip-mount"); res.appendChild(strip); renderDailyStrip(strip, "connections");

    // Preview of the share grid.
    const prev = el("pre", "conn-sharegrid", grid || "—");
    res.appendChild(prev);

    // Daily leaderboard (auto-posts your score; practice runs show it read-only).
    const lbMount = el("div", "conn-board-lb");
    res.appendChild(lbMount);
    renderPuzzleBoard(lbMount, { game: "connections", day: dayNumber(), score: state.score || 0, secs: state.secs || 0, moves: state.mistakes || 0, practice: state.practice });

    wrap.appendChild(res);
    fx(won ? sound.fanfare : sound.buzz);
  }

  resumeOrLobby();
}
