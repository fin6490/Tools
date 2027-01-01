// locker-check.mjs — checks Davy's Locker (js/lockerbank.js and js/lockerlogic.js):
//   node build/locker-check.mjs [games]
// Works out every number whose story is maths again from scratch, checks nothing's used
// twice or given away by its own clue, checks the order of the days, and then plays some
// thousands of games to see how hard it is. Prints "0 problems" when all's well.
import { ROWS, TREASURES, LOCKER_FROM, lockerFor, practiceFor } from "../js/lockerbank.js";
import { ALL, GOES, CARDS, digits, marks, read, replay, clash, deckFor, pointsFor } from "../js/lockerlogic.js";
import { CHESS_TEST } from "../js/chesslib.js";

const bad = [], say = (...a) => bad.push(a.join(" "));
const C = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
const T = (n) => n * (n + 1) / 2, P = (n) => n * (n + 1) * (2 * n + 1) / 6, H = (n) => n * (n + 1) * (n + 2) / 6, cub = (n) => T(n) ** 2;
const prime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const divs = (n) => { let s = 0; for (let i = 1; i < n; i++) if (n % i === 0) s += i; return s; };
const pw = (n, f) => [...String(n)].reduce((a, c) => a + f(+c), 0) === n, nth = (k) => { let n = 1; while (k) if (prime(++n)) k--; return n; };
const same = (a, b) => [...a].sort().join("") === [...b].sort().join("");
const kap = (n) => { for (let i = 0; i < 9; i++) { const d = [...String(n).padStart(4, "0")].sort(); n = +d.slice().reverse().join("") - +d.join(""); } return n; };
const twoCubes = (n) => { let c = 0; for (let a = 1; a < 22; a++) for (let b = a; b < 22; b++) if (a ** 3 + b ** 3 === n) c++; return c; };
const flip = (n) => +[...String(n)].reverse().map((c) => ({ 0: 0, 1: 1, 6: 9, 8: 8, 9: 6 })[c] ?? "x").join("");
let c27 = 27, top = 27; while (c27 > 1) { c27 = c27 % 2 ? 3 * c27 + 1 : c27 / 2; top = Math.max(top, c27); }
// every number whose story is maths, worked out again from scratch
const PROVE = { 1296: 6 ** 4, 7776: 6 ** 5, 1024: 2 ** 10, 8192: 2 ** 13, 1326: C(52, 2), 5040: 7 * 6 * 5 * 4 * 3 * 2, 1820: C(16, 4), 3003: C(15, 5), 3744: 13 * C(4, 3) * 12 * C(4, 2), 4950: C(100, 2), 1225: C(50, 2), 1140: C(20, 3), 4060: C(30, 3), 1365: C(15, 4), 4845: C(20, 4), 3432: C(14, 7), 5005: C(15, 6), 8008: C(16, 6), 1680: 8 * 7 * 6 * 5, 3024: 9 * 8 * 7 * 6, 6840: 20 * 19 * 18, 1320: 12 * 11 * 10, 2730: 15 * 14 * 13, 2187: 3 ** 7, 4368: C(16, 5), 8568: C(18, 5), 2652: 52 * 51, 5148: 4 * C(13, 5), 3125: 5 ** 5,
  8128: divs(8128), 1634: pw(1634, (d) => d ** 4), 9474: pw(9474, (d) => d ** 4), 8208: pw(8208, (d) => d ** 4), 3141: Math.floor(Math.PI * 1000), 2718: Math.floor(Math.E * 1000), 1618: Math.floor((1 + 5 ** .5) / 2 * 1000), 1414: Math.floor(2 ** .5 * 1000), 1732: Math.floor(3 ** .5 * 1000), 6283: Math.floor(2 * Math.PI * 1000), 1729: twoCubes(1729) === 2 && Array.from({ length: 1728 }, (_, i) => i + 1).every((n) => twoCubes(n) < 2), 4104: twoCubes(4104) === 2,
  2520: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((d) => 2520 % d === 0) && ![...Array(2519)].some((_, n) => n && [...Array(10)].every((_, d) => n % (d + 1) === 0)), 2178: 2178 * 4 === 8712, 3435: pw(3435, (d) => d ** d), 1233: 12 ** 2 + 33 ** 2, 8833: 88 ** 2 + 33 ** 2, 2592: 2 ** 5 * 9 ** 2, 1458: 18 * 81, 1260: 21 * 60 === 1260 && same("2160", "1260"), 1395: 15 * 93 === 1395 && same("1593", "1395"), 1435: 35 * 41 === 1435 && same("3541", "1435"), 6880: 80 * 86 === 6880 && same("8086", "6880"), 1210: divs(1210) === 1184 && divs(1184) === 1210, 2924: divs(2924) === 2620 && divs(2620) === 2924,
  7393: [7, 73, 739, 7393].every(prime), 1193: [1193, 1931, 9311, 3119].every(prime), 2357: prime(2357), 9973: prime(9973) && ![...Array(26)].some((_, i) => prime(9974 + i)), 1009: prime(1009) && ![...Array(9)].some((_, i) => prime(1000 + i)), 1691: flip(1691), 1881: flip(1881), 2002: true, 1234: true, 9876: true, 6174: [1234, 9831, 1000, 5566].every((n) => kap(n) === 6174),
  1597: 610 + 987, 2584: 987 + 1597, 4181: 1597 + 2584, 6765: 2584 + 4181, 5050: T(100), 1275: T(50), 2080: T(64), 2016: T(63), 1830: T(60), 3240: T(80), 4900: P(24), 2870: P(20), 1240: P(15), 9455: P(30), 5525: P(25), 1540: H(20), 4960: H(30), 2600: H(24), 3571: nth(500), 7919: nth(1000), 1060: [...Array(100)].reduce((s, _, n) => s + (prime(n) ? n : 0), 0), 2550: T(50) * 2, 2500: 50 * 50, 1211: true, 9232: top, 4096: 2 ** 12, 4356: cub(11), 6084: cub(12), 8191: 2 ** 13 - 1, 5778: 3571 + 2207, 3280: [...Array(8)].reduce((s, _, i) => s + 3 ** i, 0),
  1760: 1760, 5280: 1760 * 3, 1609: Math.round(1760 * .9144), 3600: 3600, 1440: 24 * 60, 8760: 365 * 24, 4840: 22 * 220, 1008: 6 * 168, 5400: 90 * 60, 1461: 365 * 4 + 1, 7305: 365 * 20 + 5, 2922: 365 * 8 + 2, 4546: Math.round(4546.09), 3785: Math.round(231 * 2.54 ** 3), 1016: Math.round(2240 * .45359237), 1080: 6 * 180, 1800: 10 * 180, 2640: 5280 / 2, 7920: 220 * 36, 7200: 7200, 2880: 2880, 4320: 4320, 3937: Math.round(10000 / 2.54), 4047: Math.round(4840 * .9144 ** 2), 2205: Math.round(1000 / .45359237), 8784: 366 * 24, 1852: 1852, 2240: 20 * 112, 6080: 6080 };
