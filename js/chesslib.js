// chesslib.js — a small, dependency-free legal-move chess engine for SpinDecks.
// Full rules: sliding/leaping moves, castling, en passant, promotion, check,
// checkmate, stalemate, 50-move and insufficient-material draws. Board is a
// 64-char array, index 0 = a8 (top-left), 63 = h1; white uppercase PNBRQK,
// black lowercase, "" empty. Validated with perft (see CHESS_TEST).
//
// A "state" is { board, turn:'w'|'b', castle:{K,Q,k,q}, ep:(index|-1), half, full }.
// A "move" is { from, to, promo?:'q'|'r'|'b'|'n', flag?:'ep'|'castle'|'2' }.

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const rc = (i) => [i >> 3, i & 7];
const sq = (r, c) => r * 8 + c;
const inb = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const isW = (p) => p >= "A" && p <= "Z";
const isB = (p) => p >= "a" && p <= "z";
const colorOf = (p) => (p ? (isW(p) ? "w" : "b") : null);
const SQNAME = (i) => "abcdefgh"[i & 7] + (8 - (i >> 3));

export function parseFEN(fen) {
  const [pos, turn, castle, ep, half, full] = fen.trim().split(/\s+/);
  const board = new Array(64).fill("");
  let i = 0;
  for (const ch of pos) {
    if (ch === "/") continue;
    if (ch >= "1" && ch <= "8") i += +ch;
    else board[i++] = ch;
  }
  return {
    board, turn: turn === "b" ? "b" : "w",
    castle: { K: castle.includes("K"), Q: castle.includes("Q"), k: castle.includes("k"), q: castle.includes("q") },
    ep: ep && ep !== "-" ? sq(8 - +ep[1], "abcdefgh".indexOf(ep[0])) : -1,
    half: +half || 0, full: +full || 1,
  };
}
export function toFEN(s) {
  let pos = "";
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const p = s.board[sq(r, c)];
      if (!p) { empty++; continue; }
      if (empty) { pos += empty; empty = 0; }
      pos += p;
    }
    if (empty) pos += empty;
    if (r < 7) pos += "/";
  }
  const cr = (s.castle.K ? "K" : "") + (s.castle.Q ? "Q" : "") + (s.castle.k ? "k" : "") + (s.castle.q ? "q" : "") || "-";
  return `${pos} ${s.turn} ${cr} ${s.ep >= 0 ? SQNAME(s.ep) : "-"} ${s.half} ${s.full}`;
}
export const initialState = () => parseFEN(START_FEN);
const clone = (s) => ({ board: s.board.slice(), turn: s.turn, castle: { ...s.castle }, ep: s.ep, half: s.half, full: s.full });

const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KGM = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];

// Is square `i` attacked by side `by` ('w'|'b')?
export function isAttacked(board, i, by) {
  const [r, c] = rc(i);
  // pawns
  const pr = by === "w" ? 1 : -1; // a white pawn on (r+1) attacks up to r
  for (const dc of [-1, 1]) { const rr = r + pr, cc = c + dc; if (inb(rr, cc)) { const p = board[sq(rr, cc)]; if (p && colorOf(p) === by && p.toLowerCase() === "p") return true; } }
  // knights
  for (const [dr, dc] of KN) { const rr = r + dr, cc = c + dc; if (inb(rr, cc)) { const p = board[sq(rr, cc)]; if (p && colorOf(p) === by && p.toLowerCase() === "n") return true; } }
  // king
  for (const [dr, dc] of KGM) { const rr = r + dr, cc = c + dc; if (inb(rr, cc)) { const p = board[sq(rr, cc)]; if (p && colorOf(p) === by && p.toLowerCase() === "k") return true; } }
  // sliders
  const slide = (dirs, kinds) => {
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (inb(rr, cc)) {
        const p = board[sq(rr, cc)];
        if (p) { if (colorOf(p) === by && kinds.includes(p.toLowerCase())) return true; break; }
        rr += dr; cc += dc;
      }
    }
    return false;
  };
  if (slide(DIAG, ["b", "q"])) return true;
  if (slide(ORTH, ["r", "q"])) return true;
  return false;
}
const kingSquare = (board, color) => board.indexOf(color === "w" ? "K" : "k");
export const inCheck = (s, color = s.turn) => isAttacked(s.board, kingSquare(s.board, color), color === "w" ? "b" : "w");

