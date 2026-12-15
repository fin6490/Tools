// data.js — VALE's parts list: the marks on the reels, the cards, the rigs you
// bolt onto the machine, stamps, tokens, the parts you build your own rigs
// from, and the street's operators.

export const MARKS = ["tide", "coin", "spark", "bone"];
export const MARK = {
  tide: { name: "Tide", col: "#3fc6d0" },
  coin: { name: "Coin", col: "#f0c04a" },
  spark: { name: "Spark", col: "#b58cff" },
  bone: { name: "Bone", col: "#e9dfcf" },
};

// What a line pays. Three of a mark, a run of values, a set of values; a run
// or set all of one mark pays the most. Tuning a kind adds `up` per level.
export const KINDS = {
  mark: { name: "Line", short: "3 of a mark", cur: 6, volt: 1, up: [5, 1] },
  run: { name: "Run", short: "3 values climbing or falling", cur: 8, volt: 1, up: [6, 1] },
  set: { name: "Set", short: "3 equal values", cur: 12, volt: 2, up: [8, 1] },
  live: { name: "Live Run", short: "a run, all one mark", cur: 25, volt: 4, up: [12, 2] },
  jack: { name: "Jackpot", short: "a set, all one mark", cur: 40, volt: 6, up: [16, 3] },
};
export const KIND_ORDER = ["jack", "live", "set", "run", "mark"];

// Paylines across the 3x3 window, as [col,row] cells.
export const LINES = [
  { id: "top", name: "Top", cells: [[0, 0], [1, 0], [2, 0]] },
  { id: "mid", name: "Middle", cells: [[0, 1], [1, 1], [2, 1]] },
  { id: "bot", name: "Bottom", cells: [[0, 2], [1, 2], [2, 2]] },
  { id: "dn", name: "Diagonal", diag: true, cells: [[0, 0], [1, 1], [2, 2]] },
  { id: "up", name: "Diagonal", diag: true, cells: [[0, 2], [1, 1], [2, 0]] },
];
export const V_LINES = [
  { id: "v", name: "V", cells: [[0, 0], [1, 2], [2, 0]] },
  { id: "a", name: "Λ", cells: [[0, 2], [1, 0], [2, 2]] },
];

// Cards: a mark and a value, and sometimes an ability.
export const CARDS = {
  shrimp: { name: "Shrimp", mark: "tide", val: 1 }, eel: { name: "Eel", mark: "tide", val: 2 }, squid: { name: "Squid", mark: "tide", val: 3 }, angler: { name: "Angler", mark: "tide", val: 4 }, lantern: { name: "Lantern", mark: "tide", val: 5 },
  penny: { name: "Penny", mark: "coin", val: 1 }, shilling: { name: "Shilling", mark: "coin", val: 2 }, crown: { name: "Crown", mark: "coin", val: 3 }, sovereign: { name: "Sovereign", mark: "coin", val: 4 }, bullion: { name: "Bullion", mark: "coin", val: 5 },
  static: { name: "Static", mark: "spark", val: 1 }, bulb: { name: "Bulb", mark: "spark", val: 2 }, coil: { name: "Coil", mark: "spark", val: 3 }, dynamo: { name: "Dynamo", mark: "spark", val: 4 }, arc: { name: "Arc", mark: "spark", val: 5 },
  tooth: { name: "Tooth", mark: "bone", val: 1 }, rib: { name: "Rib", mark: "bone", val: 2 }, skull: { name: "Skull", mark: "bone", val: 3 }, femur: { name: "Femur", mark: "bone", val: 4 },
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
  gascan: { name: "Gas Can", mark: "spark", val: 5, ab: "gascan", cost: 4 },
  mirror: { name: "Mirror", mark: "bone", val: 3, ab: "mirror", cost: 5 },
  ticket: { name: "Pawn Ticket", mark: "coin", val: 1, ab: "ticket", cost: 3 },
  key: { name: "Skeleton Key", mark: "bone", val: 0, ab: "key", stamp: "wild", cost: 6 },
};
export const ABILITY = {
  letter: "Scores +1 Voltage for every Bone in the window.",
  copy: "Becomes the card to its left: same mark, same value.",
  seven: "Scores ×1.5 Voltage.",
  anchor: "Its reel always stops with it on the middle row.",
  battery: "Every time it scores, its value goes up by 1 (to 9).",
  magpie: "Scores £1.",
  diver: "Scores +3 Current for every other Tide in the window.",
  fusebox: "Scores ×2 Voltage. Burns out after 3 scores.",
  bell: "On a Set or Jackpot, scores ×3 Voltage.",
  gascan: "Scores +4 Voltage, and +1 Daze.",
  mirror: "Scores twice.",
  ticket: "Pawns for £5.",
  key: "Wild: counts as every mark.",
};
// The street's own cards: what each block's pawnshop has in stock.
export const STOCK = [
  ["lantern", "bullion", "arc", "tooth", "rib", "skull", "femur", "anchor", "magpie", "diver", "ticket", "letter", "battery"],
  ["lantern", "bullion", "arc", "skull", "femur", "seven", "anchor", "battery", "magpie", "diver", "fusebox", "bell", "gascan", "letter", "copy", "mirror"],
  ["lantern", "bullion", "arc", "seven", "battery", "fusebox", "bell", "gascan", "copy", "mirror", "key", "diver", "letter"],
];
export const STARTER = ["shrimp", "eel", "squid", "angler", "penny", "shilling", "crown", "sovereign", "static", "bulb", "coil", "dynamo"];

