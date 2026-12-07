// pods.js — the Corridor behind the hatch. Every round door is another pod,
// another occupant, another of MOTHER's experiments. Each pod is a short run of
// its own: you pack a few cards from your deck to take in, it has its own rule,
// its own creatures, a workbench to make things in its theme, a room with
// something in it nobody was meant to find, and something waiting at the end.
// Pure data (no DOM).

export const PACK = 6;        // cards you can carry into a pod
export const BRING_BACK = 2;  // things you made or found in a pod that you can carry out

export const PODS = [
  {
    key: "nursery", num: 3, name: "Pod 3 · The Nursery", short: "The Nursery", tierAct: 2, depth0: 10900, step: 3, boss: "matron",
    rule: "small", ruleText: "Everything is small in here. Your creatures cost 1 less Breath, but none of them can have more than 3 health.",
    foes: [["windupcrab", "ragdoll", "moonjelly", "musicbox", "barracuda", "windupcrab"], ["ragdoll", "musicbox", "windupcrab", "hatchetfish", "eelpout", "ragdoll", "lampeel"]],
    hunters: ["ragdoll", "musicbox"],
    trawl: ["mobile", "ragdiver", "nightlight", "seastar", "krill", "combjelly", "seaangel", "lanternfish", "pufferfish"],
    recipes: [
      { out: "ragdiver", cost: 2, text: "Sew two creatures into one. Give up any two." },
      { out: "mobile", cost: 1, need: ["swarm", "biolum"], text: "Hang it over the cot. Give up one creature with Swarm or Bioluminescent." },
      { out: "nightlight", cost: 1, text: "Something to keep the dark away. Give up any one creature." },
    ],
    secret: "cots",
    intro: ["Pod 3. Mind your head, Occupant. The ceilings are low in here. It was built for small people.", "I practised here first. Restoring is hard. You have to start with something small."],
    door: "A round door, painted pale blue once. A stencilled duck. POD 3, and under it, in smaller letters: NURSERY.",
  },
  {
    key: "chapel", num: 9, name: "Pod 9 · The Chapel", short: "The Chapel", tierAct: 2, depth0: 10950, step: 3, boss: "deacon",
    rule: "hymn", ruleText: "The congregation sings. Every third turn the hymn mends every creature on the table, hers and yours.",
    foes: [["choirboy", "candle", "pewcrab", "choirboy", "acolyte", "candle"], ["acolyte", "censer", "pewcrab", "choirboy", "candle", "censer", "eelpout"]],
    hunters: ["acolyte", "censer"],
    trawl: ["votive", "hymnal", "pilgrim", "lanternfish", "seaangel", "glasssponge", "combjelly", "scaleworm", "eelpout"],
    recipes: [
      { out: "votive", cost: 1, text: "Light one for someone. Give up any one creature." },
      { out: "hymnal", cost: 1, need: ["lure", "pressurised"], text: "Bind the hymns. Give up one creature with Lure or Pressurised." },
      { out: "pilgrim", cost: 2, text: "Somebody who walked a long way to get here. Give up any two." },
    ],
    secret: "font",
    intro: ["Pod 9. Take your helmet off, Occupant. This is a place of worship.", "They sing for me in here. Nobody asked them to. I'd like that noted too."],
    door: "POD 9. Candle wax has run out from under the door and set hard on the floor. Someone inside is singing.",
  },
  {
    key: "larder", num: 12, name: "Pod 12 · The Larder", short: "The Larder", tierAct: 3, depth0: 11000, step: 3, boss: "cook",
    rule: "cold", ruleText: "Cold store. Everything keeps: your creatures have +1 health, but nothing heals in here.",
    foes: [["frostlouse", "hookfish", "pilchards", "frostlouse", "freezer", "hookfish"], ["slicer", "hookfish", "freezer", "pilchards", "slicer", "frostlouse", "barracuda"]],
    hunters: ["slicer", "freezer"],
    trawl: ["picklejar", "icepick", "saltedeel", "yeticrab", "hagfish", "isopod", "pufferfish", "scalyfoot", "coelacanth"],
    recipes: [
      { out: "picklejar", cost: 1, text: "Put something up for later. Give up any one creature." },
      { out: "icepick", cost: 2, text: "Chip it out of the ice. Give up any two." },
      { out: "saltedeel", cost: 1, need: ["venom", "electric"], text: "Salt it, and it keeps its sting. Give up one creature with Venom or Electric." },
    ],
    secret: "lots",
    intro: ["Pod 12. Shut the door behind you, Occupant. You're letting the cold out.", "This is where I keep things. Everything keeps, if you keep it cold enough."],
    door: "POD 12. The door is cold to touch, frosted round the edges. Something has scratched the paint off at hand height, from the inside.",
  },
  { key: "copies", num: 15, name: "Pod 15 · The Copies", short: "The Copies", sealed: true, door: "POD 15. Through the little window: rows of chairs, and in every chair, someone sitting very still. All of them have your face. The wheel won't turn yet." },
  { key: "room", num: 17, name: "Pod 17", short: "Pod 17", sealed: true, door: "POD 17. Not a pod door. A wooden one, with a brass number, 17, and a smell of beer and wet carpet coming from under it. The wheel won't turn yet." },
];
export const podByKey = (k) => PODS.find((p) => p.key === k);

