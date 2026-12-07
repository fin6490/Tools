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
  venom: { name: "Venom", glyph: "♆", text: "A creature it damages loses 1 attack." },
  electric: { name: "Electric", glyph: "ϟ", text: "Its attacks also shock the creatures beside the target for 1." },
  regrow: { name: "Regrow", glyph: "❀", text: "Heals 1 at the start of every turn." },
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
  seastar: { name: "Brittle Star", cost: 1, power: 1, hp: 2, zone: "Sunlit", sigils: ["regrow"], flavour: "Pull off an arm and it grows another. It does not seem to mind." },
  lionfish: { name: "Lionfish", cost: 2, power: 2, hp: 2, zone: "Sunlit", sigils: ["venom"], flavour: "Beautiful from a distance. Stay at a distance." },
  boxjelly: { name: "Box Jelly", cost: 2, power: 1, hp: 3, zone: "Twilight", sigils: ["venom"], flavour: "Almost invisible. Its sting is not." },
  electricray: { name: "Torpedo Ray", cost: 3, power: 2, hp: 3, zone: "Twilight", sigils: ["electric"], flavour: "It lies in the silt and waits for something to touch it." },
  seacucumber: { name: "Sea Cucumber", cost: 2, power: 0, hp: 5, zone: "Abyssal", sigils: ["regrow", "pressurised"], flavour: "Cut it and it closes. Squeeze it and it spits out its insides, and grows new ones." },
  dumbo: { name: "Dumbo Octopus", cost: 3, power: 2, hp: 4, zone: "Abyssal", sigils: ["regrow", "ink"], flavour: "The deepest octopus. It flaps its ears and floats away from trouble." },
  goblinshark: { name: "Goblin Shark", cost: 5, power: 4, hp: 4, zone: "Abyssal", sigils: ["electric", "venom"], flavour: "Its jaw comes out of its face to meet you." },
  diver: { name: "The Diver", cost: 3, power: 2, hp: 4, zone: "Drowned", sigils: ["pressurised", "regrow"], flavour: "In Ada's photograph he is smiling. He went out to fix the light. He is still out there, fixing it." },
  visitor: { name: "The Visitor", cost: 5, power: 4, hp: 6, zone: "Abyssal", sigils: ["biolum", "lure"], flavour: "It answered when you signalled. It is still answering." },
  yeticrab: { name: "Yeti Crab", cost: 2, power: 2, hp: 3, zone: "Abyssal", sigils: ["regrow"], flavour: "It farms bacteria in the hair on its arms, and waves them over the vent to feed them." },
  scalyfoot: { name: "Scaly-foot Snail", cost: 3, power: 1, hp: 6, zone: "Abyssal", sigils: ["pressurised"], flavour: "It grows its shell out of iron from the vent water. Nothing else alive does." },
  glasssponge: { name: "Glass Sponge", cost: 2, power: 0, hp: 6, zone: "Abyssal", sigils: ["regrow"], flavour: "A basket of glass, ten thousand years old. Two shrimp live inside it, and never leave." },
  coelacanth: { name: "Coelacanth", cost: 4, power: 3, hp: 5, zone: "Midnight", sigils: ["regrow"], flavour: "Everyone said it was gone. It was only deeper than they looked." },
  seaangel: { name: "Sea Angel", cost: 1, power: 1, hp: 1, zone: "Twilight", sigils: ["siphon"], flavour: "A snail with wings instead of a shell. It flies through the water. It eats other snails." },
  pompeii: { name: "Pompeii Worm", cost: 2, power: 2, hp: 4, zone: "Abyssal", sigils: ["regrow", "pressurised"], flavour: "Its tail sits in water hot enough to melt tin. Its head sits in water cold enough to freeze. It's comfortable." },
  rigger: { name: "The Rigger", cost: 4, power: 3, hp: 5, zone: "Machine", sigils: ["electric", "pressurised"], flavour: "Folded up in a crate the Foreman welded shut. It unfolded for you. It follows you now." },
  ragdiver: { name: "Rag Diver", cost: 2, power: 2, hp: 3, zone: "Drowned", sigils: ["regrow"], flavour: "A diver sewn from two other things. The stitches show. It doesn't mind." },
  mobile: { name: "Tin Mobile", cost: 1, power: 1, hp: 2, zone: "Machine", sigils: ["swarm", "biolum"], flavour: "Little tin fish on threads. They turn on their own, though there's no draught down here." },
  nightlight: { name: "Night-light", cost: 2, power: 0, hp: 3, zone: "Machine", sigils: ["biolum", "pump"], flavour: "A plastic moon. It hums, and the air gets a little better while it does." },
  child: { name: "The Child", cost: 1, power: 1, hp: 3, zone: "Drowned", sigils: ["regrow", "biolum"], flavour: "Copy number twelve, from cot twelve. It has your eyes. It follows you now." },
  votive: { name: "Votive", cost: 1, power: 1, hp: 1, zone: "Drowned", sigils: ["biolum", "implode"], flavour: "A candle lit for somebody. When it goes out, it goes out all at once." },
  hymnal: { name: "Hymnal", cost: 1, power: 0, hp: 4, zone: "Drowned", sigils: ["lure"], flavour: "Restoration of Key Personnel, Revision 9, set to music. Everybody turns to look at it." },
  pilgrim: { name: "Pilgrim", cost: 2, power: 2, hp: 3, zone: "Drowned", sigils: ["regrow"], flavour: "Walked here from Hab Ring C along the sea floor. It took a long time. It doesn't remember drowning." },
  bell: { name: "The Bell", cost: 2, power: 1, hp: 5, zone: "Machine", sigils: ["electric", "lure"], flavour: "Cracked. When it rings, everybody turns round, on both sides of the table." },
  picklejar: { name: "Pickling Jar", cost: 1, power: 0, hp: 4, zone: "Machine", sigils: ["pressurised"], flavour: "Something's floating in it. It's been put up for later." },
  icepick: { name: "Ice Pick", cost: 2, power: 3, hp: 1, zone: "Machine", sigils: ["venom"], flavour: "For chipping things out of the cold room. It's been used a lot." },
  saltedeel: { name: "Salted Eel", cost: 1, power: 2, hp: 2, zone: "Twilight", sigils: ["electric"], flavour: "Salted, dried and still sparking. Some things don't know when to stop." },
  thawed: { name: "The Thawed", cost: 2, power: 3, hp: 3, zone: "Drowned", sigils: ["pressurised"], flavour: "Copy 4110, out of the cold. Frost in the eyebrows. It has your face and it doesn't speak." },
  mirrorshard: { name: "Mirror Shard", cost: 1, power: 2, hp: 1, zone: "Machine", sigils: ["venom"], flavour: "You can see your face in it. Then you can't, and then you can see someone else's." },
  standin: { name: "Stand-in", cost: 1, power: 1, hp: 3, zone: "Drowned", sigils: ["lure"], flavour: "Sits in your chair while you're out. MOTHER can't tell the difference. Neither can you." },
  outline: { name: "Chalk Outline", cost: 2, power: 2, hp: 3, zone: "Drowned", sigils: ["regrow"], flavour: "Drawn round somebody on the floor of Pod 15. It got up when they didn't." },
  spare: { name: "Your Spare", cost: 2, power: 2, hp: 4, zone: "Drowned", sigils: ["regrow", "biolum"], flavour: "Out of the chair, still blinking. It has your smile. It's always wanted to see the rest of the pod." },
  fuse: { name: "Blown Fuse", cost: 1, power: 3, hp: 1, zone: "Machine", sigils: ["implode"], flavour: "One of MOTHER's. Somewhere a corridor went dark when you pulled it." },
  lens: { name: "Cracked Lens", cost: 1, power: 0, hp: 4, zone: "Machine", sigils: ["ink", "biolum"], flavour: "One of her eyes. It still tries to focus on you." },
  keycard: { name: "Vale Keycard", cost: 2, power: 1, hp: 3, zone: "Machine", sigils: ["electric"], flavour: "VALE HOLDINGS · ALL AREAS. The photo has been scratched off." },
  override: { name: "Override Key", cost: 1, power: 0, hp: 3, zone: "Machine", sigils: ["pump", "electric"], flavour: "A little brass key on a lanyard. Everything in Pod 7 stopped humming when you lifted it." },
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
  hatchetfish: { name: "Hatchetfish", cost: 1, power: 1, hp: 2, zone: "Twilight", sigils: ["biolum"], flavour: "Silver, thin as a blade, lit from underneath." },
  lampeel: { name: "Lamp Eel", cost: 2, power: 2, hp: 2, zone: "Midnight", sigils: ["electric"], flavour: "It hums. You can hear it through the hull." },
  drowned: { name: "The Drowned", cost: 3, power: 3, hp: 4, zone: "Drowned", sigils: ["regrow"], flavour: "There are more pods than one. There were more occupants than you." },
  lamplighter: { name: "The Lamplighter", short: "Lamplighter", cost: 0, power: 2, hp: 9, zone: "Midnight", sigils: ["lure", "pressurised"], flavour: "An anglerfish the size of the pod. Its lamp is the light you saw through the porthole." },
  mothershand: { name: "MOTHER's Hand", short: "MOTHER", cost: 0, power: 1, hp: 10, zone: "Machine", sigils: ["pressurised"], flavour: "The arm that deals your cards. It has never been this close." },
  ventshrimp: { name: "Vent Shrimp", cost: 1, power: 1, hp: 2, zone: "Abyssal", sigils: ["swarm"], flavour: "Thousands of them, crowding the chimney. They have an eye on their back that sees the heat." },
  eelpout: { name: "Eelpout", cost: 2, power: 2, hp: 3, zone: "Abyssal", sigils: ["venom"], flavour: "It lies in the warm water between the chimneys and bites whatever comes near." },
  scaleworm: { name: "Scale Worm", cost: 2, power: 1, hp: 4, zone: "Abyssal", sigils: ["pressurised"], flavour: "Armoured in plates. It lives in the chimney walls, where the water is hot enough to cook it." },
  smoker: { name: "The Smoker", short: "Smoker", cost: 0, power: 1, hp: 8, zone: "Abyssal", sigils: ["pressurised"], flavour: "A black chimney taller than the pod. It breathes out water hot enough to melt lead, and it breathes in." },
  drone: { name: "Salvage Drone", short: "Drone", cost: 2, power: 2, hp: 3, zone: "Machine", sigils: ["electric"], flavour: "Thalassa Housing, Maintenance. It is still maintaining." },
  tenant: { name: "The Tenant", cost: 3, power: 2, hp: 5, zone: "Drowned", sigils: ["lure"], flavour: "Still at the window of a flat on the third floor of the drowned block. Waving." },
  rivetfish: { name: "Rivet Fish", cost: 1, power: 2, hp: 1, zone: "Machine", sigils: [], flavour: "A fish that swallowed so many rivets it sank. Now it lives on the floor with them." },
  foreman: { name: "The Foreman", short: "Foreman", cost: 0, power: 1, hp: 9, zone: "Machine", sigils: ["pressurised"], flavour: "The rig that built the city on the sea floor. Nobody told it the city was finished." },
  windupcrab: { name: "Wind-up Crab", short: "Wind-up", cost: 1, power: 2, hp: 2, zone: "Machine", sigils: [], flavour: "Tin, with a key in its back. Something keeps winding it." },
  ragdoll: { name: "Rag Doll", cost: 2, power: 1, hp: 3, zone: "Drowned", sigils: ["regrow"], flavour: "Button eyes. Sewn up so many times there's more thread than doll." },
  musicbox: { name: "Music Box", cost: 2, power: 0, hp: 4, zone: "Machine", sigils: ["lure"], flavour: "It plays the lullaby. You know the words. You don't remember learning them." },
  mobilefoe: { name: "Tin Mobile", short: "Mobile", cost: 1, power: 1, hp: 1, zone: "Machine", sigils: ["swarm"], flavour: "Little tin fish on threads, turning." },
  matron: { name: "The Matron", short: "Matron", cost: 0, power: 1, hp: 9, zone: "Machine", sigils: ["pressurised"], flavour: "MOTHER's first body. Soft hands, a lamp for a face, and a voice that says hush, hush." },
  choirboy: { name: "Choirboy", cost: 1, power: 1, hp: 2, zone: "Drowned", sigils: [], flavour: "A Thalassa cassock over Thalassa overalls. It sings the same note, over and over." },
  candle: { name: "Votive Candle", short: "Candle", cost: 1, power: 0, hp: 2, zone: "Drowned", sigils: ["biolum", "implode"], flavour: "Wax that never runs out. Don't stand too close when it does." },
  pewcrab: { name: "Pew Crab", cost: 2, power: 2, hp: 2, zone: "Machine", sigils: ["pressurised"], flavour: "Lives under the pews. Eats the hymnbooks." },
  acolyte: { name: "Acolyte", cost: 2, power: 1, hp: 2, zone: "Drowned", sigils: ["regrow"], flavour: "Restored three times. It thanks MOTHER for each one." },
  censer: { name: "Censer", cost: 2, power: 1, hp: 2, zone: "Machine", sigils: ["venom"], flavour: "Swung on a chain. The smoke smells of the font." },
  deacon: { name: "The Deacon", short: "Deacon", cost: 0, power: 1, hp: 9, zone: "Drowned", sigils: ["pressurised"], flavour: "He led the night shift on Hab Ring C. Now he leads the singing. He has your hymn number written on his hand." },
  frostlouse: { name: "Frost Louse", short: "Louse", cost: 1, power: 1, hp: 1, zone: "Abyssal", sigils: ["swarm"], flavour: "They live in the frost on the bags. There are always more of them." },
  hookfish: { name: "Meat Hook", short: "Hook", cost: 1, power: 2, hp: 1, zone: "Machine", sigils: [], flavour: "Off the rail in the cold room. Still swinging." },
  pilchards: { name: "Tinned Pilchards", short: "Pilchards", cost: 1, power: 1, hp: 2, zone: "Machine", sigils: ["pressurised"], flavour: "PROTEIN, RECLAIMED. The lot number is on the bottom. Don't look." },
  slicer: { name: "Slicer", cost: 2, power: 3, hp: 1, zone: "Machine", sigils: [], flavour: "A bacon slicer with something else's teeth." },
  freezer: { name: "Chest Freezer", short: "Freezer", cost: 2, power: 0, hp: 4, zone: "Machine", sigils: ["lure"], flavour: "Humming. Something inside it is humming along." },
  cook: { name: "The Cook", short: "Cook", cost: 0, power: 1, hp: 9, zone: "Machine", sigils: ["pressurised"], flavour: "MOTHER's kitchen hands, on a rail. A ladle, a cleaver, and a tin opener that never stops." },
  stillcopy: { name: "Still Copy", short: "Copy", cost: 1, power: 1, hp: 2, zone: "Drowned", sigils: [], flavour: "Your face. Eyes open. It hasn't blinked since you came in." },
  clipboard: { name: "Clipboard", cost: 1, power: 0, hp: 3, zone: "Machine", sigils: ["lure"], flavour: "4103: kept asking about the surface. Reset." },
  ivdrip: { name: "Drip Stand", short: "Drip", cost: 1, power: 1, hp: 2, zone: "Machine", sigils: ["regrow"], flavour: "Grey fluid from the font, one drop at a time." },
  sleeper: { name: "Sleeper", cost: 2, power: 2, hp: 1, zone: "Drowned", sigils: ["venom"], flavour: "Out of its chair before it was finished. It hasn't got all of its face." },
  attendant: { name: "Attendant", cost: 2, power: 2, hp: 2, zone: "Machine", sigils: ["pressurised"], flavour: "Checks the tubes. Checks the clipboards. Checks you." },
  slip: { name: "Betting Slip", short: "Slip", cost: 1, power: 1, hp: 1, zone: "Machine", sigils: ["swarm"], flavour: "Ref 17. Stake: everything. They multiply when you tear them up." },
  fruitmachine: { name: "Fruit Machine", short: "Fruit", cost: 2, power: 0, hp: 4, zone: "Machine", sigils: ["lure"], flavour: "7, 7, 7. It's been paying out for years and there's nobody to collect." },
  bookie: { name: "The Bookie", short: "Bookie", cost: 0, power: 1, hp: 9, zone: "Drowned", sigils: ["pressurised"], flavour: "The man behind the counter, made of betting slips. He took your bets for years. He's still taking them." },
  first: { name: "The First", short: "First", cost: 0, power: 1, hp: 9, zone: "Drowned", sigils: ["pressurised"], flavour: "Copy 0001, in the front row, in the oldest chair. Every one of you was copied from it. It knew the lullaby before MOTHER sang it." },
  motherscore: { name: "MOTHER's Core", short: "Core", cost: 0, power: 1, hp: 11, zone: "Machine", sigils: ["pressurised"], flavour: "Caretaker Unit 7, childcare model. Warm, like the font. It hums the lullaby to itself." },
  occupant: { name: "The Last Occupant", short: "Last Occupant", cost: 4, power: 2, hp: 5, zone: "Drowned", sigils: ["pressurised"], flavour: "Sat in your chair. Played your cards." },
};

