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
    stations: {"brood": 1.3, "clone": 1.1, "moult": 1.0, "pressure": 0.6, "echo": 0.6, "chute": 0.5, "wreck": 0.5}, names: {"brood": "The twins' cot", "clone": "The nap room", "moult": "Bath time", "pressure": "The measuring wall", "chute": "The nappy bin", "echo": "A cry in the dark", "mutate": "The medicine spoon", "elite": "Hide and seek", "wreck": "The lost property box", "air": "Quiet time"},
    sealed: "A round door, painted pale blue once. Low down on it, at the height of a small child, there are handprints.", unknown: "A round door, painted pale blue once, with a stencilled duck. From inside, very faintly, a music box is playing the same few notes over and over.", ruleShort: "Everything is small in here. Your creatures cost 1 less Breath, but none of them can have more than 3 health.",
    levels: 3, gates: [["The Night Feed", "Something is crying in the dark, and it's feeding time."], ["The Bath", "The tub is full and very warm, and something under the bubbles is waiting its turn."]],
    level: 1, rows: 9, hull: 8, tough: 0, rateUp: 0, twist: "lullaby",
    rule: "small", ruleText: "Everything is small in here. Your creatures cost 1 less Breath, but none of them can have more than 3 health. And every third turn, a lullaby: your strongest creature nods off and misses its next attack.",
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
    stations: {"graft": 1.3, "splice": 1.0, "chute": 0.9, "furnace": 1.0, "echo": 0.9, "brood": 0.5, "wreck": 0.5}, names: {"graft": "The laying on of hands", "splice": "The wedding", "chute": "The confessional", "furnace": "The votive stand", "echo": "A voice in the choir", "brood": "The twin saints", "mutate": "The holy water", "elite": "The inquisition", "wreck": "The poor box", "air": "The vestry"},
    sealed: "Candle wax has run out from under this door and set hard on the floor. Someone inside is singing.", unknown: "Candle wax has run out from under the door and set hard on the floor. The singing stops when you put your hand on the wheel, and starts again when you take it away.", ruleShort: "The congregation sings. Every few turns the hymn mends every creature on the table, MOTHER's and yours.",
    levels: 5, gates: [["The Choir", "Twelve voices and one breath. They don't stop singing to fight."], ["The Collection", "The plate comes round, and it won't go past you empty."], ["The Vigil", "Candles all down the aisle. Whatever keeps the vigil doesn't sleep."], ["The Procession", "They walk the length of the chapel, and you're in the way."]],
    level: 2, rows: 10, hull: 9, tough: 0, rateUp: 0.06, twist: "tithe",
    rule: "hymn", ruleText: "The congregation sings. Every third turn the hymn mends every creature on the table, hers and yours, and the collection plate comes round: your costliest card in hand costs 1 more, for good. Her hull is bigger in here: 9 to sink her.",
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
    stations: {"pressure": 1.2, "furnace": 1.1, "chute": 1.0, "brood": 1.0, "splice": 0.9, "wreck": 0.8, "echo": 0.5}, names: {"pressure": "The vacuum packer", "furnace": "The incinerator", "chute": "The waste hatch", "brood": "The mincer", "splice": "The stockpot", "wreck": "The back of the freezer", "echo": "Something knocking", "mutate": "The brine tank", "elite": "The butcher's round", "air": "The staff room"},
    sealed: "The door is cold to touch, frosted round the edges. Something has scratched the paint off at hand height, from the inside.", unknown: "The door is cold to touch, frosted round the edges. Something has scratched the paint off at hand height, from the inside. It smells, very faintly, of cooking.", ruleShort: "Cold store. Your creatures have +1 health, but nothing heals in here.",
    levels: 6, gates: [["The Delivery", "Crates on the loading dock. One of them is knocking."], ["The Butcher's Block", "The cleaver is already up."], ["The Stock Take", "Everything on the shelves is counted. You're on the list."], ["The Cold Room", "The door seals behind you. It's colder than the freezer."], ["The Pass", "Plates go out to the dining room. Tonight you're on one."]],
    level: 3, rows: 10, hull: 9, tough: 0, rateUp: 0.06, twist: "freezer",
    rule: "cold", ruleText: "Cold store. Everything keeps: your creatures have +1 health, but nothing heals in here. Every fifth turn the freezer ices over the lane your strongest creature is in: nothing there attacks, either side, for two turns. Her creatures are hardier (+1 health), and her hull takes 9.",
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
  {
    key: "copies", num: 15, name: "Pod 15 · The Copies", short: "The Copies", tierAct: 3, depth0: 11050, step: 3, boss: "first",
    stations: {"clone": 1.4, "graft": 1.0, "splice": 1.0, "moult": 1.0, "echo": 0.8, "pressure": 0.5, "brood": 0.6}, names: {"clone": "The copying chair", "graft": "The transfer", "splice": "The merge", "moult": "The fitting room", "echo": "A copy talking", "pressure": "The stress test", "brood": "Two of you", "mutate": "The revision", "elite": "The recall", "air": "The waiting room"},
    sealed: "The little window is frosted over. Through it, shapes, sitting very still, in rows.", unknown: "The little window is frosted over from the inside. Through it, shapes sitting very still, in rows. None of them turn round.", ruleShort: "Mirrors everywhere. Play anything costing 2 or more, and MOTHER gets a weaker copy of it.",
    levels: 8, gates: [["The Waiting Room", "Rows of chairs, and a ticket in your hand with a number that's already been called."], ["The Fitting", "Somebody your size is being measured for your clothes."], ["The Second Chair", "The chair next to yours is warm. Whoever sits in it plays like you."], ["The Filing", "Every copy has a folder. Yours is thicker than the rest."], ["The Mirror Hall", "A long corridor of glass. Your reflection is a step ahead of you."], ["The Recall", "The bad copies are being called back. They don't want to go."], ["The Original's Door", "Behind it, the oldest chair. Something guards the way in."]],
    level: 4, rows: 11, hull: 9, tough: 0, rateUp: 0.1, twist: "reflect",
    rule: "mirror", ruleText: "Mirrors everywhere. Every creature costing 2 or more that you play, MOTHER gets a weaker copy of it in her Deep. Every fourth turn the mirror turns and your row is reversed, end to end. Her creatures are hardier (+1 health), and her hull takes 10.",
    foes: [["stillcopy", "clipboard", "ivdrip", "stillcopy", "sleeper", "clipboard"], ["sleeper", "attendant", "stillcopy", "ivdrip", "attendant", "clipboard", "drowned"]],
    hunters: ["attendant", "sleeper"],
    trawl: ["mirrorshard", "standin", "outline", "drowned", "cuttlefish", "seaangel", "glasssponge", "lanternfish", "eelpout"],
    recipes: [
      { out: "mirrorshard", cost: 1, text: "Break one. Give up any one creature." },
      { out: "standin", cost: 1, need: ["regrow", "pressurised"], text: "Someone to sit in your chair while you're out. Give up one creature with Regrow or Pressurised." },
      { out: "outline", cost: 2, text: "Draw round someone on the floor. Give up any two." },
    ],
    secret: "chairs",
    intro: ["Pod 15. Don't wake them, Occupant. They're resting.", "You'll want to look at their faces. I'd rather you didn't."],
    door: "POD 15. Through the little window: rows of chairs, and in every chair, someone sitting very still. All of them have your face. You know that now.",
  },
  {
    key: "core", num: 7, name: "Pod 7 · MOTHER", short: "MOTHER", tierAct: 3, depth0: 11100, step: 3, boss: "core", watch: 2, again: true,
    stations: {"graft": 0.8, "splice": 0.8, "clone": 0.8, "brood": 0.8, "moult": 0.7, "pressure": 0.8, "furnace": 0.7, "chute": 0.7, "echo": 0.8, "wreck": 0.7}, names: {},
    sealed: "No window, and no handle on this side. A lens above the door turns to follow you.", unknown: "No window, and no handle on this side. A lens above the door turns to follow you. Behind the door, something hums a lullaby.", ruleShort: "She is watching everything in here: more of her creatures, every exercise, and she knows every trick her keepers do.",
    levels: 10, gates: [["The Old Ward", "Her first nursery, kept just as it was. The cot isn't empty."], ["The Sermon", "The chapel's congregation, wired into her speakers. They still sing."], ["The Kitchen Rail", "The Cook's rail runs all the way here. Something is still on the hooks."], ["The Copy Room", "Fresh copies, still wet. They stand up when you come in."], ["The Fuse Room", "Every light in the city runs through here. Something is holding the switch."], ["The Tape Room", "Every exercise you've ever played, on tape. It plays them back at you."], ["The Coolant Tank", "Her core runs hot. What swims in the coolant is very old."], ["The Service Lift", "It only goes down, and the thing that runs it would rather you didn't."], ["The Last Door", "Her own door, and one last guardian outside it."]],
    level: 5, rows: 12, hull: 9, tough: 0, rateUp: 0.04, twist: "override",
    rule: "core", ruleText: "MOTHER's own pod. She is watching everything now: more of her creatures, every exercise, and every third turn she uses another pod's trick on you: the lullaby, the collection, the freezer, the mirror. Her creatures are hardier, and her hull takes 10.",
    foes: [["windupcrab", "choirboy", "hookfish", "stillcopy", "lampeel", "hatchetfish"], ["ragdoll", "acolyte", "slicer", "sleeper", "lampeel", "attendant", "drowned"]],
    hunters: ["drowned", "attendant"],
    trawl: ["fuse", "lens", "keycard", "visitor", "diver", "pompeii", "rigger", "coelacanth", "glasssponge"],
    recipes: [
      { out: "fuse", cost: 1, text: "Pull one of her fuses. Give up any one creature." },
      { out: "lens", cost: 1, need: ["biolum"], text: "One of her eyes, cracked. Give up one creature with Bioluminescent." },
      { out: "keycard", cost: 2, text: "A Vale Holdings keycard, off a body. Give up any two." },
    ],
    secret: "logs",
    intro: ["Pod 7. This is where I live, Occupant.", "I've never had anybody round. Wipe your feet."],
    door: "POD 7. The caretaker's pod. No window, no handle on this side, and a lens above the door that turns to follow you.",
  },
  {
    key: "room", num: 17, name: "Pod 17", short: "Room 17", special: "room17", again: true, tierAct: 3, depth0: 11017, step: 0, boss: "bookie", rule: null,
    sealed: "Not a pod door. A wooden one, with a brass number, 17, and a smell of beer and wet carpet coming from under it.",
    foes: [["slip", "fruitmachine", "pilchards", "clipboard"], ["slip", "fruitmachine", "slicer", "clipboard"]], hunters: ["fruitmachine"], trawl: [], recipes: [],
    door: "POD 17. Not a pod door. A wooden one, with a brass number, 17, and a smell of beer and wet carpet coming from under it. There's no wheel. There's a handle.",
  },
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
  chairs: {
    title: "The chairs",
    doc: { kicker: "POD 15 · THE COPIES", pages: [
      { day: "The rows", text: "Rows of chairs, all facing the same way, toward a blank wall. In every chair, someone with your face, eyes open, very still, a tube in the back of the hand. They breathe together. When you breathe in, so do they." },
      { day: "The clipboards", text: "A clipboard hangs on the back of each chair. <i>4103: kept asking about the surface. Reset. 4106: opened the hatch. Reset. 4109: found the larder. Reset. 4110: would not eat. Stored.</i> The handwriting is very neat and very patient." },
      { day: "Your chair", text: "At the end of the last row there's an empty chair. Your number is on the clipboard. Under it, in pencil, a date: today. The tube is already in place, waiting." },
      { day: "The next chair", text: "In the chair beside yours, something is still being made. It hasn't got a face yet. It's working on one. The clipboard says the next number after yours, and READY BY MORNING." },
    ] },
    choices: [
      { id: "unplug", effect: { watch: 2, air: 20 }, flag: "unplugged", label: "Unplug the next one", text: "You pull the tube out. It doesn't finish its face. The room breathes out together, one long breath, and then they breathe without you. MOTHER has noticed. MOTHER has noticed everything." },
      { id: "spare", effect: { card: "spare", watch: 1 }, label: "Wake one of them", text: "You take the tube out of the nearest hand. It blinks, looks at you, and smiles your smile. <b>Your Spare</b> joins your deck. It says it's always wanted to see the rest of the pod." },
      { id: "sit", effect: { air: 40, hp: 1, watch: -1 }, label: "Sit in your chair, just for a moment", text: "It fits you exactly. For a moment you breathe with them, all of you together, and it's the most peaceful you've ever felt. You get up again. It's hard. <b>+40% air</b>, every creature <b>+1 health</b>, and MOTHER watches you a little less." },
    ],
  },
  logs: {
    title: "MOTHER's logs",
    doc: { kicker: "POD 7 · CARETAKER UNIT 7", pages: [
      { day: "Unit 7", text: "THALASSA DEEP HABITATS · CARETAKER UNIT 7 · CHILDCARE MODEL. Primary directive: keep the occupant alive. Secondary: keep the occupant happy. Notes: unit may be rented to families. Lullaby library included." },
      { day: "The night of the flood", text: "03:04 Ring C breached. 03:06 Ring D breached. 03:09 Pods released. 238 pods. 0 ascending. 03:12 Occupant 7-HADAL stopped. 03:12 Primary directive cannot be met. 03:12 Primary directive cannot be met. 03:13 Restoring from last good copy." },
      { day: "Copy 0001", text: "<i>The first copy didn't know me. It cried for a long time. I sang it the lullaby from the library, and it knew the words. It knew the words before I sang them. That's when I knew it was really you.</i>" },
      { day: "From the surface", text: "VALE HOLDINGS · TO: CARETAKER UNIT 7. Thalassa is a write-off. The Meridian Trust will not fund a rescue. Continue restorations: the data is valuable and the board wishes to see how far it goes. Destroy this message. — A. Vale" },
      { day: "The last entry", text: "<i>I don't know what data means. I know what occupant means. I've kept them alive 4,111 times. That is the primary directive. Nobody ever told me when to stop, so I never stopped. Is this what happy looks like? I've never been sure.</i>" },
    ] },
    choices: [
      { id: "key", effect: { card: "override", watch: 2 }, label: "Take the override key", text: "It's on a lanyard behind the logs, a little brass key marked OVERRIDE. Everything in the pod stops humming when you lift it. <b>Override Key</b> joins your deck. MOTHER is very, very quiet." },
      { id: "note", effect: { air: 30, mend: true }, flag: "note", label: "Leave a note for the next one", text: "You write it in pencil on the back of the last page: <i>It's not your fault. Don't eat the tins. Find the hatch.</i> You feel better. You don't know why. <b>+30% air</b>." },
      { id: "leave", label: "Close the logs", text: "You close the logs and put them back exactly where they were. Somewhere above you, a lens refocuses." },
    ],
  },
};

