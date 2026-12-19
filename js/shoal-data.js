// shoal-data.js — the prompt bank and scoring for Shoal (maths "most common
// answer wins"). Each prompt is either a number prompt (any whole number in a
// range that passes a test; the number itself is stored) or a word prompt (a
// list of accepted answers; the 1-based index is stored). `p` is our starting
// guess at how popular each answer is, used until real players outweigh it.
// Pure functions, no DOM, so it can be checked in Node.

const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
const isSq = (n) => Number.isInteger(Math.sqrt(n));
const isCube = (n) => Math.round(Math.cbrt(n)) ** 3 === n;

// num(id, question, min, max, test, prior, rule) — prior "7:30 3:13 …"
const num = (id, q, min, max, test, prior, rule) => ({ id, kind: "num", q, min, max, test: test || (() => true), prior: Object.fromEntries(prior.trim().split(/\s+/).map((x) => x.split(":").map(Number))), rule });
// word(id, question, "answer|alias:weight, …") — first spelling is the display name
const word = (id, q, list, eg) => ({ id, kind: "word", q, eg, answers: list.split(",").map((s) => { const [names, w] = s.trim().split(":"); const al = names.split("|").map((x) => x.trim()).filter(Boolean); return { name: al[0], aliases: al, w: +w || 1 }; }) });

