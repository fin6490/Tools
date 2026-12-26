// playermerge.js — the rules for joining one player's records from two devices
// (playersync.js does the fetching and saving). Pure functions: no page, no
// storage. Nothing earned is ever lost in a merge: bests take the higher, pals,
// badges and days played are joined, a streak built half on each device is joined
// up, and a puzzle finished on one device is finished on the other. The merge
// gives the same answer whichever way round the two records come.
//
// Things that can be undone (a name, a chosen pal, being in a league) need the
// copy both sides last agreed on, `base`: whichever side moved away from it wins.
import { isAutoName } from "./myname.js?v=20261226t";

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
  angle: { ...GRID, sums: ["dist"] }, connections: GRID, pips: GRID, chesspuzzle: { ...GRID, day: { game: "day" } },
  axiomDaily: QUIZ, emojialgebra: QUIZ, mathsgrid: QUIZ, percentile: QUIZ,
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

export const daysPlayed = (d) => { const p = obj(obj(d).pals), g = obj(obj(d).games); return new Set([...arr(p.days), ...Object.values(g).map((x) => dayOf(num(obj(x).lastDaily) || num(obj(x).lastWin) || num(obj(x).last))).filter(Boolean)]).size; };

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
