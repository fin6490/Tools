// chess.js — Chess on SpinDecks. A clean, fast, dependency-free board built on the
// perft-validated engine in chesslib.js. This first version is 2-player pass-and-play
// (full legal rules, check/checkmate/stalemate, castling, en passant, promotion),
// with undo, flip, optional auto-flip, a move list and resume-on-refresh. Daily
// puzzles and a maths variant build on the same engine.
import { el, escapeHtml } from "./quizkit.js?v=20261211r";
import { getState, save } from "./storage.js?v=20261211r";
import * as sound from "./sound.js?v=20261211r";
import { initialState, legalMoves, makeMove, status, moveSAN, toFEN, parseFEN, CHESS_TEST } from "./chesslib.js?v=20261211r";

const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
const sqName = CHESS_TEST.SQNAME;

export function initChess(root) {
  const panel = root.querySelector(".chess-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };

  const cfg = () => {
    const s = getState(); if (!s.chess) s.chess = {};
    const d = s.chess;
    if (typeof d.autoflip !== "boolean") d.autoflip = false;
    if (typeof d.game !== "object") d.game = null; // { mode, target, fens:[], sans:[], scores:[], winner }
    if (typeof d.target !== "number") d.target = 15;
    return d;
  };
  // Piece values for Points Chess (king is never captured).
  const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const capturedValue = (s, m) => (m.flag === "ep" ? 1 : (s.board[m.to] ? VAL[s.board[m.to].toLowerCase()] : 0));

  let st, history, sans, selected, flipped, over, mode, target, scores, winner;

  function newGame(m) {
    mode = m === "points" ? "points" : "classic";
    target = cfg().target;
    st = initialState(); history = [st]; sans = []; scores = [{ w: 0, b: 0 }];
    selected = null; over = false; winner = null; flipped = false;
    cfg().game = null; save();
    renderGame();
  }
  function resumeOrLobby() {
    const g = cfg().game;
    if (g && Array.isArray(g.fens) && g.fens.length) {
      try {
        history = g.fens.map(parseFEN); st = history[history.length - 1]; sans = g.sans || [];
        mode = g.mode === "points" ? "points" : "classic"; target = g.target || 15;
        scores = (Array.isArray(g.scores) && g.scores.length === g.fens.length) ? g.scores.map((x) => ({ ...x })) : [{ w: 0, b: 0 }];
        winner = g.winner || null;
        selected = null; flipped = false;
        over = !!winner || ["checkmate", "stalemate", "draw"].includes(status(st));
        renderGame(); return;
      } catch { /* fall through */ }
    }
    renderLobby();
  }
  const persist = () => { cfg().game = { mode, target, fens: history.map(toFEN), sans, scores, winner }; save(); };

  /* ---------- lobby ---------- */
  function renderLobby() {
    panel.innerHTML = "";
    const card = el("div", "chess-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Board game · 2 players"));
    card.appendChild(el("h2", "dojo-title", "Chess"));
    card.appendChild(el("p", "dojo-lede", "Play a full game of chess on one screen — pass the device back and forth. All the real rules: castling, en passant, promotion, check and checkmate, with every legal move highlighted for you. Free, no sign-up, works offline."));
    const how = el("div", "chess-how");
    how.innerHTML = `<p class="chess-how-ttl">How to play</p>
      <ul class="chess-how-list">
        <li>Tap one of your pieces — its legal moves light up.</li>
        <li>Tap a highlighted square to move there.</li>
        <li>Promote a pawn and you'll be asked which piece to make.</li>
        <li>Use <b>Flip</b> to turn the board, or tick <b>flip each turn</b> so the player to move always sees their side.</li>
      </ul>`;
    card.appendChild(how);
    const go = el("button", "btn primary dojo-begin", "▶ Play 2-player");
    go.addEventListener("click", () => { fx(sound.beep); newGame("classic"); });
    card.appendChild(go);

    // Points Chess — the maths variant: captures bank their piece value.
    const pts = el("div", "chess-mode");
    pts.appendChild(el("p", "chess-mode-ttl", "✨ Points Chess"));
    pts.appendChild(el("p", "chess-mode-sub muted", "A maths twist: every capture banks its piece value — pawn 1, knight & bishop 3, rook 5, queen 9. First to the target total wins, so every trade is a sum worth weighing. (Checkmate still wins instantly.)"));
    const seg = el("div", "seg-toggle chess-target");
    [10, 15, 20].forEach((t) => { const b = el("button", "seg" + (cfg().target === t ? " is-active" : ""), "First to " + t); b.addEventListener("click", () => { cfg().target = t; save(); [...seg.children].forEach((c) => c.classList.remove("is-active")); b.classList.add("is-active"); }); seg.appendChild(b); });
    pts.appendChild(seg);
    const goP = el("button", "btn chess-pointsgo", "♟ Play Points Chess");
    goP.addEventListener("click", () => { fx(sound.beep); newGame("points"); });
    pts.appendChild(goP);
    card.appendChild(pts);

    panel.appendChild(card);
  }

  /* ---------- game ---------- */
  function renderGame() {
    panel.innerHTML = "";
    const wrap = el("div", "chess-game");
    const top = el("div", "chess-top");
    const statusEl = el("span", "chess-status");
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    top.append(statusEl, back); wrap.appendChild(top);

    const scoreEl = el("div", "chess-score"); scoreEl.hidden = mode !== "points"; wrap.appendChild(scoreEl);
    const boardEl = el("div", "chess-board"); wrap.appendChild(boardEl);

    const bar = el("div", "chess-bar");
    const undo = el("button", "btn ghost", "↶ Undo");
    const flip = el("button", "btn ghost", "⇅ Flip");
    const neu = el("button", "btn ghost", "New game");
    const afLabel = el("label", "chess-autoflip");
    const af = el("input"); af.type = "checkbox"; af.checked = cfg().autoflip;
    af.addEventListener("change", () => { cfg().autoflip = af.checked; save(); if (af.checked) { flipped = st.turn === "b"; drawBoard(); } });
    afLabel.append(af, document.createTextNode(" flip each turn"));
    bar.append(undo, flip, neu, afLabel); wrap.appendChild(bar);

    const moveList = el("div", "chess-moves"); wrap.appendChild(moveList);
    panel.appendChild(wrap);

    undo.addEventListener("click", () => {
      if (history.length <= 1) return;
      history.pop(); sans.pop(); if (scores.length > 1) scores.pop();
      st = history[history.length - 1]; selected = null; winner = null; over = false;
      if (cfg().autoflip) flipped = st.turn === "b";
      fx(sound.tick); persist(); drawBoard(); drawStatus(); drawMoves();
    });
    flip.addEventListener("click", () => { flipped = !flipped; fx(sound.tick); drawBoard(); });
    neu.addEventListener("click", () => { if (confirm("Start a new game?")) newGame(); });

    let legal = [];
    const recompute = () => { legal = over ? [] : legalMoves(st); };

    function drawScore() {
      if (mode !== "points") { scoreEl.hidden = true; return; }
      scoreEl.hidden = false;
      const sc = scores[scores.length - 1];
      scoreEl.innerHTML = `<span class="chess-score-side w">♟ White ${sc.w}</span><span class="chess-score-tgt">first to ${target}</span><span class="chess-score-side b">Black ${sc.b} ♟</span>`;
    }
    function drawStatus() {
      const stt = status(st);
      const side = st.turn === "w" ? "White" : "Black";
      let txt, cls = "";
      if (mode === "points" && winner) { txt = `${winner === "w" ? "White" : "Black"} wins on points — ${target}! 🏆`; cls = " win"; }
      else if (stt === "checkmate") { txt = `Checkmate — ${st.turn === "w" ? "Black" : "White"} wins! 🏆`; cls = " win"; }
      else if (stt === "stalemate" || stt === "draw") {
        if (mode === "points") { const sc = scores[scores.length - 1]; txt = sc.w === sc.b ? "Game over — level on points." : `Game over — ${sc.w > sc.b ? "White" : "Black"} wins on points!`; cls = sc.w === sc.b ? "" : " win"; }
        else txt = stt === "stalemate" ? "Stalemate — it's a draw." : "Draw.";
      }
      else if (stt === "check") { txt = `${side} to move — in check!`; cls = " chk"; }
      else txt = `${side} to move`;
      statusEl.textContent = txt;
      statusEl.className = "chess-status" + cls;
      over = !!winner || ["checkmate", "stalemate", "draw"].includes(stt);
      drawScore();
    }
    function drawMoves() {
      moveList.innerHTML = "";
      for (let i = 0; i < sans.length; i += 2) {
        const row = el("div", "chess-mrow");
        row.innerHTML = `<span class="chess-mno">${i / 2 + 1}.</span><span>${escapeHtml(sans[i] || "")}</span><span>${escapeHtml(sans[i + 1] || "")}</span>`;
        moveList.appendChild(row);
      }
      moveList.scrollTop = moveList.scrollHeight;
    }

    function doMove(m) {
      const san = moveSAN(st, m);
      const gain = mode === "points" ? capturedValue(st, m) : 0;
      const mover = st.turn;
      st = makeMove(st, m); history.push(st); sans.push(san);
      const ns = { ...scores[scores.length - 1] }; if (gain) ns[mover] += gain; scores.push(ns);
      selected = null;
      if (mode === "points" && ns[mover] >= target) winner = mover;
      const stt = status(st);
      over = !!winner || ["checkmate", "stalemate", "draw"].includes(stt);
      if (cfg().autoflip && !over) flipped = st.turn === "b";
      fx(over ? sound.fanfare : (stt === "check" ? sound.buzz : sound.tick));
      persist(); recompute(); drawBoard(); drawStatus(); drawMoves();
    }

    function askPromotion(from, to, cb) {
      const ov = el("div", "chess-promo");
      const row = el("div", "chess-promo-row");
      ["q", "r", "b", "n"].forEach((pr) => {
        const b = el("button", "chess-promo-pc " + (st.turn === "w" ? "w" : "b"), GLYPH[pr]);
        b.addEventListener("click", () => { ov.remove(); cb(pr); });
        row.appendChild(b);
      });
      ov.append(el("p", "chess-promo-ttl", "Promote to:"), row);
      panel.appendChild(ov);
    }

    function onSquare(i) {
      if (over) return;
      const movesFrom = legal.filter((m) => m.from === selected && m.to === i);
      if (selected != null && movesFrom.length) {
        if (movesFrom.length > 1 && movesFrom[0].promo) askPromotion(selected, i, (pr) => doMove(movesFrom.find((m) => m.promo === pr)));
        else doMove(movesFrom[0]);
        return;
      }
      const p = st.board[i];
      if (p && (p === p.toUpperCase() ? "w" : "b") === st.turn) { selected = (selected === i ? null : i); fx(sound.tick); drawBoard(); }
      else { selected = null; drawBoard(); }
    }

    function drawBoard() {
      boardEl.innerHTML = "";
      const targets = selected != null ? new Set(legal.filter((m) => m.from === selected).map((m) => m.to)) : new Set();
      const order = [];
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) order.push(flipped ? (63 - (r * 8 + c)) : (r * 8 + c));
      for (const i of order) {
        const [r, c] = [i >> 3, i & 7];
        const dark = (r + c) % 2 === 1;
        const cell = el("button", "chess-sq " + (dark ? "dark" : "light") + (selected === i ? " sel" : "") + (targets.has(i) ? (st.board[i] ? " cap" : " mv") : ""));
        cell.dataset.sq = i;
        const p = st.board[i];
        if (p) { const g = el("span", "chess-pc " + (p === p.toUpperCase() ? "w" : "b"), GLYPH[p.toLowerCase()]); cell.appendChild(g); }
        cell.addEventListener("click", () => onSquare(i));
        boardEl.appendChild(cell);
      }
    }

    recompute(); drawBoard(); drawStatus(); drawMoves();
  }

  resumeOrLobby();
}