export const PROMPTS = [
  num("n10", "Pick a number from 1 to 10.", 1, 10, null, "7:30 3:13 5:10 8:9 4:8 6:7 2:6 9:6 1:5 10:6"),
  num("n100", "Pick a number from 1 to 100.", 1, 100, null, "7:6 42:6 69:5 37:5 50:4 100:4 27:3 73:3 13:3 17:3 99:3 1:3 23:3 77:3 88:2 21:2 64:2 66:2"),
  num("prime", "Name a prime number.", 2, 999, isPrime, "7:25 3:12 2:12 5:10 11:10 13:8 17:5 23:4 19:4 31:2 37:2 97:2 29:2", "a prime number"),
  num("square", "Name a square number.", 1, 1000, isSq, "4:15 9:14 16:12 25:12 1:5 36:8 49:7 64:7 81:6 100:8 144:6 121:3", "a square number"),
  num("n20", "Pick a number from 1 to 20.", 1, 20, null, "7:20 13:12 17:9 3:6 12:6 11:5 15:5 10:5 20:4 1:4 5:4 8:4 19:3 14:3 16:3 18:3 9:3 4:3 2:3 6:3"),
  num("even20", "Pick an even number under 20.", 2, 18, (n) => n % 2 === 0, "8:16 4:14 2:12 6:12 10:12 12:10 16:8 14:6 18:6", "an even number under 20"),
  num("m7", "Name a multiple of 7.", 7, 999, (n) => n % 7 === 0, "14:25 21:20 7:15 49:12 28:8 35:6 42:6 70:4 77:3 56:3 63:3", "a multiple of 7"),
  num("f24", "Name a factor of 24.", 1, 24, (n) => 24 % n === 0, "6:18 12:16 8:14 2:10 3:10 4:10 24:8 1:6", "a factor of 24"),
  num("odd2d", "Name a two-digit odd number.", 11, 99, (n) => n % 2 === 1, "11:10 13:9 21:9 37:8 99:7 23:6 77:6 33:5 55:5 69:5 15:5 17:4 51:3 57:3", "a two-digit odd number"),
  num("n5", "Pick a number from 1 to 5.", 1, 5, null, "3:35 4:20 2:18 5:14 1:13"),
  num("rate", "Out of 10, how much do you like maths?", 0, 10, null, "7:22 8:20 10:15 5:10 6:9 9:9 3:5 1:5 4:3 2:2 0:3"),
  num("cube", "Name a cube number.", 1, 1000, isCube, "8:28 27:24 64:18 1:8 125:12 1000:6 216:2 343:1 512:1 729:1", "a cube number"),
  num("deg", "Name an angle in degrees.", 1, 360, null, "90:45 180:20 360:15 45:12 60:5 30:3 270:3 120:2"),
  num("pct", "Pick a percentage (0 to 100).", 0, 100, null, "50:25 100:20 25:10 75:10 10:6 99:5 20:4 90:4 0:3 33:3"),
  num("m9", "Name a number in the 9 times table.", 9, 999, (n) => n % 9 === 0, "18:15 27:14 81:12 9:10 36:10 45:10 63:8 54:7 72:7 90:5 99:4 108:3", "in the 9 times table"),
  num("n50", "Pick a number from 1 to 50.", 1, 50, null, "7:10 37:7 27:6 42:6 13:6 17:6 23:6 33:5 25:5 50:4 21:4 11:4 1:3 47:3 44:3"),
  num("odd10", "Pick an odd number under 10.", 1, 9, (n) => n % 2 === 1, "7:35 3:25 5:18 9:12 1:10", "an odd number under 10"),
  num("n1020", "Pick a number between 10 and 20.", 11, 19, null, "13:22 17:18 15:14 12:10 14:8 11:8 16:7 18:6 19:5"),
  num("dart", "Name a number on a dartboard (1 to 20).", 1, 20, null, "20:40 1:5 19:6 18:5 3:5 7:5 17:4 5:4 12:3 14:3 16:3 11:2 15:2 6:2 10:2 2:2 4:2 8:2 9:2 13:2"),
  num("dice", "Pick a number on a dice.", 1, 6, null, "6:35 3:15 4:15 5:12 1:12 2:11"),
  num("lucky", "Name a lucky number.", 1, 100, null, "7:50 3:10 13:8 8:8 9:5 1:4 21:3 11:3 4:3 77:2 23:2 12:2"),
  num("n50100", "Pick a number from 50 to 100.", 50, 100, null, "69:10 77:9 99:8 88:7 73:7 67:7 75:6 100:6 50:5 55:5 66:5 87:4 57:4 63:4"),
  num("hardtt", "Which times table is the hardest? (2 to 12)", 2, 12, null, "7:35 8:20 12:15 6:10 9:8 11:4 4:3 3:3 2:1 5:1 10:1"),
  num("sides", "How many sides should a shape have? (3 to 12)", 3, 12, null, "6:22 4:20 3:18 5:14 8:12 10:4 12:4 7:3 9:2 11:1"),
  num("tri", "Name a triangular number.", 1, 1000, (n) => Number.isInteger((Math.sqrt(8 * n + 1) - 1) / 2), "10:22 6:20 3:18 15:12 1:8 21:8 28:5 36:4 45:2 55:2", "a triangular number"),
  num("f60", "Name a factor of 60.", 1, 60, (n) => 60 % n === 0, "10:18 6:14 12:14 5:12 2:10 3:10 30:8 15:8 20:8 4:6 60:5 1:4", "a factor of 60"),
  num("n1000", "Pick a three-digit number.", 100, 999, null, "123:12 100:8 999:8 777:8 420:5 111:5 500:5 365:4 666:4 101:3 314:3 404:2 360:2 247:2"),
  num("fib", "Name a Fibonacci number.", 1, 1000, (n) => [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987].includes(n), "8:20 13:18 5:14 21:12 3:10 1:10 2:6 34:6 55:4 89:3 144:3", "a Fibonacci number"),
  num("hour", "Pick a time on a clock (an hour, 1 to 12).", 1, 12, null, "12:30 3:14 9:10 7:9 6:8 1:6 10:6 8:5 4:4 5:4 11:2 2:2"),
  num("m5", "Name a multiple of 5.", 5, 1000, (n) => n % 5 === 0, "10:22 5:15 25:15 50:12 15:8 20:8 100:10 35:4 45:4 55:3 75:4", "a multiple of 5"),

  word("shape2d", "Name a 2D shape.", "triangle:30, square:25, circle:20, rectangle:10, pentagon:5, hexagon:5, octagon:4, rhombus|diamond:2, oval|ellipse:2, trapezium|trapezoid:2, parallelogram:2, kite:1, heptagon:1, star:1, semicircle|semi circle:1, decagon:1, nonagon:0.5, quadrilateral:0.5, dodecagon:0.3", "triangle"),
  word("shape3d", "Name a 3D shape.", "cube:35, sphere:20, pyramid|square based pyramid:15, cylinder:12, cone:10, cuboid:8, prism:5, triangular prism:3, tetrahedron:2, octahedron:1, dodecahedron:1, icosahedron:1, torus|doughnut|donut:1, hemisphere:1, ellipsoid:0.5", "cube"),
  word("mathsfam", "Name a famous mathematician.", "pythagoras:35, einstein|albert einstein:15, newton|isaac newton:12, euclid:6, archimedes:6, fibonacci:6, euler|leonhard euler:4, gauss|carl friedrich gauss:4, turing|alan turing:4, ada lovelace|lovelace:3, descartes|rene descartes:3, pascal|blaise pascal:2, leibniz:2, ramanujan:2, fermat:2, hawking|stephen hawking:2, hypatia:1, noether|emmy noether:1, nash|john nash:1, riemann:1, galileo:1, katherine johnson:1, carol vorderman:1", "Pythagoras"),
  word("length", "Name a unit of length.", "metre|meter|m:30, centimetre|centimeter|cm:18, mile|miles:12, kilometre|kilometer|km:10, inch|inches:8, foot|feet|ft:7, millimetre|millimeter|mm:6, yard:4, light year:2, nanometre|nanometer|nm:1, furlong:1, micrometre|micron:1, nautical mile:1, hand:0.5", "metre"),
  word("greek", "Name a Greek letter.", "pi|π:40, alpha|α:18, beta|β:8, theta|θ:8, sigma|σ:6, delta|δ:6, gamma|γ:5, omega|ω:4, lambda|λ:3, mu|μ:2, epsilon|ε:2, phi|φ:2, psi|ψ:1, rho|ρ:1, tau|τ:1, zeta|ζ:1, eta|η:1, kappa|κ:1, chi|χ:1, xi|ξ:0.5, nu|ν:0.5, iota|ι:0.5, omicron:0.5, upsilon:0.5", "pi"),
  word("symbol", "Name a maths symbol.", "plus|+|add|addition sign|plus sign:30, equals|=|equal sign|equals sign:20, minus|-|subtract|minus sign:15, times|×|x|multiply|multiplication sign:10, divide|÷|division sign|divided by:8, pi|π:5, percent|%|percentage sign:4, square root|root|√:4, infinity|∞:3, greater than|>:2, less than|<:2, sigma|σ|∑:1, not equal|≠:1, plus or minus|±:1", "plus"),
  word("triangle", "Name a type of triangle.", "right angled|right|right angle|right angled triangle:30, equilateral:28, isosceles:25, scalene:15, obtuse|obtuse angled:1, acute|acute angled:1", "isosceles"),
  word("angle", "Name a type of angle.", "right angle|right:40, acute:25, obtuse:20, reflex:12, straight|straight line:3, full turn|full|revolution:1", "acute"),
  word("topic", "Name a maths topic.", "algebra:35, geometry:15, fractions|fraction:12, trigonometry|trig:8, statistics|stats:6, probability:5, calculus:5, percentages|percentage:4, ratio:3, multiplication|times tables:3, area:2, angles:2, equations:2, decimals:1, graphs:1, vectors:1, shape:1, number:1, measurement:1, sequences:1", "algebra"),
  word("time", "Name a unit of time.", "second|seconds|sec:30, minute|minutes|min:20, hour|hours:18, day|days:10, year|years:8, week|weeks:5, month|months:4, decade:2, century:2, millennium:1, millisecond:1, fortnight:1, nanosecond:0.5, leap year:0.5", "minute"),
  word("planet", "Name a planet.", "mars:25, earth:20, jupiter:18, saturn:12, venus:8, mercury:6, neptune:5, uranus:5, pluto:1", "Mars"),
  word("mass", "Name a unit of mass or weight.", "kilogram|kg|kilo:35, gram|g:25, pound|lb|lbs:15, tonne|ton:8, ounce|oz:6, stone:6, milligram|mg:3, carat:0.5, newton:0.5", "gram"),
  word("quad", "Name a shape with four sides.", "square:45, rectangle:25, rhombus|diamond:8, parallelogram:7, trapezium|trapezoid:6, kite:5, quadrilateral:2, oblong:1, arrowhead|dart:0.5", "square"),
  word("bignum", "Name a really big number (in words).", "million:30, billion:20, trillion:15, googol:12, infinity:8, googolplex:4, thousand:5, zillion:2, quadrillion:2, gazillion:1, bajillion:1, quintillion:1", "a million"),
  word("chart", "Name a type of chart or graph.", "bar chart|bar graph|bar:45, pie chart|pie:30, line graph|line chart|line:12, pictogram:4, scatter graph|scatter plot|scatter diagram|scatter:4, histogram:3, tally chart|tally:2, venn diagram|venn:1, box plot|box and whisker:1, frequency polygon:0.5, stem and leaf:0.5", "pie chart"),
  word("instrument", "Name a measuring instrument.", "ruler:45, protractor:15, scales|weighing scales:10, thermometer:8, tape measure|measuring tape:8, compasses|compass:4, stopwatch:4, measuring jug|jug:3, clock:2, trundle wheel:1, metre stick|meter stick:1, callipers|calipers:0.5, set square:0.5, barometer:0.5", "ruler"),
  word("average", "Name a type of average.", "mean:50, median:25, mode:20, range:5, midrange:0.3", "mean"),
  word("constant", "Name a famous maths constant.", "pi|π:60, e|euler's number|eulers number:10, golden ratio|phi|φ:8, infinity:5, zero|0:4, googol:3, i|imaginary unit:2, root 2|square root of 2|√2:2, gravity|g:1, speed of light|c:1", "pi"),
  word("polygon", "Name a polygon.", "triangle:25, hexagon:20, pentagon:18, octagon:12, square:10, heptagon:4, decagon:4, nonagon:2, dodecagon:2, quadrilateral:2, rectangle:2, rhombus:1, icosagon:0.3", "hexagon"),
  word("prefix", "Name a metric prefix.", "kilo:40, milli:20, centi:15, mega:8, giga:5, nano:4, micro:4, tera:2, deci:1, pico:1, peta:0.5, deca|deka:0.5, hecto:0.5", "kilo"),
  word("scientist", "Name a famous scientist.", "einstein|albert einstein:45, newton|isaac newton:25, darwin|charles darwin:8, curie|marie curie:6, hawking|stephen hawking:6, galileo:4, tesla|nikola tesla:3, edison|thomas edison:2, faraday|michael faraday:2, franklin|rosalind franklin:1, attenborough|david attenborough:1, bohr:0.5, mendel:0.5, pasteur:0.5", "Einstein"),
  word("half", "Name a fraction equal to a half (like 2/4).", "2/4:40, 5/10:18, 3/6:12, 50/100:10, 4/8:10, 10/20:4, 1/2:6, 6/12:2, 100/200:2", "2/4"),
  word("fraction", "Name a fraction.", "1/2|half|a half:40, 1/4|quarter|a quarter:15, 3/4|three quarters:12, 1/3|third|a third:12, 2/3|two thirds:5, 1/10|tenth:3, 1/5|fifth:2, 1/8|eighth:2, 2/4:2, 5/8:1, 3/8:1, 7/8:1", "1/2"),
  word("sequence", "Name a famous number sequence.", "fibonacci|fibonacci sequence:50, square numbers|squares:15, prime numbers|primes:10, triangular numbers|triangle numbers:8, even numbers|evens:5, odd numbers|odds:3, times tables|multiples:2, cube numbers|cubes:2, powers of 2|powers of two|doubling:2, arithmetic|arithmetic sequence:1, geometric|geometric sequence:1, collatz:0.5", "Fibonacci"),
  word("operation", "Name a maths operation.", "addition|add|adding|plus:40, multiplication|multiply|times:22, subtraction|subtract|minus|take away:20, division|divide|dividing:15, square root|root:1, squaring|square|powers|indices:1, percentage:0.5", "addition"),
  word("circle", "Name a part of a circle.", "radius:30, diameter:28, circumference:25, centre|center:3, arc:5, chord:4, sector:3, tangent:3, segment:2, semicircle:1, area:1", "radius"),
  word("volume", "Name a unit of volume or capacity.", "litre|liter|l:50, millilitre|milliliter|ml:25, gallon:8, pint:8, cubic metre|cubic meter|m3:3, centilitre|cl:2, cubic centimetre|cm3|cc:2, fluid ounce:1, teaspoon:1, cup:1", "litre"),
  word("numtype", "Name a type of number.", "prime|primes:25, even:18, odd:15, square:10, negative:8, whole|integer|integers:7, decimal:4, fraction:3, irrational:3, natural:2, rational:2, real:1, imaginary|complex:1, cube:1, triangular:1, perfect:1, positive:2, composite:1", "prime"),
  word("curved", "Name a 3D shape with a curved surface.", "sphere|ball:40, cylinder:30, cone:25, hemisphere:3, torus|doughnut|donut:1, ellipsoid:1", "cone"),
  word("womenmaths", "Name a famous female mathematician.", "ada lovelace|lovelace|ada:45, katherine johnson:10, hypatia:12, emmy noether|noether:8, marie curie|curie:8, maryam mirzakhani|mirzakhani:4, florence nightingale|nightingale:4, sophie germain|germain:3, grace hopper|hopper:3, mary somerville|somerville:2, hannah fry:2, carol vorderman|vorderman:2, dorothy vaughan:1", "Ada Lovelace"),
  word("ballish", "Name something shaped like a sphere.", "ball|football:40, earth|globe|planet:20, orange:8, marble:5, bubble:4, sun:3, moon:3, bowling ball:2, apple:2, pea:1, eyeball|eye:1, bauble:2, tennis ball:2, snowball:1", "a ball"),
  word("temp", "Name a unit of temperature.", "celsius|centigrade|degrees celsius:60, fahrenheit:30, kelvin:10", "Celsius"),
  word("zero", "Name another word for zero.", "nought|naught:25, zero:5, nothing:15, nil:12, zilch:5, oh|o:5, love:3, nada:3, none:2, null:2, nix:1, duck:1, cipher:0.5", "nil"),
  word("addword", "Name a word that means add.", "plus:35, sum:25, total:15, more:6, altogether:5, increase:5, combine:4, and:4, add on:2, together:2, count on:1", "plus"),
  word("money", "Name a currency.", "pound|pounds|sterling|gbp:35, dollar|dollars|usd:30, euro|euros:20, yen:6, rupee:3, franc:2, peso:2, yuan|renminbi:2, bitcoin:2, rouble|ruble:1, krona|krone:1, won:0.5, rand:0.5", "dollar"),
  word("speed", "Name a unit of speed.", "miles per hour|mph:50, kilometres per hour|km/h|kph|kilometers per hour:25, metres per second|m/s|meters per second:15, knots|knot:5, mach:3, feet per second:0.5", "mph"),
  word("timesword", "Name a word that means multiply.", "times:50, product:20, lots of:10, groups of:6, multiply by:5, of:3, double:3, sets of:2, triple:1", "times"),
];
export const PROMPT_BY_ID = Object.fromEntries(PROMPTS.map((p) => [p.id, p]));

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const shuffle = (rng, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const PER_DAY = 5;
// The day's five prompts (puzzle day = UTC day since 1 Jan 2026). The bank is
// dealt in a fresh shuffled order each cycle, so nothing repeats until it's
// used up, and each day mixes number and word prompts.
function rawDeck(cycle) {
  const rng = mulberry32(0x5A0A1 + cycle * 7919);
  const nums = shuffle(rng, PROMPTS.filter((p) => p.kind === "num")), words = shuffle(rng, PROMPTS.filter((p) => p.kind === "word"));
  // interleave so every day gets two or three of each
  const deck = []; while (nums.length || words.length) { if (words.length) deck.push(words.shift()); if (nums.length) deck.push(nums.shift()); }
  return deck;
}
const PER_CYCLE = Math.floor(PROMPTS.length / PER_DAY);
const DECKS = [];
// Each cycle deals the whole bank in a new order. A new cycle's first days are
// kept clear of the prompts that ended the previous one (swapped with later
// prompts of the same kind), so nothing comes back within about a week.
function cycleDeck(cycle) {
  for (let c = DECKS.length; c <= cycle; c++) {
    const deck = rawDeck(c);
    if (c > 0) {
      const span = 6 * PER_DAY, used = PER_CYCLE * PER_DAY;
      const recent = new Set(DECKS[c - 1].slice(used - span, used).map((p) => p.id));
      for (let i = 0; i < span; i++) {
        if (!recent.has(deck[i].id)) continue;
        for (let j = span; j < used; j++) if (!recent.has(deck[j].id) && deck[j].kind === deck[i].kind) { [deck[i], deck[j]] = [deck[j], deck[i]]; break; }
      }
    }
    DECKS.push(deck);
  }
  return DECKS[cycle];
}
export function promptsForDay(day) {
  const cycle = Math.floor((day - 1) / PER_CYCLE), k = (day - 1) % PER_CYCLE;
  const today = cycleDeck(cycle).slice(k * PER_DAY, k * PER_DAY + PER_DAY);
  return shuffle(mulberry32(day * 31 + 7), today);
}
export function randomPrompts() {
  return shuffle(Math.random, PROMPTS).slice(0, PER_DAY);
}

/* ---------- answer matching ---------- */
const SUPS = { "²": "2", "³": "3" };
export const norm = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[²³]/g, (m) => SUPS[m]).replace(/['’`]/g, "").replace(/\b(the|a|an)\b/g, " ").replace(/[^a-z0-9/+=%<>×÷√∞π±≠σ∑αβγδεζηθικλμνξοπρστυφχψω.-]+/g, " ").replace(/\s+/g, " ").trim();
const singular = (w) => (w.length > 3 && w.endsWith("es") && /(ches|shes|xes|ses)$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") ? w.slice(0, -1) : w);
const key = (s) => norm(s).split(" ").map(singular).join(" ");
function edit(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, cur[j]); }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
// Match a typed answer to a prompt. Returns { id } (number or 1-based answer
// index) or { error } with a friendly reason.
export function matchAnswer(prompt, raw) {
  const s = String(raw || "").trim();
  if (!s) return { error: "Type an answer first." };
  if (prompt.kind === "num") {
    const t = s.replace(/[,\s]/g, "");
    if (!/^\d+$/.test(t)) return { error: `Type a whole number${prompt.rule ? ` (${prompt.rule})` : ""}.` };
    const n = parseInt(t, 10);
    if (n < prompt.min || n > prompt.max) return { error: `Pick from ${prompt.min} to ${prompt.max}.` };
    if (!prompt.test(n)) return { error: `${n} isn't ${prompt.rule || "allowed here"}.` };
    return { id: n };
  }
  const k = key(s);
  let best = -1, bestD = 99;
  prompt.answers.forEach((a, i) => a.aliases.forEach((al) => {
    const ak = key(al);
    if (ak === k) { if (bestD > 0) { best = i; bestD = 0; } return; }
    if (ak.length < 4 || k.length < 3) return;
    const budget = ak.length <= 4 ? 1 : ak.length <= 8 ? 2 : 3;
    const d = edit(k, ak, budget);
    if (d <= budget && d < bestD) { best = i; bestD = d; }
  }));
  if (best < 0) return { error: "That one's not on our list. Try another (the most common answer wins)." };
  return { id: best + 1 };
}
export const labelOf = (prompt, id) => (prompt.kind === "num" ? String(id) : (prompt.answers[id - 1] || {}).name || "?");

/* ---------- scoring ---------- */
const K = 6; // our starting guess counts like this many players
// Answer counts for a prompt: real counts from other players plus our prior,
// spread over K "virtual" players. Returns Map(id -> weight).
export function blendedCounts(prompt, real) {
  const m = new Map();
  const prior = prompt.kind === "num" ? Object.entries(prompt.prior).map(([k, v]) => [+k, v]) : prompt.answers.map((a, i) => [i + 1, a.w]);
  const tot = prior.reduce((t, [, v]) => t + v, 0) || 1;
  prior.forEach(([id, v]) => m.set(id, K * v / tot));
  if (real) real.forEach((c, id) => m.set(id, (m.get(id) || 0) + c));
  return m;
}
// Points for one answer: 100 for matching the crowd favourite, otherwise in
// proportion to how popular your answer is next to it.
export function pointsFor(prompt, id, real) {
  const m = blendedCounts(prompt, real);
  let top = 0; m.forEach((v) => { if (v > top) top = v; });
  const mine = m.get(id) || 0;
  return top > 0 ? Math.round(100 * mine / top) : 0;
}
