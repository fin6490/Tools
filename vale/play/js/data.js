// data.js — VALE's parts list. The marks on the reels, the cards, the mods you
// bolt into the machine on your arm, stamps, the things in your pockets, the
// parts you build your own mods from, the bench's upgrades, and the robots that
// guard Meridian Road.

export const MARKS = ["tide", "coin", "spark", "bone"];
export const MARK = {
  tide: { name: "Tide", col: "#3fc6d0" },
  coin: { name: "Coin", col: "#f0c04a" },
  spark: { name: "Spark", col: "#b58cff" },
  bone: { name: "Bone", col: "#e9dfcf" },
};

// What a line pays, for the first three reels of it. Tuning a kind adds `up`.
export const KINDS = {
  mark: { name: "Line", short: "all one mark", cur: 6, volt: 1, up: [5, 1] },
  run: { name: "Run", short: "values climbing or falling by 1", cur: 8, volt: 1, up: [6, 1] },
  set: { name: "Set", short: "all the same value", cur: 12, volt: 2, up: [8, 1] },
  live: { name: "Live Run", short: "a run, all one mark", cur: 25, volt: 4, up: [12, 2] },
  jack: { name: "Jackpot", short: "a set, all one mark", cur: 40, volt: 6, up: [16, 3] },
};
export const KIND_ORDER = ["jack", "live", "set", "run", "mark"];
// A line that carries on across a 4th or 5th reel pays more.
export const LEN = { 3: { cur: 1, volt: 0 }, 4: { cur: 1.75, volt: 2 }, 5: { cur: 2.5, volt: 5 } };

// Paylines: the row each reel's cell is on, read from the left. A machine with
// fewer reels reads the first few. Lines pay from the left, 3 reels or more.
export const LINES = [
  { id: "top", name: "Top", rows: [0, 0, 0, 0, 0] },
  { id: "mid", name: "Middle", rows: [1, 1, 1, 1, 1] },
  { id: "bot", name: "Bottom", rows: [2, 2, 2, 2, 2] },
  { id: "v", name: "V", diag: true, rows: [0, 1, 2, 1, 0] },
  { id: "a", name: "Λ", diag: true, rows: [2, 1, 0, 1, 2] },
];
export const ZIG_LINES = [
  { id: "zt", name: "Zigzag", diag: true, rows: [0, 1, 0, 1, 0] },
  { id: "zb", name: "Zigzag", diag: true, rows: [2, 1, 2, 1, 2] },
];

