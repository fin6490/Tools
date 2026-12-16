// engine.js — VALE's rules, with no screen. The machine on your arm (its reels,
// paylines, mods), the duel with a robot's machine, the body it's wired into,
// the pockets, the fence and Dex's bench. Everything that changes a run goes
// through here, so a script can play it as well as a person.
import { MARKS, KINDS, LEN, LINES, ZIG_LINES, CARDS, STARTER, NEW_REEL, STOCK, STAMPS, TRIGS, EFFS, PART_TRIGS, PART_EFFS, MODS, MOD_POOL, ITEMS, ITEM_POOL, MAX_ITEMS, MAX_PARTS, UPGRADES, ROBOTS } from "./data.js?v=vb1";

export const LEVELS = [0, 3, 7, 12, 18]; // xp for card levels 1-5
export const MIN_REEL = 3, MAX_REEL = 8;
export const BODY0 = 20;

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

// ---- cards ----
export function makeCard(run, id, extra = {}) {
  const c = CARDS[id];
  return { uid: run.next++, id, name: c.name, mark: c.mark, val: c.val, abs: c.ab ? [c.ab] : [], stamp: c.stamp || null, xp: 0, uses: 0, ...extra };
}
export const levelOf = (c) => { let l = 1; for (let i = 1; i < LEVELS.length; i++) if (c.xp >= LEVELS[i]) l = i + 1; return l; };
export const nextLevelAt = (c) => LEVELS[levelOf(c)] ?? null;
export const boostOf = (c) => 2 * (levelOf(c) - 1); // +2 Current a level
export const has = (c, ab) => !!c && c.abs.includes(ab);
export const card = (run, uid) => run.cards[uid];
export const allUids = (run) => run.machine.reels.flat();
export const reelOf = (run, uid) => run.machine.reels.findIndex((r) => r.includes(uid));

// ---- a run: one copy of you, from the bedsit to the lift ----
export function newRun(seed = (Date.now() % 2147483647) | 1, extra = {}) {
  const run = {
    v: 2, rs: seed, next: 1, copy: 1, cash: 3, cells: 0, body: BODY0, bodyMax: BODY0,
    cards: {}, machine: null, items: ["fuse"], parts: [], tune: { mark: 0, run: 0, set: 0, live: 0, jack: 0 },
    dead: {}, kills: 0, phase: "walk", fight: null, shop: null, salvage: null, story: {}, solved: {}, pos: null,
    stats: { best: 0, rounds: 0, jackpots: 0 }, ...extra,
  };
  return run;
}
// Dex fits the machine into the port in your arm.
export function fitMachine(run) {
  if (run.machine) return;
  run.machine = { reels: STARTER.map((r) => r.map((id) => addCard(run, id))), mods: [], slots: 3, cap: 4 };
}
function addCard(run, id, extra) { const c = makeCard(run, id, extra); run.cards[c.uid] = c; return c.uid; }
export function flag(run, k) { let n = 0; for (const m of run.machine?.mods || []) n += MODS[m.id]?.flag?.[k] || 0; return n; }
export const capOf = (run) => run.machine.cap + flag(run, "cap");

// ---- a machine, either side of a fight ----
// side = { cards, strips, off, held, burned, mods, tune, zig, cash }
function sideCells(side) {
  return side.strips.map((s, c) => [0, 1, 2].map((r) => s[(((side.off[c] + r) % s.length) + s.length) % s.length]));
}
function anchorOff(side, c) {
  const s = side.strips[c];
  const i = s.findIndex((u) => has(side.cards[u], "anchor") && !side.burned[u]);
  return i < 0 ? null : (i - 1 + s.length) % s.length;
}
function spinSide(run, side, keep) {
  side.strips.forEach((s, c) => {
    if (keep && keep[c]) return;
    const a = anchorOff(side, c);
    side.off[c] = a ?? ri(run, s.length);
  });
}
const linesOf = (side) => (side.zig ? [...LINES, ...ZIG_LINES] : LINES);

