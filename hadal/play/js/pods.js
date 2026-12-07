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
  { key: "chapel", num: 9, name: "Pod 9 · The Chapel", short: "The Chapel", sealed: true, door: "POD 9. Candle wax has run out from under the door and set hard on the floor. Someone inside is singing. The wheel won't turn yet." },
  { key: "larder", num: 12, name: "Pod 12 · The Larder", short: "The Larder", sealed: true, door: "POD 12. The door is cold to touch, frosted round the edges. Something has scratched the paint off at hand height, from the inside. The wheel won't turn yet." },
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
      { id: "wake", label: "Wake the one that's breathing", text: "It opens its eyes. It has your eyes. It climbs out of the cot and holds out its card to you: <b>The Child</b> joins your deck. Somewhere, MOTHER notices. Her exercises will be harder for the rest of this pod." },
      { id: "sing", label: "Sing the lullaby on the card", text: "You don't know the tune, but you know the words. You've always known them. It settles. The air in here tastes better: <b>+40% air</b>, and every creature you carry is mended." },
      { id: "leave", label: "Close the door quietly", text: "You close the door. You don't look at the name cards again. Nothing happens. That is the worst part." },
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
};
export const POD_BOSS_NODE = {
  matron: { name: "The Matron", blurb: "The nursery's caretaker. She puts your creatures back to bed: back in your hand, to be paid for again." },
};
