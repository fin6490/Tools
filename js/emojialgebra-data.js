// Emoji Algebra: puzzle generation (no DOM, so it can be checked in Node).
// From day 362 a day has five puzzles of different kinds, easy to hard: picture
// sums, balance scales, swaps, grids of totals and number walls (setFor, at the
// bottom). Before that it had three sets of picture sums (puzzlesFor), which the
// printable sheets still use. Built from the puzzle day, so everyone gets the same.

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rint = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
function shuffled(rng, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// k distinct values from lo..hi.
function distinct(rng, k, lo, hi, avoid = []) {
  const out = [];
  let guard = 0;
  while (out.length < k && guard++ < 500) { const v = rint(rng, lo, hi); if (!out.includes(v) && !avoid.includes(v)) out.push(v); }
  return out;
}

// Flat drawn fruit (viewBox 0 0 40 40), so they look the same on every phone.
const STEM = "#6b4423", LEAF = "#3fae5a";
export const FRUITS = [
  { id: "apple", emoji: "🍎", one: "apple", many: "apples",
    svg: `<path d="M20 12.5c-3.2-2.6-10.6-3-12.6 3.6-2 6.4 1.6 15.4 6 17.6 2.2 1.1 3.4.4 4.4-.2.9-.5 1.5-.5 2.4 0 1 .6 2.2 1.3 4.4.2 4.4-2.2 8-11.2 6-17.6-2-6.6-9.4-6.2-10.6-3.6z" fill="#e5484d"/><path d="M20 13c0-3 .9-5.6 3-7.4" stroke="${STEM}" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M22.6 9.4c2.6-3.2 6.6-3.4 8.4-2.2-1.6 3.4-5.4 4.6-8.4 2.2z" fill="${LEAF}"/><ellipse cx="13.6" cy="19.5" rx="2" ry="3.6" fill="#fff" opacity=".35"/>` },
  { id: "orange", emoji: "🍊", one: "orange", many: "oranges",
    svg: `<circle cx="20" cy="22.5" r="12.5" fill="#f5921e"/><path d="M20 10.2c0-2 .6-3.6 2-4.6" stroke="${STEM}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M21.2 8.8c2.4-2.4 6-2.4 7.6-1.2-1.6 2.8-5 3.6-7.6 1.2z" fill="${LEAF}"/><ellipse cx="14.6" cy="18.6" rx="2.2" ry="3.4" fill="#fff" opacity=".3"/><circle cx="25" cy="27" r=".9" fill="#c46c0d"/><circle cx="17" cy="29" r=".9" fill="#c46c0d"/><circle cx="27" cy="20" r=".9" fill="#c46c0d"/>` },
  { id: "lemon", emoji: "🍋", one: "lemon", many: "lemons",
    svg: `<path d="M5.5 21c1.6-1.2 2.8-3.4 4.6-5.2 5.4-5.4 14.4-5.4 19.8 0 1.8 1.8 3 4 4.6 5.2-1.6 1.2-2.8 3.4-4.6 5.2-5.4 5.4-14.4 5.4-19.8 0-1.8-1.8-3-4-4.6-5.2z" fill="#f5d020"/><ellipse cx="15" cy="17.4" rx="3.4" ry="1.6" fill="#fff" opacity=".4" transform="rotate(-18 15 17.4)"/>` },
  { id: "cherries", emoji: "🍒", one: "pair of cherries", many: "pairs of cherries",
    svg: `<path d="M13 27.5c1.4-8.6 6-15.6 11.6-20.4M27.4 28c-1-7.6-1.6-14.2-2.8-20.8" stroke="#4d8a2c" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M24.6 7.2c3.2-2.6 7.6-1.8 9 .2-2.6 2.6-6.6 2.4-9-.2z" fill="${LEAF}"/><circle cx="12.6" cy="28.6" r="6.6" fill="#d7263d"/><circle cx="27.4" cy="29" r="6.6" fill="#c11d33"/><ellipse cx="10.4" cy="26.4" rx="1.4" ry="2.2" fill="#fff" opacity=".4"/><ellipse cx="25.2" cy="26.8" rx="1.4" ry="2.2" fill="#fff" opacity=".4"/>` },
  { id: "grapes", emoji: "🍇", one: "bunch of grapes", many: "bunches of grapes",
    svg: `<path d="M20 11c0-2.4.8-4.4 2.4-5.6" stroke="${STEM}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M21.6 8.4c2.6-2.6 6.4-2.6 8-1.2-1.8 3-5.4 3.8-8 1.2z" fill="${LEAF}"/><g fill="#8e5bd6"><circle cx="13" cy="15.6" r="4.6"/><circle cx="20" cy="14.6" r="4.6"/><circle cx="27" cy="15.6" r="4.6"/><circle cx="16.4" cy="22.4" r="4.6"/><circle cx="23.6" cy="22.4" r="4.6"/><circle cx="20" cy="29.4" r="4.6"/></g><g fill="#fff" opacity=".3"><circle cx="11.6" cy="14" r="1.2"/><circle cx="18.6" cy="13" r="1.2"/><circle cx="15" cy="20.8" r="1.2"/><circle cx="18.6" cy="27.8" r="1.2"/></g>` },
  { id: "strawberry", emoji: "🍓", one: "strawberry", many: "strawberries",
    svg: `<path d="M20 35c-7.4-4.6-12.6-11-11.6-17.4.6-4 4.6-6.4 11.6-6.4s11 2.4 11.6 6.4C32.6 24 27.4 30.4 20 35z" fill="#ef3b4f"/><path d="M11.4 12.6l5-.4 3.6-4.6 3.6 4.6 5 .4-4 3.4-4.6-1.6-4.6 1.6z" fill="${LEAF}"/><g fill="#ffd56b"><ellipse cx="15" cy="19.6" rx=".8" ry="1.2"/><ellipse cx="20" cy="18.6" rx=".8" ry="1.2"/><ellipse cx="25" cy="19.6" rx=".8" ry="1.2"/><ellipse cx="17.4" cy="24.4" rx=".8" ry="1.2"/><ellipse cx="22.6" cy="24.4" rx=".8" ry="1.2"/><ellipse cx="20" cy="29.4" rx=".8" ry="1.2"/></g>` },
  { id: "banana", emoji: "🍌", one: "banana", many: "bananas",
    svg: `<path d="M8.4 9.6c-.6 11.4 8 21.4 21.6 21 2.2-.1 3.4-1.4 3-2.4-.4-.8-1.4-.8-2.6-.8-9.6.2-16.6-6.6-17.8-16.4-.2-2-1.2-3-2.4-3-.8 0-1.6.6-1.8 1.6z" fill="#f7d33c"/><path d="M12.4 11.2c1.6 8.8 8 14.6 17 15.4" stroke="#e0b020" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M8.6 9.8c-.4-1.8.2-3.4 1.4-3.6l1.2 2.6z" fill="${STEM}"/><circle cx="31.6" cy="29.2" r="1.2" fill="${STEM}"/>` },
  { id: "pear", emoji: "🍐", one: "pear", many: "pears",
    svg: `<path d="M20 10.6c3.2 0 4.6 2.8 4.8 5.8.2 2.6 1.4 3.8 3.2 5.6 2 2 3 4.2 3 6.6 0 4.8-4.8 7.4-11 7.4S9 33.4 9 28.6c0-2.4 1-4.6 3-6.6 1.8-1.8 3-3 3.2-5.6.2-3 1.6-5.8 4.8-5.8z" fill="#b5d334"/><path d="M20 11c0-2.4.6-4.2 2-5.6" stroke="${STEM}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M21.4 8c2.2-2.6 5.8-2.8 7.4-1.6-1.6 3-5 3.8-7.4 1.6z" fill="${LEAF}"/><ellipse cx="15" cy="26" rx="2" ry="3.4" fill="#fff" opacity=".3"/>` },
  { id: "melon", emoji: "🍉", one: "slice of watermelon", many: "slices of watermelon",
    svg: `<path d="M3.5 14.5h33c0 9.2-7.4 16.6-16.5 16.6S3.5 23.7 3.5 14.5z" fill="#3fae5a"/><path d="M6.6 14.5h26.8c0 7.4-6 13.4-13.4 13.4S6.6 21.9 6.6 14.5z" fill="#f2f7e6"/><path d="M8.4 14.5h23.2c0 6.4-5.2 11.6-11.6 11.6S8.4 20.9 8.4 14.5z" fill="#f2545b"/><g fill="#2b2b2b"><ellipse cx="14" cy="18.6" rx=".9" ry="1.4"/><ellipse cx="20" cy="21.6" rx=".9" ry="1.4"/><ellipse cx="26" cy="18.6" rx=".9" ry="1.4"/><ellipse cx="17" cy="17" rx=".9" ry="1.4"/><ellipse cx="23" cy="17" rx=".9" ry="1.4"/></g>` },
];

export const LEVELS = [
  { name: "Warm-up", pts: 250 },
  { name: "Main", pts: 350 },
  { name: "Brain-buster", pts: 400 },
];
export const TRIES = 3;
export const TRY_SHARE = [1, 0.6, 0.3];

// A term is { f: fruit index, n: how many in the picture }.
const T = (f, n = 1) => ({ f, n });
export const termValue = (t, v) => v[t.f] * t.n;
// × before + and −, then left to right, like the order of operations.
export function evalExpr(terms, ops, v) {
  const vals = terms.map((t) => termValue(t, v));
  const nums = [vals[0]], os = [];
  ops.forEach((o, i) => { if (o === "×") nums[nums.length - 1] *= vals[i + 1]; else { os.push(o); nums.push(vals[i + 1]); } });
  return nums.slice(1).reduce((acc, x, i) => (os[i] === "+" ? acc + x : acc - x), nums[0]);
}
const line = (terms, ops, v) => ({ terms, ops, rhs: evalExpr(terms, ops, v) });

// ---- the three levels (each has a couple of shapes, picked by the day) ----
function warmUp(rng, f) {
  const [A, B, C] = f;
  const [a, b, c] = distinct(rng, 3, 2, 12);
  const v = { [A]: a, [B]: b, [C]: c };
  const shape = rint(rng, 0, 1);
  const lines = shape === 0
    ? [line([T(A), T(A), T(A)], ["+", "+"], v), line([T(A), T(B), T(B)], ["+", "+"], v), line([T(B), T(C), T(C)], ["+", "+"], v)]
    : [line([T(A), T(A)], ["+"], v), line([T(A), T(B)], ["+"], v), line([T(C), T(C), T(B)], ["+", "+"], v)];
  const final = { terms: [T(A), T(B), T(C)], ops: ["+", "+"] };
  return { v, lines, final, hint: "Start with the top line: it only has one kind of fruit." };
}
function main(rng, f) {
  const [A, B, C] = f;
  const shape = rint(rng, 0, 1);
  if (shape === 0) {
    // A + B and A − B: add the two lines and the B's cancel.
    let a, b, c;
    do { a = rint(rng, 5, 12); b = rint(rng, 1, a - 1); c = rint(rng, 2, 7); } while (c === a || c === b);
    const v = { [A]: a, [B]: b, [C]: c };
    const lines = [line([T(A), T(B)], ["+"], v), line([T(A), T(B)], ["−"], v), line([T(C), T(C)], ["×"], v)];
    return { v, lines, final: { terms: [T(C), T(A), T(B)], ops: ["+", "×"] }, hint: "Put the first two lines together: one adds the second fruit and one takes it away, so the two cancel out." };
  }
  // A + A + B and A + B: the difference is one A.
  let a, b, c;
  do { a = rint(rng, 3, 12); b = rint(rng, 1, 12); c = rint(rng, 2, 6); } while (a === b || c === a || c === b || a * c <= b);
  const v = { [A]: a, [B]: b, [C]: c };
  const lines = [line([T(A), T(A), T(B)], ["+", "+"], v), line([T(A), T(B)], ["+"], v), line([T(B), T(C)], ["×"], v)];
  return { v, lines, final: { terms: [T(A), T(C), T(B)], ops: ["×", "−"] }, hint: "Compare the first two lines: the only difference is one extra fruit." };
}
function brainBuster(rng, f) {
  const [A, B, C] = f;
  const k = rint(rng, 3, 4), shape = rint(rng, 0, 1);
  let a, u, c;
  do { a = rint(rng, 2, 9); u = rint(rng, 1, 4); c = rint(rng, 2, 9); } while (a === u || a === c || u === c);
  const v = { [A]: a, [B]: u, [C]: c };
  const hint = "Count the fruit in every picture: they don't always come in the same numbers. And × comes before +.";
  if (shape === 0) {
    const lines = [line([T(A), T(A), T(A)], ["+", "+"], v), line([T(A), T(B, k), T(B, k)], ["+", "+"], v), line([T(B, k), T(C), T(C)], ["+", "+"], v)];
    return { v, lines, final: { terms: [T(B, k - 1), T(A), T(C)], ops: ["+", "×"] }, hint };
  }
  const lines = [line([T(B, k), T(B, k), T(B, k)], ["+", "+"], v), line([T(B, k), T(A), T(A)], ["+", "+"], v), line([T(A), T(C)], ["×"], v)];
  return { v, lines, final: { terms: [T(C), T(B, k - 1), T(A)], ops: ["+", "×"] }, hint };
}

// Three puzzles for one seed (a puzzle day, or a random practice seed).
export function puzzlesFor(seed) {
  const rng = mulberry32((seed * 2654435761) ^ 0x5eed);
  const order = shuffled(rng, FRUITS.map((_, i) => i));
  const builders = [warmUp, main, brainBuster];
  return builders.map((b, i) => {
    const f = order.slice(i * 3, i * 3 + 3);   // nine fruits, so no fruit appears in two puzzles
    const p = b(rng, f);
    p.fruits = f;
    p.level = i;
    p.answer = evalExpr(p.final.terms, p.final.ops, p.v);
    return p;
  });
}

/* ================= five a day (from day 362) ================= */
export const FIVE_FROM = 362;
// The other nine pictures: sea friends, on a sheet of their own after the fruit.
const FRIENDS = [
  ["crab", "crabs"], ["octopus", "octopuses"], ["pufferfish", "pufferfish"], ["penguin", "penguins"], ["turtle", "turtles"],
  ["dolphin", "dolphins"], ["clownfish", "clownfish"], ["jellyfish", "jellyfish"], ["seal", "seals"],
].map(([one, many]) => ({ id: one, one, many }));
export const PICS = [...FRUITS, ...FRIENDS];
export const FIVE_PTS = [100, 150, 200, 250, 300];
// Quick answers keep the whole of a puzzle's points; from `par` seconds a fifth
// of them ebbs away, all gone at four times par.
const PAR = [15, 25, 35, 45, 60];
export function pointsFor(p, solvedOn = p.solvedOn) {
  if (solvedOn == null) return 0;
  if (p.old) return Math.round(LEVELS[p.level].pts * TRY_SHARE[solvedOn]);
  const par = PAR[p.level], quick = Math.max(0, Math.min(1, 1 - ((p.ms || 0) / 1000 - par) / (par * 3)));
  return Math.round(FIVE_PTS[p.level] * TRY_SHARE[solvedOn] * (p.clue ? 0.8 : 1) * (0.8 + 0.2 * quick));
}

const pick = (rng, a) => a[Math.floor(rng() * a.length)];
const val = (v, fs) => fs.reduce((s, f) => s + v[f], 0);
// Values until they suit: vals() makes some, ok() says whether they'll do.
function until(make, ok) { for (let i = 0; i < 4000; i++) { const x = make(); if (ok(x)) return x; } throw new Error("no values"); }
const allDiff = (o) => new Set(Object.values(o)).size === Object.values(o).length && Object.values(o).every((x) => Number.isInteger(x) && x > 0);
const sumLine = (fs, v) => line(fs.map((f) => T(f)), fs.slice(1).map(() => "+"), v);
const plus = (...fs) => ({ terms: fs.map((f) => T(f)), ops: fs.slice(1).map(() => "+") });

// Picture sums to start with.
function sums(rng, [A, B, C]) {
  const shape = rint(rng, 0, 4), top = "Start with the line that only has one kind in it.";
  const v = until(() => ({ [A]: rint(rng, 2, 10), [B]: rint(rng, 2, 10), [C]: rint(rng, 2, 12) }), (x) => allDiff(x) && (shape !== 2 || x[A] > x[B]) && (shape !== 3 || x[C] > x[A]));
  const minus = (x, y) => line([T(x), T(y)], ["−"], v);
  const lines = [
    () => [sumLine([A, A, A], v), sumLine([A, B, B], v), sumLine([B, C, C], v)],
    () => [sumLine([A, A], v), sumLine([A, B], v), sumLine([C, C, B], v)],
    () => [sumLine([A, A], v), minus(A, B), sumLine([B, C], v)],
    () => [sumLine([A, A, A], v), sumLine([B, B, A], v), minus(C, A)],
    () => [sumLine([A, A], v), sumLine([B, B, B], v), sumLine([A, B, C], v)],
  ][shape]();
  return { kind: "sums", v, lines, final: shape === 3 ? plus(B, C) : shape === 4 ? plus(C, C, A) : plus(A, B, C), hint: top };
}
// Sums with × in the lines.
function times(rng, [A, B, C]) {
  const shape = rint(rng, 0, 2), x2 = (x, y) => line([T(x), T(y)], ["×"], v);
  const v = until(() => ({ [A]: rint(rng, 2, 9), [B]: rint(rng, 2, 9), [C]: rint(rng, 2, 12) }), (x) => allDiff(x) && (shape !== 1 || x[C] > x[B]));
  const lines = [
    () => [x2(A, A), sumLine([A, B], v), x2(B, C)],
    () => [sumLine([A, A], v), x2(A, B), line([T(C), T(B)], ["−"], v)],
    () => [sumLine([A, A, A], v), x2(A, B), x2(B, C)],
  ][shape]();
  return { kind: "sums", v, lines, final: shape === 1 ? plus(C, A) : plus(A, B, C), hint: shape ? "The top line gives you one straight away. Then divide." : "What times itself makes the top number?" };
}
// Two lines that only give something up when you put them together.
function pairs(rng, [A, B, C]) {
  const shape = rint(rng, 0, 4), a = A, b = B, c = C;
  const ok = [(x) => true, (x) => x[a] > x[b] && x[c] <= 7, (x) => x[c] <= 6 && x[a] * x[c] > x[b], (x) => x[a] <= 9 && x[c] <= 9, (x) => true][shape];
  const v = until(() => ({ [A]: rint(rng, 2, 12), [B]: rint(rng, 1, 11), [C]: rint(rng, 2, 12) }), (x) => allDiff(x) && ok(x));
  const L = (ts, os) => line(ts.map((f) => T(f)), os, v);
  if (shape === 0) return { kind: "sums", v, lines: [sumLine([A, B], v), sumLine([B, C], v), sumLine([A, C], v)], final: plus(A, B, C), hint: "Add all three lines together. How many of each have you got?" };
  if (shape === 1) return { kind: "sums", v, lines: [L([A, B], ["+"]), L([A, B], ["−"]), L([C, C], ["×"])], final: { terms: [T(C), T(A), T(B)], ops: ["+", "×"] }, hint: "Add the first two lines together and one of the pictures cancels out. And × comes before +." };
  if (shape === 2) return { kind: "sums", v, lines: [sumLine([A, A, B], v), sumLine([A, B], v), L([B, C], ["×"])], final: { terms: [T(A), T(C), T(B)], ops: ["×", "−"] }, hint: "Compare the first two lines: the only difference is one extra picture." };
  if (shape === 3) return { kind: "sums", v, lines: [sumLine([A, B, C], v), sumLine([A, B], v), sumLine([B, C], v)], final: { terms: [T(B), T(A), T(C)], ops: ["+", "×"] }, hint: "Take the second line away from the first. And × comes before +." };
  return { kind: "sums", v, lines: [sumLine([A, A, B], v), sumLine([A, B, B], v), sumLine([C, A], v)], final: plus(A, B, C), hint: "Add the first two lines: that's three of each, so divide by 3 to get one of each." };
}
// Groups in different sizes, and × before +.
function trap(rng, [A, B, C]) {
  const shape = rint(rng, 0, 3), k = rint(rng, 3, 4);
  const v = until(() => ({ [A]: rint(rng, 2, 9), [B]: rint(rng, 1, 5), [C]: rint(rng, 2, 9) }), (x) => allDiff(x) && (shape !== 2 || x[B] * 2 > x[C]) && (shape !== 3 || x[C] < x[A] * 3));
  const l = (terms, ops) => line(terms, ops, v), hint = "Count what's in every picture: the groups aren't all the same size. And × comes before +.";
  const lines = [
    () => [l([T(A), T(A), T(A)], ["+", "+"]), l([T(A), T(B, k), T(B, k)], ["+", "+"]), l([T(B, k), T(C), T(C)], ["+", "+"])],
    () => [l([T(B, k), T(B, k), T(B, k)], ["+", "+"]), l([T(B, k), T(A), T(A)], ["+", "+"]), l([T(A), T(C)], ["×"])],
    () => [l([T(A, 3), T(A, 3)], ["+"]), l([T(A, 2), T(B, 2)], ["+"]), l([T(B, 2), T(C)], ["−"])],
    () => [l([T(A, 2), T(A, 2), T(A)], ["+", "+"]), l([T(A, 3), T(C)], ["−"]), l([T(C), T(B, k)], ["+"])],
  ][shape]();
  const final = [
    { terms: [T(B, k - 1), T(A), T(C)], ops: ["+", "×"] }, { terms: [T(C), T(B, k - 1), T(A)], ops: ["+", "×"] },
    { terms: [T(A), T(B, 3), T(C)], ops: ["+", "×"] }, { terms: [T(C), T(B, k - 1), T(A)], ops: ["+", "×"] },
  ][shape];
  return { kind: "sums", v, lines, final, hint };
}
// Balance scales: { l, r } are what's on each side, rn a weight on the right.
function scales(rng, [A, B, C], hard) {
  const shape = rint(rng, 0, 2), big = () => ({ [A]: rint(rng, 2, 10), [B]: rint(rng, 2, 12), [C]: rint(rng, 2, 20) });
  const S = (v, l, r) => ({ l, r, rn: val(v, l) - val(v, r) });
  // Each shape: what's on the scales (left has to outweigh right), and what to weigh at the end.
  const shapes = hard ? [
    [[[A, A, A], [A]], [[B, B, A], [A, A]], [[A, C], [B, B]], [A, B, C], "Take the same thing off both sides and it still balances."],
    [[[A, B], [B, B]], [[A, B], []], [[C, C], [A, B]], [C, A], "On the first scales, take the same thing off both sides."],
    [[[A, A, B], [A, B]], [[B, B, B], [A, B]], [[C, B], [A, A]], [C, B, B], "Take off whatever is on both sides: it still balances."],
  ][shape] : [
    [[[A, A], []], [[B], [A]], [[C], [A, B]], [B, C], "The top scales only have one kind on them, so start there."],
    [[[A, A, A], []], [[A, B], []], [[C, C], [A]], [C, B], "The top scales only have one kind on them, so start there."],
    [[[B, B], []], [[A, A], [B]], [[C], [B, A]], [A, C], "The top scales only have one kind on them, so start there."],
  ][shape];
  const [s1, s2, s3, end, hint] = shapes;
  const v = until(big, (x) => allDiff(x) && [s1, s2, s3].every(([l, r]) => { const d = val(x, l) - val(x, r); return d > 0 && d <= 30; }));
  return { kind: "scales", v, scales: [s1, s2, s3].map(([l, r]) => S(v, l, r)), final: plus(...end), hint };
}
// Swaps: everything is worth so many of the first picture.
function swaps(rng, [U, A, B, C], hard) {
  const u = (n) => Array(n).fill(U);
  if (!hard) {
    const a = rint(rng, 2, 4), q = rint(rng, 0, 2), j = rint(rng, 0, 2), b = 2 * a + q, c = b + (j || a), v = { [U]: 1, [A]: a, [B]: b, [C]: c };
    const end = pick(rng, [[C, B], [C, A], [C, C]]);
    return { kind: "swaps", unit: U, v, swaps: [{ l: [A], r: u(a) }, { l: [B], r: [A, A, ...u(q)] }, { l: [C], r: j ? [B, ...u(j)] : [B, A] }], final: plus(...end), hint: "Swap everything down to the smallest thing, one step at a time." };
  }
  const { a, b, c, k, j } = until(() => { const a = rint(rng, 2, 3), k = rint(rng, 0, 3), j = rint(rng, 1, 2), b = (3 * a + k) / 2; return { a, k, j, b, c: b + a - j }; }, (x) => Number.isInteger(x.b) && x.b !== x.a && x.c !== x.b && x.c > x.a);
  const v = { [U]: 1, [A]: a, [B]: b, [C]: c };
  return { kind: "swaps", unit: U, v, swaps: [{ l: [A, A], r: u(2 * a) }, { l: [B, B], r: [A, A, A, ...u(k)] }, { l: [C, ...u(j)], r: [B, A] }], final: plus(...pick(rng, [[C, B], [C, C], [C, A]])), hint: "Halve the first swap to find what one is worth, then use it in the next." };
}

// Can every picture be worked out from some totals? A clue is { n: { fruit: how many },
// sum }. One unknown kind left in a clue gives it away; "together" also allows two
// clues about the same two kinds (they differ by a swap or two, which gives the rest).
function solvable(clues, fruits, together) {
  const known = new Set(), left = (c) => fruits.filter((f) => c.n[f] && !known.has(f));
  for (let go = true; go;) {
    go = false;
    for (const c of clues) { const l = left(c); if (l.length === 1) { known.add(l[0]); go = true; } }
    if (go || !together) continue;
    for (const c of clues) for (const d of clues) {
      const l = left(c), k = left(d); if (l.length !== 2 || k.length !== 2 || l[0] !== k[0] || l[1] !== k[1]) continue;
      if (c.n[l[0]] * d.n[l[1]] !== c.n[l[1]] * d.n[l[0]]) { l.forEach((f) => known.add(f)); go = true; break; }
    }
  }
  return known.size === fruits.length;
}
const tally = (fs) => { const n = {}; fs.forEach((f) => { n[f] = (n[f] || 0) + 1; }); return n; };
// A 3×3 grid: totals run down the right and along the bottom; one is asked for.
function grid(rng, F, hard) {
  const fs = F.slice(0, 3), v = until(() => Object.fromEntries(fs.map((f) => [f, rint(rng, 2, hard ? 12 : 10)])), allDiff);
  for (let guard = 0; guard < 4000; guard++) {
    const cells = [0, 1, 2].map(() => [0, 1, 2].map(() => pick(rng, fs)));
    if (!hard) cells[rint(rng, 0, 2)].fill(fs[0]);
    const lines = [...cells, ...[0, 1, 2].map((c) => cells.map((r) => r[c]))];
    const ns = lines.map(tally), kinds = ns.map((n) => Object.keys(n).length);
    if (hard ? kinds.some((k) => k === 1) : kinds.filter((k) => k === 1).length !== 1) continue;
    const ask = hard ? rint(rng, 0, 5) : rint(rng, 3, 5);
    if (kinds[ask] < 2) continue;
    // Show the three rows (easy) or three totals from either side (hard), never enough to add up the ask without the pictures.
    const show = hard ? shuffled(rng, [0, 1, 2, 3, 4, 5].filter((i) => i !== ask)).slice(0, 3) : [0, 1, 2];
    const clues = show.map((i) => ({ n: ns[i], sum: val(v, lines[i]) }));
    if (new Set(show.map((i) => JSON.stringify(Object.entries(ns[i]).sort()))).size < 3) continue;
    const easy = solvable(clues, fs, false);
    if (hard ? easy || !solvable(clues, fs, true) : !easy) continue;
    if (show.some((i) => JSON.stringify(Object.entries(ns[i]).sort()) === JSON.stringify(Object.entries(ns[ask]).sort()))) continue;
    return { kind: "grid", v, cells, totals: lines.map((l, i) => (show.includes(i) ? val(v, l) : null)), ask, answer: val(v, lines[ask]), hint: hard ? "Find two lines with the same two kinds in them. What changes from one to the other, and what does that do to the total?" : "Find the line that's all one kind, and start there." };
  }
  throw new Error("no grid");
}
// A number wall on four pictures: each brick is the two below it added together.
// Bricks are numbered from the bottom row of numbers up: 0–2, 3–4, then 5 at the top.
// Three are filled in, enough to work out the others.
const WALL = { 3: [0, 1], 4: [1, 2], 5: [3, 4] };
function wall(rng, F, hard) {
  const fs = shuffled(rng, F.slice(0, 3)), [A, B, C] = fs, ring = hard && rng() < 0.5;
  const base = ring ? [A, B, C, A] : pick(rng, [[A, A, B, C], [B, A, A, C], [C, B, A, A]]);
  const v = until(() => Object.fromEntries(fs.map((f) => [f, rint(rng, 1, hard ? 9 : 8)])), allDiff);
  const under = [0, 1, 2].map((i) => [base[i], base[i + 1]]);
  under[3] = [...under[0], ...under[1]]; under[4] = [...under[1], ...under[2]]; under[5] = [...under[3], ...under[4]];
  const twin = [0, 1, 2].find((i) => base[i] === base[i + 1]);
  const show = until(() => shuffled(rng, [0, 1, 2, 3, 4, 5]).slice(0, 3), (s) => {
    if (!hard ? !s.includes(twin) : s.includes(twin) || s.every((i) => i < 3)) return false;
    // Two bricks of a three give the third: does that fill the wall?
    const known = new Set(s);
    for (let go = true; go;) { go = false; for (const [p, k] of Object.entries(WALL)) { const x = [+p, ...k]; if (x.filter((i) => known.has(i)).length === 2) { x.forEach((i) => known.add(i)); go = true; } } }
    return known.size === 6;
  });
  const final = ring ? plus(A, B, C) : hard ? { terms: [T(B), T(A), T(C)], ops: ["+", "×"] } : plus(C, B, A);
  return { kind: "wall", v, base, under, bricks: under.map((u, i) => (show.includes(i) ? val(v, u) : null)), final,
    hint: ring ? "Fill in the empty bricks first. Then add up the three above the pictures: how many of each is that?" : hard ? "Fill in the empty bricks first: a brick take away the one under it gives its neighbour." : "Find the brick that sits on two the same, and start there." };
}

export const KIND_TEXT = {
  sums: "What does the last line make?", scales: "They all balance. What does the last line weigh?", grid: "Rows and columns add up to the numbers.", wall: "Each brick adds up the two below it.",
};
// Five puzzles for a seed: never two of a kind that look alike next to each other,
// and the mix changes from day to day.
export function setFor(seed) {
  const rng = mulberry32((seed * 2654435761) ^ 0xf17e5);
  const fruit = shuffled(rng, FRUITS.map((_, i) => i)), sea = shuffled(rng, FRIENDS.map((_, i) => i + FRUITS.length));
  const d = Math.abs(seed | 0), two = d % 3, three = d % 2, four = (two + 1 + (Math.floor(d / 3) % 2)) % 3, five = Math.floor(d / 2) % 3;
  const second = [(f) => scales(rng, f, false), (f) => swaps(rng, f, false), (f) => times(rng, f)][two];
  const third = [(f) => grid(rng, f, false), (f) => wall(rng, f, false)][three];
  const fourth = [(f) => scales(rng, f, true), (f) => swaps(rng, f, true), (f) => pairs(rng, f)][four];
  // The last: a trap, or whichever of the grid and the wall wasn't third.
  const fifth = [(f) => trap(rng, f), three ? (f) => grid(rng, f, true) : (f) => wall(rng, f, true), (f) => trap(rng, f)][five];
  return [[(f) => sums(rng, f), fruit.slice(0, 4)], [second, sea.slice(0, 4)], [third, fruit.slice(3, 7)], [fourth, sea.slice(4, 8)], [fifth, fruit.slice(6, 9)]].map(([make, f], i) => {
    const p = make(f);
    p.level = i;
    p.fruits = Object.keys(p.v).map(Number).sort((a, b) => f.indexOf(a) - f.indexOf(b));
    if (p.answer == null) p.answer = evalExpr(p.final.terms, p.final.ops, p.v);
    return p;
  });
}
export const puzzlesForDay = (day) => (day >= FIVE_FROM ? setFor(day) : puzzlesFor(day).map((p) => ({ ...p, kind: "sums", old: true })));