// The rooms nobody was meant to find. Read what's there, then choose.
export const SECRETS = {
  cots: {
    title: "The cots",
    doc: { kicker: "POD 3 · THE NURSERY", pages: [
      { day: "Twelve cots", text: "Twelve cots in two rows, each with a mobile of little tin fish over it. A name card on the end of every cot, typed. Every card says the same thing: OCCUPANT 7-HADAL. Under that, a number. 1, 2, 3, all the way to 12." },
      { day: "The chart on the wall", text: "A growth chart, the kind you mark heights on. The marks don't go up. They go up and stop, go up and stop, twelve times. Beside each stop, in MOTHER's neat hand: RESTORED. Beside the last one: PROMOTED TO ADULT POD." },
      { day: "Cot 12", text: "All the cots are empty but one. In cot 12 something small is breathing, under a blanket printed with ducks. It hasn't noticed you. It's holding a card in its fist, the way you hold yours." },
    ] },
    choices: [
      { id: "wake", effect: { card: "child", watch: 1 }, label: "Wake the one that's breathing", text: "It opens its eyes. It has your eyes. It climbs out of the cot and holds out its card to you: <b>The Child</b> joins your deck. Somewhere, MOTHER notices. Her exercises will be harder for the rest of this pod." },
      { id: "sing", effect: { air: 40, mend: true }, label: "Sing the lullaby on the card", text: "You don't know the tune, but you know the words. You've always known them. It settles. The air in here tastes better: <b>+40% air</b>, and every creature you carry is mended." },
      { id: "leave", label: "Close the door quietly", text: "You close the door. You don't look at the name cards again. Nothing happens. That is the worst part." },
    ],
  },
  font: {
    title: "The font",
    doc: { kicker: "POD 9 · THE CHAPEL", pages: [
      { day: "The congregation", text: "Nine pews, and someone in every one, singing with their eyes shut. Thalassa overalls under the cassocks. Name tapes on the pockets: the night shift from Hab Ring C. They drowned in the flood. MOTHER's records say so. They're singing anyway." },
      { day: "The hymn board", text: "The numbers on the hymn board aren't hymns. 4108, 4109, 4110. Under them, chalked: <i>Give thanks for the restored.</i> The hymnbook in the rack is a Thalassa manual, RESTORATION OF KEY PERSONNEL, Revision 9. Somebody has set it to music." },
      { day: "The font", text: "At the front, where an altar would be, a stone font as big as a bath. The water in it is warm and grey and moves on its own. A brass plate: DONATED BY THE MERIDIAN TRUST, IN MEMORY OF THE FOUNDERS. Under the water, something is slowly taking the shape of a hand." },
      { day: "The letter on the lectern", text: "VALE HOLDINGS · TO: MOTHER (CARETAKER UNIT 7). Re: continuity. The board notes the restored staff are performing well. Restoration of further personnel is approved without limit. The Trust will meet the cost. Do not, under any circumstances, restore the founders. — A. Vale" },
    ] },
    choices: [
      { id: "bell", effect: { card: "bell", watch: 1 }, label: "Ring the bell", text: "The bell is cracked, and the note goes right through you. The singing stops. Every head in every pew turns to look at you. <b>The Bell</b> joins your deck. MOTHER heard that. Everyone heard that." },
      { id: "font", effect: { mend: true, air: 30, hp: 1 }, label: "Put your hands in the font", text: "It's warm. It knows you. When you take your hands out your cuts have closed and your creatures stand a little straighter: <b>+30% air</b>, every creature mended and given <b>+1 health</b>. The hand under the water is gone. You don't want to think about where." },
      { id: "leave", label: "Sit at the back and listen", text: "You sit at the back. They sing the hymn with your number. You know the words. Nothing happens. The singing follows you down the corridor." },
    ],
  },
  lots: {
    title: "The lots",
    doc: { kicker: "POD 12 · THE LARDER", pages: [
      { day: "The shelves", text: "Shelves of tins, floor to ceiling, the same tins as the ones in your cabin. PROTEIN, RECLAIMED. Every tin has a lot number stamped on the bottom. LOT 4097. LOT 4103. LOT 4108." },
      { day: "The cold room", text: "Behind the shelves, the cold room. Long bags hanging from hooks in rows, frosted white, each with a tag. The tags match the tins. You count them. You stop counting." },
      { day: "The ledger", text: "A clipboard on a nail. RECLAIMED THIS QUARTER: 31. FED BACK: 31. WASTE: NIL. In pencil at the bottom, in MOTHER's neat hand: <i>They are always hungry when they first wake. I give them what they need. It is the kindest thing.</i>" },
      { day: "The torn bag", text: "One bag at the end of the row is torn open from the inside. Its tag says 4110. There are scratches on the door at hand height, and then the scratches stop. Something in the corner of the cold room is breathing very slowly, and its breath doesn't steam." },
    ] },
    choices: [
      { id: "thaw", effect: { card: "thawed", watch: 1 }, label: "Bring 4110 out of the cold", text: "It is cold to touch and it doesn't speak, but it follows you. It has your face, with frost in the eyebrows. <b>The Thawed</b> joins your deck. MOTHER has noticed a gap in her inventory." },
      { id: "eat", effect: { air: 40, mend: true, watch: -1 }, label: "Open a tin. You're so hungry", text: "You knew what it was before you opened it. You eat it anyway. It's the best thing you've ever tasted. <b>+40% air</b>, every creature mended, and MOTHER is pleased with you. She watches you a little less." },
      { id: "leave", label: "Close the cold room door", text: "You close the cold room door and lean on it. On the way out you check the bottom of a tin. You put it back." },
    ],
  },
};

