// chess.js — Chess on SpinDecks. A clean, fast, dependency-free board built on the
// perft-validated engine in chesslib.js. Play 2-player pass-and-play or against a
// built-in computer (three strengths), in Classic or the maths variant Points
// Chess, with an optional game clock for speed chess. Full legal rules, undo,
// flip, a move list and resume-on-refresh.
import { el, escapeHtml } from "./quizkit.js?v=20261211x";
import { getState, save } from "./storage.js?v=20261211x";
import * as sound from "./sound.js?v=20261211x";
import { initialState, legalMoves, makeMove, status, moveSAN, toFEN, parseFEN } from "./chesslib.js?v=20261211x";
import { bestMove } from "./chessai.js?v=20261211x";

const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };

// Time controls for speed chess: base minutes + Fischer increment (seconds).
const TIME_CONTROLS = [
  { id: "off", label: "No clock" },
  { id: "1+0", label: "1 min", base: 60, inc: 0 },
  { id: "3+2", label: "3｜2", base: 180, inc: 2 },
  { id: "5+0", label: "5 min", base: 300, inc: 0 },
  { id: "10+5", label: "10｜5", base: 600, inc: 5 },
];
const tcById = (id) => TIME_CONTROLS.find((t) => t.id === id) || TIME_CONTROLS[0];

