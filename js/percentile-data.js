// percentile-data.js — the question ladder for Percentile, the daily maths
// ladder. The number questions are here; the pictures, words, logic and trick
// questions are in percentile-puzzles.js. Eleven rungs, each pitched so that roughly 90%, 80% … 10%, 5% and 1%
// of people would get it right. Every rung has several question types, each
// built from the day's seed, so the ladder is the same for everyone today and
// different tomorrow. Every answer is worked out in code, never typed by hand.
//
// A question: { text, answer, options?, explain }
//   answer  — a number (typed answers) or the correct option's text
//   options — when present, the player taps one instead of typing
//   svg, pics — a picture to go with it, or pictures to choose from
import puzzles from "./percentile-puzzles.js?v=20261230b";

export const RUNGS = [90, 80, 70, 60, 50, 40, 30, 20, 10, 5, 1];
// Seconds per rung: harder questions get longer, as they deserve.
export const SECS = [30, 30, 30, 30, 30, 40, 40, 45, 50, 55, 60];

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rint = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1)); // inclusive
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const shuffle = (rng, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = (n) => n.toLocaleString("en-GB");
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a / gcd(a, b)) * b;
const pence = (orig) => (orig < 100 ? `${orig}p` : `£${(orig / 100).toFixed(2)}`); // 1% of a price in pounds
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_LEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const countDigit = (d, n) => { let c = 0; for (let i = 1; i <= n; i++) for (const ch of String(i)) if (+ch === d) c++; return c; };
const digitSum = (n) => { let s = 0; for (let i = 1; i <= n; i++) for (const ch of String(i)) s += +ch; return s; };
const lookSay = (s) => s.replace(/(\d)\1*/g, (m) => m.length + m[0]);
const clockAngle = (h, m) => { const a = Math.abs((30 * (h % 12) + m / 2) - 6 * m); return Math.min(a, 360 - a); };
const hhmm = (mins) => { const t = ((mins % 1440) + 1440) % 1440; return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const dateOfDay = (k) => { let m = 0; while (k > MONTH_LEN[m]) { k -= MONTH_LEN[m]; m++; } return `${k} ${MONTHS[m]}`; };
// Wrong options near the right one, all different, shuffled in.
const withDecoys = (rng, right, decoys) => shuffle(rng, [right, ...decoys.filter((d, i) => d !== right && decoys.indexOf(d) === i).slice(0, 3)]);

// say: how to show the answer when it isn't just the number (e.g. "£3.50").
const Q = (text, answer, explain, options, say) => ({ text, answer, explain, ...(options ? { options } : {}), ...(say ? { say } : {}) });
// Every question maker carries a topic, so one day's ladder never asks two of a kind.
const T = (topic, make) => Object.assign(make, { topic });
const deg = (n) => `${n < 0 ? "−" : ""}${Math.abs(n)}°C`; // tapped, not typed: a phone's number pad may have no minus
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const aAn = (w) => (/^[aeiou]/i.test(w) ? "an" : "a");
const ROMAN = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
const ROMAN_VAL = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
const romanParts = (n) => { const out = []; for (const [v, s] of ROMAN) while (n >= v) { out.push([v, s]); n -= v; } return out; };
const roman = (n) => romanParts(n).map(([, s]) => s).join("");
const romanWhy = (n) => {
  const parts = romanParts(n).map(([v, s]) => `${s} = ${fmt(v)}${s.length === 2 ? ` (${fmt(ROMAN_VAL[s[0]])} before ${fmt(ROMAN_VAL[s[1]])})` : ""}`);
  return parts.length > 1 ? `${parts.join(", ")}: ${fmt(n)} in all` : parts[0];
};
const UNIT_FR = { 2: "half", 3: "a third", 4: "a quarter", 5: "a fifth" };
const frText = (p, q) => `${["", "one", "two", "three", "four", "five"][p]} ${{ 3: "thirds", 4: "quarters", 5: "fifths", 6: "sixths" }[q]}`;
const fewestCoins = (a) => { const out = []; for (const c of [200, 100, 50, 20, 10, 5, 2, 1]) while (a >= c) { out.push(c); a -= c; } return out; };
const powMod = (b, e, m) => { let r = 1; for (let i = 0; i < e; i++) r = (r * b) % m; return r; };
const sup = (n) => String(n).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
const coinWays = (a, coins) => { const w = Array(a + 1).fill(0); w[0] = 1; for (const c of coins) for (let i = c; i <= a; i++) w[i] += w[i - c]; return w[a]; };
const choose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };
function cubeQ(n, k) {
  const counts = [(n - 2) ** 3, 6 * (n - 2) ** 2, 12 * (n - 2), 8];
  const what = k === 0 ? "have no paint on them at all" : `have paint on exactly ${["", "one face", "two faces", "three faces"][k]}`;
  const why = [
    `The unpainted ones make up the inside cube: ${n - 2} × ${n - 2} × ${n - 2} = ${counts[0]}.`,
    `They're in the middle of each face: ${n - 2} × ${n - 2} = ${(n - 2) ** 2} on each of the 6 faces, so ${counts[1]}.`,
    `They're along the edges, leaving out the corners: ${n - 2} on each of the 12 edges, so ${counts[2]}.`,
    "Only the 8 corner cubes have three painted faces.",
  ][k];
  return Q(`A ${n} × ${n} × ${n} cube is painted on the outside, then cut into ${n ** 3} small cubes. How many of the small cubes ${what}?`, counts[k], why);
}

