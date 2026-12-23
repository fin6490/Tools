// data.js — VALE's living machine, as data. The specimens on its strands are
// HADAL's creatures: VALE bred them, and HADAL's pods were the breeding
// programme. Their sigils mean something new on a reel. Pure data, no DOM.
import { CARDS as HC, SIGILS as HS, ZONES } from "../../../hadal/play/js/cards.js";

export const FAMS = ["Sunlit", "Twilight", "Midnight", "Abyssal", "Drowned", "Machine"];
export const FAM_HUE = Object.fromEntries(Object.entries(ZONES).map(([k, v]) => [k, v.hue]));

// A HADAL creature as a specimen: Pulse is what it adds to a bond, Bite and Hide
// are how it fights in the front row.
export function speciesOf(id) {
  const c = HC[id];
  if (!c) return null;
  return { name: c.short || c.name, fam: c.zone, pulse: 3 + 2 * c.cost, bite: c.power, hide: c.hp, sigils: (c.sigils || []).filter((s) => SIG[s]), flavour: c.flavour };
}
export const hasSpecies = (id) => !!HC[id];

// What each HADAL sigil does on a reel. Glyphs and names come from HADAL.
const T = {
  biolum: "Its strand shows an extra cell each way. +2 Pulse in the front row.",
  pressurised: "+2 Hide in the front row.",
  ink: "In the front row, a bite aimed at its lane does nothing.",
  lure: "In the front row, bites aimed at the lanes either side come to it instead.",
  siphon: "When it's in a bond, +1 Charge next pull.",
  swarm: "Counts as any species for a Clone bond.",
  implode: "In the front row, if a bite gets through it, it bursts: 2% off the unit's Core.",
  pump: "+1 Charge next pull when it lands in the front row.",
  scavenger: "+1 Pulse for the rest of the fight whenever you're bitten or sacrifice something (up to +6).",
  venom: "In the front row, a bite on it is 2 weaker.",
  electric: "When it's in a bond, the cells above and below it add their Pulse too.",
  regrow: "When it's in a bond, heal 1 Body.",
  barbed: "In the front row, when it's bitten, the unit's Core takes the bite too, ×10 or more: the bigger the unit, the more it hurts.",
  twin: "Its Pulse counts twice.",
  leech: "When it's in a bond, heal 2 Body.",
  shoal: "+2 Surge to any bond it's in.",
  molt: "In the front row, the first bite that gets through it each fight does nothing.",
  frenzy: "+3 Pulse for every pull this fight that you've been bitten.",
  piercing: "Its Bite counts twice over as Pulse.",
  spawner: "When it's in a bond, a Fry is born onto its strand for the rest of the fight.",
  devour: "Each time it's in a bond, +2 Pulse for the rest of the fight.",
  carapace: "In the front row, the first bite that would get through it each fight is shrugged off.",
  buoyant: "Breeding or cloning it costs 1 less Biomass.",
  bloom: "When you sacrifice it, the specimens beside it on its strand get +4 Pulse for the fight.",
};
export const SIG = Object.fromEntries(Object.entries(T).map(([k, text]) => [k, { name: HS[k]?.name || k, glyph: HS[k]?.glyph || "•", text }]));

