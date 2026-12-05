// run.js — a run through the Shelf: the transit chart, the nodes on it, what
// each one does to your deck, and the encounters MOTHER sets. Pure data and
// functions (no DOM), so a whole run can be simulated in Node.
import { CARDS, STARTER_DECK, POOL } from "./cards.js?v=m5a";
import { rng } from "./engine.js?v=m5a";

export const ROWS = 12;          // row 0 = your pod, row 11 = the Dredger
export const LIVES = 2;          // spare air tanks: lose a battle, spend one, try again
export const MAX_SIGILS = 3;
export const MIN_DECK = 5;

export const NODES = {
  start: { name: "Pod 7-Hadal", blurb: "Where you started." },
  battle: { name: "Exercise", blurb: "MOTHER sets a game. Sink her to go on." },
  trawl: { name: "Trawl net", blurb: "Something came up in the net. Choose one creature to keep." },
  graft: { name: "Grafting tank", blurb: "Give up one creature. Another takes its sigils." },
  pressure: { name: "Pressure chamber", blurb: "Make a creature stronger. Push it too far and it is crushed." },
  brood: { name: "Brood tank", blurb: "Two of the same creature become one, with both their strength." },
  chute: { name: "Disposal chute", blurb: "Throw a creature away. A thinner deck draws its best cards more often." },
  boss: { name: "The Dredger", blurb: "Something is scraping the hull. It wants the cards you love most." },
};

// ---------- the deck ----------
export function spec(run, id, extra = {}) {
  const c = CARDS[id];
  return { uid: run.nextUid++, id, power: c.power, hp: c.hp, sigils: [...c.sigils], ...extra };
}
// A spec as a card the table can draw.
export function asCard(sp) {
  const c = CARDS[sp.id];
  return { ...c, ...sp, maxHp: sp.hp, short: sp.short || c.short, name: sp.name || c.name, cost: sp.cost ?? c.cost, zone: c.zone, sigils: [...sp.sigils] };
}

// ---------- a new run ----------
export function newRun(seed = (Date.now() % 2147483647) | 1) {
  const run = { v: 1, seed, nextUid: 1, deck: [], row: 0, lane: 1, lives: LIVES, won: 0, done: null, visited: [[0, 1]], log: [] };
  run.deck = STARTER_DECK.map((id) => spec(run, id));
  run.map = makeMap(rng(seed ^ 0x5a17));
  return run;
}

const PATTERNS = [[0, 1, 2], [0, 1, 2], [0, 2], [0, 1], [1, 2], [0, 1, 2]];
export function tierOf(row) { return row <= 3 ? 1 : row <= 6 ? 2 : 3; }

function makeMap(r) {
  const rows = [];
  rows.push([{ lane: 1, type: "start" }]);
  for (let i = 1; i < ROWS - 1; i++) {
    const lanes = PATTERNS[Math.floor(r() * PATTERNS.length)];
    let types;
    if (i === 1 || i === 4 || i === 7) types = lanes.map(() => "battle");
    else if (i === ROWS - 2) types = shuffleR(["pressure", "trawl", "brood"], r).slice(0, lanes.length);
    else types = pickTypes(lanes.length, r, i);
    rows.push(lanes.map((lane, k) => ({ lane, type: types[k] })));
  }
  rows.push([{ lane: 1, type: "boss" }]);
  rows.forEach((row, i) => row.forEach((n) => { n.row = i; n.tier = tierOf(i); n.seed = Math.floor(r() * 2147483646) + 1; }));
  // paths: every node links to the nodes in the next row within one lane
  const edges = rows.slice(0, -1).map((row, i) => {
    const out = [];
    for (const a of row) for (const b of rows[i + 1]) if (Math.abs(a.lane - b.lane) <= 1) out.push([a.lane, b.lane]);
    return out;
  });
  return { rows, edges };
}
function shuffleR(a, r) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pickTypes(n, r, row) {
  const weights = [["battle", 3], ["trawl", 3], ["pressure", 1.4], ["graft", row >= 3 ? 1.6 : 0.6], ["brood", 1.2], ["chute", 0.8]];
  const out = [];
  while (out.length < n) {
    const avail = weights.filter(([t]) => !out.includes(t) || t === "battle" || t === "trawl");
    let x = r() * avail.reduce((a, [, w]) => a + w, 0);
    for (const [t, w] of avail) { x -= w; if (x <= 0) { out.push(t); break; } }
  }
  return out;
}

export function nodeAt(run, row, lane) { return run.map.rows[row]?.find((n) => n.lane === lane) || null; }
export function nextNodes(run) {
  const e = run.map.edges[run.row] || [];
  return e.filter(([a]) => a === run.lane).map(([, b]) => nodeAt(run, run.row + 1, b));
}
export function moveTo(run, lane) {
  if (!nextNodes(run).some((n) => n.lane === lane)) return null;
  run.row++; run.lane = lane; run.visited.push([run.row, lane]);
  return nodeAt(run, run.row, lane);
}

// ---------- encounters ----------
const FOES = {
  1: ["rustcrab", "moonjelly", "barracuda", "grenadier", "rustcrab", "moonjelly"],
  2: ["barracuda", "grenadier", "dragonfish", "moray", "cuttlefish", "moonjelly", "rustcrab"],
  3: ["dragonfish", "grenadier", "occupant", "angler", "isopod", "barracuda", "moray"],
};
const RATE = { 1: 0.3, 2: 0.4, 3: 0.5 };
// How many creatures MOTHER sends down each turn, by tier.
const WAVES = { 1: [1, 1, 1, 1, 1, 2, 1, 2], 2: [1, 1, 1, 2, 1, 2, 2, 1], 3: [1, 1, 2, 1, 2, 2, 2, 2] };