// What each cell counts as this round: mark and value, Wild, a Copy, or dead.
// `kill` is a list of [col,row] cells knocked out from outside (lanes, tricks, items).
function effGrid(side, kill = [], pins = []) {
  const w = sideCells(side);
  const g = w.map(() => []);
  for (let c = 0; c < w.length; c++) for (let r = 0; r < 3; r++) {
    const cd = side.cards[w[c][r]];
    let e = { card: cd, mark: cd.mark, val: cd.val, wild: cd.stamp === "wild" || has(cd, "key") };
    if (has(cd, "copy") && c > 0 && !g[c - 1][r].dead) { const l = g[c - 1][r]; e = { card: cd, mark: l.mark, val: l.val, wild: l.wild, copied: true }; }
    if (pins.some(([pc, pr]) => pc === c && pr === r)) e.wild = true;
    if (side.burned[cd.uid]) e = { card: cd, dead: "burned", mark: null, val: 0 };
    if (kill.some(([kc, kr]) => kc === c && kr === r)) e = { card: cd, dead: e.dead || "killed", mark: null, val: 0 };
    g[c][r] = e;
  }
  return g;
}
export function lineKind(cells) {
  if (cells.some((e) => e.dead)) return null;
  const mk = MARKS.find((m) => cells.every((e) => e.wild || e.mark === m)) || null;
  const v = cells.map((e) => e.val);
  const set = v.every((x) => x === v[0]);
  const up = v.every((x, i) => i === 0 || x === v[i - 1] + 1), dn = v.every((x, i) => i === 0 || x === v[i - 1] - 1);
  const run = up || dn;
  const kind = mk && set ? "jack" : mk && run ? "live" : set ? "set" : run ? "run" : mk ? "mark" : null;
  return kind ? { kind, mark: mk } : null;
}
const kindPay = (tune, k, len) => {
  const K = KINDS[k], t = tune[k] || 0;
  return { cur: Math.round((K.cur + K.up[0] * t) * LEN[len].cur), volt: K.volt + K.up[1] * t + LEN[len].volt };
};
// The best way a line pays: the longest stretch from the left that's worth most.
function bestLine(side, g, L) {
  const n = g.length;
  let best = null;
  for (let len = n; len >= 3; len--) {
    const cells = L.rows.slice(0, len).map((r, c) => g[c][r]);
    const k = lineKind(cells);
    if (!k) continue;
    const p = kindPay(side.tune, k.kind, len);
    const val = p.cur * p.volt;
    if (!best || val > best.val) best = { ...k, len, val, pay: p };
  }
  return best;
}