// Resonances: two sigils on one specimen that make more of each other (HADAL's names).
export const RES = {
  neurotoxin: { name: "Neurotoxin", a: "venom", b: "electric", text: "A bite on it is 4 weaker, not 2." },
  arc: { name: "Arc", a: "electric", b: "piercing", text: "The cells above and below add double their Pulse." },
  urchin: { name: "Urchin", a: "barbed", b: "pressurised", text: "Bites on it come back three times as hard." },
  gills: { name: "Gills", a: "pump", b: "siphon", text: "Its Charge comes 2 at a time." },
  lazarus: { name: "Lazarus", a: "molt", b: "regrow", text: "It molts every pull, not once a fight." },
  shed: { name: "Shed Shell", a: "molt", b: "carapace", text: "Its carapace grows back every pull." },
  nursery: { name: "Nursery", a: "spawner", b: "shoal", text: "Its Fry are born Shoaling." },
  apex: { name: "Apex", a: "devour", b: "scavenger", text: "Every time it devours, +1 Pulse for good." },
  feeding: { name: "Feeding Frenzy", a: "swarm", b: "scavenger", text: "It scavenges +2 at a time." },
  bloodlust: { name: "Bloodlust", a: "twin", b: "leech", text: "Its Pulse counts three times." },
  thornbloom: { name: "Thornbloom", a: "bloom", b: "barbed", text: "When sacrificed, its neighbours get +8, not +4." },
};
export const resOf = (sigils = []) => Object.keys(RES).filter((k) => sigils.includes(RES[k].a) && sigils.includes(RES[k].b));
export const partnersOf = (sigils = []) => [...new Set(Object.values(RES).flatMap((r) => (sigils.includes(r.a) && !sigils.includes(r.b) ? [r.b] : sigils.includes(r.b) && !sigils.includes(r.a) ? [r.a] : [])))];

// Bonds: what a line makes, left to right over 3+ strands. Pulse × Surge.
export const BONDS = {
  colony: { name: "Colony", pulse: 60, surge: 12, text: "Five of one species." },
  bloodline: { name: "Bloodline", pulse: 30, surge: 6, text: "One family, with Hide rising or falling every step." },
  clone: { name: "Clone", pulse: 20, surge: 4, text: "Three or more of one species (Swarm fills in, but two must be the real thing)." },
  chain: { name: "Chain", pulse: 12, surge: 3, text: "Hide rising or falling every step." },
  kin: { name: "Kin", pulse: 8, surge: 2, text: "Three or more of one family." },
};
export const BOND_ORDER = ["colony", "bloodline", "clone", "chain", "kin"];
export const LEN = { 3: { p: 1, s: 0 }, 4: { p: 1.5, s: 2 }, 5: { p: 2, s: 4 } };
// the lines: a row for each strand, top 0, front 1, bottom 2
export const LINES = [
  { id: "top", name: "Top row", rows: [0, 0, 0, 0, 0] },
  { id: "front", name: "Front row", rows: [1, 1, 1, 1, 1] },
  { id: "bot", name: "Bottom row", rows: [2, 2, 2, 2, 2] },
  { id: "v", name: "The V", rows: [0, 1, 2, 1, 0] },
  { id: "a", name: "The Λ", rows: [2, 1, 0, 1, 2] },
];

// The strands the Symbiont was grown with, in the fitting bay. Intake stock.
export const STARTER = [
  ["krill", "lanternfish", "hermit", "krill", "cuttlefish"],
  ["sardines", "krill", "seastar", "lanternfish", "hermit"],
  ["krill", "cuttlefish", "lionfish", "hagfish", "lanternfish"],
];
// From the second copy on, three Symbionts wait in the bay, and you pick one.
export const KITS = {
  shoal: { name: "The Shoal", mk: "MK-0", text: "Many of the same few things. <b>Clones</b> come easily, and copying makes them come easier.", strands: STARTER },
  ladder: { name: "The Ladder", mk: "MK-1", organ: "gill", text: "Thin on the left, thick on the right. <b>Chains</b> nearly every pull, and it was grown with a <b>Gill Lattice</b> that makes them hit harder. Its left side is soft.", strands: [
    ["krill", "hatchetfish", "seaangel", "lanternfish", "hagfish"], ["ventshrimp", "urchin", "cuttlefish", "seapig", "hermit"], ["hermit", "krill", "tubeworm", "lionfish", "sardines"]] },
  reef: { name: "The Reef", mk: "MK-2", text: "All shell, nearly all one family. <b>Kin</b> most pulls, blocks most bites, and hurts whatever bites it. It never hits very hard.", strands: [
    ["hermit", "urchin", "hermit", "tubeworm", "urchin"], ["urchin", "hermit", "blobfish", "hermit", "urchin"], ["hermit", "tubeworm", "urchin", "blobfish", "hermit"]] },
};
// What grows on a new strand (a 4th, a 5th)
export const NEW_STRAND = [["krill", "lanternfish", "seastar"], ["krill", "hermit", "sardines"]];
export const MIN_STRAND = 3, MAX_STRAND = 8, MAX_TANK = 6;

