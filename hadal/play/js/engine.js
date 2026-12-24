// engine.js — HADAL battle rules. Pure logic, no DOM: every action mutates the
// state and returns a list of events (with a board snapshot after each one) that
// the UI plays back in order.
//
// The rules in one breath: each turn you get Breath (1, rising to 6) to spend on
// cards. Holding your breath buys 1 more Breath for 10% of the cabin's air.
// Creatures attack the slot straight across; an empty slot lets the damage into
// the defender's ballast. Eight ballast sinks a side. MOTHER's next creatures
// wait in the Deep row behind hers and are only visible by sonar.
import { CARDS, STARTER_DECK, PHANTOM_NAMES, ITEMS, COMBOS } from "./cards.js?v=n0s";

export const LANES = 4;
export const BALLAST_MAX = 8;
export const BREATH_MAX = 6;
export const HOLD_COST = 10; // % of cabin air per extra Breath
export const PING_COST = 1;

// ---------- seeded RNG ----------
export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.at = () => a; // where it's got to, so a fight can be put away and picked up again
  return next;
}

function shuffle(arr, r) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------- MOTHER's script for the first exercise ----------
// Each entry: cards she sends into the Deep at the end of that MOTHER turn,
// as [cardId, preferredLane]. After the script she improvises.
// Other encounters (run.js) pass their own { setup, script, improv, rate }.
const SETUP = { front: [["rustcrab", 1], ["ballastweight", 2]], deep: [["barracuda", 0], ["moonjelly", 3]] };
const SCRIPT = [
  [["grenadier", 2]],
  [["moonjelly", 0], ["barracuda", 3]],
  [["grenadier", 1], ["dragonfish", 2]],
  [["barracuda", 0], ["moonjelly", 3]],
  [["dragonfish", 2], ["grenadier", 1]],
  [["grenadier", 3], ["barracuda", 0]],
  [["occupant", 1], ["moonjelly", 2]],
  [["barracuda", 2], ["dragonfish", 0]],
];
const IMPROV = ["rustcrab", "barracuda", "moonjelly", "grenadier", "dragonfish", "grenadier", "barracuda"];

// ---------- state ----------
let uidCounter = 1;
export function makeCard(id, extra = {}) {
  const c = CARDS[id];
  if (!c) throw new Error("Unknown card " + id);
  const card = { uid: uidCounter++, id, name: c.name, short: c.short, cost: c.cost, power: c.power, hp: c.hp, maxHp: c.hp, zone: c.zone, sigils: [...c.sigils], talks: !!c.talks, ...extra };
  // Buoyant: cheaper to play (worked out here, so the card face shows what you pay)
  if (card.sigils.includes("buoyant") && !("cost" in extra)) card.cost = Math.max(0, card.cost - 1);
  return card;
}
// A run deck holds specs: an id plus anything changed on the way (stats,
// grafted sigils, a new name). Strings are plain cards.
export function fromSpec(spec) {
  if (typeof spec === "string") return makeCard(spec);
  const { uid, ...rest } = spec;
  const c = makeCard(spec.id, rest);
  c.sigils = [...(spec.sigils || CARDS[spec.id].sigils)];
  c.maxHp = c.hp;
  c.runUid = uid;
  return c;
}

export const FIRST_EXERCISE = { setup: SETUP, script: SCRIPT, improv: IMPROV };

// tools: things found in the cabin ({ torch, wrench }), each usable once per exercise.
// watch: how closely MOTHER is watching you (0-4); each level is a 12% chance
// she sends one more creature down with every wave.
// items: things salvaged from wrecks (cards.js ITEMS), each used up once.
// blind: MOTHER's lens is taped over, so she can't copy your creatures.
export function newBattle({ seed = Date.now() % 2147483647, deck = STARTER_DECK, enc = FIRST_EXERCISE, tools = {}, watch = 0, items = [], blind = false, ballast = 0, air = 100, reel = 0 } = {}) {
  const r = rng(seed);
  const s = {
    seed, r,
    turn: 1,
    phase: "draw", // draw → main → (resolve) → draw … → over
    result: null, // "win" | "lose" | null
    cause: null,
    breath: 0,
    carry: 0,
    air: Math.max(1, Math.min(100, air)),
    deck: shuffle(deck.map(fromSpec), r),
    enc,
    stage: 1,
    bubbles: 10,
    hand: [],
    board: { player: Array(LANES).fill(null), mother: Array(LANES).fill(null), deep: Array(LANES).fill(null) },
    ballast: { player: 0, mother: 0 },
    pinged: Array(LANES).fill(false),
    ink: { player: Array(LANES).fill(false), mother: Array(LANES).fill(false) },
    motherTurn: 0,
    stats: { held: 0, pings: 0, pops: 0, kills: 0, lost: 0, played: 0 },
    tools: { torch: !!tools.torch, wrench: !!tools.wrench }, used: {}, watch, reelOff: reel,
    items: [...items], spent: [], blind,
    terrain: Array(LANES).fill(null),
    welded: Array(LANES).fill(0),
    iced: Array(LANES).fill(0),
  };
  for (const [id, lane, dir] of enc.terrain || []) s.terrain[lane] = { id, hp: id === "rock" ? 4 : 0, dir: dir || 1 };
  s.ballast.player = ballast;
  // Opening hand: Ada (she insists), two from the deck, one Bubble.
  s.hand.push(makeCard("ada"));
  s.hand.push(s.deck.pop(), s.deck.pop());
  s.hand.push(makeCard("bubble"));
  s.bubbles -= 1;
  // Pod 3's rule: everything is small (cheaper, and never sturdier than 3).
  if (enc.rule === "small") for (const c of [...s.deck, ...s.hand]) { if (c.id === "bubble") continue; c.cost = Math.max(0, c.cost - 1); c.hp = Math.min(c.hp, 3); c.maxHp = Math.min(c.maxHp, 3); }
  // Pod 12's rule: cold store. Everything keeps (+1 health), and nothing heals.
  if (enc.rule === "cold") for (const c of [...s.deck, ...s.hand]) { if (c.id === "bubble") continue; c.hp++; c.maxHp++; }
  setupMother(s, enc.setup);
  startTurn(s, []);
  return s;
}