// Pseudo-legal moves for the side to move (king-safety filtered in legalMoves).
function pseudoMoves(s) {
  const out = [], b = s.board, me = s.turn, opp = me === "w" ? "b" : "w";
  const add = (from, to, extra) => out.push({ from, to, ...extra });
  for (let i = 0; i < 64; i++) {
    const p = b[i]; if (!p || colorOf(p) !== me) continue;
    const [r, c] = rc(i), t = p.toLowerCase();
    if (t === "p") {
      const dir = me === "w" ? -1 : 1, start = me === "w" ? 6 : 1, promoRow = me === "w" ? 0 : 7;
      const r1 = r + dir;
      if (inb(r1, c) && !b[sq(r1, c)]) {
        if (r1 === promoRow) for (const pr of "qrbn") add(i, sq(r1, c), { promo: pr }); else add(i, sq(r1, c));
        const r2 = r + 2 * dir;
        if (r === start && !b[sq(r2, c)]) add(i, sq(r2, c), { flag: "2" });
      }
      for (const dc of [-1, 1]) {
        const cc = c + dc; if (!inb(r1, cc)) continue;
        const to = sq(r1, cc), tp = b[to];
        if (tp && colorOf(tp) === opp) { if (r1 === promoRow) for (const pr of "qrbn") add(i, to, { promo: pr }); else add(i, to); }
        else if (to === s.ep) add(i, to, { flag: "ep" });
      }
    } else if (t === "n") {
      for (const [dr, dc] of KN) { const rr = r + dr, cc = c + dc; if (!inb(rr, cc)) continue; const to = sq(rr, cc); if (!b[to] || colorOf(b[to]) === opp) add(i, to); }
    } else if (t === "k") {
      for (const [dr, dc] of KGM) { const rr = r + dr, cc = c + dc; if (!inb(rr, cc)) continue; const to = sq(rr, cc); if (!b[to] || colorOf(b[to]) === opp) add(i, to); }
      // castling
      const rights = s.castle, backRow = me === "w" ? 7 : 0;
      if (r === backRow && c === 4 && !inCheck(s, me)) {
        const kSide = me === "w" ? rights.K : rights.k, qSide = me === "w" ? rights.Q : rights.q;
        if (kSide && !b[sq(backRow, 5)] && !b[sq(backRow, 6)] && b[sq(backRow, 7)] && b[sq(backRow, 7)].toLowerCase() === "r"
          && !isAttacked(b, sq(backRow, 5), opp) && !isAttacked(b, sq(backRow, 6), opp)) add(i, sq(backRow, 6), { flag: "castle" });
        if (qSide && !b[sq(backRow, 3)] && !b[sq(backRow, 2)] && !b[sq(backRow, 1)] && b[sq(backRow, 0)] && b[sq(backRow, 0)].toLowerCase() === "r"
          && !isAttacked(b, sq(backRow, 3), opp) && !isAttacked(b, sq(backRow, 2), opp)) add(i, sq(backRow, 2), { flag: "castle" });
      }
    } else {
      const dirs = t === "b" ? DIAG : t === "r" ? ORTH : DIAG.concat(ORTH);
      for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc;
        while (inb(rr, cc)) { const to = sq(rr, cc); if (!b[to]) { add(i, to); } else { if (colorOf(b[to]) === opp) add(i, to); break; } rr += dr; cc += dc; }
      }
    }
  }
  return out;
}