// Score one side's window without changing anything. `og` is the grid opposite
// (for the lane cards), `ctx` what the mods need to know about the round.
export function scoreSide(side, g, og, ctx = {}, temp = {}) {
  const steps = [];
  const flat = g.flat();
  const count = (f) => flat.filter((e) => !e.dead && f(e)).length;
  let CUR = 0, VOLT = 1, cash = 0, heal = 0;
  const mults = [];
  const hits = { tide: 0, coin: 0, spark: 0, bone: 0, run: 0, set: 0, diag: 0, long: 0, full: 0, mark: 0, live: 0, jack: 0 };
  const scoredTimes = {};
  let centre = false;
  const mid = Math.floor(g.length / 2);
  for (const L of linesOf(side)) {
    const b = bestLine(side, g, L);
    if (!b) continue;
    const step = { line: L.id, name: L.name, rows: L.rows.slice(0, b.len), len: b.len, kind: b.kind, mark: b.mark, cur: b.pay.cur, volt: b.pay.volt, bits: [] };
    for (let c = 0; c < b.len; c++) {
      const e = g[c][L.rows[c]], cd = e.card;
      const reps = 1 + (cd.stamp === "echo" ? 1 : 0) + (has(cd, "mirror") ? 1 : 0);
      for (let rep = 0; rep < reps; rep++) {
        const bit = { uid: cd.uid, cell: [c, L.rows[c]], cur: e.val + boostOf(cd), volt: 0, mult: 1, cash: 0, note: rep ? "again" : "" };
        if (cd.stamp === "lead") bit.cur += 10;
        if (cd.stamp === "wire") bit.volt += 3;
        if (cd.stamp === "gilt") bit.cash += 1;
        if (cd.stamp === "glass") bit.mult *= 2;
        for (const ab of cd.abs) {
          if (ab === "letter") bit.volt += count((x) => x.mark === "bone" || x.wild);
          if (ab === "seven") bit.mult *= 1.5;
          if (ab === "magpie") bit.cash += 1;
          if (ab === "diver") bit.cur += 3 * count((x) => x.card.uid !== cd.uid && (x.mark === "tide" || x.wild));
          if (ab === "fusebox") bit.mult *= 2;
          if (ab === "bell" && (b.kind === "set" || b.kind === "jack")) bit.mult *= 3;
          if (ab === "medic") heal += 1;
          if (ab === "leech" && og && og[c]) { const o = og[c][L.rows[c]]; if (o && !o.dead) { bit.cur += 3 * o.val; bit.note = "leech"; } }
        }
        step.cur += bit.cur; step.volt += bit.volt; cash += bit.cash;
        if (bit.mult !== 1) mults.push(bit.mult);
        scoredTimes[cd.uid] = (scoredTimes[cd.uid] || 0) + 1;
        step.bits.push(bit);
      }
      if (c === mid && L.rows[c] === 1) centre = true;
    }
    CUR += step.cur; VOLT += step.volt;
    if (b.mark) hits[b.mark]++;
    hits[b.kind]++;
    if (b.kind === "live") hits.run++;
    if (b.kind === "jack") hits.set++;
    if (L.diag) hits.diag++;
    if (b.len >= 4) hits.long++;
    if (b.len >= 5) hits.full++;
    steps.push(step);
  }
  // no line: the machine still turns over, a little, on the middle row
  let scrap = 0;
  if (!steps.length) { for (let c = 0; c < g.length; c++) if (!g[c][1].dead) scrap += g[c][1].val; }
  const lineCur = CUR, lineVolt = VOLT;
  for (const m of mults) VOLT *= m;
  const mctx = { ...hits, first: ctx.first ? 1 : 0, low: ctx.low ? 1 : 0, nudge: ctx.nudged || 0, held: ctx.held || 0, burned: ctx.burned || 0, centre: centre ? 1 : 0, lane: ctx.lanes || 0, always: 1 };
  const modSteps = [];
  let xpBonus = 0;
  if (temp.cur && steps.length) { CUR += temp.cur; }
  (side.mods || []).forEach((mod, mi) => {
    const def = mod.custom ? mod : MODS[mod.id];
    if (!def) return;
    const st = { mi, cur: 0, volt: 0, mult: 1, cash: 0, xp: 0 };
    if (steps.length) {
      for (const [t, eff, amt] of def.fx || []) {
        const n = mctx[t] || 0;
        if (!n) continue;
        if (eff === "cur") st.cur += amt * n;
        if (eff === "volt") st.volt += amt * n;
        if (eff === "mult") st.mult *= Math.pow(amt, n);
        if (eff === "cash") st.cash += amt * n;
        if (eff === "xp") st.xp += amt * n;
      }
      if (mod.id === "compound") st.mult *= mod.m || 1;
      if (mod.id === "greed") st.volt += Math.floor((side.cash || 0) / 5);
      if (mod.id === "lean") st.volt += 3 * Math.max(0, 15 - (ctx.cards || 15));
    }
    CUR += st.cur; VOLT += st.volt; VOLT *= st.mult; cash += st.cash; xpBonus += st.xp;
    if (st.cur || st.volt || st.mult !== 1 || st.cash || st.xp) modSteps.push(st);
  });
  if (temp.mult && steps.length) VOLT *= temp.mult;
  VOLT = Math.round(VOLT * 100) / 100;
  const power = steps.length ? Math.floor(CUR * VOLT) : scrap;
  return { steps, modSteps, lineCur, lineVolt, mults, CUR, VOLT, power, scrap, cash, heal, scoredTimes, xpBonus };
}