// Put a fight away as plain data, and pick it up again exactly where it was:
// same board, same hand, same draws and dice still to come.
export const freeze = (s) => JSON.stringify({ ...s, r: s.r.at() });
export function thaw(text) {
  const s = JSON.parse(text); s.r = rng(s.r);
  for (const c of [...s.deck, ...s.hand, ...s.board.player, ...s.board.mother, ...s.board.deep]) if (c?.uid >= uidCounter) uidCounter = c.uid + 1;
  return s;
}

// One of MOTHER's creatures. Deeper pods breed them hardier.
function foe(s, id) {
  const c = makeCard(id, { side: "mother" });
  const t = s.enc.tough || 0;
  if (t && c.hp > 0) { c.hp += t; c.maxHp += t; }
  const m = s.enc.might || 0;
  if (m && c.power > 0) c.power += m;
  return c;
}
function setupMother(s, setup) {
  for (const [id, lane] of setup.front || []) s.board.mother[lane] = foe(s, id);
  for (const [id, lane] of setup.deep || []) s.board.deep[lane] = foe(s, id);
}

function snap(s) {
  const c = (x) => (x ? { ...x, sigils: [...x.sigils] } : null);
  return {
    board: { player: s.board.player.map(c), mother: s.board.mother.map(c), deep: s.board.deep.map(c) },
    ballast: { ...s.ballast },
    terrain: s.terrain.map((t) => (t ? { ...t } : null)),
    welded: [...s.welded],
    iced: [...(s.iced || [])],
  };
}
function emit(s, events, ev) { events.push({ ...ev, snap: snap(s) }); }

function startTurn(s, events) {
  // a running bilge pump on your side gives a Breath each turn
  const pumps = s.board.player.reduce((n, c) => n + (has(c, "pump") ? (combo(c, "gills") ? 2 : 1) : 0), 0);
  // You start one Breath ahead of the turn count so the opening isn't a scramble:
  // turn 1 gives 2, turn 2 gives 3 … converging on the cap by turn 5. MOTHER's
  // pre-placed board attacks from the first round, so this buys room to answer it.
  s.breath = Math.min(s.turn + 1, BREATH_MAX) + s.carry + pumps;
  // regrowing creatures heal a little every turn
  if (s.enc.rule !== "cold") for (const sd of ["player", "mother"]) s.board[sd].forEach((c, l) => {
    if (c && has(c, "regrow") && c.hp < c.maxHp) { c.hp++; emit(s, events, { type: "heal", side: sd, lane: l }); }
  });
  // Spawning: every other turn, a Fry in an empty lane beside it
  if (s.turn % 2 === 0) for (const sd of ["player", "mother"]) s.board[sd].forEach((c, l) => {
    if (!has(c, "spawner")) return;
    const free = [l - 1, l + 1].filter((x) => x >= 0 && x < LANES && !s.board[sd][x] && !(sd === "player" && s.welded[x]));
    if (!free.length) return;
    const at = free[Math.floor(s.r() * free.length)], big = combo(c, "nursery");
    const fry = makeCard("fry", { side: sd, power: big ? 2 : 1, hp: big ? 2 : 1, maxHp: big ? 2 : 1 });
    s.board[sd][at] = fry;
    emit(s, events, { type: "spawn", side: sd, lane: at, card: fry, fry: true });
  });
  if (s.carry) emit(s, events, { type: "carry", amount: s.carry });
  s.carry = 0;
  s.pinged = Array(LANES).fill(false);
  s.reeled = 0;
  s.phase = s.deck.length || s.bubbles ? "draw" : "main";
}

// ---------- helpers ----------
const other = (side) => (side === "player" ? "mother" : "player");
const has = (card, sig) => !!card && card.sigils.includes(sig);
// a resonance: both of its sigils on the one creature
const combo = (card, key) => !!card && card.sigils.includes(COMBOS[key].a) && card.sigils.includes(COMBOS[key].b);

export function powerOf(s, side, card) {
  if (!card) return 0;
  const row = s.board[side];
  const abyssal = row.filter((c) => c && c.zone === "Abyssal").length;
  const lane = row.indexOf(card);
  const vent = lane >= 0 && s.terrain?.[lane]?.id === "vent" ? 1 : 0;
  // Shoaling: +1 attack from each shoaling creature beside it
  const shoal = lane >= 0 ? [lane - 1, lane + 1].filter((l) => l >= 0 && l < LANES && has(row[l], "shoal")).length : 0;
  return card.power + (card.zone === "Abyssal" && abyssal >= 3 ? 1 : 0) + (card.power > 0 ? vent : 0) + (card.rage || 0) + shoal;
}
const terrainAt = (s, lane, id) => s.terrain?.[lane]?.id === id;

// What the player can see in the Deep row.
// "card" = fully revealed, "blip" = something is there, "static" = can't tell.
export function deepView(s, lane) {
  const c = s.board.deep[lane];
  const lit = s.pinged[lane] || has(s.board.player[lane], "biolum");
  if (lit) return c ? "card" : "empty";
  if (s.air <= 40 || isDark(s)) return "static";
  return c ? "blip" : "empty";
}

// Some bosses put the lights out: the Deep shows nothing unless you light it.
export const isDark = (s) => !!encNow(s).dark;

