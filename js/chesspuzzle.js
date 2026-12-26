// chesspuzzle.js — the Daily Chess Puzzle. Each day everyone gets the same
// puzzle. From 20 Dec 2026 (day GEN2_DAY) it's a real position from the Lichess
// open puzzle database (CC0, chesspuzzles2.js): you might be White or Black,
// the opponent's last move is played for you, and you find the winning line
// (mates, forks, pins, winning material...). Difficulty rises Monday to
// Saturday. Before that it was a synthetic mate-in-1/2 (chesspuzzles.js), kept
// so an in-progress game from those days still resumes. A wrong move costs a
// point but you can try again. Spoiler-free share and a daily leaderboard
// (fewest wrong tries + fastest wins). Resumes on refresh.
import { el, escapeHtml } from "./quizkit.js?v=20261226m";
import { getState, save } from "./storage.js?v=20261226m";
import * as sound from "./sound.js?v=20261226m";
import { parseFEN, toFEN, legalMoves, makeMove, status, moveSAN, CHESS_TEST } from "./chesslib.js?v=20261226m";
import { PUZZLES } from "./chesspuzzles.js?v=20261226m";
import { WEEK } from "./chesspuzzles2.js?v=20261226m";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261226m";
import { renderDailyStrip, markDailyDone, lobbyHero } from "./dailies.js?v=20261226m";
import { lobbyStatus, lobbyNext, lobbyLinks, howLink, lobbyStats } from "./lobby.js?v=20261226m";
import { track, shareLink } from "./track.js?v=20261226m";