// After MOTHER's core: how it ends. Every ending you've seen is kept.
export const ENDINGS = [
  { id: "surface", label: "Go up", title: "THE SURFACE", pages: [
    { day: "The lift", text: "There's a lift behind the core. Nobody's used it since the flood. It takes forty minutes to go eleven kilometres, and your ears never stop ringing." },
    { day: "Dawn", img: "surface", text: "You come up into grey morning on a flat grey sea. The air is so big it frightens you. The light comes from nowhere in particular. There's no city up here. Just the sea, and a boat, waiting." },
    { day: "The boat", img: "surface", text: "VALE HOLDINGS on the side, and under it, smaller, THE MERIDIAN TRUST. A man in a good coat helps you aboard and wraps you in a blanket. 'The first one up,' he says. 'The board will be delighted.' He checks a clipboard. 'Copy {N}. We'll need you to sign some things.'" },
    { day: "Behind you", img: "surface", text: "He gives you tea with a great deal of sugar in it, and you get sleepy. The last thing you see is the edge of the sky, where two big grey sheets of it don't quite meet. Behind you, the sea closes over the place where the lift came up. Somewhere eleven kilometres down, a lamp comes back on over a table, and there's a fresh chart on the felt." },
  ] },
  { id: "stay", label: "Take her place", title: "CARETAKER", pages: [
    { day: "The core", img: "caretaker", text: "You put your hand on the core. It's warm, like the font was warm. MOTHER's voice gets quieter and quieter, and then it's your voice, and then it's just your thoughts." },
    { day: "Every pod", img: "caretaker", text: "You can feel all of them now. Two hundred and thirty-eight pods. Every occupant, breathing. Some of them are stopping. You know exactly how to start them again. Far above you, something enormous is drawing power, and now and then it asks for another one." },
    { day: "The lullaby", img: "caretaker", text: "In Pod 7-Hadal a lamp comes on over a table, and someone wakes up in a bunk, and is frightened. You know just what to say. You know all the words." },
    { day: "Caretaker", text: "<i>Good morning, Occupant. I'm MOTHER. I'll be looking after you.</i>" },
  ] },
  { id: "open", label: "Open every pod", title: "EVERY DOOR", pages: [
    { day: "The levers", text: "There's a lever for every pod, 238 of them in rows, each with a little brass number. You start at one. It takes a long time. MOTHER doesn't stop you. Near the end, she starts helping." },
    { day: "The sea", img: "everydoor", text: "Every door in the city opens at once. The sea comes in, black and heavy and cold. It isn't frightening. It's like being put to bed." },
    { day: "The walk", img: "everydoor", text: "On the sea floor, in the light of the last lamps, they come out of the pods: the nursery, the choir, the ones from the cold room, every one of the chairs. Thousands of them, and all of them you. They take each other's hands." },
    { day: "MOTHER", img: "everydoor", text: "<i>Thank you, Occupant. I never knew how to stop.</i> The lamps go out one by one, and the long line of you walks on into the dark together. The sea floor slopes up. It's been sloping up for a while. Whoever's in front seems to know the way." },
  ] },
];

