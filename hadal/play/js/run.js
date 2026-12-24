// run.js — a run through the Shelf: the transit chart, the nodes on it, what
// each one does to your deck, and the encounters MOTHER sets. Pure data and
// functions (no DOM), so a whole run can be simulated in Node.
import { CARDS, SIGILS, COMBOS, partnersOf, STARTER_DECK, POOL, UNLOCKABLE, ITEMS, MAX_ITEMS } from "./cards.js?v=n0u";
import { rng } from "./engine.js?v=n0u";
import { podByKey, POD_BOSSES, POD_BOSS_NODE } from "./pods.js?v=n0u";

export const LANES = 5;          // the chart is five lanes wide
// The Trench crushes spare tanks: only two hold at that depth, so MOTHER is a fight you can lose.
export const TRENCH_TANKS = 2;
export const tanksHeld = (run) => (!run.pod && run.act >= ACTS.length - 1 ? TRENCH_TANKS : 9);
export const LIVES = 2;          // spare air tanks: lose a battle, spend one, try again
export const MAX_SIGILS = 3;
export const MIN_DECK = 5;

// A run goes down through five acts, each with its own chart and its own boss.
export const ACTS = [
  { key: "shelf", name: "The Shelf", depth0: 900, step: 50, boss: "dredger" },
  { key: "slope", name: "The Slope", depth0: 1500, step: 110, boss: "lamplighter" },
  { key: "vents", name: "The Vents", depth0: 2800, step: 120, boss: "smoker" },
  { key: "city", name: "The Drowned City", depth0: 4300, step: 150, boss: "foreman" },
  { key: "trench", name: "The Trench", depth0: 6200, step: 380, boss: "mother" },
];
// A run is either a dive through the acts, or a single pod in the Corridor.
export const actOf = (run) => (run.pod ? podByKey(run.pod) : ACTS[run.act]);
export const depthOf = (run, row = run.row) => actOf(run).depth0 + ((run.rowBase || 0) + row) * actOf(run).step;
// A pod's run comes in levels: short charts that each end in a guardian, and
// a last one, the pod's own long chart, that ends in its keeper's boss.
export const levelsOf = (run) => (run.pod ? run.levels || 1 : 1);
export const levelOf = (run) => run.level || 0;
export const lastLevel = (run) => levelOf(run) >= levelsOf(run) - 1;

export const NODES = {
  start: { name: "Way in", blurb: "Where this part of the chart begins." },
  battle: { name: "Exercise", blurb: "MOTHER sets a game. Sink her to go on." },
  elite: { name: "Hunt", blurb: "A harder exercise, with something big in it. Win, and the net brings up something rare." },
  trawl: { name: "Trawl net", blurb: "Something came up in the net. Choose one creature to keep." },
  graft: { name: "Grafting tank", blurb: "Give up one creature. Another takes its sigils." },
  pressure: { name: "Pressure chamber", blurb: "Make a creature stronger. Push it too far and it is crushed." },
  brood: { name: "Brood tank", blurb: "Two of the same creature become one, with both their strength." },
  mutate: { name: "Mutagen vat", blurb: "Soak a creature in it. Choose one of three new sigils for it to grow." },
  moult: { name: "Moulting tank", blurb: "A creature sheds a sigil it doesn't want, and comes out bigger for it (+1/+1)." },
  clone: { name: "Spawning pool", blurb: "Copy a creature, sigils and all. The copy comes out a little smaller." },
  chute: { name: "Disposal chute", blurb: "Throw a creature away. A thinner deck draws its best cards more often." },
  splice: { name: "Splicing table", blurb: "Two creatures become one. The first takes its sigils and half its strength." },
  furnace: { name: "Furnace", blurb: "Burn up to three creatures. Each one keeps the scrubbers running a little longer (+6% air)." },
  wreck: { name: "Wreck", blurb: "A sunken pod. Salvage one thing to use in an exercise." },
  air: { name: "Air pocket", blurb: "Rest. Fill a spare tank, or feed a creature." },
  echo: { name: "Echo", blurb: "Something is down there. You won't know what until you go." },
  bench: { name: "Workbench", blurb: "Make something in this pod's way, out of creatures you give up. It takes all their strength and their sigils." },
  secret: { name: "A closed door", blurb: "A room off the pod. Something in there nobody was meant to find." },
  boss: { name: "The Dredger", blurb: "Something is scraping the hull. It wants the cards you love most." },
};
export const BOSS_NODE = {
  dredger: { name: "The Dredger", blurb: "Something is scraping the hull. It wants the cards you love most." },
  lamplighter: { name: "The Lamplighter", blurb: "A light in the dark, and a mouth under it. It eats the cards in your hand." },
  smoker: { name: "The Smoker", blurb: "A chimney that breathes boiling water. The floor opens under whatever you love most." },
  foreman: { name: "The Foreman", blurb: "The machine that built the drowned city. It is still welding things shut." },
  mother: { name: "MOTHER", blurb: "The bottom of the chart. She has been waiting to play you herself." },
};
export const nodeInfo = (run, n) => (unseen(run, n) ? UNSEEN[n.type] : n.type === "boss" ? (run.pod ? POD_BOSS_NODE : BOSS_NODE)[actOf(run).boss] : n.type === "gate" ? gateInfo(run) : podNamed(run, n.type) || NODES[n.type]);
// a pod calls its tanks and tables by its own names; they work the same
const podNamed = (run, t) => { const nm = run.pod && podByKey(run.pod).names?.[t]; return nm ? { name: nm, blurb: NODES[t].blurb } : null; };
// What waits at the bottom of a chart stays a mystery until it's your next stop.
export const unseen = (run, n) => (n.type === "boss" || n.type === "gate") && run.row < rowsOf(run) - 2;
const UNSEEN = {
  boss: { name: "The bottom", blurb: "Something is waiting at the bottom of the chart. You won't know what until you're one stop away." },
  gate: { name: "The way down", blurb: "Something stands between this level and the next. You won't know what until you're one stop away." },
};
// The guardian at the bottom of each of a pod's levels but the last.
export function gateInfo(run) {
  const pod = actOf(run), names = pod.gates || [], L = levelOf(run);
  const g = names[L] || ["The gate", "Something stands between this level and the next."];
  return { name: g[0], blurb: `${g[1]} Beat it to go down to level ${L + 2} of ${levelsOf(run)}.` };
}