function checkEnd(s, events) {
  if (s.result) return true;
  let res = null, cause = null;
  const next = s.stage === 1 ? s.enc.stage2 : s.stage === 2 ? s.enc.stage3 : null;
  if (s.ballast.mother >= hullOf(s, "mother") && next) {
    // The boss surfaces again: her rows are cleared and refilled, her ballast pumped out.
    s.stage++; s.motherTurn = 0;
    s.board.mother = Array(LANES).fill(null); s.board.deep = Array(LANES).fill(null);
    s.ballast.mother = 0;
    s.ink.mother = Array(LANES).fill(false);
    setupMother(s, next.setup);
    emit(s, events, { type: "stage", stage: s.stage });
    return false;
  }
  if (s.ballast.mother >= hullOf(s, "mother")) { res = "win"; cause = "sunk"; }
  else if (s.ballast.player >= BALLAST_MAX) { res = "lose"; cause = "sunk"; }
  else if (s.air <= 0) { res = "lose"; cause = "blackout"; }
  if (res) {
    s.result = res; s.cause = cause; s.phase = "over";
    emit(s, events, { type: "over", result: res, cause });
    return true;
  }
  return false;
}

// ---------- damage and death ----------
function damage(s, events, side, lane, amount, source) {
  const card = s.board[side][lane];
  if (!card) return 0;
  let dmg = amount;
  if (has(card, "pressurised")) dmg = Math.max(0, dmg - 1);
  if (terrainAt(s, lane, "kelp")) dmg = Math.max(0, dmg - 1);
  // Carapace: the first hit that would hurt it does nothing
  if (dmg > 0 && has(card, "carapace") && !card.shelled) { card.shelled = true; emit(s, events, { type: "shell", side, lane }); return 0; }
  card.hp -= dmg;
  emit(s, events, { type: "hit", side, lane, amount: dmg, blocked: amount - dmg, source });
  // Molt: the first death in an exercise is only a skin
  if (card.hp <= 0 && has(card, "molt") && !card.molted) {
    card.molted = true; card.hp = combo(card, "lazarus") ? Math.max(1, Math.ceil(card.maxHp / 2)) : 1;
    if (combo(card, "shed")) card.shelled = false;
    emit(s, events, { type: "molt", side, lane });
  }
  // Frenzy: what doesn't kill it makes it angrier
  if (dmg > 0 && card.hp > 0 && has(card, "frenzy") && (card.rage || 0) < 3) { card.rage = (card.rage || 0) + 1; emit(s, events, { type: "grow", side, lane, frenzy: true }); }
  if (dmg > 0 && has(card, "ink")) {
    for (const l of [lane - 1, lane + 1]) if (l >= 0 && l < LANES) s.ink[side][l] = true;
    emit(s, events, { type: "ink", side, lane });
  }
  if (card.hp <= 0) kill(s, events, side, lane);
  return dmg;
}

function kill(s, events, side, lane) {
  const card = s.board[side][lane];
  if (!card) return;
  s.board[side][lane] = null;
  if (side === "mother") s.stats.kills++; else s.stats.lost++;
  emit(s, events, { type: "die", side, lane, card });
  // A bubble that's killed bursts: its Breath now if it's your turn, else at the start of your next.
  if (side === "player" && card.id === "bubble") {
    const v = puffOf(card), now = s.phase === "main";
    if (now) s.breath += v; else s.carry += v;
    s.stats.bursts = (s.stats.bursts || 0) + 1;
    emit(s, events, { type: "burst", lane, amount: v, now });
  }
  // Scavengers anywhere on the table feed.
  for (const sd of ["player", "mother"]) {
    s.board[sd].forEach((c, l) => {
      if (c && has(c, "scavenger") && (c.fed || 0) < (combo(c, "apex") ? 6 : 3)) { c.fed = (c.fed || 0) + 1; c.power++; c.hp++; c.maxHp++; emit(s, events, { type: "grow", side: sd, lane: l }); }
    });
  }
  if (has(card, "swarm")) {
    const spawn = (l) => {
      const kid = makeCard(card.id, { side: card.side });
      kid.sigils = combo(card, "feeding") ? ["scavenger"] : kid.sigils.filter((x) => x !== "swarm");
      kid.power = 1; kid.hp = 1; kid.maxHp = 1;
      s.board[side][l] = kid;
      emit(s, events, { type: "spawn", side, lane: l, card: kid });
    };
    spawn(lane);
    const free = [lane - 1, lane + 1].filter((l) => l >= 0 && l < LANES && !s.board[side][l]);
    if (free.length) spawn(free[Math.floor(s.r() * free.length)]);
  }
  if (has(card, "bloom")) {
    emit(s, events, { type: "bloom", side, lane });
    for (const l of [lane - 1, lane + 1]) {
      const c = l >= 0 && l < LANES ? s.board[side][l] : null; if (!c) continue;
      c.power++; c.hp++; c.maxHp++;
      if (combo(card, "thornbloom") && !has(c, "barbed") && c.sigils.length < 3) c.sigils.push("barbed");
      emit(s, events, { type: "grow", side, lane: l });
    }
  }
  if (has(card, "implode")) {
    emit(s, events, { type: "implode", side, lane });
    const targets = [[side, lane - 1], [side, lane + 1], [other(side), lane]];
    for (const [sd, l] of targets) if (l >= 0 && l < LANES && s.board[sd][l]) damage(s, events, sd, l, 2, "implode");
  }
}