export function makeMove(s, m) {
  const n = clone(s), b = n.board, p = b[m.from], me = s.turn;
  const [, fc] = rc(m.from), [tr] = rc(m.to);
  n.ep = -1;
  const isPawn = p.toLowerCase() === "p";
  const capture = !!b[m.to] || m.flag === "ep";
  b[m.to] = p; b[m.from] = "";
  if (m.flag === "ep") { const capRow = me === "w" ? tr + 1 : tr - 1; b[sq(capRow, m.to & 7)] = ""; }
  if (m.promo) b[m.to] = me === "w" ? m.promo.toUpperCase() : m.promo;
  if (m.flag === "2") n.ep = sq(me === "w" ? tr + 1 : tr - 1, m.to & 7);
  if (m.flag === "castle") {
    const backRow = me === "w" ? 7 : 0;
    if ((m.to & 7) === 6) { b[sq(backRow, 5)] = b[sq(backRow, 7)]; b[sq(backRow, 7)] = ""; }
    else { b[sq(backRow, 3)] = b[sq(backRow, 0)]; b[sq(backRow, 0)] = ""; }
  }
  // castling rights
  if (p === "K") { n.castle.K = n.castle.Q = false; }
  if (p === "k") { n.castle.k = n.castle.q = false; }
  if (m.from === 63 || m.to === 63) n.castle.K = false;
  if (m.from === 56 || m.to === 56) n.castle.Q = false;
  if (m.from === 7 || m.to === 7) n.castle.k = false;
  if (m.from === 0 || m.to === 0) n.castle.q = false;
  n.half = (isPawn || capture) ? 0 : s.half + 1;
  n.turn = me === "w" ? "b" : "w";
  if (me === "b") n.full = s.full + 1;
  return n;
}

export function legalMoves(s) {
  const me = s.turn, opp = me === "w" ? "b" : "w";
  return pseudoMoves(s).filter((m) => {
    const n = makeMove(s, m);
    return !isAttacked(n.board, kingSquare(n.board, me), opp);
  });
}

// Basic insufficient-material draw (K vs K, K+minor vs K, K+B vs K+B same colour).
function insufficient(board) {
  const pieces = board.filter(Boolean);
  const nonKing = pieces.filter((p) => p.toLowerCase() !== "k");
  if (nonKing.length === 0) return true;
  if (nonKing.length === 1 && "bn".includes(nonKing[0].toLowerCase())) return true;
  if (nonKing.length === 2 && nonKing.every((p) => p.toLowerCase() === "b")) {
    const sqs = []; board.forEach((p, i) => { if (p && p.toLowerCase() === "b") sqs.push((i >> 3) + (i & 7)); });
    if (sqs.length === 2 && (sqs[0] % 2) === (sqs[1] % 2)) return true;
  }
  return false;
}

// 'checkmate' | 'stalemate' | 'check' | 'draw' | 'ongoing'
export function status(s) {
  const moves = legalMoves(s);
  const checked = inCheck(s);
  if (!moves.length) return checked ? "checkmate" : "stalemate";
  if (s.half >= 100 || insufficient(s.board)) return "draw";
  return checked ? "check" : "ongoing";
}

// Short algebraic-ish notation for a move (for a move list). Not full SAN, but
// unambiguous enough to read: e.g. "Nf3", "exd5", "O-O", "e8=Q+".
export function moveSAN(s, m) {
  const p = s.board[m.from], t = p.toLowerCase();
  if (m.flag === "castle") return (m.to & 7) === 6 ? "O-O" : "O-O-O";
  const capture = !!s.board[m.to] || m.flag === "ep";
  let san;
  if (t === "p") san = (capture ? "abcdefgh"[m.from & 7] + "x" : "") + SQNAME(m.to) + (m.promo ? "=" + m.promo.toUpperCase() : "");
  else san = p.toUpperCase() + (capture ? "x" : "") + SQNAME(m.to);
  const n = makeMove(s, m), st = status(n);
  if (st === "checkmate") san += "#"; else if (st === "check" || inCheck(n)) san += "+";
  return san;
}

function perft(s, depth) {
  if (depth === 0) return 1;
  let nodes = 0;
  for (const m of legalMoves(s)) nodes += perft(makeMove(s, m), depth - 1);
  return nodes;
}

export const CHESS_TEST = { perft, parseFEN, toFEN, legalMoves, makeMove, status, SQNAME, sq, rc };
