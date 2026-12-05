// cards.js — HADAL card and sigil data.
// Pure data: no DOM, so the engine can be tested in Node.

export const SIGILS = {
  biolum: { name: "Bioluminescent", glyph: "✦", text: "Lights the Deep in its lane: you can see what is coming." },
  pressurised: { name: "Pressurised", glyph: "▣", text: "Takes 1 less damage from each hit." },
  ink: { name: "Ink", glyph: "◐", text: "When hit, the next attack into a lane beside it misses." },
  lure: { name: "Lure", glyph: "◉", text: "Attacks aimed at the lanes beside it are pulled into it." },
  siphon: { name: "Siphon", glyph: "≋", text: "When it deals damage, you start your next turn with +1 Breath." },
  swarm: { name: "Swarm", glyph: "⁂", text: "When it dies, it splits into two 1/1s." },
  implode: { name: "Implode", glyph: "✸", text: "When it dies, deals 2 damage to the cards beside it and opposite it." },
  pump: { name: "Bilge Pump", glyph: "⛭", text: "At the start of your turn, gives you +1 Breath." },
  scavenger: { name: "Scavenger", glyph: "☠", text: "Gains +1/+1 whenever another creature dies (up to +3)." },
};

export const ZONES = {
  Sunlit: { hue: "#5fa8a0" },
  Twilight: { hue: "#4c6f9c" },
  Midnight: { hue: "#6a4c8c" },
  Abyssal: { hue: "#8c3b3b" },
  Machine: { hue: "#8a7a52" },
  Drowned: { hue: "#4f7a5a" },
  Air: { hue: "#9fd6e0" },
};

