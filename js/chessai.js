// chessai.js — a small negamax + alpha-beta chess bot for SpinDecks, built on the
// perft-validated engine in chesslib.js. Material + piece-square evaluation with a
// capture-only quiescence search so it doesn't hang pieces. Three strengths:
// Easy (depth 1, often plays a random move), Medium (depth 2 + quiescence),
// Hard (depth 3 + quiescence). A node cap keeps the worst case responsive.
import { legalMoves, makeMove, inCheck } from "./chesslib.js?v=20261226o";

const PV = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

// Piece-square tables, printed a8-first (top row = rank 8) from White's point of
// view. White reads T[i]; Black mirrors vertically with T[i ^ 56].
const PST = {
  p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
};

const MATE = 100000;
const isW = (p) => p >= "A" && p <= "Z";

// Static evaluation from the side-to-move's point of view (negamax convention).
export function evaluate(s) {
  let score = 0;
  const b = s.board;
  for (let i = 0; i < 64; i++) {
    const p = b[i]; if (!p) continue;
    const t = p.toLowerCase();
    if (isW(p)) score += PV[t] + PST[t][i ^ 56];
    else score -= PV[t] + PST[t][i];
  }
  return s.turn === "w" ? score : -score;
}

const isCapture = (s, m) => !!s.board[m.to] || m.flag === "ep";
// MVV-LVA-ish ordering: try captures of big pieces by small pieces, and
// promotions, first — this makes alpha-beta prune far more.
function orderScore(s, m) {
  let v = 0;
  if (isCapture(s, m)) { const victim = s.board[m.to]; v += 10 * (victim ? PV[victim.toLowerCase()] : 100) - PV[s.board[m.from].toLowerCase()]; }
  if (m.promo) v += PV[m.promo] || 0;
  return v;
}

let nodes = 0;
const NODE_CAP = 240000;

function quiesce(s, alpha, beta) {
  const stand = evaluate(s);
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  if (nodes > NODE_CAP) return alpha;
  const caps = legalMoves(s).filter((m) => isCapture(s, m)).sort((a, b2) => orderScore(s, b2) - orderScore(s, a));
  for (const m of caps) {
    nodes++;
    const v = -quiesce(makeMove(s, m), -beta, -alpha);
    if (v >= beta) return beta;
    if (v > alpha) alpha = v;
  }
  return alpha;
}

function search(s, depth, alpha, beta, ply) {
  const moves = legalMoves(s);
  if (!moves.length) return inCheck(s) ? -(MATE - ply) : 0; // checkmate / stalemate
  if (depth <= 0) return quiesce(s, alpha, beta);
  if (nodes > NODE_CAP) return evaluate(s);
  moves.sort((a, b) => orderScore(s, b) - orderScore(s, a));
  let best = -Infinity;
  for (const m of moves) {
    nodes++;
    const v = -search(makeMove(s, m), depth - 1, -beta, -alpha, ply + 1);
    if (v > best) best = v;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

const LEVELS = { easy: { depth: 1, rand: 0.35 }, medium: { depth: 2, rand: 0.08 }, hard: { depth: 3, rand: 0 } };

// Choose a move for the side to move. `level` is "easy"|"medium"|"hard".
// Returns a move object from legalMoves(s), or null if there are none.
export function bestMove(s, level = "medium") {
  const cfg = LEVELS[level] || LEVELS.medium;
  const moves = legalMoves(s);
  if (!moves.length) return null;
  if (moves.length === 1) return moves[0];
  // Easy sometimes just plays a random legal move, so beginners can win.
  if (cfg.rand && Math.random() < cfg.rand) return moves[(Math.random() * moves.length) | 0];
  nodes = 0;
  moves.sort((a, b) => orderScore(s, b) - orderScore(s, a));
  let best = -Infinity; const scored = [];
  // Full window per root move so scores are exact — a shared alpha would let
  // fail-high moves tie the true best and make the pick-among-best random.
  for (const m of moves) {
    const v = -search(makeMove(s, m), cfg.depth - 1, -Infinity, Infinity, 1);
    scored.push({ m, v });
    if (v > best) best = v;
  }
  // Pick among moves within a small margin of the best, so play isn't robotic.
  const margin = cfg.depth <= 1 ? 30 : 12;
  const top = scored.filter((x) => x.v >= best - margin);
  return top[(Math.random() * top.length) | 0].m;
}

export const AI_TEST = { evaluate, bestMove, search, PST };
