// lockerlogic.js — the rules of Davy's Locker (js/locker.js has the screens). A number
// from 1,000 to 9,999, six goes, and before each go one of two clue cards to turn over.
// No page and no storage, so build/locker-check.mjs can play it thousands of times.

export const GOES = 6;
export const ALL = Array.from({ length: 9000 }, (_, i) => i + 1000);
export const digits = (n) => [Math.floor(n / 1000), Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10];
const sum = (a) => a.reduce((x, y) => x + y, 0);

// What each dial says about guess g when the answer's a: "2" the right digit in the
// right place, "1" in the number but somewhere else, "0" not in it (or not again).
export function marks(g, a) {
  const x = digits(g), y = digits(a), m = [0, 0, 0, 0], left = {};
  for (let i = 0; i < 4; i++) if (x[i] === y[i]) m[i] = 2; else left[y[i]] = (left[y[i]] || 0) + 1;
  for (let i = 0; i < 4; i++) if (!m[i] && left[x[i]]) { m[i] = 1; left[x[i]]--; }
  return m.join("");
}

/* ---------- the clue cards ---------- */
// [how much it tells you (1 to 4), the question, what the card says for a number, an
// example for the card]. Two numbers the card says the same about can't be told apart.
const TABLES = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const howMany = (v, one, many) => (v === 0 ? `No ${many}` : v === 1 ? `1 ${one}` : v === 4 ? `All 4 are ${many.split(" ")[0]}` : `${v} ${many}`);
const has = (n, f) => digits(n).filter(f).length;
const thou = (n) => n.toLocaleString("en-GB");
export const CARDS = {
  oddeven: [1, "Odd or even?", (n) => (n % 2 ? "It's odd" : "It's even")],
  half: [1, "Above or below 5,000?", (n) => (n >= 5000 ? "5,000 or more" : "Below 5,000")],
  same: [1, "Any digits the same?", (n) => (new Set(digits(n)).size < 4 ? "Some digits are the same" : "All four digits are different")],
  odds: [1, "How many odd digits?", (n) => howMany(has(n, (d) => d % 2), "odd digit", "odd digits")],
  high: [1, "How many digits are 5 or more?", (n) => { const v = has(n, (d) => d >= 5); return v === 0 ? "No digit is 5 or more" : v === 4 ? "Every digit is 5 or more" : `${v} ${v === 1 ? "digit is" : "digits are"} 5 or more`; }],
  primes: [1, "How many prime digits?", (n) => howMany(has(n, (d) => [2, 3, 5, 7].includes(d)), "prime digit", "prime digits"), "2, 3, 5 or 7"],
  versus: [1, "Which is bigger, the first digit or the last?", (n) => { const d = digits(n); return d[0] > d[3] ? "First digit beats the last" : d[0] < d[3] ? "Last digit beats the first" : "First and last are the same"; }],
  table: [2, "Which times table is it in?", (n) => { const t = TABLES.find((d) => n % d === 0); return t ? `In the ${t} times table` : "Not in the 2 to 12 times tables"; }],
  round: [2, "What's the nearest thousand?", (n) => `Rounds to ${thou(Math.round(n / 1000) * 1000)}`],
  big: [2, "What's its biggest digit?", (n) => `Biggest digit is ${Math.max(...digits(n))}`],
  small: [2, "What's its smallest digit?", (n) => `Smallest digit is ${Math.min(...digits(n))}`],
  range: [2, "Biggest digit take away smallest?", (n) => `Biggest − smallest = ${Math.max(...digits(n)) - Math.min(...digits(n))}`],
  sum: [3, "What do its digits add up to?", (n) => `Digits add up to ${sum(digits(n))}`],
  product: [3, "First digit times last digit?", (n) => `First × last = ${digits(n)[0] * digits(n)[3]}`],
  ends: [3, "First digit plus last digit?", (n) => `First + last = ${digits(n)[0] + digits(n)[3]}`],
  middle: [3, "Middle two digits added up?", (n) => `Middle two add up to ${digits(n)[1] + digits(n)[2]}`],
  halves: [4, "Split it in half and add?", (n) => `The two halves add up to ${Math.floor(n / 100) + (n % 100)}`, "1234 is 12 + 34"],
};
// What a card does: its words for this number, and which other numbers it leaves in. The
// times tables card names the biggest table it's in, but any number in that table fits.
export function read(id, ans) {
  const say = CARDS[id][2], text = say(ans);
  const t = id === "table" && TABLES.find((d) => ans % d === 0);
  return { text, fits: t ? (c) => c % t === 0 : (c) => say(c) === text };
}