// What the tanks around the complex hold, and what units carry, by how rare.
export const POOL = {
  common: ["krill", "lanternfish", "hermit", "cuttlefish", "pufferfish", "hagfish", "seapig", "combjelly", "blobfish", "barreleye", "seastar", "lionfish", "seaangel", "urchin", "sardines", "seabutterfly", "anemone", "ventshrimp", "hatchetfish", "moonjelly"],
  uncommon: ["moray", "angler", "siphonophore", "isopod", "viperfish", "chimaera", "boxjelly", "electricray", "dumbo", "yeticrab", "lamprey", "bobbit", "mantis", "spidercrab", "nautilus", "broodocto", "swallower", "loosejaw", "eelpout", "lampeel", "dragonfish", "grenadier"],
  rare: ["gulper", "vampsquid", "frilled", "giantsquid", "goblinshark", "coelacanth", "crownthorns", "mimic"],
};

// The mutagen bath: what can happen, and how likely. Shown before you commit.
export const MUTATE = [
  { id: "sigil", name: "Grows a new sigil", p: 35, good: true },
  { id: "pulse", name: "+3 Pulse", p: 25, good: true },
  { id: "body", name: "+1 Bite, +1 Hide", p: 15, good: true },
  { id: "fam", name: "Its family shifts", p: 15 },
  { id: "tumour", name: "A tumour: −3 Pulse", p: 10, bad: true },
];

// The lab's prices (Biomass, or power cells)
export const COST = { sequence: 5, breed: 3, splice: 4, mutate: 2, clone: 5, cull: 2, feed: [0, 4, 8], strand: [0, 0, 0, 4, 8], slot: 3, heal: 6 /* Body per cell */, render: 2 };

// Organs: grafted into the machine's body. They change how every bond scores,
// and level up when you feed them (1 to 3).
export const ORGANS = {
  heart: { name: "Second Heart", text: (l) => `+${1 + 2 * l} Surge on every bond.` },
  gut: { name: "Hungry Gut", text: (l, o) => `+${o?.n || 0} Surge on every bond. Grows +${l} each time you sacrifice a specimen.` },
  brood: { name: "Brood Sac", text: (l) => `Clone bonds and Colonies: +${l} Surge for every other copy of that species in the machine.` },
  ink: { name: "Ink Gland", text: (l) => `Kin bonds and Bloodlines: +${2 + 2 * l} Surge.` },
  gill: { name: "Gill Lattice", text: (l) => `Chain bonds and Bloodlines: Pulse ×${1 + l * 0.5}.` },
  eye: { name: "Lantern Eye", text: (l) => `+1 Charge every pull${l > 1 ? `, and hold ${l - 1} more` : ""}.` },
  lung: { name: "Pressure Lung", text: (l) => `Take ${l === 3 ? 2 : 1} less from its bites each pull${l === 2 ? ", and heal 1 on a pull nothing gets through" : ""}.` },
  venom: { name: "Venom Sac", text: (l) => `Your front row has +${l} Hide.` },
  thorn: { name: "Thorn Ribs", text: (l) => `When a bite gets through, its Core takes ${l === 1 ? "about 1%" : l === 2 ? "about 2%" : "2.5%"}${l === 2 ? ", and you heal 1" : ""}.` },
  bed: { name: "Spawning Bed", text: (l) => `After each win, ${l} specimen${l > 1 ? "s" : ""} in your machine breed${l > 1 ? "" : "s"} for free.` },
  parasite: { name: "Parasite", text: (l) => `Your total ×${[1.5, 1.75, 2][l - 1]}, but it drinks 1 Body every pull.` },
  lobe: { name: "Deep Lobe", text: (l) => `Abyssal and Midnight specimens +${2 + 2 * l} Pulse.` },
  echo: { name: "Echo Node", text: (l) => `Your front-row bond scores ${l === 3 ? "three times" : "twice"}${l === 2 ? ", +2 Surge" : ""}.` },
  spine: { name: "Spinal Comb", text: (l) => `Bonds 5 strands long: Pulse ×${1 + l * 0.5}.` },
};
export const ORGAN_POOL = Object.keys(ORGANS);
export const SLOTS0 = 3, MAX_SLOTS = 5;