// The first exercise of a run: gentle, because your deck is small.
export const RUN_FIRST = {
  name: "The first exercise",
  setup: { front: [["rustcrab", 1]], deep: [["moonjelly", 2]] },
  script: [[["rustcrab", 0]], [], [["barracuda", 3]], [["moonjelly", 1]], [], [["grenadier", 2]], [["rustcrab", 0]], [["barracuda", 1]]],
  improv: ["rustcrab", "moonjelly", "barracuda", "grenadier"], rate: 0.1,
};

export function encounterFor(run, node) {
  if (node.type === "boss") return DREDGER;
  if (node.row === 1) return RUN_FIRST;
  const r = rng(node.seed);
  const t = node.tier, pool = FOES[t];
  const pick = () => pool[Math.floor(r() * pool.length)];
  const lanes = shuffleR([0, 1, 2, 3], r);
  const front = [[pick(), lanes[0]]];
  if (t >= 2) front.push(["ballastweight", lanes[1]]);
  const deep = [[pick(), lanes[2]]];
  const script = WAVES[t].map((n) => Array.from({ length: n }, () => [pick(), Math.floor(r() * 4)]));
  return { name: `Exercise ${run.won + 1}`, setup: { front, deep }, script, improv: pool, rate: RATE[t] };
}

// The boss: two rounds. In each, the Dredger drags your strongest creature across.
export const DREDGER = {
  name: "The Dredger", boss: true,
  setup: { front: [["dredger", 1]], deep: [["barracuda", 2]] },
  script: [
    [["grenadier", 0]], [], [["barracuda", 3]], [["moonjelly", 2]], [["dragonfish", 0]], [["grenadier", 3]], [], [["barracuda", 2]],
  ],
  improv: ["barracuda", "grenadier", "moonjelly", "dragonfish"], rate: 0.3, dredgeEvery: 3,
  stage2: {
    setup: { front: [["dredger", 0], ["ballastweight", 3]], deep: [["grenadier", 1]] },
    script: [[["barracuda", 2]], [["moray", 3]], [["dragonfish", 1]], [["moonjelly", 3]], [["grenadier", 2], ["barracuda", 0]], [["occupant", 1]], [["angler", 3]], [["barracuda", 0]]],
    improv: ["barracuda", "grenadier", "dragonfish", "moray", "angler"], rate: 0.4, dredgeEvery: 2,
  },
};

// ---------- what the nodes do ----------
export function trawlOffer(run, node) {
  const r = rng(node.seed);
  const rare = 0.06 + node.row * 0.012, unc = 0.3 + node.row * 0.01;
  const out = [];
  let guard = 0;
  while (out.length < 3 && guard++ < 50) {
    const x = r();
    const tier = x < rare ? "rare" : x < rare + unc ? "uncommon" : "common";
    const id = POOL[tier][Math.floor(r() * POOL[tier].length)];
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
export function takeCard(run, id) { const sp = spec(run, id); run.deck.push(sp); return sp; }

export const findSpec = (run, uid) => run.deck.find((s) => s.uid === uid);
export function removeCard(run, uid) { const i = run.deck.findIndex((s) => s.uid === uid); if (i >= 0) run.deck.splice(i, 1); }

export const canDonate = (sp) => sp.sigils.length > 0;
export function canHost(donor, host) {
  if (!donor || !host || donor.uid === host.uid) return false;
  const gain = donor.sigils.filter((s) => !host.sigils.includes(s));
  return gain.length > 0 && host.sigils.length < MAX_SIGILS;
}
export function graft(run, donorUid, hostUid) {
  const d = findSpec(run, donorUid), h = findSpec(run, hostUid);
  if (!canHost(d, h)) return null;
  for (const s of d.sigils) if (!h.sigils.includes(s) && h.sigils.length < MAX_SIGILS) h.sigils.push(s);
  h.grafted = (h.grafted || 0) + 1;
  removeCard(run, donorUid);
  return h;
}

// Pressure: the first push is safe; each one after is a bigger risk.
export const CRUSH = [0, 0.35, 0.6, 0.85];
export function pressureStat(node) { return rng(node.seed)() < 0.5 ? "power" : "hp"; }
export function pressurise(run, uid, stat, pushes, roll) {
  const sp = findSpec(run, uid);
  if (!sp) return null;
  const risk = CRUSH[Math.min(pushes, CRUSH.length - 1)];
  if (roll < risk) { removeCard(run, uid); return { crushed: true, spec: sp }; }
  if (stat === "power") sp.power += 1; else sp.hp += 2;
  sp.pressed = (sp.pressed || 0) + 1;
  return { crushed: false, spec: sp };
}

export function broodPairs(run) {
  const by = {};
  for (const sp of run.deck) (by[sp.id] ||= []).push(sp);
  return Object.values(by).filter((a) => a.length >= 2);
}
export function fuse(run, uid) {
  const a = findSpec(run, uid);
  const b = a && run.deck.find((s) => s.id === a.id && s.uid !== a.uid);
  if (!b) return null;
  a.power += b.power; a.hp += b.hp;
  for (const s of b.sigils) if (!a.sigils.includes(s) && a.sigils.length < MAX_SIGILS) a.sigils.push(s);
  a.fused = (a.fused || 1) + (b.fused || 1);
  removeCard(run, b.uid);
  return a;
}

// ---------- saving ----------
const KEY = "hadal.run.v1";
export function saveRun(run) { try { localStorage.setItem(KEY, JSON.stringify(run)); } catch {} }
export function loadRun() { try { const r = JSON.parse(localStorage.getItem(KEY) || "null"); return r && r.v === 1 && !r.done ? r : null; } catch { return null; } }
export function clearRun() { try { localStorage.removeItem(KEY); } catch {} }