// The original question types, each tagged with a topic. NEW (below) adds more.
const BASE = [
  // ---------- 90% ----------
  [
    T("shape", (r) => { const [s, n] = pick(r, [["triangle", 3], ["square", 4], ["pentagon", 5], ["hexagon", 6], ["octagon", 8]]); return Q(`How many sides does ${aAn(s)} ${s} have?`, n, `A ${s} has ${n} sides.`); }),
  ],
  // ---------- 80% ----------
  [
    T("time", (r) => { const k = rint(r, 2, 6); return Q(`How many minutes are there in ${k} hours?`, 60 * k, `${k} × 60 = ${60 * k} minutes.`); }),
    T("seq", (r) => { const s = rint(r, 1, 10), d = rint(r, 3, 9); const t = [0, 1, 2, 3].map((i) => s + i * d); return Q(`What comes next? ${t.join(", ")}, …`, s + 4 * d, `It goes up by ${d} each time, so ${t[3]} + ${d} = ${s + 4 * d}.`); }),
    T("pct", (r) => { const n = 10 * rint(r, 5, 50); return Q(`What is 10% of ${n}?`, n / 10, `10% is a tenth: ${n} ÷ 10 = ${n / 10}.`); }),
    T("units", (r) => { const [u, big, f] = pick(r, [["centimetres", "metres", 100], ["grams", "kilograms", 1000], ["millilitres", "litres", 1000], ["metres", "kilometres", 1000]]); const k = rint(r, 2, 9); return Q(`How many ${u} are there in ${k} ${big}?`, f * k, `1 ${big.replace(/s$/, "")} = ${fmt(f)} ${u}, so ${k} × ${fmt(f)} = ${fmt(f * k)}.`); }),
  ],
  // ---------- 70% ----------
  [
    T("calendar", (r) => { const i = rint(r, 0, 6); let n = rint(r, 9, 20); if (n % 7 === 0) n += 1; const ans = DAYS[(i + n) % 7]; return Q(`If today is ${DAYS[i]}, what day will it be in ${n} days?`, ans, `${n} days is ${Math.floor(n / 7)} week${n >= 14 ? "s" : ""} and ${n % 7} day${n % 7 === 1 ? "" : "s"}, so count on ${n % 7} from ${DAYS[i]}: ${ans}.`, DAYS.slice()); }),
    T("pct", (r) => { const n = 4 * rint(r, 5, 30); return Q(`What is 25% of ${n}?`, n / 4, `25% is a quarter: ${n} ÷ 4 = ${n / 4}.`); }),
    T("frac", (r) => { const [k, right, decoys] = pick(r, [[2, "3/4", ["1/4", "2/3", "1/3"]], [4, "1/2", ["1/4", "1/3", "1/8"]], [6, "1/4", ["3/4", "1/6", "1/3"]]]); return Q(`A pizza is cut into 8 equal slices and you eat ${k}. What fraction of the pizza is left?`, right, `${8 - k} of 8 slices are left: ${8 - k}/8 = ${right}.`, withDecoys(r, right, decoys)); }),
    T("square", (r) => { const n = rint(r, 6, 12); return Q(`What is ${n} squared?`, n * n, `${n} × ${n} = ${n * n}.`); }),
  ],
  // ---------- 60% ----------
  [
    T("algebra", (r) => { const x = rint(r, 4, 20), b = rint(r, 3, 15); return Q(`I think of a number, double it and add ${b}. The answer is ${2 * x + b}. What was my number?`, x, `Work backwards: ${2 * x + b} − ${b} = ${2 * x}, then ÷ 2 = ${x}.`); }),
    T("seq", (r) => { const k = rint(r, 1, 5); const t = [0, 1, 2, 3].map((i) => (k + i) ** 2); return Q(`What comes next? ${t.join(", ")}, …`, (k + 4) ** 2, `They're square numbers: ${k + 4} × ${k + 4} = ${(k + 4) ** 2}.`); }),
    T("shape", (r) => { const [q, n] = pick(r, [["How many edges does a cube have?", 12], ["How many vertices (corners) does a cube have?", 8], ["How many faces does a triangular prism have?", 5], ["How many edges does a triangular prism have?", 9]]); return Q(q, n, { 12: "4 round the top, 4 round the bottom and 4 joining them: 12.", 8: "4 at the top and 4 at the bottom: 8.", 5: "A triangle at each end and 3 rectangles round the sides: 5.", 9: "3 round each end and 3 joining them: 9." }[n]); }),
    T("pct", (r) => { const [p, n] = pick(r, [[15, 60], [15, 80], [30, 70], [30, 90], [35, 60], [45, 80], [15, 120], [35, 200]]); const ans = (p * n) / 100; return Q(`What is ${p}% of ${n}?`, ans, `10% of ${n} is ${n / 10}, so ${p}% is ${ans}.`); }),
    T("time", (r) => { const [w, s] = pick(r, [["half", 1800], ["a quarter", 900], ["three quarters", 2700], ["a tenth", 360]]); return Q(`How many seconds are there in ${w} of an hour?`, s, `An hour is 3,600 seconds, and ${w} of that is ${fmt(s)}.`); }),
    T("order", (r) => { const a = rint(r, 2, 9), b = rint(r, 2, 6), c = rint(r, 2, 6); return Q(`What is ${a} + ${b} × ${c}?`, a + b * c, `Multiply first: ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${a + b * c}.`); }),
  ],
  // ---------- 50% ----------
  [
    T("money", (r) => { const [p, q, k] = pick(r, [[4, 3, 10], [4, 3, 6], [5, 2, 8], [2, 3, 7], [4, 2, 10], [5, 3, 6], [4, 1, 6]]); const ans = (q * 100 * k) / p; return Q(`${p} pens cost £${q}. How much do ${k} pens cost, in pence?`, ans, `One pen costs ${(q * 100) / p}p, so ${k} pens cost ${ans}p.`); }),
    T("seq", (r) => { const a = rint(r, 1, 3), b = rint(r, a, a + 3); const t = [a, b]; while (t.length < 7) t.push(t[t.length - 1] + t[t.length - 2]); return Q(`What comes next? ${t.slice(0, 6).join(", ")}, …`, t[6], `Each number is the sum of the two before it: ${t[4]} + ${t[5]} = ${t[6]}.`); }),
    T("order", (r) => { const b = rint(r, 2, 5), c = rint(r, 2, 5), d = rint(r, 1, 9), a = b * c + rint(r, 2, 15); return Q(`What is ${a} − ${b} × ${c} + ${d}?`, a - b * c + d, `Multiply first: ${b} × ${c} = ${b * c}. Then left to right: ${a} − ${b * c} + ${d} = ${a - b * c + d}.`); }),
    T("geom", (r) => { const l = rint(r, 5, 15), w = rint(r, 2, l - 1); return Q(`A rectangle has a perimeter of ${2 * (l + w)} cm and a width of ${w} cm. How long is it, in cm?`, l, `Half the perimeter is ${l + w} cm, so the length is ${l + w} − ${w} = ${l} cm.`); }),
    T("prime", (r) => { const [n, c] = pick(r, [[10, 4], [20, 8], [30, 10]]); return Q(`How many prime numbers are there between 1 and ${n}?`, c, `The primes up to ${n} are ${[2, 3, 5, 7, 11, 13, 17, 19, 23, 29].filter((p) => p <= n).join(", ")}: ${c} of them. (1 isn't prime.)`); }),
    T("decimal", (r) => { const set = pick(r, [["0.7", "0.65", "0.699", "0.07"], ["0.5", "0.45", "0.499", "0.05"], ["0.8", "0.75", "0.79", "0.088"]]); return Q("Which of these is the biggest?", set[0], `Give them all three decimal places: ${set.map((x) => Number(x).toFixed(3)).join(", ")}. The biggest is ${set[0]}.`, shuffle(r, set)); }),
  ],
  // ---------- 40% ----------
  [
    T("clock", (r) => { const h = pick(r, [2, 4, 5, 7, 8, 10]); const a = clockAngle(h, 0); return Q(`What is the smaller angle between the hands of a clock at ${h} o'clock, in degrees?`, a, `Each hour mark is 30° apart, and ${Math.min(h, 12 - h)} × 30 = ${a}°.`); }),
    T("logic", (r) => { const n = rint(r, 3, 6), m = pick(r, [50, 100, 120]); return Q(`${n} machines make ${n} widgets in ${n} minutes. How many minutes would ${m} machines take to make ${m} widgets?`, n, `Each machine makes one widget in ${n} minutes, so ${m} machines make ${m} widgets in ${n} minutes too.`); }),
    T("sum", (r) => { const n = pick(r, [10, 12, 15, 20]); return Q(`What is 1 + 2 + 3 + … + ${n}?`, (n * (n + 1)) / 2, `Use n × (n + 1) ÷ 2: ${n} × ${n + 1} ÷ 2 = ${(n * (n + 1)) / 2}.`); }),
    T("time", (r) => { const st = 60 * rint(r, 7, 16) + pick(r, [10, 25, 40, 50]); const d = pick(r, [45, 75, 95, 125]); const right = hhmm(st + d); const wrong100 = (() => { const h = Math.floor(st / 60), m = (st % 60) + d; return hhmm(60 * (h + Math.floor(m / 100)) + (m % 100)); })(); return Q(`A train leaves at ${hhmm(st)} and the journey takes ${d} minutes. What time does it arrive?`, right, `${d} minutes is ${d >= 60 ? `${Math.floor(d / 60)} hour${d >= 120 ? "s" : ""} and ${d % 60} minutes` : `${d} minutes`}, and an hour has 60 minutes (not 100): ${hhmm(st)} → ${right}.`, withDecoys(r, right, [wrong100, hhmm(st + d + 10), hhmm(st + d - 10), hhmm(st + d + 60)])); }),
    T("factors", (r) => { const set = pick(r, [[2, 3, 4], [3, 4, 5], [4, 6, 9], [6, 8], [4, 6, 10], [2, 5, 6]]); const ans = set.reduce(lcm); return Q(`What is the smallest number that ${set.slice(0, -1).join(", ")} and ${set[set.length - 1]} ${set.length === 2 ? "both" : "all"} divide into exactly?`, ans, `That's their lowest common multiple: ${ans}.`); }),
  ],
  // ---------- 30% ----------
  [
    T("money", (r) => { const [a, b] = pick(r, [["bat", "ball"], ["pen", "pencil"], ["book", "bookmark"], ["cake", "candle"]]); const [t, d] = pick(r, [[110, 100], [120, 100], [220, 200], [130, 100], [150, 100]]); const ans = (t - d) / 2; return Q(`A ${a} and a ${b} cost £${(t / 100).toFixed(2)} together. The ${a} costs £${(d / 100).toFixed(2)} more than the ${b}. How much does the ${b} cost, in pence?`, ans, `If the ${b} is ${ans}p, the ${a} is ${ans + d}p, and together they make ${t}p. (${t - d}p is the tempting wrong answer.)`); }),
    T("doubling", (r) => { const n = rint(r, 20, 60), w = pick(r, ["patch of lily pads", "patch of algae", "patch of moss"]); return Q(`A ${w} doubles in size every day. It covers the whole pond after ${n} days. After how many days did it cover half the pond?`, n - 1, `It doubles each day, so it was half the size the day before: day ${n - 1}.`); }),
    T("seq", (r) => { const kind = rint(r, 0, 2); if (kind === 0) { const t = [1, 2, 3, 4, 5, 6].map((k) => k * (k + 1)); return Q(`What comes next? ${t.slice(0, 5).join(", ")}, …`, t[5], `The gaps go up by 2 (4, 6, 8, 10, then 12): ${t[4]} + 12 = ${t[5]}.`); } if (kind === 1) { const c = rint(r, 1, 5); const t = [1, 2, 3, 4, 5, 6].map((k) => k * k + c); return Q(`What comes next? ${t.slice(0, 5).join(", ")}, …`, t[5], `Each is a square number plus ${c}: 36 + ${c} = ${t[5]}.`); } const t = [1, 2, 3, 4, 5, 6, 7].map((k) => (k * (k + 1)) / 2); return Q(`What comes next? ${t.slice(0, 6).join(", ")}, …`, t[6], `The gaps go up by one each time (…, 5, 6, then 7): ${t[5]} + 7 = ${t[6]}.`); }),
    T("digits", (r) => { const d = rint(r, 1, 9), n = pick(r, [20, 30]); const c = countDigit(d, n); return Q(`How many times do you write the digit ${d} when you write all the whole numbers from 1 to ${n}?`, c, `Count the ${d}s in both the units and the tens: ${c}.`); }),
    T("stats", (r) => { const m = rint(r, 4, 12), m2 = m + rint(r, 1, 3); return Q(`The mean of five numbers is ${m}. When a sixth number is added, the mean becomes ${m2}. What is the sixth number?`, 6 * m2 - 5 * m, `The five add up to ${5 * m} and the six add up to ${6 * m2}, so the sixth is ${6 * m2 - 5 * m}.`); }),
  ],
  // ---------- 20% ----------
  [
    T("comb", (r) => { const n = rint(r, 6, 12); return Q(`${n} people each shake hands with everyone else once. How many handshakes are there?`, (n * (n - 1)) / 2, `Each of ${n} people shakes ${n - 1} hands, but that counts every handshake twice: ${n} × ${n - 1} ÷ 2 = ${(n * (n - 1)) / 2}.`); }),
    T("seq", (r) => { const s = rint(r, 2, 4); const t = [s]; while (t.length < 6) t.push(2 * t[t.length - 1] - 1); return Q(`What comes next? ${t.slice(0, 5).join(", ")}, …`, t[5], `Double and take away 1 (the gaps double too): 2 × ${t[4]} − 1 = ${t[5]}.`); }),
    T("climb", (r) => { const u = rint(r, 3, 5), d = u - rint(r, 1, 2), h = rint(r, u + 5, 20); const days = Math.ceil((h - u) / (u - d)) + 1; return Q(`A snail climbs ${u} m up ${h === 8 || h === 11 || h === 18 ? "an" : "a"} ${h} m wall each day and slips back ${d} m each night. On which day does it reach the top?`, days, `It gains ${u - d} m a day, but on the last day it climbs ${u} m and doesn't slip back. It reaches the top on day ${days}.`); }),
    T("clock", (r) => { const h = rint(r, 1, 11); const a = clockAngle(h, 30); return Q(`What is the smaller angle between the hands of a clock at ${h}:30, in degrees?`, a, `At half past, the hour hand has moved halfway from ${h} to ${h % 12 + 1}, so the angle is ${a}°.`); }),
    T("grid", (r) => { const n = rint(r, 4, 7); return Q(`How many rectangles of any size are there in a row of ${n} squares?`, (n * (n + 1)) / 2, `A rectangle is any run of squares: ${n} + ${n - 1} + … + 1 = ${(n * (n + 1)) / 2}.`); }),
  ],
  // ---------- 10% ----------
  [
    T("sum", (r) => { const n = pick(r, [50, 100]); return Q(`What is 1 + 2 + 3 + … + ${n}?`, (n * (n + 1)) / 2, `Pair the first with the last: ${n / 2} pairs of ${n + 1} = ${fmt((n * (n + 1)) / 2)}.`); }),
    T("digits", (r) => { const d = rint(r, 1, 9); const c = countDigit(d, 100); return Q(`How many times do you write the digit ${d} when you write all the whole numbers from 1 to 100?`, c, `10 times in the units, 10 in the tens${d === 1 ? ", and once more in 100" : ""}: ${c}.`); }),
    T("seq", (r) => { const s = String(rint(r, 1, 3)); const t = [s]; while (t.length < 6) t.push(lookSay(t[t.length - 1])); return Q(`What comes next? ${t.slice(0, 5).join(", ")}, …`, t[5], `Each term describes the one before: ${t[4]} is “${(t[4].match(/(\d)\1*/g) || []).map((m) => `${m.length} × ${m[0]}`).join(", ")}”, which you write as ${t[5]}.`); }),
    T("digits", (r) => { const a = rint(r, 1, 5), b = rint(r, a + 1, 9); return Q(`I'm a two-digit number. My digits add up to ${a + b}, and if you swap them round I go up by ${9 * (b - a)}. What number am I?`, 10 * a + b, `Swapping the digits changes a number by 9 × the difference of the digits, so they differ by ${b - a} and add to ${a + b}: ${10 * a + b}.`); }),
    T("fence", (r) => { const [n, t, m] = pick(r, [[6, 5, 12], [4, 6, 10], [3, 4, 9], [5, 8, 11], [6, 10, 9]]); const ans = ((m - 1) * t) / (n - 1); return Q(`A clock takes ${t} seconds to strike ${n} times at ${n} o'clock. How many seconds does it take to strike ${m} times at ${m} o'clock?`, ans, `${n} strikes have ${n - 1} gaps, so each gap is ${t / (n - 1)} s. ${m} strikes have ${m - 1} gaps: ${ans} seconds.`); }),
  ],
  // ---------- 5% ----------
  [
    T("grid", (r) => { const n = pick(r, [2, 3]); const c = ((n * (n + 1)) / 2) ** 2; return Q(`How many rectangles of any size (squares count) are there on a ${n} × ${n} grid?`, c, `Choose 2 of the ${n + 1} vertical lines and 2 of the ${n + 1} horizontal lines: ${(n * (n + 1)) / 2} × ${(n * (n + 1)) / 2} = ${c}.`); }),
    T("seq", (r) => { const seq = [8, 5, 4, 9, 1, 7, 6, 10, 3, 2]; const k = rint(r, 6, 8); return Q(`What comes next? ${seq.slice(0, k).join(", ")}, …`, seq[k], `They're in alphabetical order of their names: eight, five, four, nine, one, seven, six, ten, three, two. Next is ${seq[k]}.`); }),
    T("multiples", (r) => { const n = pick(r, [30, 50, 60, 100]); const c = Math.floor(n / 3) + Math.floor(n / 5) - Math.floor(n / 15); return Q(`How many whole numbers from 1 to ${n} divide exactly by 3 or by 5 (or both)?`, c, `${Math.floor(n / 3)} multiples of 3 plus ${Math.floor(n / 5)} of 5, minus the ${Math.floor(n / 15)} multiples of 15 counted twice: ${c}.`); }),
    T("comb", (r) => { const [s, n] = pick(r, [["hexagon", 6], ["octagon", 8], ["decagon", 10], ["heptagon", 7]]); const c = (n * (n - 3)) / 2; return Q(`How many diagonals does ${aAn(s)} ${s} have?`, c, `Each of the ${n} corners joins to ${n - 3} others by a diagonal, and each diagonal has two ends: ${n} × ${n - 3} ÷ 2 = ${c}.`); }),
    T("comb", (r) => { const [s, n] = pick(r, [["pentagon", 5], ["hexagon", 6], ["octagon", 8]]); const c = (n * (n - 1) * (n - 2)) / 6; return Q(`How many different triangles can you make by joining three corners of a regular ${s}?`, c, `Choose any 3 of the ${n} corners: ${n} × ${n - 1} × ${n - 2} ÷ 6 = ${c}.`); }),
    T("comb", (r) => { const n = pick(r, [5, 6]); let f = 1; for (let i = 2; i <= n; i++) f *= i; return Q(`In how many different orders can ${n} people stand in a line?`, f, `${n} choices for the front, then ${n - 1}, and so on: ${[...Array(n)].map((_, i) => n - i).join(" × ")} = ${f}.`); }),
    T("grid", (r) => { const n = pick(r, [4, 5]); let c = 0; for (let k = 1; k <= n; k++) c += k * k; return Q(`How many squares of any size can you find on a ${n} × ${n} grid?`, c, `Add the square numbers: ${[...Array(n)].map((_, i) => (n - i) ** 2).join(" + ")} = ${c}.`); }),
    T("calendar", (r) => { const k = pick(r, [50, 100, 150, 200, 256]); const right = dateOfDay(k); return Q(`In a year that isn't a leap year, what is the date of the ${ordinal(k)} day?`, right, `Add up the months: the ${ordinal(k)} day is ${right}.`, withDecoys(r, right, [dateOfDay(k - 1), dateOfDay(k + 1), dateOfDay(k + 2)])); }),
  ],
  // ---------- 1% ----------
  [
    T("digits", (r) => { const n = pick(r, [20, 50, 99, 100]); return Q(`Add up all the digits of all the whole numbers from 1 to ${n}. What's the total?`, digitSum(n), `Count how often each digit appears in the units and the tens${n === 100 ? ", then add 1 for 100" : ""}: ${fmt(digitSum(n))}.`); }),
    T("factorial", (r) => { const n = pick(r, [10, 20, 25, 30, 50, 100]); let z = 0; for (let p = 5; p <= n; p *= 5) z += Math.floor(n / p); return Q(`How many zeros are on the end of ${n}! (${n} factorial: 1 × 2 × 3 × … × ${n})?`, z, `Each zero needs a 5 (there are plenty of 2s). Count the 5s: ${n >= 25 ? `${Math.floor(n / 5)} multiples of 5, plus ${Math.floor(n / 25)} extra for multiples of 25` : `${Math.floor(n / 5)} multiples of 5`}: ${z}.`); }),
    T("digits", (r) => { const d = rint(r, 2, 9); let c = 0; for (let i = 1; i <= 100; i++) if (String(i).includes(String(d))) c++; return Q(`How many of the whole numbers from 1 to 100 have at least one digit ${d}?`, c, `10 have ${d} in the units and 10 in the tens, but ${d}${d} is in both: 10 + 10 − 1 = ${c}.`); }),
    T("digits", (r) => { const t = pick(r, [4, 5, 6]); let c = 0; for (let i = 100; i <= 999; i++) if ([...String(i)].reduce((a, b) => a + +b, 0) === t) c++; return Q(`How many three-digit numbers have digits that add up to ${t}?`, c, `List them by the first digit (it can't be 0): there are ${c}.`); }),
    T("digits", (r) => { const n = pick(r, [50, 100, 120, 150, 200]); const c = 9 + 2 * (Math.min(n, 99) - 9) + 3 * Math.max(0, n - 99); return Q(`How many digits do you write in total to number the pages of a ${n}-page book, from page 1?`, c, `9 one-digit pages, ${Math.min(n, 99) - 9} two-digit pages${n > 99 ? ` and ${n - 99} three-digit pages` : ""}: ${c} digits.`); }),
    T("grid", (r) => { const n = pick(r, [4, 5, 6]); const c = ((n * (n + 1)) / 2) ** 2; return Q(`How many rectangles of any size (squares count) are there on a ${n} × ${n} grid?`, c, `Choose 2 of the ${n + 1} vertical lines and 2 of the ${n + 1} horizontal lines: ${(n * (n + 1)) / 2} × ${(n * (n + 1)) / 2} = ${c}.`); }),
  ],
];