export const STAMPS = {
  gilt: { name: "Gilt", text: "Scores £1.", col: "#f0c04a" },
  wire: { name: "Live Wire", text: "Scores +3 Voltage.", col: "#b58cff" },
  wild: { name: "Wild", text: "Counts as every mark.", col: "#ff6f9a" },
  lead: { name: "Lead", text: "Scores +10 Current.", col: "#8fa0a8" },
  echo: { name: "Echo", text: "Scores twice.", col: "#3fc6d0" },
  glass: { name: "Glass", text: "Scores ×2 Voltage. 1 in 4 it shatters.", col: "#bff0ff" },
};

// Triggers and effects: every rig is one or more of these, read left to right.
export const TRIGS = {
  tide: { text: "each Tide line", tier: 1 }, coin: { text: "each Coin line", tier: 1 }, spark: { text: "each Spark line", tier: 1 }, bone: { text: "each Bone line", tier: 1 },
  run: { text: "each Run", tier: 2 }, set: { text: "each Set", tier: 3 }, diag: { text: "each diagonal that pays", tier: 2 },
  first: { text: "your first pull of an account", tier: 2 }, last: { text: "your last pull of an account", tier: 3 },
  nudge: { text: "each nudge this pull", tier: 1 }, held: { text: "each column you held this pull", tier: 1 }, daze: { text: "each point of Daze", tier: 1 },
  centre: { text: "the centre card scoring", tier: 2 }, streak: { text: "each paying pull before this one", tier: 1 },
  always: { text: "every pull", tier: 2 },
};
export const EFFS = {
  cur: { text: (a) => `+${a} Current`, amt: [10, 20, 40] },
  volt: { text: (a) => `+${a} Voltage`, amt: [2, 4, 8] },
  mult: { text: (a) => `×${a} Voltage`, amt: [1.2, 1.5, 2] },
  cash: { text: (a) => `+£${a}`, amt: [1, 1, 2] },
  xp: { text: (a) => `+${a} charge to the cards that scored`, amt: [1, 1, 2] },
};
export const PART_TRIGS = ["tide", "coin", "spark", "bone", "run", "set", "diag", "first", "last", "nudge", "held", "daze", "centre", "streak"];
export const PART_EFFS = ["cur", "volt", "mult", "cash", "xp"];

// Rigs: bolted onto the machine, five at most, read left to right.
export const RIGS = {
  spring: { name: "Loaded Spring", cost: 5, flag: { nudges: 1 }, text: "+1 nudge every account." },
  second: { name: "Second Wind", cost: 6, flag: { respins: 1 }, text: "+1 respin every account." },
  overtime: { name: "Overtime", cost: 7, flag: { pulls: 1, respins: -1 }, text: "+1 pull, −1 respin every account." },
  tidemark: { name: "Tidemark", cost: 5, fx: [["tide", "cur", 12]] },
  penny: { name: "Penny Falls", cost: 5, fx: [["coin", "volt", 2], ["coin", "cash", 1]] },
  liverail: { name: "Live Rail", cost: 7, fx: [["spark", "mult", 1.5]] },
  ossuary: { name: "Ossuary", cost: 6, fx: [["bone", "volt", 4]] },
  crosswire: { name: "Cross-Wired", cost: 5, fx: [["diag", "volt", 3]] },
  vreels: { name: "V-Reels", cost: 6, flag: { vlines: 1 }, text: "Two more paylines: a V and an upside-down V." },
  deadman: { name: "Dead Man's Pull", cost: 6, fx: [["last", "mult", 3]] },
  firstlight: { name: "First Light", cost: 4, fx: [["first", "cur", 40]] },
  chaser: { name: "The Chaser", cost: 6, fx: [["daze", "volt", 1]] },
  mask: { name: "Gas Mask", cost: 5, flag: { mask: 2 }, text: "The Daze takes 2 more to get to you." },
  odds: { name: "Odds Board", cost: 5, flag: { ties: 1, peek: 1 }, text: "Ties win when you let it ride. See two cards above and below the window." },
  vat: { name: "Clone Vat", cost: 7, flag: { vat: 1 }, text: "When you win an account, a copy of the card that scored most joins your reel." },
  compound: { name: "Compound Interest", cost: 7, grow: 0.2, text: "×1 Voltage. Gains ×0.2 for every account you win." },
  pencil: { name: "Bookie's Pencil", cost: 5, fx: [["set", "volt", 6]] },
  ladder: { name: "Ladder", cost: 5, fx: [["run", "cur", 15]] },
  hotseat: { name: "Hot Seat", cost: 6, fx: [["streak", "volt", 2]] },
  cut: { name: "Collector's Cut", cost: 6, cut: 1, text: "×2 Voltage, for £1 a pull. Broke: no ×2." },
  holdfast: { name: "Holdfast", cost: 4, fx: [["held", "cur", 10]] },
  nudger: { name: "Nudge Master", cost: 5, fx: [["nudge", "volt", 2]] },
  bullseye: { name: "Bullseye", cost: 6, fx: [["centre", "mult", 1.5]] },
  greed: { name: "Greed", cost: 6, greed: 1, text: "+1 Voltage for every £4 you hold." },
  lean: { name: "Lean Reel", cost: 5, lean: 1, text: "+3 Voltage for every card your reel has under 12." },
  bench: { name: "Second Bench", cost: 5, flag: { bench: 1 }, text: "One more splice at the workbench every visit." },
};
export const RIG_POOL = Object.keys(RIGS);

