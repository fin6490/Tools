// engine.js — VALE's rules, with no screen. The Symbiont on your arm: strands
// of living specimens, bonds that score Pulse × Surge, the front row that
// fights, organs that scale it, and the lab that breeds, splices, mutates and
// clones what's on it. Everything that changes a run goes through here, so a
// script can play it as well as a person.
import { speciesOf, SIG, RES, resOf, BONDS, LEN, LINES, STARTER, NEW_STRAND, MIN_STRAND, MAX_STRAND, MAX_TANK, POOL, MUTATE, COST, ORGANS, ORGAN_POOL, SLOTS0, MAX_SLOTS, SERUMS, SERUM_POOL, MAX_SERUMS, UNITS, FLOOR_UNITS, BODY0, CHARGE0, CAP0, FAMS } from "./data.js?v=vc1";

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
    v: 3, rs: seed, next: 1, copy: 1, body: BODY0, bodyMax: BODY0, bio: 2, cells: 0,
    specs: {}, machine: null, tank: [], serums: ["coagulant"], bag: [], eggs: [], fights: 0,
    dead: {}, kills: 0, phase: "walk", fight: null, salvage: null, story: {}, solved: {}, taken: {}, pos: null,
    stats: { best: 0, rounds: 0, colonies: 0, bred: 0, spliced: 0, mutated: 0 }, ...extra,
  };
}
// In the fitting bay: the Symbiont takes the port.
export function fitMachine(run) {
  if (run.machine) return;
  run.machine = { strands: STARTER.map((r) => r.map((sp) => addSpec(run, sp))), organs: [], slots: SLOTS0 };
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
    if (mine && has(s, "frenzy")) pulse += 3 * (f.lost || 0);
    let bite = s.bite, hide = s.hide;
    if (r === 1) { bite += organLv(organs, "venom"); if (has(s, "pressurised")) hide += 2; if (resonant(s, "urchin")) hide += 0; }
    return { uid, s, c, r, pulse: Math.max(0, pulse), bite, hide, dead: null };
  }));
}

// The front row fights: both sides bite at once. Returns who died and why.
function clash(f, mg, bg) {
  const ev = { meDead: [], botDead: [], pierce: 0, kills: [], meKills: [], direct: { me: 0, bot: 0 }, bites: [] };
  const lanes = Math.max(mg.length, bg.length);
  const front = (g, c) => (g[c] ? g[c][1] : null);
  // who bites whom: your lane c bites theirs; a Lure in the next lane draws the bite
  const target = (attG, defG, c) => {
    if (!defG[c]) return null;
    for (const d of [-1, 1]) { const t = front(defG, c + d); if (t && !t.dead && has(t.s, "lure") && !has(front(defG, c)?.s, "lure")) return c + d; }
    return c;
  };
  const hits = { me: {}, bot: {} }; // defender lane -> [attacker cells]
  for (let c = 0; c < lanes; c++) {
    const m = front(mg, c), o = front(bg, c);
    if (m && !m.dead) { if (!bg[c]) { ev.direct.bot += m.bite; } else { const t = target(mg, bg, c); (hits.bot[t] ||= []).push(m); } }
    if (o && !o.dead) { if (!mg[c]) { ev.direct.me += o.bite; } else { const t = target(bg, mg, c); (hits.me[t] ||= []).push(o); } }
  }
  const resolve = (defG, H, side) => {
    const dead = [];
    for (const [lane, atts] of Object.entries(H)) {
      const d = front(defG, +lane); if (!d || d.dead) continue;
      let bite = 0, venom = 0;
      for (const a of atts) {
        if (has(d.s, "ink") && a.c === d.c) continue; // ink: the one opposite can't bite it
        bite += a.bite;
        if (has(a.s, "venom")) venom += resonant(a.s, "neurotoxin") ? 4 : 2;
      }
      if (bite <= 0) continue;
      ev.bites.push({ side, lane: +lane, bite, from: atts.map((a) => a.c) });
      if (has(d.s, "carapace") && !f.cara[side + d.uid]) { f.caraUsed.push(side + d.uid); continue; }
      const urchin = resonant(d.s, "urchin");
      if (urchin) for (const a of atts) dead.push({ cell: a, by: "urchin" });
      if (bite >= Math.max(1, d.hide - venom)) {
        if (has(d.s, "molt") && (resonant(d.s, "lazarus") || !f.molted[side + d.uid])) { f.moltUsed.push(side + d.uid); continue; }
        dead.push({ cell: d, by: "bite", atts });
      }
    }
    return dead;
  };
  const md = resolve(mg, hits.me, "me"), bd = resolve(bg, hits.bot, "bot");
  const kill = (x, list) => { if (!x.cell.dead) { x.cell.dead = x.by; list.push(x.cell); } };
  // a cell killed in the clash on your side is listed under meDead, and so on
  for (const x of md) { if (x.by === "urchin") kill(x, ev.botDead); else kill(x, ev.meDead); }
  for (const x of bd) { if (x.by === "urchin") kill(x, ev.meDead); else kill(x, ev.botDead); }
  // barbs and implosions, then what the killers get
  for (const x of [...md, ...bd]) {
    if (x.by !== "bite") continue;
    const mineDied = md.includes(x), otherG = mineDied ? bg : mg, list = mineDied ? ev.botDead : ev.meDead;
    if (has(x.cell.s, "barbed")) for (const a of x.atts) if (!a.dead) { a.dead = "barbed"; list.push(a); }
    if (has(x.cell.s, "implode") && otherG[x.cell.c]) for (const r of [0, 2]) { const t = otherG[x.cell.c][r]; if (!t.dead) { t.dead = "implode"; list.push(t); } }
    if (!mineDied) for (const a of x.atts) { ev.meKills.push(a.uid); if (has(a.s, "piercing")) ev.pierce++; }
  }
  return ev;
}