// ---- the duel ----
export function startFight(run, rid) {
  const def = ROBOTS[rid];
  const bot = { cards: {}, strips: [], off: [], held: [], burned: {}, mods: def.mods.map((m) => ({ ...m })), tune: { ...def.tune }, zig: 0, cash: 0 };
  let n = 100000;
  bot.strips = def.reels.map((r) => r.map((id) => { const c = makeCard({ next: n++ }, id); bot.cards[c.uid] = c; return c.uid; }));
  bot.off = bot.strips.map(() => 0); bot.held = bot.strips.map(() => false);
  const me = { cards: run.cards, strips: run.machine.reels, off: run.machine.reels.map(() => 0), held: run.machine.reels.map(() => false), burned: {}, mods: run.machine.mods, tune: run.tune, zig: flag(run, "zig"), cash: run.cash };
  run.fight = { rid, core: def.core, coreMax: def.core, round: 0, charge: Math.min(capOf(run), 2 + flag(run, "charge")), me, bot, st: "ready", nudged: 0, heldMax: 0, burnedN: 0, temp: {}, pins: [], emp: null, last: null, log: [] };
  run.phase = "fight";
  return run.fight;
}
const trick = (f) => ROBOTS[f.rid].trick;
export const canNudge = (run) => run.fight?.st === "spun" && run.fight.charge >= 1 && trick(run.fight) !== "clamp";
export const canRespin = (run) => run.fight?.st === "spun" && run.fight.charge >= 2 && run.fight.me.held.some((h) => !h);

// A new round: the robot spins first, and you see what it's got.
export function botSpin(run) {
  const f = run.fight;
  if (f.st !== "ready") return null;
  f.round++; run.stats.rounds++;
  if (f.round > 1) f.charge = Math.min(capOf(run), f.charge + 1);
  f.temp = {}; f.pins = []; f.emp = null; f.nudged = 0; f.heldMax = 0;
  f.me.held = f.me.held.map(() => false);
  const t = trick(f);
  if (t === "push" && f.round > 1) {
    // it keeps the reel whose middle card is highest
    const g = effGrid(f.bot); let bi = 0;
    g.forEach((col, c) => { if (col[1].val > g[bi][1].val) bi = c; });
    spinSide(run, f.bot, f.bot.strips.map((_, c) => c === bi));
    f.bot.held = f.bot.strips.map((_, c) => c === bi);
  } else {
    spinSide(run, f.bot);
    f.bot.held = f.bot.strips.map(() => false);
  }
  if (t === "cycle") {
    const a = [...f.bot.off], pa = botAlone(f).power;
    spinSide(run, f.bot);
    if (botAlone(f).power < pa) f.bot.off = a;
  }
  f.botPre = botAlone(f).power;
  f.st = "botspun";
  return f;
}
function botAlone(f) { return scoreSide(f.bot, effGrid(f.bot), null, { first: f.round === 1 }); }
export function spin(run) {
  const f = run.fight;
  if (f.st !== "botspun") return null;
  spinSide(run, f.me);
  f.st = "spun";
  return f;
}
export function toggleHold(run, c) { const f = run.fight; if (f.st !== "spun") return false; f.me.held[c] = !f.me.held[c]; return true; }
export function respin(run) {
  const f = run.fight;
  if (!canRespin(run)) return false;
  f.charge -= 2;
  f.heldMax = Math.max(f.heldMax, f.me.held.filter(Boolean).length);
  spinSide(run, f.me, f.me.held);
  f.me.held = f.me.held.map(() => false);
  return true;
}
export function nudge(run, c, dir) {
  const f = run.fight;
  if (!canNudge(run)) return false;
  const s = f.me.strips[c];
  f.me.off[c] = (f.me.off[c] - dir + s.length) % s.length; // dir 1: the reel moves down
  f.charge -= 1; f.nudged++;
  return true;
}
// Burn a card in your window: it's dead for the rest of the fight, and you get charge.
export function burnCard(run, uid) {
  const f = run.fight;
  if (f.st !== "spun" || f.me.burned[uid]) return 0;
  const inWin = sideCells(f.me).flat().includes(uid);
  if (!inWin) return 0;
  f.me.burned[uid] = 1; f.burnedN++;
  const got = has(run.cards[uid], "martyr") ? 3 : 1;
  f.charge = Math.min(capOf(run) + 2, f.charge + got);
  return got;
}
export const windowOf = (side) => sideCells(side);