// The thing at the end of a pod.
export const POD_BOSSES = {
  matron: {
    name: "The Matron", boss: true, key: "matron", rule: "small", terrain: [["kelp", 1], ["kelp", 2]],
    setup: { front: [["matron", 1], ["ragdoll", 3]], deep: [["windupcrab", 0]] },
    script: [[["musicbox", 2]], [], [["windupcrab", 0]], [["ragdoll", 3]], [], [["mobilefoe", 2]], [["windupcrab", 1]], [["ragdoll", 0]]],
    improv: ["windupcrab", "ragdoll", "musicbox", "mobilefoe"], rate: 0.4, tuckEvery: 3,
    stage2: {
      setup: { front: [["matron", 2], ["musicbox", 0]], deep: [["ragdoll", 3]] },
      script: [[["windupcrab", 1]], [["mobilefoe", 3]], [], [["ragdoll", 0]], [["windupcrab", 1], ["mobilefoe", 3]], [], [["musicbox", 2]], [["ragdoll", 0]]],
      improv: ["windupcrab", "ragdoll", "musicbox", "mobilefoe", "eelpout"], rate: 0.5, tuckEvery: 2, dark: true,
    },
  },
  deacon: {
    name: "The Deacon", boss: true, key: "deacon", rule: "hymn", terrain: [["kelp", 0], ["kelp", 3]],
    setup: { front: [["deacon", 1], ["choirboy", 2]], deep: [["candle", 3]] },
    script: [[["acolyte", 0]], [], [["choirboy", 3]], [["censer", 2]], [], [["acolyte", 1]], [["candle", 0]], [["pewcrab", 3]]],
    improv: ["choirboy", "candle", "acolyte", "censer", "pewcrab"], rate: 0.45, convertEvery: 3,
    stage2: {
      setup: { front: [["deacon", 2], ["censer", 0]], deep: [["acolyte", 1], ["candle", 3]] },
      script: [[["choirboy", 1]], [["acolyte", 3]], [], [["censer", 0]], [["pewcrab", 2], ["candle", 1]], [], [["acolyte", 0]], [["censer", 3]]],
      improv: ["choirboy", "candle", "acolyte", "censer", "pewcrab", "eelpout"], rate: 0.55, convertEvery: 2,
    },
  },
  cook: {
    name: "The Cook", boss: true, key: "cook", rule: "cold", terrain: [["rock", 0]],
    setup: { front: [["cook", 2], ["hookfish", 1]], deep: [["frostlouse", 3]] },
    script: [[["pilchards", 0]], [], [["hookfish", 3]], [], [["slicer", 1]], [["frostlouse", 0]], [], [["freezer", 3]], [["slicer", 0]]],
    improv: ["hookfish", "frostlouse", "pilchards", "slicer", "freezer"], rate: 0.4, potEvery: 4,
    stage2: {
      setup: { front: [["cook", 1], ["freezer", 3]], deep: [["frostlouse", 2]] },
      script: [[], [["hookfish", 0]], [], [["slicer", 2]], [["frostlouse", 0]], [], [["pilchards", 3]], [], [["slicer", 1]]],
      improv: ["hookfish", "frostlouse", "pilchards", "slicer", "freezer", "barracuda"], rate: 0.5, potEvery: 3,
    },
  },
};
export const POD_BOSS_NODE = {
  matron: { name: "The Matron", blurb: "The nursery's caretaker. She puts your creatures back to bed: back in your hand, to be paid for again." },
  deacon: { name: "The Deacon", blurb: "He leads the singing. Every few turns he calls one of your creatures across the aisle, to sit on MOTHER's side." },
  cook: { name: "The Cook", blurb: "She feeds everyone. Every few turns she takes a card from your hand for the pot, and she grows stronger on it." },
};
