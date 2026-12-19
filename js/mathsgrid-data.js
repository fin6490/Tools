// mathsgrid-data.js — the number properties and the daily grid builder for
// Maths Grid (3×3: each square needs a whole number from 1 to 100 that fits both
// its row rule and its column rule; no number used twice). Pure functions, no DOM,
// so the generator can be checked in Node.

export const MAX_N = 100;
const NUMS = Array.from({ length: MAX_N }, (_, i) => i + 1);
const digitSum = (n) => String(n).split("").reduce((a, d) => a + +d, 0);
const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const nFactors = (n) => { let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return c; };
const SQUARES = new Set(NUMS.filter((n) => Number.isInteger(Math.sqrt(n))));
const TRI = new Set(NUMS.filter((n) => Number.isInteger((Math.sqrt(8 * n + 1) - 1) / 2)));
const FIB = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55, 89]);
const CUBES = new Set([1, 8, 27, 64]);
const PRONIC = new Set([2, 6, 12, 20, 30, 42, 56, 72, 90]);

// fam groups rules that would make a dull or impossible pairing (two "multiple
// of" rules are fine; the set checks below catch subsets and empty squares).
// why(n) explains in a few words why n fails, for the wrong-guess message.
const P = [];
// w = how often the rule is drawn (broad, samey rules less; the classic
// number facts more). hint = a one-line reminder shown when you tap the rule.
const add = (id, label, fam, test, w = 1) => P.push({ id, label, fam, test, w });
add("even", "Even", "parity", (n) => n % 2 === 0, 0.4);
add("odd", "Odd", "parity", (n) => n % 2 === 1, 0.4);
add("prime", "Prime", "prime", isPrime, 2);
add("square", "Square number", "shape", (n) => SQUARES.has(n), 2);
add("cube", "Cube number", "shape", (n) => CUBES.has(n), 1.6);
add("tri", "Triangular number", "shape", (n) => TRI.has(n), 1.2);
add("fib", "Fibonacci number", "shape", (n) => FIB.has(n), 1.3);
add("sq1", "One more than a square", "shape", (n) => SQUARES.has(n - 1));
add("sqm1", "One less than a square", "shape", (n) => SQUARES.has(n + 1));
add("pronic", "Two consecutive numbers multiplied", "shape", (n) => PRONIC.has(n));
[3, 4, 5, 6, 7, 8, 9, 11, 12].forEach((k) => add("m" + k, `Multiple of ${k}`, "mult", (n) => n % k === 0, k === 11 || k === 12 ? 1.6 : 1.2));
[24, 36, 48, 60, 72, 84, 90, 96, 100].forEach((k) => add("f" + k, `Factor of ${k}`, "factor", (n) => k % n === 0));
[7, 8, 9, 10, 11, 12].forEach((k) => add("ds" + k, `Digits add up to ${k}`, "dsum", (n) => digitSum(n) === k, 1.6));
add("dsodd", "Digit sum is odd", "dsum", (n) => digitSum(n) % 2 === 1, 0.2);
add("dsprime", "Digit sum is prime", "dsum", (n) => isPrime(digitSum(n)), 0.35);
add("twod", "Two-digit number", "digits", (n) => n >= 10 && n <= 99, 0.25);
add("has7", "Has a 7 in it", "digits", (n) => String(n).includes("7"));
add("has3", "Has a 3 in it", "digits", (n) => String(n).includes("3"));
add("end1", "Ends in 1", "ends", (n) => n % 10 === 1, 1.5);
add("end9", "Ends in 9", "ends", (n) => n % 10 === 9, 1.5);
add("end5", "Ends in 5", "ends", (n) => n % 10 === 5);
add("rep", "Both digits the same", "digits", (n) => n >= 11 && n <= 99 && n % 11 === 0, 1.5);
add("tgu", "Tens digit bigger than units digit", "digits", (n) => n >= 10 && n <= 99 && Math.floor(n / 10) % 10 > n % 10, 0.3);
add("tlu", "Tens digit smaller than units digit", "digits", (n) => n >= 10 && n <= 99 && Math.floor(n / 10) % 10 < n % 10, 0.3);
add("lt30", "Less than 30", "range", (n) => n < 30, 0.15);
add("b2560", "Between 25 and 60", "range", (n) => n >= 25 && n <= 60, 0.3);
add("gt50", "More than 50", "range", (n) => n > 50, 0.3);
add("gt75", "More than 75", "range", (n) => n > 75, 0.4);
add("nf4", "Exactly 4 factors", "nfact", (n) => nFactors(n) === 4, 0.6);
add("nf6", "Six or more factors", "nfact", (n) => nFactors(n) >= 6, 0.35);
add("nf3", "Exactly 3 factors", "nfact", (n) => nFactors(n) === 3, 1.5);