// One creature's attack: Twin Strike swings twice.
function attack(s, events, side, lane) {
  const atk = s.board[side][lane];
  if (!atk) return;
  if (s.iced?.[lane]) { emit(s, events, { type: "frozen", side, lane }); return; }
  if (atk.asleep) { atk.asleep = false; emit(s, events, { type: "snore", side, lane }); return; }
  strike(s, events, side, lane);
  if (has(atk, "twin") && s.board[side][lane] === atk && !s.result) strike(s, events, side, lane);
}
// One blow. Lure on the defending side can pull it sideways.
function strike(s, events, side, lane) {
  const atk = s.board[side][lane];
  if (!atk) return;
  const pow = powerOf(s, side, atk);
  if (pow <= 0) return;
  const def = other(side);
  let target = lane;
  for (const l of [lane - 1, lane + 1]) {
    if (l >= 0 && l < LANES && has(s.board[def][l], "lure") && !has(s.board[def][lane], "lure")) { target = l; break; }
  }
  if (target !== lane) emit(s, events, { type: "lured", side, from: lane, to: target });
  emit(s, events, { type: "attack", side, lane, target });
  if (s.ink[def][target]) {
    s.ink[def][target] = false;
    emit(s, events, { type: "miss", side: def, lane: target });
    return;
  }
  // a rock in the lane takes the blow
  if (terrainAt(s, target, "rock")) {
    const rock = s.terrain[target];
    rock.hp -= pow;
    if (rock.hp <= 0) { s.terrain[target] = null; emit(s, events, { type: "rock", lane: target, broke: true }); }
    else emit(s, events, { type: "rock", lane: target, broke: false });
    return;
  }
  if (s.board[def][target]) {
    const victim = s.board[def][target], before = victim.hp;
    const dealt = damage(s, events, def, target, pow, "attack");
    const killed = s.board[def][target] !== victim;
    if (dealt > 0 && side === "player" && has(atk, "siphon")) { s.carry++; emit(s, events, { type: "siphon", lane }); }
    if (dealt > 0 && side === "player" && combo(atk, "bloodlust")) s.carry++;
    if (dealt > 0 && has(atk, "venom") && !killed && victim.power > 0) { victim.power--; emit(s, events, { type: "venom", side: def, lane: target }); }
    // Leech: drinks what it spills
    if (dealt > 0 && has(atk, "leech") && s.board[side][lane] === atk && atk.hp < atk.maxHp) { atk.hp = Math.min(atk.maxHp, atk.hp + dealt); emit(s, events, { type: "heal", side, lane }); }
    if (killed && has(atk, "devour") && s.board[side][lane] === atk) { atk.power++; atk.hp++; atk.maxHp++; emit(s, events, { type: "grow", side, lane }); }
    // Piercing: what's left over goes on into the hull
    if (killed && has(atk, "piercing") && dealt > before) {
      const into = dealt - before;
      s.ballast[def] = Math.min(hullOf(s, def), s.ballast[def] + into);
      emit(s, events, { type: "ballast", side: def, amount: into, lane: target, pierce: true });
    }
    // Barbed: hit it and you bleed
    if (dealt >= 0 && has(victim, "barbed") && s.board[side][lane] === atk) {
      emit(s, events, { type: "barb", side: def, lane: target });
      damage(s, events, side, lane, combo(victim, "urchin") ? 2 : 1, "barb");
    }
  } else {
    const into = terrainAt(s, target, "sinkhole") ? pow * 2 : pow;
    s.ballast[def] = Math.min(hullOf(s, def), s.ballast[def] + into);
    emit(s, events, { type: "ballast", side: def, amount: into, lane: target });
    if (side === "player" && has(atk, "siphon")) { s.carry++; emit(s, events, { type: "siphon", lane }); }
    if (side === "player" && combo(atk, "bloodlust")) s.carry++;
  }
  if (has(atk, "electric")) {
    emit(s, events, { type: "shock", side: def, lane: target });
    for (const l of [target - 1, target + 1]) {
      const v = l >= 0 && l < LANES ? s.board[def][l] : null; if (!v) continue;
      damage(s, events, def, l, combo(atk, "arc") ? 2 : 1, "shock");
      if (combo(atk, "neurotoxin") && s.board[def][l] === v && v.power > 0) { v.power--; emit(s, events, { type: "venom", side: def, lane: l }); }
    }
  }
}

// ---------- player actions ----------
export function draw(s, source) {
  const events = [];
  if (s.phase !== "draw") return events;
  let card = null;
  if (source === "bubble" && s.bubbles > 0) { s.bubbles--; card = makeBubble(s); }
  else if (source === "deck" && s.deck.length) card = s.deck.pop();
  else return events;
  // Hypoxia: at 20% air, the hand starts to lie.
  if (s.air <= 20 && s.r() < 0.5) {
    const name = PHANTOM_NAMES[Math.floor(s.r() * PHANTOM_NAMES.length)];
    s.hand.push({ ...makeCard("krill"), name, phantom: true, sigils: [], power: 9, hp: 9, maxHp: 9, cost: 1, zone: "Air" });
    emit(s, events, { type: "phantom" });
  }
  s.hand.push(card);
  s.phase = "main";
  emit(s, events, { type: "draw", source, card });
  return events;
}

// Reel in: spend Breath to pull one more card from your deck mid-turn.
// 2 Breath, then 3, then 4 in the same turn.
export const reelCost = (s) => Math.max(1, 2 + (s.reeled || 0) - (s.reelOff || 0));
export const canReel = (s) => s.phase === "main" && !s.result && s.deck.length > 0 && s.breath >= reelCost(s);
export function reel(s) {
  const events = [];
  if (!canReel(s)) return events;
  s.breath -= reelCost(s); s.reeled = (s.reeled || 0) + 1; s.stats.reeled = (s.stats.reeled || 0) + 1;
  const card = s.deck.pop();
  s.hand.push(card);
  emit(s, events, { type: "draw", source: "reel", card });
  return events;
}

