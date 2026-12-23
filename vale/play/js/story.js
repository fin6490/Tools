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
  { k: "ITS TEETH", t: ["Before you pull, it shows you where it'll bite, and how hard: the \uE005 over your lanes.", "Your <b>front row</b> blocks with its Hide. Whatever gets past comes off your <b>Body</b>. An open lane takes the lot.", "Whatever it bites bites back: its <b>Bite ×15</b> comes off the Core."] },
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
  door19: ["Door 19. The window's been painted over from the inside. On the floor outside it there's a plate, washed, with a square of foil folded on top.", "You put your ear to the steel. A kettle. A woman's voice, counting very quietly, up to eleven, and then starting again."],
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

// ---- floor 2: Genetics ----
export const ARRIVE = (copy) => [
  { k: "FLOOR 2 · GENETICS", t: ["The lift stops with a lurch. The doors open on a corridor like the one below, but the tiles here are cleaner, and there's a teal stripe at waist height, and it smells of eggs.", "The Symbiont on your arm lifts its strands and tastes the air. It knows this place. It was grown here."] },
  { k: "THE BREEDING FLOOR", t: ["A sign at the end of the corridor, red on white: <b>LIFT TO 40 · AUTHORISED</b>. Four units on this floor, and one more by the lift.", "There's no button for 1 any more. Someone has prised it out with a screwdriver."] },
  { k: "WHAT'S NEW", t: ["The units up here are older and stranger. One freezes your strands. One grows back. One drinks what it bites. One wears plating that eats small bonds whole.", "Read each one's trick before you plug in. The Sequencer, on the right, writes any sigil you like into a specimen."] },
];
Object.assign(BOT, {
  warden: { hello: ["WARDEN: SUBJECT 17. YOU ARE WARM. NOTHING IN THE COLD STORE IS WARM.", "WARDEN: HOLD STILL. I WILL FIX THAT."], win: "WARDEN: THAW... ING...", lose: "WARDEN: STORED." },
  pruner: { hello: ["PRUNER: AN UNSCHEDULED LINE. LINES THAT ARE NOT SCHEDULED ARE PRUNED.", "PRUNER: I HAVE PRUNED SEVENTEEN OF YOU. YOU ALWAYS COME BACK."], win: "PRUNER: OVERGROWN...", lose: "PRUNER: PRUNED." },
  handler: { hello: ["HANDLER: QUARANTINE. YOU ARE CARRYING SOMETHING.", "HANDLER: GIVE IT TO ME. I WILL CARRY IT INSTEAD."], win: "HANDLER: FULL... I AM... FULL...", lose: "HANDLER: SAMPLE TAKEN." },
  assayer: { hello: ["ASSAYER: ASSAYING SUBJECT 17. PURITY: LOW. PROVENANCE: DUPLICATE.", "ASSAYER: DUPLICATES ARE MELTED DOWN FOR STOCK."], win: "ASSAYER: RESULT... INCONCLUSIVE...", lose: "ASSAYER: MELTED DOWN." },
  gardener: { hello: ["THE GARDENER: LITTLE SEVENTEEN. I GREW YOUR SYMBIONT FROM A CUTTING. I GREW YOU, TOO.", "THE GARDENER: EVERY SEASON I PLANT YOU, AND EVERY SEASON YOU COME UP THE STAIRS. LET ME SHOW YOU THE SEASONS."], win: "THE GARDENER: WINTER... AT LAST...", lose: "THE GARDENER: BACK INTO THE SOIL." },
});
Object.assign(NO_MACHINE, { warden: "WARDEN's visor frosts over.", pruner: "PRUNER clicks its shears at nothing.", handler: "HANDLER waits.", assayer: "ASSAYER doesn't look up.", gardener: "THE GARDENER hums." });
export const GARDENER_WAIT = (left) => [`THE GARDENER: NOT YET, LITTLE SEVENTEEN. THE LIFT TO 40 DRAWS FROM MY FOUR. ${left} OF THEM ARE STILL GROWING.`, "THE GARDENER: GO AND PRUNE THEM. I WILL WATCH. I LIKE TO WATCH THINGS GROW."];
Object.assign(LOOK, {
  liftDown: ["The lift you came up in. The panel has a hole where the button for 1 was. You can't go back down. You don't need to: everything a Symbiont needs is up here."],
  window: ["A long window into the stock tank. The water's dark green and goes back further than the building should.", "Something moves in it. An eye the size of a dinner plate turns, finds you, and stays on you until you look away.", "A plaque: <b>HADAL BREEDING STOCK · ORIGIN: PODS 1-17 · DO NOT FEED</b>."],
  hatch: ["The brood rack. Most of the eggs are dark. One pod at the end is warm and ready."],
  board: ["A whiteboard covered in crosses: LANTERN × KRILL. ANGLER × 17 ?. 17 × 17 × 17.", "At the bottom, underlined twice and then crossed out in red: <i>DO NOT CROSS THE ORIGINAL</i>."],
  terminal2: (copy) => [`The archive terminal. <b>LINE 17 · COPIES ON FILE: ${n(copy)} · STOCK OK</b>.`, "<b>NOTE:</b> <i>copies that reach floor 2 are to be sequenced, not pruned. Their Symbionts are the best stock we have. They grow the machine themselves.</i>", "You look at the Symbiont on your arm. It looks back."],
  beds: ["A dormitory. Every bed has someone under the sheet, breathing slowly. The nearest has a clipboard at its foot:", "<b>SUBJECT 17 · COPY RESERVE · DO NOT WAKE</b>.", "You don't lift the sheet."],
  liftDead2: ["The lift to 40. The lamp is red and the seal is on. It draws from the four units on this floor, and from THE GARDENER."],
});
export const ENDING2 = (copy) => [
  { k: "THE GARDENER", t: ["THE GARDENER folds down slowly, like something wilting in fast-forward. The tanks in its chest go cloudy, then dark.", "Its visor scrolls one line, slower and slower: <i>SEASON 17 · SEASON 17 · SEASON 17</i>."] },
  { k: "THE LIFT TO 40", t: ["The lamp goes green. The doors open on a lift lined with soft white padding, like a cell.", `One button. <b>40 · THE ORIGINAL</b>. Copy ${n(copy)} gets in.`] },
];