// Flat pieces, the same on every phone: the solid chess shapes from DejaVu Sans, a free font.
const SHAPE = {
  k: "M46.3 38.7Q46.3 38.6 46.4 38.4Q44.6 36.2 41.9 34.7Q38 32.5 33.8 32.5Q29.7 32.5 25.8 34.6Q21.9 36.8 19.7 40.7Q17.5 44.7 17.5 48.9Q17.5 53.2 19.6 57.1Q21.8 61 25.7 63.1Q26.9 63.8 28.1 64.2H46.3ZM53.8 64.2H71.9Q73.2 63.8 74.3 63.1Q78.2 61 80.4 57.1Q82.5 53.2 82.5 48.9Q82.5 44.7 80.3 40.7Q78.1 36.8 74.2 34.6Q70.4 32.5 66.2 32.5Q62.1 32.5 58.2 34.7Q55.4 36.2 53.6 38.4Q53.7 38.6 53.8 38.7ZM30 69.7V85.8H70.1V69.7ZM25.6 90V69.7Q23.4 69 21.4 67.8Q17.7 65 14.9 59.8Q12 54.6 12 48.9Q12 43.2 14.9 38Q17.8 32.8 23.1 30Q28.3 27.1 33.8 27.1Q38.1 27.1 42.1 28.8V28.7Q42.1 26.8 43.1 25.1Q44 23.4 45.7 22.5Q46.4 22.1 47.2 21.9V19H41.5V15.3H47.2V10.7H52.8V15.3H58.5V19H52.8V21.9Q53.7 22.1 54.3 22.5Q56 23.4 57 25.1Q58 26.8 58 28.7V28.8Q62 27.1 66.2 27.1Q71.7 27.1 76.9 30Q82.2 32.8 85.1 38Q88 43.2 88 48.9Q88 54.6 85.1 59.8Q82.3 65 78.7 67.8Q76.6 69 74.4 69.7V90ZM45.1 29.1Q45.1 30.4 45.7 31.6Q46.4 32.7 47.6 33.4Q48.8 34 50 34Q51.3 34 52.5 33.4Q53.7 32.7 54.3 31.6Q54.9 30.4 54.9 29.1Q54.9 27.8 54.3 26.6Q53.7 25.4 52.5 24.8Q51.3 24.2 50 24.2Q48.8 24.2 47.6 24.8Q46.4 25.4 45.7 26.6Q45.1 27.8 45.1 29.1ZM67.3 72.5V83.1H32.7V72.5ZM43.6 61.5H28.8Q27.8 61.2 26.9 60.5Q23.7 58.8 22 55.6Q20.2 52.4 20.2 48.8Q20.2 45.3 22 42.1Q23.8 38.8 27 37Q30.1 35.3 33.5 35.3Q36.8 35.3 40 37Q42.2 38.2 43.7 40.1Q43.6 40.3 43.6 40.4ZM56.4 40.4Q56.4 40.3 56.3 40.1Q57.8 38.2 60 37Q63.2 35.3 66.5 35.3Q69.9 35.3 73.1 37Q76.2 38.8 78 42.1Q79.8 45.3 79.8 48.8Q79.8 52.4 78.1 55.6Q76.3 58.8 73.1 60.5Q72.2 61.2 71.2 61.5H56.4Z",
  q: "M19 36Q14 35.9 13.3 30.9Q13.3 29.4 14.1 28Q14.9 26.7 16.3 25.9Q17.7 25.2 19.3 25.2Q20.7 25.2 22.2 25.9Q23.6 26.7 24.3 28Q25.1 29.4 25.1 30.9Q24.9 34.2 21.9 35.4L34.5 62.2L31.8 25Q27.4 25 26.4 20.1Q26.4 18.6 27.2 17.3Q28 16 29.4 15.2Q30.8 14.5 32.4 14.5Q33.9 14.5 35.3 15.2Q36.7 16 37.5 17.3Q38.2 18.6 38.2 20.1Q38.1 22.5 35.7 24.3L45.7 63.9L48 20.5Q44.4 18.9 44.3 16.3Q44.3 14.8 45.1 13.5Q45.9 12.1 47.3 11.4Q48.7 10.7 50.2 10.7Q51.7 10.7 53.1 11.4Q54.5 12.1 55.3 13.5Q56.1 14.8 56.1 16.3Q55.9 19.2 52.4 20.5L54.4 64L64.2 24.8Q61.8 22.3 61.8 20.1Q61.8 18.7 62.5 17.3Q63.3 16 64.7 15.2Q66.2 14.5 67.6 14.5Q69.2 14.5 70.6 15.2Q72 16 72.8 17.3Q73.6 18.7 73.6 20.1Q73 24.6 68.4 25.4L63.6 62.2L77.2 34.9Q74.9 33.1 74.9 30.9Q74.9 29.4 75.7 28Q76.4 26.7 77.9 25.9Q79.3 25.2 80.7 25.2Q82.3 25.2 83.7 25.9Q85.1 26.7 85.9 28Q86.7 29.4 86.7 30.9Q86 35.8 80.7 35.8L72.3 60.4V90H26.6V60.4ZM69.2 71.1V67H30.7V71.1ZM69.2 86.9V82.7H30.7V86.9Z",
  r: "M67 28.6V23.6H33.1V28.6ZM70.9 80.4V74.5H29.1V80.4ZM42.5 10.7H57.2V18.9H66.2V10.7H80.6V19.3H74.5V26.9L69.6 34.9V65.9L74.5 73.8V81.4H80.6V90H19.4V81.4H25.5V73.8L30.5 65.7H30.5V34.9H30.5L25.5 26.9V19.3H19.4V10.7H33.5V18.9H42.5ZM77.6 87V84.1H22.4V87Z",
  b: "M37.6 62.8Q37.6 59.6 39.3 56.8Q39.7 55.9 40.3 55.1Q37.1 53.1 35.2 49.8Q33 46 33 41.7V41.5Q33 37.3 35.2 33.4Q37.5 29.4 41.6 27.2Q43.1 26.5 44.7 25.9Q43.3 25 42.4 23.4Q41.3 21.4 41.3 19.2Q41.3 16.9 42.4 14.9Q43.6 12.9 45.7 11.8Q47.8 10.7 50 10.7Q52.2 10.7 54.2 11.8Q56.3 12.9 57.5 14.9Q58.7 16.9 58.7 19.2Q58.7 21.4 57.6 23.4Q56.7 25 55.4 26Q56.8 26.5 58.4 27.2Q62.5 29.4 64.8 33.4Q67 37.3 67.1 41.5V41.7Q67 46 64.8 49.8Q62.8 53.1 59.8 55.1Q60.3 55.9 60.8 56.8Q62.4 59.6 62.4 62.8Q62.4 65.8 60.7 68.7L75.4 90H24.6L38.9 68.6Q37.6 65.8 37.6 62.8ZM53.1 50.9V44.3H62.2V38.6H53.1V32H46.9V38.6H37.8V44.3H46.9V50.9Z",
  n: "M43.2 23.5Q45.2 22.3 45.2 20.3Q45.2 18.9 44.4 17.4Q43.6 15.9 43.6 14.7Q43.6 12.3 46.7 10.7Q51.2 15 51.6 17.4Q52 19.7 52 20.4Q52 22.9 50.2 23.5H50.4Q50.4 23.6 50.3 23.6Q78.7 41.6 81.1 90H29.6Q29 87 29 84Q29 75.5 39.7 68Q50.4 60.5 50.4 54.5Q50.4 54.1 50.4 53.7Q46.9 62.5 40.7 62.5Q40.7 62.5 40.1 62.5Q35.4 70.3 29.9 70.3Q29.7 70.3 29.5 70.3L32.1 64.8L26.4 69Q20.4 67.5 18.9 63.1Q23.6 51 23.6 40.9Q23.6 39.5 23.5 38.1Q26 32.3 31.3 26.8Q31.5 26.3 31.5 25.8Q31.5 24.3 30.3 23.6Q29.1 23 29.1 21.1Q29.1 19.1 30.1 15.6Q35.6 17.1 38.6 23.5ZM29.6 37.1V37.9Q29.8 39.5 30.2 39.5H31.3Q35 39.5 35 36.9Q35 35.1 37.3 32.5H37Q31.9 32.5 29.9 35.9ZM23.8 60.9V62.2Q23.8 63.7 25.3 63.7H25.8Q29.6 62.9 29.6 60.1L29.3 58.3Q26 58.3 23.8 60.9ZM50.2 27.8 53 32.5Q72.8 46.8 73.2 87.2H77.2Q74.9 42.2 50.2 27.8Z",
  p: "M18.1 90Q17.5 87 17.5 83.9Q17.5 75.4 21.9 67.7Q26.2 59.9 34 55.8Q36 54.6 38.1 53.9Q36.5 52.3 35.4 50.3Q33.2 46.3 33.2 42Q33.2 37.6 35.4 33.6Q37.7 29.6 41.8 27.4Q43.2 26.6 44.7 26.1Q43.3 25.1 42.6 23.5Q41.3 21.5 41.3 19.2Q41.3 17 42.5 15Q43.7 12.9 45.7 11.8Q47.8 10.7 50 10.7Q52.1 10.7 54.2 11.8Q56.2 12.9 57.4 15Q58.6 17 58.6 19.2Q58.6 21.5 57.5 23.5Q56.6 25.1 55.3 26.1Q56.7 26.6 58.3 27.4Q62.3 29.6 64.5 33.6Q66.8 37.6 66.8 42Q66.8 46.3 64.7 50.3Q63.5 52.3 61.9 53.9Q63.9 54.7 65.9 55.8Q73.7 59.9 78.1 67.7Q82.5 75.4 82.5 83.9Q82.5 87 81.9 90Z",
};
const NAME = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const pieceHtml = (p) => { const w = p === p.toUpperCase(), k = p.toLowerCase(); return `<svg class="cpz-pc ${w ? "w" : "b"}" viewBox="0 0 100 100" role="img" aria-label="${w ? "White" : "Black"} ${NAME[k]}"><path d="${SHAPE[k]}"/></svg>`; };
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
    const d = cfg(), gen2 = dayNumber() >= GEN2_DAY;
    const sg = d.game && d.game.gen === 2 && d.game.day === dayNumber() ? d.game : null, done = !!(sg && sg.over);
    const card = el("div", "conn-lobby");
    card.appendChild(lobbyHero("chess"));
    card.appendChild(el("h2", "dojo-title", "Daily Chess Puzzle"));
    if (!done) card.appendChild(el("p", "dojo-lede", gen2 ? `Find the best move. You're <b>${puzzle2ForDay(dayNumber()).fen.split(" ")[1] === "w" ? "Black" : "White"}</b> today.` : "White to move: find the forced checkmate."));
    card.appendChild(lobbyStatus({ done: done ? "Done today" : "", streak: d.streak }));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));
    const go = el("button", "btn primary dojo-begin", done ? "See today's result" : sg ? "Carry on" : "Play today's puzzle");
    go.addEventListener("click", () => { fx(sound.beep); startGame(); });
    card.appendChild(lobbyNext(go, "chess-puzzle"));
    card.appendChild(lobbyLinks([
      howLink(gen2 ? [
      "Your opponent's last move is highlighted. Your pieces are at the bottom.",
      "Tap one of your pieces and its legal moves light up. Tap a square to move.",
      "Find the best move. If there's more to the line, your opponent replies and you find the next one.",
      "Some days it's checkmate, some days a fork, a pin or winning a piece. <b>Monday is gentle, Saturday is tough.</b>",
      "A wrong move costs a point but you can try again. Fewest wrong tries, then the fastest solve, top the leaderboard.",
      "A real puzzle every day from the <b>Lichess</b> open database, the same for everyone.",
    ] : [
      "You're <b>White</b>: find the move that forces checkmate.",
      "Tap one of your pieces and its legal moves light up. Tap a square to move.",
      "On a mate in two, play the key move, let Black reply, then finish the mate.",
      "A wrong move costs a point but you can try again. Solve it in as few as possible.",
    ]),
      gen2 ? { icon: "dice", label: "Practice", cls: "cpz-practice", go: () => { fx(sound.beep); startGame2(practicePuzzle()); } } : null,
    ]));
    const lbMount = el("div", "cpz-board-lb");
    card.appendChild(lbMount);
    renderPuzzleBoard(lbMount, { game: "chess-puzzle", day: dayNumber(), preview: true });
    card.appendChild(lobbyStats(d.played ? `${d.played} played` : "", d.played ? `${d.solved} solved` : ""));
    panel.appendChild(card);
  }

  /* ---------- game ---------- */
  function renderGame() {
    panel.innerHTML = "";
    const wrap = el("div", "chess-game cpz-game");
    const top = el("div", "chess-top");
    const statusEl = el("p", "chess-status");
    top.innerHTML = `<span class="pips-ttl">Daily Chess #${dayNumber()} <small class="cpz-sub">You're White</small></span>`;
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    top.append(back); wrap.append(top, statusEl);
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
        if (p) cell.insertAdjacentHTML("beforeend", pieceHtml(p));
        cell.addEventListener("click", () => onSquare(i));
        boardEl.appendChild(cell);
      }
    }

    function askPromotion(cb) {
      const ov = el("div", "chess-promo");
      const row = el("div", "chess-promo-row");
      ["q", "r", "b", "n"].forEach((pr) => { const b = el("button", "chess-promo-pc w", pieceHtml(pr.toUpperCase())); b.addEventListener("click", () => { ov.remove(); cb(pr); }); row.appendChild(b); });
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
      resetBtn.disabled = true; revealBtn.disabled = true; bar.hidden = statusEl.hidden = msg.hidden = true;
      const res = el("div", "cpz-res");
      res.appendChild(el("p", "conn-res-ttl", won ? "Solved it!" : "Solution shown"));
      res.appendChild(el("p", "conn-res-sub muted", won
        ? (wrong === 0 ? `First try — mate in ${puz.mate}!` : `Solved with ${wrong} wrong move${wrong === 1 ? "" : "s"}.`)
        : "Come back tomorrow for a new one."));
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
    const statusEl = el("p", "chess-status");
    top.innerHTML = `<span class="pips-ttl">${g2.practice ? "Practice puzzle" : `Daily Chess #${g2.day}`} <small class="cpz-sub">You're ${me === "w" ? "White" : "Black"} · Rated ${p2.rating}</small></span>`;
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    top.append(back); wrap.append(top, statusEl);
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
        if (pc) cell.insertAdjacentHTML("beforeend", pieceHtml(pc));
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
      ["q", "r", "b", "n"].forEach((pr) => { const b = el("button", "chess-promo-pc " + me, pieceHtml(me === "w" ? pr.toUpperCase() : pr)); b.addEventListener("click", () => { ov.remove(); cb(pr); }); row.appendChild(b); });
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
      resWrap.innerHTML = ""; revealBtn.disabled = true; bar.hidden = statusEl.hidden = msg.hidden = true;   // the result underneath says it
      const res = el("div", "cpz-res");
      const won = g2.won, wrong = g2.wrong;
      res.appendChild(el("p", "conn-res-ttl", won ? "Solved it!" : "Solution shown"));
      res.appendChild(el("p", "conn-res-sub muted", won ? (wrong === 0 ? "First try — clean solve!" : `Solved with ${wrong} wrong move${wrong === 1 ? "" : "s"}.`) : "Come back tomorrow for a new one."));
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
      btns.append(more); res.appendChild(btns);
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
      opponent(() => flash("Your move.", ""));
    } else if (st.turn !== me && g2.ply < p2.moves.length) {
      opponent();   // reloaded mid-reply
    }
  }

  resumeOrLobby();
}