// Cards: a mark and a value, and sometimes an ability.
export const CARDS = {
  shrimp: { name: "Shrimp", mark: "tide", val: 1 }, eel: { name: "Eel", mark: "tide", val: 2 }, squid: { name: "Squid", mark: "tide", val: 3 }, angler: { name: "Angler", mark: "tide", val: 4 }, lantern: { name: "Lantern", mark: "tide", val: 5 },
  penny: { name: "Penny", mark: "coin", val: 1 }, shilling: { name: "Shilling", mark: "coin", val: 2 }, crown: { name: "Crown", mark: "coin", val: 3 }, sovereign: { name: "Sovereign", mark: "coin", val: 4 }, bullion: { name: "Bullion", mark: "coin", val: 5 },
  static: { name: "Static", mark: "spark", val: 1 }, bulb: { name: "Bulb", mark: "spark", val: 2 }, coil: { name: "Coil", mark: "spark", val: 3 }, dynamo: { name: "Dynamo", mark: "spark", val: 4 }, arc: { name: "Arc", mark: "spark", val: 5 },
  tooth: { name: "Tooth", mark: "bone", val: 1 }, rib: { name: "Rib", mark: "bone", val: 2 }, skull: { name: "Skull", mark: "bone", val: 3 }, femur: { name: "Femur", mark: "bone", val: 4 }, spine: { name: "Spine", mark: "bone", val: 5 },
  // with abilities
  letter: { name: "Red Letter", mark: "bone", val: 1, ab: "letter", cost: 4 },
  copy: { name: "Copy", mark: "bone", val: 0, ab: "copy", cost: 5 },
  seven: { name: "Lucky 7", mark: "spark", val: 7, ab: "seven", cost: 5 },
  anchor: { name: "Anchor", mark: "tide", val: 3, ab: "anchor", cost: 4 },
  battery: { name: "Battery", mark: "spark", val: 2, ab: "battery", cost: 5 },
  magpie: { name: "Magpie", mark: "coin", val: 2, ab: "magpie", cost: 4 },
  diver: { name: "Diver", mark: "tide", val: 2, ab: "diver", cost: 4 },
  fusebox: { name: "Fuse Box", mark: "spark", val: 4, ab: "fusebox", cost: 5 },
  bell: { name: "Bell", mark: "coin", val: 5, ab: "bell", cost: 5 },
  mirror: { name: "Mirror", mark: "bone", val: 3, ab: "mirror", cost: 5 },
  key: { name: "Skeleton Key", mark: "bone", val: 0, ab: "key", stamp: "wild", cost: 6 },
  // lane cards: they reach across into the robot's reel opposite
  jammer: { name: "Jammer", mark: "spark", val: 3, ab: "jammer", cost: 5 },
  leech: { name: "Leech", mark: "bone", val: 2, ab: "leech", cost: 4 },
  spike: { name: "Spike", mark: "bone", val: 4, ab: "spike", cost: 5 },
  plate: { name: "Plating", mark: "tide", val: 3, ab: "plate", cost: 4 },
  medic: { name: "Medic", mark: "tide", val: 1, ab: "medic", cost: 4 },
  martyr: { name: "Martyr", mark: "bone", val: 1, ab: "martyr", cost: 3 },
};
export const ABILITY = {
  letter: "Scores +1 Voltage for every Bone in your window.",
  copy: "Becomes the card to its left: same mark, same value.",
  seven: "Scores ×1.5 Voltage.",
  anchor: "Its reel always stops with it on the middle row.",
  battery: "Every time it scores, its value goes up by 1 (to 9).",
  magpie: "Scores £1.",
  diver: "Scores +3 Current for every other Tide in your window.",
  fusebox: "Scores ×2 Voltage. Burns out for good after 3 scores.",
  bell: "On a Set or Jackpot, scores ×3 Voltage.",
  mirror: "Scores twice.",
  key: "Wild: counts as every mark.",
  jammer: "Lane: on your middle row, the robot's middle card opposite goes dead.",
  leech: "Lane: scores +3 Current for each point of value on the robot's card opposite.",
  spike: "Lane: if it beats the value of the robot's card opposite, +1 damage when you win the round.",
  plate: "In your window, you take 1 less damage (never less than 1).",
  medic: "Each time it scores, you heal 1.",
  martyr: "Burn it and it gives 3 charge, not 1.",
};
export const STOCK = ["lantern", "bullion", "arc", "spine", "femur", "skull", "anchor", "magpie", "diver", "letter", "battery", "seven", "fusebox", "bell", "copy", "mirror", "key", "jammer", "leech", "spike", "plate", "medic", "martyr"];
// The machine Dex fits: three reels, four cards each, in this order.
export const STARTER = [["shrimp", "penny", "static", "eel"], ["eel", "shilling", "bulb", "squid"], ["squid", "crown", "coil", "angler"]];
// What comes with a new reel from the bench.
export const NEW_REEL = [["tooth", "rib", "skull"], ["eel", "crown", "coil"]];

export const STAMPS = {
  gilt: { name: "Gilt", text: "Scores £1.", col: "#f0c04a" },
  wire: { name: "Live Wire", text: "Scores +3 Voltage.", col: "#b58cff" },
  wild: { name: "Wild", text: "Counts as every mark.", col: "#ff6f9a" },
  lead: { name: "Lead", text: "Scores +10 Current.", col: "#8fa0a8" },
  echo: { name: "Echo", text: "Scores twice.", col: "#3fc6d0" },
  glass: { name: "Glass", text: "Scores ×2 Voltage. 1 in 4 it shatters.", col: "#bff0ff" },
};

