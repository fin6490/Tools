// Emoji Algebra: puzzle generation (no DOM, so it can be checked in Node).
// Each day has three puzzles: a warm-up, a main and a brain-buster. Each puzzle
// is a few picture equations that pin down what every fruit is worth, then a
// last line to work out. Built from the puzzle day, so everyone gets the same set.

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
export const puzzlesForDay = (day) => puzzlesFor(day);

// Points for one puzzle: solved on try t (0-based), or null if missed.
export const puzzlePoints = (level, solvedOn) => (solvedOn == null ? 0 : Math.round(LEVELS[level].pts * TRY_SHARE[solvedOn]));