// What each boss is about to do, and how many of your turns until it does (0 = when you end this one).
const OMEN_TEXT = {
  dredger: ["The Dredger", "drags your strongest creature over to MOTHER's side"],
  lamplighter: ["The Lamplighter", "swallows the costliest card in your hand"],
  smoker: ["The Smoker", "bursts a vent under your strongest creature (2 damage)"],
  matron: ["The Matron", "tucks your strongest creature back into your hand"],
  first: ["The First", "copies your strongest creature into MOTHER's Deep"],
  deacon: ["The Deacon", "calls your weakest creature across to MOTHER's side"],
  cook: ["The Cook", "takes the costliest card in your hand for the pot"],
  bookie: ["The Bookie", "takes the costliest card in your hand as a stake"],
  foreman: ["The Foreman", "welds one of your empty lanes shut for two turns (or hammers your weakest creature)"],
};
const ROTATE = ["tucks your strongest creature back into your hand", "calls your weakest creature across to her side", "takes the costliest card in your hand for the pot", "copies your strongest creature into her Deep"];
export function omens(s) {
  if (!s || s.result) return [];
  const enc = encNow(s), out = [];
  const alive = (id) => s.board.mother.some((c) => c && c.id === id && !c.dredged);
  const until = (n) => (n - 1 - (s.motherTurn % n) + n) % n;
  const add = (every, id, what = OMEN_TEXT[id][1], who = OMEN_TEXT[id][0]) => { if (every && alive(id)) out.push({ id, who, what, in: until(every) }); };
  add(enc.dredgeEvery, "dredger"); add(enc.swallowEvery, "lamplighter"); add(enc.eruptEvery, "smoker"); add(enc.tuckEvery, "matron");
  add(enc.copyEvery, "first"); add(enc.convertEvery, "deacon"); add(enc.weldEvery, "foreman");
  if (enc.potEvery) { add(enc.potEvery, "cook"); add(enc.potEvery, "bookie"); }
  if (enc.rotateEvery && alive("motherscore")) { const t = s.motherTurn + until(enc.rotateEvery); out.push({ id: "motherscore", who: "MOTHER's core", what: ROTATE[Math.floor(t / enc.rotateEvery) % 4], in: until(enc.rotateEvery) }); }
  if (enc.vent && alive("mothershand")) out.push({ id: "vent", who: "MOTHER's Hand", what: `vents <b>${enc.vent}% of your air</b> every turn, until you bring it down`, in: 0 });
  if (enc.mimicEvery && alive("mothershand") && !s.blind) out.push({ id: "mothershand", who: "MOTHER's Hand", what: "copies your strongest creature into her Deep", in: until(enc.mimicEvery) });
  if (s.enc.rule === "hymn") out.push({ id: "hymn", who: "The hymn", what: "heals every creature on MOTHER's side", in: (2 - (s.motherTurn % 3) + 3) % 3 });
  const t = twistNow(s);
  if (t) {
    // the next turn this twist will fire on
    let n = 0; for (; n < 12; n++) { const mt = s.motherTurn + n, tt = t.override ? { ...t, key: OVERRIDE[Math.floor(mt / 3) % OVERRIDE.length] } : t; if (mt % t.every === t.at) { out.push({ id: "twist", who: t.override ? "MOTHER" : TWISTS[tt.key].name, what: TWISTS[tt.key].text, in: n }); break; } }
  }
  return out;
}

export function canPlay(s, handIdx, lane) {
  const c = s.hand[handIdx];
  return s.phase === "main" && !!c && lane >= 0 && lane < LANES && !s.board.player[lane] && !s.welded[lane] && c.cost <= s.breath;
}

export function play(s, handIdx, lane) {
  const events = [];
  if (!canPlay(s, handIdx, lane)) return events;
  const [card] = s.hand.splice(handIdx, 1);
  s.breath -= card.cost;
  if (card.phantom) { emit(s, events, { type: "vanish", card, lane }); return events; }
  card.side = "player";
  s.board.player[lane] = card;
  s.stats.played++;
  emit(s, events, { type: "play", card, lane });
  // Pod 15's rule: every creature worth copying (cost 2+) you play, MOTHER gets a weaker copy of it in her Deep.
  // MOTHER's core does it too, and her copies come out hardier.
  if ((s.enc.rule === "mirror" || encNow(s).mirror) && card.cost >= 2 && card.id !== "bubble" && !card.talks && !s.board.deep[lane]) {
    const mh = encNow(s).mirrorHp || 1;
    s.board.deep[lane] = makeCard(card.id, { side: "mother", power: Math.max(0, card.power - 1), hp: mh, maxHp: mh, sigils: [], copied: true });
    emit(s, events, { type: "mirror", lane, card });
  }
  return events;
}

export function holdBreath(s) {
  const events = [];
  if (s.phase !== "main" || s.air <= 0) return events;
  s.air = Math.max(0, s.air - HOLD_COST);
  s.breath++;
  s.stats.held++;
  emit(s, events, { type: "hold", air: s.air });
  checkEnd(s, events);
  return events;
}

export function ping(s, lane) {
  const events = [];
  if (s.phase !== "main" || s.breath < PING_COST || s.pinged[lane]) return events;
  s.breath -= PING_COST;
  s.pinged[lane] = true;
  s.stats.pings++;
  emit(s, events, { type: "ping", lane, card: s.board.deep[lane] });
  return events;
}

// ---------- tools from the cabin ----------
export const canUse = (s, tool) => s.phase === "main" && !s.result && !!s.tools?.[tool] && !s.used[tool];
// The torch: light every lane of the Deep for this turn.
export function useTorch(s) {
  const events = [];
  if (!canUse(s, "torch")) return events;
  s.used.torch = true;
  s.pinged = Array(LANES).fill(true);
  emit(s, events, { type: "torch" });
  return events;
}
// The wrench: crack MOTHER's strongest creature in the front row for 2.
export function useWrench(s) {
  const events = [];
  if (!canUse(s, "wrench")) return events;
  let best = -1;
  s.board.mother.forEach((c, l) => { if (c && (best < 0 || powerOf(s, "mother", c) > powerOf(s, "mother", s.board.mother[best]))) best = l; });
  if (best < 0) return events;
  s.used.wrench = true;
  emit(s, events, { type: "wrench", lane: best });
  damage(s, events, "mother", best, 2, "wrench");
  checkEnd(s, events);
  return events;
}