// Tokens: one use, three at most.
export const TOKENS = {
  filter: { name: "Filter", cost: 3, when: "round", text: "−3 Daze." },
  magnet: { name: "Magnet", cost: 3, when: "round", text: "+2 nudges this account." },
  tune_mark: { name: "Tune: Lines", cost: 3, when: "any", tune: "mark", text: "Lines pay more, for good." },
  tune_run: { name: "Tune: Runs", cost: 3, when: "any", tune: "run", text: "Runs pay more, for good." },
  tune_set: { name: "Tune: Sets", cost: 3, when: "any", tune: "set", text: "Sets pay more, for good." },
  tune_live: { name: "Tune: Live Runs", cost: 4, when: "any", tune: "live", text: "Live Runs pay more, for good." },
  tune_jack: { name: "Tune: Jackpots", cost: 4, when: "any", tune: "jack", text: "Jackpots pay more, for good." },
  st_gilt: { name: "Stamp: Gilt", cost: 4, when: "shop", stamp: "gilt", text: "Stamp a card Gilt: scores £1." },
  st_wire: { name: "Stamp: Live Wire", cost: 4, when: "shop", stamp: "wire", text: "Stamp a card Live Wire: scores +3 Voltage." },
  st_wild: { name: "Stamp: Wild", cost: 5, when: "shop", stamp: "wild", text: "Stamp a card Wild: counts as every mark." },
  st_lead: { name: "Stamp: Lead", cost: 4, when: "shop", stamp: "lead", text: "Stamp a card Lead: scores +10 Current." },
  st_echo: { name: "Stamp: Echo", cost: 5, when: "shop", stamp: "echo", text: "Stamp a card Echo: scores twice." },
  st_glass: { name: "Stamp: Glass", cost: 4, when: "shop", stamp: "glass", text: "Stamp a card Glass: ×2 Voltage, but it may shatter." },
  copier: { name: "Copier", cost: 4, when: "shop", pick: 1, text: "Copy a card in your reel." },
  solvent: { name: "Solvent", cost: 3, when: "shop", pick: 1, text: "Dissolve a card out of your reel." },
  spray: { name: "Spray Can", cost: 3, when: "shop", pick: 1, text: "Paint a card a different mark." },
};
export const TOKEN_POOL = Object.keys(TOKENS);

// Meridian Road: three blocks, three accounts each. The third is a bailiff with a rule.
export const STREET = [
  { name: "The Bookmaker's", accounts: [
    { name: "The fixed-odds terminal", op: "TERMINAL" },
    { name: "The back office", op: "TERMINAL" },
    { name: "THE KNOCK", op: "THE KNOCK", rule: "knock", boss: 1 },
  ] },
  { name: "The Arcade", accounts: [
    { name: "Penny falls", op: "CHANGE UNIT" },
    { name: "The change booth", op: "CHANGE UNIT" },
    { name: "THE CLAMP", op: "THE CLAMP", rule: "clamp", boss: 1 },
  ] },
  { name: "The Substation", accounts: [
    { name: "Feeder one", op: "ARREARS" },
    { name: "Feeder two", op: "ARREARS" },
    { name: "ARREARS", op: "ARREARS", rule: "arrears", boss: 2 },
  ] },
];
export const RULES = {
  knock: "Every spin, one column lands face down. You only see it when you collect.",
  clamp: "No nudges. Every respin costs 1 more Daze.",
  arrears: "Each pull, ARREARS repossesses the highest card in the window: it's a blank. The demand goes up 10% after every pull.",
};
// How much each account demands: by block, then by account.
export const DEMAND = [[150, 220, 320], [480, 680, 880], [1400, 1950, 2900]];
