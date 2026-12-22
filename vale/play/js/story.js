// story.js — what's said in VALE's intake floor. You, the units, the walls.
// No real names: you're Subject 17, or the copy number.

export function copyNo() {
  try { const h = JSON.parse(localStorage.getItem("hadal.v1") || "{}"); return Number(h.copy) || 4120; } catch { return 4120; }
}
const n = (x) => x.toLocaleString("en-GB");

export const INTRO = [
  { k: "THE FRONT DOOR", t: ["It shuts behind you with a sigh, like an airlock.", "You're not on the landing. You're in a corridor: white tiles, a red stripe at waist height, strip lights, half of them dead. Somewhere an alarm is going, slowly, like it's been going for years."] },
  { k: "SUBJECT HOUSING 17", t: ["You turn round. Your front door is set into a white wall, in a row of front doors, all the same. 15. 16. 17. 18. 19. Stencilled over yours, in red: <b>SUBJECT HOUSING 17</b>.", "The bedsit was a set. Built in here, under the lights, for you to sit in."] },
  { k: "INTAKE", t: ["A sign on the wall: <b>VALE BIOMECHANICS · INTAKE · FLOOR 1</b>.", "The port in your forearm is warm. It's pulling, very slightly, towards a doorway on the left. <b>FITTING BAY</b>."] },
];
export const AGAIN = (copy) => [
  { k: `COPY ${n(copy)}`, t: ["You come to on the floor of the corridor, in front of door 17, in a dressing gown that isn't yours. Or is. The door's shut behind you.", "Your arm itches. The port's blinking. You've done this before; you can feel the shape of it, like a word on the tip of your tongue."] },
  { k: "INTAKE", t: ["The units are back at their posts, as if nothing happened. For them, nothing did.", "The fitting bay is on the left. There's always another Symbiont in the cradle. They grow them."] },
];
export const FIT_FIRST = (copy) => [
  { k: "THE CRADLE", t: ["In a glass cradle under a surgical lamp, something is breathing.", "It's alive: red, wet, the length of a forearm, with three ribbed strands along its back like a spine. Things are growing on the strands. Little creatures, curled up, asleep."] },
  { k: "SPECIMENS", t: ["You know them. Krill. A lanternfish. A hermit crab in a shell that used to be a diver's helmet.", "From the deep. From the dreams. HADAL was never a dream: it was a breeding programme, and you were playing with its stock."] },
  { k: "THE BITE", t: ["It turns towards your arm like a plant towards a window.", "You let it. It wraps your forearm, finds the port, and bites. It doesn't hurt. That's the worst part."] },
  { k: "BONDED", t: [`A screen on the cradle wakes: <b>SYMBIONT MK-0 · BONDED · SUBJECT 17 · COPY ${n(copy)}</b>.`, "Its heart finds your heartbeat and keeps it. It's yours now. Or you're its. Somewhere down the corridor, a unit has heard it wake."] },
];
export const FIT_AGAIN = (copy) => [
  { k: "THE CRADLE", t: ["Another Symbiont in the cradle, freshly grown, the same three strands, the same sleeping creatures.", `It bites. <b>SYMBIONT MK-0 · BONDED · COPY ${n(copy)}</b>. It feels like coming home.`] },
];
export const HOWTO = [
  { k: "THE SYMBIONT", t: ["Each strand on its back is a reel of living specimens. When it spins you see three rows.", "Lines run left to right across the strands. Three or more that <b>bond</b> score: <b>Kin</b> are one family, a <b>Chain</b> has Hide rising or falling every step, a <b>Clone</b> is one species, and the rarer ones are worth far more. Each bond scores <b>Pulse × Surge</b>."] },
  { k: "THE RACE", t: ["A unit has a <b>Core</b>. Every pull, what you score comes straight off it: no cap. Drain it to zero and the unit's dead.", "You get <b>4 pulls</b>. After that it's overtime, and it bites harder every pull."] },
  { k: "ITS TEETH", t: ["Before you pull, it shows you where it'll bite, and how hard: the 🦷 over your lanes.", "Your <b>front row</b> blocks with its Hide. Whatever gets past comes off your <b>Body</b>. An open lane takes the lot.", "Whatever it bites bites back: its <b>Bite ×15</b> comes off the Core."] },
  { k: "CHEATING IT", t: ["You get Charge every pull. Nudge a strand for 1: for a bond, or to put a thick shell in front of a bite. Hold some and re-pull the rest for 2.", "Short? Tap a specimen to <b>sacrifice</b> it for 2 (it grows back after the fight), or <b>bleed</b> into the machine.", "Then grow it. The labs on this floor breed, splice, mutate and clone. Copies of one species make Clones come up more often."] },
];