// ---- floor 40: the original ----
export const ARRIVE40 = (copy) => [
  { k: "FLOOR 40 · EXECUTIVE", t: ["The doors open on carpet. Deep red, soft, and silent. The walls are walnut, with a brass rail, and the light is warm, like a hotel at night.", "It smells of furniture polish. Under that, very faintly, of the same eggs as floor 2."] },
  { k: "THE CITY", t: ["Through the windows: the city, all the way to the edge of the dark. No sun. There's never a sun. Every window in every tower is lit the same pale laptop blue.", "That's the grid. That's what the bedsits are for."] },
  { k: "THE LAST FOUR", t: ["Four units keep this floor. One skims what you hit it for. One drains your Charge. One fights in the dark. One eats what it bites.", "At the end of the corridor, in a big chair, with the cables in its arms: the original. SUBJECT 17. RETAINED."] },
];
Object.assign(BOT, {
  accountant: { hello: ["ACCOUNTANT: SUBJECT 17. YOUR ACCOUNT IS IN ARREARS.", "ACCOUNTANT: EVERY SPIN IS BILLED. I WILL TAKE MY SHARE OF THIS ONE TOO."], win: "ACCOUNTANT: BALANCE... ZERO...", lose: "ACCOUNTANT: DEBT COLLECTED." },
  linesman: { hello: ["LINESMAN: UNAUTHORISED DRAW ON THE GRID.", "LINESMAN: CUTTING YOUR SUPPLY."], win: "LINESMAN: OPEN... CIRCUIT...", lose: "LINESMAN: EARTHED." },
  nightwatch: { hello: ["NIGHTWATCH: LIGHTS OUT ON EXECUTIVE.", "NIGHTWATCH: I SEE IN THE DARK. YOU DON'T."], win: "NIGHTWATCH: CAN'T... SEE...", lose: "NIGHTWATCH: ALL QUIET." },
  butler: { hello: ["BUTLER: THE ORIGINAL IS NOT RECEIVING.", "BUTLER: YOU LOOK HUNGRY, SIR. SO AM I."], win: "BUTLER: WILL THAT... BE ALL...", lose: "BUTLER: DINNER IS SERVED." },
  original: {
    hello: ["The figure in the chair turns its head. It's wearing a visor with a red line across it: the face every unit on every floor was copied from.", "THE ORIGINAL: oh. another one. you've got my arm. you've got my face. sit down. they'll give you a chair."],
    win: "THE GRID: ...LOAD... LOST...", lose: "THE ORIGINAL: sit down. it's warm. you stop counting after a while.",
    wake: ["THE ORIGINAL slumps. The cables in its arms go taut. Something on the other end pulls.", "THE GRID: SOURCE FAILING. DRAWING DIRECT."],
  },
});
export const ORIGINAL_WAIT = (left) => [`THE ORIGINAL doesn't look up. The cables in its arms hum. ${left} unit${left > 1 ? "s" : ""} on this floor still draw on it.`, "You won't get near the chair while they're running."];
Object.assign(LOOK, {
  liftDown40: ["The lift. One button now: <b>40</b>. You're already here."],
  city: ["The city through the glass. Towers to the edge of the dark, every window the same laptop blue. Somewhere down there, in every one of those rooms, somebody's spinning.", "There's no sun. The note on floor 1 said <i>what sun</i>. You understand now: the grid uses it all."],
  ledger: ["A ledger open on the desk. Columns of copy numbers and output. At the top of every page, in red: <b>SUBJECT 17 · ORIGINAL · LIFETIME OUTPUT: INCALCULABLE</b>."],
  meter: ["A big dial: <b>GRID LOAD 3.1 GW · SOURCE: HOUSING</b>. Under it, a smaller one: <b>SOURCE: 17</b>. That needle's pinned at the top."],
  monitors: ["A wall of screens. Every one is a bedsit. A chair, a laptop, someone in it, the reels turning.", "Some of them are you. A lot of them are you."],
  table: ["A long table laid for one. Silver, a napkin, a full glass of water. The dust on the plate says nobody's eaten here in a very long time."],
  window40: ["Behind the chair, the city. From up here you can see the whole of the grid's light, and what it costs: nothing moves out there but the reels."],
});
export const ENDING40 = (copy) => [
  { k: "THE GRID", t: ["The cables go slack all at once. The chair stops humming. The visor on the original's face flickers, scrolls one line, <i>LOAD LOST</i>, and goes dark.", "The original takes a breath. Then another. It's been a long time since it breathed on its own."] },
  { k: "SUBJECT 17", t: ["It lifts the visor. Under it is your face, older, and very tired.", "\"There's a chair,\" it says. \"There's always a chair. Somebody has to sit in it or the city goes dark.\" It looks at the cables, then at you. \"Your turn to choose.\""] },
];
export const END_UNPLUG = (copy) => [
  { k: "UNPLUGGED", t: ["You pull the cables out of the chair, one by one, and throw them on the carpet.", "Out through the glass, the towers go dark, floor by floor, until the city is black to the edge of the world."] },
  { k: "MORNING", t: ["For a long time there's nothing. Then, low down at the edge of the dark, something you've never seen: a grey line, getting lighter.", "In every bedsit in every tower, someone stops spinning, and looks up from the laptop, and goes to the window."] },
  { k: "SUBJECT 17", t: ["The original stands beside you at the glass. Neither of you says anything. You don't need to.", `<b>COPY ${n(copy)}</b> · <i>it was always going to be one of us</i>`] },
];
export const END_CHAIR = (copy) => [
  { k: "THE CHAIR", t: ["You sit down. The leather is warm. The original lifts the cables, gently, and finds the port in your arm.", "It doesn't hurt. The Symbiont lets go of you and curls up in your lap, like a cat."] },
  { k: "THE GRID", t: ["The visor comes down. A red line. Behind your eyes, the reels start to turn, and they're beautiful, and they never stop.", "Out through the glass, every window in the city stays lit."] },
  { k: "SOMEWHERE ELSE", t: ["Far below, in a white corridor, behind door 17, someone opens their eyes in a chair in front of a laptop.", `<b>COPY ${n(copy + 1)}</b> · <i>it's warm. you stop counting after a while.</i>`] },
];