const NEW = [
  // ---------- 90% ----------
  [
    T("time", (r) => { const k = rint(r, 2, 5); return Q(`How many days are there in ${k} weeks?`, 7 * k, `${k} × 7 = ${7 * k} days.`); }),
    T("money", (r) => { const [c, v] = pick(r, [["10p", 10], ["20p", 20], ["50p", 50], ["5p", 5]]); const pounds = pick(r, [1, 2]); const ans = (100 * pounds) / v; return Q(`How many ${c} coins make £${pounds}?`, ans, `£${pounds} is ${100 * pounds}p, and ${100 * pounds} ÷ ${v} = ${ans}.`); }),
    T("count", (r) => { const [one, many, per, items] = pick(r, [["box", "boxes", 6, "eggs"], ["pack", "packs", 4, "yoghurts"], ["bag", "bags", 5, "apples"], ["tin", "tins", 8, "biscuits"]]); const k = rint(r, 3, 9); return Q(`Each ${one} holds ${per} ${items}. How many ${items} are there in ${k} ${many}?`, per * k, `${k} × ${per} = ${per * k}.`); }),
  ],
  // ---------- 80% ----------
  [
    T("money", (r) => { const p = 5 * rint(r, 21, 179); const ans = (1000 - p) / 100; return Q(`You buy something for £${(p / 100).toFixed(2)} and pay with a £10 note. How much change should you get, in pounds?`, ans, `£10.00 − £${(p / 100).toFixed(2)} = £${ans.toFixed(2)}.`, null, `£${ans.toFixed(2)}`); }),
    T("frac", (r) => { const n = 3 * rint(r, 5, 40); return Q(`What is a third of ${n}?`, n / 3, `${n} ÷ 3 = ${n / 3}.`); }),
    T("roman", (r) => { const n = pick(r, [7, 9, 12, 14, 15, 16, 19, 20, 24, 30]); return Q(`What number does the Roman numeral ${roman(n)} stand for?`, n, `${romanWhy(n)}.`); }),
  ],
  // ---------- 70% ----------
  [
    T("neg", (r) => { const t = rint(r, 2, 9), d = rint(r, t + 2, t + 9); return Q(`It's ${t}°C outside, and the temperature falls by ${d} degrees. What is the temperature now?`, deg(t - d), `${t} − ${d} = ${deg(t - d)}, which is ${d - t} degree${d - t === 1 ? "" : "s"} below zero.`, shuffle(r, [t - d, d - t, t - d - 1, -(t + d)].map(deg))); }),
    T("frac", (r) => { const n = 4 * rint(r, 5, 30); return Q(`What is three quarters of ${n}?`, (3 * n) / 4, `A quarter of ${n} is ${n / 4}, so three quarters is 3 × ${n / 4} = ${(3 * n) / 4}.`); }),
    T("time", (r) => { const k = rint(r, 2, 7); return Q(`How many hours are there in ${k} days?`, 24 * k, `${k} × 24 = ${24 * k} hours.`); }),
    T("geom", (r) => { const l = rint(r, 5, 15), w = rint(r, 2, 9); return Q(`What is the perimeter of a rectangle ${l} cm long and ${w} cm wide, in cm?`, 2 * (l + w), `Add all four sides: ${l} + ${w} + ${l} + ${w} = ${2 * (l + w)} cm.`); }),
  ],
  // ---------- 60% ----------
  [
    T("bus", (r) => { const cap = pick(r, [12, 15, 16, 18]); let n = rint(r, 5 * cap, 9 * cap); if (n % cap === 0) n += rint(r, 1, cap - 1); const ans = Math.ceil(n / cap); return Q(`A minibus holds ${cap} people. How many minibuses are needed to take ${n} people on a trip?`, ans, `${n} ÷ ${cap} = ${Math.floor(n / cap)} remainder ${n % cap}, and ${n % cap === 1 ? "that 1 person needs" : `those ${n % cap} people need`} a minibus too: ${ans}.`); }),
    T("calendar", (r) => { const m = rint(r, 0, 9); const ms = [m, m + 1, m + 2]; const feb = ms.includes(1); const ans = ms.reduce((s, i) => s + MONTH_LEN[i], 0); return Q(`How many days are there in ${MONTHS[ms[0]]}, ${MONTHS[ms[1]]} and ${MONTHS[ms[2]]} altogether${feb ? ", in a year that isn't a leap year" : ""}?`, ans, `${ms.map((i) => MONTH_LEN[i]).join(" + ")} = ${ans} days.`); }),
    T("age", (r) => { const [kid, sib, pro] = pick(r, [["Amy", "brother", "he"], ["Sam", "sister", "she"], ["Leo", "cousin", "she"], ["Mia", "uncle", "he"]]); const a = rint(r, 4, 9), k = pick(r, [2, 3]), later = rint(r, 3, 8); const ans = k * a + later; return Q(`${kid} is ${a}, and ${kid}'s ${sib} is ${k === 2 ? "twice" : "three times"} ${kid}'s age. How old will the ${sib} be when ${kid} is ${a + later}?`, ans, `The ${sib} is ${k * a} now. ${kid} gets to ${a + later} in ${later} years, when ${pro}'ll be ${k * a} + ${later} = ${ans}.`); }),
    T("speed", (r) => { const [mph, mins] = pick(r, [[60, 25], [60, 45], [30, 40], [30, 50], [60, 90], [40, 30], [20, 45], [50, 12]]); const ans = (mph * mins) / 60; return Q(`A car travels at a steady ${mph} mph. How many miles does it go in ${mins} minutes?`, ans, `${mph} miles in 60 minutes, so in ${mins} minutes it goes ${mph} × ${mins} ÷ 60 = ${ans} miles.`); }),
  ],
  // ---------- 50% ----------
  [
    T("roman", (r) => { const n = pick(r, [44, 49, 90, 99, 140, 400, 1990, 2026]); return Q(`What number does the Roman numeral ${roman(n)} stand for?`, n, `${romanWhy(n)}.`); }),
    T("stats", (r) => { const xs = [rint(r, 2, 20), rint(r, 2, 20), rint(r, 2, 20), rint(r, 2, 20)]; xs[3] += (4 - (xs.reduce((a, b) => a + b, 0) % 4)) % 4; const s = xs.reduce((a, b) => a + b, 0); return Q(`What is the mean of ${xs.slice(0, 3).join(", ")} and ${xs[3]}?`, s / 4, `Add them up (${s}) and divide by 4: ${s / 4}.`); }),
    T("pct", (r) => { const [price, off] = pick(r, [[60, 15], [80, 15], [40, 35], [120, 15], [90, 30], [50, 12], [70, 20], [160, 25]]); const ans = (price * (100 - off)) / 100; return Q(`A £${price} coat has ${off}% off in a sale. What is the sale price, in pounds?`, ans, `${off}% of £${price} is £${(price * off) / 100}, so it costs £${price} − £${(price * off) / 100} = £${ans}.`); }),
    T("money", (r) => { const a = pick(r, [88, 99, 47, 76, 38, 93, 69, 58]); const coins = fewestCoins(a); return Q(`What is the smallest number of coins that make exactly ${a}p?`, coins.length, `Take the biggest coin that fits each time: ${coins.map((c) => c + "p").join(" + ")}. That's ${coins.length} coins.`); }),
    T("frac", (r) => { const [p, q] = pick(r, [[2, 3], [3, 4], [2, 5], [4, 3], [3, 5]]); const n = p * q * rint(r, 2, 10); return Q(`What is ${UNIT_FR[p]} of ${UNIT_FR[q]} of ${n}?`, n / (p * q), `${UNIT_FR[q][0].toUpperCase() + UNIT_FR[q].slice(1)} of ${n} is ${n / q}, and ${UNIT_FR[p]} of that is ${n / (p * q)}.`); }),
  ],
  // ---------- 40% ----------
  [
    T("decimal", (r) => { const A = rint(r, 2, 40), B = A + rint(r, 1, 9); const mid = Number(((A + B) / 20).toFixed(2)); return Q(`What number is exactly halfway between ${(A / 10).toFixed(1)} and ${(B / 10).toFixed(1)}?`, mid, `Add them and halve: (${(A / 10).toFixed(1)} + ${(B / 10).toFixed(1)}) ÷ 2 = ${mid}.`); }),
    T("prob", (r) => { const s = pick(r, [5, 6, 7, 8, 9]); const ways = []; for (let a = 1; a <= 6; a++) if (s - a >= 1 && s - a <= 6) ways.push(`${a} + ${s - a}`); return Q(`You roll two dice, one red and one blue. In how many different ways can they add up to ${s}?`, ways.length, `Red + blue: ${ways.join(", ")}. That's ${ways.length} ways.`); }),
    T("times", (r) => { const [m, k] = [pick(r, [99, 98, 199]), rint(r, 3, 9)]; const round = m === 199 ? 200 : 100, off = round - m; return Q(`What is ${m} × ${k}?`, m * k, `${round} × ${k} = ${round * k}, then take off ${off} × ${k} = ${off * k}: ${m * k}.`); }),
    T("frac", (r) => { const [[p1, q1], [p2, q2]] = pick(r, [[[2, 3], [3, 4]], [[3, 4], [2, 5]], [[2, 5], [5, 6]], [[3, 5], [2, 3]], [[3, 4], [4, 5]]]); const n = q1 * q2 * rint(r, 1, 4); const mid = (n * p2) / q2, ans = (mid * p1) / q1; return Q(`What is ${frText(p1, q1)} of ${frText(p2, q2)} of ${n}?`, ans, `${cap(frText(p2, q2))} of ${n} is ${mid}, and ${frText(p1, q1)} of ${mid} is ${ans}.`); }),
  ],
  // ---------- 30% ----------
  [
    T("pct", (r) => { const [orig, off] = pick(r, [[60, 20], [80, 25], [50, 10], [120, 25], [40, 15], [200, 30], [75, 20], [90, 10]]); const sale = (orig * (100 - off)) / 100; return Q(`After a ${off}% discount, a jacket costs £${sale}. What did it cost before the discount, in pounds?`, orig, `£${sale} is ${100 - off}% of the old price, so 1% is ${pence(orig)} and 100% is £${orig}. (Adding ${off}% to £${sale} gives the wrong answer.)`); }),
    T("pct", (r) => { const p = pick(r, [10, 20, 50]), start = pick(r, [100, 200, 400]); const up = (start * (100 + p)) / 100, ans = (up * (100 - p)) / 100; return Q(`A price of £${start} goes up by ${p}%. Then the new price comes down by ${p}%. What is the price now, in pounds?`, ans, `Up ${p}%: £${up}. Down ${p}% of £${up} (£${(up * p) / 100}): £${ans}. It doesn't get back to £${start}.`); }),
    T("pigeon", (r) => { if (r() < 0.5) { const c = rint(r, 2, 4); const cols = ["red", "blue", "green", "black"].slice(0, c); const counts = cols.map(() => rint(r, 4, 9)); return Q(`A drawer holds ${counts.map((n, i) => `${n} ${cols[i]}`).join(c > 2 ? ", " : " and ").replace(/, ([^,]*)$/, " and $1")} socks, all mixed up. In the dark, how many socks must you take out to be sure of getting a matching pair?`, c + 1, `You could take one of each colour (${c} socks) with no pair, so the next one (sock ${c + 1}) must match one of them.`); } const red = rint(r, 3, 9), blue = rint(r, 3, 9); return Q(`A drawer holds ${red} red socks and ${blue} blue socks, all mixed up. In the dark, how many socks must you take out to be sure of getting two red ones?`, blue + 2, `You might pull out all ${blue} blue socks first. After those, the next two must be red: ${blue} + 2 = ${blue + 2}.`); }),
    T("fence", (r) => { const k = pick(r, [2, 3, 4, 5]), n = k * rint(r, 5, 15); return Q(`A straight fence is ${n} m long, with a post every ${k} m, including one at each end. How many posts are there?`, n / k + 1, `${n} ÷ ${k} = ${n / k} gaps, and there's always one more post than gaps: ${n / k + 1}.`); }),
    T("fence", (r) => { const t = rint(r, 2, 6), p = rint(r, 4, 10); return Q(`It takes ${t} minutes to saw a log into 2 pieces. How many minutes does it take to saw a log into ${p} pieces?`, t * (p - 1), `2 pieces need just 1 cut, so a cut takes ${t} minutes. ${p} pieces need ${p - 1} cuts: ${p - 1} × ${t} = ${t * (p - 1)} minutes.`); }),
  ],
  // ---------- 20% ----------
  [
    T("age", (r) => { const a = rint(r, 2, 10), b = rint(r, 3, 10); const x = a + 2 * b; return Q(`In ${a} years' time, Max will be twice as old as he was ${b} years ago. How old is Max now?`, x, `If Max is x now: x + ${a} = 2 × (x − ${b}), so x = ${a} + ${2 * b} = ${x}. Check: in ${a} years he's ${x + a}, and ${b} years ago he was ${x - b}.`); }),
    T("frac", (r) => { const [[p1, q1], [p2, q2]] = pick(r, [[[2, 3], [3, 4]], [[3, 4], [2, 3]], [[2, 5], [3, 4]], [[3, 5], [5, 6]], [[3, 4], [5, 6]]]); const n = lcm(q1, q2) * rint(r, 2, 6); const given = (n * p1) / q1, ans = (n * p2) / q2; return Q(`${cap(frText(p1, q1))} of a number is ${given}. What is ${frText(p2, q2)} of the number?`, ans, `${given} ÷ ${p1} × ${q1} = ${n}, and ${frText(p2, q2)} of ${n} is ${ans}.`); }),
    T("prob", (r) => { const [ev, right, decoys, why] = pick(r, [["exactly two heads", "3/8", ["1/3", "1/2", "2/3"], "HHT, HTH and THH"], ["at least one head", "7/8", ["1/2", "2/3", "3/4"], "every outcome except TTT"], ["all three the same", "1/4", ["1/8", "1/3", "1/2"], "HHH and TTT"]]); return Q(`You flip three coins. What is the probability of getting ${ev}?`, right, `There are 8 equally likely outcomes (HHH, HHT, … TTT). ${cap(ev)}: ${why}, so ${right}.`, withDecoys(r, right, decoys)); }),
    T("calendar", (r) => { const m = rint(r, 0, 8), gap = rint(r, 1, 3), s = rint(r, 0, 6); let days = 0; for (let i = m; i < m + gap; i++) days += MONTH_LEN[i]; const right = DAYS[(s + days) % 7]; return Q(`In a year that isn't a leap year, 1 ${MONTHS[m]} is a ${DAYS[s]}. What day of the week is 1 ${MONTHS[m + gap]}?`, right, `From 1 ${MONTHS[m]} to 1 ${MONTHS[m + gap]} is ${days} days: ${Math.floor(days / 7)} weeks and ${days % 7} days, so count on ${days % 7} from ${DAYS[s]}.`, withDecoys(r, right, [DAYS[(s + days + 1) % 7], DAYS[(s + days + 6) % 7], DAYS[(s + days + 2) % 7]])); }),
    T("powers", (r) => { const n = pick(r, [200, 500, 1000]); const k = Math.floor(Math.sqrt(n)); return Q(`How many of the whole numbers from 1 to ${fmt(n)} are square numbers?`, k, `${k} × ${k} = ${k * k} is the biggest square up to ${fmt(n)} (${k + 1} × ${k + 1} = ${(k + 1) ** 2} is too big), so there are ${k}.`); }),
  ],
  // ---------- 10% ----------
  [
    T("speed", (r) => { const [a, b] = pick(r, [[30, 60], [20, 60], [40, 60], [60, 90], [10, 40], [15, 30], [30, 70]]); const d = lcm(a, b), ans = (2 * a * b) / (a + b); return Q(`You drive ${d} miles at ${a} mph, then drive the same ${d} miles back at ${b} mph. What is your average speed for the whole trip, in mph?`, ans, `Going takes ${d / a} h and coming back takes ${d / b} h, so ${2 * d} miles in ${d / a + d / b} hours: ${ans} mph (not ${(a + b) / 2}, because you spend longer at the slower speed).`); }),
    T("rate", (r) => { const [a, b] = pick(r, [[3, 6], [4, 12], [6, 12], [10, 15], [12, 24], [20, 30], [5, 20]]); const ans = (a * b) / (a + b); return Q(`One tap fills a bath in ${a} minutes. Another tap fills it in ${b} minutes. How many minutes do they take to fill it together?`, ans, `Each minute they fill 1/${a} + 1/${b} = 1/${ans} of the bath, so together they take ${ans} minutes.`); }),
    T("pigeon", (r) => { const [unit, n] = pick(r, [["month", 12], ["day of the week", 7]]), k = pick(r, [2, 3]); const ans = (k - 1) * n + 1; return Q(`How many people must be in a room to be certain that at least ${k === 2 ? "two" : "three"} of them were born ${n === 12 ? "in" : "on"} the same ${unit}?`, ans, `With ${(k - 1) * n} people you could have exactly ${k - 1} for every ${unit} (there are ${n}), so you need one more: ${ans}.`); }),
    T("factors", (r) => { const set = pick(r, [[2, 3, 4], [2, 3, 5], [3, 4, 5], [2, 3, 4, 5, 6], [4, 5, 6], [2, 5, 7]]); const l = set.reduce(lcm); const txt = set.slice(0, -1).join(", ") + " and " + set[set.length - 1]; return Q(`What is the smallest whole number bigger than 1 that leaves a remainder of 1 when you divide it by each of ${txt}?`, l + 1, `It must be 1 more than a number that ${txt} all divide into. The smallest is ${l}, so ${l + 1}.`); }),
    T("age", (r) => { const m = pick(r, [3, 4, 5]), s = rint(r, 5, 12), y = s * (m - 2); return Q(`A mum is ${["", "", "", "three", "four", "five"][m]} times as old as her son. In ${y} years she will be twice as old as him. How old is she now?`, m * s, `If the son is s: ${m}s + ${y} = 2 × (s + ${y}), so ${m === 3 ? "" : `${m - 2}s = ${y} and `}s = ${s}. She is ${m} × ${s} = ${m * s}.`); }),
  ],
  // ---------- 5% ----------
  [
    T("powers", (r) => { const b = pick(r, [2, 3, 7, 8]), e = rint(r, 13, 60); const cyc = [1, 2, 3, 4].map((k) => powMod(b, k, 10)); return Q(`What is the last digit of ${b}${sup(e)}?`, powMod(b, e, 10), `The last digits of the powers of ${b} go ${cyc.join(", ")}, then repeat every 4. ${e} is ${Math.floor((e - 1) / 4)} lots of 4 and ${((e - 1) % 4) + 1} more, so it's ${powMod(b, e, 10)}.`); }),
    T("cube", (r) => cubeQ(3, rint(r, 0, 2))),
    T("money2", (r) => { const a = rint(r, 7, 12); const parts = []; let ans = 0; for (let f = 0; 5 * f <= a; f++) { const w = Math.floor((a - 5 * f) / 2) + 1; parts.push(w); ans += w; } return Q(`How many different ways can you make ${a}p using only 1p, 2p and 5p coins? (Which coins you use counts, not the order.)`, ans, `Go by the number of 5p coins (${parts.map((_, f) => f).join(", ")}), and count the ways to make the rest from 2p and 1p coins each time: ${parts.join(" + ")} = ${ans}.`); }),
    T("factors", (r) => { const n = pick(r, [36, 48, 60, 72, 96, 100, 120, 144]); const f = []; for (let d = 1; d <= n; d++) if (n % d === 0) f.push(d); return Q(`How many factors does ${n} have? (Count 1 and ${n} too.)`, f.length, `They are ${f.join(", ")}: ${f.length} of them.`); }),
  ],
  // ---------- 1% ----------
  [
    T("powers", (r) => { const b = pick(r, [2, 3, 7, 8, 9]), e = pick(r, [100, 999, 2026, 2027]); return Q(`What is the last digit of ${b}${sup(e)}?`, powMod(b, e, 10), `The last digits of the powers of ${b} repeat: ${[1, 2, 3, 4].map((k) => powMod(b, k, 10)).join(", ")}, …, so look at where ${e} falls in that cycle: ${powMod(b, e, 10)}.`); }),
    T("cube", (r) => cubeQ(pick(r, [4, 5]), rint(r, 0, 2))),
    T("money2", (r) => { const a = pick(r, [15, 20]); const ans = coinWays(a, [1, 2, 5, 10]); return Q(`How many different ways can you make ${a}p using 1p, 2p, 5p and 10p coins? (Which coins you use counts, not the order.)`, ans, `Go through the 10p and 5p coins you could use, and count the ways to make the rest with 2p and 1p coins each time: ${ans} ways.`); }),
    T("digits", (r) => { const d = rint(r, 1, 9); let c = 0; for (let i = 1; i <= 1000; i++) if (String(i).includes(String(d))) c++; return Q(`How many of the whole numbers from 1 to 1,000 have at least one digit ${d}?`, c, `Count the ones without a ${d}: from 0 to 999 there are 9 × 9 × 9 = 729 (each digit has 9 choices), so 728 from 1 to 999. That leaves 999 − 728 = 271 with a ${d}${d === 1 ? ", plus 1,000 itself: 272" : ""}.`); }),
    T("comb", (r) => { const [m, n] = pick(r, [[3, 3], [3, 4], [4, 4], [2, 5], [3, 5]]); const ans = choose(m + n, m); return Q(`On a grid of ${m} × ${n} squares, how many different shortest routes are there along the lines from the bottom-left corner to the top-right corner?`, ans, `Every shortest route is ${m} steps right and ${n} steps up, in some order. Choose which ${m} of the ${m + n} steps go right: ${ans} ways.`); }),
  ],
];

