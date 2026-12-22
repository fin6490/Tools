// chesspuzzle.js — the Daily Chess Puzzle. Each day everyone gets the same
// puzzle. From 20 Dec 2026 (day GEN2_DAY) it's a real position from the Lichess
// open puzzle database (CC0, chesspuzzles2.js): you might be White or Black,
// the opponent's last move is played for you, and you find the winning line
// (mates, forks, pins, winning material...). Difficulty rises Monday to
// Saturday. Before that it was a synthetic mate-in-1/2 (chesspuzzles.js), kept
// so an in-progress game from those days still resumes. A wrong move costs a
// point but you can try again. Spoiler-free share and a daily leaderboard
// (fewest wrong tries + fastest wins). Resumes on refresh.
import { el, escapeHtml } from "./quizkit.js?v=20261216h";
import { getState, save } from "./storage.js?v=20261216h";
import * as sound from "./sound.js?v=20261216h";
import { parseFEN, toFEN, legalMoves, makeMove, status, moveSAN, CHESS_TEST } from "./chesslib.js?v=20261216h";
import { PUZZLES } from "./chesspuzzles.js?v=20261216h";
import { WEEK } from "./chesspuzzles2.js?v=20261216h";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261216h";
import { renderDailyStrip, markDailyDone } from "./dailies.js?v=20261216h";
import { track, shareLink } from "./track.js?v=20261216h";

const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const SQ = CHESS_TEST.SQNAME;
const uci = (m) => SQ(m.from) + SQ(m.to) + (m.promo || "");
const dayNumber = () => Math.max(1, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1);
// Day 354 = 20 Dec 2026: the switch to the Lichess bank (one list per weekday).
export const GEN2_DAY = 354;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekdayOf = (d) => new Date(Date.UTC(2026, 0, d)).getUTCDay();
const unpack = ([id, fen, mv, r, th], extra) => ({ gen: 2, id, fen, moves: mv.split(" "), rating: r, themes: th ? th.split(" ") : [], ...extra });
function puzzle2ForDay(d) {
  const wd = weekdayOf(d), bank = WEEK[wd];
  const k = Math.floor((d - GEN2_DAY) / 7);
  return unpack(bank[((k % bank.length) + bank.length) % bank.length], { wd });
}
// A random puzzle from the whole bank (practice; never scored).
function practicePuzzle() {
  const all = WEEK.flat();
  return unpack(all[Math.floor(Math.random() * all.length)], { practice: true });
}
const puzzleForDay = (d) => (d >= GEN2_DAY ? puzzle2ForDay(d) : PUZZLES[(d - 1) % PUZZLES.length]);
const mateIn = (p) => { const t = (p.themes || []).find((x) => /^mateIn\d$/.test(x)); return t ? +t.slice(6) : 0; };
// Friendly names for Lichess theme tags (shown after solving).
const THEME_NAMES = { mateIn1: "Mate in 1", mateIn2: "Mate in 2", mateIn3: "Mate in 3", fork: "Fork", pin: "Pin", skewer: "Skewer", discoveredAttack: "Discovered attack", doubleCheck: "Double check", deflection: "Deflection", attraction: "Attraction", sacrifice: "Sacrifice", hangingPiece: "Hanging piece", trappedPiece: "Trapped piece", promotion: "Promotion", underPromotion: "Under-promotion", intermezzo: "In-between move", clearance: "Clearance", interference: "Interference", xRayAttack: "X-ray attack", quietMove: "Quiet move", capturingDefender: "Remove the defender", zugzwang: "Zugzwang", advancedPawn: "Advanced pawn", exposedKing: "Exposed king", kingsideAttack: "Kingside attack", crushing: "Crushing", advantage: "Winning material", backRankMate: "Back-rank mate", smotheredMate: "Smothered mate", anastasiaMate: "Anastasia's mate", arabianMate: "Arabian mate", hookMate: "Hook mate", bodenMate: "Boden's mate", doubleBishopMate: "Two-bishop mate", dovetailMate: "Dovetail mate", opening: "Opening", middlegame: "Middlegame", endgame: "Endgame", rookEndgame: "Rook endgame", pawnEndgame: "Pawn endgame", queenEndgame: "Queen endgame", bishopEndgame: "Bishop endgame", knightEndgame: "Knight endgame", queenRookEndgame: "Queen & rook endgame", enPassant: "En passant", castling: "Castling", oneMove: "One move", short: "Short", long: "Long" };
const themeList = (p) => (p.themes || []).filter((t) => THEME_NAMES[t] && !["short", "long", "oneMove", "crushing", "advantage"].includes(t)).map((t) => THEME_NAMES[t]);
export const CHESS2_TEST = { puzzle2ForDay, weekdayOf, mateIn, themeList, WEEK };
const scorePuzzle = (wrong, secs) => Math.max(100, 1000 - wrong * 200 - Math.min(300, Math.floor((secs || 0) / 2)));
const mateMoves = (s) => legalMoves(s).filter((m) => status(makeMove(s, m)) === "checkmate");