// noughts and crosses boards you can reach, and a game of chess after three turns
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], boards = new Set();
const play3 = (b, p) => { if (boards.has(b)) return; boards.add(b); if (LINES.some(([x, y, z]) => b[x] !== "." && b[x] === b[y] && b[y] === b[z])) return; for (let i = 0; i < 9; i++) if (b[i] === ".") play3(b.slice(0, i) + p + b.slice(i + 1), p === "X" ? "O" : "X"); };
play3(".........", "X");
PROVE[5478] = boards.size;
PROVE[8902] = CHESS_TEST.perft(CHESS_TEST.parseFEN("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"), 3);

/* ---------- the bank ---------- */
const ids = TREASURES.map((t) => t.id), seen = new Map(), LET = { O: 0, I: 1, Z: 2, E: 3, H: 4, S: 5, G: 6, L: 7, B: 8 };
ROWS.forEach(([t, n, hint, story], i) => {
  const day = LOCKER_FROM + i;
  if (!ids.includes(t)) say(day, "no such treasure", t);
  if (!Number.isInteger(n) || n < 1000 || n > 9999) say(day, n, "out of range");
  if (seen.has(n)) say(n, "used on", day, "and", seen.get(n)); seen.set(n, day);
  if (!hint || !story || hint.length > 62 || story.length > 125) say(n, "words missing or too long");
  if (hint.replace(/[,\s]/g, "").includes(String(n))) say(n, "given away by its clue:", hint);
  if (["dice", "key", "shell", "compass"].includes(t)) { const v = PROVE[n]; if (v === undefined) say(n, "not proved"); else if (v !== true && v !== n) say(n, "is wrong: it's", v); }
  if (t === "gem") { const f = hint.replace("Work out ", "").split(" × ").map(Number); if (f.reduce((a, b) => a * b) !== n || new Set(f).size !== 1) say(n, "isn't", hint); }
  if (t === "calc") { const w = story.match(/says ([A-Z]+)\./)[1]; if (+[...w].reverse().map((c) => LET[c]).join("") !== n) say(n, "isn't", w); }
  if (i >= 2 && [0, 1, 2].every((k) => String(ROWS[i - k][1])[0] === "1")) say(day, "a third day running that starts with 1");
  if (i && ROWS[i - 1][0] === t) say(day, t, "two days running");
});
const rounds = Math.floor(ROWS.length / ids.length);
for (let r = 0; r < rounds && new Set(ROWS.slice(r * 12, r * 12 + 12).map((x) => x[0])).size === 12; r++) if (r === rounds - 1) console.log("every round has all twelve treasures");
for (let s = 1; s < 4000; s++) { const p = practiceFor(s * 37); if (seen.has(p.ans)) say("practice gives away", p.ans); const m = p.hint.match(/(\d+) × (\d+)(?: \+ (\d+))?/); if (+m[1] * +m[2] + +(m[3] || 0) !== p.ans) say("practice sum wrong", p.hint, p.ans); }