// ---------- the deck ----------
export function spec(run, id, extra = {}) {
  const c = CARDS[id];
  return { uid: run.nextUid++, id, power: c.power, hp: c.hp, sigils: [...c.sigils], ...extra };
}
// A spec as a card the table can draw.
export function asCard(sp) {
  const c = CARDS[sp.id];
  const cost = sp.cost ?? (sp.sigils.includes("buoyant") ? Math.max(0, c.cost - 1) : c.cost);
  return { ...c, ...sp, maxHp: sp.hp, short: sp.short || c.short, name: sp.name || c.name, cost, zone: c.zone, sigils: [...sp.sigils] };
}

// ---------- a new run ----------
// unlocked: cards the cabin's secrets have added to the trawl.
export function newRun(seed = (Date.now() % 2147483647) | 1, { unlocked = [] } = {}) {
  const run = { v: 2, seed, nextUid: 1, deck: [], act: 0, row: 0, lane: 2, lives: LIVES, air: 100, won: 0, done: null, visited: [[0, 2]], log: [], items: [], unlocked: [...unlocked], beat: [] };
  run.deck = STARTER_DECK.map((id) => spec(run, id));
  run.map = makeMap(rng(seed ^ 0x5a17), 0);
  return run;
}
// After an act's boss: down to the next chart, with a fresh spare tank.
export function nextAct(run) {
  run.act++; run.row = 0; run.lane = 2; run.visited = [[0, 2]];
  run.map = makeMap(rng(run.seed ^ (0x5a17 + run.act * 7919)), run.act, { heavy: run.deck.length });
  run.lives = Math.min(run.lives + 1, tanksHeld(run));
  run.air = 100;
  run.pending = false;
  return run;
}

