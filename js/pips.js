// pips.js — Maths Pips: a daily NYT-Pips-style domino-placement puzzle with a
// maths twist. Place every domino onto the board so each coloured region meets
// its rule — a target sum (=N), a target product (×N), or an inequality (<N / >N)
// on the pips inside it. Puzzles are generated correct-by-construction: a random
// domino tiling of the board is the hidden solution, pip values are assigned, and
// every region's rule is read off that solution — so the dominoes you're given
// always have at least one valid placement. Seeded by the date (same for all),
// resumes on refresh, spoiler-free shareable result. Zero deps, local only.
import { el, escapeHtml } from "./quizkit.js?v=20261214y";
import { getState, save } from "./storage.js?v=20261214y";
import * as sound from "./sound.js?v=20261214y";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261214y";
import { renderDailyStrip, markDailyDone } from "./dailies.js?v=20261214y";

// Points for a solved board: 1000 base, −40 per move spent beyond the minimum
// (one placement per domino), and a small time penalty (−1 per 2s, capped).
function scorePips(moves, nDominoes, secs) {
  const waste = Math.max(0, (moves || 0) - (nDominoes || 0));
  return Math.max(200, 1000 - waste * 40 - Math.min(400, Math.floor((secs || 0) / 2)));
}

/* ---------- seeded RNG (shared daily) ---------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rint = (rng, n) => Math.floor(rng() * n);
function shuffleR(rng, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rint(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const dateSeed = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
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
function puzzleForSeed(seed) { for (let s = seed; s < seed + 40; s++) { const p = buildPips(s); if (p) return { ...p, seed }; } return buildPips(7); }

// Does a region's rule hold for a set of (all-present) values?
function regionOk(region, vals) {
  if (vals.some((v) => v == null)) return false;
  const sum = vals.reduce((a, v) => a + v, 0);
  if (region.type === "sum") return sum === region.target;
  if (region.type === "prod") return vals.reduce((a, v) => a * v, 1) === region.target;
  if (region.type === "lt") return sum < region.target;
  if (region.type === "gt") return sum > region.target;
  return true;
}

export const PIPS_TEST = { buildPips, puzzleForSeed, tileRect, growRegions, regionOk };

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

  function startGame(practice) {
    const seed = practice ? ((Math.floor(Math.random() * 2 ** 31) >>> 0) || 9) : dateSeed();
    puzzle = puzzleForSeed(seed);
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
    card.appendChild(el("p", "dojo-eyebrow", "Maths · daily puzzle"));
    card.appendChild(el("h2", "dojo-title", "Maths Pips"));
    const strip = el("div", "dl-strip-mount"); card.appendChild(strip); renderDailyStrip(strip, "pips");
    card.appendChild(el("p", "dojo-lede", "Place every domino on the board so each coloured region obeys its rule — a target <b>sum</b> (=12), a <b>product</b> (×18) or an <b>inequality</b> (&lt;10, &gt;8) on the dots inside it. There's a fresh puzzle every day."));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));
    const how = el("div", "pips-how");
    how.innerHTML = `<p class="pips-how-ttl">How to play</p>
      <ul class="pips-how-list">
        <li><b>Drag</b> a domino from the tray onto the board — or tap it, then tap a square.</li>
        <li>Use <b>Turn</b> to rotate and flip it; the selected domino shows how it'll land.</li>
        <li>Tap a placed domino to pick it back up.</li>
        <li>Every square must be filled and <b>every coloured region's rule</b> satisfied. Regions glow green when they're right.</li>
      </ul>`;
    card.appendChild(how);
    const go = el("button", "btn primary dojo-begin", "▶ Play today's puzzle");
    go.addEventListener("click", () => { fx(sound.beep); startGame(false); });
    card.appendChild(go);
    const stats = cfg();
    const sr = el("div", "pips-stats");
    const tile = (v, l) => `<div class="pips-stat"><span class="pips-stat-v">${v}</span><span class="pips-stat-l">${l}</span></div>`;
    sr.innerHTML = tile(stats.played, "Played") + tile(stats.solved, "Solved") + tile((stats.streak || 0) + (stats.streak ? "" : ""), "Streak");
    card.appendChild(sr);
    const practice = el("button", "btn ghost pips-practice", "Random practice puzzle");
    practice.addEventListener("click", () => { fx(sound.beep); startGame(true); });
    card.appendChild(practice);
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
    top.innerHTML = `<span class="pips-ttl">${state.practice ? "Practice puzzle" : "Maths Pips #" + dayNumber()}</span>`;
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    top.appendChild(back); wrap.appendChild(top);

    const boardWrap = el("div", "pips-boardwrap");
    const board = el("div", "pips-board");
    board.style.gridTemplateColumns = `repeat(${puzzle.w}, 1fr)`;
    boardWrap.appendChild(board); wrap.appendChild(boardWrap);

    const tray = el("div", "pips-tray"); wrap.appendChild(tray);
    const controls = el("div", "pips-controls");
    const turn = el("button", "btn ghost", "↻ Turn");
    const msg = el("span", "pips-msg");
    controls.append(turn, msg); wrap.appendChild(controls);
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
      drag.ghost.innerHTML = `<span class="pips-half">${a}</span><span class="pips-half">${b}</span>`;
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
      // region satisfaction (for tinting)
      const regOk = puzzle.regions.map((rg) => regionOk(rg, rg.cells.map((ck) => vals[ck])));
      const regFull = puzzle.regions.map((rg) => rg.cells.every((ck) => vals[ck] != null));
      for (let r = 0; r < puzzle.h; r++) for (let c = 0; c < puzzle.w; c++) {
        const ck = key(r, c);
        if (!puzzle.cells.includes(ck)) { board.appendChild(el("div", "pips-cell pips-void")); continue; }
        const ri = cellRegion[ck];
        const cell = el("div", "pips-cell " + puzzle.regions[ri].color + (regFull[ri] ? (regOk[ri] ? " ok" : " nope") : ""));
        cell.dataset.cell = ck;
        const v = vals[ck];
        if (v != null) { const chip = el("div", "pips-pip", String(v)); cell.appendChild(chip); }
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
        dom.innerHTML = `<span class="pips-half">${a}</span><span class="pips-half">${b}</span>`;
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
      state.score = won ? scorePips(moves, puzzle.nDominoes, state.secs) : 0;
      if (!state.practice) {
        const d = cfg();
        if (won) {
          d.solved += 1;
          const today = dateSeed(); const y = new Date(); y.setDate(y.getDate() - 1); const yday = y.getFullYear() * 10000 + (y.getMonth() + 1) * 100 + y.getDate();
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
    const shareText = `${title}\n✅ ${puzzle.regions.length} regions · ${moves} moves\n${squares}\nspindecks.app/maths-pips`;
    const btns = el("div", "pips-res-btns");
    const share = el("button", "btn primary", "Share result");
    share.addEventListener("click", async () => {
      try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(shareText); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const practice = el("button", "btn ghost", "Practice puzzle");
    practice.addEventListener("click", () => startGame(true));
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    btns.append(share, practice, back); res.appendChild(btns);
    if (!state.practice) markDailyDone("pips", state.score || 0);
    const strip = el("div", "dl-strip-mount"); res.appendChild(strip); renderDailyStrip(strip, "pips");

    const lbMount = el("div", "pips-board-lb");
    res.appendChild(lbMount);
    renderPuzzleBoard(lbMount, { game: "pips", day: dayNumber(), score: state.score || 0, secs: state.secs || 0, moves, practice: state.practice });

    wrap.appendChild(res);
    fx(sound.fanfare);
  }

  resumeOrLobby();
}