// ---------- items salvaged from wrecks ----------
export const canItem = (s, i) => s.phase === "main" && !s.result && !!s.items[i] && itemReady(s, s.items[i]);
function itemReady(s, id) {
  if (id === "harpoon") return s.board.deep.some(Boolean);
  if (id === "shears") return s.board.mother.some(Boolean);
  if (id === "handpump") return s.ballast.player > 0;
  if (id === "gaff") return s.deck.length > 0;
  if (id === "canister") return s.air < 100;
  return true;
}
export function useItem(s, i) {
  const events = [];
  if (!canItem(s, i)) return events;
  const [id] = s.items.splice(i, 1);
  s.spent.push(id);
  emit(s, events, { type: "item", id, name: ITEMS[id].name });
  if (id === "flare") { s.pinged = Array(LANES).fill(true); emit(s, events, { type: "torch", item: true }); }
  if (id === "canister") { s.air = Math.min(100, s.air + 20); emit(s, events, { type: "air", air: s.air }); }
  if (id === "handpump") { s.ballast.player = Math.max(0, s.ballast.player - 3); emit(s, events, { type: "pumped" }); }
  if (id === "gaff") { for (let k = 0; k < 2 && s.deck.length; k++) { const card = s.deck.pop(); s.hand.push(card); emit(s, events, { type: "draw", source: "gaff", card }); } }
  if (id === "harpoon") {
    let best = -1;
    s.board.deep.forEach((c, l) => { if (c && (best < 0 || c.power > s.board.deep[best].power)) best = l; });
    const card = s.board.deep[best];
    s.board.deep[best] = null; s.stats.kills++;
    emit(s, events, { type: "harpoon", lane: best, card });
  }
  if (id === "shears") {
    let best = -1;
    s.board.mother.forEach((c, l) => { if (c && (best < 0 || powerOf(s, "mother", c) > powerOf(s, "mother", s.board.mother[best]))) best = l; });
    emit(s, events, { type: "wrench", lane: best, item: true });
    damage(s, events, "mother", best, 3, "shears");
    checkEnd(s, events);
  }
  return events;
}

// A bubble from the jar: now and then a double one, worth two Breath.
export const DOUBLE_BUBBLE = 0.25;
const puffOf = (c) => c.puff || 1;
function makeBubble(s) {
  return s.r() < DOUBLE_BUBBLE ? makeCard("bubble", { puff: 2, hp: 2, maxHp: 2, name: "Double Bubble", short: "Dbl Bubble" }) : makeCard("bubble");
}
export function pop(s, lane) {
  const events = [];
  const c = s.board.player[lane];
  if (s.phase !== "main" || !c || c.id !== "bubble") return events;
  s.board.player[lane] = null;
  s.breath += puffOf(c);
  s.stats.pops++;
  emit(s, events, { type: "pop", lane });
  return events;
}

// End the player's turn: your creatures attack, then MOTHER takes hers.
export function endTurn(s) {
  const events = [];
  if (s.phase !== "main" && s.phase !== "draw") return events;
  s.phase = "resolve";
  emit(s, events, { type: "phase", who: "player" });
  for (let l = 0; l < LANES; l++) { attack(s, events, "player", l); if (checkEnd(s, events)) return events; }

  // MOTHER's turn.
  emit(s, events, { type: "phase", who: "mother" });
  for (let l = 0; l < LANES; l++) {
    if (s.board.deep[l] && !s.board.mother[l]) {
      s.board.mother[l] = s.board.deep[l]; s.board.deep[l] = null;
      emit(s, events, { type: "surface", lane: l, card: s.board.mother[l] });
    }
  }
  for (let l = 0; l < LANES; l++) { attack(s, events, "mother", l); if (checkEnd(s, events)) return events; }
  queueMother(s, events);
  if (s.result) return events;
  drift(s, events);
  s.motherTurn++;
  s.turn++;
  startTurn(s, events);
  emit(s, events, { type: "phase", who: "you" });
  return events;
}

// Currents carry your creatures along, one lane, at the end of every turn.
function drift(s, events) {
  const moved = new Set();
  for (let l = 0; l < LANES; l++) {
    const t = s.terrain[l], c = s.board.player[l];
    if (!t || t.id !== "current" || !c || moved.has(c)) continue;
    const to = l + t.dir;
    if (to < 0 || to >= LANES || s.board.player[to]) continue;
    s.board.player[to] = c; s.board.player[l] = null; moved.add(c);
    emit(s, events, { type: "drift", from: l, to });
  }
}

function encNow(s) { return s.stage === 3 && s.enc.stage3 ? s.enc.stage3 : s.stage >= 2 && s.enc.stage2 ? s.enc.stage2 : s.enc; }
// How much ballast sinks each side. Deeper pods build MOTHER a bigger hull.
export function hullOf(s, side) { return side === "mother" ? (encNow(s).hull || s.enc.hull || BALLAST_MAX) : BALLAST_MAX; }
export const stagesOf = (enc) => 1 + (enc.stage2 ? 1 : 0) + (enc.stage3 ? 1 : 0);