// Serums: in your pockets, used in a fight (or out of one). Five at most.
export const SERUMS = {
  adrenaline: { name: "Adrenaline", when: "fight", text: "+2 Charge now.", icon: "\uE002" },
  coagulant: { name: "Coagulant", when: "any", text: "Heal 8 Body.", icon: "\uE00A" },
  dart: { name: "Neurotoxin dart", when: "spun", text: "Its bites this pull do nothing.", icon: "\uE00B" },
  hormone: { name: "Growth hormone", when: "spun", pick: "mine", text: "A specimen in your window gets +6 Pulse for the fight.", icon: "▲" },
  mutagen: { name: "Mutagen shot", when: "any", pick: "any", text: "Mutate a specimen now, at the mutagen bath's odds.", icon: "\uE00C" },
  tester: { name: "Fuse tester", when: "spun", fuse: true, text: "Tells you whether the next fuse is live.", icon: "◎" },
  puller: { name: "Fuse puller", when: "spun", fuse: true, text: "Pulls the next fuse out of the rack. You see what it was.", icon: "⊓" },
  lead: { name: "Jump lead", when: "spun", text: "This pull, a live fuse hits three times, not twice. On you, it hurts double.", icon: "∿" },
  sedative: { name: "Sedative", when: "fight", text: "The unit's trick stops for the rest of the fight.", icon: "\uE00D" },
};
export const SERUM_POOL = Object.keys(SERUMS);
export const MAX_SERUMS = 5;

// The fuses. Each unit has the racks it always opens with, [live, dead]; after
// those it makes them up. The first one it ever shows you is one of each.
export const FUSE = { jolt: 2, lead: 3, shock: 5, earth: 1, nerve: 3, rack: [[2, 2], [2, 3], [3, 2]] };