// The round as it would land now: both grids with every lane, trick and item
// applied, both scores, and the damage. Changes nothing.
export function preview(run) {
  const f = run.fight;
  const mw = sideCells(f.me), bw = sideCells(f.bot);
  const meKill = [], botKill = [];
  // your jammers on the middle row knock out the robot's middle card opposite
  mw.forEach((col, c) => { const u = col[1]; if (has(run.cards[u], "jammer") && !f.me.burned[u] && f.bot.strips[c]) botKill.push([c, 1]); });
  if (f.emp) botKill.push(f.emp);
  let g0 = effGrid(f.me, [], f.pins);
  if (trick(f) === "repo") {
    let best = null;
    g0.forEach((col, c) => col.forEach((e, r) => { if (!e.dead && (!best || e.val > best.v)) best = { v: e.val, c, r }; }));
    if (best) meKill.push([best.c, best.r]);
  }
  const bg = effGrid(f.bot, botKill);
  const mg = effGrid(f.me, meKill, f.pins);
  // lanes: your middle card against the robot's, reel by reel
  let lanes = 0, spikes = 0;
  const laneWin = [];
  for (let c = 0; c < mg.length; c++) {
    const m = mg[c][1], o = bg[c] ? bg[c][1] : null;
    const win = !m.dead && (!o || o.dead || m.val > o.val);
    laneWin.push(win);
    if (win) lanes++;
    for (let r = 0; r < 3; r++) { const e = mg[c][r]; if (!e.dead && has(e.card, "spike") && (!bg[c] || bg[c][r].dead || e.val > bg[c][r].val)) spikes++; }
  }
  const plates = mg.flat().filter((e) => !e.dead && has(e.card, "plate")).length + flag(run, "plate");
  const cards = allUids(run).length;
  const me = scoreSide(f.me, mg, bg, { first: f.round === 1, low: run.body * 2 < run.bodyMax, nudged: f.nudged, held: Math.max(f.heldMax, f.me.held.filter(Boolean).length), burned: f.burnedN, lanes, cards }, f.temp);
  const bot = scoreSide(f.bot, bg, mg, { first: f.round === 1 });
  const out = { me, bot, mg, bg, meKill, botKill, laneWin, lanes, spikes, plates, dmg: 0, who: null };
  if (me.power > bot.power) { out.who = "me"; out.dmg = damage(me.power, bot.power) + spikes; }
  else if (bot.power > me.power) { out.who = "bot"; out.dmg = Math.max(1, damage(bot.power, me.power) - plates); }
  return out;
}
export function damage(w, l) { return clamp(Math.ceil(Math.log2((w + 20) / (l + 20))), 1, 5); }

// Lock it in: score both, hurt whoever lost, level the cards that scored.
export function lock(run) {
  const f = run.fight;
  if (f.st !== "spun") return null;
  const p = preview(run);
  const s = p.me;
  const levelled = [], gone = [];
  for (const [uid, n] of Object.entries(s.scoredTimes)) {
    const c = run.cards[uid];
    if (!c) continue;
    const before = levelOf(c);
    c.xp += n + s.xpBonus;
    if (levelOf(c) > before) levelled.push(c.uid);
    if (has(c, "battery")) c.val = Math.min(9, c.val + 1);
    if (has(c, "fusebox")) { c.uses += 1; if (c.uses >= 3) gone.push(c.uid); }
    if (c.stamp === "glass" && rand(run) < 0.25) gone.push(c.uid);
  }
  run.cash += s.cash;
  run.body = Math.min(run.bodyMax, run.body + s.heal);
  if (p.who === "me") f.core -= p.dmg;
  if (p.who === "bot") run.body -= p.dmg;
  if (s.power > run.stats.best) run.stats.best = s.power;
  if (s.steps.some((x) => x.kind === "jack")) run.stats.jackpots++;
  p.levelled = levelled; p.gone = [...new Set(gone)];
  f.last = p;
  f.log.push({ me: s.power, bot: p.bot.power, who: p.who, dmg: p.dmg });
  // burnt-out and shattered cards leave after the fight; dead for the rest of it
  for (const u of p.gone) { f.me.burned[u] = 1; (f.gone ||= []).push(u); }
  if (f.core <= 0) f.st = "won";
  else if (run.body <= 0) f.st = "lost";
  else f.st = "scored";
  return p;
}
export function nextRound(run) { const f = run.fight; if (f.st === "scored") f.st = "ready"; }