// Small cards first, big ones later.
export const TIERS = [[1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [3, 4]];
const STORY_FROM = 5;   // and from the fifth go one of the two is the number's story
const TELLS = 0.75;     // a card that would leave more than this share of the lights on is skipped

// The two cards for go r (1 to 6): the next ones in the day's deck that would tell you
// something. `used` is every card already shown (the one you didn't pick is gone too), and
// `told` is whether you've had the story.
export function deal(r, deck, used, cands, ans, told = false) {
  const out = [];
  for (const t of TIERS[r - 1].slice(r >= STORY_FROM && !told ? 1 : 0)) {
    for (const tt of [t, t + 1, t - 1, t + 2, t - 2, t - 3]) {
      const id = deck.find((q) => CARDS[q][0] === tt && !used.includes(q) && !out.includes(q) && cands.filter(read(q, ans).fits).length <= cands.length * TELLS);
      if (id) { out.push(id); break; }
    }
  }
  if ((r >= STORY_FROM || !out.length) && !told) out.push("story");
  return out;
}

/* ---------- a game ---------- */
function mulberry(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function deckFor(seed) {
  const r = mulberry(seed * 7919 + 101), a = Object.keys(CARDS);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Where a game has got to, worked out from its moves alone: [{ c: the card picked (or "",
// when one number was left and there was nothing to pick), g: the guess }]. The last move
// may have a card and no guess yet.
export function replay(ans, deck, moves) {
  const used = [], rows = []; let cands = ALL;
  for (const [i, m] of moves.entries()) {
    const row = { card: m.c, offer: cands.length > 1 ? deal(i + 1, deck, used, cands, ans, rows.some((x) => x.card === "story")) : [], from: cands.length };
    used.push(...row.offer);
    if (m.c && m.c !== "story") { const k = read(m.c, ans); row.text = k.text; row.fits = k.fits; cands = cands.filter(k.fits); }
    row.clued = cands.length; row.candsClued = cands;
    if (m.g) { row.guess = m.g; row.marks = marks(m.g, ans); cands = cands.filter((c) => marks(m.g, c) === row.marks); row.left = m.g === ans ? 1 : cands.length; }
    rows.push(row);
  }
  const last = moves[moves.length - 1], won = !!(last && last.g === ans), goes = moves.filter((m) => m.g).length;
  const over = won || goes >= GOES, picking = !over && (!last || !!last.g);
  // One number left and it's still not been got: its story, without asking.
  const stuck = picking && cands.length === 1 && rows.some((x) => x.guess && x.clued === 1) && !rows.some((x) => x.card === "story");
  return { rows, cands: won ? [ans] : cands, won, over, goes, offer: picking ? (cands.length > 1 ? deal(goes + 1, deck, used, cands, ans, rows.some((x) => x.card === "story")) : stuck ? ["story"] : []) : [], picking, stuck };
}

// Why guess g can't be the answer, going by what's been shown: null if it could be.
// { row, text } points at the clue or the go that rules it out.
const PLACE = ["first", "second", "third", "last"];
export function clash(rows, g) {
  for (const [row, r] of rows.entries()) if (r.fits && !r.fits(g)) return { row, clue: true, text: r.text };
  const d = digits(g);
  for (const [row, r] of rows.entries()) {
    if (!r.marks || marks(r.guess, g) === r.marks) continue;
    const was = digits(r.guess), at = (k) => [0, 1, 2, 3].filter((i) => r.marks[i] === k);
    const fixed = at("2").find((i) => d[i] !== was[i]);
    if (fixed !== undefined) return { row, text: `the ${PLACE[fixed]} digit is ${was[fixed]}` };
    const stay = at("1").find((i) => d[i] === was[i]);
    if (stay !== undefined) return { row, text: `${was[stay]} isn't the ${PLACE[stay]} digit` };
    const miss = at("1").find((i) => !d.includes(was[i]));
    if (miss !== undefined) return { row, text: `there's a ${was[miss]} in it` };
    const gone = at("0").find((i) => d.includes(was[i]) && !was.some((x, j) => x === was[i] && r.marks[j] !== "0"));
    if (gone !== undefined) return { row, text: `there's no ${was[gone]} in it` };
    return { row, text: `go ${row + 1} rules it out` };
  }
  return null;
}

// What's known about each digit, for the number pad: 2 placed, 1 in it, 0 not in it.
export function known(rows) {
  const k = {};
  rows.forEach((r) => r.marks && digits(r.guess).forEach((d, i) => { k[d] = Math.max(k[d] ?? 0, +r.marks[i]); }));
  return k;
}

export const pointsFor = (won, goes) => (won ? 1100 - 100 * goes : 100);
