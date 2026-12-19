// chesspuzzle.js — the Daily Chess Puzzle. Each day everyone gets the same
// engine-verified mate-in-1 or mate-in-2 (White to move) from the bank in
// chesspuzzles.js. Find the forced mate: tap a piece, tap a legal square. A
// wrong move costs a point but you can try again. Spoiler-free share grid and a
// daily leaderboard (fewest wrong tries + fastest wins). Resumes on refresh.
import { el, escapeHtml } from "./quizkit.js?v=20261215a";
import { getState, save } from "./storage.js?v=20261215a";
import * as sound from "./sound.js?v=20261215a";
import { parseFEN, toFEN, legalMoves, makeMove, status, CHESS_TEST } from "./chesslib.js?v=20261215a";
import { PUZZLES } from "./chesspuzzles.js?v=20261215a";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261215a";
import { renderDailyStrip, markDailyDone } from "./dailies.js?v=20261215a";

const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const SQ = CHESS_TEST.SQNAME;
const uci = (m) => SQ(m.from) + SQ(m.to) + (m.promo || "");
const dayNumber = () => Math.max(1, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1);
const puzzleForDay = (d) => PUZZLES[(d - 1) % PUZZLES.length];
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
    if (d.game && d.game.day === dayNumber()) {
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
    card.appendChild(el("p", "dojo-lede", "One fresh puzzle every day — the same for everyone. White to move: find the forced <b>checkmate</b>. Some days it's mate in one, some days mate in two. Tap a piece to see its legal moves, then deliver the mate. Fewest wrong tries and fastest solve top the leaderboard."));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));
    const how = el("div", "conn-how");
    how.innerHTML = `<p class="conn-how-ttl">How to play</p>
      <ul class="conn-how-list">
        <li>You're <b>White</b> — find the move that forces checkmate.</li>
        <li>Tap one of your pieces; its legal moves light up. Tap a square to move.</li>
        <li>On a mate-in-two, play the key move, let Black reply, then finish the mate.</li>
        <li>A wrong move costs a point but you can try again. Solve it in as few as possible.</li>
      </ul>`;
    card.appendChild(how);
    const go = el("button", "btn primary dojo-begin", "▶ Play today's puzzle");
    go.addEventListener("click", () => { fx(sound.beep); startGame(); });
    card.appendChild(go);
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
      const shareText = `${title}\n♟ Mate in ${puz.mate} ${emo}${won ? ` · ${wrong} wrong` : ""}\nspindecks.app/chess-puzzle`;
      const btns = el("div", "conn-res-btns");
      const share = el("button", "btn primary", "Share result");
      share.addEventListener("click", async () => {
        try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return; }
        try { await navigator.clipboard.writeText(shareText); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
      });
      const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
      btns.append(share, back); res.appendChild(btns);
      markDailyDone("chess-puzzle", score || 0, won ? (wrong === 0 ? "✅ clean" : "✅") : "❌");
      const strip = el("div", "dl-strip-mount"); res.appendChild(strip); renderDailyStrip(strip, "chess-puzzle");

      const lb = el("div", "cpz-lb"); res.appendChild(lb);
      renderPuzzleBoard(lb, { game: "chess-puzzle", day: dayNumber(), score: score || 0, secs: secs || 0, moves: wrong, practice: false });
      resWrap.appendChild(res);
    }

    recompute(); drawBoard(); drawStatus();
    if (over) renderResults(game.secs || 0, game.score || 0);
  }

  resumeOrLobby();
}