// cost = Breath (oxygen). power / hp = attack / integrity.
export const CARDS = {
  // ---- the player's creatures ----
  bubble: { name: "Bubble", cost: 0, power: 0, hp: 1, zone: "Air", sigils: [], flavour: "Tap it on the board to pop it for 1 Breath." },
  krill: { name: "Krill", cost: 1, power: 1, hp: 1, zone: "Sunlit", sigils: ["swarm"], flavour: "There are always more." },
  lanternfish: { name: "Lanternfish", cost: 1, power: 1, hp: 2, zone: "Twilight", sigils: ["biolum"], flavour: "A small light, held up to the dark." },
  hermit: { name: "Hermit Crab", cost: 2, power: 1, hp: 4, zone: "Sunlit", sigils: ["pressurised"], flavour: "Its shell was a diver's helmet." },
  cuttlefish: { name: "Cuttlefish", cost: 2, power: 2, hp: 2, zone: "Twilight", sigils: ["ink"], flavour: "It changes colour when MOTHER speaks." },
  pufferfish: { name: "Pufferfish", cost: 2, power: 1, hp: 3, zone: "Sunlit", sigils: ["implode"], flavour: "Holds its breath. Like you." },
  hagfish: { name: "Hagfish", cost: 1, power: 1, hp: 1, zone: "Abyssal", sigils: ["scavenger"], flavour: "It eats what the others leave." },
  moray: { name: "Moray", cost: 3, power: 3, hp: 2, zone: "Twilight", sigils: [], flavour: "Lives in the vent behind your bunk." },
  angler: { name: "Anglerfish", cost: 3, power: 2, hp: 3, zone: "Midnight", sigils: ["lure", "biolum"], flavour: "Follow the light. Everything does." },
  siphonophore: { name: "Siphonophore", cost: 3, power: 2, hp: 3, zone: "Midnight", sigils: ["siphon"], flavour: "Not one animal. Many, agreeing." },
  isopod: { name: "Giant Isopod", cost: 4, power: 2, hp: 6, zone: "Abyssal", sigils: ["pressurised"], flavour: "It can go five years without eating. It is not in a hurry." },
  gulper: { name: "Gulper Eel", cost: 4, power: 4, hp: 3, zone: "Midnight", sigils: ["scavenger"], flavour: "Mostly mouth." },
  vampsquid: { name: "Vampire Squid", cost: 5, power: 4, hp: 4, zone: "Abyssal", sigils: ["ink", "siphon"], flavour: "It turns itself inside out when afraid." },
  frilled: { name: "Frilled Shark", cost: 6, power: 6, hp: 5, zone: "Abyssal", sigils: [], flavour: "Three hundred teeth, all facing in." },
  tubeworm: { name: "Tube Worm", cost: 1, power: 0, hp: 4, zone: "Abyssal", sigils: ["pressurised"], flavour: "It grows on the hot vents and does not move. It does not need to." },
  seapig: { name: "Sea Pig", cost: 1, power: 1, hp: 2, zone: "Abyssal", sigils: ["scavenger"], flavour: "It walks the floor on little legs, eating the dead." },
  combjelly: { name: "Comb Jelly", cost: 2, power: 1, hp: 2, zone: "Twilight", sigils: ["biolum", "swarm"], flavour: "Rainbows run along it. Nobody down here has seen a rainbow." },
  blobfish: { name: "Blobfish", cost: 2, power: 1, hp: 4, zone: "Abyssal", sigils: ["pressurised"], flavour: "Down here it looks like any other fish. Bring it up and it collapses." },
  barreleye: { name: "Barreleye", cost: 2, power: 1, hp: 3, zone: "Midnight", sigils: ["biolum"], flavour: "It looks up through its own clear head." },
  viperfish: { name: "Viperfish", cost: 3, power: 3, hp: 2, zone: "Midnight", sigils: ["biolum"], flavour: "Its teeth are too long to close its mouth." },
  chimaera: { name: "Chimaera", cost: 3, power: 2, hp: 4, zone: "Midnight", sigils: ["siphon"], flavour: "The ghost shark. It was old before the sharks were." },
  oarfish: { name: "Oarfish", cost: 4, power: 3, hp: 5, zone: "Twilight", sigils: ["lure"], flavour: "Sailors said it rose before earthquakes. It rose before the city sank." },
  giantsquid: { name: "Giant Squid", cost: 6, power: 5, hp: 6, zone: "Abyssal", sigils: ["ink"], flavour: "An eye the size of the porthole." },
  bilgepump: { name: "Bilge Pump", cost: 1, power: 0, hp: 3, zone: "Machine", sigils: ["pump"], flavour: "Ada's. It still runs, if you know the order." },
  ada: { name: "Ada, Drowned", cost: 2, power: 2, hp: 2, zone: "Drowned", sigils: [], talks: true, flavour: "She was here before you. She is still here." },

  // ---- MOTHER's creatures ----
  ballastweight: { name: "Ballast Weight", short: "Ballast", cost: 0, power: 0, hp: 3, zone: "Machine", sigils: [], flavour: "Property of Thalassa Housing. Do not move." },
  rustcrab: { name: "Rust Crab", cost: 1, power: 1, hp: 2, zone: "Sunlit", sigils: [], flavour: "Grown over a cabin hinge." },
  barracuda: { name: "Barracuda", cost: 2, power: 3, hp: 1, zone: "Twilight", sigils: [], flavour: "Fast. Fragile. Hungry." },
  moonjelly: { name: "Moon Jelly", cost: 1, power: 1, hp: 1, zone: "Twilight", sigils: ["swarm"], flavour: "It drifts against the porthole at night." },
  grenadier: { name: "Grenadier", cost: 2, power: 2, hp: 3, zone: "Midnight", sigils: [], flavour: "Its eyes are too large for the dark it lives in." },
  dragonfish: { name: "Dragonfish", cost: 3, power: 3, hp: 2, zone: "Midnight", sigils: ["scavenger"], flavour: "It sees in a red no one else can." },
  dredger: { name: "Dredger Claw", short: "Dredger", cost: 0, power: 1, hp: 6, zone: "Machine", sigils: ["pressurised"], flavour: "It came down on a cable from somewhere above. It is still attached." },
  occupant: { name: "The Last Occupant", short: "Last Occupant", cost: 4, power: 2, hp: 5, zone: "Drowned", sigils: ["pressurised"], flavour: "Sat in your chair. Played your cards." },
};

// Phantom: a card that is not there. Only appears at very low air.
export const PHANTOM_NAMES = ["Your Hand", "Air", "The Surface", "Help", "Mother", "Sunlight"];

// The deck a run starts with. Better creatures come from the trawl.
export const STARTER_DECK = ["krill", "krill", "lanternfish", "hermit", "cuttlefish", "hagfish", "pufferfish", "moray"];

// What the trawl can bring up, by rarity.
export const POOL = {
  common: ["krill", "lanternfish", "hermit", "cuttlefish", "pufferfish", "hagfish", "tubeworm", "seapig", "combjelly", "blobfish", "barreleye"],
  uncommon: ["moray", "angler", "siphonophore", "isopod", "viperfish", "chimaera", "oarfish"],
  rare: ["gulper", "vampsquid", "frilled", "giantsquid"],
};
