// engine.js — VALE's rules, with no screen. The Symbiont on your arm: strands
// of living specimens, bonds that score Pulse × Surge straight off a unit's
// Core, a front row that has to block the bites the unit shows you coming,
// organs that scale it, and the lab that breeds, splices, mutates and clones
// what's on it. Everything that changes a run goes through here, so a
// script can play it as well as a person.
import { speciesOf, SIG, RES, resOf, BONDS, LEN, LINES, STARTER, NEW_STRAND, MIN_STRAND, MAX_STRAND, MAX_TANK, POOL, MUTATE, COST, ORGANS, ORGAN_POOL, SLOTS0, MAX_SLOTS, SERUMS, SERUM_POOL, MAX_SERUMS, UNITS, FLOOR_UNITS, BODY0, CHARGE0, CAP0, FAMS, PULLS0, RESIDUE, PERKS, KNOWN_CUT, FLOORS, CYCLE, FUSE, KITS } from "./data.js?v=ve2";

// ---- randomness that survives a save ----
export function rand(run) {
  let t = (run.rs = (run.rs + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (run, n) => Math.floor(rand(run) * n);
const pickOf = (run, a) => a[ri(run, a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uniq = (a) => [...new Set(a)];

// ---- specimens ----
export function makeSpec(run, sp, extra = {}) {
  const s = speciesOf(sp);
  return { uid: run.next++, sp, sp2: null, name: s.name, fams: [s.fam], pulse: s.pulse, bite: s.bite, hide: s.hide, sigils: [...s.sigils].slice(0, 3), gen: 1, clone: false, tumour: 0, ...extra };
}
function addSpec(run, sp, extra) { const s = makeSpec(run, sp, extra); run.specs[s.uid] = s; return s.uid; }
export const has = (s, k) => !!s && s.sigils.includes(k);
export const resonant = (s, k) => !!s && resOf(s.sigils).includes(k);
export const speciesKeys = (s) => (s.sp2 ? [s.sp, s.sp2] : [s.sp]);
export const spec = (run, uid) => run.specs[uid];
export const allUids = (run) => run.machine.strands.flat();
export const strandOf = (run, uid) => run.machine.strands.findIndex((r) => r.includes(uid));
export const where = (run, uid) => { const r = strandOf(run, uid); return r >= 0 ? { strand: r } : run.tank.includes(uid) ? { tank: true } : null; };

// ---- a run: one copy of you, from the bedsit to the lift ----
export function newRun(seed = (Date.now() % 2147483647) | 1, extra = {}) {
  return {
    v: 4, rs: seed, next: 1, copy: 1, body: BODY0, bodyMax: BODY0, bio: 2, cells: 0,
    specs: {}, machine: null, tank: [], serums: ["coagulant", "tester"], bag: [], eggs: [], fights: 0,
    dead: {}, kills: 0, phase: "walk", fight: null, salvage: null, story: {}, solved: {}, taken: {}, pos: null,
    stats: { best: 0, rounds: 0, colonies: 0, bred: 0, spliced: 0, mutated: 0 }, ...extra,
  };
}
// In the fitting bay: the Symbiont takes the port.
export function fitMachine(run, kit = "shoal") {
  if (run.machine) return;
  run.kit = kit;
  run.machine = { strands: (KITS[kit]?.strands || STARTER).map((r) => r.map((sp) => addSpec(run, sp))), organs: KITS[kit]?.organ ? [{ id: KITS[kit].organ, l: 1, n: 0 }] : [], slots: SLOTS0 };
  const M = metaOf(run), h = M.heir;
  if (h?.type === "spec") {
    const up = perk(run, "heir");
    const uid = run.next++;
    run.specs[uid] = { ...h.s, uid, sigils: [...h.s.sigils], fams: [...h.s.fams], clone: false, tumour: 0, pulse: h.s.pulse + up, hide: h.s.hide + up, heir: true };
    run.machine.strands[0].push(uid);
  } else if (h?.type === "organ") run.machine.organs.push({ id: h.id, l: Math.min(3, h.l + perk(run, "heir")), n: 0 });
}
// ---- between copies ----
export function metaOf(run) { return (run.meta ||= { residue: 0, earned: 0, perks: {}, heir: null, known: {} }); }
export const perk = (run, k) => metaOf(run).perks[k] || 0;
export const perkCost = (run, k) => PERKS[k].cost[perk(run, k)] ?? null;
export const canBuyPerk = (run, k) => { const c = perkCost(run, k); return c != null && metaOf(run).residue >= c; };
export function buyPerk(run, k) {
  if (!canBuyPerk(run, k)) return false;
  const M = metaOf(run); M.residue -= perkCost(run, k); M.perks[k] = perk(run, k) + 1;
  // the ones that change you now, on this copy too
  if (k === "skin") { run.bodyMax += 3; run.body += 3; }
  if (k === "fat") run.bio += 3;
  return true;
}
// what a dying copy could leave the next one: its best specimens, its organs
export function heirOptions(run) {
  if (!run.machine) return [];
  const specs = [...new Set(run.machine.strands.flat())].map((u) => run.specs[u]).filter(Boolean)
    .sort((a, b) => b.pulse + b.hide + b.sigils.length * 2 - (a.pulse + a.hide + a.sigils.length * 2))
    .filter((x, i, xs) => xs.findIndex((y) => y.name === x.name && y.pulse === x.pulse && y.hide === x.hide && y.sigils.join() === x.sigils.join()) === i).slice(0, 4);
  const out = specs.map((x) => ({ type: "spec", s: { sp: x.sp, sp2: x.sp2, name: x.name, fams: [...x.fams], pulse: x.pulse, bite: x.bite, hide: x.hide, sigils: [...x.sigils], gen: x.gen } }));
  for (const o of [...run.machine.organs, ...run.bag]) out.push({ type: "organ", id: o.id, l: o.l });
  return out;
}
export function setHeir(run, h) { metaOf(run).heir = h || metaOf(run).heir; }
// what killed you keeps the best of what you didn't pass on, and wears it. Beat it and it's yours again
export function setGrudge(run, unit) {
  const M = metaOf(run), h = M.heir, same = (s) => h?.type === "spec" && h.s.name === s.name && h.s.pulse === s.pulse && h.s.hide === s.hide;
  const o = heirOptions(run).find((x) => x.type === "spec" && !same(x.s));
  M.grudge = unit && o ? { unit, s: o.s } : null;
  return M.grudge;
}
export const organLv = (organs, id) => { const o = organs.find((x) => x.id === id); return o ? o.l : 0; };
export const capOf = (organs) => CAP0 + Math.max(0, organLv(organs, "eye") - 1);

// ---- a machine, either side of a fight ----
// side = { specs, strands, off, held, organs, temp }
export function windowOf(side) {
  return side.strands.map((s, c) => [0, 1, 2].map((r) => s[(((side.off[c] + r) % s.length) + s.length) % s.length]));
}
function spinSide(run, side, keep) { side.strands.forEach((s, c) => { if (!(keep && keep[c])) side.off[c] = ri(run, s.length); }); }

// What each cell is this round: its specimen and its numbers.
function cellsOf(side, f, mine) {
  const w = windowOf(side);
  const organs = side.organs;
  return w.map((col, c) => col.map((uid, r) => {
    const s = side.specs[uid];
    let pulse = s.pulse - (s.tumour || 0) * 3 + (side.temp[uid] || 0);
    if (has(s, "biolum") && r === 1) pulse += 2;
    const lobe = organLv(organs, "lobe"); if (lobe && (s.fams.includes("Abyssal") || s.fams.includes("Midnight"))) pulse += 2 + 2 * lobe;
    if (mine && has(s, "frenzy")) pulse += 3 * (f.hurt || 0);
    if (has(s, "piercing")) pulse += 2 * s.bite;
    let bite = s.bite, hide = s.hide;
    if (r === 1) { hide += organLv(organs, "venom"); if (has(s, "pressurised")) hide += 2; }
    return { uid, s, c, r, pulse: Math.max(0, pulse), bite, hide, dead: null };
  }));
}

// The best bond on one line: the longest stretch from the left that's worth most.
export function bondOf(cells) {
  if (cells.some((e) => e.dead)) return null;
  const n = cells.length;
  const swarm = (e) => has(e.s, "swarm");
  // a clone needs two of the real thing: Swarm fills the gaps, it can't make one on its own
  const keys = uniq(cells.flatMap((e) => speciesKeys(e.s)));
  const real = (k) => cells.filter((e) => speciesKeys(e.s).includes(k)).length;
  const clone = keys.some((k) => real(k) >= 2 && cells.every((e) => swarm(e) || speciesKeys(e.s).includes(k)));
  const fam = FAMS.some((fm) => cells.every((e) => e.s.fams.includes(fm)));
  const b = cells.map((e) => e.hide); // a chain is shells getting bigger, or smaller, every step
  const chain = b.every((x, i) => i === 0 || x > b[i - 1]) || b.every((x, i) => i === 0 || x < b[i - 1]);
  if (clone && n === 5) return "colony";
  if (fam && chain) return "bloodline";
  if (clone) return "clone";
  if (chain) return "chain";
  if (fam) return "kin";
  return null;
}
const copiesOf = (side, sp) => side.strands.flat().filter((u) => speciesKeys(side.specs[u]).includes(sp)).length;

function linePay(side, g, L, len, kind) {
  const organs = side.organs;
  const cells = L.rows.slice(0, len).map((r, c) => g[c][r]);
  let pulse = BONDS[kind].pulse, surge = BONDS[kind].surge + LEN[len].s;
  const bits = [];
  for (const e of cells) {
    let p = e.pulse;
    if (has(e.s, "twin")) p *= resonant(e.s, "bloodlust") ? 3 : 2;
    if (has(e.s, "electric")) for (const r of [e.r - 1, e.r + 1]) { const n = g[e.c][r]; if (n && !n.dead) p += n.pulse * (resonant(e.s, "arc") ? 2 : 1); }
    if (has(e.s, "shoal")) surge += 2;
    pulse += p; bits.push({ uid: e.uid, cell: [e.c, e.r], pulse: p });
  }
  pulse *= LEN[len].p;
  const gill = organLv(organs, "gill"); if (gill && (kind === "chain" || kind === "bloodline")) pulse *= 1 + gill * 0.5;
  const spine = organLv(organs, "spine"); if (spine && len === 5) pulse *= 1 + spine * 0.5;
  const heart = organLv(organs, "heart"); if (heart) surge += 1 + 2 * heart;
  const gut = organs.find((o) => o.id === "gut"); if (gut) surge += gut.n || 0;
  const ink = organLv(organs, "ink"); if (ink && (kind === "kin" || kind === "bloodline")) surge += 2 + 2 * ink;
  const brood = organLv(organs, "brood");
  if (brood && (kind === "clone" || kind === "colony")) { const k = speciesKeys(cells.find((e) => !has(e.s, "swarm"))?.s || cells[0].s)[0]; surge += brood * Math.max(0, copiesOf(side, k) - 1); }
  const echo = organLv(organs, "echo");
  if (echo === 2 && L.id === "front") surge += 2;
  pulse = Math.round(pulse);
  let out = pulse * surge;
  if (echo && L.id === "front") out *= echo === 3 ? 3 : 2;
  return { line: L.id, name: L.name, rows: L.rows.slice(0, len), len, kind, pulse, surge, out, bits };
}
export function scoreSide(side, g) {
  const steps = [];
  const n = g.length;
  for (const L of LINES) {
    let best = null;
    for (let len = Math.min(n, 5); len >= 3; len--) {
      const cells = L.rows.slice(0, len).map((r, c) => g[c][r]);
      const kind = bondOf(cells);
      if (!kind) continue;
      const p = linePay(side, g, L, len, kind);
      if (!best || p.out > best.out) best = p;
    }
    if (best) steps.push(best);
  }
  let total = steps.reduce((a, s) => a + s.out, 0), scrap = 0;
  if (!steps.length) for (let c = 0; c < n; c++) if (!g[c][1].dead) scrap += g[c][1].pulse;
  const par = organLv(side.organs, "parasite");
  if (par && steps.length) total = Math.round(total * [1.5, 1.75, 2][par - 1]);
  const bonded = uniq(steps.flatMap((s) => s.bits.map((b) => b.uid)));
  return { steps, total: steps.length ? total : scrap, scrap, bonded };
}

// ---- the fight: a race to drain its Core before it chews through your Body ----
// Each pull: the unit shows you where it will bite and how hard. You spin, then
// nudge, hold and re-pull, sacrifice and bleed. Cash in: every bond scores
// straight off its Core, then it bites, and your front row blocks with its Hide.
// You get PULLS0 pulls; after that it's overtime, and every bite gets worse.
function botSide(def) {
  const side = { specs: {}, strands: [], off: [], held: [], organs: [], temp: {} };
  const tmp = { next: 100000 };
  side.strands = def.strands.map((r) => r.map((sp) => { const s = makeSpec(tmp, sp); side.specs[s.uid] = s; return s.uid; }));
  side.off = side.strands.map(() => 0); side.held = side.strands.map(() => false);
  return side;
}
// a fight read back from a save shares the run's specimens and organs again
export function relink(run) { const f = run.fight; if (!f?.me || !run.machine) return null; f.me.specs = run.specs; f.me.organs = run.machine.organs; return f; }
export function startFight(run, uid) {
  const def = UNITS[uid];
  const m = run.machine;
  const me = { specs: run.specs, strands: m.strands.map((s) => [...s]), off: m.strands.map(() => 0), held: m.strands.map(() => false), organs: m.organs, temp: {} };
  const known = !!metaOf(run).known[uid], core = known ? Math.round(def.core * (1 - KNOWN_CUT)) : def.core;
  run.fight = {
    unit: uid, core, coreMax: core, known, pull: 0, pulls: PULLS0, charge: CHARGE0, bonus: perk(run, "spark"),
    me, bot: botSide(def), st: "ready", intent: [], hurt: 0, cara: {}, molted: {}, sedated: false,
    gone: [], fry: [], darts: [], clamp: null, harvest: null, shoved: null, bled: false, nudged: 0, last: null, log: [],
    fuses: [], loads: 0, at: "it", known1: null, lead: false, nerve: 0,
    lesson: !run.story.taught && !run.story.fuses, // the first fight anybody has: no fuses till the third pull
  };
  run.story.taught = 1;
  const G = metaOf(run).grudge;
  if (G?.unit === uid) { const s = makeSpec({ next: 200000 }, G.s.sp, { ...G.s, sigils: [...G.s.sigils], fams: [...G.s.fams] }); run.fight.grudge = G.s; run.fight.bot.specs[s.uid] = s; run.fight.bot.strands[0][0] = s.uid; }
  run.phase = "fight";
  return run.fight;
}
// the trick it's running this pull (THE GARDENER changes its trick every pull)
// the unit as it is now: THE ORIGINAL has a second form
export const defOf = (f) => { const d = UNITS[f.unit]; return f.phase && d.phase2 ? { ...d, ...d.phase2 } : d; };
const trickOf = (f) => { if (f.sedated) return null; const t = defOf(f).trick; return t === "cycle" ? f.season : t === "mirror" && !f.immune ? null : t; };
export const trickNow = (f) => trickOf(f);
export const capNow = (run) => capOf(run.machine.organs);
export const overtime = (f) => Math.max(0, f.pull - f.pulls);
export const canNudge = (run, c) => run.fight?.st === "spun" && run.fight.charge >= 1 && c !== run.fight.clamp;
export const canRespin = (run) => run.fight?.st === "spun" && run.fight.charge >= 2 && run.fight.me.held.some((h, c) => !h && c !== run.fight.clamp && c !== run.fight.frost);

// ---- the fuses ----
// The unit lays a rack of them on the table, so many live and so many dead, and
// loads it where you can't see the order. Every cash-in blows the next one. You
// choose who's on the end of the cable: clamped to IT, a live one doubles what
// your bonds do; clamped to YOU, a dead one earths you, so nothing it does this
// pull lands, and a live one stops your heart for a bit.
// Nerve: every time you put the cable on yourself and live, the next live one
// that goes into it hits a times harder. A live one on you, and it's gone.
export const joltOf = (f) => (f.lead ? FUSE.lead : FUSE.jolt) + (f.nerve || 0);
// what comes off its Core without a bond is sized to the unit
export const scaleOf = (f) => Math.max(1, f.coreMax / 3000);
export const liveLeft = (f) => f.fuses.filter(Boolean).length;
export const deadLeft = (f) => f.fuses.length - liveLeft(f);
export const oddsLive = (f) => (f.known1 != null ? +f.known1 : f.fuses.length ? liveLeft(f) / f.fuses.length : 0);
function loadFuses(run, f) {
  const d = defOf(f).fuses || FUSE.rack, k = f.loads++;
  let [live, dead] = d[Math.min(k, d.length - 1)];
  if (k >= d.length) { const n = live + dead; live = clamp(live + ri(run, 3) - 1, 1, n - 1); dead = n - live; } // after the ones it always plays, it varies
  const rack = [...Array(live).fill(true), ...Array(dead).fill(false)];
  for (let i = rack.length - 1; i > 0; i--) { const j = ri(run, i + 1); [rack[i], rack[j]] = [rack[j], rack[i]]; }
  f.fuses = rack; f.loaded = { live, dead }; f.shown = { live, dead };
}
export function clampTo(run, who) { const f = run.fight; if (!f || !f.fuses.length || (f.st !== "aim" && f.st !== "spun")) return false; f.at = who === "me" ? "me" : "it"; return true; }

// Where it means to bite this pull, and how hard: it gets angrier as the fight goes on.
function rollIntent(run, f) {
  const b = defOf(f).bites, lanes = f.me.strands.length, over = overtime(f);
  const n = Math.min(lanes, b.n + (f.pull >= 3 ? b.more || 0 : 0) + over);
  const pool = [...Array(lanes).keys()];
  for (let i = pool.length - 1; i > 0; i--) { const j = ri(run, i + 1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, n).sort((x, y) => x - y).map((c) => ({ c, bite: b.lo + ri(run, b.hi - b.lo + 1) + Math.floor((f.pull - 1) / 2) + over * 2 }));
}
// A new pull: charge comes back, and it shows you its teeth.
export function beginPull(run) {
  const f = run.fight;
  if (f.st !== "ready") return null;
  f.pull++; run.stats.rounds++;
  f.charge = Math.min(capNow(run) + 2, Math.min(capNow(run), f.charge + 2 + (organLv(run.machine.organs, "eye") ? 1 : 0)) + f.bonus); f.bonus = 0;
  f.darted = false; f.nudged = 0; f.bled = false; f.shoved = null; f.harvest = null;
  f.me.held = f.me.held.map(() => false);
  spinSide(run, f.bot); // its jars turn too: you can see them through its chest
  f.intent = rollIntent(run, f);
  if (defOf(f).trick === "cycle") { const cy = defOf(f).cycle || CYCLE; f.season = cy[(f.pull - 1) % cy.length]; }
  f.clamp = trickOf(f) === "clamp" ? ri(run, f.me.strands.length) : null;
  f.frost = trickOf(f) === "frost" ? ri(run, f.me.strands.length) : null;
  f.at = "it"; f.known1 = null; f.lead = false; f.loaded = null;
  if (!f.fuses.length && !(f.lesson && f.pull < 3)) loadFuses(run, f);
  f.regrew = 0;
  if (trickOf(f) === "regrow" && f.pull > 1 && f.core < f.coreMax) { const g = Math.min(f.coreMax - f.core, Math.round(f.coreMax * (defOf(f).regrow || 0.1))); f.core += g; f.regrew = g; }
  f.staticked = 0;
  if (trickOf(f) === "static") { const t = Math.min(f.charge, defOf(f).static || 2); f.charge -= t; f.staticked = t; }
  f.st = "aim";
  return f;
}
export const botSpin = beginPull;
export function spin(run) {
  const f = run.fight;
  if (f.st !== "aim") return null;
  spinSide(run, f.me, f.frost != null ? f.me.strands.map((_, c) => c === f.frost) : null);
  if (trickOf(f) === "shove") { const c = ri(run, f.me.strands.length); const n = f.me.strands[c].length; f.me.off[c] = (f.me.off[c] + 1) % n; f.shoved = c; }
  f.st = "spun";
  return f;
}
export function toggleHold(run, c) { const f = run.fight; if (f.st !== "spun" || c === f.clamp || c === f.frost) return false; f.me.held[c] = !f.me.held[c]; return true; }
export function respin(run) {
  const f = run.fight;
  if (!canRespin(run)) return false;
  f.charge -= 2;
  spinSide(run, f.me, f.me.held.map((h, c) => h || c === f.clamp || c === f.frost));
  f.me.held = f.me.held.map(() => false);
  return true;
}
export function nudge(run, c, dir) {
  const f = run.fight;
  if (!canNudge(run, c)) return false;
  const n = f.me.strands[c].length;
  f.me.off[c] = (f.me.off[c] - dir + n) % n; // dir 1: the strand moves down
  f.charge -= 1; f.nudged++;
  return true;
}
// Bleed into it: 2 Body for 1 Charge, once a pull.
export const canBleed = (run) => run.fight?.st === "spun" && !run.fight.bled && run.body > 2;
export function bleed(run) { if (!canBleed(run)) return false; run.body -= 2; run.fight.bled = true; run.fight.charge += 1; return true; }
// Sacrifice a specimen in your window: it's gone for the rest of the fight (it
// grows back after), and you get 2 Charge.
export function canSacrifice(run, uid) {
  const f = run.fight;
  if (f?.st !== "spun") return false;
  const c = windowOf(f.me).findIndex((col) => col.includes(uid));
  return c >= 0 && f.me.strands[c].length > MIN_STRAND;
}
export function sacrifice(run, uid) {
  if (!canSacrifice(run, uid)) return 0;
  const f = run.fight, s = f.me.specs[uid];
  const c = windowOf(f.me).findIndex((col) => col.includes(uid));
  const strand = f.me.strands[c], i = strand.indexOf(uid);
  if (has(s, "bloom")) { const add = resonant(s, "thornbloom") ? 8 : 4; for (const j of [i - 1, i + 1]) { const u = strand[(j + strand.length) % strand.length]; if (u !== uid) f.me.temp[u] = (f.me.temp[u] || 0) + add; } }
  strand.splice(i, 1);
  if (f.me.off[c] >= strand.length) f.me.off[c] = 0;
  f.gone.push(uid);
  f.charge = Math.min(capNow(run) + 2, f.charge + 2);
  const gut = run.machine.organs.find((o) => o.id === "gut"); if (gut) gut.n = (gut.n || 0) + gut.l;
  scavenge(f, 1);
  return 2;
}
function scavenge(f, n) {
  for (const u of f.me.strands.flat()) { const s = f.me.specs[u]; if (!has(s, "scavenger")) continue; const step = resonant(s, "feeding") ? 2 : 1; f.scav ||= {}; const got = Math.min(n * step, 6 - (f.scav[u] || 0)); if (got > 0) { f.scav[u] = (f.scav[u] || 0) + got; f.me.temp[u] = (f.me.temp[u] || 0) + got; } }
}

// Its bites against your front row, as they'd land now. Changes nothing.
function bitesOf(run, f, mg) {
  const O = run.machine.organs, out = { hits: [], toMe: 0, toCore: 0, cara: [], molt: [] };
  const front = (c) => mg[c]?.[1];
  for (const it of f.darted ? [] : f.intent) {
    let t = it.c; const K = scaleOf(f);
    if (!has(front(t)?.s, "lure")) for (const d of [-1, 1]) { const x = front(it.c + d); if (x && !x.dead && has(x.s, "lure")) { t = it.c + d; break; } }
    const e = front(t), h = { c: it.c, t, bite: it.bite, block: 0, thru: it.bite, why: [] };
    if (e && !e.dead) {
      const s = e.s;
      if (has(s, "venom")) { h.bite = Math.max(0, h.bite - (resonant(s, "neurotoxin") ? 4 : 2)); h.why.push("venom"); }
      h.block = e.hide;
      h.thru = Math.max(0, h.bite - h.block);
      if (has(s, "ink") && t === it.c) { h.thru = 0; h.why.push("ink"); }
      if (h.thru > 0 && has(s, "carapace") && !f.cara[s.uid]) { h.thru = 0; out.cara.push(s.uid); h.why.push("carapace"); }
      if (h.thru > 0 && has(s, "molt") && !f.molted[s.uid]) { h.thru = 0; out.molt.push(s.uid); h.why.push("molt"); }
      if (e.bite > 0) { h.back = Math.round(e.bite * 15 * K); out.toCore += h.back; } // it bites back
      if (has(s, "barbed") && h.bite > 0) { const k = resonant(s, "urchin") ? 30 : 10; out.toCore += Math.round(h.bite * k * K); h.why.push("barbed"); }
      if (has(s, "implode") && h.thru > 0) { out.toCore += Math.round(60 * K); h.why.push("implode"); }
    } else h.why.push(e?.dead ? "gone" : "open");
    out.toMe += h.thru; out.hits.push(h);
  }
  const lung = organLv(O, "lung"); if (out.toMe > 0 && lung) out.toMe = Math.max(0, out.toMe - (lung === 3 ? 2 : 1));
  const thorn = organLv(O, "thorn"); if (out.toMe > 0 && thorn) out.toCore += Math.round(25 * thorn * scaleOf(f));
  return out;
}
// The pull as it would land now: what scores, what gets through. Changes nothing.
// live: suppose the next fuse is live (or not). The screen shows you both.
// plating and leech are a slice of its Core, so they matter on every floor
export const platingOf = (f) => Math.round((defOf(f).plating || 0.01) * f.coreMax);
export const leechOf = (f) => Math.round((defOf(f).leech || 0.01) * f.coreMax);
export function preview(run, live = false) {
  const f = run.fight, onMe = f.at === "me", jolt = live ? joltOf(f) : 1;
  const mg = cellsOf(f.me, f, true);
  let harvest = null;
  if (trickOf(f) === "harvest") { for (const col of mg) for (const e of col) if (!harvest || e.pulse > harvest.pulse) harvest = e; if (harvest) harvest.dead = "harvested"; }
  const me = scoreSide(f.me, mg);
  // plating: every bond loses its first slice
  let plated = 0;
  let mirrored = 0;
  if (trickOf(f) === "mirror") { for (const st of me.steps) if (st.kind === f.immune) { st.cut = st.out; st.why = "mirror"; mirrored += st.out; st.out = 0; } me.total = Math.max(0, me.total - mirrored); }
  if (trickOf(f) === "plating") { const P = platingOf(f); for (const st of me.steps) { const cut = Math.min(st.out, P); st.cut = cut; st.out -= cut; plated += cut; } me.total = Math.max(0, me.total - plated); }
  const fw = trickOf(f) === "firewall" ? defOf(f).firewall || 0 : 0;
  const earthed = onMe && !live, shock = onMe && live ? (f.lead ? FUSE.shock * 2 : FUSE.shock) : 0;
  const bites = earthed ? { hits: [], toMe: 0, toCore: 0, cara: [], molt: [] } : bitesOf(run, f, mg);
  const surge = onMe ? 1 : jolt, raw = me.total;
  me.total = Math.round(me.total * surge);
  let bondHit = Math.max(0, me.total - fw);
  const levy = trickOf(f) === "levy" ? Math.round(bondHit * (defOf(f).levy || 0.25)) : 0;
  bondHit -= levy;
  // leech: what gets through, it drinks back
  const leech = trickOf(f) === "leech" ? bites.toMe * leechOf(f) : 0;
  const toBot = Math.max(0, bondHit + bites.toCore - leech);
  return { me, mg, harvest: harvest && [harvest.c, harvest.r], firewall: Math.min(fw, me.total), plated, mirrored, levy, leech, bondHit, bites, toBot, toMe: bites.toMe + shock, score: me.total, raw, surge, live, onMe, earthed, shock };
}
export function damage() { return 0; } // the old 1-5 squash is gone: scores land as they are

// Cash in: the bonds score straight off its Core, then it bites.
export function lock(run) {
  const f = run.fight;
  if (f.st !== "spun") return null;
  // the bonds land first. If that's enough, the lever never gets thrown
  const flat = preview(run, false), early = f.core - flat.bondHit <= 0, nofuse = !early && !f.fuses.length, live = early || nofuse ? false : !!f.fuses.shift();
  const p = early ? flat : preview(run, live);
  p.early = early; p.nofuse = nofuse;
  f.known1 = null;
  // kill it with your bonds alone and it never gets to bite
  p.bitten = f.core - p.bondHit > 0;
  if (!p.bitten) { p.toBot = p.bondHit; p.toMe = p.shock; p.leech = 0; p.bites = { hits: [], toMe: 0, toCore: 0, cara: [], molt: [] }; }
  const O = run.machine.organs, mineW = windowOf(f.me);
  for (const k of p.bites.cara) if (!resonant(f.me.specs[k], "shed")) f.cara[k] = 1;
  for (const k of p.bites.molt) if (!resonant(f.me.specs[k], "lazarus")) f.molted[k] = 1;
  let heal = 0;
  for (const u of p.me.bonded) {
    const s = f.me.specs[u];
    if (has(s, "siphon")) f.bonus += resonant(s, "gills") ? 2 : 1;
    if (has(s, "regrow")) heal += 1;
    if (has(s, "leech")) heal += 2;
    if (has(s, "devour")) { f.me.temp[u] = (f.me.temp[u] || 0) + 2; if (resonant(s, "apex")) s.pulse += 1; }
    if (has(s, "spawner")) {
      const c = mineW.findIndex((col) => col.includes(u));
      if (c >= 0 && f.me.strands[c].length < MAX_STRAND + 2) { const fry = addSpec(run, "fry", resonant(s, "nursery") ? { sigils: ["shoal"] } : {}); f.me.strands[c].push(fry); f.fry.push(fry); }
    }
  }
  for (const col of p.mg) { const e = col[1]; if (!e.dead && has(e.s, "pump")) f.bonus += resonant(e.s, "gills") ? 2 : 1; }
  if (p.earthed) { run.stats.earthed = (run.stats.earthed || 0) + 1; f.bonus += FUSE.earth; f.nerve = Math.min(FUSE.nerve, (f.nerve || 0) + 1); }
  else if (p.live) { p.spent = f.nerve || 0; f.nerve = 0; }
  if (p.toMe > 0) { f.hurt++; scavenge(f, 1); if (organLv(O, "thorn") === 2) heal += 1; }
  else if (organLv(O, "lung") === 2) heal += 1;
  if (organLv(O, "parasite")) run.body -= 1;
  // gorge: whatever its bites get through, it eats, for the rest of the fight
  p.gorged = [];
  if (trickOf(f) === "gorge") for (const h of p.bites.hits) {
    if (h.thru <= 0) continue;
    const e = p.mg[h.t]?.[1]; if (!e || e.dead || !e.s) continue;
    const st = f.me.strands[h.t], i = st.indexOf(e.s.uid); if (i < 0 || st.length <= MIN_STRAND) continue;
    st.splice(i, 1); if (f.me.off[h.t] >= st.length) f.me.off[h.t] = 0; f.gone.push(e.s.uid); p.gorged.push({ c: h.t, uid: e.s.uid, name: e.s.name });
  }
  // mirror: next pull it's immune to whatever hit it hardest
  if (defOf(f).trick === "mirror") { const top = p.me.steps.filter((x) => x.out > 0).sort((a, b) => b.out - a.out)[0]; f.immune = top ? top.kind : null; }
  f.core -= p.toBot;
  run.body = Math.min(run.bodyMax, run.body - p.toMe + heal);
  if (p.score > run.stats.best) run.stats.best = p.score;
  if (p.me.steps.some((x) => x.kind === "colony")) run.stats.colonies++;
  p.heal = heal;
  f.last = p;
  f.log.push({ score: p.score, toBot: p.toBot, toMe: p.toMe });
  const d0 = UNITS[f.unit];
  if (f.core <= 0 && d0.phase2 && !f.phase) {
    // it wakes: the thing it was plugged into gets up
    f.phase = 1; p.woke = true; f.immune = null; f.season = null;
    f.core = f.coreMax = f.known ? Math.round(d0.phase2.core * (1 - KNOWN_CUT)) : d0.phase2.core;
    f.pulls = f.pull + PULLS0; run.body = Math.max(1, run.body); f.st = "scored";
  } else if (f.core <= 0) { f.st = "won"; run.body = Math.max(1, run.body); }
  else if (run.body <= 0) f.st = "lost";
  else f.st = "scored";
  return p;
}
export const cash = lock;
export function nextRound(run) { const f = run.fight; if (f.st === "scored") f.st = "ready"; }

// Unplug and walk away: it costs you, and the unit is back to full.
export function flee(run) {
  const f = run.fight;
  if (!f || f.st === "won" || f.st === "lost") return false;
  run.body = Math.max(1, run.body - 4);
  endFight(run);
  run.phase = "walk";
  return true;
}
function endFight(run) {
  const f = run.fight;
  for (const u of f.fry) delete run.specs[u];
  run.fight = null;
}
// The unit's dead: its power, its specimens and its organs are there for the taking.
// It's down, and there are fuses left. One more throw, at its chest: a live one
// blows it wide open and you take two things. A dead one and it locks for good.
export const canEncore = (run) => { const f = run.fight; return !!f && f.st === "won" && f.fuses.length > 0 && !f.encore && f.unit !== "original"; };
export function encore(run) { if (!canEncore(run)) return null; const f = run.fight, live = !!f.fuses.shift(); f.encore = live ? 2 : -1; return live; }
export function winFight(run) {
  const f = run.fight, picks = f.encore === 2 ? 2 : f.encore === -1 ? 0 : 1;
  const def = UNITS[f.unit];
  const over = Math.min(5, Math.floor(Math.max(0, -f.core) / f.coreMax * 10));
  const fast = f.pull <= f.pulls - 1 ? 2 : 0; // done with a pull to spare
  const reward = { bio: def.bio + over + fast, cells: def.cells, over, fast, hungry: null, hatched: [], bred: [] };
  run.bio += reward.bio; run.cells += reward.cells;
  run.dead[f.unit] = true; run.kills++; run.fights++;
  const M = metaOf(run); reward.residue = RESIDUE[f.unit] || 1; M.residue += reward.residue; M.earned += reward.residue; reward.firstKill = !M.known[f.unit]; M.known[f.unit] = 1;
  const bot = f.bot, back = f.grudge; if (back) M.grudge = null;
  endFight(run);
  reward.hatched = hatch(run);
  const bed = organLv(run.machine.organs, "bed");
  for (let i = 0; i < bed; i++) { const u = freeBreed(run); if (u) reward.bred.push(u); }
  reward.hungry = feedMachine(run);
  reward.picks = picks;
  if (!picks) { run.salvage = null; run.phase = "walk"; return reward; }
  run.salvage = makeSalvage(run, def, bot, back); run.salvage.picks = picks;
  run.phase = "salvage";
  return reward;
}
export function loseFight(run) { endFight(run); run.phase = "dead"; const M = metaOf(run); M.residue += RESIDUE.death; M.earned += RESIDUE.death; }
// A new copy wakes in the bedsit. Everything you grew died with the last one.
export function nextCopy(run) {
  const n = newRun((run.rs ^ 0x5bd1e995) | 1);
  n.copy = run.copy + 1; n.story = { ...run.story, died: (run.story.died || 0) + 1 }; n.stats.best = run.stats.best;
  n.meta = metaOf(run);
  n.bodyMax += 3 * perk(n, "skin"); n.body = n.bodyMax; n.bio += 3 * perk(n, "fat");
  // panels a copy has already solved stay solved, and what they gave is waiting
  if (run.solved.fuse) { n.solved.fuse = 1; n.cells += 2; }
  if (run.solved.gas) { n.solved.gas = 1; n.bodyMax += 5; }
  n.body = n.bodyMax;
  delete n.story.fitted; delete n.story.lift; delete n.story.mirror; delete n.story.arrived; delete n.story.lift2; delete n.story.arrived40; delete n.story.won40;
  return n;
}

// The machine is hungry: after every fight it eats a Biomass per strand. If you
// can't feed it, it eats a specimen.
export function feedMachine(run) {
  const need = run.machine.strands.length;
  if (run.bio >= need) { run.bio -= need; return { fed: need }; }
  run.bio = 0;
  const pool = run.tank.length ? run.tank : run.machine.strands.filter((s) => s.length > MIN_STRAND).flat();
  if (!pool.length) return { fed: 0, ate: null };
  const u = pickOf(run, pool), name = run.specs[u].name;
  removeSpec(run, u);
  return { fed: 0, ate: name };
}

// ---- serums ----
export function serumUsable(run, i) {
  const id = run.serums[i], it = SERUMS[id]; if (!it) return false;
  const f = run.fight;
  if (it.when === "any") return run.serums[i] === "coagulant" ? run.body < run.bodyMax : !f || f.st === "spun";
  if (it.when === "fight") return !!f && f.st !== "won" && f.st !== "lost";
  if (it.fuse && !(f?.fuses.length && (id === "puller" || f.known1 == null))) return false; // test one, don't like it, pull it
  if (id === "puller" && f.fuses.length < 2) return false;
  if (it.when === "spun") return !!f && f.st === "spun" && !(id === "lead" && f.lead);
  return false;
}
export function useSerum(run, i, target) {
  if (!serumUsable(run, i)) return false;
  const id = run.serums[i], f = run.fight;
  if (id === "adrenaline") f.charge = Math.min(capNow(run) + 2, f.charge + 2);
  else if (id === "coagulant") run.body = Math.min(run.bodyMax, run.body + 8);
  else if (id === "dart") f.darted = true;
  else if (id === "hormone") { if (!windowOf(f.me).flat().includes(target)) return false; f.me.temp[target] = (f.me.temp[target] || 0) + 6; }
  else if (id === "mutagen") { if (!run.specs[target]) return false; const r = mutateNow(run, target); run.serums.splice(i, 1); return r; }
  else if (id === "sedative") f.sedated = true;
  else if (id === "tester") f.known1 = f.fuses[0];
  else if (id === "puller") { const live = f.fuses.shift(); f.known1 = null; run.serums.splice(i, 1); return { fuse: live }; }
  else if (id === "lead") f.lead = true;
  run.serums.splice(i, 1);
  return true;
}

// ---- the lab ----
export function removeSpec(run, uid) {
  const r = strandOf(run, uid);
  if (r >= 0) run.machine.strands[r] = run.machine.strands[r].filter((u) => u !== uid);
  run.tank = run.tank.filter((u) => u !== uid);
  delete run.specs[uid];
  return true;
}
// put a new specimen somewhere: a strand with room, or the tank
function place(run, uid, prefer = null) {
  const S = run.machine.strands;
  if (prefer != null && S[prefer] && S[prefer].length < MAX_STRAND) { S[prefer].push(uid); return { strand: prefer }; }
  if (run.tank.length < MAX_TANK) { run.tank.push(uid); return { tank: true }; }
  const r = S.reduce((b, s, i) => (s.length < S[b].length ? i : b), 0);
  if (S[r].length < MAX_STRAND) { S[r].push(uid); return { strand: r }; }
  delete run.specs[uid]; return null;
}
export const canCull = (run, uid) => { const r = strandOf(run, uid); return r >= 0 ? run.machine.strands[r].length > MIN_STRAND : run.tank.includes(uid); };
export function cull(run, uid) { if (!canCull(run, uid)) return 0; removeSpec(run, uid); run.bio += COST.cull; return COST.cull; }
// move between strands and the tank (the tank is where spares wait)
export function moveSpec(run, uid, to) {
  const from = where(run, uid); if (!from) return false;
  const S = run.machine.strands;
  if (to === "tank") { if (from.tank || run.tank.length >= MAX_TANK || S[from.strand].length <= MIN_STRAND) return false; S[from.strand] = S[from.strand].filter((u) => u !== uid); run.tank.push(uid); return true; }
  if (!S[to] || S[to].length >= MAX_STRAND) return false;
  if (from.tank) run.tank = run.tank.filter((u) => u !== uid);
  else { if (from.strand === to || S[from.strand].length <= MIN_STRAND) return false; S[from.strand] = S[from.strand].filter((u) => u !== uid); }
  S[to].push(uid); return true;
}
export function shiftSpec(run, uid, d) {
  const r = strandOf(run, uid); if (r < 0) return false;
  const s = run.machine.strands[r], i = s.indexOf(uid), j = (i + d + s.length) % s.length;
  [s[i], s[j]] = [s[j], s[i]];
  return true;
}
const buoy = (...ss) => ss.filter((s) => has(s, "buoyant")).length;
// Breed: two of one family make an offspring that hatches after your next fight.
export const shareFam = (a, b) => a.fams.some((x) => b.fams.includes(x));
export const breedCost = (run, a, b) => Math.max(1, COST.breed - buoy(run.specs[a], run.specs[b]));
export function canBreed(run, a, b) {
  const A = run.specs[a], B = run.specs[b];
  return !!A && !!B && a !== b && shareFam(A, B) && run.bio >= breedCost(run, a, b) && run.eggs.length < 3;
}
function offspring(run, A, B) {
  const P = rand(run) < 0.5 ? A : B, Q = P === A ? B : A;
  const pick = (arr) => (arr.length ? pickOf(run, arr) : null);
  const sig = uniq([pick(P.sigils), pick(Q.sigils)].filter(Boolean)).slice(0, 2);
  const o = { sp: P.sp, sp2: P.sp2, name: P.name.replace(/ F\d+$/, ""), fams: [...P.fams], pulse: Math.ceil((A.pulse + B.pulse) / 2), bite: rand(run) < 0.5 ? A.bite : B.bite, hide: Math.max(A.hide, B.hide) - (rand(run) < 0.5 ? 1 : 0), sigils: sig, gen: Math.max(A.gen, B.gen) + 1, clone: false, tumour: 0 };
  o.hide = Math.max(1, o.hide);
  o.name = `${o.name} F${o.gen}`;
  return o;
}
export function breed(run, a, b) {
  if (!canBreed(run, a, b)) return null;
  run.bio -= breedCost(run, a, b);
  const o = offspring(run, run.specs[a], run.specs[b]);
  const mutated = rand(run) < 0.2;
  run.eggs.push({ o, mutated });
  run.stats.bred++;
  return run.eggs.at(-1);
}
function hatch(run) {
  const out = [];
  for (const egg of run.eggs) {
    const uid = run.next++; const s = { uid, ...egg.o }; run.specs[uid] = s;
    let m = null; if (egg.mutated) m = applyMutation(run, s, true);
    const at = place(run, uid);
    if (at) out.push({ uid, name: s.name, mutation: m, at });
  }
  run.eggs = [];
  return out;
}
function freeBreed(run) {
  const all = allUids(run);
  for (let k = 0; k < 12; k++) {
    const a = pickOf(run, all), b = pickOf(run, all);
    if (a !== b && shareFam(run.specs[a], run.specs[b])) {
      const o = offspring(run, run.specs[a], run.specs[b]); const uid = run.next++; run.specs[uid] = { uid, ...o };
      const at = place(run, uid); return at ? { uid, name: o.name, at } : null;
    }
  }
  return null;
}
// Splice: two become one chimera, of both families, carrying up to three sigils.
export function splicePreview(run, a, b) {
  const A = run.specs[a], B = run.specs[b];
  if (!A || !B || a === b) return null;
  const all = uniq([...A.sigils, ...B.sigils]);
  // keep sigils that make a resonance first
  const res = Object.values(RES).filter((r) => all.includes(r.a) && all.includes(r.b));
  const keep = uniq([...res.flatMap((r) => [r.a, r.b]), ...all]).slice(0, 3);
  const nm = (s) => s.name.replace(/ F\d+$/, "").split(/[ -]/).pop();
  return {
    sp: A.sp, sp2: A.sp2 && A.sp2 !== B.sp ? A.sp2 : B.sp === A.sp ? null : B.sp,
    name: A.sp === B.sp && !A.sp2 && !B.sp2 ? `${A.name.replace(/ F\d+$/, "")}+` : `${nm(A)}-${nm(B)}`,
    fams: uniq([...A.fams, ...B.fams]).slice(0, 2), pulse: Math.max(A.pulse, B.pulse) + Math.ceil(Math.min(A.pulse, B.pulse) / 2), bite: Math.max(A.bite, B.bite), hide: Math.max(A.hide, B.hide),
    sigils: keep, gen: Math.max(A.gen, B.gen), clone: false, tumour: Math.max(A.tumour || 0, B.tumour || 0) ? 1 : 0, res: resOf(keep),
  };
}
export function canSplice(run, a, b) {
  if (!splicePreview(run, a, b) || run.bio < COST.splice) return false;
  const rb = strandOf(run, b);
  return rb < 0 || run.machine.strands[rb].length > MIN_STRAND;
}
export function splice(run, a, b) {
  if (!canSplice(run, a, b)) return null;
  const p = splicePreview(run, a, b);
  run.bio -= COST.splice;
  const A = run.specs[a];
  Object.assign(A, { sp: p.sp, sp2: p.sp2, name: p.name, fams: p.fams, pulse: p.pulse, bite: p.bite, hide: p.hide, sigils: p.sigils, gen: p.gen, clone: false, tumour: p.tumour });
  removeSpec(run, b);
  run.stats.spliced++;
  return A;
}
// Mutate: expose one specimen to the bath.
export const canMutate = (run, uid) => !!run.specs[uid] && run.bio >= COST.mutate;
export function mutate(run, uid) { if (!canMutate(run, uid)) return null; run.bio -= COST.mutate; return mutateNow(run, uid); }
function mutateNow(run, uid) { run.stats.mutated++; return applyMutation(run, run.specs[uid], false); }
function applyMutation(run, s, goodOnly) {
  const table = goodOnly ? MUTATE.filter((m) => m.good) : MUTATE;
  let x = rand(run) * table.reduce((a, m) => a + m.p, 0), m = table[0];
  for (const t of table) { if (x < t.p) { m = t; break; } x -= t.p; }
  const res = { id: m.id, name: m.name };
  if (m.id === "sigil") {
    const pool = Object.keys(SIG).filter((k) => !s.sigils.includes(k));
    const k = pickOf(run, pool);
    if (s.sigils.length >= 3) s.sigils.shift();
    s.sigils.push(k); res.sigil = k;
  }
  if (m.id === "pulse") s.pulse += 3;
  if (m.id === "body") { s.bite += 1; s.hide += 1; }
  if (m.id === "fam") { const to = pickOf(run, FAMS.filter((x) => !s.fams.includes(x))); s.fams = [to, ...s.fams.slice(1)]; res.fam = to; }
  if (m.id === "tumour") s.tumour = (s.tumour || 0) + 1;
  return res;
}
// Excise a tumour (the splicer can cut one out).
export function excise(run, uid) { const s = run.specs[uid]; if (!s || !s.tumour || run.bio < COST.mutate) return false; run.bio -= COST.mutate; s.tumour--; return true; }
// Clone: an exact copy, a little thinner-skinned.
export const cloneCost = (run, uid) => Math.max(1, COST.clone - buoy(run.specs[uid]));
export const canClone = (run, uid) => !!run.specs[uid] && run.bio >= cloneCost(run, uid);
export function cloneSpec(run, uid) {
  if (!canClone(run, uid)) return null;
  run.bio -= cloneCost(run, uid);
  const A = run.specs[uid], n = run.next++;
  run.specs[n] = { ...A, uid: n, sigils: [...A.sigils], fams: [...A.fams], clone: true, hide: Math.max(1, A.hide - 1) };
  const at = place(run, n, strandOf(run, uid));
  return at ? { uid: n, at } : null;
}
// Grow a strand: a 4th, then a 5th.
export const strandCost = (run) => COST.strand[run.machine.strands.length] ?? null;
export const canGrowStrand = (run) => run.machine.strands.length < 5 && run.cells >= strandCost(run);
export function growStrand(run) {
  if (!canGrowStrand(run)) return false;
  run.cells -= strandCost(run);
  run.machine.strands.push(NEW_STRAND[run.machine.strands.length - 3].map((sp) => addSpec(run, sp)));
  return true;
}
export const canAddSlot = (run) => run.machine.slots < MAX_SLOTS && run.cells >= COST.slot;
export function addSlot(run) { if (!canAddSlot(run)) return false; run.cells -= COST.slot; run.machine.slots++; return true; }
// Organs: graft one from the bag, take one out, feed one to level it.
export function graft(run, i) { const o = run.bag[i]; if (!o || run.machine.organs.length >= run.machine.slots) return false; run.bag.splice(i, 1); run.machine.organs.push(o); return true; }
export function swapOrgan(run, i, j) { const a = run.bag[i], b = run.machine.organs[j]; if (!a || !b) return false; run.machine.organs[j] = a; run.bag[i] = b; return true; }
export function ungraft(run, i) { const o = run.machine.organs[i]; if (!o || run.bag.length >= 3) return false; run.machine.organs.splice(i, 1); run.bag.push(o); return true; }
export const feedCost = (o) => COST.feed[o.l] ?? null;
export function canFeed(run, i) { const o = run.machine.organs[i]; return !!o && o.l < 3 && run.bio >= feedCost(o); }
export function feedOrgan(run, i) { if (!canFeed(run, i)) return false; const o = run.machine.organs[i]; run.bio -= feedCost(o); o.l++; return true; }
export const organText = (o) => ORGANS[o.id].text(o.l, o);
// Heal at the med bay: a power cell buys 6 Body.
export const canHeal = (run) => run.cells >= 1 && run.body < run.bodyMax;
export function heal(run) { if (!canHeal(run)) return false; run.cells -= 1; run.body = Math.min(run.bodyMax, run.body + COST.heal); return true; }
// Tanks around the complex: crack one open and take what's inside, or render it down.
export function tankOffer(run, key, tier = "common") {
  run.taken[key] ||= { sp: pickOf(run, POOL[tier]), done: false };
  return run.taken[key];
}
export function takeTank(run, key) { const t = run.taken[key]; if (!t || t.done) return null; const uid = addSpec(run, t.sp); const at = place(run, uid); if (!at) return null; t.done = true; return { uid, at }; }
export function renderTank(run, key) { const t = run.taken[key]; if (!t || t.done) return 0; t.done = true; run.bio += COST.render + 1; return COST.render + 1; }

// ---- the upgrade: pick one of three out of the unit ----
// Every win offers three clear upgrades, each with what it does to an ordinary
// pull worked out beforehand: a specimen, something for the Symbiont's body,
// and a piece of lab work done for nothing.
export function applyOffer(run, o) {
  const m = run.machine;
  switch (o.type) {
    case "organ": { const org = { id: o.id, l: 1 }; if (m.organs.length < m.slots) m.organs.push(org); else if (run.bag.length < 3) run.bag.push(org); else return null; return { organ: o.id }; }
    case "feed": { const g = m.organs[o.i]; if (!g || g.l >= 3) return null; g.l++; return { organ: g.id }; }
    case "spec": {
      if (o.swap != null) { // it takes a weaker one's place; that one goes to the tank (or back into the Symbiont)
        const st = m.strands[o.strand], k = st?.indexOf(o.swap); if (!st || k < 0) return null;
        const uid = addSpec(run, o.sp); st[k] = uid;
        if (run.tank.length < MAX_TANK) run.tank.push(o.swap); else { delete run.specs[o.swap]; run.bio += COST.cull; }
        return { uid, at: { strand: o.strand }, swapped: o.swap };
      }
      const uid = addSpec(run, o.sp); const at = place(run, uid, o.strand ?? null); return at ? { uid, at } : null;
    }
    case "back": { const uid = run.next++; run.specs[uid] = { ...o.s, uid, sigils: [...o.s.sigils], fams: [...o.s.fams], clone: false, tumour: 0 }; const at = place(run, uid, o.strand ?? null); return at ? { uid, at } : null; }
    case "clone": { if (!run.specs[o.uid]) return null; run.bio += cloneCost(run, o.uid); return cloneSpec(run, o.uid); }
    case "splice": { run.bio += COST.splice; const r = splice(run, o.a, o.b); if (!r) { run.bio -= COST.splice; return null; } return { uid: r.uid }; }
    case "strand": { if (m.strands.length >= 5) return null; run.cells += strandCost(run); return growStrand(run) ? { strand: m.strands.length } : null; }
    case "serum": { if (run.serums.length >= MAX_SERUMS) return null; run.serums.push(o.id); return { serum: o.id }; }
    case "heal": { run.bodyMax += 4; run.body = run.bodyMax; return { heal: true }; }
    case "seq": { run.bio += COST.sequence; return sequence(run, o.uid, o.sig) ? { uid: o.uid } : null; }
  }
  return null;
}
// What the Symbiont's ordinary pull would be after an offer (null if it can't be done).
export function offerOdds(run, o, n = 400, bites = false) {
  const c = JSON.parse(JSON.stringify(run)); c.fight = null; c.salvage = null;
  if (!applyOffer(c, o)) return null;
  return oddsOf(c, n, bites);
}
function bestOf(run, cands, n = 200) {
  let best = null, bm = -1;
  for (const o of cands) { const r = offerOdds(run, o, n); if (r && r.mid > bm) { bm = r.mid; best = o; } }
  return best;
}
function makeSalvage(run, def, bot, back) {
  const m = run.machine;
  const own = new Set([...m.organs, ...run.bag].map((o) => o.id));
  const shuffle = (xs) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(run) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // the body: a new organ, a grown one, or a new strand
  const body = () => {
    const opts = [];
    const pool = ORGAN_POOL.filter((k) => !own.has(k));
    if (pool.length && (m.organs.length < m.slots || run.bag.length < 3)) opts.push(() => ({ type: "organ", id: pickOf(run, pool) }));
    const growable = m.organs.map((g, i) => [g, i]).filter(([g]) => g.l < 3);
    if (growable.length) opts.push(() => { const [g, i] = pickOf(run, growable); return { type: "feed", i, id: g.id }; });
    if (m.strands.length < 5 && (def.boss || rand(run) < 0.3)) opts.push(() => ({ type: "strand" }));
    return opts.length ? pickOf(run, opts)() : { type: "serum", id: pickOf(run, SERUM_POOL) };
  };
  // a specimen: the unit's own, or something rarer it was carrying, put where it does most
  const specimen = () => {
    const sp = !def.boss && rand(run) < 0.45 ? bot.specs[pickOf(run, bot.strands.flat())].sp : pickOf(run, rand(run) < 0.35 ? POOL.rare : POOL.uncommon);
    const cands = [];
    m.strands.forEach((st, i) => {
      if (st.length < MAX_STRAND) cands.push({ type: "spec", sp, strand: i });
      for (const u of st) cands.push({ type: "spec", sp, strand: i, swap: u, swapName: run.specs[u].name });
    });
    return bestOf(run, cands, 150) || { type: "spec", sp };
  };
  // lab work, free: the best clone or the best of a few splices
  const lab = () => {
    const uids = m.strands.flat();
    if (rand(run) < 0.55) {
      const reps = [...new Map(uids.map((u) => [run.specs[u].sp + (run.specs[u].sp2 || ""), u])).values()];
      const o = bestOf(run, shuffle(reps).slice(0, 8).map((uid) => ({ type: "clone", uid })));
      if (o) return o;
    }
    const pairs = [];
    for (let k = 0; k < 14 && pairs.length < 6; k++) { const a = pickOf(run, uids), b = pickOf(run, [...uids, ...run.tank]); if (a !== b && splicePreview(run, a, b)) pairs.push({ type: "splice", a, b }); }
    return bestOf(run, pairs) || { type: "serum", id: pickOf(run, SERUM_POOL) };
  };
  const opts = [body(), specimen(), lab()];
  if (perk(run, "look")) opts.push(rand(run) < 0.5 ? specimen() : lab());
  if (run.body * 2 < run.bodyMax) opts[2] = { type: "heal" };
  else if (!def.boss && rand(run) < 0.2) opts[1] = { type: "serum", id: pickOf(run, SERUM_POOL) };
  if (back) opts.unshift(bestOf(run, m.strands.map((st, i) => i).filter((i) => m.strands[i].length < MAX_STRAND).map((i) => ({ type: "back", s: back, strand: i }))) || { type: "back", s: back });
  const was = oddsOf(run, 400, true);
  for (const o of opts) { const r = offerOdds(run, o, 400, true); o.now = r && { mid: r.mid, top: r.top, kinds: r.kinds, hurt: r.hurt }; }
  return { opts, was: { mid: was.mid, top: was.top, kinds: was.kinds, hurt: was.hurt }, taken: false };
}
export function canSalvage(run, i) {
  const o = run.salvage?.opts[i]; if (!o) return false;
  if (o.type === "organ") return run.machine.organs.length < run.machine.slots || run.bag.length < 3;
  if (o.type === "serum") return run.serums.length < MAX_SERUMS;
  if (o.type === "clone") return !!run.specs[o.uid];
  if (o.type === "splice") return !!run.specs[o.a] && !!run.specs[o.b];
  if (o.type === "spec" && o.swap != null) return run.machine.strands[o.strand]?.includes(o.swap);
  return true;
}
export function takeSalvage(run, i) {
  if (!canSalvage(run, i)) return false;
  const sv = run.salvage, got = applyOffer(run, sv.opts[i]);
  if ((sv.picks || 1) > 1) { // the chest's still open: what's left, and what it'd do now
    sv.picks--; sv.opts.splice(i, 1); const was = oddsOf(run, 400, true); sv.was = { mid: was.mid, top: was.top, kinds: was.kinds, hurt: was.hurt };
    for (const o of sv.opts) { const r = canSalvage(run, sv.opts.indexOf(o)) ? offerOdds(run, o, 400, true) : null; o.now = r && { mid: r.mid, top: r.top, kinds: r.kinds, hurt: r.hurt }; }
    return got;
  }
  run.salvage = null; run.phase = "walk";
  return got;
}
export function skipSalvage(run) { run.bio += 4; run.salvage = null; run.phase = "walk"; }

export const floorOf = (run) => FLOORS[run.floor || 1];
export const floorClear = (run) => floorOf(run).units.every((k) => run.dead[k]);
// ---- the Sequencer (floor 2): write the sigil you want, from three it offers ----
export function seqOffer(run, uid) {
  const s = run.specs[uid]; if (!s) return [];
  run.seq ||= {};
  if (!run.seq[uid]) {
    const pool = Object.keys(SIG).filter((k) => !s.sigils.includes(k));
    const out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(ri(run, pool.length), 1)[0]);
    run.seq[uid] = out;
  }
  return run.seq[uid];
}
export const canSequence = (run, uid) => !!run.specs[uid] && run.bio >= COST.sequence;
// write sig into it; if it already has three, drop the one at index drop
export function sequence(run, uid, sig, drop = 0) {
  const s = run.specs[uid];
  if (!canSequence(run, uid) || !seqOffer(run, uid).includes(sig)) return null;
  run.bio -= COST.sequence;
  if (s.sigils.length >= 3) s.sigils.splice(drop, 1);
  s.sigils.push(sig);
  delete run.seq[uid];
  run.stats.mutated++;
  return s;
}
// What your Symbiont does on an ordinary pull, no nudges: so you can see what a
// change in the lab did. Its own dice, so the numbers hold still while you look.
export function oddsOf(run, n = 400, bites = false) {
  const m = run.machine; if (!m) return null;
  let t = 0x2545f491;
  const r = () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), t | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const side = { specs: run.specs, strands: m.strands, off: [], held: [], organs: m.organs, temp: {} };
  const kinds = {}, scores = [], F = floorOf(run), D = UNITS[F.units.find((k) => !run.dead[k]) || F.boss]; let hurt = 0;
  const ff = { hurt: 0, cara: {}, molted: {}, coreMax: D.core, intent: [] }, L = m.strands.length, nb = Math.min(L, D.bites.n), mid = (D.bites.lo + D.bites.hi) / 2;
  for (let i = 0; i < n; i++) {
    side.off = m.strands.map((st) => Math.floor(r() * st.length));
    const g = cellsOf(side, ff, true), sc = scoreSide(side, g);
    if (bites) { const c0 = Math.floor(r() * L); ff.intent = Array.from({ length: nb }, (_, k) => ({ c: (c0 + k * (nb > 1 ? Math.max(1, Math.floor(L / nb)) : 1)) % L, bite: mid })); hurt += bitesOf(run, ff, g).toMe; }
    scores.push(sc.total);
    for (const k of new Set(sc.steps.map((x) => x.kind))) kinds[k] = (kinds[k] || 0) + 1;
  }
  scores.sort((a, b) => a - b);
  return { hurt: bites ? Math.round(hurt / n * 10) / 10 : null, mid: scores[Math.floor(n / 2)], top: scores[Math.floor(n * 0.9)], kinds: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, Math.round((v / n) * 100)])) };
}
export { cellsOf, bitesOf };