// Triggers and effects: every mod is one or more of these, read left to right.
export const TRIGS = {
  tide: { text: "each Tide line", tier: 1 }, coin: { text: "each Coin line", tier: 1 }, spark: { text: "each Spark line", tier: 1 }, bone: { text: "each Bone line", tier: 1 },
  run: { text: "each Run", tier: 2 }, set: { text: "each Set", tier: 3 }, diag: { text: "each V or zigzag that pays", tier: 2 },
  long: { text: "each line 4 reels long or more", tier: 2 }, full: { text: "each line all 5 reels long", tier: 3 },
  first: { text: "the first round of a fight", tier: 2 }, low: { text: "every round you're under half Body", tier: 3 },
  nudge: { text: "each nudge this round", tier: 1 }, held: { text: "each reel you held this round", tier: 1 },
  burned: { text: "each card you've burned this fight", tier: 1 }, centre: { text: "the centre card scoring", tier: 2 },
  lane: { text: "each lane your middle card wins", tier: 1 }, always: { text: "every round", tier: 2 },
};
export const EFFS = {
  cur: { text: (a) => `+${a} Current`, amt: [10, 20, 40] },
  volt: { text: (a) => `+${a} Voltage`, amt: [2, 4, 8] },
  mult: { text: (a) => `×${a} Voltage`, amt: [1.2, 1.5, 2] },
  cash: { text: (a) => `+£${a}`, amt: [1, 1, 2] },
  xp: { text: (a) => `+${a} xp to the cards that scored`, amt: [1, 1, 2] },
};
export const PART_TRIGS = ["tide", "coin", "spark", "bone", "run", "set", "diag", "long", "full", "first", "low", "nudge", "held", "burned", "centre", "lane"];
export const PART_EFFS = ["cur", "volt", "mult", "cash", "xp"];

// Mods: bolted into the machine, read left to right.
export const MODS = {
  tidemark: { name: "Tidemark", cost: 5, fx: [["tide", "cur", 12]] },
  penny: { name: "Penny Falls", cost: 5, fx: [["coin", "volt", 2], ["coin", "cash", 1]] },
  liverail: { name: "Live Rail", cost: 7, fx: [["spark", "mult", 1.5]] },
  ossuary: { name: "Ossuary", cost: 6, fx: [["bone", "volt", 4]] },
  crosswire: { name: "Cross-Wired", cost: 5, fx: [["diag", "volt", 3]] },
  pencil: { name: "Bookie's Pencil", cost: 5, fx: [["set", "volt", 6]] },
  ladder: { name: "Ladder", cost: 5, fx: [["run", "cur", 15]] },
  holdfast: { name: "Holdfast", cost: 4, fx: [["held", "cur", 10]] },
  nudger: { name: "Nudge Master", cost: 5, fx: [["nudge", "volt", 2]] },
  bullseye: { name: "Bullseye", cost: 6, fx: [["centre", "mult", 1.5]] },
  firstlight: { name: "First Light", cost: 4, fx: [["first", "cur", 40]] },
  laststand: { name: "Last Stand", cost: 6, fx: [["low", "mult", 2.5]] },
  longline: { name: "Long Line", cost: 6, fx: [["long", "mult", 1.5]] },
  fullhouse: { name: "Full Reel", cost: 7, fx: [["full", "mult", 2]] },
  martyrdom: { name: "Martyrdom", cost: 5, fx: [["burned", "volt", 4]] },
  crossfire: { name: "Crossfire", cost: 5, fx: [["lane", "cur", 15]] },
  zigzag: { name: "Zigzag", cost: 6, flag: { zig: 1 }, text: "Two more paylines: zigzags along the top and the bottom." },
  spring: { name: "Loaded Spring", cost: 5, flag: { charge: 1 }, text: "Start every fight with 1 more charge." },
  capacitor: { name: "Capacitor", cost: 5, flag: { cap: 2 }, text: "Hold 2 more charge." },
  plating: { name: "Dermal Plate", cost: 6, flag: { plate: 1 }, text: "Take 1 less damage a hit (never less than 1)." },
  syphon: { name: "Syphon", cost: 6, flag: { syphon: 3 }, text: "Kill a robot and heal 3." },
  scavenger: { name: "Scavenger", cost: 4, flag: { scav: 2 }, text: "+£2 from every robot you kill." },
  compound: { name: "Compound", cost: 7, grow: 0.25, text: "×1 Voltage. Gains ×0.25 for every robot you kill." },
  greed: { name: "Greed", cost: 6, greed: 1, text: "+1 Voltage for every £5 you carry." },
  lean: { name: "Lean Reels", cost: 5, lean: 1, text: "+3 Voltage for every card under 15 in your machine." },
  overtime: { name: "Overtime", cost: 5, fx: [["always", "cur", 20]] },
};
export const MOD_POOL = Object.keys(MODS);