// ---------- the pods' twists ----------
// Each pod plays by a twist of its own, on top of its rule. MOTHER's core uses all of them.
export const TWISTS = {
  lullaby: { name: "Lullaby", every: 3, at: 1, text: "sings your strongest creature to sleep: it misses its next attack" },
  tithe: { name: "The collection", every: 3, at: 0, text: "takes a tithe: the costliest card in your hand costs 1 more, for good" },
  freezer: { name: "The freezer", every: 5, at: 2, text: "ices over the lane with your strongest creature: nothing in it attacks, either side, for two turns" },
  reflect: { name: "The mirror", every: 4, at: 3, text: "turns: your row is reversed, end to end" },
};
const OVERRIDE = ["lullaby", "tithe", "freezer", "reflect"];
function twistNow(s) {
  const t = encNow(s).twist || s.enc.twist;
  if (t !== "override") return t ? { key: t, ...TWISTS[t] } : null;
  // MOTHER's own pod: every third turn, another pod's trick, in turn
  const k = OVERRIDE[Math.floor(s.motherTurn / 3) % OVERRIDE.length];
  return { key: k, ...TWISTS[k], every: 3, at: 2, override: true };
}
const strongest = (s) => { let best = -1; s.board.player.forEach((c, l) => { if (c && c.id !== "bubble" && (best < 0 || powerOf(s, "player", c) + c.hp > powerOf(s, "player", s.board.player[best]) + s.board.player[best].hp)) best = l; }); return best; };
function lullaby(s, events) {
  const l = strongest(s);
  if (l < 0) { emit(s, events, { type: "lullaby", lane: -1 }); return; }
  s.board.player[l].asleep = true;
  emit(s, events, { type: "lullaby", lane: l, card: s.board.player[l] });
}
function tithe(s, events) {
  let best = -1;
  s.hand.forEach((c, i) => { if (c.id !== "bubble" && !c.talks && (best < 0 || c.cost > s.hand[best].cost)) best = i; });
  if (best < 0) { emit(s, events, { type: "tithe", card: null }); return; }
  const c = s.hand[best]; c.cost++; c.tithed = (c.tithed || 0) + 1;
  emit(s, events, { type: "tithe", card: c });
}
function freezer(s, events) {
  let l = strongest(s);
  if (l < 0) l = Math.floor(s.r() * LANES);
  s.iced[l] = 2;
  emit(s, events, { type: "ice", lane: l });
}
function reflect(s, events) {
  s.board.player.reverse(); s.ink.player.reverse();
  emit(s, events, { type: "reflect" });
}
const TWIST_FN = { lullaby, tithe, freezer, reflect };
function runTwist(s, events) {
  const t = twistNow(s);
  if (t && s.motherTurn % t.every === t.at) TWIST_FN[t.key](s, events);
}

// The Dredger's scoop: every few turns it drags your strongest creature
// across the table and it fights for MOTHER.
function dredge(s, events) {
  let best = -1;
  s.board.player.forEach((c, l) => { if (c && c.id !== "bubble" && (best < 0 || powerOf(s, "player", c) + c.hp > powerOf(s, "player", s.board.player[best]) + s.board.player[best].hp)) best = l; });
  if (best < 0) { emit(s, events, { type: "dredge", from: -1 }); return; }
  const card = s.board.player[best];
  const to = [best, ...[0, 1, 2, 3].filter((l) => l !== best)].find((l) => !s.board.mother[l]);
  s.board.player[best] = null;
  if (to === undefined) { s.stats.lost++; emit(s, events, { type: "dredge", from: best, to: -1, card }); return; }
  card.side = "mother"; card.dredged = true;
  s.board.mother[to] = card;
  emit(s, events, { type: "dredge", from: best, to, card });
}

// The Lamplighter's lamp: you look at it, and it takes the best card in your hand.
function swallow(s, events) {
  let best = -1;
  s.hand.forEach((c, i) => { if (c.id !== "bubble" && !c.talks && (best < 0 || c.cost > s.hand[best].cost)) best = i; });
  if (best < 0) { emit(s, events, { type: "swallow", card: null }); return; }
  const [card] = s.hand.splice(best, 1);
  s.stats.lost++;
  emit(s, events, { type: "swallow", card });
}
// MOTHER copies your strongest creature into her Deep. Not if she's blind.
function mimic(s, events) {
  let best = -1;
  s.board.player.forEach((c, l) => { if (c && c.id !== "bubble" && (best < 0 || c.power + c.hp > s.board.player[best].power + s.board.player[best].hp)) best = l; });
  const lane = [best, 0, 1, 2, 3].find((l) => l >= 0 && !s.board.deep[l]);
  if (best < 0 || lane === undefined) return;
  const src = s.board.player[best];
  const copy = makeCard(src.id, { side: "mother", power: src.power, hp: src.maxHp, maxHp: src.maxHp, sigils: [...src.sigils], copied: true });
  s.board.deep[lane] = copy;
  emit(s, events, { type: "mimic", from: best, lane, card: copy });
}