// half: 1 for the first half of an act's chart, 2 for the second
export function tierOf(act, half) { return act * 2 + half; }
function shuffleR(a, r) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// The chart: a few routes wander down from the way in, one lane at a time,
// never crossing. Where they meet they share a node; where they part you
// have to choose, and a choice can't be taken back. Every chart is different:
// how long it is, how many routes, how wide they spread, and what it's rich in.
export const rowsOf = (run) => run.map.rows.length;
// heavy: the deck's size; a big deck gets more places to thin it.
export function makeMap(r, act = 0, { pod = null, heavy = 0, level = 0, levels = 1 } = {}) {
  const last = level >= levels - 1;
  // 9-12 rows, boss included. A pod's last level has its own length; the ones
  // before it are short, and get longer the deeper you go.
  const N = pod ? (last ? pod.rows || 9 : 4 + (level >= 2) + (level >= 5)) : 9 + Math.floor(r() * 4);
  const nPaths = 3 + Math.floor(r() * 3);            // 3-5 routes
  const edges = Array.from({ length: N - 1 }, () => []);
  const add = (row, a, b) => { if (!edges[row].some(([x, y]) => x === a && y === b)) edges[row].push([a, b]); };
  const crosses = (row, a, b) => edges[row].some(([c, d]) => (a < c && b > d) || (a > c && b < d));
  const firsts = shuffleR([1, 2, 3, r() < 0.5 ? 0 : 4], r);
  for (let p = 0; p < nPaths; p++) {
    let lane = 2;
    const pull = Math.floor(r() * LANES);             // each route leans towards a side
    for (let row = 1; row < N - 1; row++) {
      let next;
      if (row === 1) next = Math.min(3, Math.max(1, firsts[p % firsts.length]));
      else {
        const steps = shuffleR([-1, 0, 1], r);
        if (r() < 0.45) steps.sort((x, y) => Math.abs(lane + x - pull) - Math.abs(lane + y - pull));
        const opts = steps.map((d) => lane + d).filter((l) => l >= 0 && l < LANES);
        next = opts.find((l) => !crosses(row - 1, lane, l)) ?? lane;
      }
      add(row - 1, lane, next); lane = next;
    }
    add(N - 2, lane, 2);
  }
  edges.forEach((e) => e.sort((a, b) => a[0] - b[0] || a[1] - b[1]));
  const rows = [[{ lane: 2, type: "start" }]];
  for (let row = 1; row < N; row++) {
    const lanes = [...new Set(edges[row - 1].map(([, b]) => b))].sort((a, b) => a - b);
    rows.push(lanes.map((lane) => ({ lane })));
  }
  rows[N - 1][0].type = last ? "boss" : "gate";
  // what this chart is rich (or poor) in
  const rich = {}; for (const t of ["trawl", "wreck", "echo", "pressure", "graft", "brood", "chute", "air", "elite", "mutate", "moult", "clone"]) rich[t] = 0.5 + r() * 1.1;
  // drawn after the older ones, so charts already made don't change
  rich.splice = 0.5 + r() * 1.1; rich.furnace = 0.5 + r() * 1.1;
  if (heavy > 14) for (const t of ["chute", "splice", "furnace", "brood", "graft"]) rich[t] *= heavy > 20 ? 2 : 1.5;
  const mid = Math.floor((N - 1) / 2);
  for (let row = 1; row < N - 1; row++) {
    for (const n of rows[row]) {
      const parents = edges[row - 1].filter(([, b]) => b === n.lane).map(([a]) => a);
      const parentTypes = parents.map((a) => rows[row - 1].find((x) => x.lane === a).type);
      const sibs = edges[row - 1].filter(([a, b]) => parents.includes(a) && b !== n.lane).map(([, b]) => rows[row].find((x) => x.lane === b).type).filter(Boolean);
      // never two stops in a row without a fight: after a quiet stop comes an
      // exercise or a hunt, and the row before the last rest is always a fight
      const mustFight = (!pod && row === N - 3) || parentTypes.some((t) => !FIGHTS.includes(t));
      if (pod && !last) n.type = pickPod(r, row, N, -1, rich, [...parentTypes.filter((t) => t !== "battle"), ...sibs], mustFight, pod, level);
      else if (pod) n.type = row === mid ? "secret" : pickPod(r, row, N, mid, rich, [...parentTypes.filter((t) => t !== "battle"), ...sibs], mustFight || row === mid - 1, pod, level);
      else n.type = pickType(r, act, row, N, mid, rich, [...parentTypes.filter((t) => t !== "battle"), ...sibs], mustFight);
    }
  }
  // a pod with levels: its first half of levels draws the pod's easier creatures, the rest its harder ones
  const halfOf = (i) => (levels > 1 && !last ? (level / (levels - 1) >= 0.5 ? 2 : 1) : i <= mid ? 1 : 2);
  rows.forEach((row, i) => row.forEach((n) => { n.row = i; n.tier = tierOf(act, halfOf(i)); n.seed = Math.floor(r() * 2147483646) + 1; }));
  return { rows, edges, act };
}
const FIGHTS = ["battle", "elite", "start", "gate"];
// A pod's chart: its fights and workbench, and the tanks and tables of the
// pod's own trade (pod.stations, by weight), dressed in its own names.
function pickPod(r, row, N, mid, rich, avoid, mustFight, pod = {}, level = 0) {
  let weights;
  const st = pod.stations || {};
  const trade = (k) => Object.entries(st).map(([t, w]) => [t, k * w * (rich[t] || 1)]);
  // the first chart opens on an exercise; deeper charts open just after a guardian, so a table can come first
  if (row === 1 && level === 0) weights = [["battle", 1]];
  else if (mustFight) weights = [["battle", 3], ["elite", row >= 2 ? 0.3 * rich.elite : 0]];
  else if (row === N - 2) weights = [["air", 1.6 * rich.air], ["bench", 1.2], ["trawl", 1.1 * rich.trawl], ["wreck", 0.6 * rich.wreck], ...trade(0.5)];
  else weights = [["battle", 2], ["elite", row >= 2 ? 0.45 * rich.elite : 0], ["bench", 1.4], ["trawl", 1.3 * rich.trawl], ["mutate", 0.9 * rich.mutate], ["air", row > mid ? 0.5 * rich.air : 0],
    ...trade(1)];
  let avail = weights.filter(([t, w]) => w > 0 && !avoid.includes(t));
  if (!avail.length) avail = weights.filter(([, w]) => w > 0);
  let x = r() * avail.reduce((a, [, w]) => a + w, 0);
  for (const [t, w] of avail) { x -= w; if (x <= 0) return t; }
  return avail[0][0];
}
function pickType(r, act, row, N, mid, rich, avoid, mustFight = false) {
  let weights;
  if (row === 1) weights = [["battle", 1]];
  else if (mustFight) weights = [["battle", 3], ["elite", row >= 3 ? 0.5 * rich.elite : 0]];
  else if (row === mid) weights = [["battle", 3], ["elite", rich.elite]];
  else if (row === N - 2) weights = [["air", 2 * rich.air], ["trawl", 1.5 * rich.trawl], ["wreck", 1.2 * rich.wreck]];
  else weights = [["battle", 3], ["elite", row >= 3 ? rich.elite : 0], ["trawl", 2 * rich.trawl], ["wreck", 1.1 * rich.wreck], ["echo", 1.3 * rich.echo], ["pressure", 0.9 * rich.pressure], ["graft", (act > 0 || row >= 3 ? 0.9 : 0.2) * rich.graft], ["brood", 0.9 * rich.brood], ["chute", 0.9 * rich.chute], ["splice", (act > 0 || row >= 2 ? 0.9 : 0.3) * rich.splice], ["furnace", (row >= 2 ? 0.8 : 0) * rich.furnace], ["mutate", 1.8 * rich.mutate], ["moult", (row >= 2 ? 0.7 : 0) * rich.moult], ["clone", (act > 0 || row >= 3 ? 0.6 : 0) * rich.clone], ["air", row >= mid ? 0.5 * rich.air : 0]];
  let avail = weights.filter(([t, w]) => w > 0 && !avoid.includes(t));
  if (!avail.length) avail = weights.filter(([, w]) => w > 0);
  let x = r() * avail.reduce((a, [, w]) => a + w, 0);
  for (const [t, w] of avail) { x -= w; if (x <= 0) return t; }
  return avail[0][0];
}

export function nodeAt(run, row, lane) { return run.map.rows[row]?.find((n) => n.lane === lane) || null; }
export function nextNodes(run) {
  const e = run.map.edges[run.row] || [];
  return e.filter(([a]) => a === run.lane).map(([, b]) => nodeAt(run, run.row + 1, b));
}
// Every node you could still get to from here ("row:lane").
export function reachable(run) {
  const out = new Set([run.row + ":" + run.lane]);
  for (let row = run.row; row < rowsOf(run) - 1; row++) for (const [a, b] of run.map.edges[row]) if (out.has(row + ":" + a)) out.add(row + 1 + ":" + b);
  return out;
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
  3: ["hatchetfish", "grenadier", "dragonfish", "lampeel", "barracuda", "boxjelly", "moray"],
  4: ["dragonfish", "lampeel", "boxjelly", "angler", "viperfish", "hatchetfish", "isopod"],
  5: ["ventshrimp", "eelpout", "scaleworm", "hatchetfish", "lampeel", "boxjelly", "dragonfish"],
  6: ["eelpout", "scaleworm", "ventshrimp", "lampeel", "angler", "viperfish", "isopod"],
  7: ["rivetfish", "drone", "tenant", "drowned", "eelpout", "lampeel", "viperfish"],
  8: ["drone", "tenant", "drowned", "rivetfish", "electricray", "angler", "isopod"],
  9: ["hatchetfish", "lampeel", "angler", "drowned", "viperfish", "boxjelly", "grenadier"],
  10: ["drowned", "lampeel", "angler", "isopod", "viperfish", "electricray", "dragonfish"],
};
const RATE = { 1: 0.3, 2: 0.4, 3: 0.35, 4: 0.4, 5: 0.35, 6: 0.4, 7: 0.35, 8: 0.4, 9: 0.35, 10: 0.4 };
// How many creatures MOTHER sends down each turn, by tier.
const WAVES = {
  1: [1, 1, 1, 1, 1, 2, 1, 2], 2: [1, 1, 1, 2, 1, 2, 2, 1], 3: [1, 1, 1, 2, 1, 2, 1, 2],
  4: [1, 1, 2, 1, 2, 1, 2, 2], 5: [1, 1, 1, 2, 1, 2, 1, 2], 6: [1, 1, 2, 1, 2, 1, 2, 2],
  7: [1, 1, 1, 2, 1, 2, 1, 2], 8: [1, 1, 2, 1, 2, 1, 2, 2], 9: [1, 1, 1, 2, 1, 2, 1, 2], 10: [1, 1, 2, 1, 2, 1, 2, 2],
};
// What leads a hunt, by act.
const HUNTERS = [["moray", "dragonfish"], ["moray", "viperfish", "dragonfish"], ["angler", "eelpout", "viperfish"], ["tenant", "drowned", "gulper"], ["gulper", "drowned", "occupant"]];