// Unplug and walk away: it costs you, and the robot is back to full.
export function flee(run) {
  const f = run.fight;
  if (!f || f.st === "won" || f.st === "lost") return false;
  run.body = Math.max(1, run.body - 3);
  endFight(run);
  run.phase = "walk";
  return true;
}
function endFight(run) {
  const f = run.fight;
  for (const u of f.gone || []) removeCard(run, u, true);
  run.fight = null;
}
// The robot's dead: its power is yours.
export function winFight(run) {
  const f = run.fight;
  const def = ROBOTS[f.rid];
  const over = Math.max(0, -f.core);
  const reward = { cash: def.cash + flag(run, "scav") + over, cells: def.cells, heal: flag(run, "syphon") };
  run.cash += reward.cash; run.cells += reward.cells;
  run.body = Math.min(run.bodyMax, run.body + reward.heal);
  run.dead[f.rid] = true; run.kills++;
  for (const m of run.machine.mods) if (m.id === "compound") m.m = Math.round(((m.m || 1) + MODS.compound.grow) * 100) / 100;
  endFight(run);
  run.salvage = makeSalvage(run, def.boss);
  if (run.shop) run.shop.stale = true;
  run.phase = "salvage";
  return reward;
}
export function loseFight(run) { endFight(run); run.phase = "dead"; }
// A new copy wakes up. Everything you built is gone with the last one.
export function nextCopy(run) {
  const keep = { copy: run.copy + 1, story: { ...run.story, died: (run.story.died || 0) + 1 }, best: run.stats.best };
  const n = newRun((run.rs ^ 0x5bd1e995) | 1);
  n.copy = keep.copy; n.story = keep.story; n.stats.best = keep.best;
  delete n.story.fitted; delete n.story.lift;
  return n;
}

// ---- items ----
export function itemUsable(run, i) {
  const it = ITEMS[run.items[i]]; if (!it) return false;
  const f = run.fight;
  if (it.when === "any") return it.tune || it.stamp ? true : run.body < run.bodyMax;
  if (it.when === "out") return !f;
  if (it.when === "fight") return !!f && f.st !== "won" && f.st !== "lost";
  if (it.when === "spun") return !!f && f.st === "spun";
  return false;
}
export function useItem(run, i, target) {
  if (!itemUsable(run, i)) return false;
  const id = run.items[i], it = ITEMS[id], f = run.fight;
  if (id === "fuse") run.body = Math.min(run.bodyMax, run.body + 6);
  else if (id === "cable") f.temp.cur = (f.temp.cur || 0) + 30;
  else if (id === "overclock") f.temp.mult = (f.temp.mult || 1) * 2;
  else if (id === "pin") { if (!target) return false; f.pins.push(target); }
  else if (id === "cell") f.charge = Math.min(capOf(run) + 2, f.charge + 2);
  else if (id === "emp") {
    const g = effGrid(f.bot); let best = null;
    g.forEach((col, c) => col.forEach((e, r) => { if (!e.dead && (!best || e.val > best.v)) best = { v: e.val, c, r }; }));
    if (best) f.emp = [best.c, best.r];
  } else if (id === "coolant") spinSide(run, f.bot, f.bot.held);
  else if (it.tune) run.tune[it.tune]++;
  else if (it.stamp) { const c = run.cards[target]; if (!c) return false; c.stamp = it.stamp; }
  else if (id === "copier") { const c = run.cards[target]; const r = reelOf(run, target); if (!c || r < 0 || run.machine.reels[r].length >= MAX_REEL) return false; const u = addCard(run, c.id, { mark: c.mark, val: c.val, abs: [...c.abs], stamp: c.stamp }); run.machine.reels[r].push(u); }
  else if (id === "solvent") { if (!removeCard(run, target)) return false; }
  else if (id === "spray") { const c = run.cards[target]; if (!c) return false; c.mark = MARKS[(MARKS.indexOf(c.mark) + 1) % 4]; }
  run.items.splice(i, 1);
  return true;
}
export function removeCard(run, uid, force = false) {
  const r = reelOf(run, uid);
  if (r < 0) return false;
  if (!force && run.machine.reels[r].length <= MIN_REEL) return false;
  run.machine.reels[r] = run.machine.reels[r].filter((u) => u !== uid);
  delete run.cards[uid];
  // a reel that burnt out below the minimum gets a blank filler
  while (run.machine.reels[r].length < MIN_REEL) run.machine.reels[r].push(addCard(run, "tooth"));
  return true;
}

