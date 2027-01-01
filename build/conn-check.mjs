// Checks the hand-made Connections grids in js/connbank.js: 4 groups of 4, 16
// different tiles, hidden words really hidden in every tile of their group and
// in no other tile, tiles that fit on a phone, sums and number links that are right,
// and only one way to finish a grid of numbers.   node build/conn-check.mjs [near]
// With "near", also lists tiles this bank has put in a similar group elsewhere:
// each one is either a trap (fine) or a second answer (not fine), so look.
import { GRIDS, SPARES, SPECIAL } from "../js/connbank.js";
const all = [...GRIDS.map((g, i) => ["day " + (i + 363), g]), ...SPARES.map((g, i) => ["spare " + (i + 1), g]), ...Object.entries(SPECIAL).map(([d, g]) => ["special " + d, g])];
const parse = (g) => g.split("\n").map((l) => { const [label, rest] = l.split(" | "); return { label, raw: rest.split(", ") }; });
const bare = (t) => t.replace(/\*/g, "");
const NUM = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const LISTS = { length: ["mile", "inch", "yard", "foot", "metre"], weight: ["ounce", "gram", "ton", "pound"], money: ["cent", "euro", "rand", "yen", "pound", "penny", "dime"] };
// Number links: what each label means, so a grid of numbers can be solved every way.
const prime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const sq = (n) => Number.isInteger(Math.sqrt(n)), digits = (n) => [...String(n)].map(Number), has = (...a) => (n) => a.includes(n);
const RULES = [
  [/^Square numbers$/, () => sq], [/^Cube numbers$/, () => has(1, 8, 27, 64, 125)], [/^Prime numbers$/, () => prime], [/^Triangular numbers$/, () => (n) => sq(8 * n + 1)],
  [/^Fibonacci numbers$/, () => has(1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144)], [/^Powers of (\d+)$/, (k) => (n) => { while (n > 1 && n % k === 0) n /= k; return n === 1; }],
  [/^Multiples of (\d+)$/, (k) => (n) => n > 0 && n % k === 0], [/^Factors of (\d+)$/, (k) => (n) => k % n === 0],
  [/^Digits add up to (\d+)$/, (k) => (n) => n > 9 && digits(n).reduce((a, b) => a + b, 0) === k], [/^Digits multiply to (\d+)$/, (k) => (n) => n > 9 && digits(n).reduce((a, b) => a * b, 1) === k],
  [/^The same backwards$/, () => (n) => n > 9 && String(n) === digits(n).reverse().join("")], [/^One more than a square$/, () => (n) => n > 1 && sq(n - 1)], [/^One less than a square$/, () => (n) => n > 2 && sq(n + 1)],
  [/^Double a square$/, () => (n) => sq(n / 2)], [/^Double a prime$/, () => (n) => n % 2 === 0 && prime(n / 2)], [/^Trebles on a dartboard$/, () => (n) => n % 3 === 0 && n <= 60],
  [/^Spelt with three letters$/, () => has(1, 2, 6, 10)], [/^Spelt with four letters$/, () => has(0, 4, 5, 9)], [/^Spelt with five letters$/, () => has(3, 7, 8, 40, 50, 60)],
  [/^British coins, in pence$/, () => has(1, 2, 5, 10, 20, 50, 100, 200)], [/^Days in a month$/, () => has(28, 29, 30, 31)], [/^Adele albums$/, () => has(19, 21, 25, 30)],
  [/^Players in a sports team$/, () => has(4, 5, 6, 7, 9, 11, 13, 15)], [/^Angles in regular shapes$/, () => has(60, 90, 108, 120, 135, 140, 144)],
];
const ruleOf = (label) => { for (const [re, f] of RULES) { const m = label.match(re); if (m) return f(+m[1]); } return null; };
// "Make 12", "Come to 10", "Worth a half": the answer every tile must work out to.
const WORTH = { "a half": 1 / 2, "a quarter": 1 / 4, "a tenth": 1 / 10, "a fifth": 1 / 5, "three quarters": 3 / 4, "two fifths": 2 / 5, "one third": 1 / 3, "two thirds": 2 / 3 };
const worthOf = (label) => { const m = label.match(/^(?:Make|Come to|Worth) (.+)$/); return m ? (WORTH[m[1]] ?? +m[1]) : null; };
const POWERS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sum = (t) => { const x = t.replace(/(\d+)% of /g, "$1/100*").replace(/(\d+)%/g, "($1/100)").replace(/√(\d+)/g, "Math.sqrt($1)").replace(/([⁰¹²³⁴-⁹])/g, (c) => "**" + POWERS.indexOf(c)).replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-"); return /^[\d\s().*/+-]|^Math/.test(x) ? Function(`return ${x}`)() : NaN; };
let bad = 0, sums = 0, solved = 0; const fail = (w, m) => { bad++; console.log("✗", w, m); };
const book = new Map(); // tile → [{ where, mates }]
for (const [w, g] of all) {
  const gs = parse(g);
  if (gs.length !== 4 || gs.some((x) => !x.label || x.raw.length !== 4)) { fail(w, "not 4 × 4"); continue; }
  const tiles = gs.flatMap((x) => x.raw.map(bare));
  if (new Set(tiles.map((t) => t.toLowerCase())).size !== 16) fail(w, "same tile twice");
  tiles.forEach((t) => { if (t.length > 17) fail(w, `long tile: ${t}`); if (t !== t.trim() || !t) fail(w, "stray space"); });
  if (new Set(gs.map((x) => x.label)).size !== 4) fail(w, "same label twice");
  const rules = gs.map((x) => ruleOf(x.label));
  if (rules.every(Boolean) && tiles.every((t) => /^\d+$/.test(t))) {
    const fit = tiles.map((t) => rules.map((f, i) => (f(+t) ? i : -1)).filter((i) => i >= 0)), left = [4, 4, 4, 4]; let n = 0;
    const go = (k) => { if (k === 16) { n++; return; } for (const g of fit[k]) if (left[g]) { left[g]--; go(k + 1); left[g]++; } };
    go(0); solved++; if (n !== 1) fail(w, `${n} ways to finish it`);
    // A few traps are the fun of it; half the board is guesswork. (Up to day 366 they had more.)
    const both = tiles.filter((t, k) => fit[k].length > 1);
    if (both.length > 4 && !(+w.split(" ")[1] <= 366 && w[0] === "d")) fail(w, `${both.length} tiles fit two groups: ${both.join(" ")}`);
  }
  for (const x of gs) {
    const f = ruleOf(x.label); if (f) x.raw.filter((t) => /^\d+$/.test(t) && !f(+t)).forEach((t) => fail(w, `${t} isn't in "${x.label}"`));
    const v = worthOf(x.label); if (v != null) x.raw.forEach((t) => { sums++; if (Math.abs(sum(t) - v) > 1e-9) fail(w, `${t} isn't ${x.label}: ${sum(t)}`); });
    const m = x.raw.map((t) => (t.match(/\*(.+?)\*/) || [])[1]);
    if (m.some(Boolean) && !m.every(Boolean)) fail(w, `${x.label}: a tile without its mark`);
    const hid = x.label.match(/^Hiding (?:a |an )?(\w+)/);
    if (hid) {
      const words = hid[1] === "number" ? NUM : LISTS[hid[1]] ? LISTS[hid[1]] : [hid[1]];
      x.raw.forEach((t) => { if (!words.some((k) => bare(t).toLowerCase().includes(k))) fail(w, `${bare(t)} hides nothing`); });
      gs.filter((y) => y !== x).flatMap((y) => y.raw.map(bare)).forEach((t) => { if (words.some((k) => t.toLowerCase().includes(k))) fail(w, `${t} also fits "${x.label}"`); });
    }
    x.raw.map(bare).forEach((t) => { const k = t.toLowerCase(); if (!book.has(k)) book.set(k, []); book.get(k).push({ w, label: x.label, mates: x.raw.map((y) => bare(y).toLowerCase()) }); });
  }
}
if (process.argv[2] === "near") for (const [w, g] of all) {
  const gs = parse(g);
  gs.forEach((x) => x.raw.map((t) => bare(t).toLowerCase()).forEach((t) => (book.get(t) || []).filter((b) => b.w !== w).forEach((b) => gs.forEach((y) => { if (y !== x && y.raw.some((r) => b.mates.includes(bare(r).toLowerCase()))) console.log(`${w}: ${t} (${x.label}) might also go in "${y.label}" [as in ${b.w}: ${b.label}]`); }))));
}
console.log(`${GRIDS.length} daily grids, ${SPARES.length} spare, ${Object.keys(SPECIAL).length} special · ${sums} sums and ${solved} number grids solved · ${bad} problems`);
process.exit(bad ? 1 : 0);
