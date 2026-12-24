// percentile-puzzles.js — the puzzle side of Percentile: pictures, words, logic,
// codes and trick questions, on top of the number questions in percentile-data.js.
// Same rules: each maker builds a question from the day's seed and works out its own
// answer. A question may carry a picture:
//   svg   the figure under the question
//   pics  { A: svg, B: svg … } when the options themselves are pictures
export default ({ Q, T, rint, pick, shuffle, withDecoys, gcd, fmt, hhmm, DAYS, ordinal }) => {
  const C1 = "var(--accent-2)", C2 = "var(--accent)", C3 = "var(--gold, #f0b429)", BG = "var(--panel)";
  const F = (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
  const LINE = 'stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
  const txt = (x, y, s, size = 16, more = "") => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="currentColor" ${more}>${s}</text>`;
  const f1 = (n) => Number(n.toFixed(1));
  const at = (cx, cy, r, deg) => [f1(cx + r * Math.sin((deg * Math.PI) / 180)), f1(cy - r * Math.cos((deg * Math.PI) / 180))];
  const withFig = (q, svg, pics) => Object.assign(q, svg ? { svg } : {}, pics ? { pics } : {});
  const LET = ["A", "B", "C", "D"];
  // Four pictures as the options, the right one first in the list given.
  const picQ = (r, text, right, wrong, explain, svg) => {
    const order = shuffle(r, [0, 1, 2, 3]), all = [right, ...wrong], pics = {};
    order.forEach((k, i) => { pics[LET[i]] = all[k]; });
    const ans = LET[order.indexOf(0)];
    return withFig(Q(text, ans, explain.replace(/\{X\}/g, ans), LET.slice()), svg, pics);
  };
  // A type with a fixed set of questions goes through all of them before any comes back.
  const L = (topic, items) => T(topic, (r, k = 0) => {
    let step = 2; while (gcd(step, items.length) > 1) step++;
    const it = items[(k * step) % items.length];
    if (typeof it === "function") return it(r);
    const [text, answer, explain, opts] = it;
    return Q(text, answer, explain, opts ? shuffle(r, [answer, ...opts]) : undefined);
  });
  const LETSEQ = (s, ans, why, wrong) => [`What comes next? ${s.split("").join(", ")}, …`, ans, why, wrong.split("")];
  const NUMSEQ = (s, ans, why) => [`What comes next? ${s}, …`, ans, why];
  const frac = (a, b) => { const g = gcd(a, b); return `${a / g}/${b / g}`; };

  /* ---------- number names ---------- */
  const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  const name = (n) => (n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? "-" + ONES[n % 10] : "") : n === 100 ? "one hundred" : String(n));

  /* ---------- drawing ---------- */
  const COIN = { 1: [13, "#c07a45"], 2: [17, "#c07a45"], 5: [13, "#c3cbd4"], 10: [17, "#c3cbd4"], 20: [16, "#c3cbd4"], 50: [20, "#c3cbd4"], 100: [17, "#e3b64a"], 200: [21, "#e3b64a"] };
  const coin = (x, y, v) => {
    const [rad, col] = COIN[v], sides = v === 20 || v === 50 ? 7 : 0;
    const body = sides ? `<polygon points="${[...Array(7)].map((_, i) => at(x, y, rad * 1.45, (i * 360) / 7).join(",")).join(" ")}" fill="${col}" stroke="#4a4a55" stroke-width="2" stroke-linejoin="round"/>` : `<circle cx="${x}" cy="${y}" r="${rad * 1.4}" fill="${col}" stroke="#4a4a55" stroke-width="2"/>`;
    return body + `<text x="${x}" y="${y + 1}" font-size="${v >= 10 ? 13 : 14}" font-weight="900" text-anchor="middle" dominant-baseline="central" fill="#22222a">${v >= 100 ? "£" + v / 100 : v + "p"}</text>`;
  };
  function clock(cx, cy, rad, mins, mirror) {
    const h = (mins / 2) % 360, m = (mins % 60) * 6;
    let s = `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${BG}" ${LINE}/>`;
    for (let i = 0; i < 12; i++) { const a = at(cx, cy, rad * (i % 3 ? 0.9 : 0.86), i * 30), b = at(cx, cy, rad * 0.97, i * 30); s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${LINE}/>`; }
    [[12, 0], [3, 90], [6, 180], [9, 270]].forEach(([n, d]) => { const p = at(cx, cy, rad * 0.7, d); s += txt(p[0], p[1], n, rad * 0.24); });
    const hh = at(cx, cy, rad * 0.45, h), mm = at(cx, cy, rad * 0.8, m);
    s += `<line x1="${cx}" y1="${cy}" x2="${hh[0]}" y2="${hh[1]}" stroke="${C2}" stroke-width="6" stroke-linecap="round"/><line x1="${cx}" y1="${cy}" x2="${mm[0]}" y2="${mm[1]}" stroke="${C1}" stroke-width="4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="4" fill="currentColor"/>`;
    return mirror ? `<g transform="translate(${2 * cx} 0) scale(-1 1)">${s}</g>` : s;
  }
  const t12 = (m) => { const t = ((m % 720) + 720) % 720; return `${Math.floor(t / 60) || 12}:${String(t % 60).padStart(2, "0")}`; };
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const die = (x, y, s, v) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.16}" fill="#f6f2ea" stroke="#33303c" stroke-width="2.5"/>` + PIPS[v].map(([a, b]) => `<circle cx="${x + s / 2 + a * s * 0.26}" cy="${y + s / 2 + b * s * 0.26}" r="${s * 0.085}" fill="#33303c"/>`).join("");
  // The bars of a seven-bar digit, in a 24 × 42 box.
  const SEG = { a: [3, 0, 21, 0], b: [24, 3, 24, 18], c: [24, 24, 24, 39], d: [3, 42, 21, 42], e: [0, 24, 0, 39], f: [0, 3, 0, 18], g: [3, 21, 21, 21] };
  const DIG = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];
  const BARS = DIG.map((d) => d.length);
  const digit = (x, y, n, k = 1) => [...DIG[n]].map((c) => { const [a, b, d, e] = SEG[c]; return `<line x1="${f1(x + a * k)}" y1="${f1(y + b * k)}" x2="${f1(x + d * k)}" y2="${f1(y + e * k)}" stroke="${C1}" stroke-width="${5 * k}" stroke-linecap="round"/>`; }).join("");
  const SHAPES = {
    circle: (x, y, s, fill) => `<circle cx="${x}" cy="${y}" r="${s}" fill="${fill}" ${LINE}/>`,
    square: (x, y, s, fill) => `<rect x="${x - s * 0.9}" y="${y - s * 0.9}" width="${s * 1.8}" height="${s * 1.8}" fill="${fill}" ${LINE}/>`,
    triangle: (x, y, s, fill) => `<polygon points="${x},${f1(y - s * 1.05)} ${f1(x + s * 1.1)},${f1(y + s * 0.85)} ${f1(x - s * 1.1)},${f1(y + s * 0.85)}" fill="${fill}" ${LINE}/>`,
    star: (x, y, s, fill) => `<polygon points="${[...Array(10)].map((_, i) => at(x, y, i % 2 ? s * 0.5 : s * 1.2, i * 36).join(",")).join(" ")}" fill="${fill}" ${LINE}/>`,
  };
  const SH = Object.keys(SHAPES);
  const box = (x, y, s, inner = "") => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="6" fill="${BG}" ${LINE}/>${inner}`;
  const PIC = (inner, label) => F(80, 80, inner, label);

  // One cell of a pattern grid: `n` copies of a shape, filled or not.
  const cell = (cx, cy, { shape, n = 1, fill = "none" }) => {
    const pos = n === 1 ? [[0, 0]] : n === 2 ? [[-13, 0], [13, 0]] : [[-13, 10], [13, 10], [0, -12]];
    return pos.map(([a, b]) => SHAPES[shape](cx + a, cy + b, n === 1 ? 14 : 9, fill)).join("");
  };
  const matrix = (cells, label = "A three by three pattern with the last square missing") => F(216, 216, cells.map((c, i) => { const x = 4 + (i % 3) * 71, y = 4 + Math.floor(i / 3) * 71; return box(x, y, 66, c ? c(x + 33, y + 33) : txt(x + 33, y + 33, "?", 30)); }).join(""), label);

  /* ---------- shapes made of squares ---------- */
  const norm = (cs) => { const mx = Math.min(...cs.map((c) => c[0])), my = Math.min(...cs.map((c) => c[1])); return cs.map(([a, b]) => [a - mx, b - my]).sort((p, q) => p[0] - q[0] || p[1] - q[1]); };
  const turn = (cs, k) => { let c = cs; for (let i = 0; i < k; i++) c = c.map(([a, b]) => [-b, a]); return norm(c); };
  const flip = (cs) => norm(cs.map(([a, b]) => [-a, b]));
  const poly = (cs, fill = C1, label = "A shape made of squares", nums) => {
    const w = Math.max(...cs.map((c) => c[0])) + 1, h = Math.max(...cs.map((c) => c[1])) + 1, u = Math.min(20, 72 / Math.max(w, h)), ox = 40 - (w * u) / 2, oy = 40 - (h * u) / 2;
    return F(80, 80, cs.map(([a, b], i) => `<rect x="${f1(ox + a * u)}" y="${f1(oy + b * u)}" width="${f1(u)}" height="${f1(u)}" fill="${fill}" ${LINE}/>${nums ? txt(f1(ox + (a + 0.5) * u), f1(oy + (b + 0.5) * u), nums[i], u * 0.6) : ""}`).join(""), label);
  };
  const HANDED = { easy: [[[0, 0], [0, 1], [0, 2], [1, 2]], [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]]], hard: [[[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], [[0, 0], [0, 1], [0, 2], [0, 3], [1, 1]], [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3]], [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [2, 3]]] };

  // Fold a six-square net round a cube. Returns the way each square ends up facing,
  // or null when two land on the same face.
  function fold(cs) {
    const key = (c) => c.join(), left = new Map(cs.map((c) => [key(c), c])), face = {};
    const neg = (v) => v.map((x) => -x);
    const go = (c, n, right, down) => {
      face[key(c)] = n.join(); left.delete(key(c));
      [[[1, 0], right, neg(n), down], [[-1, 0], neg(right), n, down], [[0, 1], down, right, neg(n)], [[0, -1], neg(down), right, n]].forEach(([[dx, dy], nn, rr, dd]) => { const k = key([c[0] + dx, c[1] + dy]); if (left.has(k)) go(left.get(k), nn, rr, dd); });
    };
    go(cs[0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
    return new Set(Object.values(face)).size === 6 ? cs.map((c) => face[key(c)]) : null;
  }
  // Every shape you can make from six squares joined edge to edge, turns and flips counted once.
  let hexes = null;
  const allHexes = () => {
    if (hexes) return hexes;
    const canon = (cs) => { const all = []; for (const c of [cs, flip(cs)]) for (let k = 0; k < 4; k++) all.push(JSON.stringify(turn(c, k))); return all.sort()[0]; };
    let set = new Set([JSON.stringify([[0, 0]])]);
    for (let n = 1; n < 6; n++) { const nx = new Set(); for (const s of set) { const cs = JSON.parse(s), has = new Set(cs.map(String)); cs.forEach(([a, b]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, y]) => { const c = [a + x, b + y]; if (!has.has(String(c))) nx.add(canon([...cs, c])); })); } set = nx; }
    const list = [...set].sort().map((s) => JSON.parse(s));
    const blocky = (cs) => { const has = new Set(cs.map(String)); return cs.some(([a, b]) => has.has(`${a + 1},${b}`) && has.has(`${a},${b + 1}`) && has.has(`${a + 1},${b + 1}`)); };
    hexes = { nets: list.filter((c) => fold(c)), not: list.filter((c) => !fold(c) && !blocky(c) && !c.every((x) => x[0] === c[0][0]) && !c.every((x) => x[1] === c[0][1])) };
    return hexes;
  };

  /* ---------- logic ---------- */
  const perms = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
  const NAMES = [["Ada", "Ben", "Cleo", "Dev", "Esme"], ["Finn", "Gia", "Hugo", "Isla", "Jay"], ["Kai", "Lena", "Milo", "Nora", "Omar"], ["Pia", "Quin", "Rosa", "Sol", "Tara"], ["Uma", "Vic", "Wren", "Xan", "Yusuf"]];
  const PLACE = ["first", "second", "third", "fourth", "fifth"];
  // A race with just enough clues to settle who came in one place.
  function race(r, n) {
    const who = pick(r, NAMES).slice(0, n), order = shuffle(r, who), all = perms(who);
    const ask = rint(r, 1, n - 2), idx = (p, x) => p.indexOf(x), clues = [];
    order.forEach((x, i) => order.forEach((y, j) => { if (i < j) clues.push([`${x} finished before ${y}.`, (p) => idx(p, x) < idx(p, y), j - i === 1 ? 0 : 1]); if (j === i + 1) clues.push([`${y} finished straight after ${x}.`, (p) => idx(p, y) === idx(p, x) + 1, 2]); }));
    who.forEach((x) => { if (idx(order, x) !== 0) clues.push([`${x} didn't win.`, (p) => idx(p, x) !== 0, 1]); if (idx(order, x) !== n - 1) clues.push([`${x} wasn't last.`, (p) => idx(p, x) !== n - 1, 1]); });
    const winners = (cs) => new Set(all.filter((p) => cs.every((c) => c[1](p))).map((p) => p[ask]));
    // Start with every clue, then take away any that isn't needed (the strongest go first).
    let best = null;
    for (let t = 0; t < 12; t++) {
      let cs = shuffle(r, clues); if (t % 3) cs.sort((a, b) => b[2] - a[2]);
      for (const c of cs.slice()) { const rest = cs.filter((x) => x !== c); if (winners(rest).size === 1) cs = rest; }
      if (!best || Math.abs(cs.length - n + 1) < Math.abs(best.length - n + 1)) best = cs;
    }
    best = shuffle(r, best);
    const all2 = all.filter((p) => best.every((c) => c[1](p)));
    return Q(`${who.slice(0, -1).join(", ")} and ${who[n - 1]} ran a race. ${best.map((c) => c[0]).join(" ")} Who came ${PLACE[ask]}?`, order[ask], all2.length === 1 ? `The only order that fits is ${order.join(", ")}.` : `Every order that fits puts ${order[ask]} ${PLACE[ask]}: for example ${order.join(", ")}.`, who.slice());
  }

  /* ---------- the questions ---------- */
  const isWordFree = (w) => !ONES.slice(1, 13).some((n) => w.includes(n));
  const HIDE = ["often", "weight", "stone", "network", "canine", "freight", "money", "kitten", "listen", "phone", "artwork", "height", "gluten", "honest"].filter((w) => !isWordFree(w));
  const PLAIN = ["garden", "bottle", "window", "pencil", "planet", "carpet", "monkey", "orange", "flower", "silver", "bridge", "ticket", "butter", "jacket", "guitar", "puzzle", "rocket", "yellow", "winter", "candle"].filter(isWordFree);
  const hidden = (w) => ONES.slice(1, 13).find((n) => w.includes(n));
  const CODE = [["DOG", "DIG", "FOG", "COG"], ["FISH", "DISH", "FIST", "WISH"], ["BOAT", "COAT", "BOOT", "GOAT"], ["CAKE", "LAKE", "CAVE", "CARE"], ["STAR", "STAY", "SCAR", "SPAR"], ["MOON", "NOON", "MOOD", "SOON"], ["PEAR", "BEAR", "PEAK", "YEAR"], ["GOLD", "COLD", "GOLF", "FOLD"]];
  const apos = (c) => c.charCodeAt(0) - 64;
  const shift = (w, k) => [...w].map((c) => String.fromCharCode(((apos(c) - 1 + k + 26) % 26) + 65)).join("");
  const DIRS = ["North", "East", "South", "West"];

  return [
    // ---------- 90% ----------
    [
      T("legs", (r) => { const A = [["dog", 4], ["duck", 2], ["cat", 4], ["spider", 8], ["bee", 6], ["horse", 4], ["owl", 2], ["crab", 10], ["ant", 6]]; const [a, b] = shuffle(r, A); const n = rint(r, 2, 4), m = rint(r, 1, 3); return Q(`How many legs do ${n} ${a[0]}s and ${m} ${b[0]}${m > 1 ? "s" : ""} have altogether?`, n * a[1] + m * b[1], `${n} × ${a[1]} = ${n * a[1]}, and ${m} × ${b[1]} = ${m * b[1]}: ${n * a[1] + m * b[1]} legs.`); }),
      L("words", [["shoe", 2], ["tree", 3], ["door", 4], ["hive", 5], ["sticks", 6], ["heaven", 7], ["gate", 8], ["line", 9], ["hen", 10], ["sun", 1]].map(([w, n]) => [`Which number rhymes with “${w}”?`, n, `${ONES[n][0].toUpperCase() + ONES[n].slice(1)} rhymes with ${w}.`])),
      T("money", (r) => { const cs = shuffle(r, [50, 20, 20, 10, 10, 5, 2, 1, 100]).slice(0, 4), t = cs.reduce((a, b) => a + b, 0); return withFig(Q("How much money is this, in pence?", t, `${cs.slice().sort((a, b) => b - a).map((c) => (c === 100 ? "£1" : c + "p")).join(" + ")} = ${t}p${t > 100 ? `, or £${(t / 100).toFixed(2)}` : ""}.`), F(260, 64, cs.map((c, i) => coin(36 + i * 63, 32, c)).join(""), "Four coins")); }),
      T("spot", (r) => { const n = pick(r, [9, 9, 12]), miss = rint(r, 1, n), xs = shuffle(r, [...Array(n)].map((_, i) => i + 1).filter((x) => x !== miss)), w = n === 9 ? 4 : 4; return withFig(Q(`Every number from 1 to ${n} is here except one. Which is missing?`, miss, `Only ${miss} isn't there.`), F(240, n === 9 ? 116 : 172, xs.map((x, i) => { const cx = 32 + (i % w) * 59 + rint(r, -6, 6), cy = 30 + Math.floor(i / w) * 56 + rint(r, -5, 5); return `<g transform="rotate(${rint(r, -14, 14)} ${cx} ${cy})"><circle cx="${cx}" cy="${cy}" r="21" fill="${[C1, C3, C2][i % 3]}" opacity=".28"/><circle cx="${cx}" cy="${cy}" r="21" fill="none" ${LINE}/>${txt(cx, cy, x, 19)}</g>`; }).join(""), "Jumbled numbers")); }),
      T("trace", (r) => {
        const x = [32, 90, 148, 206], mid = shuffle(r, [0, 1, 2, 3]), end = shuffle(r, [0, 1, 2, 3]), s = rint(r, 0, 3), order = shuffle(r, [0, 1, 2, 3]);
        const path = (i) => `M${x[i]} 34 C${x[i]} 66 ${x[mid[i]]} 52 ${x[mid[i]]} 84 S${x[end[i]]} 102 ${x[end[i]]} 136`;
        return withFig(Q("Follow the string down from the star. Which number does it lead to?", String(end[s] + 1), `The star's string ends at number ${end[s] + 1}.`, ["1", "2", "3", "4"]), F(238, 166, order.map((i) => `<path d="${path(i)}" fill="none" stroke="${BG}" stroke-width="9"/><path d="${path(i)}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>`).join("") + x.map((p, i) => (i === s ? SHAPES.star(p, 20, 12, C3) : `<circle cx="${p}" cy="22" r="9" fill="${BG}" ${LINE}/>`) + txt(p, 152, i + 1, 19)).join(""), "Four tangled strings from the top to the numbers 1 to 4"));
      }),
      T("clock", (r) => { const m = 60 * rint(r, 1, 12) + pick(r, [0, 15, 30, 45, 20, 40, 10, 50]); const right = t12(m), min = m % 60, hr = Math.floor(m / 60) % 12; return withFig(Q("What time does this clock show?", right, `The short hand shows the hour and the long hand shows the minutes: ${right}.`, withDecoys(r, right, [t12(m + 60), t12((min / 5) * 60 + hr * 5), t12(m + 30), t12(m - 60), t12(m + 180)])), F(180, 150, clock(90, 75, 68, m), "A clock face")); }),
      L("units", [
        ["Which of these is the longest?", "1 kilometre", "A kilometre is 1,000 metres.", ["1 metre", "90 centimetres", "500 millimetres"]],
        ["Which of these is the shortest time?", "90 seconds", "90 seconds is a minute and a half.", ["2 minutes", "Half an hour", "1 hour"]],
        ["Which of these is about as tall as a door?", "2 metres", "Most doors are about 2 metres tall.", ["20 centimetres", "20 metres", "2 kilometres"]],
        ["Which of these could be the weight of an apple?", "100 grams", "An apple weighs about 100 grams.", ["1 gram", "10 kilograms", "100 kilograms"]],
        ["Which of these is the heaviest?", "2 kilograms", "2 kilograms is 2,000 grams.", ["1,500 grams", "900 grams", "Half a kilogram"]],
        ["Which of these is the most money?", "£1.01", "£1.01 is 101 pence.", ["99p", "100p", "Nine 10p coins"]],
        ["Roughly how long does it take to boil an egg?", "6 minutes", "A boiled egg takes a few minutes.", ["6 seconds", "6 hours", "6 days"]],
        ["Which of these holds the most water?", "A bath", "A bath holds well over 100 litres.", ["A bucket", "A kettle", "A mug"]],
        ["Which of these is the earliest?", "Quarter past six in the morning", "6:15 am comes before the others.", ["Ten to seven in the morning", "Midday", "Five in the afternoon"]],
        ["Which weighs more: a kilogram of bricks or a kilogram of feathers?", "They weigh the same", "A kilogram is a kilogram, whatever it's made of.", ["The bricks", "The feathers"]],
      ]),
      T("stack", (r) => {
        // Cards in a fan, each put down next to the ones already there, so the first one is always clear to see.
        const n = 5, start = rint(r, 0, n - 1), ord = [start]; let lo = start, hi = start;
        while (ord.length < n) { const left = lo > 0 && (hi === n - 1 || r() < 0.5); ord.push(left ? --lo : ++hi); }
        const names = shuffle(r, ["A", "B", "C", "D", "E"]), cols = shuffle(r, ["#e9785f", "#4fb7a8", "#e6b84a", "#7f8fe0", "#c98bd1"]);
        return withFig(Q("These cards were put down one at a time. Which one was put down first?", names[start], `Card ${names[start]} is underneath the others.`, ["A", "B", "C", "D", "E"]), F(260, 150, ord.map((i) => `<g transform="rotate(${-56 + i * 28} 130 150)"><rect x="104" y="24" width="52" height="96" rx="7" fill="${cols[i]}" stroke="#2a2733" stroke-width="2.5"/><text x="130" y="42" font-size="20" font-weight="900" text-anchor="middle" dominant-baseline="central" fill="#1c1a24">${names[i]}</text></g>`).join(""), "Five overlapping cards"));
      }),
      T("pattern", (r) => { const step = pick(r, [90, -90, 45, -45]), s = 45 * rint(r, 0, 7); const arrow = (cx, cy, d, k = 1) => `<g transform="rotate(${d} ${cx} ${cy})"><path d="M${cx} ${cy + 20 * k} V${cy - 18 * k} M${cx - 11 * k} ${cy - 7 * k} L${cx} ${cy - 20 * k} L${cx + 11 * k} ${cy - 7 * k}" fill="none" stroke="${C1}" stroke-width="${5 * k}" stroke-linecap="round" stroke-linejoin="round"/></g>`; const ans = s + 4 * step; return picQ(r, "Which arrow comes next?", PIC(arrow(40, 40, ans, 1.3), "An arrow"), [ans + 90, ans + 180, ans + 270].map((d) => PIC(arrow(40, 40, d, 1.3), "An arrow")), `The arrow turns ${Math.abs(step) === 90 ? "a quarter" : "an eighth"} of a turn ${step > 0 ? "clockwise" : "anticlockwise"} each time, so it's {X}.`, F(300, 62, [0, 1, 2, 3].map((i) => box(4 + i * 59, 4, 54, arrow(31 + i * 59, 31, s + i * step, 0.85))).join("") + box(240, 4, 54, txt(267, 32, "?", 26)), "Four arrows, each turned a little further")); }),
    ],
    // ---------- 80% ----------
    [
      T("words", (r) => { const w = pick(r, HIDE), n = hidden(w); return Q("Which of these words has a number hidden inside it?", w, `${w.replace(n, n.toUpperCase())} has ${n} in it.`, withDecoys(r, w, shuffle(r, PLAIN))); }),
      T("money", (r) => { const V = [[1, "1p"], [2, "2p"], [5, "5p"], [10, "10p"], [20, "20p"], [50, "50p"]]; let o; do { o = shuffle(r, V).slice(0, 4).map(([v, s]) => { const k = Math.max(2, Math.round(rint(r, 70, 190) / v)); return [v * k, `${fmt(k)} × ${s}`]; }).sort((a, b) => b[0] - a[0]); } while (o[0][0] - o[1][0] < 10); return Q("Which of these is worth the most?", o[0][1], `In pence: ${o.map(([t, s]) => `${s} = ${t}p`).join(", ")}.`, shuffle(r, o.map((x) => x[1]))); }),
      T("balance", (r) => { const [a, b] = pick(r, [["🍎", "🍓"], ["🍍", "🍋"], ["🥥", "🥝"], ["🍉", "🍊"], ["🎃", "🥕"]]); const k = rint(r, 3, 6), n = rint(r, 3, 5); return Q(`One ${a} weighs the same as ${k} ${b}. How many ${b} weigh the same as ${n} ${a}?`, k * n, `${n} lots of ${k}: ${n} × ${k} = ${k * n}.`); }),
      T("pattern", (r) => { const c = pick(r, [["circle", "square", "triangle"], ["circle", "circle", "star"], ["square", "star", "star"], ["triangle", "circle", "square", "star"], ["star", "square", "square", "circle"]]), n = rint(r, 10, 15), show = 7, ans = c[(n - 1) % c.length]; return withFig(Q(`The pattern carries on in the same way. What will the ${ordinal(n)} shape be?`, `A ${ans}`, `The pattern repeats every ${c.length} shapes, and ${n} is ${Math.floor((n - 1) / c.length)} full turns plus ${((n - 1) % c.length) + 1}: a ${ans}.`, SH.map((s) => `A ${s}`)), F(300, 46, [...Array(show)].map((_, i) => SHAPES[c[i % c.length]](22 + i * 39, 23, 13, [C1, C3, C2, "none"][SH.indexOf(c[i % c.length])])).join("") + txt(289, 26, "…", 20), "A row of shapes")); }),
      T("frac", (r) => { const [w, h] = pick(r, [[4, 2], [4, 3], [5, 2], [3, 3], [6, 2]]), n = w * h; let k; do k = rint(r, 2, n - 1); while (gcd(k, n) === 1 && n !== 9 && r() < 0.7 || 2 * k === n); const on = new Set(shuffle(r, [...Array(n)].map((_, i) => i)).slice(0, k)), right = frac(k, n); const ds = [frac(n - k, n), frac(k + 1, n), frac(k - 1, n), frac(k + 2, n), frac(Math.max(1, k - 2), n)].filter((d) => !/^(\d+)\/\1$|^0|\/1$/.test(d)); return withFig(Q("What fraction of this is coloured in?", right, `${k} of the ${n} squares are coloured: ${k}/${n}${frac(k, n) !== `${k}/${n}` ? ` = ${right}` : ""}.`, withDecoys(r, right, ds)), F(w * 34 + 6, h * 34 + 6, [...Array(n)].map((_, i) => `<rect x="${3 + (i % w) * 34}" y="${3 + Math.floor(i / w) * 34}" width="34" height="34" fill="${on.has(i) ? C1 : "none"}" ${LINE}/>`).join(""), "A grid with some squares coloured in")); }),
      T("spot", (r) => { const s = pick(r, SH), n = rint(r, 5, 8), others = SH.filter((x) => x !== s), all = shuffle(r, [...Array(18)].map((_, i) => (i < n ? s : others[i % 3]))); return withFig(Q(`How many ${s}s are there?`, n, `There are ${n} ${s}s.`), F(276, 144, all.map((x, i) => { const cx = 26 + (i % 6) * 45 + rint(r, -5, 5), cy = 26 + Math.floor(i / 6) * 46 + rint(r, -5, 5); return `<g transform="rotate(${rint(r, 0, 40)} ${cx} ${cy})">${SHAPES[x](cx, cy, 11, [C1, C3, C2, "none"][rint(r, 0, 3)])}</g>`; }).join(""), "A jumble of circles, squares, triangles and stars")); }),
      T("dice", (r) => { const vs = [rint(r, 1, 6), rint(r, 1, 6), rint(r, 1, 6)], t = vs.reduce((a, b) => a + b, 0); if (r() < 0.5) return withFig(Q("How many spots are there on these three dice?", t, `${vs.join(" + ")} = ${t}.`), F(210, 66, vs.map((v, i) => die(8 + i * 70, 6, 54, v)).join(""), "Three dice")); const b = 7 - vs[0]; return withFig(Q("Opposite faces of a dice always add up to 7. What number is on the bottom of this one?", b, `7 − ${vs[0]} = ${b}.`), F(110, 66, die(28, 6, 54, vs[0]), "The top of a dice")); }),
      T("queue", (r) => { const a = rint(r, 3, 9), b = rint(r, 2, 8); return Q(`You're in a queue. There are ${a} people in front of you and ${b} behind you. How many people are in the queue?`, a + b + 1, `${a} + ${b} = ${a + b}, and don't forget yourself: ${a + b + 1}.`); }),
    ],
    // ---------- 70% ----------
    [
      T("turn", (r) => { let d = rint(r, 0, 3); const s = d, M = [["right", 1], ["left", -1], ["right round (half a turn)", 2]]; const mv = [pick(r, M), pick(r, M.slice(0, 2)), pick(r, M)]; mv.forEach((m) => { d = (d + m[1] + 4) % 4; }); let p = s; const way = mv.map((m) => DIRS[(p = (p + m[1] + 4) % 4)]).join(", then "); return Q(`You face ${DIRS[s].toLowerCase()}. You turn ${mv[0][0]}, then ${mv[1][0]}, then ${mv[2][0]}. Which way are you facing now?`, DIRS[d], `You go ${way}.`, DIRS.slice()); }),
      T("words", (r, k = 0) => { const w = ["CAB", "BED", "BAG", "FACE", "EGG", "HIDE", "BEAD", "CAGE", "DICE", "ICE", "BADGE", "FED", "JAB", "CAFE"][(k * 5) % 14]; const t = [...w].reduce((s, c) => s + apos(c), 0); return Q(`If A = 1, B = 2, C = 3 and so on, what do the letters of ${w} add up to?`, t, `${[...w].map((c) => `${c} = ${apos(c)}`).join(", ")}: ${t}.`); }),
      T("spin", (r) => { const right = pick(r, ["69", "96", "609", "906", "986", "689"]); const bad = shuffle(r, ["66", "99", "89", "68", "606", "909", "668", "899", "908", "806"]); return Q("Which of these numbers looks the same when you turn the page upside down?", right, `Upside down, a 6 becomes a 9 and a 9 becomes a 6, and the order flips too: ${right} stays ${right}.`, withDecoys(r, right, bad)); }),
      T("pattern", (r) => { const sh = shuffle(r, SH).slice(0, 3), byRow = r() < 0.5, fill = pick(r, [C1, C3]); const at2 = (i) => ({ shape: sh[byRow ? Math.floor(i / 3) : i % 3], n: (byRow ? i % 3 : Math.floor(i / 3)) + 1, fill }); const good = at2(8); const draw = (o) => PIC(cell(40, 40, o), "One picture"); return picQ(r, "Which picture finishes the pattern?", draw(good), [{ ...good, n: 2 }, { ...good, shape: sh[0] }, { ...good, shape: sh[1], n: 1 }].map(draw), `Each ${byRow ? "row" : "column"} has its own shape, and there's one more each time: three ${good.shape}s, which is {X}.`, matrix([...Array(9)].map((_, i) => (i === 8 ? null : (x, y) => cell(x, y, at2(i)))))); }),
      T("anagram", (r, k = 0) => { const n = [3, 7, 8, 11, 12, 20, 60, 40, 50, 80, 90, 30][(k * 5) % 12], w = name(n).toUpperCase(); let s; do s = shuffle(r, [...w]).join(""); while (s === w || s[0] === w[0]); return Q(`These letters spell a number: ${[...s].join(" ")}. Which number?`, n, `They spell ${w}.`); }),
      T("prob", (r) => { const Fs = [[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [2, 5], [3, 5], [3, 8], [5, 8], [1, 6], [5, 6]]; let o; do o = shuffle(r, Fs).slice(0, 4).sort((a, b) => b[0] / b[1] - a[0] / a[1]); while (o[0][0] / o[0][1] - o[1][0] / o[1][1] < 0.09); const pie = ([k, n]) => PIC([...Array(n)].map((_, i) => { const a = at(40, 40, 34, (i * 360) / n), b = at(40, 40, 34, ((i + 1) * 360) / n); return `<path d="M40 40 L${a.join(" ")} A34 34 0 0 1 ${b.join(" ")} Z" fill="${i < k ? C2 : "none"}" ${LINE}/>`; }).join("") + '<circle cx="40" cy="40" r="4" fill="currentColor"/>', "A spinner"); return picQ(r, "Which spinner is the most likely to land on a coloured part?", pie(o[0]), o.slice(1).map(pie), `${o[0][0]} of its ${o[0][1]} parts are coloured (${Math.round((100 * o[0][0]) / o[0][1])}%), more than any other: {X}.`); }),
      T("route", (r) => {
        const n = 5; let s, path, end, d0; const V = [[0, -1], [1, 0], [0, 1], [-1, 0]], W = ["up", "right", "down", "left"];
        do { s = [rint(r, 0, 4), rint(r, 0, 4)]; d0 = rint(r, 0, 3); path = [[rint(r, 1, 3), 0], [rint(r, 1, 3), pick(r, [1, 3])], [rint(r, 1, 2), pick(r, [1, 3])]]; let p = s, d = d0; end = [s]; path.forEach(([k, t]) => { d = (d + t) % 4; for (let i = 0; i < k; i++) { p = [p[0] + V[d][0], p[1] + V[d][1]]; end.push(p); } }); } while (end.some(([a, b]) => a < 0 || b < 0 || a >= n || b >= n) || new Set(end.map(String)).size !== end.length);
        const e = end[end.length - 1], used = new Set([String(s), String(e)]), spots = [e]; let g = 0;
        while (spots.length < 4 && g++ < 200) { const c = [rint(r, 0, 4), rint(r, 0, 4)]; if (!used.has(String(c))) { used.add(String(c)); spots.push(c); } }
        const lab = shuffle(r, LET), t = (x) => (x === 1 ? "right" : "left");
        return withFig(Q(`Start on the star, facing ${W[d0]}. Go forward ${path[0][0]}, turn ${t(path[1][1])}, go forward ${path[1][0]}, turn ${t(path[2][1])}, go forward ${path[2][0]}. Which letter are you on?`, lab[0], `You end up on ${lab[0]}.`, LET.slice()), F(196, 196, [...Array(25)].map((_, i) => `<rect x="${3 + (i % 5) * 38}" y="${3 + Math.floor(i / 5) * 38}" width="38" height="38" fill="none" ${LINE} opacity=".55"/>`).join("") + SHAPES.star(22 + s[0] * 38, 22 + s[1] * 38, 11, C3) + spots.map((c, i) => txt(22 + c[0] * 38, 23 + c[1] * 38, lab[i], 20)).join(""), "A five by five grid with a star and four letters"));
      }),
      T("seq", (r) => { const [s, k, w] = pick(r, [[rint(r, 1, 7), 2, "doubles"], [rint(r, 1, 4), 3, "is three times the one before"], [16 * rint(r, 2, 9), 0.5, "halves"]]); const t = [0, 1, 2, 3, 4].map((i) => s * k ** i); return Q(`What comes next? ${t.slice(0, 4).join(", ")}, …`, t[4], `Each number ${w}: ${t[4]}.`); }),
    ],
    // ---------- 60% ----------
    [
      L("letters", [LETSEQ("ACEG", "I", "Every other letter of the alphabet: A, C, E, G, I.", "HJK"), LETSEQ("ZXVT", "R", "Every other letter, going backwards: Z, X, V, T, R.", "SQU"), LETSEQ("AEIO", "U", "They're the vowels.", "PYS"), LETSEQ("MTWTF", "S", "They're the days of the week: Monday, Tuesday … Saturday.", "TWM"), LETSEQ("JFMAM", "J", "They're the months: January, February … June.", "ASO"), LETSEQ("ROYGB", "I", "They're the colours of the rainbow: red, orange, yellow, green, blue, indigo.", "PVW"), LETSEQ("BDFH", "J", "Every other letter: B, D, F, H, J.", "IKL")]),
      T("words", (r) => { const g = pick(r, CODE), w = pick(r, g); return Q(`If CAT is 3-1-20, what word is ${[...w].map(apos).join("-")}?`, w, `Each number is a letter's place in the alphabet: ${[...w].map((c) => `${apos(c)} = ${c}`).join(", ")}.`, shuffle(r, g)); }),
      L("trick", [
        (r) => { const p = pick(r, [2, 3, 4]); return Q(`You're running a race and you overtake the person in ${PLACE[p - 1]} place. What place are you in now?`, PLACE[p - 1][0].toUpperCase() + PLACE[p - 1].slice(1), `You take the place of the person you passed, so you're ${PLACE[p - 1]}.`, PLACE.slice(0, 4).map((x) => x[0].toUpperCase() + x.slice(1))); },
        (r) => { const n = rint(r, 13, 29), k = rint(r, 5, 11); return Q(`A farmer has ${n} sheep. All but ${k} run away. How many are left?`, k, `“All but ${k}” means ${k} stayed.`); },
        (r) => { const n = rint(r, 5, 9), k = rint(r, 2, 4); return Q(`There are ${n} apples on a table and you take away ${k}. How many apples do you have?`, k, `You have the ${k} you took.`); },
        (r) => { const n = rint(r, 3, 9); return Q(`A clock on a wall is running exactly ${n} minutes fast and shows 12:00. How many minutes is it until the real time is 12:00?`, n, `The real time is ${n} minutes behind the clock, so there are ${n} minutes to go.`); },
      ]),
      T("pyramid", (r) => { const a = rint(r, 2, 12), b = rint(r, 2, 12), c = rint(r, 2, 12), d = rint(r, 1, 9); const rows = [[a + 3 * b + 3 * c + d], [a + 2 * b + c, b + 2 * c + d], [a + b, b + c, c + d], [a, b, c, d]]; return withFig(Q("Each brick is the sum of the two bricks under it. What number goes at the top?", rows[0][0], `Work up a row at a time: ${rows[2].join(", ")}, then ${rows[1].join(", ")}, then ${rows[0][0]}.`), F(248, 140, rows.map((row, i) => row.map((v, j) => { const x = 4 + (3 - i) * 30 + j * 60, y = 4 + i * 33; return `<rect x="${x}" y="${y}" width="60" height="33" fill="${i ? BG : C3}" fill-opacity="${i ? 1 : 0.35}" ${LINE}/>${i === 3 || i === 0 ? txt(x + 30, y + 17, i ? v : "?", 17) : ""}`; }).join("")).join(""), "A wall of bricks, four at the bottom and one at the top")); }),
      T("gears", (r) => { const n = rint(r, 5, 8), rad = 18, ans = Math.ceil(n / 2); const gear = (cx, cy, k) => `<g>${[...Array(10)].map((_, i) => { const p = at(cx, cy, rad + 2, i * 36 + (k % 2 ? 18 : 0)); return `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${k ? "currentColor" : C3}"/>`; }).join("")}<circle cx="${cx}" cy="${cy}" r="${rad - 1}" fill="${BG}" stroke="${k ? "currentColor" : C3}" stroke-width="4"/><circle cx="${cx}" cy="${cy}" r="3" fill="currentColor"/></g>`; const step = 40; return withFig(Q(`These ${n} gears are joined in a line. The gold one on the left turns clockwise. How many of the ${n} turn clockwise?`, ans, `Each gear turns the opposite way to its neighbour, so every other one goes clockwise: ${ans} of them.`), F(n * step + 14, 62, [...Array(n)].map((_, i) => gear(27 + i * step, 31, i)).join(""), "A row of gears")); }),
      T("stack", (r) => {
        const n = pick(r, [2, 3, 3]), h = [...Array(n)].map(() => Array(3).fill(0)); let t;
        do { for (let x = 0; x < n; x++) for (let y = 0; y < 3; y++) { const cap = Math.min(x ? h[x - 1][y] : 3, y ? h[x][y - 1] : 3); h[x][y] = x + y === 0 ? 3 : Math.max(0, cap - rint(r, 0, 1)); } t = h.flat().reduce((a, b) => a + b, 0); } while (t < 8 || t > 6 * n || h.flat().every((v) => v === h[0][0]));
        const u = 22, P = (x, y, z) => [f1(120 + (x - y) * u * 0.866), f1(84 + (x + y) * u * 0.5 - z * u)];
        const pg = (ps, f) => `<polygon points="${ps.map((p) => p.join(",")).join(" ")}" fill="${f}" stroke="#2a2733" stroke-width="2" stroke-linejoin="round"/>`; let s = "";
        for (let x = 0; x < n; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < h[x][y]; z++) s += pg([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], "#3f9488") + pg([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], "#54b5a6") + pg([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], "#8fe0d3");
        return withFig(Q("How many small cubes are in this stack? (Nothing's floating: there's a cube under every cube.)", t, `Counting the columns from the back: ${h.flat().filter(Boolean).join(" + ")} = ${t}.`), F(240, 156, s, "A stack of cubes"));
      }),
      T("bars", (r) => { const n = rint(r, 13, 98), t = [...String(n)].reduce((s, c) => s + BARS[+c], 0); return withFig(Q(`Each digit on this display is made of bars that light up. How many bars light up to show ${n}?`, t, `${[...String(n)].map((c) => `${c} uses ${BARS[+c]}`).join(" and ")}: ${t} bars.`), F(372, 56, [...Array(10)].map((_, i) => digit(7 + i * 37, 7, i)).join(""), "The digits 0 to 9 made of bars")); }),
      L("seq", [NUMSEQ("1, 3, 6, 10, 15", 21, "Add 2, then 3, 4, 5, then 6: 15 + 6 = 21."), NUMSEQ("100, 99, 97, 94, 90", 85, "Take away 1, then 2, 3, 4, then 5: 90 − 5 = 85."), NUMSEQ("2, 3, 5, 8, 12", 17, "Add 1, then 2, 3, 4, then 5: 12 + 5 = 17."), NUMSEQ("1, 10, 3, 9, 5, 8, 7", 7, "Two patterns take turns: 1, 3, 5, 7 and 10, 9, 8, so 7 comes next."), NUMSEQ("5, 10, 9, 18, 17", 34, "Double, then take away 1, over and over: 17 × 2 = 34.")]),
    ],
    // ---------- 50% ----------
    [
      T("logic", (r) => race(r, 4)),
      L("spin", [["TOOT", "mirror"], ["SWIMS", "turn"], ["OTTO", "mirror"], ["NOON", "turn"], ["MUM", "mirror"], ["SOS", "turn"], ["WOW", "mirror"], ["SIS", "turn"]].map(([w, kind]) => (r) => (kind === "mirror" ? Q("Written in capitals, which of these words looks exactly the same in a mirror?", w, `Every letter of ${w} is the same on its left and right, and the word reads the same backwards.`, withDecoys(r, w, shuffle(r, ["DAD", "POP", "LEVEL", "NOON", "BOB", "RADAR"]))) : Q("Written in capitals, which of these words looks exactly the same when you turn the page upside down?", w, `Turn ${w} upside down and you can still read ${w}.`, withDecoys(r, w, shuffle(r, ["MUM", "DAD", "LEVEL", "TOOT", "BOB", "WOW"])))))),
      T("spot", (r) => { const m = pick(r, [2, 3, 4]), t = ((m + 1) * (m + 2)) / 2; const xs = [...Array(m + 2)].map((_, i) => 20 + (200 * i) / (m + 1)); return withFig(Q("How many triangles of any size are there in this picture?", t, `There are ${m + 1} thin ones side by side, and any run of neighbours makes a bigger one: ${[...Array(m + 1)].map((_, i) => m + 1 - i).join(" + ")} = ${t}.`), F(240, 140, `<path d="M20 126 H220 ${xs.map((x) => `M120 14 L${f1(x)} 126`).join(" ")}" fill="none" ${LINE}/>`, "A big triangle cut up by lines from its top")); }),
      T("houses", (r) => { const n = rint(r, 9, 25); return r() < 0.5 ? Q(`One side of a street has only odd house numbers: 1, 3, 5 and so on. What number is the ${ordinal(n)} house?`, 2 * n - 1, `Double ${n} and take away 1: ${2 * n - 1}.`) : Q(`One side of a street has only odd house numbers, starting at 1. The last house is number ${2 * n - 1}. How many houses are there on that side?`, n, `Add 1 and halve it: ${2 * n} ÷ 2 = ${n}.`); }),
      T("fold", (r) => { const k = pick(r, [2, 3, 4]); return Q(`You fold a piece of paper in half ${["", "", "twice", "three times", "four times"][k]}, then punch one hole through all the layers. How many holes are there when you open it out?`, 2 ** k, `Each fold doubles the layers: ${[...Array(k)].map((_, i) => 2 ** (i + 1)).join(", ")}. So there are ${2 ** k} holes.`); }),
      T("calendar", (r) => { const W = [["The day before yesterday", -2], ["Yesterday", -1], ["Tomorrow", 1], ["The day after tomorrow", 2]]; let a, b; do { a = pick(r, W); b = pick(r, W); } while (a === b || a[1] * b[1] > 0); const t = rint(r, 0, 6), d = (k) => DAYS[(t + k + 7) % 7]; return Q(`${a[0]} ${a[1] < 0 ? "was" : "is"} ${d(a[1])}. What day ${b[1] < 0 ? "was it" : "is it"} ${b[0].toLowerCase()}?`, d(b[1]), `Today is ${d(0)}, so ${b[0].toLowerCase()} ${b[1] < 0 ? "was" : "is"} ${d(b[1])}.`, DAYS.slice()); }),
      T("area", (r) => {
        const n = 4, st = shuffle(r, [...Array(16)].map((_, i) => i)), full = rint(r, 2, 5), half = 2 * rint(r, 1, 3), k = full + half / 2, right = frac(k, 16);
        const kind = {}; st.slice(0, full).forEach((i) => { kind[i] = 1; }); st.slice(full, full + half).forEach((i) => { kind[i] = 2 + rint(r, 0, 3); });
        const sq = (i) => { const x = 3 + (i % n) * 36, y = 3 + Math.floor(i / n) * 36, c = [[x, y], [x + 36, y], [x + 36, y + 36], [x, y + 36]], q = kind[i]; return `<rect x="${x}" y="${y}" width="36" height="36" fill="${q === 1 ? C1 : "none"}" ${LINE}/>` + (q > 1 ? `<polygon points="${c.filter((_, j) => j !== q - 2).map((p) => p.join(",")).join(" ")}" fill="${C1}" ${LINE}/>` : ""); };
        return withFig(Q("What fraction of the big square is coloured in?", right, `${full} whole squares and ${half} halves make ${k} squares out of 16: ${k}/16${right !== `${k}/16` ? ` = ${right}` : ""}.`, withDecoys(r, right, [frac(full + half, 16), frac(k + 1, 16), frac(k - 1, 16), frac(k + 2, 16), frac(full, 16)])), F(150, 150, [...Array(16)].map((_, i) => sq(i)).join(""), "A four by four square, partly coloured"));
      }),
      T("words", (r, k = 0) => { const c = ["G", "V", "X", "L", "W", "H", "U", "Y"][(k * 3) % 8]; let n = 1; while (!name(n).toUpperCase().includes(c)) n++; return Q(`You count up from one. What's the first number that has the letter ${c} in its name?`, n, `It's ${name(n)}: none of the numbers before it has ${/[HLX]/.test(c) ? "an" : "a"} ${c}.`); }),
      T("ditloid", (r, k = 0) => {
        const D = [["D in a W", 7, "days in a week"], ["L of the A", 26, "letters of the alphabet"], ["M in a Y", 12, "months in a year"], ["S in a M", 60, "seconds in a minute"], ["C in a M", 100, "centimetres in a metre"], ["Y in a C", 100, "years in a century"], ["D of C", 12, "days of Christmas"], ["L on a S", 8, "legs on a spider"], ["C in a P (without the J)", 52, "cards in a pack (without the jokers)"], ["P in a F T", 11, "players in a football team"], ["S on a C B", 64, "squares on a chess board"], ["D in a L Y", 366, "days in a leap year"], ["Y in a D", 10, "years in a decade"], ["H in a D", 24, "hours in a day"], ["O R", 5, "Olympic rings"]];
        const [s, n, w] = D[(k * 4) % D.length]; return Q(`What number is missing? “? ${s}”. (So “4 S in the Y” would be 4 seasons in the year.)`, n, `${n} ${w}.`);
      }),
    ],
    // ---------- 40% ----------
    [
      T("turn", (r) => { const cs = pick(r, HANDED.easy.concat(HANDED.hard.slice(0, 2))), m = flip(cs), a = shuffle(r, [0, 1, 2, 3]).slice(0, 3); return picQ(r, "Which of these is the same shape, turned round but not flipped over?", poly(turn(cs, rint(r, 1, 3))), a.map((k) => poly(turn(m, k))), "Turn the shape and it lands on {X}. The other three are its mirror image.", poly(norm(cs), C3)); }),
      T("spin", (r) => { const M = { 0: 0, 1: 1, 2: 2, 5: 5, 6: 9, 8: 8, 9: 6 }; let n, u; do { n = String(rint(r, 201, 989)); u = [...n].reverse().map((c) => M[c]).join(""); } while (/[347]/.test(n) || /0$/.test(n) || u === n || !/[69]/.test(n)); return withFig(Q("This display is upside down. What number is it really showing?", +n, `Turn it the right way up and it says ${n}.`), F(150, 66, `<rect x="3" y="3" width="144" height="60" rx="8" fill="${BG}" ${LINE}/><g transform="rotate(180 75 33)">${[...n].map((c, i) => digit(25 + i * 38, 12, +c)).join("")}</g>`, "An upside-down display")); }),
      T("pages", (r) => { const a = 2 * rint(r, 9, 90); return Q(`You open a book. The two page numbers you can see add up to ${2 * a + 1}. What's the number of the left-hand page?`, a, `They're next to each other, so take off 1 and halve it: ${2 * a} ÷ 2 = ${a}, with ${a + 1} on the right.`); }),
      T("code", (r) => { const k = pick(r, [1, 2, 3, -1]), g = pick(r, CODE), w = pick(r, g), eg = pick(r, ["SUN", "HAT", "KEY", "MAP"]); return Q(`In a code, ${eg} is written ${shift(eg, k)}. What word is written ${shift(w, k)}?`, w, `Every letter has moved ${Math.abs(k)} place${Math.abs(k) > 1 ? "s" : ""} ${k > 0 ? "on" : "back"} in the alphabet, so move ${shift(w, k)} the other way: ${w}.`, shuffle(r, g)); }),
      T("square", (r) => {
        const base = [[2, 7, 6], [9, 5, 1], [4, 3, 8]], k = rint(r, 1, 3), add = rint(r, 0, 9); let g = base.map((row) => row.map((v) => v * k + add)).flat(); for (let i = rint(r, 0, 3); i > 0; i--) g = [6, 3, 0, 7, 4, 1, 8, 5, 2].map((j) => g[j]);
        const LN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], tot = 3 * g[4]; let hide, full, via;
        do { hide = shuffle(r, [...Array(9)].map((_, i) => i)).slice(0, 4); full = LN.find((l) => l.every((i) => !hide.includes(i))); via = LN.find((l) => l.includes(hide[0]) && l.every((i) => i === hide[0] || !hide.includes(i))); } while (!full || !via);
        return withFig(Q("In this magic square every row, column and diagonal adds up to the same total. What number is hiding under the question mark?", g[hide[0]], `${full.map((i) => g[i]).join(" + ")} = ${tot}, so the missing number is ${tot} − ${via.filter((i) => i !== hide[0]).map((i) => g[i]).join(" − ")} = ${g[hide[0]]}.`), F(150, 150, g.map((v, i) => { const x = 3 + (i % 3) * 48, y = 3 + Math.floor(i / 3) * 48; return `<rect x="${x}" y="${y}" width="48" height="48" fill="${i === hide[0] ? C3 : BG}" fill-opacity="${i === hide[0] ? 0.35 : 1}" ${LINE}/>${i === hide[0] ? txt(x + 24, y + 25, "?", 24) : hide.includes(i) ? "" : txt(x + 24, y + 25, v, 19)}`; }).join(""), "A magic square with some numbers missing"));
      }),
      T("fence", (r) => { const a = pick(r, [3, 4, 5]), b = rint(r, a + 3, 12), s = pick(r, [6, 8, 10, 12, 15]); return Q(`It takes ${s * (a - 1)} seconds to walk up from the 1st floor to the ${ordinal(a)} floor. At the same speed, how many seconds does it take to get from the 1st floor to the ${ordinal(b)} floor?`, s * (b - 1), `1st to ${ordinal(a)} is ${a - 1} flights, so a flight takes ${s} seconds. 1st to ${ordinal(b)} is ${b - 1} flights: ${b - 1} × ${s} = ${s * (b - 1)}.`); }),
      T("route", (r) => {
        const P = { S: [22, 75], a: [100, 24], b: [100, 126], c: [190, 24], d: [190, 126], F: [268, 75] }, E = [["S", "a"], ["S", "b"], ["a", "b"], ["a", "c"], ["b", "d"], ["a", "d"], ["c", "d"], ["c", "F"], ["d", "F"]]; let w, best, ways;
        const all = (w2) => { const out = []; const go = (n, seen, t) => { if (n === "F") { out.push([t, seen]); return; } E.forEach(([x, y], i) => { const o = x === n ? y : y === n ? x : null; if (o && !seen.includes(o)) go(o, [...seen, o], t + w2[i]); }); }; go("S", ["S"], 0); return out.sort((x, y) => x[0] - y[0]); };
        do { w = E.map(() => rint(r, 2, 9)); ways = all(w); best = ways[0]; } while (ways[1][0] === best[0] || best[1].length < 5);
        const mid = (x, y) => [f1((P[x][0] + P[y][0]) / 2), f1((P[x][1] + P[y][1]) / 2)];
        return withFig(Q("The numbers are miles. What's the shortest way from Start to Finish, in miles?", best[0], `Take the legs of ${best[1].slice(1).map((n, i) => w[E.findIndex((e) => e.includes(n) && e.includes(best[1][i]))]).join(" + ")} = ${best[0]} miles.`), F(290, 150, E.map(([x, y]) => `<line x1="${P[x][0]}" y1="${P[x][1]}" x2="${P[y][0]}" y2="${P[y][1]}" ${LINE}/>`).join("") + E.map(([x, y], i) => { const m = mid(x, y); return `<circle cx="${m[0]}" cy="${m[1]}" r="11" fill="${BG}"/>${txt(m[0], m[1] + 1, w[i], 15)}`; }).join("") + Object.entries(P).map(([k, p]) => `<circle cx="${p[0]}" cy="${p[1]}" r="${/[SF]/.test(k) ? 15 : 7}" fill="${/[SF]/.test(k) ? C3 : C1}" stroke="#2a2733" stroke-width="2"/>${/[SF]/.test(k) ? `<text x="${p[0]}" y="${p[1] + 1}" font-size="15" font-weight="900" text-anchor="middle" dominant-baseline="central" fill="#22222a">${k}</text>` : ""}`).join(""), "A map of roads from S to F"));
      }),
      T("balance", (r) => {
        let a, b, k, n; do { a = rint(r, 2, 4); b = rint(r, 2, 5); k = rint(r, 2, 4); n = rint(r, 1, 6); } while (a === b || n === a || (n * b * k) % a || gcd(a, b) > 1); const ans = (n * b * k) / a;
        const scale = (x, L1, n1, R1, n2) => `<path d="M${x + 4} 62 H${x + 134} M${x + 69} 62 V84 M${x + 50} 86 H${x + 88}" fill="none" ${LINE}/>` + [...Array(n1)].map((_, i) => L1(x + 16 + i * 14 - (n1 > 3 ? 4 : 0), 50, 6.5, C2)).join("") + [...Array(n2)].map((_, i) => R1(x + 81 + (i % 4) * 14, 50 - Math.floor(i / 4) * 16, 6.5, R1 === SHAPES.circle ? C1 : C3)).join("");
        return withFig(Q(`Both scales balance. How many squares balance ${n === 1 ? "1 triangle" : n + " triangles"}?`, ans, `Each circle is ${k} squares, so ${a} triangles = ${b} circles = ${b * k} squares. ${n === 1 ? "One triangle" : n + " triangles"} = ${ans} squares.`), F(300, 92, scale(2, SHAPES.triangle, a, SHAPES.circle, b) + scale(158, SHAPES.circle, 1, SHAPES.square, k), "Two sets of scales"));
      }),
      L("trick", [
        ["How many months of the year have 28 days?", 12, "All 12 of them do. Most have a few more as well."],
        (r) => { const D = shuffle(r, ["Priya", "Tom", "Zara", "Alfie"])[0]; return Q(`${D}'s mum has five children. Four of them are called Monday, Tuesday, Wednesday and Thursday. What's the fifth one called?`, D, `It's ${D}'s mum, so the fifth child is ${D}.`, shuffle(r, ["Friday", D, "Sunday", "Nobody knows"])); },
        (r) => { const n = pick(r, [10, 20, 30, 40]); return Q(`What is ${n} divided by a half, plus 10?`, 2 * n + 10, `Dividing by a half doubles it: ${2 * n}, plus 10 is ${2 * n + 10}.`); },
        (r) => { const n = rint(r, 3, 8); return Q(`${n} cats can catch ${n} mice in ${n} minutes. How many cats do you need to catch 100 mice in 100 minutes?`, n, `In 100 minutes each cat has time for ${n === 1 ? 100 : `100 ÷ ${n}`} mice, so the same ${n} cats do it.`); },
        ["Two fathers and two sons share three oranges, and each of them gets a whole one. How many people are there?", 3, "A grandfather, his son and his grandson: the man in the middle is both a father and a son."],
      ]),
      L("seq", [NUMSEQ("31, 28, 31, 30, 31", 30, "They're the days in each month: January, February, March … and June has 30."), NUMSEQ("1, 2, 5, 10, 20, 50", 100, "They're the UK coins: after 50p comes £1, which is 100p."), NUMSEQ("2, 3, 5, 7, 11", 13, "They're the prime numbers."), NUMSEQ("1, 8, 27, 64", 125, "They're cubes: 5 × 5 × 5 = 125."), NUMSEQ("1, 3, 7, 15, 31", 63, "Double and add 1: 31 × 2 + 1 = 63.")]),
      L("letters", [LETSEQ("OTTFFSS", "E", "They're the first letters of one, two, three, four, five, six, seven … eight.", "NTF"), LETSEQ("ABDGK", "P", "The jumps get longer: 1, 2, 3, 4, then 5 letters.", "MNQ"), LETSEQ("QWERT", "Y", "It's the top row of a keyboard.", "UAS"), LETSEQ("FSTFF", "S", "First, second, third, fourth, fifth … sixth.", "FTE"), LETSEQ("TFSE", "T", "Two, four, six, eight … ten.", "NSE")]),
    ],
    // ---------- 30% ----------
    [
      T("clock", (r) => { let m; do m = 5 * rint(r, 13, 143); while (m % 360 === 0 || m % 30 === 0); const right = t12(720 - m); return withFig(Q("You see this clock in a mirror. What's the real time?", right, `A mirror swaps left and right. The real clock says ${right}.`, withDecoys(r, right, [t12(m), t12(720 - m + 60), t12(720 - m - 60), t12(m + 360), t12(720 - m + 30)])), F(180, 150, clock(90, 75, 68, 720 - m, true), "A clock seen in a mirror")); }),
      T("net", (r) => { const { nets } = allHexes(), cs = turn(pick(r, nets), rint(r, 0, 3)), nums = shuffle(r, [1, 2, 3, 4, 5, 6]), face = fold(cs), opp = (f) => f.split(",").map((x) => (+x ? -x : 0)).join(), i = rint(r, 0, 5), j = face.findIndex((f) => f === opp(face[i])); return withFig(Q(`Fold this up into a cube. Which number ends up opposite the ${nums[i]}?`, nums[j], `When it's folded, ${nums[i]} and ${nums[j]} are on opposite sides.`), poly(cs, BG, "Six numbered squares that fold into a cube", nums)); }),
      T("digits", (r) => { const P = [[(d) => 11 * d * d, "▢▢ × ▢"], [(d) => (10 * d + 7) * d, "▢7 × ▢"], [(d) => (10 * d + 5) * d, "▢5 × ▢"], [(d) => 111 * d + 11 * d + d, "▢▢▢ + ▢▢ + ▢"], [(d) => (30 + d) * d, "3▢ × ▢"]]; const [fn, s] = pick(r, P), d = rint(r, 3, 9); return Q(`The same digit goes in every box: ${s} = ${fn(d)}. Which digit?`, d, `Put ${d} in every box: ${s.replace(/▢/g, d)} = ${fn(d)}.`); }),
      T("legs", (r) => { const h = rint(r, 8, 20), b = rint(r, 2, h - 3), [a, c, w, la, lc] = pick(r, [["hens", "sheep", "heads", 2, 4], ["bikes", "tricycles", "seats", 2, 3], ["ducks", "goats", "heads", 2, 4]]); const l = h * la + b * (lc - la); return Q(`A ${w === "seats" ? "shop" : "farm"} has only ${a} and ${c}. There are ${h} ${w} and ${l} ${w === "seats" ? "wheels" : "legs"}. How many ${c} are there?`, b, `If they were all ${a} there would be ${h * la}. The other ${l - h * la} come ${lc - la === 1 ? "one" : "two"} at a time from the ${c}: ${b}.`); }),
      T("logic", (r) => race(r, 5)),
      L("time", [
        ["About how long is a million seconds?", "12 days", "1,000,000 ÷ 86,400 seconds in a day is about 11.6 days.", ["12 hours", "12 weeks", "12 years"]],
        ["About how long is a billion (1,000,000,000) seconds?", "32 years", "A million seconds is about 11.6 days, and a thousand times that is about 32 years.", ["32 days", "32 weeks", "320 years"]],
        ["About how long is a million minutes?", "2 years", "1,000,000 minutes is about 694 days.", ["2 weeks", "2 months", "20 years"]],
        ["About how long is a thousand hours?", "6 weeks", "1,000 ÷ 24 is about 42 days.", ["6 days", "6 months", "6 years"]],
        ["About how old are you when you've lived 10,000 days?", "27", "10,000 ÷ 365 is about 27.4 years.", ["17", "37", "47"]],
        ["About how long is a million hours?", "114 years", "1,000,000 ÷ 24 ÷ 365 is about 114 years.", ["14 years", "1,140 years", "11,400 years"]],
      ]),
      L("words", [
        ["Spell out the numbers in English. Which is the only number that has as many letters as its value?", 4, "FOUR has four letters. No other number matches."],
        ["You write out the words ONE to TEN. How many letters do you write in total?", 39, "3 + 3 + 5 + 4 + 4 + 3 + 5 + 5 + 4 + 3 = 39."],
        ["You count up from one. What's the first number with the letter D in its name?", 100, "It's one hundred: none of the numbers before it has a D."],
        ["Which of these uses exactly the same letters as ELEVEN PLUS TWO?", "TWELVE PLUS ONE", "They're anagrams of each other, and both make 13.", ["TEN PLUS THREE", "SEVEN PLUS SIX", "FOUR PLUS NINE"]],
        ["You write out the words ONE to FIVE. How many letters do you write in total?", 19, "3 + 3 + 5 + 4 + 4 = 19."],
      ]),
      T("turn", (r) => { const cs = pick(r, HANDED.hard), ks = shuffle(r, [0, 1, 2, 3]); return picQ(r, "Three of these are the same shape turned round. Which one has been flipped over?", poly(turn(flip(cs), rint(r, 0, 3))), ks.slice(0, 3).map((k) => poly(turn(cs, k))), "You can turn the other three onto each other, but {X} is a mirror image."); }),
      T("pyramid", (r) => { const a = rint(r, 3, 15), b = rint(r, 3, 15), c = rint(r, 3, 15), top = a + 2 * b + c; const cellAt = (x, y, v, q) => `<rect x="${x}" y="${y}" width="64" height="38" fill="${q ? C3 : BG}" fill-opacity="${q ? 0.35 : 1}" ${LINE}/>${v === "" ? "" : txt(x + 32, y + 20, v, 18)}`; return withFig(Q("Each brick is the sum of the two bricks under it. What number goes in the middle at the bottom?", b, `The top is ${a} + ${c} + twice the missing number. ${top} − ${a} − ${c} = ${2 * b}, and half of that is ${b}.`), F(204, 126, cellAt(70, 4, top) + cellAt(38, 42, "") + cellAt(102, 42, "") + cellAt(6, 80, a) + cellAt(70, 80, "?", 1) + cellAt(134, 80, c), "A wall of six bricks")); }),
      T("knock", (r) => { const n = rint(r, 18, 130); return Q(`${n} players enter a knockout tournament: lose once and you're out. How many matches does it take to find the winner?`, n - 1, `Every match knocks out one player, and ${n - 1} players have to go: ${n - 1} matches.`); }),
    ],
    // ---------- 20% ----------
    [
      T("bars", (r) => { const n = rint(r, 5, 11), s = n % 2 ? "7" + "1".repeat((n - 3) / 2) : "1".repeat(n / 2); return withFig(Q(`Each digit is made of bars. What's the biggest number you can show using exactly ${n} bars?`, +s, `More digits always wins, so use the cheap ones: a 1 takes 2 bars${n % 2 ? " and a 7 takes 3, which uses up the odd one and goes at the front" : ""}. That's ${s}.`), F(372, 56, [...Array(10)].map((_, i) => digit(7 + i * 37, 7, i)).join(""), "The digits 0 to 9 made of bars")); }),
      T("net", (r) => { const { nets, not } = allHexes(), g = shuffle(r, nets).slice(0, 3); return picQ(r, "Which of these can't be folded up into a cube?", poly(turn(pick(r, not), rint(r, 0, 3))), g.map((c) => poly(turn(c, rint(r, 0, 3)))), "Two of its squares would land on the same side, so {X} leaves a gap."); }),
      T("sets", (r) => { const both = rint(r, 3, 9), a = both + rint(r, 4, 12), b = both + rint(r, 3, 11), none = rint(r, 1, 6), n = a + b - both + none; const [x, y] = pick(r, [["tea", "coffee"], ["cats", "dogs"], ["football", "tennis"], ["pizza", "pasta"]]); return Q(`In a group of ${n} people, ${a} like ${x}, ${b} like ${y} and ${none} like${none === 1 ? "s" : ""} neither. How many like both?`, both, `${n} − ${none} = ${n - none} like at least one, but ${a} + ${b} = ${a + b}. The extra ${a + b} − ${n - none} = ${both} were counted twice.`); }),
      T("calendar", (r) => { const a = rint(r, 2, 20), t = 4 * a + 16; return withFig(Q(`On a calendar page, you draw a box round four dates, two by two. They add up to ${t}. What's the smallest of the four?`, a, `If the smallest is d, the others are d + 1, d + 7 and d + 8. They add up to 4d + 16 = ${t}, so d = ${a}.`), F(218, 124, [...Array(28)].map((_, i) => { const x = 4 + (i % 7) * 30, y = 4 + Math.floor(i / 7) * 29, on = [9, 10, 16, 17].includes(i); return `<rect x="${x}" y="${y}" width="30" height="29" fill="${on ? C3 : "none"}" fill-opacity=".4" stroke="currentColor" stroke-width="${on ? 3 : 1}"/>${on ? txt(x + 15, y + 15, "?", 16) : ""}`; }).join(""), "A calendar page with a box round four dates")); }),
      T("logic", (r) => {
        const B = ["red", "blue", "green"]; const S = B.flatMap((c, i) => [[i, `“The prize is in the ${c} box.”`, (p) => p === i], [i, `“The prize is not in the ${c} box.”`, (p) => p !== i]]); let st, ok;
        do { st = [0, 1, 2].map(() => pick(r, S)); ok = [0, 1, 2].filter((p) => st.filter((s) => s[2](p)).length === 1); } while (ok.length !== 1 || new Set(st.map((s) => s[1])).size < 3);
        const p = ok[0], who = st.findIndex((s) => s[2](p));
        return Q(`A prize is in one of three boxes. The red box says ${st[0][1]} The blue box says ${st[1][1]} The green box says ${st[2][1]} Only one of the three is telling the truth. Where's the prize?`, `The ${B[p]} box`, `If it's in the ${B[p]} box, only the ${B[who]} box is telling the truth. Either of the other boxes would give the wrong number of true signs.`, B.map((b) => `The ${b} box`));
      }),
      T("pattern", (r) => { const sh = shuffle(r, SH).slice(0, 3), fl = shuffle(r, [C1, C3, "none"]), up = r() < 0.5 ? 1 : 2; const at2 = (i) => { const y = Math.floor(i / 3), x = i % 3; return { shape: sh[(x + y) % 3], n: ((x + up * y) % 3) + 1, fill: fl[y] }; }; const g = at2(8), draw = (o) => PIC(cell(40, 40, o), "One picture"); return picQ(r, "Which picture finishes the pattern?", draw(g), [{ ...g, fill: fl[0] }, { ...g, n: (g.n % 3) + 1 }, { ...g, shape: sh[(sh.indexOf(g.shape) + 1) % 3] }].map(draw), `Every row and column has each shape once and one, two and three of them, and each row has its own colour. That leaves {X}.`, matrix([...Array(9)].map((_, i) => (i === 8 ? null : (x, y) => cell(x, y, at2(i)))))); }),
      L("trick", [
        (r) => { const k = rint(r, 1, 4); return Q(`A brick weighs ${k} kg plus half a brick. How many kilograms does the brick weigh?`, 2 * k, `The other half of the brick must weigh ${k} kg, so the whole brick weighs ${2 * k} kg.`); },
        (r) => { const [m, s] = pick(r, [[52, 25], [41, 14], [63, 36], [74, 47], [62, 26], [51, 15]]); return Q(`A mum is ${m} and her daughter is ${s}: the same digits swapped round. How many years until that happens again?`, 11, `In 11 years they'll be ${m + 11} and ${s + 11}. Both digits go up by one, so they still match.`); },
        (r) => { const [n, seats, t] = pick(r, [[3, 2, 90], [5, 4, 100], [4, 3, 80], [5, 3, 60], [6, 4, 90]]); return Q(`${n} friends share ${seats} seats on ${t === 80 ? "an" : "a"} ${t}-minute bus ride, and take equal turns to sit. How many minutes does each of them sit for?`, (seats * t) / n, `There are ${seats} × ${t} = ${seats * t} minutes of sitting to share, and ${seats * t} ÷ ${n} = ${(seats * t) / n}.`); },
        (r) => { const n = rint(r, 4, 9); return Q(`You make ${n} straight cuts across a closed loop of ribbon, each in a different place. How many pieces do you get?`, n, `The first cut only opens the loop into one long piece. Every cut after that adds one, so ${n} cuts make ${n} pieces.`); },
        ["What's the smallest number of straight cuts that will cut a round cake into 8 equal pieces, without moving any of it?", 3, "Cut it into quarters from above with two cuts, then cut across the middle from the side."],
      ]),
      T("comb", (r) => { const [n, t] = pick(r, [[2, 90], [3, 720], [4, 5040]]); return Q(`A lock has a ${["", "", "two", "three", "four"][n]}-digit code. No digit is used twice, and it can start with 0. How many codes are possible?`, t, `${[10, 9, 8, 7].slice(0, n).join(" × ")} = ${fmt(t)}.`); }),
      T("spot", (r) => { const m = pick(r, [1, 2, 3]), h = pick(r, [1, 2]), one = ((m + 1) * (m + 2)) / 2, t = one * (h + 1); const xs = [...Array(m + 2)].map((_, i) => 20 + (200 * i) / (m + 1)); return withFig(Q("How many triangles of any size are there in this picture?", t, `Every triangle starts at the top corner. There are ${one} ways to choose its two sides and ${h + 1} lines it can stop at: ${one} × ${h + 1} = ${t}.`), F(240, 140, `<path d="M20 126 H220 ${xs.map((x) => `M120 14 L${f1(x)} 126`).join(" ")} ${[...Array(h)].map((_, i) => { const y = 14 + (112 * (i + 1)) / (h + 1), k = (y - 14) / 112; return `M${f1(120 - 100 * k)} ${f1(y)} H${f1(120 + 100 * k)}`; }).join(" ")}" fill="none" ${LINE}/>`, "A big triangle cut up by lines from its top and lines across")); }),
      L("seq", [NUMSEQ("3, 1, 4, 1, 5", 9, "They're the digits of pi: 3.14159…"), NUMSEQ("1, 5, 10, 50, 100, 500", 1000, "They're the values of the Roman numerals I, V, X, L, C, D and M."), NUMSEQ("60, 30, 20, 15, 12", 10, "60 divided by 1, 2, 3, 4, 5, then 6."), NUMSEQ("0, 7, 26, 63, 124", 215, "They're one less than the cubes: 6 × 6 × 6 − 1 = 215."), NUMSEQ("2, 5, 10, 17, 26", 37, "Square numbers plus 1: 6 × 6 + 1 = 37.")]),
      L("grid", [2, 3].flatMap((n) => [[`How many squares of any size can you find on a ${n} × ${n} grid?`, n === 2 ? 5 : 14, n === 2 ? "Four small ones and the big one round them: 5." : "9 small ones, 4 of size 2 × 2 and the big one: 14."], [`A ${n + 1} × ${n + 1} square is made of small squares. How many of them are round the outside edge?`, 4 * n, `${n + 1} × 4 = ${4 * (n + 1)}, but that counts each corner twice: ${4 * (n + 1)} − 4 = ${4 * n}.`]])),
    ],
    // ---------- 10% ----------
    [
      T("logic", (r) => { const n = rint(r, 5, 20); return Q(`A card has ${n} statements on it. The first says “Exactly one statement on this card is false.” The second says “Exactly two are false.” It goes on like that up to the ${ordinal(n)}, “Exactly ${n} are false.” Which statement is true? (Type its number.)`, n - 1, `They all disagree, so at most one is true. They can't all be false, or the last would be true. So one is true and ${n - 1} are false, which is what number ${n - 1} says.`); }),
      T("clock", (r) => { const pal = (t) => { const s = hhmm(t); return s === [...s].reverse().join(""); }; const all = [...Array(1440)].map((_, i) => i).filter(pal), i = rint(r, 0, all.length - 2); return Q(`A 24-hour clock shows ${hhmm(all[i])}, which reads the same backwards. How many minutes until that happens next?`, all[i + 1] - all[i], `The next one is ${hhmm(all[i + 1])}, ${all[i + 1] - all[i]} minutes later.`); }),
      T("dice", (r) => { const n = pick(r, [3, 4]), t = rint(r, 1, 6), ans = 7 * n - t, sides = [1, 2, 3, 4, 5, 6].filter((x) => x !== t && x !== 7 - t); const u = 40, x = 60; return withFig(Q(`${["", "", "", "Three", "Four"][n]} dice are stacked on a table. The top shows ${t}. Opposite faces of a dice add up to 7. What do the hidden faces add up to: the ones that touch another dice or the table?`, ans, `Top and bottom make 7 on every dice: ${n} × 7 = ${7 * n}. Everything but the top one is hidden: ${7 * n} − ${t} = ${ans}.`), F(180, 26 + n * u, `<polygon points="${x},24 ${x + 18},6 ${x + 58},6 ${x + 40},24" fill="#fffdf7" stroke="#33303c" stroke-width="2.5" stroke-linejoin="round"/><g transform="matrix(1 0 -0.45 .45 ${x + 18} 6)">${PIPS[t].map(([a, b]) => `<circle cx="${20 + a * 11}" cy="${20 + b * 11}" r="4" fill="#33303c"/>`).join("")}</g>` + [...Array(n)].map((_, i) => die(x, 24 + i * u, u, pick(r, sides)) + `<polygon points="${x + u},${24 + i * u} ${x + u + 18},${6 + i * u} ${x + u + 18},${6 + (i + 1) * u} ${x + u},${24 + (i + 1) * u}" fill="#d9d3c6" stroke="#33303c" stroke-width="2.5" stroke-linejoin="round"/>`).join(""), "A tower of dice")); }),
      L("seq", [NUMSEQ("1, 2, 6, 24, 120", 720, "Multiply by 2, then 3, 4, 5, then 6: 120 × 6 = 720."), NUMSEQ("1, 4, 27, 256", 3125, "1 × 1, then 2 × 2, 3 × 3 × 3, 4 × 4 × 4 × 4, and 5 × 5 × 5 × 5 × 5 = 3125."), NUMSEQ("0, 6, 24, 60, 120", 210, "They're 0 × 1 × 2, 1 × 2 × 3, 2 × 3 × 4 … and 5 × 6 × 7 = 210."), NUMSEQ("2, 3, 4, 6, 6, 9, 8, 12, 10", 15, "Two patterns take turns: 2, 4, 6, 8, 10 and 3, 6, 9, 12, 15."), NUMSEQ("1, 2, 5, 14, 41", 122, "Multiply by 3 and take away 1: 41 × 3 − 1 = 122.")]),
      T("cuts", (r) => { const n = pick(r, [3, 4, 5]); const t = (n * n + n + 2) / 2; return Q(`What's the most pieces you can cut a pancake into with ${n} straight cuts? (No folding or moving the pieces.)`, t, `Each new cut can cross all the cuts before it, adding one more piece each time: 1${[...Array(n)].map((_, i) => ` + ${i + 1}`).join("")} = ${t}.`); }),
      T("family", (r) => { const [g, b, w] = pick(r, [[4, 3, "twice"], [3, 2, "three times"]]), sw = r() < 0.5, [G, B, si, br] = sw ? ["boy", "girl", "brothers", "sisters"] : ["girl", "boy", "sisters", "brothers"]; return Q(`In a family, each ${G} has as many ${br} as ${si}. Each ${B} has ${w} as many ${si} as ${br}. How many children are there?`, g + b, `${g} ${G}s and ${b} ${B}s. Each ${G} has ${g - 1} ${si} and ${b} ${br}, and each ${B} has ${g} ${si} and ${b - 1} ${b - 1 === 1 ? br.slice(0, -1) : br}.`); }),
      T("speed", (r) => { const v = pick(r, [20, 25, 30, 40]), l = v * rint(r, 4, 9), t = v * rint(r, 12, 40); return Q(`A train ${l} metres long goes through a tunnel ${fmt(t)} metres long at ${v} metres a second. How many seconds from the front going in to the back coming out?`, (l + t) / v, `The front has to travel the tunnel and the length of the train: ${fmt(l + t)} m ÷ ${v} = ${(l + t) / v} seconds.`); }),
      T("comb", (r) => { const n = rint(r, 7, 14), h = (n * (n - 1)) / 2; return Q(`Everyone at a party shakes hands with everyone else once. There are ${h} handshakes. How many people are at the party?`, n, `${n} people make ${n} × ${n - 1} ÷ 2 = ${h} handshakes.`); }),
      T("pattern", (r) => {
        // The third square is what's in one of the first two but not both.
        const LN = ["M18 18 H62", "M18 62 H62", "M18 18 V62", "M62 18 V62", "M18 18 L62 62", "M62 18 L18 62", "M40 18 V62", "M18 40 H62"], draw = (s, cx, cy) => `<path transform="translate(${cx - 40} ${cy - 40}) translate(40 40) scale(.86) translate(-40 -40)" d="${[...s].map((i) => LN[i]).join(" ")}" fill="none" stroke="${C1}" stroke-width="5" stroke-linecap="round"/>`;
        const xor = (a, b) => [...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))].sort(), key = (a) => a.slice().sort().join(""); let rows, g, bad;
        do { rows = [0, 1, 2].map(() => { const ids = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7]), a = ids.slice(0, 3), b = [ids[pick(r, [0, 1])], ids[3], ids[4]]; return [a, b, xor(a, b)]; }); g = rows[2]; const both = g[0].filter((x) => g[1].includes(x)); bad = [[...g[2], ...both], g[2].slice(1), [...g[2].slice(0, 3), ...both]].map((x) => x.slice().sort()); } while (new Set([g[2], ...bad].map(key)).size < 4);
        return picQ(r, "Which picture finishes the pattern?", PIC(draw(g[2], 40, 40), "One picture"), bad.map((b) => PIC(draw(b, 40, 40), "One picture")), "In each row, put the first two pictures on top of each other. Lines in both of them disappear, and what's left is the third: {X}.", matrix(rows.flat().map((c, i) => (i === 8 ? null : (x, y) => draw(c, x, y)))));
      }),
      T("trace", (r) => {
        const G = { house: [[[20, 70], [60, 70], [60, 34], [20, 34], [40, 10]], ["01", "12", "23", "30", "02", "13", "24", "34"]], tri: [[[40, 8], [72, 70], [8, 70], [56, 39], [24, 39], [40, 70]], ["03", "31", "15", "52", "24", "40", "34", "45", "53"]], one: [[[12, 12], [68, 12], [68, 68], [12, 68]], ["01", "12", "23", "30", "02"]], bow: [[[10, 14], [70, 66], [70, 14], [10, 66], [40, 40]], ["04", "41", "12", "24", "43", "30"]], cross: [[[12, 12], [68, 12], [68, 68], [12, 68]], ["01", "12", "23", "30", "02", "13"]], mid: [[[40, 8], [72, 70], [8, 70], [40, 48]], ["01", "12", "20", "03", "13", "23"]], window: [[[12, 12], [40, 12], [68, 12], [68, 40], [68, 68], [40, 68], [12, 68], [12, 40]], ["01", "12", "23", "34", "45", "56", "67", "70", "15", "37"]], cube: [[[10, 28], [50, 28], [50, 70], [10, 70], [30, 10], [70, 10], [70, 50], [30, 50]], ["01", "12", "23", "30", "45", "56", "67", "74", "04", "15", "26", "37"]], roof: [[[20, 70], [60, 70], [60, 34], [20, 34], [40, 10]], ["01", "12", "23", "30", "02", "13", "24", "34", "14"]] };
        const odd = (k) => { const d = {}; G[k][1].forEach((e) => [...e].forEach((v) => { d[v] = (d[v] || 0) + 1; })); return Object.values(d).filter((x) => x % 2).length; };
        const ks = Object.keys(G), good = pick(r, ks.filter((k) => odd(k) <= 2)), bad = shuffle(r, ks.filter((k) => odd(k) > 2)).slice(0, 3), draw = (k) => PIC(`<path d="${G[k][1].map(([a, b]) => `M${G[k][0][+a].join(" ")} L${G[k][0][+b].join(" ")}`).join(" ")}" fill="none" ${LINE}/>`, "A line drawing");
        return picQ(r, "Which of these can you draw without lifting your pen or going over a line twice?", draw(good), bad.map(draw), "Count the corners where an odd number of lines meet. You can only do it when there are none or two of them, and that's only true of {X}.");
      }),
    ],
    // ---------- 5% ----------
    [
      L("words", [
        ["Spell out the numbers in English. Only one has all its letters in alphabetical order. Which number is it?", 40, "F, O, R, T, Y are in alphabetical order."],
        NUMSEQ("3, 3, 5, 4, 4, 3, 5, 5", 4, "They're the number of letters in one, two, three, four, five, six, seven, eight … and nine has 4."),
        ["Spell out the numbers in English. Only one has all its letters in reverse alphabetical order. Which number is it?", 1, "O, N, E go backwards through the alphabet."],
      ]),
      T("climb", (r) => { const n = rint(r, 5, 8), f = [1, 1]; while (f.length <= n) f.push(f[f.length - 1] + f[f.length - 2]); return Q(`You climb a flight of ${n} stairs, taking one or two at a time. In how many different ways can you do it?`, f[n], `The last move is one step or two, so each answer is the sum of the two before it: ${f.slice(1, n + 1).join(", ")}.`); }),
      T("rate", (r) => { const [n, d] = pick(r, [[3, 4], [6, 6], [3, 7], [2, 9], [6, 5], [9, 4], [3, 10], [12, 3]]), a = (n * d * 2) / 3; return Q(`If a hen and a half lays an egg and a half in a day and a half, how many eggs do ${n} hens lay in ${d} days?`, a, `One and a half hens lay one egg a day, so one hen lays two thirds of an egg a day. ${n} × ${d} × ⅔ = ${a}.`); }),
      T("weigh", (r) => { const n = pick(r, [8, 9, 12, 20, 25, 27, 50, 80]); let k = 0; while (3 ** k < n) k++; return Q(`One of ${n} coins is a fake and slightly lighter than the rest. You have a set of balance scales. What's the smallest number of weighings that's sure to find it?`, k, `Each weighing can go three ways (left, right or level), so it splits the coins into thirds. 3${["⁰", "¹", "²", "³", "⁴"][k]} = ${3 ** k} is enough for ${n}, and ${3 ** (k - 1)} isn't.`); }),
      T("lockers", (r) => { const n = pick(r, [20, 30, 50, 60, 90, 100]), k = Math.floor(Math.sqrt(n)); return Q(`${n} lockers are shut. One person opens them all. A second shuts every 2nd one, a third opens or shuts every 3rd one, and so on up to the ${ordinal(n)} person. How many lockers end up open?`, k, `A locker ends up open if it has an odd number of factors, and only square numbers do: ${[...Array(k)].map((_, i) => (i + 1) ** 2).join(", ")}.`); }),
      L("prob", [
        ["There's a prize behind one of three doors. You pick a door. The host, who knows where it is, opens another door with nothing behind it and lets you swap. What's your chance of winning if you swap?", "2/3", "Your first pick is right 1 time in 3. Swapping wins every other time.", ["1/2", "1/3", "3/4"]],
        ["Roughly how many people do you need in a room for an even chance that two share a birthday?", "23", "With 23 people there are 253 pairs, which is enough for a bit over 50%.", ["57", "183", "366"]],
        ["You toss a fair coin and get ten heads in a row. What's the chance that the next one is a head?", "1/2", "The coin doesn't remember. It's an even chance every time.", ["1/11", "1/1024", "Almost nothing"]],
        ["A rope fits snugly round the Earth's equator. How much extra rope lets it float 1 metre off the ground all the way round?", "About 6 metres", "The distance round a circle is 2 × π × the radius, so 1 metre more radius is 2π, about 6.3 metres.", ["About 600 metres", "About 6 kilometres", "About 40,000 kilometres"]],
        ["You fold a sheet of paper 0.1 mm thick in half 42 times (if only you could). About how thick is it?", "Further than the Moon", "0.1 mm doubled 42 times is about 440,000 km. The Moon is about 384,000 km away.", ["As tall as a house", "As tall as Everest", "As far as London to New York"]],
      ]),
      L("digits", [["AB + BC + CA = ABC", "ABC", 198, "19 + 98 + 81 = 198."], ["ABC + ACB = CBA", "ABC", 459, "459 + 495 = 954."], ["AB × 3 = CCC, with A smaller than B", "AB", 37, "37 × 3 = 111."]].map(([s, w, n, why]) => [`Each letter stands for a different digit: ${s}. What number is ${w}?`, n, why])),
      T("tower", (r) => { const n = pick(r, [3, 4, 5]); return Q(`${["", "", "", "Three", "Four", "Five"][n]} discs of different sizes are stacked on one of three pegs, biggest at the bottom. You move one disc at a time and never put a bigger one on a smaller one. What's the fewest moves to shift the whole stack to another peg?`, 2 ** n - 1, `Move the top ${n - 1} out of the way, move the big one, then move the ${n - 1} back on top. It doubles and adds 1 each time: ${[...Array(n)].map((_, i) => 2 ** (i + 1) - 1).join(", ")}.`); }),
      T("logic", (r) => {
        const N = pick(r, NAMES).slice(0, 3), S = (i) => [0, 1, 2].filter((j) => j !== i).flatMap((j) => [[`“${N[j]} is lying.”`, (v) => !v[j]], [`“${N[j]} is telling the truth.”`, (v) => v[j]]]).concat([[`“${[0, 1, 2].filter((j) => j !== i).map((j) => N[j]).join(" and ")} are both lying.”`, (v) => [0, 1, 2].every((j) => j === i || !v[j])]]); let st, ok;
        do { st = [0, 1, 2].map((i) => pick(r, S(i))); ok = [...Array(8)].map((_, m) => [m & 1, m & 2, m & 4].map(Boolean)).filter((v) => v.every((t, i) => st[i][1](v) === t)); } while (ok.length !== 1 || ok[0].filter(Boolean).length !== 1);
        const t = ok[0].findIndex(Boolean); return Q(`${N.map((n, i) => `${n} says ${st[i][0]}`).join(" ")} Each of them either tells the truth or lies. Only one is telling the truth. Who is it?`, N[t], `If ${N[t]} is telling the truth and the other two are lying, everything fits. Nobody else works.`, N.slice());
      }),
    ],
    // ---------- 1% ----------
    [
      T("bridge", (r) => { const t = pick(r, [[1, 2, 5, 10], [1, 2, 7, 10], [1, 3, 6, 8], [2, 3, 5, 8], [1, 2, 6, 9], [1, 4, 5, 9]]), [a, b, c, d] = t, x = b + a + d + b + b, y = d + a + c + a + b, ans = Math.min(x, y); return Q(`Four people must cross a bridge in the dark with one torch. Two at most can cross at once, at the slower one's pace, and somebody has to carry the torch back. They take ${a}, ${b}, ${c} and ${d} minutes to cross. What's the fewest minutes to get them all over?`, ans, x <= y ? `${a} and ${b} go over (${b}), ${a} comes back (${a}), ${c} and ${d} go over together (${d}), ${b} comes back (${b}), then ${a} and ${b} cross again (${b}): ${ans}.` : `${a} walks each of the others over in turn: ${b} + ${a} + ${c} + ${a} + ${d} = ${ans}.`); }),
      T("game", (r) => { let n, m; do { m = pick(r, [3, 4, 5]); n = rint(r, 17, 40); } while (n % (m + 1) === 0); const k = n % (m + 1); return Q(`There are ${n} stones. You and a friend take turns to pick up between 1 and ${m} of them, and whoever takes the last one wins. You go first. How many should you take to be sure of winning?`, k, `Always leave a multiple of ${m + 1}: take ${k} to leave ${n - k}. Then whatever your friend takes, make it up to ${m + 1}.`); }),
      T("pct", (r) => { const [w, a, b] = pick(r, [[100, 99, 98], [100, 99, 96], [200, 99, 98], [50, 98, 96], [100, 98, 95], [300, 99, 97]]); const dry = (w * (100 - a)) / 100, ans = (dry * 100) / (100 - b); return Q(`${w} kg of melons are ${a}% water. After a day in the sun they're ${b}% water. How many kilograms do they weigh now?`, ans, `The part that isn't water is ${dry} kg and doesn't change. It was ${100 - a}% and now it's ${100 - b}%, so the total is ${dry} ÷ ${(100 - b) / 100} = ${ans} kg.`); }),
      L("board", [
        ["How many squares of any size are there on a chessboard?", 204, "64 + 49 + 36 + 25 + 16 + 9 + 4 + 1 = 204."],
        ["How many times in a day (24 hours) do the hour and minute hands of a clock point exactly the same way?", 22, "The minute hand laps the hour hand 11 times every 12 hours, not 12, so it happens 22 times a day."],
        ["You cut two opposite corners off a chessboard. A domino covers two squares side by side. What's the most dominoes you can lay on what's left, without overlapping?", 30, "Opposite corners are the same colour, so 32 squares of one colour are left and only 30 of the other. Every domino covers one of each: 30."],
        ["How many dominoes are there in a full set, from double blank to double six?", 28, "7 doubles, and 7 × 6 ÷ 2 = 21 pairs of different numbers: 28."],
        ["How many times in a day (24 hours) are the hands of a clock at right angles?", 44, "It happens 22 times every 12 hours, as the minute hand gains 11 full laps and passes two right angles on each."],
        ["You split 10 into whole numbers that add up to 10, then multiply them together. What's the biggest answer you can get?", 36, "Use as many 3s as you can without leaving a 1: 3 × 3 × 4 = 36."],
        ["Five friends sit round a circular table. How many different ways are there to seat them, if turning the whole table doesn't count as different?", 24, "Fix one person, then seat the other four: 4 × 3 × 2 × 1 = 24."],
      ]),
      L("seq", [NUMSEQ("77, 49, 36, 18", 8, "Multiply the digits together each time: 7 × 7 = 49, 4 × 9 = 36, 3 × 6 = 18, 1 × 8 = 8."), NUMSEQ("0, 1, 8, 11, 69, 88, 96, 101", 111, "They're the numbers that look the same upside down."), NUMSEQ("2, 6, 30, 210", 2310, "Multiply by the next prime number each time: 210 × 11 = 2,310."), NUMSEQ("1, 2, 6, 42", 1806, "Multiply each number by one more than itself: 42 × 43 = 1,806."), NUMSEQ("4, 6, 12, 18, 30, 42", 60, "Each one sits between two prime numbers: next is 60, between 59 and 61.")]),
      T("circle", (r) => { const n = pick(r, [10, 12, 13, 15, 20, 21, 25, 30, 41, 50]); let p = 1; while (p * 2 <= n) p *= 2; const ans = 2 * (n - p) + 1; return Q(`${n} people stand in a circle, numbered 1 to ${n} in order. Number 1 stays, 2 is out, 3 stays, 4 is out, and so on, round and round, until one is left. What's their number?`, ans, `With a power of 2 in the circle, whoever starts is the one left. After ${n - p} ${n - p === 1 ? "person has" : "people have"} gone there are ${p}, and it's number ${ans}'s turn to stay.`); }),
      T("speed", (r) => { const [a, b, f] = pick(r, [[40, 60, 90], [50, 50, 75], [30, 50, 100], [45, 55, 120], [20, 30, 80], [60, 60, 100]]), h = pick(r, [1, 2, 3]), d = (a + b) * h; return Q(`Two trains ${d} miles apart head towards each other, one at ${a} mph and one at ${b} mph. A bird flies at ${f} mph from one train to the other and back again without stopping until they meet. How many miles does it fly?`, f * h, `The gap closes at ${a + b} mph, so they meet after ${h} hour${h > 1 ? "s" : ""}. The bird flies all that time: ${h} × ${f} = ${f * h} miles.`); }),
      T("spot", (r) => { const n = pick(r, [3, 4, 5]), t = (n * n * (n * n - 1)) / 12, u = 150 / n; return withFig(Q("How many squares can you make by joining up four of these dots? (Any size, and tilted ones count.)", t, `${[...Array(n - 1)].map((_, i) => `${(n - 1 - i) ** 2 * (i + 1)} fit${(n - 1 - i) ** 2 * (i + 1) === 1 ? "s" : ""} in boxes ${i + 1} wide`).join(", ")}, counting the tilted ones: ${t}.`), F(150, 150, [...Array(n * n)].map((_, i) => `<circle cx="${f1(u / 2 + (i % n) * u)}" cy="${f1(u / 2 + Math.floor(i / n) * u)}" r="6" fill="${C1}"/>`).join(""), "A square of dots")); }),
      T("cuts", (r) => { const n = pick(r, [5, 6, 7]); const c = (a, k) => { let x = 1; for (let i = 1; i <= k; i++) x = (x * (a - k + i)) / i; return Math.round(x); }; const t = c(n, 4) + c(n, 2) + 1; return Q(`You put ${n} dots round the edge of a circle and join every dot to every other with a straight line. What's the most areas the circle can be cut into?`, t, `It goes 1, 2, 4, 8, 16, then breaks the pattern with 31 and 57. For ${n} dots it's ${t}.`); }),
    ],
  ];
};