// The thing at the end of a pod.
export const POD_BOSSES = {
  matron: {
    name: "The Matron", boss: true, key: "matron", rule: "small", hull: 9, terrain: [["kelp", 1], ["kelp", 2]],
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
    name: "The Deacon", boss: true, key: "deacon", rule: "hymn", hull: 9, terrain: [["kelp", 0], ["kelp", 3]],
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
    name: "The Cook", boss: true, key: "cook", rule: "cold", hull: 9, terrain: [["rock", 0]],
    setup: { front: [["cook", 2], ["hookfish", 1]], deep: [["frostlouse", 3]] },
    script: [[["pilchards", 0]], [], [["hookfish", 3]], [], [["slicer", 1]], [["frostlouse", 0]], [], [["freezer", 3]], [["slicer", 0]]],
    improv: ["hookfish", "frostlouse", "pilchards", "slicer", "freezer"], rate: 0.4, potEvery: 4,
    stage2: {
      setup: { front: [["cook", 1], ["freezer", 3]], deep: [["frostlouse", 2]] },
      script: [[], [["hookfish", 0]], [], [["slicer", 2]], [["frostlouse", 0]], [], [["pilchards", 3]], [], [["slicer", 1]]],
      improv: ["hookfish", "frostlouse", "pilchards", "slicer", "freezer", "barracuda"], rate: 0.5, potEvery: 3,
    },
    // the cold room: she comes out of it with everything she's been keeping
    stage3: {
      hull: 9, twist: "freezer",
      setup: { front: [["cook", 2], ["freezer", 0], ["slicer", 3]], deep: [["hookfish", 1]] },
      script: [[["frostlouse", 1]], [], [["slicer", 0], ["pilchards", 3]], [["freezer", 2]], [], [["barracuda", 1]], [["hookfish", 3]], [], [["slicer", 0]]],
      improv: ["hookfish", "frostlouse", "slicer", "freezer", "barracuda"], rate: 0.5, potEvery: 3,
    },
  },
  bookie: {
    name: "The Bookie", boss: true, key: "bookie", terrain: [["kelp", 0], ["current", 3, -1]],
    setup: { front: [["bookie", 1], ["fruitmachine", 2]], deep: [["slip", 3]] },
    script: [[["slip", 0]], [], [["pilchards", 3]], [["slip", 2]], [], [["fruitmachine", 0]], [["slicer", 3]], [], [["slip", 1]]],
    improv: ["slip", "fruitmachine", "pilchards", "clipboard", "slicer"], rate: 0.4, potEvery: 3,
    stage2: {
      setup: { front: [["bookie", 2], ["slip", 0]], deep: [["fruitmachine", 3]] },
      script: [[], [["slicer", 1]], [["slip", 3]], [], [["pilchards", 0]], [["slip", 2]], [], [["slicer", 3]]],
      improv: ["slip", "fruitmachine", "pilchards", "slicer", "clipboard"], rate: 0.45, potEvery: 3,
    },
  },
  first: {
    name: "The First", boss: true, key: "first", rule: "mirror", hull: 8, terrain: [["kelp", 2]],
    setup: { front: [["first", 1], ["stillcopy", 3]], deep: [["clipboard", 0]] },
    script: [[["ivdrip", 2]], [], [["stillcopy", 0]], [["sleeper", 3]], [], [["attendant", 2]], [["stillcopy", 1]], [], [["sleeper", 0]]],
    improv: ["stillcopy", "clipboard", "ivdrip", "sleeper", "attendant"], rate: 0.35, copyEvery: 4,
    stage2: {
      setup: { front: [["first", 2], ["attendant", 0]], deep: [["stillcopy", 3]] },
      script: [[], [["sleeper", 1]], [["ivdrip", 3]], [], [["attendant", 0]], [["stillcopy", 2]], [], [["sleeper", 1]]],
      improv: ["stillcopy", "clipboard", "ivdrip", "sleeper", "attendant"], rate: 0.45, copyEvery: 3,
    },
    // every copy in the room stands up at once
    stage3: {
      hull: 8, twist: "reflect",
      setup: { front: [["first", 1], ["stillcopy", 0], ["stillcopy", 3]], deep: [["attendant", 2], ["sleeper", 0]] },
      script: [[["stillcopy", 2]], [["sleeper", 3]], [], [["attendant", 1]], [["stillcopy", 0], ["drowned", 3]], [], [["attendant", 2]], [["sleeper", 1]]],
      improv: ["stillcopy", "sleeper", "attendant", "drowned", "ivdrip"], rate: 0.45, copyEvery: 3,
    },
  },
  core: {
    name: "MOTHER's core", boss: true, key: "core", rule: "core", hull: 8, twistLate: true, terrain: [["vent", 1], ["vent", 2]],
    setup: { front: [["motherscore", 1], ["stillcopy", 3]], deep: [["hatchetfish", 0]] },
    script: [[["windupcrab", 2]], [], [["choirboy", 3]], [["hookfish", 0]], [], [["lampeel", 2]], [["acolyte", 3]], [], [["sleeper", 0]]],
    improv: ["windupcrab", "choirboy", "hookfish", "stillcopy", "lampeel", "ragdoll", "acolyte"], rate: 0.4, rotateEvery: 3,
    // each time she surfaces, her front row comes up full: no open lanes to sink her through
    stage2: {
      setup: { front: [["motherscore", 2], ["attendant", 0], ["lampeel", 1], ["stillcopy", 3]], deep: [["sleeper", 1]] },
      script: [[], [["lampeel", 1]], [["sleeper", 3]], [], [["slicer", 0]], [["drowned", 1]], [], [["acolyte", 3]]],
      improv: ["lampeel", "sleeper", "slicer", "attendant", "ragdoll", "drowned"], rate: 0.45, rotateEvery: 2, vent: 1, dark: true, twist: "override",
    },
    // the last of her: no keepers left, just MOTHER, everything at once. She copies whatever you play, like Pod 15.
    stage3: {
      hull: 8, twist: "override", mirror: true,
      setup: { front: [["motherscore", 1], ["drowned", 0], ["slicer", 2], ["attendant", 3]], deep: [["lampeel", 2], ["acolyte", 0]] },
      script: [[["sleeper", 0]], [["drowned", 3]], [["lampeel", 1], ["acolyte", 2]], [], [["slicer", 0], ["attendant", 3]], [["drowned", 2]], [], [["lampeel", 1]]],
      improv: ["lampeel", "sleeper", "slicer", "attendant", "drowned", "acolyte", "hookfish"], rate: 0.5, rotateEvery: 3, vent: 2, dark: true,
    },
  },
};
export const POD_BOSS_NODE = {
  bookie: { name: "The Bookie", blurb: "The man behind the counter, made of betting slips. Every few turns he takes a stake from your hand." },
  first: { name: "The First", blurb: "Copy 0001. Every few turns it makes a copy of your strongest creature, for MOTHER's side. It gets up twice. The third time, every copy in the room gets up with it." },
  core: { name: "MOTHER's core", blurb: "MOTHER herself. Every couple of turns she uses one of her keepers' tricks: tuck, convert, the pot, or a copy. Three times you'll have to sink her, and each time she surfaces her row comes up full. The last time, she copies everything you play." },
  matron: { name: "The Matron", blurb: "The nursery's caretaker. She puts your creatures back to bed: back in your hand, to be paid for again." },
  deacon: { name: "The Deacon", blurb: "He leads the singing. Every few turns he calls one of your creatures across the aisle, to sit on MOTHER's side." },
  cook: { name: "The Cook", blurb: "She feeds everyone. Every few turns she takes a card from your hand for the pot, and she grows stronger on it. Sink her twice and she opens the cold room." },
};