const HINTS = {
  even: "Divides exactly by 2.", odd: "Doesn't divide by 2.",
  prime: "Exactly two factors: 1 and itself. (1 isn't prime.)",
  square: "1, 4, 9, 16, 25… (a number times itself).", cube: "1, 8, 27, 64 (a number times itself, times itself).",
  tri: "1, 3, 6, 10, 15… (add 1, then 2, then 3…).", fib: "1, 2, 3, 5, 8, 13… (each is the two before added).",
  sq1: "2, 5, 10, 17… (a square plus 1).", sqm1: "3, 8, 15, 24… (a square minus 1).",
  pronic: "2, 6, 12, 20… (like 4 × 5).",
  dsodd: "Add the digits: 23 → 2 + 3 = 5, which is odd.", dsprime: "Add the digits: 23 → 2 + 3 = 5, which is prime.",
  twod: "10 to 99.", has7: "Any digit is a 7.", has3: "Any digit is a 3.",
  rep: "11, 22, 33… 99.", tgu: "Like 52 (5 > 2). One-digit numbers don't count.", tlu: "Like 25 (2 < 5). One-digit numbers don't count.",
  lt30: "1 to 29.", b2560: "25 to 60, including both.", gt50: "51 to 100.", gt75: "76 to 100.",
  nf4: "Like 6: 1, 2, 3, 6.", nf6: "Like 12: 1, 2, 3, 4, 6, 12.", nf3: "Like 4: 1, 2, 4.",
};
const hintFor = (id) => HINTS[id] || (id[0] === "m" ? `In the ${id.slice(1)} times table.` : id[0] === "f" ? `Divides into ${id.slice(1)} exactly.` : id.startsWith("ds") ? `Add the digits: 34 → 3 + 4 = 7.` : id.startsWith("end") ? `The last digit is ${id.slice(3)}.` : "");
export const PROPS = P.map((p) => ({ ...p, hint: hintFor(p.id), set: new Set(NUMS.filter(p.test)) }));
export const PROP = Object.fromEntries(PROPS.map((p) => [p.id, p]));

// Every valid answer for one square.
export const cellAnswers = (rowId, colId) => NUMS.filter((n) => PROP[rowId].set.has(n) && PROP[colId].set.has(n));

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Can the nine squares be filled with nine different numbers? (Small backtrack.)
function fillable(cells) {
  const order = cells.map((c, i) => i).sort((a, b) => cells[a].length - cells[b].length);
  const used = new Set();
  const go = (k) => {
    if (k === order.length) return true;
    for (const n of cells[order[k]]) { if (used.has(n)) continue; used.add(n); if (go(k + 1)) return true; used.delete(n); }
    return false;
  };
  return go(0);
}

// Difficulty by weekday (0 = Sunday): fewer answers per square later in the week.
// [fewest answers allowed in a square, most allowed, total answers across the grid lo–hi].
const BANDS = { 1: [4, 40, 75, 140], 2: [3, 36, 60, 115], 3: [3, 30, 50, 95], 4: [2, 28, 40, 78], 5: [2, 24, 32, 62], 6: [2, 20, 24, 50], 0: [3, 32, 50, 100] };
const weightedOrder = (rng, list) => list.map((p) => [Math.pow(rng(), 1 / p.w), p]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);

// Build a grid from a seed. Returns { rows:[id×3], cols:[id×3], answers:[[n…]×9] }.
// Rows are drawn first; columns are then drawn only from rules that make a fair
// square with every row (enough answers, not too many, neither rule swallowing
// the other), so a good grid turns up in a handful of tries.
export function buildGrid(seed, weekday = 1) {
  const rng = mulberry32(seed >>> 0);
  const [minC, maxC, lo, hi] = BANDS[weekday] || BANDS[1];
  const okCell = (r, c) => { const n = cellAnswers(r.id, c.id).length; return n >= minC && n <= maxC && n !== r.set.size && n !== c.set.size; };
  for (let attempt = 0; attempt < 3000; attempt++) {
    const rows = [];
    for (const p of weightedOrder(rng, PROPS)) { if (!rows.some((x) => x.fam === p.fam)) rows.push(p); if (rows.length === 3) break; }
    const cands = weightedOrder(rng, PROPS.filter((p) => !rows.some((r) => r.fam === p.fam) && rows.every((r) => okCell(r, p))));
    const cols = [];
    for (const p of cands) { if (!cols.some((x) => x.fam === p.fam)) cols.push(p); if (cols.length === 3) break; }
    if (cols.length < 3) continue;
    const answers = rows.flatMap((r) => cols.map((c) => cellAnswers(r.id, c.id)));
    const total = answers.reduce((t, a) => t + a.length, 0);
    if (total < lo || total > hi) continue;
    if (!fillable(answers)) continue;
    return { rows: rows.map((p) => p.id), cols: cols.map((p) => p.id), answers, attempt };
  }
  // A safe fallback grid (not expected).
  const rows = ["m3", "m4", "m5"], cols = ["lt30", "b2560", "gt50"];
  return { rows, cols, answers: rows.flatMap((r) => cols.map((c) => cellAnswers(r, c))), fallback: true };
}

// Puzzle day (1 = 1 Jan 2026, UTC — the same number the boards use) → that day's
// grid, the same for everyone.
export function gridForDay(day) {
  return buildGrid(0x6D47 * 1000 + day * 7919, new Date(Date.UTC(2026, 0, day)).getUTCDay());
}

// Why doesn't n fit? A short reason for the wrong-guess message.
export function whyNot(n, rowId, colId) {
  const r = PROP[rowId], c = PROP[colId];
  if (!Number.isInteger(n) || n < 1 || n > MAX_N) return `Pick a whole number from 1 to ${MAX_N}.`;
  const fr = r.set.has(n), fc = c.set.has(n);
  if (!fr && !fc) return `${n} fails both rules.`;
  return `${n} isn't “${(fr ? c : r).label.toLowerCase()}”.`;
}