// The Smoker: a new vent bursts open under your strongest creature. It scalds
// it, and the lane stays hot (+1 attack, for both sides) for the rest of the fight.
function erupt(s, events) {
  let best = -1;
  s.board.player.forEach((c, l) => { if (c && c.id !== "bubble" && (best < 0 || c.power + c.hp > s.board.player[best].power + s.board.player[best].hp)) best = l; });
  const lane = best >= 0 ? best : Math.floor(s.r() * LANES);
  s.terrain[lane] = { id: "vent", hp: 0, dir: 1 };
  emit(s, events, { type: "erupt", lane, card: s.board.player[lane] || null });
  if (s.board.player[lane]) damage(s, events, "player", lane, 2, "erupt");
}
// The Matron: puts your strongest creature back to bed, into your hand, mended.
function tuck(s, events) {
  let best = -1;
  s.board.player.forEach((c, l) => { if (c && c.id !== "bubble" && (best < 0 || c.power + c.hp > s.board.player[best].power + s.board.player[best].hp)) best = l; });
  if (best < 0) { emit(s, events, { type: "tuck", from: -1 }); return; }
  const card = s.board.player[best];
  s.board.player[best] = null; card.hp = card.maxHp;
  s.hand.push(card);
  emit(s, events, { type: "tuck", from: best, card });
}
// The Deacon calls your weakest creature across the aisle, to sit on MOTHER's side.
// With no room on her side of its lane, he lays hands on it instead.
function convert(s, events) {
  let worst = -1;
  s.board.player.forEach((c, l) => { if (c && c.id !== "bubble" && !c.talks && (worst < 0 || c.power + c.hp < s.board.player[worst].power + s.board.player[worst].hp)) worst = l; });
  if (worst < 0) { emit(s, events, { type: "convert", from: -1 }); return; }
  const card = s.board.player[worst];
  const row = !s.board.mother[worst] ? "mother" : !s.board.deep[worst] ? "deep" : null;
  if (!row) { emit(s, events, { type: "convert", from: worst, to: null, card }); damage(s, events, "player", worst, 2, "convert"); return; }
  s.board.player[worst] = null;
  card.side = "mother"; card.converted = true;
  s.board[row][worst] = card;
  s.stats.lost++;
  emit(s, events, { type: "convert", from: worst, to: row, card });
}
// The Cook takes the best card in your hand for the pot, and feeds it to her own.
function pot(s, events) {
  let best = -1;
  s.hand.forEach((c, i) => { if (c.id !== "bubble" && !c.talks && (best < 0 || c.cost > s.hand[best].cost)) best = i; });
  if (best < 0) { emit(s, events, { type: "pot", card: null }); return; }
  const [card] = s.hand.splice(best, 1);
  s.stats.lost++;
  const cook = s.board.mother.find((c) => c && (c.id === "cook" || c.id === "motherscore" || c.id === "bookie")); if (cook) { cook.power++; cook.hp = Math.min(cook.maxHp, cook.hp + 2); }
  emit(s, events, { type: "pot", card });
}
// Pod 9's rule: every third turn the congregation sings, and every creature is mended.
function hymn(s, events) {
  for (const sd of ["player", "mother"]) s.board[sd].forEach((c) => { if (c) c.hp = c.maxHp; });
  emit(s, events, { type: "hymn" });
}
// The Foreman: welds a plate over one of your empty lanes for two turns.
// With nowhere empty to weld, its hammer comes down on your weakest creature.
function weld(s, events) {
  const open = [0, 1, 2, 3].filter((l) => !s.board.player[l] && !s.welded[l]);
  if (open.length) {
    const lane = open[Math.floor(s.r() * open.length)];
    s.welded[lane] = 2;
    emit(s, events, { type: "weld", lane });
    return;
  }
  let worst = -1;
  s.board.player.forEach((c, l) => { if (c && (worst < 0 || c.hp < s.board.player[worst].hp)) worst = l; });
  if (worst < 0) return;
  emit(s, events, { type: "weld", lane: -1, hit: worst });
  damage(s, events, "player", worst, 2, "hammer");
}

function queueMother(s, events) {
  const enc = encNow(s);
  // A boss's power only works while the boss itself is still on the table.
  const alive = (id) => s.board.mother.some((c) => c && c.id === id && !c.dredged);
  if (enc.dredgeEvery && alive("dredger") && s.motherTurn % enc.dredgeEvery === enc.dredgeEvery - 1) dredge(s, events);
  if (enc.swallowEvery && alive("lamplighter") && s.motherTurn % enc.swallowEvery === enc.swallowEvery - 1) swallow(s, events);
  if (enc.eruptEvery && alive("smoker") && s.motherTurn % enc.eruptEvery === enc.eruptEvery - 1) erupt(s, events);
  if (enc.tuckEvery && alive("matron") && s.motherTurn % enc.tuckEvery === enc.tuckEvery - 1) tuck(s, events);
  if (enc.copyEvery && alive("first") && s.motherTurn % enc.copyEvery === enc.copyEvery - 1) mimic(s, events);
  if (enc.rotateEvery && alive("motherscore") && s.motherTurn % enc.rotateEvery === enc.rotateEvery - 1) [tuck, convert, pot, mimic][Math.floor(s.motherTurn / enc.rotateEvery) % 4](s, events);
  if (enc.convertEvery && alive("deacon") && s.motherTurn % enc.convertEvery === enc.convertEvery - 1) convert(s, events);
  if (enc.potEvery && (alive("cook") || alive("bookie")) && s.motherTurn % enc.potEvery === enc.potEvery - 1) pot(s, events);
  if (s.enc.rule === "hymn" && s.motherTurn % 3 === 2) hymn(s, events);
  if (s.iced.some(Boolean)) { s.iced = s.iced.map((n) => Math.max(0, n - 1)); emit(s, events, { type: "thaw" }); }
  runTwist(s, events);
  if (s.welded.some(Boolean)) { s.welded = s.welded.map((n) => Math.max(0, n - 1)); emit(s, events, { type: "cool" }); }
  if (enc.weldEvery && alive("foreman") && s.motherTurn % enc.weldEvery === enc.weldEvery - 1) weld(s, events);
  const hand = alive("mothershand");
  if (enc.vent && (hand || alive("motherscore"))) {
    s.air = Math.max(0, s.air - enc.vent);
    emit(s, events, { type: "vent", air: s.air });
    if (checkEnd(s, events)) return;
  }
  if (enc.mimicEvery && hand && !s.blind && s.motherTurn % enc.mimicEvery === enc.mimicEvery - 1) mimic(s, events);
  let wave = (enc.script || SCRIPT)[s.motherTurn];
  if (!wave) {
    const pool = enc.improv || IMPROV;
    const base = enc.rate ?? 0.4;
    const n = s.r() < base + Math.min(0.4, s.motherTurn * 0.04) ? 2 : 1;
    wave = Array.from({ length: n }, () => [pool[Math.floor(s.r() * pool.length)], Math.floor(s.r() * LANES)]);
  }
  if (s.watch && s.r() < s.watch * 0.12) {
    const pool = enc.improv || IMPROV;
    wave = [...wave, [pool[Math.floor(s.r() * pool.length)], Math.floor(s.r() * LANES)]];
  }
  for (const [id, pref] of wave) {
    const order = [pref, ...shuffle([0, 1, 2, 3].filter((l) => l !== pref), s.r)];
    const lane = order.find((l) => !s.board.deep[l]);
    if (lane === undefined) continue;
    s.board.deep[lane] = foe(s, id);
    emit(s, events, { type: "queue", lane });
  }
}
