// engine.js — VALE's rules, with no screen: the reels, the paylines, the score,
// the rigs, the Daze, the gamble, the pawnshop and the workbench. Everything that
// changes the run goes through here, so it can be played by a script as well.
import { MARKS, KINDS, KIND_ORDER, LINES, V_LINES, CARDS, STARTER, STOCK, STAMPS, TRIGS, EFFS, PART_TRIGS, PART_EFFS, RIGS, RIG_POOL, TOKENS, TOKEN_POOL, STREET, DEMAND } from "./data.js?v=va1";

export const MIN_REEL = 9;
export const MAX_RIGS = 5, MAX_TOKENS = 3, MAX_PARTS = 4;
export const LEVELS = [0, 3, 7, 12, 18]; // charge needed for levels 1-5
export const DAZE = { peek: 3, blur: 5, out: 8 };

// ---- randomness that survives a save ----
export function rand(run) {
  let t = (run.rs = (run.rs + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (run, n) => Math.floor(rand(run) * n);
const pickOf = (run, a) => a[ri(run, a.length)];
function shuffle(run, a) { for (let i = a.length - 1; i > 0; i--) { const j = ri(run, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---- cards ----
export function makeCard(run, id, extra = {}) {
  const c = CARDS[id];
  return { uid: run.next++, id, name: c.name, mark: c.mark, val: c.val, abs: c.ab ? [c.ab] : [], stamp: c.stamp || null, xp: 0, uses: 0, ...extra };
}
export const levelOf = (c) => { let l = 1; for (let i = 1; i < LEVELS.length; i++) if (c.xp >= LEVELS[i]) l = i + 1; return l; };
export const nextLevelAt = (c) => LEVELS[levelOf(c)] ?? null;
export const chargeOf = (c) => 2 * (levelOf(c) - 1);
export const has = (c, ab) => c.abs.includes(ab);
export const findCard = (run, uid) => run.deck.find((c) => c.uid === uid);

// ---- a run ----
export function newRun(seed = (Date.now() % 2147483647) | 1, extra = {}) {
  const run = { v: 1, rs: seed, next: 1, round: 0, cash: 4, deck: [], rigs: [], tokens: [], parts: [], tune: { mark: 0, run: 0, set: 0, live: 0, jack: 0 }, loan: 0, mask: 0, phase: "map", rd: null, shop: null, pending: null, stats: { best: 0, pulls: 0, jackpots: 0 }, flags: {}, ...extra };
  run.deck = STARTER.map((id) => makeCard(run, id));
  return run;
}
export const blockOf = (run) => Math.min(2, Math.floor(run.round / 3));
export const accountOf = (run) => STREET[blockOf(run)].accounts[run.round % 3];

// flags summed over the rigs: extra pulls, nudges, peek...
export function flag(run, k) { let n = 0; for (const r of run.rigs) n += RIGS[r.id]?.flag?.[k] || 0; return n; }
export const maskOf = (run) => flag(run, "mask") + (run.mask || 0);
export const dazeAt = (run, k) => DAZE[k] + maskOf(run);

// ---- an account: the reels are dealt from your deck, and stay dealt till it's won ----
export function startAccount(run) {
  const b = blockOf(run), k = run.round % 3, acc = accountOf(run);
  const target = Math.round(DEMAND[b][k] * (1 + (run.loan || 0)));
  run.loan = 0;
  const order = shuffle(run, run.deck.map((c) => c.uid));
  const strips = [[], [], []];
  order.forEach((u, i) => strips[i % 3].push(u));
  run.rd = {
    target, base: target, fuse: 0, rule: acc.rule || null,
    pulls: 4 + flag(run, "pulls"), respins: Math.max(0, 2 + flag(run, "respins")), nudges: acc.rule === "clamp" ? 0 : 3 + flag(run, "nudges"),
    daze: 0, strips, off: [0, 1, 2].map((i) => ri(run, strips[i].length)), held: [false, false, false],
    st: "ready", pullNo: 0, streak: 0, nudged: 0, heldMax: 0, pend: 0, gx: 0, ga: null, loaned: false, blind: -1, blur: null, scored: {}, last: null,
  };
  run.phase = "round";
  return run.rd;
}
export const stripLen = (rd, col) => rd.strips[col].length;
export function cellUid(rd, col, row) { const s = rd.strips[col]; return s[(((rd.off[col] + row) % s.length) + s.length) % s.length]; }
export function windowUids(rd) { return [0, 1, 2].map((c) => [0, 1, 2].map((r) => cellUid(rd, c, r))); }

function settle(run, rd, col) {
  // an Anchor in a spinning reel always stops on the middle row
  const s = rd.strips[col];
  const a = s.findIndex((u) => has(findCard(run, u), "anchor"));
  rd.off[col] = a >= 0 ? (a - 1 + s.length) % s.length : ri(run, s.length);
}
function afterSpin(run, rd) {
  rd.daze += 1;
  rd.blind = rd.rule === "knock" ? pickOf(run, [0, 1, 2].filter((c) => !rd.held[c])) : -1;
  rd.blur = rd.daze >= dazeAt(run, "blur") ? [ri(run, 3), ri(run, 3)] : null;
}
export const blackedOut = (run) => run.rd && run.rd.daze >= dazeAt(run, "out");

export function spin(run) {
  const rd = run.rd;
  if (rd.st !== "ready" || rd.pulls <= 0 || blackedOut(run)) return false;
  for (let c = 0; c < 3; c++) settle(run, rd, c);
  rd.held = [false, false, false]; rd.nudged = 0; rd.heldMax = 0;
  afterSpin(run, rd);
  rd.st = "spun";
  return true;
}
export function canRespin(run) { const rd = run.rd; return rd.st === "spun" && rd.respins > 0 && rd.held.some((h) => !h) && !blackedOut(run); }
export function respin(run) {
  const rd = run.rd;
  if (!canRespin(run)) return false;
  rd.heldMax = Math.max(rd.heldMax, rd.held.filter(Boolean).length);
  for (let c = 0; c < 3; c++) if (!rd.held[c]) settle(run, rd, c);
  rd.respins--;
  rd.daze += 1 + (rd.rule === "clamp" ? 1 : 0); // chasing costs more than pulling
  afterSpin(run, rd);
  rd.held = [false, false, false];
  return true;
}
export function toggleHold(run, col) { const rd = run.rd; if (rd.st !== "spun") return false; rd.held[col] = !rd.held[col]; return true; }
export function nudge(run, col, dir) {
  const rd = run.rd;
  if (rd.st !== "spun" || rd.nudges <= 0 || rd.held[col]) return false;
  rd.off[col] += dir; rd.nudges--; rd.nudged++;
  if (rd.blind === col) rd.blind = -1;
  return true;
}

// ---- the score ----
function paylines(run) { return flag(run, "vlines") ? [...LINES, ...V_LINES] : LINES; }

// What each cell counts as: its mark and value, Wild, a Copy of its neighbour, or repossessed.
function effGrid(run, rd) {
  const w = windowUids(rd);
  let repo = null;
  if (rd.rule === "arrears") {
    let best = -1;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const v = findCard(run, w[c][r]).val; if (v > best) { best = v; repo = [c, r]; } }
  }
  const g = [[], [], []];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const card = findCard(run, w[c][r]);
    let e = { card, mark: card.mark, val: card.val, wild: card.stamp === "wild" || has(card, "key") };
    if (has(card, "copy") && c > 0) { const l = g[c - 1][r]; e = { card, mark: l.mark, val: l.val, wild: l.wild, copied: l.card.uid }; }
    if (repo && repo[0] === c && repo[1] === r) e = { card, blank: true };
    g[c][r] = e;
  }
  return { g, repo };
}
export function lineKind(cells) {
  if (cells.some((e) => e.blank)) return null;
  const mk = MARKS.find((m) => cells.every((e) => e.wild || e.mark === m)) || null;
  const v = cells.map((e) => e.val);
  const set = v[0] === v[1] && v[1] === v[2];
  // a run climbs or falls along the line, in order
  const run = (v[1] === v[0] + 1 && v[2] === v[1] + 1) || (v[1] === v[0] - 1 && v[2] === v[1] - 1);
  const kind = mk && set ? "jack" : mk && run ? "live" : set ? "set" : run ? "run" : mk ? "mark" : null;
  return kind ? { kind, mark: mk } : null;
}
export const kindPay = (run, k) => ({ cur: KINDS[k].cur + KINDS[k].up[0] * run.tune[k], volt: KINDS[k].volt + KINDS[k].up[1] * run.tune[k] });

// Work out a pull without changing anything: the steps, for the screen to play
// back one by one, and the totals.
export function scorePull(run, rd = run.rd) {
  const { g, repo } = effGrid(run, rd);
  const steps = [];
  const window = g.flat();
  const count = (f) => window.filter((e) => !e.blank && f(e)).length;
  let CUR = 0, VOLT = 1, cash = 0, daze = 0;
  const mults = [];
  const hits = { tide: 0, coin: 0, spark: 0, bone: 0, run: 0, set: 0, diag: 0, mark: 0, live: 0, jack: 0 };
  const scoredTimes = {};
  let centre = false;
  for (const L of paylines(run)) {
    const cells = L.cells.map(([c, r]) => g[c][r]);
    const k = lineKind(cells);
    if (!k) continue;
    const pay = kindPay(run, k.kind);
    const step = { line: L.id, cells: L.cells, kind: k.kind, mark: k.mark, cur: pay.cur, volt: pay.volt, bits: [] };
    for (let i = 0; i < 3; i++) {
      const e = cells[i], c = e.card;
      const reps = 1 + (c.stamp === "echo" ? 1 : 0) + (has(c, "mirror") ? 1 : 0);
      for (let rep = 0; rep < reps; rep++) {
        const bit = { uid: c.uid, cell: L.cells[i], cur: e.val + chargeOf(c), volt: 0, mult: 1, cash: 0, note: rep ? "again" : "" };
        if (c.stamp === "lead") bit.cur += 10;
        if (c.stamp === "wire") bit.volt += 3;
        if (c.stamp === "gilt") bit.cash += 1;
        if (c.stamp === "glass") bit.mult *= 2;
        for (const ab of c.abs) {
          if (ab === "letter") bit.volt += count((x) => x.mark === "bone" || x.wild);
          if (ab === "seven") bit.mult *= 1.5;
          if (ab === "magpie") bit.cash += 1;
          if (ab === "diver") bit.cur += 3 * count((x) => x.card.uid !== c.uid && (x.mark === "tide" || x.wild));
          if (ab === "fusebox") bit.mult *= 2;
          if (ab === "bell" && (k.kind === "set" || k.kind === "jack")) bit.mult *= 3;
          if (ab === "gascan") { bit.volt += 4; daze += 1; }
        }
        step.cur += bit.cur; step.volt += bit.volt; cash += bit.cash;
        if (bit.mult !== 1) mults.push(bit.mult);
        scoredTimes[c.uid] = (scoredTimes[c.uid] || 0) + 1;
        step.bits.push(bit);
      }
      if (L.cells[i][0] === 1 && L.cells[i][1] === 1) centre = true;
    }
    CUR += step.cur; VOLT += step.volt;
    if (k.mark) hits[k.mark]++;
    if (k.mark && cells.some((e) => e.wild)) for (const m of MARKS) if (m !== k.mark && cells.every((e) => e.wild || e.mark === m)) hits[m]++;
    hits[k.kind]++;
    if (k.kind === "run" || k.kind === "live") hits.run += k.kind === "live" ? 1 : 0;
    if (k.kind === "set" || k.kind === "jack") hits.set += k.kind === "jack" ? 1 : 0;
    if (L.diag) hits.diag++;
    steps.push(step);
  }
  const lineCur = CUR, lineVolt = VOLT;
  for (const m of mults) VOLT *= m;
  // the rigs, left to right
  const ctx = {
    ...hits, first: rd.pullNo === 0 ? 1 : 0, last: rd.pulls === 1 ? 1 : 0, nudge: rd.nudged, held: Math.max(rd.heldMax, rd.held.filter(Boolean).length),
    daze: rd.daze, centre: centre ? 1 : 0, streak: rd.streak, always: 1,
  };
  const rigSteps = [];
  let cashLeft = run.cash;
  const xpAll = [];
  run.rigs.forEach((rig, ri) => {
    const def = rig.custom ? rig : RIGS[rig.id];
    const st = { ri, cur: 0, volt: 0, mult: 1, cash: 0, xp: 0 };
    for (const [t, eff, amt] of def.fx || []) {
      const n = ctx[t] || 0;
      if (!n) continue;
      if (eff === "cur") st.cur += amt * n;
      if (eff === "volt") st.volt += amt * n;
      if (eff === "mult") st.mult *= Math.pow(amt, n);
      if (eff === "cash") st.cash += amt * n;
      if (eff === "xp") st.xp += amt * n;
    }
    if (rig.id === "compound") st.mult *= rig.m || 1;
    if (rig.id === "cut" && cashLeft >= 1) { st.mult *= 2; st.cash -= 1; cashLeft -= 1; }
    if (rig.id === "greed") st.volt += Math.floor(cashLeft / 4);
    if (rig.id === "lean") st.volt += 3 * Math.max(0, 12 - run.deck.length);
    CUR += st.cur; VOLT += st.volt; VOLT *= st.mult; cash += st.cash; cashLeft += Math.max(0, st.cash);
    if (st.xp) xpAll.push(st.xp);
    if (st.cur || st.volt || st.mult !== 1 || st.cash || st.xp) rigSteps.push(st);
  });
  VOLT = Math.round(VOLT * 100) / 100;
  const power = steps.length || CUR > 0 ? Math.floor(CUR * VOLT) : 0;
  return { steps, rigSteps, lineCur, lineVolt, mults, CUR, VOLT, power, cash, daze, scoredTimes, xpBonus: xpAll.reduce((a, b) => a + b, 0), repo };
}

// Take the pull: the score, the charge, the burn-outs. The power waits in `pend`
// until it's banked (or let ride).
export function collect(run) {
  const rd = run.rd;
  if (rd.st !== "spun") return null;
  const s = scorePull(run, rd);
  const levelled = [], gone = [];
  for (const [uid, n] of Object.entries(s.scoredTimes)) {
    const c = findCard(run, +uid);
    if (!c) continue;
    const before = levelOf(c);
    c.xp += n + s.xpBonus;
    if (levelOf(c) > before) levelled.push(c.uid);
    rd.scored[c.uid] = (rd.scored[c.uid] || 0) + n;
    if (has(c, "battery")) c.val = Math.min(9, c.val + 1);
    if (has(c, "fusebox")) { c.uses += 1; if (c.uses >= 3) gone.push(c.uid); }
    if (c.stamp === "glass" && rand(run) < 0.25) gone.push(c.uid);
  }
  run.cash += s.cash;
  rd.daze += s.daze;
  rd.pend = s.power; rd.gx = 0; rd.ga = null;
  rd.pulls--; rd.pullNo++;
  rd.st = "scored"; rd.blind = -1; rd.blur = null; rd.held = [false, false, false];
  s.levelled = levelled; s.gone = [...new Set(gone)];
  for (const u of s.gone) burn(run, u);
  if (s.power > run.stats.best) run.stats.best = s.power;
  run.stats.pulls++;
  if (s.steps.some((x) => x.kind === "jack")) run.stats.jackpots++;
  rd.last = s;
  return s;
}
// A card burns out or shatters: out of the deck, and out of its reel.
function burn(run, uid) {
  if (run.deck.length <= MIN_REEL) return;
  run.deck = run.deck.filter((c) => c.uid !== uid);
  const rd = run.rd;
  if (rd) for (let c = 0; c < 3; c++) { const i = rd.strips[c].indexOf(uid); if (i >= 0 && rd.strips[c].length > 1) rd.strips[c].splice(i, 1); }
}

// Let it ride: one of your cards is turned over; call the next one higher or lower.
export function gambleStart(run) {
  const rd = run.rd;
  if (rd.st !== "scored" || rd.pend <= 0 || rd.gx >= 3 || rd.ga) return null;
  rd.ga = { a: pickOf(run, run.deck).uid };
  return rd.ga;
}
export function gambleGuess(run, hi) {
  const rd = run.rd;
  if (!rd.ga) return null;
  const a = findCard(run, rd.ga.a);
  const b = pickOf(run, run.deck.filter((c) => c.uid !== a.uid));
  const win = hi ? b.val > a.val : b.val < a.val;
  const tie = b.val === a.val;
  const ok = win || (tie && flag(run, "ties") > 0);
  rd.ga = null;
  if (ok) { rd.pend *= 2; rd.gx++; } else rd.pend = 0;
  return { a: a.uid, b: b.uid, win: ok, tie };
}
// Bank what the pull made: into the fuse.
export function bank(run) {
  const rd = run.rd;
  if (rd.st !== "scored") return null;
  rd.fuse += rd.pend;
  if (rd.pend > 0) rd.streak++;
  rd.pend = 0; rd.ga = null;
  if (rd.rule === "arrears" && rd.fuse < rd.target) rd.target = Math.round(rd.target * 1.1);
  if (blackedOut(run)) rd.pulls = 0;
  rd.st = rd.fuse >= rd.target ? "won" : rd.pulls > 0 ? "ready" : "out";
  return rd.st;
}
// Out of pulls and short: borrow one more, and the next account wants 30% more.
export function borrow(run) {
  const rd = run.rd;
  if (rd.st !== "out" || rd.loaned) return false;
  rd.loaned = true; rd.pulls = 1; rd.st = "ready"; run.loan = (run.loan || 0) + 0.3;
  rd.daze = Math.min(rd.daze, dazeAt(run, "out") - 1); // enough of a clear head for one more pull
  return true;
}

// The account is settled: pay out, then the pawnshop.
export function settleAccount(run) {
  const rd = run.rd, b = blockOf(run), acc = accountOf(run);
  const over = Math.max(0, rd.fuse - rd.target);
  const pay = { base: 3 + b, pulls: rd.pulls, over: Math.min(4, Math.floor((over / rd.target) * 4)), loan: rd.loaned };
  pay.total = pay.base + pay.pulls + pay.over;
  run.cash += pay.total;
  for (const r of run.rigs) if (r.id === "compound") r.m = Math.round(((r.m || 1) + RIGS.compound.grow) * 100) / 100;
  if (flag(run, "vat")) {
    const top = Object.entries(rd.scored).sort((a, b) => b[1] - a[1])[0];
    const c = top && findCard(run, +top[0]);
    if (c) { run.deck.push({ ...c, uid: run.next++, abs: [...c.abs], xp: 0, uses: 0 }); pay.vat = c.uid; }
  }
  run.round++;
  run.rd = null;
  if (run.round >= 9) { run.phase = "won"; return pay; }
  run.pending = { salvage: !!acc.boss, event: acc.boss && b === 0 ? "launderette" : acc.boss && b === 1 ? "gasmain" : null };
  if (acc.boss) { run.salvage = makeSalvage(run); run.phase = "salvage"; }
  else openShop(run);
  return pay;
}
export function lose(run) { run.phase = "over"; }

// ---- the pawnshop ----
const rigCost = (id) => RIGS[id].cost;
function rollRig(run) {
  const owned = new Set(run.rigs.map((r) => r.id));
  const pool = RIG_POOL.filter((id) => !owned.has(id) || id === "custom");
  // cheaper rigs turn up more often
  const w = pool.map((id) => 10 - rigCost(id));
  let x = rand(run) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { x -= w[i]; if (x <= 0) return pool[i]; }
  return pool[0];
}
function rollCard(run) { const id = pickOf(run, STOCK[blockOf(run)]); return { id, cost: CARDS[id].cost || 3 }; }
function rollToken(run) { const id = pickOf(run, TOKEN_POOL); return { id, cost: TOKENS[id].cost }; }
export function rollPart(run) { return rand(run) < 0.5 ? { kind: "trig", id: pickOf(run, PART_TRIGS) } : { kind: "eff", id: pickOf(run, PART_EFFS) }; }
export function openShop(run) {
  run.shop = { rr: 2, bench: 1 + flag(run, "bench"), slots: [] };
  stockShop(run);
  run.phase = "shop";
}
function stockShop(run) {
  const s = run.shop, a = rollRig(run);
  let b = rollRig(run), guard = 0;
  while (b === a && guard++ < 20) b = rollRig(run);
  s.slots = [
    { type: "rig", id: a, cost: rigCost(a) }, { type: "rig", id: b, cost: rigCost(b) },
    { type: "card", ...rollCard(run) }, { type: "card", ...rollCard(run) },
    { type: "token", ...rollToken(run) }, { type: "token", ...rollToken(run) },
    { type: "part", ...rollPart(run), cost: 3 },
  ];
}
export function reroll(run) {
  const s = run.shop;
  if (run.cash < s.rr) return false;
  run.cash -= s.rr; s.rr++;
  stockShop(run);
  return true;
}
export function canBuy(run, i) {
  const sl = run.shop?.slots[i];
  if (!sl || sl.sold || run.cash < sl.cost) return false;
  if (sl.type === "rig") return run.rigs.length < MAX_RIGS;
  if (sl.type === "token") return run.tokens.length < MAX_TOKENS;
  if (sl.type === "part") return run.parts.length < MAX_PARTS;
  return true;
}
export function buy(run, i) {
  if (!canBuy(run, i)) return false;
  const sl = run.shop.slots[i];
  run.cash -= sl.cost; sl.sold = true;
  if (sl.type === "rig") run.rigs.push(newRig(sl.id));
  if (sl.type === "card") run.deck.push(makeCard(run, sl.id));
  if (sl.type === "token") run.tokens.push(sl.id);
  if (sl.type === "part") run.parts.push({ kind: sl.kind, id: sl.id });
  return true;
}
export const newRig = (id) => (id === "compound" ? { id, m: 1 } : { id });
export function rigDef(rig) { return rig.custom ? rig : RIGS[rig.id]; }
export function rigText(rig) {
  const d = rigDef(rig);
  if (rig.id === "compound") return `×${rig.m || 1} Voltage. Gains ×0.2 for every account you win.`;
  if (d.text) return d.text;
  return (d.fx || []).map(([t, e, a]) => `${EFFS[e].text(a)} for ${TRIGS[t].text}.`).join(" ");
}
export const sellPrice = (run, kind, x) => kind === "rig" ? (x.custom ? 3 : Math.max(1, Math.floor(RIGS[x.id].cost / 2))) : kind === "card" ? (has(x, "ticket") ? 5 : 1) : 1;
export function sell(run, kind, key) {
  if (kind === "card") {
    if (run.deck.length <= MIN_REEL) return false;
    const c = findCard(run, key); if (!c) return false;
    run.cash += sellPrice(run, "card", c); run.deck = run.deck.filter((x) => x !== c); return true;
  }
  if (kind === "rig") { const r = run.rigs[key]; if (!r) return false; run.cash += sellPrice(run, "rig", r); run.rigs.splice(key, 1); return true; }
  if (kind === "token") { if (run.tokens[key] == null) return false; run.cash += 1; run.tokens.splice(key, 1); return true; }
  if (kind === "part") { if (!run.parts[key]) return false; run.cash += 1; run.parts.splice(key, 1); return true; }
  return false;
}
export function moveRig(run, i, d) { const j = i + d; if (j < 0 || j >= run.rigs.length) return false; [run.rigs[i], run.rigs[j]] = [run.rigs[j], run.rigs[i]]; return true; }

// Tokens. `target` is a card uid where the token needs one; `mark` for the spray can.
export function tokenUsable(run, i) {
  const t = TOKENS[run.tokens[i]]; if (!t) return false;
  if (t.when === "round") return run.phase === "round" && run.rd && run.rd.st !== "won";
  if (t.when === "shop") return run.phase === "shop";
  return true;
}
export function useToken(run, i, target, mark) {
  const id = run.tokens[i], t = TOKENS[id];
  if (!t || !tokenUsable(run, i)) return false;
  const c = target != null ? findCard(run, target) : null;
  if (id === "filter") run.rd.daze = Math.max(0, run.rd.daze - 3);
  else if (id === "magnet") { if (run.rd.rule === "clamp") return false; run.rd.nudges += 2; }
  else if (t.tune) run.tune[t.tune]++;
  else if (t.stamp) { if (!c) return false; c.stamp = t.stamp; }
  else if (id === "copier") { if (!c) return false; run.deck.push({ ...c, uid: run.next++, abs: [...c.abs], xp: 0, uses: 0 }); }
  else if (id === "solvent") { if (!c || run.deck.length <= MIN_REEL) return false; run.deck = run.deck.filter((x) => x !== c); }
  else if (id === "spray") { if (!c || !MARKS.includes(mark) || mark === c.mark) return false; c.mark = mark; }
  run.tokens.splice(i, 1);
  return true;
}

// ---- the workbench ----
// Splice: the first card keeps its mark and value and takes the second's abilities,
// stamp and charge. Two of the same mark and value: it comes out charged up.
export function splice(run, keepUid, giveUid) {
  if (!run.shop || run.shop.bench <= 0 || keepUid === giveUid || run.deck.length <= MIN_REEL) return null;
  const a = findCard(run, keepUid), b = findCard(run, giveUid);
  if (!a || !b) return null;
  const abs = [...a.abs];
  for (const ab of b.abs) if (!abs.includes(ab) && abs.length < 2) abs.push(ab);
  a.abs = abs;
  if (!a.stamp && b.stamp) a.stamp = b.stamp;
  a.xp += b.xp;
  const twins = a.mark === b.mark && a.val === b.val;
  if (twins) a.xp = Math.max(a.xp, LEVELS[2]) + 3;
  if (b.id !== a.id && !a.spliced) a.name = `${a.name}-${b.name}`.slice(0, 22);
  a.spliced = true;
  run.deck = run.deck.filter((c) => c !== b);
  run.shop.bench--;
  return { card: a, twins };
}
export const partTier = (t) => TRIGS[t].tier;
export function craftPreview(trig, eff) { return { custom: true, id: "custom", fx: [[trig, eff, EFFS[eff].amt[partTier(trig) - 1]]] }; }
export function craft(run, ti, ei, name) {
  const t = run.parts[ti], e = run.parts[ei];
  if (!t || !e || t.kind !== "trig" || e.kind !== "eff" || run.rigs.length >= MAX_RIGS) return null;
  const rig = { ...craftPreview(t.id, e.id), name: (name || autoName(t.id, e.id)).slice(0, 24) };
  run.parts = run.parts.filter((_, i) => i !== ti && i !== ei);
  run.rigs.push(rig);
  return rig;
}
export function autoName(t, e) {
  const a = { tide: "Tide", coin: "Coin", spark: "Spark", bone: "Bone", run: "Runner", set: "Setter", diag: "Slant", first: "Opener", last: "Closer", nudge: "Nudge", held: "Hold", daze: "Haze", centre: "Bullseye", streak: "Streak" }[t];
  const b = { cur: "Booster", volt: "Coil", mult: "Amplifier", cash: "Skimmer", xp: "Charger" }[e];
  return `${a} ${b}`;
}

// ---- salvage after a bailiff: one of three ----
function makeSalvage(run) {
  const owned = new Set(run.rigs.map((r) => r.id));
  const rare = RIG_POOL.filter((id) => !owned.has(id) && RIGS[id].cost >= 6);
  return [
    { type: "rig", id: pickOf(run, rare.length ? rare : RIG_POOL) },
    { type: "parts", parts: [{ kind: "trig", id: pickOf(run, PART_TRIGS) }, { kind: "eff", id: pickOf(run, PART_EFFS) }] },
    { type: "token", id: pickOf(run, ["st_wild", "st_echo", "st_glass", "tune_set", "tune_live", "copier"]) },
  ];
}
export function takeSalvage(run, i) {
  const s = run.salvage?.[i];
  if (!s) return false;
  if (s.type === "rig" && run.rigs.length < MAX_RIGS) run.rigs.push(newRig(s.id));
  if (s.type === "parts") for (const p of s.parts) if (run.parts.length < MAX_PARTS) run.parts.push(p);
  if (s.type === "token" && run.tokens.length < MAX_TOKENS) run.tokens.push(s.id);
  run.salvage = null;
  openShop(run);
  return true;
}
export function leaveShop(run) {
  run.shop = null;
  const ev = run.pending?.event;
  run.pending = null;
  run.phase = ev ? "event" : "map";
  run.event = ev || null;
}
export function endEvent(run, reward) {
  if (reward?.rig && run.rigs.length < MAX_RIGS) run.rigs.push(newRig(reward.rig));
  if (reward?.mask) run.mask = (run.mask || 0) + reward.mask;
  if (reward?.cash) run.cash += reward.cash;
  if (reward?.part && run.parts.length < MAX_PARTS) run.parts.push(reward.part);
  run.event = null; run.phase = "map";
}

// What the reels hold, for the screen: every column's strip, with the window marked.
export function peekRows(run) { return run.rd && run.rd.daze >= dazeAt(run, "peek") ? 0 : 1 + flag(run, "peek"); }