// In your pockets: used in a fight or out of one. Six at most.
export const ITEMS = {
  fuse: { name: "Fuse", cost: 3, when: "any", text: "Heal 6.", icon: "✚" },
  cable: { name: "Jump Lead", cost: 3, when: "spun", text: "+30 Current this round.", icon: "⚡" },
  overclock: { name: "Overclock", cost: 4, when: "spun", text: "×2 Voltage this round.", icon: "⏫" },
  pin: { name: "Wild Pin", cost: 3, when: "spun", pick: "cell", text: "A card in your window is Wild this round.", icon: "✳" },
  cell: { name: "Power Cell", cost: 3, when: "fight", text: "+2 charge now.", icon: "🔋" },
  emp: { name: "EMP", cost: 4, when: "spun", text: "The robot's best card goes dead this round.", icon: "✷" },
  coolant: { name: "Coolant", cost: 3, when: "spun", text: "The robot's machine spins again.", icon: "❄" },
  tune_mark: { name: "Tune: Lines", cost: 3, when: "any", tune: "mark", text: "Lines pay more, for good.", icon: "♪" },
  tune_run: { name: "Tune: Runs", cost: 3, when: "any", tune: "run", text: "Runs pay more, for good.", icon: "♪" },
  tune_set: { name: "Tune: Sets", cost: 3, when: "any", tune: "set", text: "Sets pay more, for good.", icon: "♪" },
  tune_live: { name: "Tune: Live Runs", cost: 4, when: "any", tune: "live", text: "Live Runs pay more, for good.", icon: "♪" },
  tune_jack: { name: "Tune: Jackpots", cost: 4, when: "any", tune: "jack", text: "Jackpots pay more, for good.", icon: "♪" },
  st_gilt: { name: "Stamp: Gilt", cost: 4, when: "any", pick: "card", stamp: "gilt", text: "Stamp a card Gilt, for good: scores £1.", icon: "◆" },
  st_wire: { name: "Stamp: Live Wire", cost: 4, when: "any", pick: "card", stamp: "wire", text: "Stamp a card Live Wire, for good: +3 Voltage.", icon: "◆" },
  st_wild: { name: "Stamp: Wild", cost: 5, when: "any", pick: "card", stamp: "wild", text: "Stamp a card Wild, for good.", icon: "◆" },
  st_lead: { name: "Stamp: Lead", cost: 4, when: "any", pick: "card", stamp: "lead", text: "Stamp a card Lead, for good: +10 Current.", icon: "◆" },
  st_echo: { name: "Stamp: Echo", cost: 5, when: "any", pick: "card", stamp: "echo", text: "Stamp a card Echo, for good: scores twice.", icon: "◆" },
  st_glass: { name: "Stamp: Glass", cost: 4, when: "any", pick: "card", stamp: "glass", text: "Stamp a card Glass, for good: ×2 Voltage, may shatter.", icon: "◆" },
  copier: { name: "Copier", cost: 4, when: "out", pick: "card", text: "Copy a card onto the same reel.", icon: "⎘" },
  solvent: { name: "Solvent", cost: 3, when: "out", pick: "card", text: "Dissolve a card out of your machine.", icon: "⌫" },
  spray: { name: "Spray Can", cost: 3, when: "out", pick: "card", text: "Paint a card a different mark.", icon: "✎" },
};
export const ITEM_POOL = Object.keys(ITEMS);
export const MAX_ITEMS = 6, MAX_PARTS = 4;