// The units: VALE's security AI, each running on a machine like yours, with
// specimens in jars on its strands. They spin first. Floor 1, Intake.
export const UNITS = {
  orderly: {
    name: "ORDERLY", title: "intake orderly unit", room: "Reception", core: 800, bio: 4, cells: 2, bites: { n: 1, lo: 4, hi: 5 },
    strands: [["windupcrab", "ragdoll", "hookfish", "choirboy"], ["rivetfish", "windupcrab", "ragdoll", "ivdrip"], ["picklejar", "choirboy", "windupcrab", "attendant"]],
    organs: [], trick: null, col: "#cfd6dc",
  },
  scrubber: {
    name: "SCRUBBER", title: "decontamination unit", room: "Decontamination", core: 1600, bio: 5, cells: 2, bites: { n: 1, lo: 6, hi: 7, more: 1 },
    strands: [["pilchards", "slicer", "pilchards", "censer", "barracuda"], ["slicer", "rustcrab", "censer", "hookfish"], ["pilchards", "censer", "barracuda", "slicer", "rustcrab"]],
    organs: [{ id: "heart", l: 1 }], trick: "shove", col: "#7fd6c4",
  },
  sentry: {
    name: "SENTRY", title: "containment sentry", room: "Containment", core: 3600, bio: 5, cells: 3, bites: { n: 2, lo: 5, hi: 7 },
    strands: [["drone", "keycard", "rivetfish", "drone", "icepick"], ["keycard", "drone", "icepick", "saltedeel"], ["drone", "rivetfish", "lampeel", "icepick", "keycard"]],
    organs: [{ id: "venom", l: 1 }], trick: "clamp", col: "#ffd166",
  },
  custodian: {
    name: "CUSTODIAN", title: "records custodian", room: "Records", core: 4800, bio: 6, cells: 3, bites: { n: 2, lo: 6, hi: 8 },
    strands: [["stillcopy", "sleeper", "stillcopy", "thawed", "outline"], ["stillcopy", "outline", "sleeper", "ivdrip"], ["sleeper", "stillcopy", "thawed", "clipboard", "outline"]],
    organs: [{ id: "ink", l: 1 }], trick: "harvest", col: "#b9a7ff",
  },
  curator: {
    name: "THE CURATOR", title: "intake supervisor, guarding the lift", room: "Lift lobby", core: 12500, bio: 12, cells: 6, bites: { n: 2, lo: 5, hi: 7, more: 1 }, firewall: 300, boss: true,
    strands: [["angler", "viperfish", "dragonfish", "angler", "loosejaw"], ["viperfish", "angler", "grenadier", "lampeel", "viperfish"], ["dragonfish", "barreleye", "angler", "viperfish", "chimaera"], ["angler", "lampeel", "viperfish", "swallower", "gulper"]],
    organs: [{ id: "heart", l: 2 }, { id: "ink", l: 2 }, { id: "venom", l: 1 }], trick: "firewall", col: "#ff3b5c",
  },
};
// Floor 2, Genetics: the breeding programme's own floor, and its own security.
Object.assign(UNITS, {
  warden: {
    name: "WARDEN", title: "cold store warden", room: "Cold Store", core: 28000, bio: 7, cells: 3, bites: { n: 2, lo: 7, hi: 10 },
    strands: [["frostlouse", "freezer", "thawed", "icepick", "frostlouse"], ["saltedeel", "frostlouse", "glasssponge", "freezer"], ["icepick", "thawed", "frostlouse", "saltedeel", "glasssponge"]],
    organs: [{ id: "venom", l: 2 }], trick: "frost", col: "#9fe6ff",
  },
  pruner: {
    name: "PRUNER", title: "hatchery pruning unit", room: "Hatchery", core: 38000, bio: 7, cells: 3, bites: { n: 2, lo: 8, hi: 11 },
    strands: [["fry", "broodocto", "child", "fry", "bobbit"], ["matron", "fry", "spare", "broodocto"], ["bobbit", "child", "fry", "matron", "spare"]],
    organs: [{ id: "heart", l: 2 }], trick: "regrow", regrow: 0.1, col: "#ffb36a",
  },
  handler: {
    name: "HANDLER", title: "quarantine handler", room: "Quarantine", core: 52000, bio: 8, cells: 4, bites: { n: 3, lo: 6, hi: 8, more: 1 },
    strands: [["lamprey", "hagfish", "mantis", "scaleworm", "lamprey"], ["isopod", "smoker", "lamprey", "hagfish"], ["mantis", "scaleworm", "isopod", "smoker", "hagfish"]],
    organs: [{ id: "venom", l: 1 }, { id: "heart", l: 1 }], trick: "leech", leech: 0.01, col: "#c4ff6a",
  },
  assayer: {
    name: "ASSAYER", title: "archive assayer", room: "Archive", core: 50000, bio: 8, cells: 4, bites: { n: 2, lo: 7, hi: 10 },
    strands: [["lens", "mirrorshard", "standin", "outline", "lens"], ["mimic", "lens", "coelacanth", "standin"], ["outline", "standin", "mirrorshard", "lens", "coelacanth"]],
    organs: [{ id: "ink", l: 2 }], trick: "plating", plating: 0.015, col: "#e0e0ff",
  },
  gardener: {
    name: "THE GARDENER", title: "head of genetics, guarding the lift to floor 40", room: "Genetics lobby", core: 90000, bio: 16, cells: 8, bites: { n: 2, lo: 7, hi: 9, more: 1 }, boss: true,
    plating: 0.01, leech: 0.006, regrow: 0.07,
    strands: [["giantsquid", "vampsquid", "frilled", "giantsquid", "oarfish"], ["goblinshark", "siphonophore", "gulper", "vampsquid", "frilled"], ["crownthorns", "giantsquid", "oarfish", "goblinshark", "siphonophore"], ["vampsquid", "gulper", "frilled", "crownthorns", "giantsquid"]],
    organs: [{ id: "heart", l: 3 }, { id: "ink", l: 2 }, { id: "venom", l: 2 }], trick: "cycle", col: "#7affc8",
  },
});
// Floor 40, Executive: where the original is kept, and what keeps it.
Object.assign(UNITS, {
  accountant: {
    name: "ACCOUNTANT", title: "grid accounts unit", room: "Accounts", core: 64000, bio: 9, cells: 4, bites: { n: 2, lo: 7, hi: 10 },
    strands: [["bookie", "slip", "fruitmachine", "bookie", "ballastweight"], ["slip", "bookie", "ada", "fruitmachine"], ["fruitmachine", "ballastweight", "slip", "bookie", "ada"]],
    organs: [{ id: "ink", l: 2 }], trick: "levy", levy: 0.25, col: "#ffd27a",
  },
  linesman: {
    name: "LINESMAN", title: "switchgear linesman", room: "Switchgear", core: 90000, bio: 9, cells: 4, bites: { n: 2, lo: 8, hi: 11, more: 1 },
    strands: [["fuse", "override", "lens", "bilgepump", "fuse"], ["keycard", "fuse", "smoker", "override"], ["override", "bilgepump", "fuse", "keycard", "lens"]],
    organs: [{ id: "venom", l: 2 }], trick: "static", static: 2, col: "#6ae0ff",
  },
  nightwatch: {
    name: "NIGHTWATCH", title: "executive security", room: "Security", core: 145000, bio: 10, cells: 4, bites: { n: 3, lo: 6, hi: 9 },
    strands: [["nightlight", "lamplighter", "drowned", "candle", "nightlight"], ["visitor", "nightlight", "candle", "lamplighter"], ["drowned", "candle", "visitor", "nightlight", "lamplighter"]],
    organs: [{ id: "heart", l: 2 }], trick: "dark", col: "#8a8aff",
  },
  butler: {
    name: "BUTLER", title: "the original's butler", room: "Dining Room", core: 205000, bio: 10, cells: 4, bites: { n: 2, lo: 8, hi: 11 },
    strands: [["cook", "tenant", "occupant", "matron", "cook"], ["pewcrab", "cook", "tenant", "occupant"], ["occupant", "matron", "cook", "pewcrab", "tenant"]],
    organs: [{ id: "heart", l: 2 }, { id: "venom", l: 1 }], trick: "gorge", col: "#e8e0d0",
  },
  original: {
    name: "THE ORIGINAL", title: "subject 17, retained", room: "The chair", core: 150000, bio: 20, cells: 8, bites: { n: 2, lo: 7, hi: 10, more: 1 }, boss: true,
    strands: [["first", "mirrorshard", "standin", "first", "outline"], ["mirrorshard", "first", "spare", "standin", "mirrorshard"], ["outline", "standin", "first", "mirrorshard", "spare"], ["first", "spare", "mirrorshard", "outline", "first"]],
    organs: [{ id: "heart", l: 3 }, { id: "ink", l: 3 }, { id: "venom", l: 2 }], trick: "mirror", col: "#ff2a3a",
    phase2: { name: "THE GRID", title: "what the original was plugged into", core: 170000, bites: { n: 3, lo: 8, hi: 11, more: 1 }, trick: "cycle", cycle: ["static", "levy", "gorge", "dark"], levy: 0.25, static: 2, col: "#ffffff" },
  },
});
// the racks they open with: how each of them likes to play
for (const [k, r] of Object.entries({
  orderly: [[1, 1], [1, 2], [2, 1]], scrubber: [[1, 3], [2, 2]], sentry: [[1, 3], [2, 2], [3, 1]], custodian: [[1, 3], [3, 1]], curator: [[2, 3], [3, 3], [4, 2]],
  warden: [[1, 3], [2, 3]], pruner: [[1, 3], [3, 1]], handler: [[1, 2], [2, 2]], assayer: [[2, 4], [4, 2]], gardener: [[3, 3], [2, 4], [4, 2]],
  accountant: [[2, 5], [3, 4]], linesman: [[1, 3], [4, 2]], nightwatch: [[3, 3], [2, 3]], butler: [[1, 4], [4, 1]], original: [[4, 4], [2, 5], [5, 2]],
})) UNITS[k].fuses = r;