// ---- building the machine ----
export function moveCard(run, uid, toReel, toIndex = null) {
  const from = reelOf(run, uid);
  if (from < 0 || !run.machine.reels[toReel]) return false;
  if (from !== toReel && (run.machine.reels[from].length <= MIN_REEL || run.machine.reels[toReel].length >= MAX_REEL)) return false;
  run.machine.reels[from] = run.machine.reels[from].filter((u) => u !== uid);
  const r = run.machine.reels[toReel];
  r.splice(toIndex == null ? r.length : clamp(toIndex, 0, r.length), 0, uid);
  return true;
}
export function shiftCard(run, uid, d) {
  const r = reelOf(run, uid); if (r < 0) return false;
  const s = run.machine.reels[r], i = s.indexOf(uid), j = i + d;
  if (j < 0 || j >= s.length) return false;
  [s[i], s[j]] = [s[j], s[i]];
  return true;
}
export function moveMod(run, i, d) { const m = run.machine.mods, j = i + d; if (j < 0 || j >= m.length) return false; [m[i], m[j]] = [m[j], m[i]]; return true; }
export const modDef = (m) => (m.custom ? m : MODS[m.id]);
export function modText(m) {
  const def = modDef(m);
  if (def.text) return m.id === "compound" ? `×${(m.m || 1).toFixed(2)} Voltage. Gains ×0.25 for every robot you kill.` : def.text;
  return (def.fx || []).map(([t, e, a]) => `${TRIGS[t].text}: ${EFFS[e].text(a)}`).join("; ") + ".";
}
export function canUpgrade(run, k) { const u = UPGRADES[k]; return u.need(run) && run.cells >= u.cost; }
export function upgrade(run, k) {
  if (!canUpgrade(run, k)) return false;
  run.cells -= UPGRADES[k].cost;
  const m = run.machine;
  if (k === "reel4" || k === "reel5") m.reels.push(NEW_REEL[k === "reel4" ? 0 : 1].map((id) => addCard(run, id)));
  if (k === "slot") m.slots++;
  if (k === "body") { run.bodyMax += 5; run.body = Math.min(run.bodyMax, run.body + 5); }
  if (k === "cap") m.cap++;
  return true;
}
export const healCost = (run) => Math.ceil((run.bodyMax - run.body) / 2);
export function heal(run) { const c = healCost(run); if (!c || run.cash < c) return false; run.cash -= c; run.body = run.bodyMax; return true; }
// Splice: the keeper takes the donor's abilities (two at most), its stamp if it
// has none, and its experience. Two of a kind make one card a value higher.
export function splice(run, keep, give) {
  const a = run.cards[keep], b = run.cards[give];
  if (!a || !b || keep === give || run.cash < 2) return false;
  if (allUids(run).length <= 3 * run.machine.reels.length) return false;
  const r = reelOf(run, give);
  if (run.machine.reels[r].length <= MIN_REEL) return false;
  run.cash -= 2;
  for (const ab of b.abs) if (!a.abs.includes(ab) && a.abs.length < 2) a.abs.push(ab);
  if (!a.stamp && b.stamp) a.stamp = b.stamp;
  a.xp += b.xp;
  if (a.mark === b.mark && a.val === b.val) a.val = Math.min(9, a.val + 1);
  removeCard(run, give);
  return true;
}
const partTier = (t) => TRIGS[t].tier;
export function craftPreview(trig, eff) { return { custom: true, id: "custom", fx: [[trig, eff, EFFS[eff].amt[partTier(trig) - 1]]] }; }
export function craft(run, ti, ei, name) {
  const t = run.parts[ti], e = run.parts[ei];
  if (!t || !e || t.kind !== "trig" || e.kind !== "eff" || run.machine.mods.length >= run.machine.slots) return false;
  const m = craftPreview(t.id, e.id);
  m.name = (name || "").trim().slice(0, 20) || autoName(t.id, e.id);
  m.cost = 6;
  run.parts = run.parts.filter((_, i) => i !== ti && i !== ei);
  run.machine.mods.push(m);
  return m;
}
export function autoName(t, e) {
  const A = { tide: "Tidal", coin: "Coin", spark: "Spark", bone: "Bone", run: "Running", set: "Matched", diag: "Crooked", long: "Long", full: "Full", first: "Opening", low: "Desperate", nudge: "Nudging", held: "Steady", burned: "Burning", centre: "Central", lane: "Crossing" };
  const B = { cur: "Feed", volt: "Coil", mult: "Amplifier", cash: "Till", xp: "Trainer" };
  return `${A[t]} ${B[e]}`;
}