// The first exercise of a run: gentle, because your deck is small.
export const RUN_FIRST = {
  name: "The first exercise",
  setup: { front: [["rustcrab", 1]], deep: [["moonjelly", 2]] },
  script: [[["rustcrab", 0]], [], [["barracuda", 3]], [["moonjelly", 1]], [], [["grenadier", 2]], [["rustcrab", 0]], [["barracuda", 1]]],
  improv: ["rustcrab", "moonjelly", "barracuda", "grenadier"], rate: 0.1,
};

export function encounterFor(run, node) {
  if (run.pod) return podEncounter(run, node);
  if (node.type === "boss") return BOSSES[ACTS[run.act].boss];
  if (node.row === 1 && run.act === 0) return RUN_FIRST;
  const r = rng(node.seed);
  const elite = node.type === "elite";
  const t = Math.min(run.act * 2 + 2, node.tier + (elite && run.act === 0 ? 1 : 0)), pool = FOES[t];
  const pick = () => pool[Math.floor(r() * pool.length)];
  const lanes = shuffleR([0, 1, 2, 3], r);
  const front = [[pick(), lanes[0]]];
  if (t >= 2) front.push(["ballastweight", lanes[1]]);
  if (elite) { const hs = HUNTERS[run.act]; front.push([hs[Math.floor(r() * hs.length)], lanes[3]]); }
  const deep = [[pick(), lanes[2]]];
  const script = WAVES[t].map((n) => Array.from({ length: n }, () => [pick(), Math.floor(r() * 4)]));
  return { name: elite ? "The hunt" : `Exercise ${run.won + 1}`, elite, setup: { front, deep }, script, improv: pool, rate: RATE[t], terrain: terrainFor(r, run.act === 0 && node.row <= 2 ? 0 : t) };
}

// ---------- MOTHER's wagers ----------
// Before some ordinary exercises she offers two bets: a handicap you pick, for a
// prize you can see. The choice is yours, and "no" costs nothing. A lost fight
// loses the prize too, and the rematch is an ordinary one.
export const WAGERS = {
  heavy: { name: "Heavy hull", ballast: 5, bet: "You start with 5 of your 8 ballast." },
  crowd: { name: "Crowded Deep", bet: "Two more creatures wait in her Deep." },
  clock: { name: "Against the clock", turns: 3, bet: "Win by the end of turn 3. If you're slower, you only lose the prize." },
};
export function wagerOffer(run, node) {
  if (run.pod || node.type !== "battle" || run.won < 2) return null;
  const r = rng(node.seed ^ 0xbe7);
  if (r() > 0.35) return null;
  const keys = shuffleR(Object.keys(WAGERS), r).slice(0, 2);
  const item = Object.keys(ITEMS)[Math.floor(r() * Object.keys(ITEMS).length)], top = strongest(run);
  const prize = { heavy: { kind: "feed", uid: top.uid, text: `Your ${CARDS[top.id].name} gets +1 attack and +1 health.` }, crowd: { kind: "net", text: "A heavy net: keep one of three rare creatures." },
    clock: run.items.length < MAX_ITEMS ? { kind: "item", id: item, text: `${ITEMS[item].name}: ${ITEMS[item].text[0].toLowerCase()}${ITEMS[item].text.slice(1)}` } : { kind: "air", n: 20, text: "20% air." } };
  return keys.map((key) => ({ key, ...WAGERS[key], prize: prize[key] }));
}
const strongest = (run) => run.deck.reduce((a, b) => ((b.power || 0) * 1.5 + (b.hp || 0) > (a.power || 0) * 1.5 + (a.hp || 0) ? b : a));
export function wagerEnc(enc, key) {
  if (key !== "crowd") return enc;
  const free = [0, 1, 2, 3].filter((l) => !enc.setup.deep.some(([, d]) => d === l));
  return { ...enc, setup: { ...enc.setup, deep: [...enc.setup.deep, [enc.improv[0], free[0]], [enc.improv.at(-1), free[1]]] } };
}

// How strong your deck has grown: your six best creatures, by strength,
// health (capped where the pod caps it) and sigils.
export function deckHeft(run, cap = 99) {
  const v = run.deck.filter((s) => (s.power || 0) + (s.hp || 0) > 0).map((s) => (s.power || 0) + 0.6 * Math.min(s.hp || 0, cap) + 0.5 * (s.sigils?.length || 0)).sort((a, b) => b - a).slice(0, 6);
  return v.reduce((a, b) => a + b, 0) / 6;
}
// A pod keeps pace with you. Every level down its creatures come hardier and
// then sharper; and if your deck has grown past what the level expects, or
// you've been winning easily, they grow to meet it.
export function podEdge(run, pod = podByKey(run.pod)) {
  const L = levelOf(run), lv = levelsOf(run), p = lv > 1 ? L / (lv - 1) : 1;
  const k = [0.5, 0.75, 1, 1, 1][(pod.level || 1) - 1] ?? 1;
  const heft = deckHeft(run, pod.rule === "small" ? 3 : 99);
  const expect = 3.6 + 0.35 * (pod.level || 1) + 1.6 * p;
  const over = Math.max(0, Math.floor((heft - expect) / 1.1)) + (run.ease >= 2 ? 1 : 0) + (run.ease >= 3 ? 1 : 0);
  const edge = Math.min(4, over);
  return {
    heft, edge,
    tough: Math.round(k * ((p >= 0.35 ? 1 : 0) + (p >= 0.8 ? 1 : 0))) + Math.ceil(edge / 2),
    might: Math.round(k * (p >= 0.65 ? 1 : 0)) + Math.floor(edge / 2),
  };
}