function fmtClock(ms) {
  ms = Math.max(0, ms);
  if (ms >= 10000) { const t = Math.ceil(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; }
  return (ms / 1000).toFixed(1);
}

export function initChess(root) {
  const panel = root.querySelector(".chess-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };

  const cfg = () => {
    const s = getState(); if (!s.chess) s.chess = {};
    const d = s.chess;
    if (typeof d.autoflip !== "boolean") d.autoflip = false;
    if (typeof d.game !== "object") d.game = null;
    if (typeof d.target !== "number") d.target = 15;
    if (typeof d.opp !== "string") d.opp = "human";      // "human" | "bot"
    if (typeof d.level !== "string") d.level = "medium";  // easy | medium | hard
    if (typeof d.side !== "string") d.side = "w";         // player's side vs bot: w | b | rand
    if (typeof d.tc !== "string") d.tc = "off";           // time control id
    if (typeof d.mode !== "string") d.mode = "classic";   // classic | points
    return d;
  };
  const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const capturedValue = (s, m) => (m.flag === "ep" ? 1 : (s.board[m.to] ? VAL[s.board[m.to].toLowerCase()] : 0));

  // game state (shared across renders of the same game)
  let st, history, sans, over, mode, target, scores, winner, winBy;
  let vsBot, botSide, botLevel, timed, tc, clock, clocks, clockRunning;
  let gen = 0; // bumped whenever we leave a game, so stale bot timers no-op

  let ticker = null;
  const stopTicker = () => { if (ticker) { clearInterval(ticker); ticker = null; } };

  function newGame(opp, modeIn) {
    const d = cfg();
    mode = modeIn === "points" ? "points" : "classic";
    target = d.target;
    vsBot = opp === "bot";
    botLevel = d.level;
    let side = d.side; if (side === "rand") side = Math.random() < 0.5 ? "w" : "b";
    botSide = vsBot ? (side === "w" ? "b" : "w") : null;
    const t = tcById(d.tc); timed = t.id !== "off"; tc = { base: (t.base || 0) * 1000, inc: (t.inc || 0) * 1000 };
    st = initialState(); history = [st]; sans = []; scores = [{ w: 0, b: 0 }];
    clock = { w: tc.base, b: tc.base }; clocks = [{ ...clock }];
    over = false; winner = null; winBy = null; clockRunning = false;
    persist();
    renderGame();
  }

  function resumeOrLobby() {
    const g = cfg().game;
    if (g && Array.isArray(g.fens) && g.fens.length) {
      try {
        history = g.fens.map(parseFEN); st = history[history.length - 1]; sans = g.sans || [];
        mode = g.mode === "points" ? "points" : "classic"; target = g.target || 15;
        scores = (Array.isArray(g.scores) && g.scores.length === g.fens.length) ? g.scores.map((x) => ({ ...x })) : [{ w: 0, b: 0 }];
        vsBot = !!g.vsBot; botSide = g.botSide || null; botLevel = g.botLevel || "medium";
        timed = !!g.timed; tc = g.tc || { base: 0, inc: 0 };
        clocks = (Array.isArray(g.clocks) && g.clocks.length === g.fens.length) ? g.clocks.map((x) => ({ ...x })) : history.map(() => ({ w: tc.base, b: tc.base }));
        clock = { ...clocks[clocks.length - 1] };
        winner = g.winner || null; winBy = g.winBy || null; clockRunning = false;
        over = !!winner || ["checkmate", "stalemate", "draw"].includes(status(st));
        renderGame();
        return;
      } catch { /* fall through */ }
    }
    renderLobby();
  }
  const persist = () => { cfg().game = { mode, target, vsBot, botSide, botLevel, timed, tc, fens: history.map(toFEN), sans, scores, clocks, winner, winBy }; save(); };

  /* ---------- lobby ---------- */
  function renderLobby() {
    gen++; stopTicker();
    panel.innerHTML = "";
    const d = cfg();
    const card = el("div", "chess-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Board game"));
    card.appendChild(el("h2", "dojo-title", "Chess"));
    card.appendChild(el("p", "dojo-lede", "Play a full game of chess — against a friend or the computer, with every legal move highlighted. All the real rules: castling, en passant, promotion, check and checkmate. Add a clock for speed chess, or try the maths twist, Points Chess. Free, no sign-up, works offline."));

    const seg = (opts, cur, onPick, cls) => {
      const s = el("div", "seg-toggle " + (cls || ""));
      opts.forEach((o) => { const b = el("button", "seg" + (cur === o.v ? " is-active" : ""), o.l); b.addEventListener("click", () => { onPick(o.v); [...s.children].forEach((c) => c.classList.remove("is-active")); b.classList.add("is-active"); }); s.appendChild(b); });
      return s;
    };
    const field = (label, control) => { const f = el("div", "chess-field"); f.appendChild(el("p", "chess-field-lbl", label)); f.appendChild(control); return f; };

    const setup = el("div", "chess-setup");

    // Game type + Points target
    const targetField = field("Win target", seg([{ v: 10, l: "10" }, { v: 15, l: "15" }, { v: 20, l: "20" }], d.target, (v) => { d.target = v; save(); }));
    targetField.hidden = d.mode !== "points";
    setup.appendChild(field("Game", seg([{ v: "classic", l: "♟ Classic" }, { v: "points", l: "✨ Points" }], d.mode, (v) => { d.mode = v; save(); targetField.hidden = v !== "points"; })));
    setup.appendChild(targetField);

    // Opponent + bot options
    const sideField = field("You play", seg([{ v: "w", l: "♔ White" }, { v: "b", l: "♚ Black" }, { v: "rand", l: "🎲 Random" }], d.side, (v) => { d.side = v; save(); }, "chess-side"));
    const levelField = field("Difficulty", seg([{ v: "easy", l: "Easy" }, { v: "medium", l: "Medium" }, { v: "hard", l: "Hard" }], d.level, (v) => { d.level = v; save(); }));
    const botExtra = el("div", "chess-botextra"); botExtra.append(levelField, sideField); botExtra.hidden = d.opp !== "bot";
    setup.appendChild(field("Opponent", seg([{ v: "human", l: "👥 2 players" }, { v: "bot", l: "🤖 Computer" }], d.opp, (v) => { d.opp = v; save(); botExtra.hidden = v !== "bot"; })));
    setup.appendChild(botExtra);

    // Clock
    setup.appendChild(field("Clock", seg(TIME_CONTROLS.map((t) => ({ v: t.id, l: t.label })), d.tc, (v) => { d.tc = v; save(); }, "chess-tc")));

    card.appendChild(setup);

    const go = el("button", "btn primary dojo-begin", "▶ Start game");
    go.addEventListener("click", () => { fx(sound.beep); newGame(d.opp, d.mode); });
    card.appendChild(go);

    const pts = el("div", "chess-mode");
    pts.appendChild(el("p", "chess-mode-sub muted", "Points Chess is the maths twist: every capture banks its piece value — pawn 1, knight & bishop 3, rook 5, queen 9. First to the target total wins, so every trade is a sum worth weighing. (Checkmate still wins instantly.)"));
    card.appendChild(pts);

    panel.appendChild(card);
  }

  /* ---------- game ---------- */
  function renderGame() {
    gen++;
    const myGen = gen;
    stopTicker();
    panel.innerHTML = "";
    let selected = null, thinking = false, turnStart = performance.now();
    // Keep the human's side at the bottom vs the bot; else respect auto-flip.
    let flipped = vsBot ? botSide === "w" : (cfg().autoflip ? st.turn === "b" : false);

    const wrap = el("div", "chess-game");
    const top = el("div", "chess-top");
    const statusEl = el("span", "chess-status");
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    top.append(statusEl, back); wrap.appendChild(top);

    const scoreEl = el("div", "chess-score"); scoreEl.hidden = mode !== "points"; wrap.appendChild(scoreEl);
    const clockEl = el("div", "chess-clocks"); clockEl.hidden = !timed; wrap.appendChild(clockEl);
    const boardEl = el("div", "chess-board"); wrap.appendChild(boardEl);

    const bar = el("div", "chess-bar");
    const undo = el("button", "btn ghost", "↶ Undo");
    const flip = el("button", "btn ghost", "⇅ Flip");
    const neu = el("button", "btn ghost", "New game");
    const afLabel = el("label", "chess-autoflip");
    const af = el("input"); af.type = "checkbox"; af.checked = cfg().autoflip;
    af.addEventListener("change", () => { cfg().autoflip = af.checked; save(); if (af.checked && !vsBot) { flipped = st.turn === "b"; drawBoard(); } });
    afLabel.append(af, document.createTextNode(" flip each turn"));
    bar.append(undo, flip, neu);
    if (!vsBot) bar.append(afLabel);
    wrap.appendChild(bar);

    const moveList = el("div", "chess-moves"); wrap.appendChild(moveList);
    panel.appendChild(wrap);

    let legal = [];
    const recompute = () => { legal = over ? [] : legalMoves(st); };

    undo.addEventListener("click", () => {
      if (history.length <= 1 || thinking) return;
      do {
        history.pop(); sans.pop(); if (scores.length > 1) scores.pop(); if (clocks.length > 1) clocks.pop();
        st = history[history.length - 1];
      } while (history.length > 1 && vsBot && st.turn === botSide);
      clock = { ...clocks[clocks.length - 1] };
      selected = null; winner = null; winBy = null; over = false; clockRunning = false;
      if (cfg().autoflip && !vsBot) flipped = st.turn === "b";
      fx(sound.tick); persist(); recompute(); drawBoard(); drawStatus(); drawMoves(); startTickerIfNeeded();
    });
    flip.addEventListener("click", () => { flipped = !flipped; fx(sound.tick); drawBoard(); });
    neu.addEventListener("click", () => { if (confirm("Start a new game?")) renderLobby(); });

    function drawScore() {
      if (mode !== "points") { scoreEl.hidden = true; return; }
      scoreEl.hidden = false;
      const sc = scores[scores.length - 1];
      scoreEl.innerHTML = `<span class="chess-score-side w">♟ White ${sc.w}</span><span class="chess-score-tgt">first to ${target}</span><span class="chess-score-side b">Black ${sc.b} ♟</span>`;
    }
    function drawClocks() {
      if (!timed) { clockEl.hidden = true; return; }
      clockEl.hidden = false;
      const mk = (c) => {
        const live = (c === st.turn && clockRunning && !over) ? clock[c] - (performance.now() - turnStart) : clock[c];
        const low = live <= 10000;
        return `<span class="chess-clock ${c}${c === st.turn && !over ? " active" : ""}${low ? " low" : ""}">${c === "w" ? "White" : "Black"} <b>${fmtClock(live)}</b></span>`;
      };
      clockEl.innerHTML = mk("w") + mk("b");
    }
    function drawStatus() {
      const stt = status(st);
      const side = st.turn === "w" ? "White" : "Black";
      const who = (c) => (vsBot && c === botSide ? "Computer" : (c === "w" ? "White" : "Black"));
      let txt, cls = "";
      if (thinking) { txt = "Computer is thinking…"; }
      else if (winBy === "time") { txt = `${who(winner)} wins on time! 🏆`; cls = " win"; }
      else if (mode === "points" && winner) { txt = `${who(winner)} wins on points — ${target}! 🏆`; cls = " win"; }
      else if (stt === "checkmate") { txt = `Checkmate — ${who(st.turn === "w" ? "b" : "w")} wins! 🏆`; cls = " win"; }
      else if (stt === "stalemate" || stt === "draw") {
        if (mode === "points") { const sc = scores[scores.length - 1]; txt = sc.w === sc.b ? "Game over — level on points." : `Game over — ${sc.w > sc.b ? "White" : "Black"} wins on points!`; cls = sc.w === sc.b ? "" : " win"; }
        else txt = stt === "stalemate" ? "Stalemate — it's a draw." : "Draw.";
      }
      else if (stt === "check") { txt = `${who(st.turn)} to move — in check!`; cls = " chk"; }
      else txt = `${who(st.turn)} to move`;
      statusEl.textContent = txt;
      statusEl.className = "chess-status" + cls;
      over = !!winner || ["checkmate", "stalemate", "draw"].includes(stt);
      drawScore(); drawClocks();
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

    function commitClock(mover) {
      if (!timed || !clockRunning) return;
      clock[mover] = Math.max(0, clock[mover] - (performance.now() - turnStart));
      clock[mover] += tc.inc;
    }

    function doMove(m) {
      const san = moveSAN(st, m);
      const gain = mode === "points" ? capturedValue(st, m) : 0;
      const mover = st.turn;
      commitClock(mover);
      st = makeMove(st, m); history.push(st); sans.push(san);
      const ns = { ...scores[scores.length - 1] }; if (gain) ns[mover] += gain; scores.push(ns);
      clocks.push({ ...clock });
      selected = null;
      if (mode === "points" && ns[mover] >= target) winner = mover;
      const stt = status(st);
      over = !!winner || ["checkmate", "stalemate", "draw"].includes(stt);
      turnStart = performance.now();
      if (timed && !over) clockRunning = true;
      if (cfg().autoflip && !vsBot && !over) flipped = st.turn === "b";
      fx(over ? sound.fanfare : (stt === "check" ? sound.buzz : sound.tick));
      persist(); recompute(); drawBoard(); drawStatus(); drawMoves();
      startTickerIfNeeded();
      maybeBot();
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
      if (over || thinking) return;
      if (vsBot && st.turn === botSide) return; // not your turn
      const movesFrom = legal.filter((m) => m.from === selected && m.to === i);
      if (selected != null && movesFrom.length) {
        if (timed && !clockRunning) { clockRunning = true; turnStart = performance.now(); startTickerIfNeeded(); }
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

    function flagLoss(side) {
      clock[side] = 0; over = true; winner = side === "w" ? "b" : "w"; winBy = "time";
      clockRunning = false; stopTicker();
      fx(sound.fanfare); persist(); drawStatus(); drawBoard();
    }
    function startTickerIfNeeded() {
      stopTicker();
      if (!timed || over || !clockRunning) { drawClocks(); return; }
      ticker = setInterval(() => {
        if (myGen !== gen) { stopTicker(); return; }
        if (!clockRunning || over) { drawClocks(); return; }
        const live = clock[st.turn] - (performance.now() - turnStart);
        if (live <= 0) { flagLoss(st.turn); return; }
        drawClocks();
      }, 100);
    }

    function maybeBot() {
      if (over || !vsBot || thinking || st.turn !== botSide) return;
      thinking = true; drawStatus();
      setTimeout(() => {
        if (myGen !== gen) return; // left the game
        const m = bestMove(st, botLevel);
        thinking = false;
        if (!m) { drawStatus(); return; }
        doMove(m);
      }, 220);
    }

    recompute(); drawBoard(); drawStatus(); drawMoves();
    startTickerIfNeeded();
    maybeBot(); // if the computer (or a resumed game) is to move first
  }

  resumeOrLobby();
}