export function initChessPuzzle(root) {
  const panel = root.querySelector(".chesspuzzle-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };

  const cfg = () => {
    const s = getState(); if (!s.chesspuzzle) s.chesspuzzle = {};
    const d = s.chesspuzzle;
    if (typeof d.played !== "number") d.played = 0;
    if (typeof d.solved !== "number") d.solved = 0;
    if (typeof d.streak !== "number") d.streak = 0;
    if (typeof d.lastWin !== "number") d.lastWin = 0;
    if (typeof d.game !== "object") d.game = null; // { day, step, wrong, over, won, revealed, startedAt, secs, score, start:fen, cur:fen }
    return d;
  };

  let puz, def, st, startFen, step, wrong, over, won, revealed, startedAt, selected, game;

  function startGame() {
    const day = dayNumber();
    if (day >= GEN2_DAY) {
      const sg = cfg().game;   // never restart today's puzzle: carry on (or show the result)
      if (sg && sg.gen === 2 && sg.day === day && !sg.practice) { resume2(sg); return; }
      startGame2(puzzle2ForDay(day)); return;
    }
    puz = puzzleForDay(day);
    def = chooseDefence(puz);
    startFen = puz.fen; st = parseFEN(startFen);
    step = 0; wrong = 0; over = false; won = false; revealed = false; selected = null; startedAt = Date.now();
    game = { day, step, wrong, over, won, revealed, startedAt, cur: startFen };
    cfg().game = game; cfg().played += 1; save();
    renderGame();
  }

  function resumeOrLobby() {
    const d = cfg();
    if (d.game && d.game.day === dayNumber() && d.game.gen === 2) { resume2(d.game); return; }
    if (d.game && d.game.day === dayNumber() && dayNumber() < GEN2_DAY) {
      game = d.game; puz = puzzleForDay(game.day); def = chooseDefence(puz);
      startFen = puz.fen; st = parseFEN(game.cur || startFen);
      step = game.step || 0; wrong = game.wrong || 0; over = !!game.over; won = !!game.won; revealed = !!game.revealed;
      startedAt = game.startedAt || Date.now(); selected = null;
      renderGame();
      return;
    }
    renderLobby();
  }

  // For a mate-in-2, precompute Black's defence after the key move: the reply
  // that leaves White the fewest mating moves (the toughest-looking defence).
  function chooseDefence(p) {
    if (p.mate !== 2) return null;
    const key = p.keys[0];
    const s0 = parseFEN(p.fen);
    const km = legalMoves(s0).find((m) => uci(m) === key);
    if (!km) return null;
    const after = makeMove(s0, km);
    const replies = legalMoves(after);
    let best = null, bestN = Infinity;
    for (const r of replies) { const n = mateMoves(makeMove(after, r)).length; if (n > 0 && n < bestN) { bestN = n; best = r; } }
    return best || replies[0];
  }

  const curFen = () => { try { return toFEN(st); } catch { return startFen; } };
  const persist = () => { game = { day: dayNumber(), step, wrong, over, won, revealed, startedAt, secs: game && game.secs, score: game && game.score, cur: curFen() }; cfg().game = game; save(); };

  /* ---------- lobby ---------- */
  function renderLobby(flash) {
    panel.innerHTML = "";
    const d = cfg();
    const card = el("div", "conn-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Chess · daily puzzle"));
    card.appendChild(el("h2", "dojo-title", "Daily Chess Puzzle"));
    const strip = el("div", "dl-strip-mount"); card.appendChild(strip); renderDailyStrip(strip, "chess-puzzle");
    const gen2 = dayNumber() >= GEN2_DAY;
    if (gen2) {
      const tp = puzzle2ForDay(dayNumber());
      card.appendChild(el("p", "dojo-lede", "A real puzzle every day from the <b>Lichess</b> open database — the same for everyone. Your opponent has just moved: find the <b>best move</b>, then keep going until you've won. Some days it's checkmate, some days a fork, a pin or winning a piece. <b>Monday is gentle, Saturday is tough.</b>"));
      card.appendChild(el("p", "cpz-today", `Today: <b>${DAY_NAMES[tp.wd]}</b> · rated <b>${tp.rating}</b> · you play <b>${tp.fen.split(" ")[1] === "w" ? "Black" : "White"}</b>`));
    } else {
      card.appendChild(el("p", "dojo-lede", "One fresh puzzle every day — the same for everyone. White to move: find the forced <b>checkmate</b>. Some days it's mate in one, some days mate in two. Tap a piece to see its legal moves, then deliver the mate. Fewest wrong tries and fastest solve top the leaderboard."));
    }
    if (flash) card.appendChild(el("p", "dojo-flash", flash));
    const how = el("div", "conn-how");
    how.innerHTML = gen2 ? `<p class="conn-how-ttl">How to play</p>
      <ul class="conn-how-list">
        <li>Your opponent's last move is played for you and highlighted. Your pieces are at the bottom.</li>
        <li>Tap one of your pieces; its legal moves light up. Tap a square to move.</li>
        <li>Find the best move. If there's more to the line, your opponent replies and you find the next one.</li>
        <li>A wrong move costs a point but you can try again. Fewest wrong tries and fastest solve top the leaderboard.</li>
      </ul>` : `<p class="conn-how-ttl">How to play</p>
      <ul class="conn-how-list">
        <li>You're <b>White</b> — find the move that forces checkmate.</li>
        <li>Tap one of your pieces; its legal moves light up. Tap a square to move.</li>
        <li>On a mate-in-two, play the key move, let Black reply, then finish the mate.</li>
        <li>A wrong move costs a point but you can try again. Solve it in as few as possible.</li>
      </ul>`;
    card.appendChild(how);
    const sg = d.game && d.game.gen === 2 && d.game.day === dayNumber() ? d.game : null;
    const go = el("button", "btn primary dojo-begin", sg && sg.over ? "✓ See today's result" : sg ? "▶ Resume today's puzzle" : "▶ Play today's puzzle");
    go.addEventListener("click", () => { fx(sound.beep); startGame(); });
    card.appendChild(go);
    if (gen2) {
      const pr = el("button", "btn ghost cpz-practice", "Practice puzzle (not scored)");
      pr.addEventListener("click", () => { fx(sound.beep); startGame2(practicePuzzle()); });
      card.appendChild(pr);
    }
    const sr = el("div", "conn-stats");
    const tile = (v, l) => `<div class="conn-stat"><span class="conn-stat-v">${v}</span><span class="conn-stat-l">${l}</span></div>`;
    sr.innerHTML = tile(d.played, "Played") + tile(d.solved, "Solved") + tile((d.streak || 0) + (d.streak ? "" : ""), "Streak");
    card.appendChild(sr);
    const lbMount = el("div", "cpz-board-lb");
    card.appendChild(lbMount);
    renderPuzzleBoard(lbMount, { game: "chess-puzzle", day: dayNumber(), preview: true });
    panel.appendChild(card);
  }

  /* ---------- game ---------- */
  function renderGame() {
    panel.innerHTML = "";
    const wrap = el("div", "chess-game cpz-game");
    const top = el("div", "chess-top");
    const statusEl = el("span", "chess-status");
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    top.append(statusEl, back); wrap.appendChild(top);
    wrap.appendChild(el("p", "cpz-sub muted", `Daily Chess Puzzle #${dayNumber()} · White to move · Mate in ${puz.mate}`));
    const boardEl = el("div", "chess-board"); wrap.appendChild(boardEl);
    const msg = el("p", "cpz-msg"); wrap.appendChild(msg);
    const bar = el("div", "chess-bar");
    const resetBtn = el("button", "btn ghost", "↺ Reset");
    const revealBtn = el("button", "btn ghost", "Show solution");
    bar.append(resetBtn, revealBtn); wrap.appendChild(bar);
    const resWrap = el("div", "cpz-results"); wrap.appendChild(resWrap);
    panel.appendChild(wrap);

    let legal = [];
    const recompute = () => { legal = (over || revealed) ? [] : legalMoves(st); };
    const flash = (t, cls) => { msg.className = "cpz-msg" + (cls ? " " + cls : ""); msg.textContent = t; };

    function drawStatus() {
      if (over && won) { statusEl.textContent = "Solved!"; statusEl.className = "chess-status win"; }
      else if (over) { statusEl.textContent = "Solution shown"; statusEl.className = "chess-status"; }
      else if (step === 1) { statusEl.textContent = "Good — now mate in 1"; statusEl.className = "chess-status chk"; }
      else { statusEl.textContent = "Find the mate"; statusEl.className = "chess-status"; }
    }

    function drawBoard() {
      boardEl.innerHTML = "";
      const targets = selected != null ? new Set(legal.filter((m) => m.from === selected).map((m) => m.to)) : new Set();
      for (let i = 0; i < 64; i++) {
        const [r, c] = [i >> 3, i & 7];
        const dark = (r + c) % 2 === 1;
        const cell = el("button", "chess-sq " + (dark ? "dark" : "light") + (selected === i ? " sel" : "") + (targets.has(i) ? (st.board[i] ? " cap" : " mv") : ""));
        const p = st.board[i];
        cell.dataset.sq = i;
        if (p) { const g = el("span", "chess-pc " + (p === p.toUpperCase() ? "w" : "b"), GLYPH[p.toLowerCase()]); cell.appendChild(g); }
        cell.addEventListener("click", () => onSquare(i));
        boardEl.appendChild(cell);
      }
    }

    function askPromotion(cb) {
      const ov = el("div", "chess-promo");
      const row = el("div", "chess-promo-row");
      ["q", "r", "b", "n"].forEach((pr) => { const b = el("button", "chess-promo-pc w", GLYPH[pr]); b.addEventListener("click", () => { ov.remove(); cb(pr); }); row.appendChild(b); });
      ov.append(el("p", "chess-promo-ttl", "Promote to:"), row);
      panel.appendChild(ov);
    }

    function onSquare(i) {
      if (over || revealed) return;
      if (st.turn !== "w") return; // only White (the solver) moves
      const movesFrom = legal.filter((m) => m.from === selected && m.to === i);
      if (selected != null && movesFrom.length) {
        if (movesFrom.length > 1 && movesFrom[0].promo) askPromotion((pr) => tryMove(movesFrom.find((m) => m.promo === pr)));
        else tryMove(movesFrom[0]);
        return;
      }
      const p = st.board[i];
      if (p && p === p.toUpperCase()) { selected = (selected === i ? null : i); fx(sound.tick); drawBoard(); }
      else { selected = null; drawBoard(); }
    }

    function wrongTry(text) {
      wrong += 1; selected = null; fx(sound.buzz);
      flash(text, "bad"); persist(); recompute(); drawBoard();
    }

    function tryMove(m) {
      const after = makeMove(st, m);
      if (puz.mate === 1 || step === 1) {
        // must be mate
        if (status(after) === "checkmate") { st = after; selected = null; finish(true); return; }
        wrongTry("Not mate — try another move.");
        return;
      }
      // mate-in-2, step 0: must be the forced-mate key
      if (puz.keys.includes(uci(m))) {
        st = after; selected = null;
        // Black's forced defence
        const reply = def && legalMoves(st).find((r) => r.from === def.from && r.to === def.to && (r.promo || "") === (def.promo || "")) || legalMoves(st)[0];
        if (reply) st = makeMove(st, reply);
        step = 1; fx(sound.tick); flash("Key move! Now finish the mate.", "ok"); persist(); recompute(); drawBoard(); drawStatus();
        return;
      }
      wrongTry("Not the move — that doesn't force mate.");
    }

    function finish(w) {
      over = true; won = w; selected = null;
      const secs = Math.round((Date.now() - (startedAt || Date.now())) / 1000);
      const score = w ? scorePuzzle(wrong, secs) : 0;
      game = { day: dayNumber(), step, wrong, over, won, revealed, startedAt, secs, score, cur: startFen };
      cfg().game = game;
      if (w) {
        const c = cfg(); c.solved += 1;
        const today = dayNumber();
        c.streak = (c.lastWin === today - 1) ? (c.streak || 0) + 1 : (c.lastWin === today ? c.streak : 1);
        c.lastWin = today;
      }
      save();
      fx(w ? sound.fanfare : sound.buzz);
      recompute(); drawBoard(); drawStatus();
      renderResults(secs, score);
    }

    function reveal() {
      revealed = true; over = true; won = false;
      // play out the solution from the start
      st = parseFEN(startFen); selected = null;
      const key = legalMoves(st).find((m) => puz.keys.includes(uci(m)));
      if (key) {
        st = makeMove(st, key);
        if (puz.mate === 2) {
          const reply = def && legalMoves(st).find((r) => r.from === def.from && r.to === def.to) || legalMoves(st)[0];
          if (reply) { st = makeMove(st, reply); const mate = mateMoves(st)[0]; if (mate) st = makeMove(st, mate); }
        }
      }
      finish(false);
    }

    resetBtn.addEventListener("click", () => { if (over) return; st = parseFEN(startFen); step = 0; selected = null; fx(sound.tick); flash("Board reset.", "warn"); persist(); recompute(); drawBoard(); drawStatus(); });
    revealBtn.addEventListener("click", () => { if (over) return; if (confirm("Show the solution? Today's puzzle won't score.")) reveal(); });

    function renderResults(secs, score) {
      resWrap.innerHTML = "";
      resetBtn.disabled = true; revealBtn.disabled = true;
      const res = el("div", "cpz-res");
      res.appendChild(el("p", "conn-res-ttl", won ? "Solved it!" : "Solution shown"));
      res.appendChild(el("p", "conn-res-sub muted", won
        ? (wrong === 0 ? `First try — mate in ${puz.mate}!` : `Solved with ${wrong} wrong move${wrong === 1 ? "" : "s"}.`)
        : "Here's the mating line. Come back tomorrow for a new puzzle!"));
      if (won) res.appendChild(el("p", "conn-res-score", `${score} points`));

      const emo = won ? (wrong === 0 ? "✅ clean" : "✅") : "❌";
      const title = "Daily Chess Puzzle #" + dayNumber();
      const shareText = `${title}\n♟ Mate in ${puz.mate} ${emo}${won ? ` · ${wrong} wrong` : ""}\n${shareLink("chess-puzzle")}`;
      const btns = el("div", "conn-res-btns");
      const share = el("button", "btn primary", "Share result");
      share.addEventListener("click", async () => {
        track("share", { game: "chess-puzzle" }); try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return; }
        try { await navigator.clipboard.writeText(shareText); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
      });
      const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
      btns.append(share, back); res.appendChild(btns);
      markDailyDone("chess-puzzle", score || 0, won && score > 0 ? `${score.toLocaleString("en-GB")} pts` : won ? "✅" : "❌");
      const strip = el("div", "dl-strip-mount"); res.appendChild(strip); renderDailyStrip(strip, "chess-puzzle");

      const lb = el("div", "cpz-lb"); res.appendChild(lb);
      renderPuzzleBoard(lb, { game: "chess-puzzle", day: dayNumber(), score: score || 0, secs: secs || 0, moves: wrong, practice: false });
      resWrap.appendChild(res);
    }

    recompute(); drawBoard(); drawStatus();
    if (over) renderResults(game.secs || 0, game.score || 0);
  }

  /* ---------- gen 2: Lichess puzzles (either colour, multi-move lines) ---------- */
  // g = { gen:2, day, practice, ply, wrong, over, won, revealed, startedAt, secs, score, cur, last:[from,to] }
  let p2, g2;
  function startGame2(p) {
    p2 = p;
    g2 = { gen: 2, day: dayNumber(), practice: !!p.practice, pid: p.id, ply: 0, wrong: 0, over: false, won: false, revealed: false, startedAt: Date.now(), cur: p.fen, last: null };
    if (!g2.practice) { const c = cfg(); c.game = g2; c.played += 1; save(); }
    renderGame2(true);
  }
  function resume2(saved) {
    const p = puzzle2ForDay(saved.day);
    if (saved.pid && saved.pid !== p.id) { renderLobby(); return; }
    p2 = p; g2 = saved;
    renderGame2(false);
  }
  const persist2 = () => { if (!g2.practice) { cfg().game = g2; save(); } };

  function renderGame2(fresh) {
    panel.innerHTML = "";
    const me = p2.fen.split(" ")[1] === "w" ? "b" : "w";   // the opponent moves first
    const flip = me === "b";
    const mate = mateIn(p2);
    let st = parseFEN(g2.cur || p2.fen);
    let legal = [], selected = null, busy = false;

    const wrap = el("div", "chess-game cpz-game");
    const top = el("div", "chess-top");
    const statusEl = el("span", "chess-status");
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    top.append(statusEl, back); wrap.appendChild(top);
    const label = g2.practice ? "Practice puzzle" : `Daily Chess Puzzle #${g2.day}`;
    wrap.appendChild(el("p", "cpz-sub muted", `${label} · You're ${me === "w" ? "White" : "Black"} · Rated ${p2.rating}${mate ? ` · Mate in ${mate}` : ""}`));
    const boardEl = el("div", "chess-board"); wrap.appendChild(boardEl);
    const msg = el("p", "cpz-msg"); wrap.appendChild(msg);
    const bar = el("div", "chess-bar");
    const revealBtn = el("button", "btn ghost", "Show solution");
    bar.append(revealBtn); wrap.appendChild(bar);
    const resWrap = el("div", "cpz-results"); wrap.appendChild(resWrap);
    panel.appendChild(wrap);

    const flash = (t, cls) => { msg.className = "cpz-msg" + (cls ? " " + cls : ""); msg.textContent = t; };
    const recompute = () => { legal = (g2.over || busy || st.turn !== me) ? [] : legalMoves(st); };
    const findMove = (s, u) => legalMoves(s).find((m) => uci(m) === u);
    const play = (m) => { st = makeMove(st, m); g2.last = [m.from, m.to]; g2.cur = toFEN(st); };

    function drawStatus() {
      if (g2.over && g2.won) { statusEl.textContent = "Solved!"; statusEl.className = "chess-status win"; }
      else if (g2.over) { statusEl.textContent = "Solution shown"; statusEl.className = "chess-status"; }
      else if (busy) { statusEl.textContent = "Opponent to move…"; statusEl.className = "chess-status"; }
      else if (g2.ply > 1) { statusEl.textContent = "Good — keep going"; statusEl.className = "chess-status chk"; }
      else { statusEl.textContent = mate ? `Find mate in ${mate}` : "Find the best move"; statusEl.className = "chess-status"; }
    }
    function drawBoard() {
      boardEl.innerHTML = "";
      const targets = selected != null ? new Set(legal.filter((m) => m.from === selected).map((m) => m.to)) : new Set();
      const last = new Set(g2.last || []);
      for (let v = 0; v < 64; v++) {
        const i = flip ? 63 - v : v;
        const [r, c] = [i >> 3, i & 7];
        const dark = (r + c) % 2 === 1;
        const cell = el("button", "chess-sq " + (dark ? "dark" : "light") + (last.has(i) ? " last" : "") + (selected === i ? " sel" : "") + (targets.has(i) ? (st.board[i] ? " cap" : " mv") : ""));
        cell.type = "button";
        cell.setAttribute("aria-label", SQ(i));
        const pc = st.board[i];
        if (pc) cell.appendChild(el("span", "chess-pc " + (pc === pc.toUpperCase() ? "w" : "b"), GLYPH[pc.toLowerCase()]));
        if ((v & 7) === 0) cell.appendChild(el("span", "chess-coord rank", String(8 - r)));
        if (v >= 56) cell.appendChild(el("span", "chess-coord file", "abcdefgh"[c]));
        cell.addEventListener("click", () => onSquare(i));
        boardEl.appendChild(cell);
      }
    }
    const redraw = () => { recompute(); drawBoard(); drawStatus(); };

    function askPromotion(cb) {
      const ov = el("div", "chess-promo");
      const row = el("div", "chess-promo-row");
      ["q", "r", "b", "n"].forEach((pr) => { const b = el("button", "chess-promo-pc " + me, GLYPH[pr]); b.addEventListener("click", () => { ov.remove(); cb(pr); }); row.appendChild(b); });
      ov.append(el("p", "chess-promo-ttl", "Promote to:"), row);
      panel.appendChild(ov);
    }
    function onSquare(i) {
      if (g2.over || busy || st.turn !== me) return;
      const ms = legal.filter((m) => m.from === selected && m.to === i);
      if (selected != null && ms.length) {
        if (ms.length > 1 && ms[0].promo) askPromotion((pr) => tryMove(ms.find((m) => m.promo === pr)));
        else tryMove(ms[0]);
        return;
      }
      const pc = st.board[i];
      const mine = pc && (me === "w" ? pc === pc.toUpperCase() : pc === pc.toLowerCase());
      selected = mine && selected !== i ? i : null;
      if (mine) fx(sound.tick);
      drawBoard();
    }
    // The opponent's move after a delay, so you can see it happen.
    function opponent(then) {
      busy = true; redraw();
      setTimeout(() => {
        const m = findMove(st, p2.moves[g2.ply]);
        if (m) play(m);
        g2.ply += 1; busy = false; persist2(); redraw();
        if (then) then();
      }, 550);
    }
    function tryMove(m) {
      if (!m) return;
      const u = uci(m), want = p2.moves[g2.ply];
      const after = makeMove(st, m);
      const lastOfLine = g2.ply === p2.moves.length - 1;
      // Lichess rule: the listed move, or any checkmate on the final move.
      if (u === want || (lastOfLine && status(after) === "checkmate")) {
        play(m); selected = null; g2.ply += 1; fx(sound.tick);
        if (g2.ply >= p2.moves.length) { finish(true); return; }
        flash("Good move!", "ok"); persist2();
        opponent(() => flash("Now find the next move.", "ok"));
        return;
      }
      g2.wrong += 1; selected = null; fx(sound.buzz);
      flash(status(after) === "checkmate" ? "Mate — but not the one we're after." : "Not the move — try again.", "bad");
      persist2(); redraw();
    }
    function finish(won) {
      g2.over = true; g2.won = won; selected = null;
      g2.secs = Math.round((Date.now() - (g2.startedAt || Date.now())) / 1000);
      g2.score = won && !g2.practice ? scorePuzzle(g2.wrong, g2.secs) : 0;
      if (won && !g2.practice) {
        const c = cfg(); c.solved += 1;
        const today = g2.day;
        c.streak = (c.lastWin === today - 1) ? (c.streak || 0) + 1 : (c.lastWin === today ? c.streak : 1);
        c.lastWin = today;
      }
      persist2();
      fx(won ? sound.fanfare : sound.buzz);
      flash(won ? (g2.wrong === 0 ? "Solved — first try!" : "Solved!") : "Here's the winning line.", won ? "ok" : "");
      redraw(); renderResults2();
    }
    function reveal() {
      g2.revealed = true;
      while (g2.ply < p2.moves.length) { const m = findMove(st, p2.moves[g2.ply]); if (!m) break; play(m); g2.ply += 1; }
      finish(false);
    }
    revealBtn.addEventListener("click", () => { if (g2.over || busy) return; if (g2.practice || confirm("Show the solution? Today's puzzle won't score.")) reveal(); });

    // The whole solution in move notation, from the position after the opponent's first move.
    function solutionSAN() {
      let s = parseFEN(p2.fen); const out = [];
      p2.moves.forEach((u, k) => { const m = findMove(s, u); if (!m) return; const san = moveSAN(s, m); if (k > 0) out.push((k % 2 === 1 ? "" : "…") + san); s = makeMove(s, m); });
      return out.join("  ");
    }
    function renderResults2() {
      resWrap.innerHTML = ""; revealBtn.disabled = true;
      const res = el("div", "cpz-res");
      const won = g2.won, wrong = g2.wrong;
      res.appendChild(el("p", "conn-res-ttl", won ? "Solved it!" : "Solution shown"));
      res.appendChild(el("p", "conn-res-sub muted", won ? (wrong === 0 ? "First try — clean solve!" : `Solved with ${wrong} wrong move${wrong === 1 ? "" : "s"}.`) : "Here's the winning line. Come back tomorrow for a new puzzle!"));
      if (won && !g2.practice) res.appendChild(el("p", "conn-res-score", `${g2.score} points`));
      const th = themeList(p2);
      const info = el("p", "cpz-themes");
      info.innerHTML = `${th.length ? `<b>${escapeHtml(th.join(" · "))}</b><br>` : ""}Solution: <span class="cpz-line">${escapeHtml(solutionSAN())}</span><br><span class="muted">Rated ${p2.rating} · <a href="https://lichess.org/training/${encodeURIComponent(p2.id)}" target="_blank" rel="noopener">puzzle ${escapeHtml(p2.id)} from the Lichess open database ↗</a></span>`;
      res.appendChild(info);
      const btns = el("div", "conn-res-btns");
      const emo = won ? (wrong === 0 ? "✅ clean" : "✅") : "❌";
      if (!g2.practice) {
        const shareText = `Daily Chess Puzzle #${g2.day}\n♟ ${DAY_NAMES[weekdayOf(g2.day)]} · rated ${p2.rating} ${emo}${won ? ` · ${wrong} wrong` : ""}\n${shareLink("chess-puzzle")}`;
        const share = el("button", "btn primary", "Share result");
        share.addEventListener("click", async () => {
          track("share", { game: "chess-puzzle" }); try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return; }
          try { await navigator.clipboard.writeText(shareText); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
        });
        btns.appendChild(share);
      }
      const more = el("button", g2.practice ? "btn primary" : "btn ghost", "Practice puzzle");
      more.addEventListener("click", () => { fx(sound.beep); startGame2(practicePuzzle()); });
      const bk = el("button", "btn ghost", "Back"); bk.addEventListener("click", () => renderLobby());
      btns.append(more, bk); res.appendChild(btns);
      if (!g2.practice) {
        markDailyDone("chess-puzzle", g2.score || 0, g2.score > 0 ? `${g2.score.toLocaleString("en-GB")} pts` : emo);
        const strip = el("div", "dl-strip-mount"); res.appendChild(strip); renderDailyStrip(strip, "chess-puzzle");
      }
      const lb = el("div", "cpz-lb"); res.appendChild(lb);
      renderPuzzleBoard(lb, { game: "chess-puzzle", day: g2.day, score: g2.score || 0, secs: g2.secs || 0, moves: wrong, practice: g2.practice });
      resWrap.appendChild(res);
    }

    redraw();
    if (g2.over) { flash(g2.won ? "Solved!" : "Here's the winning line.", g2.won ? "ok" : ""); renderResults2(); return; }
    if (g2.ply === 0) {
      // Show the position for a beat, then the opponent's move.
      flash(fresh ? "Your opponent is moving…" : "", "");
      opponent(() => flash(mate ? `Your move: find mate in ${mate}.` : "Your move: find the best move.", ""));
    } else if (st.turn !== me && g2.ply < p2.moves.length) {
      opponent();   // reloaded mid-reply
    }
  }

  resumeOrLobby();
}
