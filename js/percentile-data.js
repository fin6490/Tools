// percentile-data.js — the question ladder for Percentile, the daily maths
// ladder. Eleven rungs, each pitched so that roughly 90%, 80% … 10%, 5% and 1%
// of people would get it right. Every rung has several question types, each
// built from the day's seed, so the ladder is the same for everyone today and
// different tomorrow. Every answer is worked out in code, never typed by hand.
//
// A question: { text, answer, options?, explain }
//   answer  — a number (typed answers) or the correct option's text
//   options — when present, the player taps one instead of typing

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

const Q = (text, answer, explain, options) => ({ text, answer, explain, ...(options ? { options } : {}) });

// One list of question makers per rung, easiest first.
export const LADDER = [
  // ---------- 90% ----------
  [
    (r) => { const a = rint(r, 6, 19), b = rint(r, 5, 19); return Q(`What is ${a} + ${b}?`, a + b, `${a} + ${b} = ${a + b}.`); },
    (r) => { const n = 10 * rint(r, 2, 20); return Q(`What is half of ${n}?`, n / 2, `${n} ÷ 2 = ${n / 2}.`); },
    (r) => { const [s, n] = pick(r, [["triangle", 3], ["square", 4], ["pentagon", 5], ["hexagon", 6], ["octagon", 8]]); return Q(`How many sides does a ${s} have?`, n, `A ${s} has ${n} sides.`); },
    (r) => { const n = rint(r, 13, 49); return Q(`What is double ${n}?`, 2 * n, `${n} × 2 = ${2 * n}.`); },
    (r) => { const a = rint(r, 2, 5), b = rint(r, 3, 10); return Q(`What is ${a} × ${b}?`, a * b, `${a} × ${b} = ${a * b}.`); },
  ],
  // ---------- 80% ----------
  [
    (r) => { const k = rint(r, 2, 6); return Q(`How many minutes are there in ${k} hours?`, 60 * k, `${k} × 60 = ${60 * k} minutes.`); },
    (r) => { const s = rint(r, 1, 10), d = rint(r, 3, 9); const t = [0, 1, 2, 3].map((i) => s + i * d); return Q(`What comes next? ${t.join(", ")}, …`, s + 4 * d, `It goes up by ${d} each time, so ${t[3]} + ${d} = ${s + 4 * d}.`); },
    (r) => { const n = 10 * rint(r, 5, 50); return Q(`What is 10% of ${n}?`, n / 10, `10% is a tenth: ${n} ÷ 10 = ${n / 10}.`); },
    (r) => { const a = rint(r, 6, 9), b = rint(r, 6, 12); return Q(`What is ${a} × ${b}?`, a * b, `${a} × ${b} = ${a * b}.`); },
    (r) => { const a = rint(r, 40, 99), b = rint(r, 11, 39); return Q(`What is ${a} − ${b}?`, a - b, `${a} − ${b} = ${a - b}.`); },
    (r) => { const [u, big, f] = pick(r, [["centimetres", "metres", 100], ["grams", "kilograms", 1000], ["millilitres", "litres", 1000], ["metres", "kilometres", 1000]]); const k = rint(r, 2, 9); return Q(`How many ${u} are there in ${k} ${big}?`, f * k, `1 ${big.replace(/s$/, "")} = ${fmt(f)} ${u}, so ${k} × ${fmt(f)} = ${fmt(f * k)}.`); },
  ],
  // ---------- 70% ----------
  [
    (r) => { const i = rint(r, 0, 6); let n = rint(r, 9, 20); if (n % 7 === 0) n += 1; const ans = DAYS[(i + n) % 7]; return Q(`If today is ${DAYS[i]}, what day will it be in ${n} days?`, ans, `${n} days is ${Math.floor(n / 7)} week${n >= 14 ? "s" : ""} and ${n % 7} day${n % 7 === 1 ? "" : "s"}, so count on ${n % 7} from ${DAYS[i]}: ${ans}.`, DAYS.slice()); },
    (r) => { const n = 4 * rint(r, 10, 100); return Q(`What is 25% of ${n}?`, n / 4, `25% is a quarter: ${n} ÷ 4 = ${n / 4}.`); },
    (r) => { const a = rint(r, 11, 15), b = rint(r, 3, 9); return Q(`What is ${a} × ${b}?`, a * b, `${a} × ${b} = ${10 * b} + ${(a - 10) * b} = ${a * b}.`); },
    (r) => { const [k, right, decoys] = pick(r, [[2, "3/4", ["1/4", "2/3", "1/3"]], [4, "1/2", ["1/4", "1/3", "1/8"]], [6, "1/4", ["3/4", "1/6", "1/3"]]]); return Q(`A pizza is cut into 8 equal slices and you eat ${k}. What fraction of the pizza is left?`, right, `${8 - k} of 8 slices are left: ${8 - k}/8 = ${right}.`, withDecoys(r, right, decoys)); },
    (r) => { const n = rint(r, 2, 9); return Q(`How many quarters are there in ${n}?`, 4 * n, `There are 4 quarters in each whole, so 4 × ${n} = ${4 * n}.`); },
    (r) => { const n = rint(r, 6, 12); return Q(`What is ${n} squared?`, n * n, `${n} × ${n} = ${n * n}.`); },
  ],
  // ---------- 60% ----------
  [
    (r) => { const x = rint(r, 4, 20), b = rint(r, 3, 15); return Q(`I think of a number, double it and add ${b}. The answer is ${2 * x + b}. What was my number?`, x, `Work backwards: ${2 * x + b} − ${b} = ${2 * x}, then ÷ 2 = ${x}.`); },
    (r) => { const k = rint(r, 1, 5); const t = [0, 1, 2, 3].map((i) => (k + i) ** 2); return Q(`What comes next? ${t.join(", ")}, …`, (k + 4) ** 2, `They're square numbers: ${k + 4} × ${k + 4} = ${(k + 4) ** 2}.`); },
    (r) => { const [q, n] = pick(r, [["How many edges does a cube have?", 12], ["How many vertices (corners) does a cube have?", 8], ["How many faces does a triangular prism have?", 5], ["How many edges does a triangular prism have?", 9]]); return Q(q, n, `The answer is ${n}.`); },
    (r) => { const [p, n] = pick(r, [[15, 60], [15, 80], [30, 70], [30, 90], [35, 60], [45, 80], [15, 120], [35, 200]]); const ans = (p * n) / 100; return Q(`What is ${p}% of ${n}?`, ans, `10% of ${n} is ${n / 10}, so ${p}% is ${ans}.`); },
    (r) => { const [w, s] = pick(r, [["half", 1800], ["a quarter", 900], ["three quarters", 2700], ["a tenth", 360]]); return Q(`How many seconds are there in ${w} of an hour?`, s, `An hour is 3,600 seconds, and ${w} of that is ${fmt(s)}.`); },
    (r) => { const a = rint(r, 2, 9), b = rint(r, 2, 6), c = rint(r, 2, 6); return Q(`What is ${a} + ${b} × ${c}?`, a + b * c, `Multiply first: ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${a + b * c}.`); },
  ],
  // ---------- 50% ----------
  [
    (r) => { const [p, q, k] = pick(r, [[4, 3, 10], [4, 3, 6], [5, 2, 8], [2, 3, 7], [4, 2, 10], [5, 3, 6], [4, 1, 6]]); const ans = (q * 100 * k) / p; return Q(`${p} pens cost £${q}. How much do ${k} pens cost, in pence?`, ans, `One pen costs ${(q * 100) / p}p, so ${k} pens cost ${ans}p.`); },
    (r) => { const a = rint(r, 1, 3), b = rint(r, a, a + 3); const t = [a, b]; while (t.length < 7) t.push(t[t.length - 1] + t[t.length - 2]); return Q(`What comes next? ${t.slice(0, 6).join(", ")}, …`, t[6], `Each number is the sum of the two before it: ${t[4]} + ${t[5]} = ${t[6]}.`); },
    (r) => { const b = rint(r, 2, 5), c = rint(r, 2, 5), d = rint(r, 1, 9), a = b * c + rint(r, 2, 15); return Q(`What is ${a} − ${b} × ${c} + ${d}?`, a - b * c + d, `Multiply first: ${b} × ${c} = ${b * c}. Then left to right: ${a} − ${b * c} + ${d} = ${a - b * c + d}.`); },
    (r) => { const l = rint(r, 5, 15), w = rint(r, 2, l - 1); return Q(`A rectangle has a perimeter of ${2 * (l + w)} cm and a width of ${w} cm. How long is it, in cm?`, l, `Half the perimeter is ${l + w} cm, so the length is ${l + w} − ${w} = ${l} cm.`); },
    (r) => { const [n, c] = pick(r, [[10, 4], [20, 8], [30, 10]]); return Q(`How many prime numbers are there between 1 and ${n}?`, c, `The primes up to ${n} are ${[2, 3, 5, 7, 11, 13, 17, 19, 23, 29].filter((p) => p <= n).join(", ")}: ${c} of them. (1 isn't prime.)`); },
    (r) => { const set = pick(r, [["0.7", "0.65", "0.699", "0.07"], ["0.5", "0.45", "0.499", "0.05"], ["0.8", "0.75", "0.79", "0.088"]]); return Q("Which of these is the biggest?", set[0], `Give them all three decimal places: ${set.map((x) => Number(x).toFixed(3)).join(", ")}. The biggest is ${set[0]}.`, shuffle(r, set)); },
  ],
  // ---------- 40% ----------
  [
    (r) => { const h = pick(r, [2, 4, 5, 7, 8, 10]); const a = clockAngle(h, 0); return Q(`What is the smaller angle between the hands of a clock at ${h} o'clock, in degrees?`, a, `Each hour mark is 30° apart, and ${Math.min(h, 12 - h)} × 30 = ${a}°.`); },
    (r) => { const n = rint(r, 3, 6), m = pick(r, [50, 100, 120]); return Q(`${n} machines make ${n} widgets in ${n} minutes. How many minutes would ${m} machines take to make ${m} widgets?`, n, `Each machine makes one widget in ${n} minutes, so ${m} machines make ${m} widgets in ${n} minutes too.`); },
    (r) => { const n = pick(r, [10, 12, 15, 20]); return Q(`What is 1 + 2 + 3 + … + ${n}?`, (n * (n + 1)) / 2, `Use n × (n + 1) ÷ 2: ${n} × ${n + 1} ÷ 2 = ${(n * (n + 1)) / 2}.`); },
    () => Q("How many squares of any size can you find on a 2 × 2 grid?", 5, "Four small squares plus the big one around them: 5."),
    (r) => { const st = 60 * rint(r, 7, 16) + pick(r, [10, 25, 40, 50]); const d = pick(r, [45, 75, 95, 125]); const right = hhmm(st + d); const wrong100 = (() => { const h = Math.floor(st / 60), m = (st % 60) + d; return hhmm(60 * (h + Math.floor(m / 100)) + (m % 100)); })(); return Q(`A train leaves at ${hhmm(st)} and the journey takes ${d} minutes. What time does it arrive?`, right, `${d} minutes is ${d >= 60 ? `${Math.floor(d / 60)} hour${d >= 120 ? "s" : ""} and ${d % 60} minutes` : `${d} minutes`}, and an hour has 60 minutes (not 100): ${hhmm(st)} → ${right}.`, withDecoys(r, right, [wrong100, hhmm(st + d + 10), hhmm(st + d - 10), hhmm(st + d + 60)])); },
    (r) => { const set = pick(r, [[2, 3, 4], [3, 4, 5], [4, 6, 9], [6, 8], [4, 6, 10], [2, 5, 6]]); const ans = set.reduce(lcm); return Q(`What is the smallest number that ${set.slice(0, -1).join(", ")} and ${set[set.length - 1]} ${set.length === 2 ? "both" : "all"} divide into exactly?`, ans, `That's their lowest common multiple: ${ans}.`); },
  ],
  // ---------- 30% ----------
  [
    (r) => { const [a, b] = pick(r, [["bat", "ball"], ["pen", "pencil"], ["book", "bookmark"], ["cake", "candle"]]); const [t, d] = pick(r, [[110, 100], [120, 100], [220, 200], [130, 100], [150, 100]]); const ans = (t - d) / 2; return Q(`A ${a} and a ${b} cost £${(t / 100).toFixed(2)} together. The ${a} costs £${(d / 100).toFixed(2)} more than the ${b}. How much does the ${b} cost, in pence?`, ans, `If the ${b} is ${ans}p, the ${a} is ${ans + d}p, and together they make ${t}p. (${t - d}p is the tempting wrong answer.)`); },
    (r) => { const n = rint(r, 20, 60), w = pick(r, ["patch of lily pads", "patch of algae", "patch of moss"]); return Q(`A ${w} doubles in size every day. It covers the whole pond after ${n} days. After how many days did it cover half the pond?`, n - 1, `It doubles each day, so it was half the size the day before: day ${n - 1}.`); },
    (r) => { const kind = rint(r, 0, 2); if (kind === 0) { const t = [1, 2, 3, 4, 5, 6].map((k) => k * (k + 1)); return Q(`What comes next? ${t.slice(0, 5).join(", ")}, …`, t[5], `The gaps go up by 2 (4, 6, 8, 10, then 12): ${t[4]} + 12 = ${t[5]}.`); } if (kind === 1) { const c = rint(r, 1, 5); const t = [1, 2, 3, 4, 5, 6].map((k) => k * k + c); return Q(`What comes next? ${t.slice(0, 5).join(", ")}, …`, t[5], `Each is a square number plus ${c}: 36 + ${c} = ${t[5]}.`); } const t = [1, 2, 3, 4, 5, 6, 7].map((k) => (k * (k + 1)) / 2); return Q(`What comes next? ${t.slice(0, 6).join(", ")}, …`, t[6], `The gaps go up by one each time (…, 5, 6, then 7): ${t[5]} + 7 = ${t[6]}.`); },
    (r) => { const d = rint(r, 1, 9), n = pick(r, [20, 30]); const c = countDigit(d, n); return Q(`How many times do you write the digit ${d} when you write all the whole numbers from 1 to ${n}?`, c, `Count the ${d}s in both the units and the tens: ${c}.`); },
    (r) => { const m = rint(r, 4, 12), m2 = m + rint(r, 1, 3); return Q(`The mean of five numbers is ${m}. When a sixth number is added, the mean becomes ${m2}. What is the sixth number?`, 6 * m2 - 5 * m, `The five add up to ${5 * m} and the six add up to ${6 * m2}, so the sixth is ${6 * m2 - 5 * m}.`); },
  ],
  // ---------- 20% ----------
  [
    (r) => { const n = rint(r, 6, 12); return Q(`${n} people each shake hands with everyone else once. How many handshakes are there?`, (n * (n - 1)) / 2, `Each of ${n} people shakes ${n - 1} hands, but that counts every handshake twice: ${n} × ${n - 1} ÷ 2 = ${(n * (n - 1)) / 2}.`); },
    (r) => { const s = rint(r, 2, 4); const t = [s]; while (t.length < 6) t.push(2 * t[t.length - 1] - 1); return Q(`What comes next? ${t.slice(0, 5).join(", ")}, …`, t[5], `Double and take away 1 (the gaps double too): 2 × ${t[4]} − 1 = ${t[5]}.`); },
    (r) => { const u = rint(r, 3, 5), d = u - rint(r, 1, 2), h = rint(r, u + 5, 20); const days = Math.ceil((h - u) / (u - d)) + 1; return Q(`A snail climbs ${u} m up a ${h} m wall each day and slips back ${d} m each night. On which day does it reach the top?`, days, `It gains ${u - d} m a day, but on the last day it climbs ${u} m and doesn't slip back. It reaches the top on day ${days}.`); },
    (r) => { const h = rint(r, 1, 11); const a = clockAngle(h, 30); return Q(`What is the smaller angle between the hands of a clock at ${h}:30, in degrees?`, a, `At half past, the hour hand has moved halfway from ${h} to ${h % 12 + 1}, so the angle is ${a}°.`); },
    (r) => { const n = rint(r, 4, 7); return Q(`How many rectangles of any size are there in a row of ${n} squares?`, (n * (n + 1)) / 2, `A rectangle is any run of squares: ${n} + ${n - 1} + … + 1 = ${(n * (n + 1)) / 2}.`); },
    () => Q("How many squares of any size can you find on a 3 × 3 grid?", 14, "9 small, 4 of size 2 × 2 and 1 big one: 14."),
  ],
  // ---------- 10% ----------
  [
    (r) => { const n = pick(r, [50, 100]); return Q(`What is 1 + 2 + 3 + … + ${n}?`, (n * (n + 1)) / 2, `Pair the first with the last: ${n / 2} pairs of ${n + 1} = ${fmt((n * (n + 1)) / 2)}.`); },
    (r) => { const d = rint(r, 1, 9); const c = countDigit(d, 100); return Q(`How many times do you write the digit ${d} when you write all the whole numbers from 1 to 100?`, c, `10 times in the units, 10 in the tens${d === 1 ? ", and once more in 100" : ""}: ${c}.`); },
    (r) => { const s = String(rint(r, 1, 3)); const t = [s]; while (t.length < 6) t.push(lookSay(t[t.length - 1])); return Q(`What comes next? ${t.slice(0, 5).join(", ")}, …`, t[5], `Each term describes the one before: ${t[4]} is “${(t[4].match(/(\d)\1*/g) || []).map((m) => `${m.length} × ${m[0]}`).join(", ")}”, which you write as ${t[5]}.`); },
    (r) => { const a = rint(r, 1, 5), b = rint(r, a + 1, 9); return Q(`I'm a two-digit number. My digits add up to ${a + b}, and if you swap them round I go up by ${9 * (b - a)}. What number am I?`, 10 * a + b, `Swapping the digits changes a number by 9 × the difference of the digits, so they differ by ${b - a} and add to ${a + b}: ${10 * a + b}.`); },
    (r) => { const [n, t, m] = pick(r, [[6, 5, 12], [4, 6, 10], [3, 4, 9], [5, 8, 11], [6, 10, 9]]); const ans = ((m - 1) * t) / (n - 1); return Q(`A clock takes ${t} seconds to strike ${n} times at ${n} o'clock. How many seconds does it take to strike ${m} times at ${m} o'clock?`, ans, `${n} strikes have ${n - 1} gaps, so each gap is ${t / (n - 1)} s. ${m} strikes have ${m - 1} gaps: ${ans} seconds.`); },
    () => Q("What comes next? 1, 2, 6, 24, 120, …", 720, "Multiply by 2, then 3, 4, 5, then 6 (they're factorials): 120 × 6 = 720."),
  ],
  // ---------- 5% ----------
  [
    (r) => { const n = pick(r, [2, 3]); const c = ((n * (n + 1)) / 2) ** 2; return Q(`How many rectangles of any size (squares count) are there on a ${n} × ${n} grid?`, c, `Choose 2 of the ${n + 1} vertical lines and 2 of the ${n + 1} horizontal lines: ${(n * (n + 1)) / 2} × ${(n * (n + 1)) / 2} = ${c}.`); },
    (r) => { const seq = [8, 5, 4, 9, 1, 7, 6, 10, 3, 2]; const k = rint(r, 6, 8); return Q(`What comes next? ${seq.slice(0, k).join(", ")}, …`, seq[k], `They're in alphabetical order of their names: eight, five, four, nine, one, seven, six, ten, three, two. Next is ${seq[k]}.`); },
    (r) => { const n = pick(r, [30, 50, 60, 100]); const c = Math.floor(n / 3) + Math.floor(n / 5) - Math.floor(n / 15); return Q(`How many whole numbers from 1 to ${n} divide exactly by 3 or by 5 (or both)?`, c, `${Math.floor(n / 3)} multiples of 3 plus ${Math.floor(n / 5)} of 5, minus the ${Math.floor(n / 15)} multiples of 15 counted twice: ${c}.`); },
    (r) => { const [s, n] = pick(r, [["hexagon", 6], ["octagon", 8], ["decagon", 10], ["heptagon", 7]]); const c = (n * (n - 3)) / 2; return Q(`How many diagonals does a ${s} have?`, c, `Each of the ${n} corners joins to ${n - 3} others by a diagonal, and each diagonal has two ends: ${n} × ${n - 3} ÷ 2 = ${c}.`); },
    (r) => { const [s, n] = pick(r, [["pentagon", 5], ["hexagon", 6], ["octagon", 8]]); const c = (n * (n - 1) * (n - 2)) / 6; return Q(`How many different triangles can you make by joining three corners of a regular ${s}?`, c, `Choose any 3 of the ${n} corners: ${n} × ${n - 1} × ${n - 2} ÷ 6 = ${c}.`); },
    (r) => { const n = pick(r, [5, 6]); let f = 1; for (let i = 2; i <= n; i++) f *= i; return Q(`In how many different orders can ${n} people stand in a line?`, f, `${n} choices for the front, then ${n - 1}, and so on: ${[...Array(n)].map((_, i) => n - i).join(" × ")} = ${f}.`); },
    (r) => { const n = pick(r, [4, 5]); let c = 0; for (let k = 1; k <= n; k++) c += k * k; return Q(`How many squares of any size can you find on a ${n} × ${n} grid?`, c, `Add the square numbers: ${[...Array(n)].map((_, i) => (n - i) ** 2).join(" + ")} = ${c}.`); },
    (r) => { const k = pick(r, [50, 100, 150, 200, 256]); const right = dateOfDay(k); return Q(`In a year that isn't a leap year, what is the date of the ${ordinal(k)} day?`, right, `Add up the months: the ${ordinal(k)} day is ${right}.`, withDecoys(r, right, [dateOfDay(k - 1), dateOfDay(k + 1), dateOfDay(k + 2)])); },
  ],
  // ---------- 1% ----------
  [
    (r) => { const n = pick(r, [20, 50, 99, 100]); return Q(`Add up all the digits of all the whole numbers from 1 to ${n}. What's the total?`, digitSum(n), `Count how often each digit appears in the units and the tens${n === 100 ? ", then add 1 for 100" : ""}: ${fmt(digitSum(n))}.`); },
    (r) => { const n = pick(r, [10, 20, 25, 30, 50, 100]); let z = 0; for (let p = 5; p <= n; p *= 5) z += Math.floor(n / p); return Q(`How many zeros are on the end of ${n}! (${n} factorial: 1 × 2 × 3 × … × ${n})?`, z, `Each zero needs a 5 (there are plenty of 2s). Count the 5s: ${n >= 25 ? `${Math.floor(n / 5)} multiples of 5, plus ${Math.floor(n / 25)} extra for multiples of 25` : `${Math.floor(n / 5)} multiples of 5`}: ${z}.`); },
    () => Q("How many squares of any size are there on a chessboard (8 × 8)?", 204, "64 + 49 + 36 + 25 + 16 + 9 + 4 + 1 = 204."),
    () => Q("How many times in a whole day (24 hours) do the hour and minute hands of a clock point exactly the same way?", 22, "The minute hand laps the hour hand 11 times every 12 hours, not 12, so they line up 22 times a day."),
    (r) => { const d = rint(r, 2, 9); let c = 0; for (let i = 1; i <= 100; i++) if (String(i).includes(String(d))) c++; return Q(`How many of the whole numbers from 1 to 100 have at least one digit ${d}?`, c, `10 have ${d} in the units and 10 in the tens, but ${d}${d} is in both: 10 + 10 − 1 = ${c}.`); },
    (r) => { const t = pick(r, [4, 5, 6]); let c = 0; for (let i = 100; i <= 999; i++) if ([...String(i)].reduce((a, b) => a + +b, 0) === t) c++; return Q(`How many three-digit numbers have digits that add up to ${t}?`, c, `List them by the first digit (it can't be 0): there are ${c}.`); },
    (r) => { const n = pick(r, [50, 100, 120, 150, 200]); const c = 9 + 2 * (Math.min(n, 99) - 9) + 3 * Math.max(0, n - 99); return Q(`How many digits do you write in total to number the pages of a ${n}-page book, from page 1?`, c, `9 one-digit pages, ${Math.min(n, 99) - 9} two-digit pages${n > 99 ? ` and ${n - 99} three-digit pages` : ""}: ${c} digits.`); },
    (r) => { const n = pick(r, [4, 5, 6]); const c = ((n * (n + 1)) / 2) ** 2; return Q(`How many rectangles of any size (squares count) are there on a ${n} × ${n} grid?`, c, `Choose 2 of the ${n + 1} vertical lines and 2 of the ${n + 1} horizontal lines: ${(n * (n + 1)) / 2} × ${(n * (n + 1)) / 2} = ${c}.`); },
  ],
];

