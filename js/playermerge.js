// playermerge.js — the rules for joining one player's records from two devices
// (playersync.js does the fetching and saving). Pure functions: no page, no
// storage. Nothing earned is ever lost in a merge: bests take the higher, pals,
// badges and days played are joined, a streak built half on each device is joined
// up, and a puzzle finished on one device is finished on the other. The merge
// gives the same answer whichever way round the two records come.
//
// Things that can be undone (a name, a chosen pal, being in a league) need the
// copy both sides last agreed on, `base`: whichever side moved away from it wins.
import { isAutoName } from "./myname.js?v=20270102a";

const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
const arr = (x) => (Array.isArray(x) ? x : []);
const num = (x) => (typeof x === "number" && isFinite(x) ? x : 0);
const low = (a, b) => (num(a) > 0 && num(b) > 0 ? Math.min(a, b) : num(a) || num(b));   // 0 = none yet
const has = (x) => x !== undefined && x !== null && x !== "";

// JSON with its keys in order, so two copies of the same record compare equal.
export function stable(x) {
  if (Array.isArray(x)) return "[" + x.map(stable).join(",") + "]";
  if (x && typeof x === "object") return "{" + Object.keys(x).filter((k) => x[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + stable(x[k])).join(",") + "}";
  return JSON.stringify(x === undefined ? null : x);
}
const same = (a, b) => stable(a) === stable(b);

// Days come as day numbers (1 = 1 Jan 2026) or as 20261226. Both to day numbers.
export function dayOf(s) {
  s = num(s);
  if (s < 1e7) return s;
  return Math.round((Date.UTC(Math.floor(s / 10000), Math.floor(s / 100) % 100 - 1, s % 100) - Date.UTC(2026, 0, 1)) / 86400000) + 1;
}

// Two runs of days ending on `last`. If they touch or overlap they're one run.
export function mergeStreak(a, b) {
  const A = { streak: num(a.streak), last: num(a.last) }, B = { streak: num(b.streak), last: num(b.last) };
  if (!A.last || !B.last) return A.last ? A : B.last ? B : { streak: Math.max(A.streak, B.streak), last: 0 };
  const [x, y] = dayOf(A.last) >= dayOf(B.last) ? [A, B] : [B, A];
  const xl = dayOf(x.last), yl = dayOf(y.last), xs = xl - x.streak + 1, ys = yl - y.streak + 1;
  if (xl === yl) return { streak: Math.max(x.streak, y.streak), last: x.last };
  if (!x.streak || !y.streak || xs > yl + 1) return x;
  return { streak: xl - Math.min(xs, ys) + 1, last: x.last };
}

// A record of one day's puzzle: the later day; on the same day the finished one,
// then the better score, then the one that got further.
export function laterDay(a, b, key) {
  if (!a || typeof a !== "object") return b && typeof b === "object" ? b : null;
  if (!b || typeof b !== "object") return a;
  const da = dayOf(a[key]), db = dayOf(b[key]);
  if (da !== db) return da > db ? a : b;
  const oa = a.over ? 1 : 0, ob = b.over ? 1 : 0;
  if (oa !== ob) return oa ? a : b;
  if (num(a.score) !== num(b.score)) return num(a.score) > num(b.score) ? a : b;
  const sa = stable(a), sb = stable(b);
  if (sa.length !== sb.length) return sa.length > sb.length ? a : b;
  return sa >= sb ? a : b;
}

// What each game keeps in spindeck.v1. `day`: { field: the key that says which day }.
const DIVE = { max: ["best", "dives", "bestChain", "dailyDone", "endBest", "endMost"], sets: ["achievements"], streak: ["streak", "lastDaily"], day: { run: "seed", ydAns: "seed" }, best: { arch: "m" } };
const GRID = { max: ["played", "solved"], streak: ["streak", "lastWin"], day: { game: "seed" } };
const QUIZ = { max: ["played", "solved", "best"], streak: ["streak", "last"], day: { daily: "day" } };
export const GAMES = {
  deepdive: DIVE, gcsedive: DIVE, ks3dive: DIVE, alevelDive: DIVE, newyearDive: DIVE,
  shoalgame: { max: ["best", "games", "bestChain", "dailyDone"], sets: ["achievements"], streak: ["streak", "lastDaily"], day: { lastResult: "day", ydAns: "day" } },
  angle: { ...GRID, sums: ["dist"] }, connections: { ...GRID, sets: ["had"] }, pips: GRID, chesspuzzle: { ...GRID, day: { game: "day" } },
  axiomDaily: QUIZ, emojialgebra: QUIZ, mathsgrid: QUIZ, percentile: QUIZ,
  locker: { ...QUIZ, sums: ["dist"], sets: ["got"] },
};

export function mergeGame(id, a, b) {
  const g = GAMES[id], out = {};
  a = obj(a); b = obj(b);
  g.max.forEach((k) => { const v = Math.max(num(a[k]), num(b[k])); if (v) out[k] = v; });
  (g.sets || []).forEach((k) => { const v = [...new Set([...arr(a[k]), ...arr(b[k])])].filter((x) => typeof x === "string").sort(); if (v.length) out[k] = v; });
  (g.sums || []).forEach((k) => { const x = arr(a[k]), y = arr(b[k]), v = Array.from({ length: Math.max(x.length, y.length) }, (_, i) => Math.max(num(x[i]), num(y[i]))); if (v.some(Boolean)) out[k] = v; });
  Object.entries(g.day || {}).forEach(([k, day]) => { const v = laterDay(a[k], b[k], day); if (v) out[k] = v; });
  Object.entries(g.best || {}).forEach(([k, by]) => {
    const x = obj(a[k]), y = obj(b[k]), v = {};
    Object.keys({ ...x, ...y }).sort().forEach((d) => { v[d] = !x[d] ? y[d] : !y[d] ? x[d] : num(x[d][by]) !== num(y[d][by]) ? (num(x[d][by]) > num(y[d][by]) ? x[d] : y[d]) : stable(x[d]) >= stable(y[d]) ? x[d] : y[d]; });
    Object.keys(v).slice(0, -400).forEach((d) => { delete v[d]; });   // the last 400 days will do
    if (Object.keys(v).length) out[k] = v;
  });
  const [sk, lk] = g.streak, s = mergeStreak({ streak: a[sk], last: a[lk] }, { streak: b[sk], last: b[lk] });
  if (s.last) { out[sk] = s.streak; out[lk] = s.last; }
  if (out.run && out.dailyDone && num(out.run.seed) <= out.dailyDone) delete out.run;   // finished since
  return out;
}

const SET_SIZE = 3, NOT_FIVE = ["lobster-pots"];   // the bonus game doesn't count to the set

export function mergePals(a, b) {
  a = obj(a); b = obj(b);
  const out = {}, days = (k) => [...new Set([...arr(a[k]), ...arr(b[k])].map(Number).filter((n) => n > 0))].sort((x, y) => x - y);
  out.days = days("days"); out.fullDays = days("fullDays");
  out.seen = [...new Set([...arr(a.seen), ...arr(b.seen)])].sort();
  const each = (k, f) => { const x = obj(a[k]), y = obj(b[k]), v = {}; Object.keys({ ...x, ...y }).forEach((d) => { v[d] = f(x[d], y[d]); }); return v; };
  out.counts = each("counts", (x, y) => Math.max(num(x), num(y)));
  out.got = each("got", low);                    // the day a pal was earned: the first time
  out.weeks = each("weeks", low);
  // [rank, played, top scores, dailies that ran, players]
  out.board = each("board", (x, y) => { x = arr(x); y = arr(y); return [low(x[0], y[0]), ...[1, 2, 3, 4].map((i) => Math.max(num(x[i]), num(y[i])))]; });
  [["bestRank", "bestRankDay"], ["bestWeek", "bestWeekMon"]].forEach(([r, d]) => {
    const v = low(a[r], b[r]);
    if (!v) return;
    out[r] = v;
    const on = low(num(a[r]) === v ? a[d] : 0, num(b[r]) === v ? b[d] : 0);
    if (on) out[d] = on;
  });
  out.total = Math.max(num(a.total), num(b.total)) || 10;
  ["egg", "hatched"].forEach((k) => { const v = Math.max(num(a[k]), num(b[k])); if (v) out[k] = v; });   // an egg opened on one is opened on both
  return trimPals(out);
}
// A day's finished puzzles, written into the pals' record of days played.
function countDay(t, today) {
  const d = num(obj(today).day), done = Object.keys(obj(obj(today).done));
  if (!d || !done.length) return t;
  t.days.push(d); t.counts[d] = Math.max(num(t.counts[d]), done.filter((k) => !NOT_FIVE.includes(k)).length);
  return trimPals(t);
}
// The same housekeeping as writeT() in pals.js, or the two would keep undoing each other.
function trimPals(t) {
  Object.keys(t.counts).forEach((d) => { if (t.counts[d] >= t.total && !t.fullDays.includes(+d)) t.fullDays.push(+d); });
  t.fullDays = t.fullDays.sort((x, y) => x - y).slice(-800);
  t.days = [...new Set(t.days)].sort((x, y) => x - y).slice(-800);
  const keep = new Set(t.days.slice(-60).map(String));
  Object.keys(t.counts).forEach((d) => { if (!keep.has(d)) delete t.counts[d]; });
  return t;
}

export function mergeToday(a, b) {
  a = obj(a); b = obj(b);
  if (!num(a.day) || !num(b.day) || a.day !== b.day) { const x = num(a.day) >= num(b.day) ? a : b; return num(x.day) ? { day: x.day, done: obj(x.done) } : null; }
  const x = obj(a.done), y = obj(b.done), done = {};
  Object.keys({ ...x, ...y }).sort().forEach((id) => {
    done[id] = !x[id] ? y[id] : !y[id] ? x[id] : num(x[id].score) !== num(y[id].score) ? (num(x[id].score) > num(y[id].score) ? x[id] : y[id]) : stable(x[id]) >= stable(y[id]) ? x[id] : y[id];
  });
  return { day: a.day, done };
}
function mergeSet(a, b, today) {
  a = obj(a); b = obj(b);
  let s = mergeStreak(a, b);
  // two on the phone and one on the laptop make a set of three as well
  if (today && Object.keys(today.done).filter((k) => !NOT_FIVE.includes(k)).length >= SET_SIZE && s.last < today.day) s = { streak: s.last === today.day - 1 ? s.streak + 1 : 1, last: today.day };
  return s.last ? { last: s.last, streak: s.streak, best: Math.max(num(a.best), num(b.best), s.streak) } : null;
}

/* ---------- Lobster Pots ---------- */
// The game packs what should follow a player (scripts/core/shared_save.gd in its own
// repository says what each part is). The purse is one line per device, each of them
// only ever counting up, so joining the same record twice never adds a coin.
const LOB_MOST = ["best_ten", "best_quick", "best_daily", "best_streak", "best_shift"], LOB_LISTS = ["prizes", "rooms", "paid_codes"], LOB_DATES = ["bottle", "tree", "rolled", "present", "bargain", "fired", "swapped", "shift"];
const each = (x, y, f) => { x = obj(x); y = obj(y); const v = {}; Object.keys({ ...x, ...y }).sort().forEach((k) => { const r = f(x[k], y[k], k); if (r !== undefined && r !== null) v[k] = r; }); return v; };
const top = (x, y) => Math.max(num(x), num(y));
const words = (x, y) => [...new Set([...arr(x), ...arr(y)])].filter((s) => typeof s === "string").sort();
const either = (x, y) => (x === undefined ? y : y === undefined ? x : stable(x) >= stable(y) ? x : y);
// A hand of cards can hold two the same: as many of each as either side has.
const hand = (x, y) => { x = arr(x); y = arr(y); const n = (l, c) => l.filter((z) => z === c).length; return words(x, y).flatMap((c) => Array(Math.max(n(x, c), n(y, c))).fill(c)); };
const dated = (x, y) => (!x ? y : !y ? x : String(x) >= String(y) ? x : y);
const sameSeason = (a, b) => a && b && ["seed", "code", "date_key"].every((k) => String(a[k] ?? "") === String(b[k] ?? ""));
// [what it is, when it changed]: the later one, or the one that's further through a Daily Catch.
function latest(x, y) {
  if (!Array.isArray(x)) return y; if (!Array.isArray(y)) return x;
  const [a, b] = [x[0], y[0]], at = Math.max(num(x[1]), num(y[1]));
  if (sameSeason(a, b) && arr(a.actions).length !== arr(b.actions).length) return [arr(a.actions).length > arr(b.actions).length ? a : b, at];
  if (num(x[1]) !== num(y[1])) return num(x[1]) > num(y[1]) ? x : y;
  return stable(x) >= stable(y) ? x : y;
}
function catchOf(x, y) {                       // one day's Daily Catch
  if (!x || !y) return x || y;
  const s = (z) => (typeof z.score === "number" ? 1 : 0), p = (z) => (z.posted ? 1 : 0);
  return s(x) !== s(y) ? (s(x) ? x : y) : p(x) !== p(y) ? (p(x) ? x : y) : num(x.score) !== num(y.score) ? (num(x.score) > num(y.score) ? x : y) : num(x.v) !== num(y.v) ? (num(x.v) > num(y.v) ? x : y) : either(x, y);
}
// Everyone's puzzle box is their own, made from its seed. Two different ones can't be
// joined, so it's whichever has been got further into.
function under(x, y) {
  if (!x || !x.seed) x = y; else if (!y || !y.seed) y = x;
  if (!x || !x.seed) return undefined;
  const far = (z) => [z.bell ? 1 : 0, num(z.deep), z.lid ? 1 : 0, arr(z.open).length, z.found ? 1 : 0, num(z.seed)];
  let [a, b] = [x, y];
  if (x.seed !== y.seed) { const f = far(x), g = far(y), i = f.findIndex((n, k) => n !== g[k]); a = b = f[i] > g[i] ? x : y; }
  const out = { seed: a.seed };
  ["deep", "sent", "tries"].forEach((k) => { if (top(a[k], b[k])) out[k] = top(a[k], b[k]); });
  ["found", "lid", "bell", "met", "taught", "turned"].forEach((k) => { if (a[k] || b[k]) out[k] = true; });
  ["open", "said"].forEach((k) => { const v = words(a[k], b[k]); if (v.length) out[k] = v; });
  const kit = hand(a.kit, b.kit); if (kit.length) out.kit = kit;
  return out;
}
export function mergeLobster(a, b) {
  if (!a && !b) return undefined;
  a = obj(a); b = obj(b);
  const out = { v: 1 }, some = (k, v) => { if (v && (typeof v !== "object" || Object.keys(v).length)) out[k] = v; };
  some("purse", each(a.purse, b.purse, (x, y) => [0, 1, 2, 3, 4].map((i) => top(arr(x)[i], arr(y)[i]))));
  LOB_MOST.forEach((k) => some(k, top(a[k], b[k])));
  const s = mergeStreak({ streak: a.streak, last: +a.last_daily || 0 }, { streak: b.streak, last: +b.last_daily || 0 });
  if (s.last) { out.streak = s.streak; out.last_daily = String(s.last); out.best_streak = Math.max(num(out.best_streak), s.streak); }
  const daily = each(a.daily, b.daily, catchOf);
  Object.keys(daily).slice(0, -14).forEach((k) => { delete daily[k]; });
  some("daily", daily);
  some("medals", each(a.medals, b.medals, (x, y) => (!x ? y : !y ? x : String(x) <= String(y) ? x : y)));   // first earned
  some("bought", each(a.bought, b.bought, top));
  some("fish", each(a.fish, b.fish, top));
  LOB_LISTS.forEach((k) => some(k, words(a[k], b[k]).slice(-200)));
  LOB_DATES.forEach((k) => some(k, dated(a[k], b[k])));
  const p = obj(a.post), q = obj(b.post), c = obj(a.casts), d = obj(b.casts);
  const o = String(p.day || "") >= String(q.day || "") ? p : q;
  if (o.day) out.post = { day: o.day, ids: words(o.ids, p.day === q.day ? q.ids : []) };
  some("casts", c.day && c.day === d.day ? { day: c.day, n: top(c.n, d.n) } : String(c.day || "") >= String(d.day || "") ? c : d);
  some("flags", words(a.flags, b.flags));
  some("latest", each(a.latest, b.latest, latest));
  some("under", under(a.under, b.under));
  return JSON.parse(stable(out));
}
const lobsterDays = (l) => { const d = Object.keys(obj(obj(l).daily)).map((k) => dayOf(+k)); return d.length || !Object.values(obj(obj(l).purse)).some((x) => num(arr(x)[2]) > 0) ? d : [1]; };

// The side that moved away from `base` wins; with no base, what the account has.
const pick = (base, mine, theirs) => (base !== undefined && !same(base, has(mine) ? mine : null) ? (has(mine) ? mine : null) : has(theirs) ? theirs : base === undefined && has(mine) ? mine : null);
const PREFS = ["pal", "palOn", "cursor", "eggHidden", "theme", "face"];
// { CODE: {…} } lists: in one side but not the other means joined there, unless it
// was in the last agreed copy, which means it was left on the other side.
export function mergeList(base, mine, theirs) {
  mine = obj(mine); theirs = obj(theirs);
  const known = obj(base), out = {};
  Object.keys({ ...mine, ...theirs }).sort().forEach((c) => {
    const m = mine[c], t = theirs[c], k = known[c];
    if (m && t) out[c] = base && k && !same(m, k) ? m : t;
    else if (!k) out[c] = m || t;
  });
  return out;
}

export const daysPlayed = (d) => { const p = obj(obj(d).pals), g = obj(obj(d).games); return new Set([...arr(p.days), ...Object.values(g).map((x) => dayOf(num(obj(x).lastDaily) || num(obj(x).lastWin) || num(obj(x).last))).filter(Boolean), ...lobsterDays(obj(d).lobster)]).size; };

// `mine` is this device, `theirs` the account, `base` the last copy both agreed on
// (undefined the first time). Returns the joined record.
export function merge(mine, theirs, base) {
  mine = obj(mine); theirs = obj(theirs);
  const out = { ...theirs, v: 1 }, p = obj(mine.prefs), q = obj(theirs.prefs), o = base && obj(base.prefs);
  // Which player the boards know. The account's, unless this device is new to the
  // account and has the longer history: then the account takes on this one.
  const moveIn = has(mine.id) && (!has(theirs.id) || (theirs.id !== mine.id && !base && daysPlayed(mine) > daysPlayed(theirs)));
  const who = moveIn ? mine : theirs;
  out.id = who.id; out.ls = who.ls || (who.id === mine.id ? mine.ls : undefined); out.cs = who.cs || (who.id === mine.id ? mine.cs : undefined);
  out.games = { ...obj(theirs.games) };
  Object.keys(GAMES).forEach((g) => { const a = obj(mine.games)[g], b = obj(theirs.games)[g]; if (!a && !b) return; const m = mergeGame(g, a, b); if (Object.keys(m).length) out.games[g] = m; else delete out.games[g]; });
  out.today = mergeToday(mine.today, theirs.today) || undefined;
  out.pals = [mine.today, theirs.today, out.today].reduce(countDay, mergePals(mine.pals, theirs.pals));
  out.set = mergeSet(mine.set, theirs.set, out.today) || undefined;
  out.lobster = mergeLobster(mine.lobster, theirs.lobster);
  out.prefs = { ...q };
  PREFS.forEach((k) => { const v = pick(o ? (o[k] === undefined ? null : o[k]) : undefined, p[k], q[k]); if (v === null) delete out.prefs[k]; else out.prefs[k] = v; });
  // A name somebody chose beats one the site made up.
  const nb = base ? base.name || null : undefined, n = pick(nb, mine.name, theirs.name);
  out.name = (isAutoName(n) ? [n, theirs.name, mine.name].find((x) => has(x) && !isAutoName(x)) || n : n) || undefined;
  out.leagues = mergeList(base && base.leagues, mine.leagues, theirs.leagues);
  out.leagueOwn = mergeList(base && base.leagueOwn, mine.leagueOwn, theirs.leagueOwn);
  out.classOwn = mergeList(base && base.classOwn, mine.classOwn, theirs.classOwn);
  out.class = pick(base ? base.class || null : undefined, mine.class, theirs.class) || undefined;
  return JSON.parse(stable(out));
}
// The parts of a record that need an agreed copy next time.
export const baseOf = (d) => ({ prefs: obj(d.prefs), name: d.name || null, leagues: obj(d.leagues), leagueOwn: obj(d.leagueOwn), classOwn: obj(d.classOwn), class: d.class || null });

// League and class places to move when a device's player joins the account's: each
// place held under the id that's given up is taken by the id that's kept.
export function moves(from, merged) {
  if (!has(from.id) || from.id === merged.id) return [];
  const out = [], a = { id: from.id, s: from.ls }, b = { id: merged.id, s: merged.ls };
  Object.entries(obj(from.leagues)).forEach(([code, v]) => { const m = obj(merged.leagues)[code]; out.push({ k: "league", code, name: obj(m || v).me || merged.name || "Player", from: a, to: b, join: !!m }); });
  const c = from.class;
  if (c && c.code) out.push({ k: "class", code: c.code, name: c.me || merged.name || "Player", from: { id: from.id, s: from.cs }, to: { id: merged.id, s: merged.cs }, join: !!merged.class && merged.class.code === c.code });
  return out;
}