export const TRICKS = {
  levy: { name: "Levy", text: "Takes a quarter of every cash-in off the top, before it reaches the Core." },
  static: { name: "Static", text: "Drains 2 Charge at the start of every pull." },
  dark: { name: "Dark", text: "You can't see where it'll bite, or how hard, until it does." },
  gorge: { name: "Gorge", text: "Whatever its bites get through, it eats: that specimen's gone for the rest of the fight." },
  mirror: { name: "Mirror", text: "Every pull, it's immune to whichever bond kind hit it hardest the pull before." },
  frost: { name: "Frost", text: "Freezes one of your strands every pull: it won't spin or re-pull. You can still nudge it." },
  regrow: { name: "Regrow", text: "Its Core grows back a tenth of the way every pull after the first. Hit it hard and fast." },
  leech: { name: "Leech", text: "Whatever gets through your front row, it drinks: 1% of its Core back for every Body it takes." },
  plating: { name: "Plating", text: "Every bond loses its first {P}. Small bonds do nothing; big ones get through." },
  cycle: { name: "Seasons", text: "A different trick every pull: frost, then regrow, then plating, then leech, round and round." },
  shove: { name: "Shove", text: "After you spin, it shoves one of your strands a step." },
  clamp: { name: "Clamp", text: "Clamps one of your strands every pull: no nudges or holds on it." },
  harvest: { name: "Harvest", text: "Takes your best specimen in the window out of every pull: it neither scores nor blocks." },
  firewall: { name: "Firewall", text: "Every pull, the first 300 is soaked up." },
};
export const FLOORS = {
  1: { name: "INTAKE", units: ["orderly", "scrubber", "sentry", "custodian"], boss: "curator" },
  2: { name: "GENETICS", units: ["warden", "pruner", "handler", "assayer"], boss: "gardener" },
  40: { name: "EXECUTIVE", units: ["accountant", "linesman", "nightwatch", "butler"], boss: "original" },
};
export const FLOOR_UNITS = FLOORS[1].units;
export const CYCLE = ["frost", "regrow", "plating", "leech"];
export const BODY0 = 24, CHARGE0 = 2, CAP0 = 4, PULLS0 = 4;