// The bench: power cells buy upgrades to the machine and the body it's wired into.
export const UPGRADES = {
  reel4: { name: "A 4th reel", cost: 4, text: "Longer lines pay more. Comes with 3 cards.", need: (r) => r.machine.reels.length === 3 },
  reel5: { name: "A 5th reel", cost: 8, text: "Lines all 5 reels long. Comes with 3 cards.", need: (r) => r.machine.reels.length === 4 },
  slot: { name: "Another mod slot", cost: 3, text: "Bolt one more mod in.", need: (r) => r.machine.slots < 6 },
  body: { name: "Reinforced body", cost: 2, text: "+5 most Body, and heal 5.", need: (r) => r.bodyMax < 40 },
  cap: { name: "Bigger capacitor", cost: 3, text: "Hold 1 more charge in a fight.", need: (r) => r.machine.cap < 7 },
};

// The robots. Each has its own machine: reels, mods, tunes, a body (its Core),
// and a trick. They spin first; you see what you have to beat.
export const ROBOTS = {
  tally: {
    name: "TALLY", title: "the bookmaker's counter unit", core: 6, cash: 4, cells: 2,
    reels: [["penny", "static", "shrimp", "shilling"], ["bulb", "eel", "penny", "crown"], ["squid", "coil", "shilling", "penny"]],
    mods: [], tune: {}, trick: null, col: "#f0c04a",
  },
  pusher: {
    name: "PUSHER", title: "the arcade's change robot", core: 8, cash: 5, cells: 2,
    reels: [["penny", "eel", "shilling", "static", "magpie"], ["shilling", "crown", "bulb", "penny"], ["crown", "squid", "sovereign", "shilling"]],
    mods: [{ id: "penny" }], tune: {}, trick: "push", col: "#ff9a3c",
  },
  loader: {
    name: "LOADER", title: "the depot's lifting rig", core: 9, cash: 5, cells: 3,
    reels: [["tooth", "eel", "rib", "bulb", "skull"], ["rib", "crown", "skull", "tooth", "coil"], ["skull", "femur", "squid", "rib", "dynamo"]],
    mods: [{ id: "ossuary" }], tune: {}, trick: "cycle", col: "#e9dfcf",
  },
  warden: {
    name: "WARDEN", title: "the street patrol", core: 10, cash: 6, cells: 3,
    reels: [["static", "shrimp", "bulb", "penny", "coil"], ["bulb", "coil", "eel", "dynamo", "crown"], ["coil", "dynamo", "squid", "arc", "sovereign"]],
    mods: [{ id: "liverail" }], tune: { run: 1 }, trick: "clamp", col: "#b58cff",
  },
  arrears: {
    name: "ARREARS", title: "collections intelligence, guarding the lift", core: 20, cash: 12, cells: 6, boss: true,
    reels: [["penny", "shilling", "squid", "bell", "rib"], ["shilling", "crown", "eel", "seven", "skull"], ["crown", "sovereign", "angler", "bell", "femur"], ["sovereign", "bullion", "lantern", "crown", "spine"]],
    mods: [{ id: "pencil" }, { id: "penny" }, { id: "longline" }, { id: "compound", m: 1.5 }], tune: { mark: 1, set: 1, run: 1 }, trick: "repo", col: "#ff3b5c",
  },
};
export const TRICKS = {
  push: "PUSHER holds its best reel every round.",
  cycle: "LOADER spins twice and keeps the better.",
  clamp: "WARDEN clamps your reels: no nudges.",
  repo: "ARREARS repossesses your highest card every round: it goes dead.",
};
export const STREET_ROBOTS = ["tally", "pusher", "loader", "warden"];