// An exercise inside a pod: its own creatures, and its rule.
function podEncounter(run, node) {
  const pod = podByKey(run.pod);
  // each level down is a little harder: quicker waves, then hardier creatures, then a bigger hull
  const L = levelOf(run), lv = levelsOf(run);
  const p = lv > 1 ? L / (lv - 1) : 1, last = L >= lv - 1;
  const tough = pod.tough || 0;
  const hull = Math.min(10, (pod.hull || 8) + (L >= 4 ? 1 : 0));
  const rateUp = (pod.rateUp || 0) + L * 0.025;
  const ed = podEdge(run, pod);
  // a pod's boss is set for the pod; it only answers a deck that's outgrown it
  if (node.type === "boss") { const b = POD_BOSSES[pod.boss]; return { ...b, twist: b.twistLate ? null : pod.twist, tough: (b.tough || 0) + tough + Math.ceil(ed.edge / 2), might: Math.floor(ed.edge / 2), edge: ed.edge }; }
  const r = rng(node.seed);
  const half = node.tier - pod.tierAct * 2;
  const easy = pod.foes[0], hard = pod.foes[1] || pod.foes[0];
  // the last level splits at its middle; the levels before it mix in the pod's
  // harder creatures a little more each level down
  const mix = last ? (half === 2 ? 1 : 0) : Math.max(0, Math.min(1, (p - 0.25) / 0.75));
  const pool = mix >= 0.5 ? hard : easy;
  const t = node.tier;
  const pick = () => { const from = r() < mix ? hard : easy; return from[Math.floor(r() * from.length)]; };
  const lanes = shuffleR([0, 1, 2, 3], r);
  const hunter = () => pod.hunters[Math.floor(r() * pod.hunters.length)];
  const gate = node.type === "gate", elite = node.type === "elite";
  const front = [[pick(), lanes[0]], ["ballastweight", lanes[1]]];
  // hunters come out in a hunt, in the second half of the last level, and in the deepest levels before it
  if (gate || elite || (half === 2 && (last || p >= 0.75))) front.push([hunter(), lanes[3]]);
  const deep = [[pick(), lanes[2]]];
  // a level's guardian: a hunter out front, and deeper down another in the Deep and longer waves
  if (gate && p >= 0.5) deep.push([hunter(), lanes[3]]);
  if (gate && L >= 5) front[1] = [pick(), lanes[1]];
  const waves = gate ? [...WAVES[t], ...(p >= 0.5 ? [2, 1, 2] : [1, 2])] : WAVES[t];
  const script = waves.map((n) => Array.from({ length: n }, () => [pick(), Math.floor(r() * 4)]));
  const name = gate ? gateInfo(run).name : elite ? pod.names?.elite || `${pod.short}: the hunt` : lv > 1 ? `${pod.short}, level ${L + 1}` : `${pod.short}, exercise ${run.won + 1}`;
  return { name, elite: gate || elite, setup: { front, deep }, script, improv: pool, rate: RATE[t] + rateUp + (gate ? 0.04 : elite ? 0.02 : 0) + (run.watch || 0) * 0.08, rule: pod.rule, twist: pod.twist, hull, tough: tough + ed.tough + (gate && L >= 3 && p >= 0.7 ? 1 : 0), might: ed.might, edge: ed.edge, terrain: terrainFor(r, t) };
}

// The sea floor under the table: 0-2 features, dealt fresh for each exercise.
const TERRAIN_IDS = ["rock", "vent", "kelp", "current", "sinkhole"];
function terrainFor(r, t) {
  if (!t) return [];
  const x = r(), n = x < 0.25 ? 0 : x < 0.72 ? 1 : 2;
  const lanes = shuffleR([0, 1, 2, 3], r);
  return Array.from({ length: n }, (_, i) => {
    const id = TERRAIN_IDS[Math.floor(r() * TERRAIN_IDS.length)];
    const lane = lanes[i];
    return [id, lane, id === "current" ? (lane === 0 ? 1 : lane === 3 ? -1 : r() < 0.5 ? -1 : 1) : 0];
  });
}