/* ---------- the rules ---------- */
if (marks(1123, 1211) !== "2110" || marks(1111, 1234) !== "2000" || marks(4321, 1234) !== "1111" || marks(2200, 1022) !== "1110") say("marks are wrong");
for (const id of Object.keys(CARDS)) for (let i = 0; i < 300; i++) { const a = ALL[(i * 733 + 17) % 9000], k = read(id, a); if (!k.fits(a)) say(id, "rules out its own number", a); if (/undefined|NaN/.test(k.text) || k.text.length > 34) say(id, "words:", k.text); }

/* ---------- playing it ---------- */
const N = +process.argv[2] || 300, pick = (a) => a[Math.floor(Math.random() * a.length)];
// Someone who forgets a share of what the colours told them (the page reminds you of the rest).
function game({ ans, deck }, slip) {
  const moves = [], lights = [];
  for (;;) {
    let s = replay(ans, deck, moves);
    if (s.over) return { won: s.won, goes: s.goes, lights };
    if (!s.picking) throw new Error("stuck");
    if (!s.offer.length && s.cands.length > 1) say("no card to pick", ans, JSON.stringify(moves));
    if (new Set(s.offer).size !== s.offer.length) say("the same card twice", ans);
    moves.push({ c: s.offer.length ? pick(s.offer) : "" }); s = replay(ans, deck, moves);
    if (!s.cands.includes(ans)) say("lost the answer", ans, JSON.stringify(moves));
    lights.push(s.cands.length);
    const mine = s.rows.filter((r) => r.marks && Math.random() > slip), clued = s.rows.filter((r) => r.fits);
    const pool = slip ? ALL.filter((c) => clued.every((r) => r.fits(c)) && mine.every((r) => marks(r.guess, c) === r.marks)) : s.cands, g = s.rows.some((r) => r.card === "story") ? ans : pick(pool);
    const why = clash(s.rows, g); if (!!why !== !s.cands.includes(g)) say("the nudge is wrong", ans, g, JSON.stringify(moves));
    if (why && /undefined/.test(why.text)) say("the nudge has no words", ans, g);
    moves[moves.length - 1].g = g;
  }
}
for (const slip of [0, 0.25, 0.5]) {
  const h = Array(GOES + 1).fill(0), L = []; let miss = 0;
  for (let i = 0; i < N; i++) { const x = game(slip ? { ans: pick(ALL), deck: deckFor(Math.floor(Math.random() * 1e6)) } : lockerFor(LOCKER_FROM + i), slip); if (x.won) h[x.goes]++; else miss++; x.lights.forEach((v, j) => (L[j] ||= []).push(v)); }
  const avg = h.reduce((s, v, i) => s + v * i, 0) / (N - miss);
  console.log(`forgets ${slip * 100}%: opened in 1 to 6: ${h.slice(1).map((v) => Math.round(100 * v / N)).join(" ")}; missed ${(100 * miss / N).toFixed(1)}%; average ${avg.toFixed(2)}; lights left after each clue (middle game): ${L.map((a) => a.sort((p, q) => p - q)[a.length >> 1]).join(" > ")}`);
}
if (pointsFor(true, 1) !== 1000 || pointsFor(true, 6) !== 500 || pointsFor(false, 6) !== 100) say("points are wrong");
console.log(ROWS.length, "days from", LOCKER_FROM);
console.log(bad.length ? bad.slice(0, 20).join("\n") : "0 problems"); process.exit(bad.length ? 1 : 0);