// Phantom: a card that is not there. Only appears at very low air.
export const PHANTOM_NAMES = ["Your Hand", "Air", "The Surface", "Help", "Mother", "Sunlight"];

// The deck a run starts with. Better creatures come from the trawl.
export const STARTER_DECK = ["krill", "krill", "lanternfish", "hermit", "cuttlefish", "hagfish", "pufferfish", "moray"];

// What the trawl can bring up, by rarity.
export const POOL = {
  common: ["krill", "lanternfish", "hermit", "cuttlefish", "pufferfish", "hagfish", "tubeworm", "seapig", "combjelly", "blobfish", "barreleye", "seastar", "lionfish", "seaangel"],
  uncommon: ["moray", "angler", "siphonophore", "isopod", "viperfish", "chimaera", "oarfish", "boxjelly", "electricray", "seacucumber", "dumbo", "yeticrab", "scalyfoot", "glasssponge"],
  rare: ["gulper", "vampsquid", "frilled", "giantsquid", "goblinshark", "coelacanth"],
};
// Cards the cabin's secrets add to the trawl once found (puzzles.js).
export const UNLOCKABLE = { diver: "uncommon", visitor: "rare", pompeii: "uncommon", rigger: "rare" };

// Things salvaged from wrecks: each is used up once, in an exercise.
export const ITEMS = {
  flare: { name: "Flare", text: "Lights every lane of the Deep for this turn." },
  canister: { name: "Air canister", text: "Puts 20% air back into the cabin." },
  harpoon: { name: "Harpoon", text: "Kills the strongest creature waiting in the Deep." },
  handpump: { name: "Hand pump", text: "Pumps 3 ballast out of your hull." },
  gaff: { name: "Gaff hook", text: "Pulls two cards from your deck into your hand." },
  shears: { name: "Cable shears", text: "Deals 3 damage to MOTHER's strongest creature in the front row." },
};
export const MAX_ITEMS = 3;

// Things on the sea floor under a lane of the table, dealt fresh for each exercise.
export const TERRAIN = {
  rock: { name: "Rock", text: "Attacks across this lane, from either side, hit the rock instead. It breaks after 4 damage." },
  vent: { name: "Hot vent", text: "Creatures in this lane, on both sides, get +1 attack." },
  kelp: { name: "Kelp", text: "Creatures in this lane, on both sides, take 1 less damage from each hit." },
  current: { name: "Current", text: "At the end of each turn, your creature in this lane drifts one lane along, if there's room." },
  sinkhole: { name: "Sinkhole", text: "Damage that gets through this lane counts double on the ballast, for both sides." },
  weld: { name: "Welded shut", text: "The Foreman has welded a plate over this lane. You can't play a creature here until it cools." },
};