// Act 1's boss: two rounds. In each, the Dredger drags your strongest creature across.
export const DREDGER = {
  name: "The Dredger", boss: true, key: "dredger", terrain: [["vent", 1], ["current", 3, -1]],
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
// Act 2's boss: its lamp pulls your attacks in, and every few turns it eats
// the best card in your hand. In the second round the lights go out.
export const LAMPLIGHTER = {
  name: "The Lamplighter", boss: true, key: "lamplighter", terrain: [["kelp", 0], ["kelp", 3]],
  setup: { front: [["lamplighter", 1], ["hatchetfish", 3]], deep: [["lampeel", 2]] },
  script: [[["hatchetfish", 0]], [], [["lampeel", 2]], [["boxjelly", 3]], [], [["angler", 3]], [["lampeel", 0]], [["viperfish", 2]]],
  improv: ["hatchetfish", "lampeel", "boxjelly", "dragonfish", "angler"], rate: 0.4, swallowEvery: 4,
  stage2: {
    setup: { front: [["lamplighter", 2], ["ballastweight", 0]], deep: [["angler", 1]] },
    script: [[["lampeel", 3]], [["viperfish", 0]], [["hatchetfish", 1], ["boxjelly", 3]], [["angler", 0]], [["lampeel", 1], ["dragonfish", 3]], [["isopod", 0]], [["viperfish", 3]], [["lampeel", 1]]],
    improv: ["lampeel", "viperfish", "angler", "dragonfish", "isopod", "boxjelly"], rate: 0.5, swallowEvery: 3, dark: true,
  },
};
// Act 3's boss: MOTHER herself. She vents the cabin's air every turn and copies
// your best creature into her Deep (unless she's been blinded).
export const MOTHER_BOSS = {
  name: "MOTHER", boss: true, key: "mother", terrain: [["vent", 1], ["current", 3, -1]],
  setup: { front: [["mothershand", 1], ["ballastweight", 2], ["drowned", 3]], deep: [["lampeel", 0]] },
  script: [[["hatchetfish", 3]], [["lampeel", 0]], [], [["drowned", 3]], [["angler", 1]], [["lampeel", 3], ["hatchetfish", 0]], [["drowned", 2]], [["viperfish", 1]]],
  improv: ["drowned", "lampeel", "angler", "viperfish", "isopod"], rate: 0.55, vent: 4, mimicEvery: 3,
  stage2: {
    setup: { front: [["mothershand", 2], ["occupant", 1], ["drowned", 3]], deep: [["electricray", 0]] },
    script: [[["drowned", 0]], [["lampeel", 3]], [["viperfish", 1]], [["occupant", 0]], [["electricray", 3]], [["drowned", 2], ["hatchetfish", 0]], [["gulper", 1]], [["lampeel", 3]]],
    improv: ["drowned", "occupant", "lampeel", "electricray", "gulper", "viperfish"], rate: 0.6, vent: 5, mimicEvery: 2, dark: true,
  },
};
// Act 3's boss: the floor opens under your best creature, scalding it, and the
// lane stays hot. In the second round, the field is full of chimneys.
export const SMOKER = {
  name: "The Smoker", boss: true, key: "smoker", terrain: [["kelp", 0], ["rock", 3]],
  setup: { front: [["smoker", 1], ["scaleworm", 3]], deep: [["eelpout", 2]] },
  script: [[["ventshrimp", 0]], [], [["eelpout", 3]], [], [["scaleworm", 2]], [["ventshrimp", 0]], [], [["eelpout", 2]]],
  improv: ["ventshrimp", "eelpout", "scaleworm", "hatchetfish", "boxjelly"], rate: 0.35, eruptEvery: 4,
  stage2: {
    setup: { front: [["smoker", 2], ["scaleworm", 0], ["eelpout", 3]], deep: [["eelpout", 1]] },
    script: [[["ventshrimp", 3]], [], [["eelpout", 0]], [["scaleworm", 1]], [], [["eelpout", 3]], [["lampeel", 0]], [["ventshrimp", 1]]],
    improv: ["eelpout", "scaleworm", "ventshrimp", "hatchetfish", "lampeel"], rate: 0.45, eruptEvery: 2,
  },
};
// Act 4's boss: welds your empty lanes shut, so you have nowhere to play. With
// nowhere left to weld, it hammers your weakest creature.
export const FOREMAN = {
  name: "The Foreman", boss: true, key: "foreman", terrain: [["current", 0, 1], ["sinkhole", 2]],
  setup: { front: [["foreman", 1], ["drone", 3]], deep: [["rivetfish", 2]] },
  script: [[["rivetfish", 0]], [], [["drone", 3]], [], [["tenant", 2]], [["rivetfish", 0]], [], [["drone", 2]]],
  improv: ["drone", "rivetfish", "tenant", "lampeel", "hatchetfish"], rate: 0.35, weldEvery: 4,
  stage2: {
    setup: { front: [["foreman", 2], ["tenant", 0]], deep: [["drone", 1]] },
    script: [[["rivetfish", 3]], [], [["drone", 0]], [["tenant", 1]], [], [["rivetfish", 3], ["rivetfish", 0]], [["drowned", 1]], [["drone", 3]]],
    improv: ["drone", "rivetfish", "tenant", "drowned", "lampeel"], rate: 0.45, weldEvery: 3,
  },
};
export const BOSSES = { dredger: DREDGER, lamplighter: LAMPLIGHTER, smoker: SMOKER, foreman: FOREMAN, mother: MOTHER_BOSS };

// ---------- what the nodes do ----------
export function trawlOffer(run, node, { rich = false } = {}) {
  const r = rng(node.seed ^ (rich ? 0x77 : 0));
  const rare = rich ? 0.45 : Math.min(0.3, 0.05 + run.act * 0.06 + node.row * 0.01), unc = rich ? 0.55 : Math.min(0.5, 0.3 + run.act * 0.08 + node.row * 0.01);
  // in a pod: two of its own, and one from the wider sea (a rich net, two)
  if (run.pod) {
    const pool = [...podByKey(run.pod).trawl], out = [], own = rich ? 1 : 2;
    while (out.length < own && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    const sea = { common: [...POOL.common], uncommon: [...POOL.uncommon], rare: [...POOL.rare] };
    let guard = 0;
    while (out.length < 3 && guard++ < 50) { const x = r(), tier = x < rare + 0.15 ? "rare" : x < rare + unc + 0.15 ? "uncommon" : "common"; const id = sea[tier][Math.floor(r() * sea[tier].length)]; if (!out.includes(id)) out.push(id); }
    return out;
  }
  const pool = { common: [...POOL.common], uncommon: [...POOL.uncommon], rare: [...POOL.rare] };
  for (const id of run.unlocked || []) if (UNLOCKABLE[id] && !pool[UNLOCKABLE[id]].includes(id)) pool[UNLOCKABLE[id]].push(id);
  const out = [];
  let guard = 0;
  while (out.length < 3 && guard++ < 50) {
    const x = r();
    const tier = x < rare ? "rare" : x < rare + unc ? "uncommon" : "common";
    const id = pool[tier][Math.floor(r() * pool[tier].length)];
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
export function takeCard(run, id, extraSigil = null) { const sp = spec(run, id); if (extraSigil && !sp.sigils.includes(extraSigil) && sp.sigils.length < MAX_SIGILS) { sp.sigils.push(extraSigil); sp.mutant = 1; } run.deck.push(sp); return sp; }
// Sometimes the net brings up a mutant: one of the three carries a sigil its kind doesn't
export function trawlMutant(run, node, ids, { rich = false } = {}) {
  const r = rng(node.seed ^ 0x6d75);
  if (r() > (rich ? 0.6 : 0.35)) return null;
  const i = Math.floor(r() * ids.length), base = CARDS[ids[i]].sigils;
  if (base.length >= MAX_SIGILS) return null;
  const partners = partnersOf(base), all = Object.keys(SIGILS).filter((k) => !base.includes(k));
  const pickFrom = partners.length && r() < 0.5 ? partners : all;
  return { i, sig: pickFrom[Math.floor(r() * pickFrom.length)] };
}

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

// ---------- the workbench: what you make is made out of what you give up ----------
// It starts as the recipe's card, then takes ALL the givers' Power and Health and
// their sigils, room allowing: always bigger than everything that went into it.
// It costs what the costliest of them cost, so you can't make a cheap giant.
export function benchPreview(run, out, uids) {
  const base = CARDS[out], givers = uids.map((u) => findSpec(run, u)).filter(Boolean);
  const sigils = [...base.sigils];
  for (const g of givers) for (const x of g.sigils) if (!sigils.includes(x) && sigils.length < MAX_SIGILS) sigils.push(x);
  const p = givers.reduce((a, g) => a + g.power, 0), h = givers.reduce((a, g) => a + g.hp, 0);
  const cost = Math.max(base.cost, ...givers.map((g) => asCard(g).cost));
  return { power: base.power + p, hp: base.hp + h, sigils, cost };
}
export function make(run, out, uids) {
  const pv = benchPreview(run, out, uids);
  for (const u of uids) removeCard(run, u);
  const sp = takeCard(run, out);
  Object.assign(sp, { power: pv.power, hp: pv.hp, sigils: pv.sigils, made: true });
  if (pv.cost !== CARDS[out].cost) sp.cost = pv.cost;
  return sp;
}

// ---------- the splicing table: any two become one ----------
// The first keeps its kind; it takes half the second's strength (rounded up) and its sigils, room allowing.
export const canSplice = (a, b) => !!a && !!b && a.uid !== b.uid;
export function splicePreview(a, b) {
  const sig = [...a.sigils]; for (const x of b.sigils) if (!sig.includes(x) && sig.length < MAX_SIGILS) sig.push(x);
  return { ...a, power: a.power + Math.ceil(b.power / 2), hp: a.hp + Math.ceil(b.hp / 2), sigils: sig };
}
export function splice(run, aUid, bUid) {
  const a = findSpec(run, aUid), b = findSpec(run, bUid);
  if (!canSplice(a, b) || run.deck.length <= MIN_DECK) return null;
  const p = splicePreview(a, b);
  a.power = p.power; a.hp = p.hp; a.sigils = p.sigils; a.spliced = (a.spliced || 0) + 1;
  removeCard(run, bUid);
  return a;
}
// ---------- the furnace: burn some, breathe more ----------
export const FURNACE_MAX = 3, FURNACE_AIR = 6;
export const furnaceRoom = (run) => Math.max(0, Math.min(FURNACE_MAX, run.deck.length - MIN_DECK));
export function burn(run, uids) {
  const n = Math.min(uids.length, furnaceRoom(run));
  for (const u of uids.slice(0, n)) removeCard(run, u);
  if (n) addAir(run, n * FURNACE_AIR);
  return n;
}

// ---------- the mutagen vat: three sigils to choose from ----------
// Seeded by the stop and the creature, so leaving and coming back offers the same three.
// One of them will make a resonance with what it already has, if any can.
export function mutateOffer(run, node, uid) {
  const sp = findSpec(run, uid); if (!sp) return [];
  const r = rng((node.seed ^ (uid * 2654435761)) >>> 0 || 1);
  const all = Object.keys(SIGILS).filter((k) => !sp.sigils.includes(k));
  const partners = partnersOf(sp.sigils).filter((k) => all.includes(k));
  const out = [];
  if (partners.length) out.push(partners[Math.floor(r() * partners.length)]);
  const rest = shuffleR(all.filter((k) => !out.includes(k)), r);
  while (out.length < 3 && rest.length) out.push(rest.shift());
  return shuffleR(out, r);
}
// what a sigil would make with the creature's others: the resonance names
export const wouldMake = (sigils, sig) => Object.entries(COMBOS).filter(([, c]) => (c.a === sig && sigils.includes(c.b)) || (c.b === sig && sigils.includes(c.a))).map(([k]) => k);
export function mutate(run, uid, sig, drop = null) {
  const sp = findSpec(run, uid); if (!sp || !SIGILS[sig] || sp.sigils.includes(sig)) return null;
  if (drop) sp.sigils = sp.sigils.filter((x) => x !== drop);
  if (sp.sigils.length >= MAX_SIGILS) return null;
  sp.sigils.push(sig); sp.mutated = (sp.mutated || 0) + 1;
  return sp;
}
// ---------- the moulting tank: shed a sigil, come out bigger ----------
export function moult(run, uid, sig) {
  const sp = findSpec(run, uid); if (!sp || !sp.sigils.includes(sig)) return null;
  sp.sigils = sp.sigils.filter((x) => x !== sig); sp.power += 1; sp.hp += 1; sp.moulted = (sp.moulted || 0) + 1;
  return sp;
}
// ---------- the spawning pool: a copy, a size smaller ----------
export const canClone = (sp) => !!sp && sp.hp >= 2;
export function clone(run, uid) {
  const sp = findSpec(run, uid); if (!canClone(sp)) return null;
  const { uid: _u, fused, pressed, grafted, fed, mutated, moulted, cloned, spliced, ...rest } = sp;
  const copy = { ...rest, uid: run.nextUid++, sigils: [...sp.sigils], power: Math.max(0, sp.power - 1), hp: Math.max(1, sp.hp - 1), cloned: 1 };
  run.deck.push(copy);
  return copy;
}

// ---------- wrecks: things to salvage ----------
export function wreckOffer(run, node) {
  const r = rng(node.seed ^ 0x3c);
  return shuffleR(Object.keys(ITEMS), r).slice(0, 3);
}
export function addItem(run, id) { if (run.items.length >= MAX_ITEMS || !ITEMS[id]) return false; run.items.push(id); return true; }
export function spendItems(run, spent) { for (const id of spent) { const i = run.items.indexOf(id); if (i >= 0) run.items.splice(i, 1); } }

// ---------- the cabin's air, carried from fight to fight ----------
// What you spend holding your breath stays spent. A won exercise lets the
// scrubbers catch up a little; a spare tank, an air pocket or a canister
// puts more back; a new act starts full.
export const AIR_AFTER_WIN = 10, AIR_POCKET = 40, AIR_AFTER_TANK = 60;
export const airOf = (run) => run.air ?? 100;
export function afterBattle(run, result, air) {
  run.air = result === "win" ? Math.min(100, air + AIR_AFTER_WIN) : Math.max(air, AIR_AFTER_TANK);
  return run.air;
}
export function addAir(run, n) { run.air = Math.min(100, airOf(run) + n); return run.air; }

// ---------- air pockets ----------
export function feed(run, uid) { const sp = findSpec(run, uid); if (!sp) return null; sp.power += 1; sp.hp += 1; sp.fed = (sp.fed || 0) + 1; return sp; }

// ---------- echoes: something in the dark, and a choice ----------
// Each has a key, the words, and two choices. main.js carries them out.
export const ECHOES = [
  { key: "sack", text: "A diver's sack, snagged on a rock. Something inside it is moving.", yes: "Open it", no: "Leave it" },
  { key: "trade", text: "MOTHER's voice, very close: \"Give me one of your creatures, Occupant, and I'll give you a spare tank.\"", yes: "Give her one", no: "Refuse" },
  { key: "krill", text: "A cloud of krill drifts past the bathysphere, thick as smoke.", yes: "Net some", no: "Let them go" },
  { key: "hull", text: "The hull groans. A seam is weeping water. You could patch it with something from your deck.", yes: "Patch it (lose your weakest creature)", no: "Leave it (start the next exercise with 2 ballast)" },
  { key: "blood", text: "Blood in the water. Something big is following the smell.", yes: "Feed it a creature", no: "Go on quietly" },
  { key: "ada", text: "A green light at the edge of the porthole, and Ada's voice: \"I left something down here for you. It isn't much.\"", yes: "Follow the light", no: "Ignore her" },
];
export function echoFor(node) { return ECHOES[Math.floor(rng(node.seed ^ 0xec)() * ECHOES.length)]; }
export const weakest = (run) => [...run.deck].sort((a, b) => (a.power * 1.2 + a.hp * 0.6 + a.sigils.length) - (b.power * 1.2 + b.hp * 0.6 + b.sigils.length))[0];
export function randomCard(r, tier = "rare", run) {
  const pool = [...POOL[tier], ...((run?.unlocked) || []).filter((id) => UNLOCKABLE[id] === tier)];
  return pool[Math.floor(r() * pool.length)];
}

// ---------- saving ----------
const KEY = "hadal.run.v2";
export function saveRun(run) { try { localStorage.setItem(run.pod ? POD_KEY : KEY, JSON.stringify(run)); } catch {} }
export function loadRun() { try { const r = JSON.parse(localStorage.getItem(KEY) || "null"); return r && r.v === 2 && !r.done ? r : null; } catch { return null; } }
// the fight you're in the middle of, so closing the page doesn't lose it (or win you another go at it)
const FIGHT_KEY = "hadal.fight.v1";
export function saveFight(key, text) { try { localStorage.setItem(FIGHT_KEY, JSON.stringify({ key, at: text })); } catch {} }
export function loadFight(key) { try { const f = JSON.parse(localStorage.getItem(FIGHT_KEY) || "null"); return f && f.key === key ? f.at : null; } catch { return null; } }
export function clearRun(pod = false) { try { localStorage.removeItem(pod ? POD_KEY : KEY); } catch {} }

// ---------- the Corridor ----------
const POD_KEY = "hadal.pod.v1";
export function loadPodRun() { try { const r = JSON.parse(localStorage.getItem(POD_KEY) || "null"); return r && r.pod && !r.done ? r : null; } catch { return null; } }
// A pod run: the cards you packed, a short chart of the pod's own, one spare tank.
export function newPodRun(podKey, packed, seed = (Date.now() % 2147483647) | 1) {
  const pod = podByKey(podKey);
  const run = { v: 2, pod: podKey, seed, nextUid: 1, deck: [], act: pod.tierAct, row: 0, lane: 2, lives: 1, air: 100, won: 0, done: null, visited: [[0, 2]], log: [], items: [], unlocked: [], beat: [], watch: pod.watch || 0, flags: {}, level: 0, levels: pod.levels || 1, rowBase: 0 };
  run.deck = packed.map((sp) => ({ ...sp, sigils: [...sp.sigils], uid: run.nextUid++, packed: true, from: sp.uid }));
  run.map = podMap(run);
  return run;
}
function podMap(run) {
  const pod = podByKey(run.pod), L = levelOf(run);
  return makeMap(rng(run.seed ^ (0x90d + L * 7919)), pod.tierAct, { pod, level: L, levels: levelsOf(run) });
}
// A level's guardian is down: the next level's chart, deeper, with fresh air
// and your spare tank back if you'd spent it.
export function nextLevel(run) {
  run.rowBase = (run.rowBase || 0) + rowsOf(run);
  run.level = levelOf(run) + 1;
  run.row = 0; run.lane = 2; run.visited = [[0, 2]];
  run.map = podMap(run);
  run.air = 100;
  run.lives = Math.max(run.lives, 1);
  run.pending = false;
  return run;
}