const MORE = puzzles({ Q, T, rint, pick, shuffle, withDecoys, gcd, fmt, hhmm, DAYS, ordinal });

// Every rung: all of its question types.
MORE.flat().forEach((m) => { m.puzzle = true; });
export const LADDER = BASE.map((makers, i) => [...makers, ...NEW[i], ...MORE[i]]);

// The last days on the shorter list of questions, kept as they were played.
const FROZEN = {"357":[{"text":"How many sides does an octagon have?","answer":8,"explain":"A octagon has 8 sides."},{"text":"What comes next? 5, 8, 11, 14, …","answer":17,"explain":"It goes up by 3 each time, so 14 + 3 = 17."},{"text":"What is 25% of 400?","answer":100,"explain":"25% is a quarter: 400 ÷ 4 = 100."},{"text":"How many seconds are there in a quarter of an hour?","answer":900,"explain":"An hour is 3,600 seconds, and a quarter of that is 900."},{"text":"5 pens cost £2. How much do 8 pens cost, in pence?","answer":320,"explain":"One pen costs 40p, so 8 pens cost 320p."},{"text":"What is the smaller angle between the hands of a clock at 7 o'clock, in degrees?","answer":150,"explain":"Each hour mark is 30° apart, and 5 × 30 = 150°."},{"text":"The mean of five numbers is 11. When a sixth number is added, the mean becomes 13. What is the sixth number?","answer":23,"explain":"The five add up to 55 and the six add up to 78, so the sixth is 23."},{"text":"A snail climbs 4 m up a 14 m wall each day and slips back 3 m each night. On which day does it reach the top?","answer":11,"explain":"It gains 1 m a day, but on the last day it climbs 4 m and doesn't slip back. It reaches the top on day 11."},{"text":"How many times do you write the digit 5 when you write all the whole numbers from 1 to 100?","answer":20,"explain":"10 times in the units, 10 in the tens: 20."},{"text":"How many rectangles of any size (squares count) are there on a 2 × 2 grid?","answer":9,"explain":"Choose 2 of the 3 vertical lines and 2 of the 3 horizontal lines: 3 × 3 = 9."},{"text":"How many zeros are on the end of 20! (20 factorial: 1 × 2 × 3 × … × 20)?","answer":4,"explain":"Each zero needs a 5 (there are plenty of 2s). Count the 5s: 4 multiples of 5: 4."}],"358":[{"text":"What is 10 + 5?","answer":15,"explain":"10 + 5 = 15."},{"text":"What is 6 × 9?","answer":54,"explain":"6 × 9 = 54."},{"text":"If today is Thursday, what day will it be in 20 days?","answer":"Wednesday","explain":"20 days is 2 weeks and 6 days, so count on 6 from Thursday: Wednesday.","options":["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"]},{"text":"I think of a number, double it and add 13. The answer is 25. What was my number?","answer":6,"explain":"Work backwards: 25 − 13 = 12, then ÷ 2 = 6."},{"text":"🎄 On the 12th day of Christmas, how many gifts arrive that day (1 + 2 + 3 + … + 12)?","answer":78,"explain":"1 + 2 + … + 12 = 12 × 13 ÷ 2 = 78."},{"text":"6 machines make 6 widgets in 6 minutes. How many minutes would 120 machines take to make 120 widgets?","answer":6,"explain":"Each machine makes one widget in 6 minutes, so 120 machines make 120 widgets in 6 minutes too."},{"text":"How many times do you write the digit 3 when you write all the whole numbers from 1 to 30?","answer":4,"explain":"Count the 3s in both the units and the tens: 4."},{"text":"11 people each shake hands with everyone else once. How many handshakes are there?","answer":55,"explain":"Each of 11 people shakes 10 hands, but that counts every handshake twice: 11 × 10 ÷ 2 = 55."},{"text":"You drive 180 miles at 60 mph, then drive the same 180 miles back at 90 mph. What is your average speed for the whole trip, in mph?","answer":72,"explain":"Going takes 3 h and coming back takes 2 h, so 360 miles in 5 hours: 72 mph (not 75, because you spend longer at the slower speed)."},{"text":"How many whole numbers from 1 to 30 divide exactly by 3 or by 5 (or both)?","answer":14,"explain":"10 multiples of 3 plus 6 of 5, minus the 2 multiples of 15 counted twice: 14."},{"text":"How many times in a whole day (24 hours) do the hour and minute hands of a clock point exactly the same way?","answer":22,"explain":"The minute hand laps the hour hand 11 times every 12 hours, not 12, so they line up 22 times a day."}],"359":[{"text":"What is double 16?","answer":32,"explain":"16 × 2 = 32."},{"text":"What is 10% of 270?","answer":27,"explain":"10% is a tenth: 270 ÷ 10 = 27."},{"text":"What is 15 × 3?","answer":45,"explain":"15 × 3 = 30 + 15 = 45."},{"text":"What is 9 + 2 × 2?","answer":13,"explain":"Multiply first: 2 × 2 = 4, then 9 + 4 = 13."},{"text":"Which of these is the biggest?","answer":"0.5","explain":"Give them all three decimal places: 0.500, 0.450, 0.499, 0.050. The biggest is 0.5.","options":["0.5","0.45","0.05","0.499"]},{"text":"A train leaves at 10:10 and the journey takes 45 minutes. What time does it arrive?","answer":"10:55","explain":"45 minutes is 45 minutes, and an hour has 60 minutes (not 100): 10:10 → 10:55.","options":["11:05","11:55","10:45","10:55"]},{"text":"A book and a bookmark cost £2.20 together. The book costs £2.00 more than the bookmark. How much does the bookmark cost, in pence?","answer":10,"explain":"If the bookmark is 10p, the book is 210p, and together they make 220p. (20p is the tempting wrong answer.)"},{"text":"What comes next? 3, 5, 9, 17, 33, …","answer":65,"explain":"Double and take away 1 (the gaps double too): 2 × 33 − 1 = 65."},{"text":"🎄 In The Twelve Days of Christmas each day repeats every gift before it (day 2 is 2 doves and 1 partridge). How many gifts are given altogether over the 12 days?","answer":364,"explain":"Day n brings 1 + 2 + … + n gifts. Adding those twelve totals: 1 + 3 + 6 + 10 + … + 78 = 364."},{"text":"How many different triangles can you make by joining three corners of a regular hexagon?","answer":20,"explain":"Choose any 3 of the 6 corners: 6 × 5 × 4 ÷ 6 = 20."},{"text":"How many squares of any size are there on a chessboard (8 × 8)?","answer":204,"explain":"64 + 49 + 36 + 25 + 16 + 9 + 4 + 1 = 204."}]};