// The day's ladder: one question per rung, the same for everyone that day.
// Festive days (24–26 Dec, 31 Dec, 1 Jan): one rung gets a Christmas or New
// Year question, pitched for that rung. Answers are still worked out in code.
const isPrimeN = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const tri = (n) => (n * (n + 1)) / 2;
const FESTIVE = {
  358: [4, () => Q("🎄 On the 12th day of Christmas, how many gifts arrive that day (1 + 2 + 3 + … + 12)?", tri(12), `1 + 2 + … + 12 = 12 × 13 ÷ 2 = ${tri(12)}.`)],
  359: [8, () => { let t = 0; for (let n = 1; n <= 12; n++) t += tri(n); return Q("🎄 In The Twelve Days of Christmas each day repeats every gift before it (day 2 is 2 doves and 1 partridge). How many gifts are given altogether over the 12 days?", t, `Day n brings 1 + 2 + … + n gifts. Adding those twelve totals: 1 + 3 + 6 + 10 + … + 78 = ${t}.`); }],
  360: [3, (r) => { const price = pick(r, [48, 64, 72, 84]); const sale = price * 0.75; return Q(`🎄 A £${price} jumper is 25% off in the Boxing Day sale. What is the sale price in pounds?`, sale, `25% of £${price} is £${price / 4}, so it costs £${price} − £${price / 4} = £${sale}.`); }],
  365: [1, (r) => { const m = rint(r, 11, 49); return Q(`🎆 It's 23:${String(m).padStart(2, "0")} on New Year's Eve. How many minutes until midnight?`, 60 - m, `From 23:${String(m).padStart(2, "0")} to 00:00 is 60 − ${m} = ${60 - m} minutes.`); }],
  366: [7, (r) => { const years = [2025, 2026, 2027, 2028]; const right = String(years.find(isPrimeN)); return Q("🎆 Which of these years is a prime number?", right, "2025 = 45², 2026 = 2 × 1013 and 2028 = 4 × 507. 2027 has no factors except 1 and itself.", shuffle(r, years.map(String))); }],
};
export function ladderForDay(day) {
  const rng = mulberry32((0x1c1b + day * 104729) >>> 0);
  const qs = LADDER.map((makers) => pick(rng, makers)(rng));
  const f = FESTIVE[day];
  if (f) qs[f[0]] = f[1](mulberry32((0xfe57 + day) >>> 0));
  return qs;
}
export function randomLadder() {
  const rng = mulberry32((Math.floor(Math.random() * 2 ** 32) >>> 0) || 1);
  return LADDER.map((makers) => pick(rng, makers)(rng));
}

// Is a typed answer right? Ignores spaces, commas, £, p, %, ° and a trailing "cm"/"s".
export function isRight(q, raw) {
  if (q.options) return String(raw) === String(q.answer);
  const s = String(raw).toLowerCase().replace(/[\s,£%°]/g, "").replace(/(pence|p|cm|seconds|secs|s|days|minutes|mins)$/, "");
  if (!/^-?\d+(\.\d+)?$/.test(s)) return false;
  return Math.abs(Number(s) - Number(q.answer)) < 1e-9;
}