// ---- the fence: cards, mods, pockets, parts ----
function rollMod(run) { const own = new Set(run.machine.mods.map((m) => m.id)); const pool = MOD_POOL.filter((id) => !own.has(id)); return { type: "mod", id: pickOf(run, pool.length ? pool : MOD_POOL) }; }
function rollCard(run) { return { type: "card", id: pickOf(run, STOCK) }; }
function rollItem(run) { return { type: "item", id: pickOf(run, ITEM_POOL) }; }
export function rollPart(run) { return rand(run) < 0.5 ? { type: "part", kind: "trig", id: pickOf(run, PART_TRIGS) } : { type: "part", kind: "eff", id: pickOf(run, PART_EFFS) }; }
export const priceOf = (o) => o.type === "mod" ? MODS[o.id].cost : o.type === "card" ? (CARDS[o.id].cost || 3) : o.type === "item" ? ITEMS[o.id].cost : 3;
export function openShop(run) {
  if (!run.shop || run.shop.stale) { run.shop = { slots: [], restock: 2 }; stockShop(run); }
  return run.shop;
}
function stockShop(run) {
  run.shop.slots = [rollCard(run), rollCard(run), rollMod(run), rollMod(run), rollItem(run), rollItem(run), rollPart(run)].map((o) => ({ ...o, cost: priceOf(o) }));
}
export function restock(run) { const s = run.shop; if (run.cash < s.restock) return false; run.cash -= s.restock; s.restock++; stockShop(run); return true; }
export function canBuy(run, i) {
  const o = run.shop.slots[i]; if (!o || o.sold || run.cash < o.cost) return false;
  return canTake(run, o);
}
function canTake(run, o) {
  if (o.type === "mod") return run.machine.mods.length < run.machine.slots;
  if (o.type === "item") return run.items.length < MAX_ITEMS;
  if (o.type === "part") return run.parts.length < MAX_PARTS;
  if (o.type === "card") return run.machine.reels.some((r) => r.length < MAX_REEL);
  return true;
}
function take(run, o) {
  if (o.type === "mod") run.machine.mods.push({ id: o.id });
  if (o.type === "item") run.items.push(o.id);
  if (o.type === "part") run.parts.push({ kind: o.kind, id: o.id });
  if (o.type === "card") { const r = run.machine.reels.reduce((b, s, i) => (s.length < run.machine.reels[b].length ? i : b), 0); run.machine.reels[r].push(addCard(run, o.id)); return run.machine.reels[r].at(-1); }
  return true;
}
export function buy(run, i) {
  if (!canBuy(run, i)) return false;
  const o = run.shop.slots[i];
  run.cash -= o.cost; o.sold = true;
  return take(run, o);
}
export function sell(run, kind, key) {
  if (kind === "mod") { const m = run.machine.mods[key]; if (!m) return 0; const v = Math.max(1, Math.floor((m.cost || modDef(m).cost || 4) / 2)); run.machine.mods.splice(key, 1); run.cash += v; return v; }
  if (kind === "item") { if (!run.items[key]) return 0; run.items.splice(key, 1); run.cash += 1; return 1; }
  if (kind === "card") { if (!removeCard(run, key)) return 0; run.cash += 1; return 1; }
  return 0;
}

// ---- salvage: pick one thing out of the robot ----
function makeSalvage(run, boss) {
  const o = boss ? [rollMod(run), rollMod(run), rollCard(run)] : [rollCard(run), rand(run) < 0.6 ? rollMod(run) : rollPart(run), rand(run) < 0.5 ? rollItem(run) : rollPart(run)];
  return { opts: o, taken: false };
}
export function canSalvage(run, i) { const o = run.salvage?.opts[i]; return !!o && canTake(run, o); }
export function takeSalvage(run, i) {
  if (!canSalvage(run, i)) return false;
  const got = take(run, run.salvage.opts[i]);
  run.salvage = null; run.phase = "walk";
  return got;
}
export function skipSalvage(run) { run.cash += 2; run.salvage = null; run.phase = "walk"; }

export const streetClear = (run) => ["tally", "pusher", "loader", "warden"].every((k) => run.dead[k]);
export { sideCells, effGrid };