// The best bond on one line: the longest stretch from the left that's worth most.
export function bondOf(cells) {
  if (cells.some((e) => e.dead)) return null;
  const n = cells.length;
  const swarm = (e) => has(e.s, "swarm");
  const keys = uniq(cells.flatMap((e) => speciesKeys(e.s)));
  const clone = cells.every(swarm) || keys.some((k) => cells.every((e) => swarm(e) || speciesKeys(e.s).includes(k)));
  const fam = FAMS.some((fm) => cells.every((e) => e.s.fams.includes(fm)));
  const b = cells.map((e) => e.bite);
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

// ---- the duel ----
function botSide(def) {
  const side = { specs: {}, strands: [], off: [], held: [], organs: def.organs.map((o) => ({ ...o })), temp: {} };
  const tmp = { next: 100000 };
  side.strands = def.strands.map((r) => r.map((sp) => { const s = makeSpec(tmp, sp); side.specs[s.uid] = s; return s.uid; }));
  side.off = side.strands.map(() => 0); side.held = side.strands.map(() => false);
  return side;
}
export function startFight(run, uid) {
  const def = UNITS[uid];
  const m = run.machine;
  const me = { specs: run.specs, strands: m.strands.map((s) => [...s]), off: m.strands.map(() => 0), held: m.strands.map(() => false), organs: m.organs, temp: {} };
  run.fight = {
    unit: uid, core: def.core, coreMax: def.core, round: 0, charge: CHARGE0 + (organLv(m.organs, "eye") ? 1 : 0), bonus: 0,
    me, bot: botSide(def), st: "ready", lost: 0, cara: {}, caraUsed: [], molted: {}, moltUsed: [], sedated: false,
    gone: [], fry: [], darts: [], clamp: null, harvest: null, shoved: null, bled: false, nudged: 0, last: null, log: [],
  };
  run.phase = "fight";
  return run.fight;
}
const trickOf = (f) => (f.sedated ? null : UNITS[f.unit].trick);
export const capNow = (run) => capOf(run.machine.organs);
export const canNudge = (run, c) => run.fight?.st === "spun" && run.fight.charge >= 1 && c !== run.fight.clamp;
export const canRespin = (run) => run.fight?.st === "spun" && run.fight.charge >= 2 && run.fight.me.held.some((h, c) => !h && c !== run.fight.clamp);

// A new round: the unit spins first, and you see what it's got.
export function botSpin(run) {
  const f = run.fight;
  if (f.st !== "ready") return null;
  f.round++; run.stats.rounds++;
  if (f.round > 1) f.charge = Math.min(capNow(run), f.charge + 1 + (organLv(run.machine.organs, "eye") ? 1 : 0));
  f.charge = Math.min(capNow(run) + 2, f.charge + f.bonus); f.bonus = 0;
  f.darts = []; f.nudged = 0; f.bled = false; f.shoved = null; f.harvest = null;
  f.me.held = f.me.held.map(() => false);
  spinSide(run, f.bot);
  if (trickOf(f) === "reroll") {
    const a = [...f.bot.off], pa = botAlone(f);
    spinSide(run, f.bot);
    if (botAlone(f) < pa) f.bot.off = a;
  }
  f.clamp = trickOf(f) === "clamp" ? ri(run, f.me.strands.length) : null;
  f.botPre = botAlone(f);
  f.st = "botspun";
  return f;
}
function botAlone(f) { return scoreSide(f.bot, cellsOf(f.bot, f, false)).total; }
export function spin(run) {
  const f = run.fight;
  if (f.st !== "botspun") return null;
  spinSide(run, f.me);
  if (trickOf(f) === "shove") { const c = ri(run, f.me.strands.length); const n = f.me.strands[c].length; f.me.off[c] = (f.me.off[c] + 1) % n; f.shoved = c; }
  f.st = "spun";
  return f;
}
export function toggleHold(run, c) { const f = run.fight; if (f.st !== "spun" || c === f.clamp) return false; f.me.held[c] = !f.me.held[c]; return true; }
export function respin(run) {
  const f = run.fight;
  if (!canRespin(run)) return false;
  f.charge -= 2;
  spinSide(run, f.me, f.me.held.map((h, c) => h || c === f.clamp));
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
// Bleed into it: 2 Body for 1 Charge, once a round.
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

// The round as it would land now: the front row's fight, both scores, the damage. Changes nothing.
export function preview(run) {
  const f = run.fight;
  const save = { cu: f.caraUsed.length, mu: f.moltUsed.length };
  const mg = cellsOf(f.me, f, true), bg = cellsOf(f.bot, f, false);
  // the unit's harvest: your best cell in the window is out of the round
  let harvest = null;
  if (trickOf(f) === "harvest") { for (const col of mg) for (const e of col) if (!harvest || e.pulse > harvest.pulse) harvest = e; if (harvest) harvest.dead = "harvested"; }
  for (const [c] of f.darts) if (bg[c]) bg[c][1].dead = "dart";
  const ev = clash(f, mg, bg);
  const caraUsed = f.caraUsed.slice(save.cu), moltUsed = f.moltUsed.slice(save.mu);
  f.caraUsed.length = save.cu; f.moltUsed.length = save.mu;
  const me = scoreSide(f.me, mg), bot = scoreSide(f.bot, bg);
  const out = { me, bot, mg, bg, ev, harvest: harvest && [harvest.c, harvest.r], who: null, dmg: 0, toBot: 0, toMe: 0, caraUsed, moltUsed };
  const lung = organLv(run.machine.organs, "lung");
  if (me.total > bot.total) { out.who = "me"; out.dmg = damage(me.total, bot.total); out.toBot += out.dmg; }
  else if (bot.total > me.total) { out.who = "bot"; out.dmg = damage(bot.total, me.total) + (UNITS[f.unit].hit || 0); out.toMe += out.dmg; }
  out.toBot += ev.pierce + ev.direct.bot;
  out.toMe += ev.direct.me;
  if (out.toMe > 0 && lung) out.toMe = Math.max(out.who === "bot" ? 1 : 0, out.toMe - (lung === 3 ? 2 : 1));
  const thorn = organLv(run.machine.organs, "thorn");
  if (out.toMe > 0 && thorn) out.toBot += thorn === 3 ? 2 : 1;
  return out;
}
export function damage(w, l) { return clamp(Math.ceil(Math.log2((w + 20) / (l + 20))), 1, 5); }

// Lock it in: the front row fights, both sides score, whoever lost bleeds.
export function lock(run) {
  const f = run.fight;
  if (f.st !== "spun") return null;
  const p = preview(run);
  const O = run.machine.organs, mineW = windowOf(f.me);
  for (const k of p.caraUsed) f.cara[k] = 1;
  for (const k of p.moltUsed) f.molted[k] = 1;
  // carapaces that grow back, and things that molt every round
  for (const u of mineW.flat()) { const s = f.me.specs[u]; if (resonant(s, "shed")) delete f.cara["me" + u]; }
  // what the front row did
  const deaths = p.ev.meDead.length + p.ev.botDead.length;
  if (deaths) scavenge(f, deaths);
  for (const u of p.ev.meKills) { const s = f.me.specs[u]; if (has(s, "devour")) { f.me.temp[u] = (f.me.temp[u] || 0) + 2; if (resonant(s, "apex")) s.pulse += 2; } }
  // what the bonds did
  let heal = 0;
  for (const u of p.me.bonded) {
    const s = f.me.specs[u];
    if (has(s, "siphon")) f.bonus += resonant(s, "gills") ? 2 : 1;
    if (has(s, "regrow")) heal += 1;
    if (has(s, "leech") && p.who === "me") heal += 2;
    if (has(s, "spawner")) {
      const c = mineW.findIndex((col) => col.includes(u));
      if (c >= 0 && f.me.strands[c].length < MAX_STRAND + 2) { const fry = addSpec(run, "fry", resonant(s, "nursery") ? { sigils: ["shoal"] } : {}); f.me.strands[c].push(fry); f.fry.push(fry); }
    }
  }
  for (const col of p.mg) { const e = col[1]; if (!e.dead && has(e.s, "pump")) f.bonus += resonant(e.s, "gills") ? 2 : 1; }
  if (p.who === "me" && organLv(O, "lung") === 2) heal += 1;
  if (p.toMe > 0 && organLv(O, "thorn") === 2) heal += 1;
  if (organLv(O, "parasite")) run.body -= 1;
  f.core -= p.toBot;
  run.body = Math.min(run.bodyMax, run.body - p.toMe + heal);
  if (p.who === "bot") f.lost++;
  if (p.me.total > run.stats.best) run.stats.best = p.me.total;
  if (p.me.steps.some((x) => x.kind === "colony")) run.stats.colonies++;
  p.heal = heal;
  f.last = p;
  f.log.push({ me: p.me.total, bot: p.bot.total, who: p.who, toBot: p.toBot, toMe: p.toMe });
  if (f.core <= 0) f.st = "won";
  else if (run.body <= 0) f.st = "lost";
  else f.st = "scored";
  return p;
}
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
export function winFight(run) {
  const f = run.fight;
  const def = UNITS[f.unit];
  const over = Math.max(0, -f.core);
  const reward = { bio: def.bio + over, cells: def.cells, hungry: null, hatched: [], bred: [] };
  run.bio += reward.bio; run.cells += reward.cells;
  run.dead[f.unit] = true; run.kills++; run.fights++;
  const bot = f.bot;
  endFight(run);
  reward.hatched = hatch(run);
  const bed = organLv(run.machine.organs, "bed");
  for (let i = 0; i < bed; i++) { const u = freeBreed(run); if (u) reward.bred.push(u); }
  reward.hungry = feedMachine(run);
  run.salvage = makeSalvage(run, def, bot);
  run.phase = "salvage";
  return reward;
}
export function loseFight(run) { endFight(run); run.phase = "dead"; }
// A new copy wakes in the bedsit. Everything you grew died with the last one.
export function nextCopy(run) {
  const n = newRun((run.rs ^ 0x5bd1e995) | 1);
  n.copy = run.copy + 1; n.story = { ...run.story, died: (run.story.died || 0) + 1 }; n.stats.best = run.stats.best;
  delete n.story.fitted; delete n.story.lift; delete n.story.mirror;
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
  const it = SERUMS[run.serums[i]]; if (!it) return false;
  const f = run.fight;
  if (it.when === "any") return run.serums[i] === "coagulant" ? run.body < run.bodyMax : !f || f.st === "spun";
  if (it.when === "fight") return !!f && f.st !== "won" && f.st !== "lost";
  if (it.when === "spun") return !!f && f.st === "spun";
  return false;
}
export function useSerum(run, i, target) {
  if (!serumUsable(run, i)) return false;
  const id = run.serums[i], f = run.fight;
  if (id === "adrenaline") f.charge = Math.min(capNow(run) + 2, f.charge + 2);
  else if (id === "coagulant") run.body = Math.min(run.bodyMax, run.body + 8);
  else if (id === "dart") { if (target == null || !f.bot.strands[target]) return false; f.darts.push([target]); }
  else if (id === "hormone") { if (!windowOf(f.me).flat().includes(target)) return false; f.me.temp[target] = (f.me.temp[target] || 0) + 6; }
  else if (id === "mutagen") { if (!run.specs[target]) return false; const r = mutateNow(run, target); run.serums.splice(i, 1); return r; }
  else if (id === "sedative") f.sedated = true;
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
    fams: uniq([...A.fams, ...B.fams]).slice(0, 2), pulse: Math.max(A.pulse, B.pulse, A.pulse + B.pulse - 2), bite: Math.max(A.bite, B.bite), hide: Math.max(A.hide, B.hide),
    sigils: keep, gen: Math.max(A.gen, B.gen), clone: false, tumour: Math.max(A.tumour || 0, B.tumour || 0) ? 1 : 0, res: resOf(keep),
  };
}
export function canSplice(run, a, b) {
  if (!splicePreview(run, a, b) || run.bio < COST.splice) return false;
  const rb = strandOf(run, b);
  return rb < 0 || run.machine.strands[rb].length > MIN_STRAND || strandOf(run, a) === rb;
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

// ---- salvage: pick one thing out of the unit ----
function makeSalvage(run, def, bot) {
  const own = new Set([...run.machine.organs, ...run.bag].map((o) => o.id));
  const organ = () => { const pool = ORGAN_POOL.filter((k) => !own.has(k)); const id = pickOf(run, pool.length ? pool : ORGAN_POOL); own.add(id); return { type: "organ", id }; };
  const specimen = () => { const s = bot.specs[pickOf(run, bot.strands.flat())]; return { type: "spec", sp: s.sp }; };
  const wild = () => ({ type: "spec", sp: pickOf(run, rand(run) < 0.3 ? POOL.rare : POOL.uncommon) });
  const serum = () => ({ type: "serum", id: pickOf(run, SERUM_POOL) });
  const opts = def.boss ? [organ(), organ(), wild()] : [rand(run) < 0.65 ? organ() : serum(), wild(), rand(run) < 0.5 ? specimen() : serum()];
  return { opts, taken: false };
}
export function canSalvage(run, i) {
  const o = run.salvage?.opts[i]; if (!o) return false;
  if (o.type === "organ") return run.machine.organs.length < run.machine.slots || run.bag.length < 3;
  if (o.type === "serum") return run.serums.length < MAX_SERUMS;
  return true;
}
export function takeSalvage(run, i) {
  if (!canSalvage(run, i)) return false;
  const o = run.salvage.opts[i];
  let got = true;
  if (o.type === "organ") { const org = { id: o.id, l: 1 }; if (run.machine.organs.length < run.machine.slots) run.machine.organs.push(org); else run.bag.push(org); }
  if (o.type === "serum") run.serums.push(o.id);
  if (o.type === "spec") { const uid = addSpec(run, o.sp); got = place(run, uid); }
  run.salvage = null; run.phase = "walk";
  return got;
}
export function skipSalvage(run) { run.bio += 3; run.salvage = null; run.phase = "walk"; }

export const floorClear = (run) => FLOOR_UNITS.every((k) => run.dead[k]);
export { cellsOf };
