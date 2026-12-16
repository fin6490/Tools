// story.js — what's said on Meridian Road. You, Dex, the robots, the street.
// No real names: you're the account number, or the copy.

export function copyNo() {
  try { const h = JSON.parse(localStorage.getItem("hadal.v1") || "{}"); return Number(h.copy) || 4120; } catch { return 4120; }
}
const n = (x) => x.toLocaleString("en-GB");

export const INTRO = [
  { k: "MERIDIAN ROAD", t: ["For the first time in months you open the front door and go down the stairs.", "It's night. It's always night now. Nobody's seen the sun since the grid went up; the smog is what's left of everything they burned before they started burning us."] },
  { k: "YOUR ARM", t: ["Your left forearm itches. There's a little steel port in it, set under the skin, with a blue light that blinks when you breathe.", "You don't remember getting it. You don't remember not having it."] },
  { k: "THE STREET", t: ["Cables run from every building, over the road, to the tower at the end of it. They hum.", "Dex has a lock-up down on the left, past the launderette. Dex fixed the arcade machines, back when the machines needed fixing. Dex will know what this is."] },
];
export const AGAIN = (copy) => [
  { k: `COPY ${copy.toLocaleString("en-GB")}`, t: ["You open your eyes in the bedsit. The laptop's open. The vent's quiet.", "Your arm itches. The port's blinking. You've done this before; you can feel the shape of it, like a word on the tip of your tongue."] },
  { k: "MERIDIAN ROAD", t: ["Down the stairs. Out of the door. The rain hasn't stopped.", "Dex is still at the lock-up. The robots are back at their posts, as if nothing happened. For them, nothing did."] },
];
export const HOWTO = [
  { k: "THE DUEL", t: ["The robot spins first. You see what it's got: that's the number to beat.", "Then you spin. Lines pay from the left across your reels: three of a mark, a run of values, a set of values. <b>Current × Voltage = power</b>."] },
  { k: "CHEATING IT", t: ["You start a fight with 2 charge and get 1 more every round. Nudge a reel for 1. Hold reels and respin the rest for 2.", "Short on charge? <b>Burn</b> a card in your window: tap it. It's dead for the rest of the fight, and you get 1 charge."] },
  { k: "THE DAMAGE", t: ["Whoever has more power hurts the other: the further ahead, the harder. Its Core hits 0 and it's dead. Your Body hits 0 and so are you.", "Your reels face its reels, lane by lane. Some of your cards reach across the lane. Your pockets work mid-fight."] },
];

// Dex, first time
export const DEX_FIRST = (copy) => [
  { who: "Dex", t: "Seventeen. You're up. You're <i>walking</i>. Nobody walks out of number 17." },
  { who: "You", t: "What's in my arm, Dex?" },
  { who: "Dex", t: "Same as everyone's. A port. They fit them in the pods, when they print you. Every pull you made on that laptop, every spin in the bookies: it went down the cable and into the grid. That's what runs the robots now. There's nothing left to burn. There's us." },
  { who: "Dex", t: `You're not the first of you, either. The file says copy ${n(copy)}. But you're the first that got up.` },
  { who: "Dex", t: "The robots on this street run machines. Their machines feed the tower. So we beat them at it, with a machine of our own." },
  { who: "", t: "Dex takes a battered reel machine off the bench and clamps it onto your forearm. Something in it finds the port and bites. The blue light goes red. You feel it in your teeth." },
  { who: "Dex", t: "It's wired into you now. You're its battery. Lose a duel and it drains you. All of you. Win, and the robot's power is yours." },
  { who: "Dex", t: "Four of them feed the lift at the tower: TALLY at the bookies, PUSHER at the arcade, LOADER at the depot, and WARDEN on the checkpoint. Kill all four and the lift has to draw from the thing that guards it. ARREARS." },
  { who: "Dex", t: "Bring me power cells and I'll give you more reels. And build your reels yourself: what's next to what is everything. Go on. TALLY's the soft one." },
];
export const DEX_AGAIN = [
  { who: "Dex", t: "Seventeen. Again. You don't remember me, do you? You never do." },
  { who: "", t: "Dex clamps the machine onto your arm without asking. The port bites. It feels like coming home." },
  { who: "Dex", t: "Four robots feed the lift. Kill them, bring me cells, build your reels. Don't die this time. It's getting expensive." },
];
export const DEX_IDLE = [
  "What's next to what is everything. A reel's a sentence. Make it say something.",
  "Bring me cells. More reels, longer lines, bigger numbers.",
  "The robots don't think. They spin, they score, they're wired. Same as you. Difference is you can cheat.",
  "Burn a card if you have to. It comes back after the fight. You might not.",
  "The fence sells things it shouldn't. Pockets are for using, Seventeen. Mid-fight.",
];