// ---- what outlives a copy ----
// Residue: what the grid keeps of each copy. Every unit a copy kills leaves
// some; dying leaves a little more. Spend it at the cradle, on every copy after.
export const RESIDUE = { orderly: 1, scrubber: 2, sentry: 2, custodian: 3, curator: 6, warden: 3, pruner: 3, handler: 4, assayer: 4, gardener: 10, accountant: 5, linesman: 5, nightwatch: 6, butler: 6, original: 20, death: 1 };
export const PERKS = {
  skin: { name: "Thicker skin", text: (l) => `Every copy wakes with +${3 * l} max Body.`, cost: [3, 5, 8] },
  fat: { name: "Fat reserves", text: (l) => `Every copy starts with +${3 * l} Biomass.`, cost: [2, 4, 6] },
  spark: { name: "Live wire", text: (l) => `+${l} Charge on the first pull of every fight.`, cost: [5, 9] },
  look: { name: "Second look", text: () => "After a win, the unit's chest offers four things instead of three.", cost: [10] },
  heir: { name: "Deep memory", text: (l) => `Your heirloom wakes ${l === 1 ? "stronger: +1 Pulse and +1 Hide" : "much stronger: +2 Pulse and +2 Hide"}.`, cost: [4, 8] },
};
export const KNOWN_CUT = 0.1; // a unit some copy has already killed starts with this much less Core