// the units
export const BOT = {
  orderly: { hello: ["ORDERLY: SUBJECT 17. YOU ARE OUT OF HOUSING. PLEASE RETURN TO HOUSING.", "ORDERLY: NON-COMPLIANCE NOTED. SYMBIONT DETECTED. ENGAGING."], win: "ORDERLY: RETURN... TO... HOUS—", lose: "ORDERLY: SUBJECT RETURNED." },
  scrubber: { hello: ["SCRUBBER: CONTAMINANT DETECTED. THE CONTAMINANT IS YOU.", "SCRUBBER: ALL ORGANIC MATTER WILL BE WASHED."], win: "SCRUBBER: RINSE... CYCLE... END.", lose: "SCRUBBER: WASHED." },
  sentry: { hello: ["SENTRY: CONTAINMENT BREACH. SPECIMEN OUT OF TANK.", "SENTRY: YOU ARE A SPECIMEN. RETURN TO YOUR TANK."], win: "SENTRY: BREACH... CONTAINED... NOT...", lose: "SENTRY: SPECIMEN CONTAINED." },
  custodian: { hello: (copy) => [`CUSTODIAN: FILE 17. THERE ARE ${n(copy - 1)} FILES UNDER THIS NUMBER.`, "CUSTODIAN: ONE MORE WILL NOT BE MISSED."], win: "CUSTODIAN: FILE... CLOSED...", lose: "CUSTODIAN: FILED." },
  curator: { hello: ["THE CURATOR: SUBJECT 17. YOU WERE OUR BEST PERFORMER. EVERY SPIN, EVERY NIGHT, FOR YEARS.", "THE CURATOR: THE GRID IS HUNGRY. GO BACK TO YOUR CHAIR, OR GO INTO MY TANKS."], win: "THE CURATOR: THE GRID... WILL... STARVE...", lose: "THE CURATOR: BACK INTO THE TANK." },
};
export const NO_MACHINE = {
  orderly: "ORDERLY's visor turns to you. SUBJECT 17. NO SYMBIONT DETECTED. RETURN TO HOUSING. It doesn't move to stop you. You're not worth it yet.",
  scrubber: "SCRUBBER hisses steam at your feet. NO SYMBIONT. NOTHING TO WASH.",
  sentry: "SENTRY: NO SYMBIONT. NO THREAT. CONTAINMENT HOLDS.",
  custodian: "CUSTODIAN doesn't look up from the files. YOU HAVE NOTHING TO FILE.",
  curator: "THE CURATOR watches you the way you'd watch a fish in a tank.",
};
export const CURATOR_WAIT = (left) => [`THE CURATOR: LOCKDOWN. THE LIFT DRAWS FROM THE FOUR UNITS ON THIS FLOOR. ${left} OF THEM ARE STILL RUNNING.`, "THE CURATOR: COME BACK WHEN THEY ARE NOT. I WILL BE HERE. I AM ALWAYS HERE."];

export const LOOK = {
  set17: (copy) => [`Your front door. On this side it's white steel, and it has no handle. A clipboard in a slot under the number: <b>SUBJECT 17 · COPY ${n(copy)} · STATUS: OUT OF HOUSING</b>.`],
  door15: ["Door 15. A little wired-glass window. Inside: a bedsit exactly like yours. The chair, the laptop, the cans. Asleep at the laptop, someone in a dressing gown, the screen's light on their face, reels turning on their own.", "A cable runs from their forearm into the wall."],
  door16: ["Door 16. The same room. In the chair, a man with a cable in his arm. His lips move. He's counting.", "On the screen: <b>YOU ARE ON A WINNING STREAK</b>. He isn't."],
  door18: ["Door 18. The same room. The chair's empty. The cable's on the carpet, still sparking.", "On the back of the door, scratched into the paint, over and over: <i>the mirror the mirror the mirror</i>."],
  door19: ["Door 19. The window's been painted over from the inside."],
  note: ["A woman in a lab coat, face down by the cradle, a long time dead. Her ID badge has been cut off.", "In her hand, a memo: <i>SYMBIONT MK-0. Grown from HADAL breeding stock. Bonds to a standard intake port. Do NOT fit to a subject who is awake. They start to think the machine is theirs.</i>"],
  logo: ["The VALE mark, three metres high, in red and white. Under it, smaller: <b>BIOMECHANICS · ENERGY · HOUSING</b>.", "Under that, in marker: <i>what sun</i>"],
  terminal: (copy) => [`The records terminal still has power. <b>INTAKE · SUBJECTS IN HOUSING: 40 · MEAN OUTPUT PER SUBJECT: 3.1 MW · CITY LOAD FROM HOUSING: 61% · SOLAR: N/A</b>.`, `<b>SUBJECT 17 · ACTIVE COPY: ${n(copy)} · ORIGINAL: RETAINED · FLOOR 40</b>.`, "Original. Retained. Floor 40."],
  liftDead: ["The lift is in lockdown: a red lamp, and the doors held shut by a magnetic seal that hums in your teeth. It draws from the four units on this floor, and from the thing that guards it."],
  bodyRoom: ["A gurney with the straps cut. A Symbiont on the floor beside it, dried out and grey, its strands curled up like a dead spider's legs."],
  noPower: ["Dead. No power to this side of Incubation. There's a fuse panel by the door with its cover hanging off."],
};

export const ENDING = (copy) => [
  { k: "THE CURATOR", t: ["THE CURATOR goes over backwards. The tanks in its chest crack and empty across the lobby floor, and the things that were in them flop and gasp and go still.", "Its visor keeps scrolling one line: <i>FLOOR 40 · FLOOR 40 · FLOOR 40</i>."] },
  { k: "THE LIFT", t: ["The lamp over the lift goes green. The seal lets go with a clang. Inside, one button is lit.", `<b>FLOOR 2 · GENETICS</b>. Copy ${n(copy)} gets in.`] },
];
export const DEATH = (copy, residue = 0) => [
  { k: "FLATLINE", t: ["The Symbiont drinks the last of you. The strands slow. The lights go long, then go.", `Up the cables, the grid takes it. Not all of it. <b>✦ ${residue} residue</b> waits at the cradle.`] },
  { k: "SOMEWHERE ELSE", t: ["A door in a white corridor. Behind it, a bedsit. In the chair, someone opens their eyes.", `<b>COPY ${n(copy + 1)}</b>`] },
];