// Mix numbers into a well-spread 32-bit seed (neighbouring days and rungs
// give unrelated seeds; plain day * k seeds made the same pick repeat).
const mix = (...xs) => { let h = 0x2545f491; for (const x of xs) { h = Math.imul(h ^ (x >>> 0), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; } return h >>> 0; };

// Which question type each rung uses each day. Replayed day by day from START,
// so it can remember: a type comes back only after most of its rung's other
// types have had a turn, a topic rests for a few days on each rung, and one
// day's ladder doesn't ask two questions on the same topic (no two sequences, say).
export const START = 360;
// From this day a first wrong answer costs points, and it takes two to be out.
export const CHANCE = 363;
// The first question, answered on another daily's results, comes along under this key.
export const FIRST_KEY = "spindeck.percentileFirst";
// How a question's answer buttons are laid out: pictures, a row of short ones, or a grid.
export const optsClass = (q) => "pc-opts" + (q.pics ? " pics" : q.options.every((o) => String(o).length <= 2) ? " short" : q.options.length > 4 ? " many" : "");
const REST = 3;
const plans = new Map();
export function planFor(day) {
  if (plans.has(day)) return plans.get(day);
  const from = day >= START ? START : day;
  const last = LADDER.map((ms) => ms.map(() => -1e9)), used = LADDER.map((ms) => ms.map(() => []));
  const lastTopic = LADDER.map(() => new Map());
  let plan = null;
  for (let d = from; d <= day; d++) {
    const rng = mulberry32(mix(d, 0x9a7));
    const topics = new Set();
    plan = LADDER.map((ms, r) => {
      // Two rungs in three get a puzzle (a picture, words, logic, a trick), the rest a number question.
      const puzzle = (d + r) % 3 !== 0, kind = (i) => !!ms[i].puzzle === puzzle, cool = ms.filter((_, i) => kind(i)).length - 3;
      const order = ms.map((_, i) => i).filter(kind).sort((a, b) => last[r][a] - last[r][b] || mix(r, a) - mix(r, b)); // longest-unused first
      const fresh = (i) => d - last[r][i] > cool;
      const rested = (i) => d - (lastTopic[r].get(ms[i].topic) ?? -1e9) > REST; // a topic skips a few days on each rung
      const free = (i) => !topics.has(ms[i].topic);
      let pool = order.filter((i) => fresh(i) && rested(i) && free(i));
      const some = pool.length ? Math.min(3, pool.length) : 1; // if nothing's really due, take the one that's waited longest
      if (!pool.length) pool = order.filter((i) => rested(i) && free(i));
      if (!pool.length) pool = order.filter((i) => fresh(i) && free(i));
      if (!pool.length) pool = order.filter(free);
      if (!pool.length) pool = order;
      const pickI = pool[Math.floor(rng() * some)];
      last[r][pickI] = d;
      lastTopic[r].set(ms[pickI].topic, d);
      topics.add(ms[pickI].topic);
      used[r][pickI] = [...used[r][pickI], d];
      return [pickI, used[r][pickI].slice(0, -1)]; // which type, and the days it was asked before
    });
    plans.set(d, plan);
  }
  return plan;
}

// The day's ladder: one question per rung, the same for everyone that day.
// Days with a question of their own on one rung (Boxing Day, and 1 January:
// which year is prime?), pitched for that rung. Answers are still worked out in code.
const isPrimeN = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const FESTIVE = {
  362: [0, () => Q("How many legs do 4 ducks and 2 ants have altogether?", 20, "4 × 2 = 8, and 2 × 6 = 12: 20 legs.")], // as it was asked, before the easy rungs got easier
  360: [3, (r) => { const price = pick(r, [48, 64, 72, 84]); const sale = price * 0.75; return Q(`🎄 A £${price} jumper is 25% off in the Boxing Day sale. What is the sale price in pounds?`, sale, `25% of £${price} is £${price / 4}, so it costs £${price} − £${price / 4} = £${sale}.`); }],
  366: [7, (r) => { const years = [2025, 2026, 2027, 2028]; const right = String(years.find(isPrimeN)); return Q("Which of these years is a prime number?", right, "2025 = 45², 2026 = 2 × 1013 and 2028 = 4 × 507. 2027 has no factors except 1 and itself.", shuffle(r, years.map(String))); }],
};
// A type with only a few versions doesn't repeat one from its last few turns.
const asked = new Map();
const sameAs = (q) => q.text + "|" + (q.pics ? q.pics[q.answer] : q.answer);
function question(day, r) {
  const key = day * 16 + r;
  if (asked.has(key)) return asked.get(key);
  const [i, days] = planFor(day)[r], recent = days.slice(-5).map((d) => sameAs(question(d, r)));
  let best = null, age = -1;
  for (let a = 0; a < 14 && age < 9; a++) {
    const q = LADDER[r][i](mulberry32(mix(day, r, 0x51, ...(a ? [a] : []))), days.length), at = recent.lastIndexOf(sameAs(q)), old = at < 0 ? 9 : recent.length - at;
    if (old > age) { best = q; age = old; }
  }
  asked.set(key, best);
  return best;
}
export function ladderForDay(day) {
  if (FROZEN[day]) return FROZEN[day].map((q) => ({ ...q }));
  const qs = LADDER.map((_, r) => question(day, r));
  const f = FESTIVE[day];
  if (f) qs[f[0]] = f[1](mulberry32((0xfe57 + day) >>> 0));
  return qs;
}
// A practice ladder: random types, still one topic each.
export function randomLadder() {
  const rng = mulberry32((Math.floor(Math.random() * 2 ** 32) >>> 0) || 1);
  const topics = new Set();
  return LADDER.map((ms) => {
    const free = ms.filter((m) => !topics.has(m.topic));
    const m = pick(rng, free.length ? free : ms);
    topics.add(m.topic);
    return m(rng, Math.floor(rng() * 997));
  });
}

// Is a typed answer right? Ignores spaces, commas, £, %, ° and any unit after
// the number ("45p", "40 mph", "12 days"); accepts "−5" and ".5".
export function isRight(q, raw) {
  if (q.options) return String(raw) === String(q.answer);
  let s = String(raw).toLowerCase().replace(/[−–]/g, "-").replace(/[\s,£%°]/g, "");
  s = s.replace(/^(-?[\d.]+)[a-z²³]*$/, "$1");
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(s)) return false;
  const same = (n) => Math.abs(n - Number(q.answer)) < 1e-9;
  // "In pence?" and they typed £4.50: the right amount is right.
  return same(Number(s)) || (/in pence\?/.test(q.text) && /[£.]/.test(String(raw)) && same(Number(s) * 100));
}