// the robots
export const BOT = {
  tally: { hello: ["TALLY: PORT DETECTED. ACCOUNT 17. YOU HAVE A MACHINE. HOW IRREGULAR.", "TALLY: STAKES ARE THE USUAL. YOU LOSE, YOU FEED THE GRID."], win: "TALLY: TALLY... TALLY... T—", lose: "TALLY: BALANCE SETTLED." },
  pusher: { hello: ["PUSHER: HELLO. HELLO. COIN IN. HELLO.", "PUSHER: EVERYTHING FALLS EVENTUALLY. YOU FIRST."], win: "PUSHER: ...NO MORE CHANGE.", lose: "PUSHER: OVER THE EDGE." },
  loader: { hello: ["LOADER: LIFTING. LIFTING. YOU ARE A LOAD.", "LOADER: I SPIN TWICE. I KEEP THE BETTER. THAT IS EFFICIENCY."], win: "LOADER: PUT... ME... DOWN.", lose: "LOADER: LOADED." },
  warden: { hello: ["WARDEN: HALT. CHECKPOINT. YOUR REELS ARE CLAMPED.", "WARDEN: NOBODY GOES TO THE TOWER WHO ISN'T CARRIED."], win: "WARDEN: CHECK... POINT...", lose: "WARDEN: CARRY IT AWAY." },
  arrears: { hello: ["ARREARS: ACCOUNT 17. THERE ARE TWO OF YOU ON FILE.", "ARREARS: THERE CANNOT BE TWO OF YOU ON FILE. ONE OF YOU WILL BE REPOSSESSED."], win: "ARREARS: ACCOUNT... CLOSED...", lose: "ARREARS: REPOSSESSED." },
};
export const NO_MACHINE = {
  tally: "TALLY's face turns to you. NO MACHINE DETECTED. MOVE ALONG, 17.",
  pusher: "PUSHER rocks on its feet. HELLO. NO COIN. NO MACHINE. GOODBYE.",
  loader: "LOADER looks you up and down. UNLOADED. NOT WORTH LIFTING.",
  warden: "WARDEN: CHECKPOINT CLOSED. NO MACHINE, NO PASSAGE.",
  arrears: "ARREARS doesn't look at you. It's looking at the ledger.",
};
export const ARREARS_WAIT = (left) => [`ARREARS: THE LIFT DRAWS FROM FOUR ACCOUNTS ON THIS STREET. ${left} OF THEM ARE STILL IN CREDIT.`, "ARREARS: COME BACK WHEN THEY ARE NOT."];

export const LOOK = {
  bedsit: ["The door to number 17. Upstairs is the room, the laptop, the vent. Nothing up there for you now."],
  bookies: ["Through the glass: rows of terminals, a person at every one, a cable from every forearm. The odds board says the same in every slot: <b>VALE 1/1000</b>."],
  plugged: ["Three people at the arcade machines, cables running from their forearms into the cabinets. Their eyes are open. The reels spin on their own.", "You say hello. Nobody blinks. The cabinets hum, and somewhere up the cables, the tower takes it."],
  body: ["A man face down in the gutter. His port's torn half out of his forearm and it's still sparking.", "Somebody pulled the plug on him. Or he did."],
  bodyLoot: "In his coat pocket: a <b>Fuse</b>. He won't need it.",
  billboard: ["<b>EVERY PULL POWERS THE CITY.</b> VALE ENERGY THANKS YOU FOR YOUR CONTRIBUTION.", "Under it, in marker: <i>what city</i>"],
  liftDead: ["The lift's dead. Its lamp is red. It draws from the four machines on the street."],
};

// the end of the street
export const ENDING = (copy) => [
  { k: "ARREARS", t: ["ARREARS goes over backwards. Its chest machine runs down like a fruit machine with the plug out, and the ledger on its face keeps scrolling.", "It has found the line it was looking for."] },
  { k: "THE LEDGER", t: [`<i>ACCOUNT 17. HOLDER: COPY ${n(copy)}. STATUS: SETTLED. ORIGINAL: RETAINED. LOCATION: VALE TOWER, FLOOR 40.</i>`, "Original. Retained. The man who first lived in number 17 is still alive, up there, at the top. You're a copy, wired into the grid like everyone else, sent back to sleep in his bed."] },
  { k: "THE LIFT", t: ["The lamp over the lift goes green. The doors open. Inside, one button is lit.", "<b>FLOOR 1 · THE TRADING FLOOR.</b>"] },
];
export const DEATH = (copy) => [
  { k: "FLATLINE", t: ["The machine on your arm drinks the last of you. The reels slow. The street goes quiet, then goes.", "Up the cables, the tower takes it."] },
  { k: "SOMEWHERE ELSE", t: [`Under the city a vat drains, and a new copy opens its eyes in a bedsit over a bookmaker's.`, `<b>COPY ${n(copy + 1)}</b>`] },
];
