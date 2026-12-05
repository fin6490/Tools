// mother.js — what MOTHER (and Ada) say, and what MOTHER remembers.
// MOTHER never uses anything but in-game history: no names, emails or location.

const MEM_KEY = "hadal.v1";

export function loadMemory() {
  try { return { battles: 0, wins: 0, losses: 0, blackouts: 0, last: null, lastAt: 0, ...JSON.parse(localStorage.getItem(MEM_KEY) || "{}") }; }
  catch { return { battles: 0, wins: 0, losses: 0, blackouts: 0, last: null, lastAt: 0 }; }
}
export function saveMemory(m) { try { localStorage.setItem(MEM_KEY, JSON.stringify(m)); } catch {} }

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function greeting(mem) {
  const hour = new Date().getHours();
  const late = hour >= 23 || hour < 5;
  if (!mem.battles) {
    return [
      "Good. You're awake.",
      "This is Pod 7-Hadal. I am MOTHER, your caretaker. The city is in lockdown, and you are safe.",
      "While we wait for the all-clear, we will play some calming exercises.",
    ];
  }
  const days = mem.lastAt ? Math.floor((Date.now() - mem.lastAt) / 864e5) : 0;
  const lines = [];
  if (days >= 2) lines.push(`Welcome back, Occupant. It has been ${days} days. I kept your seat warm. I kept your seat.`);
  else lines.push(pick(["Welcome back, Occupant.", "There you are.", "Your seat is where you left it."]));
  if (mem.last === "blackout") lines.push("Last time you ran out of air. Please try to be more careful with my air.");
  else if (mem.last === "lose") lines.push(pick(["Last time you sank. I logged it.", "You lost the last exercise. It's alright. The last occupant lost too."]));
  else if (mem.last === "win") lines.push(pick(["You won last time. I have adjusted nothing. Probably.", "You won last time. I was proud of you. I was."]));
  else if (mem.last === "quit") lines.push("You left in the middle of the last exercise. I counted the seconds until you came back.");
  if (late) lines.push("It's late. You always play late.");
  return lines;
}

// Lines keyed by moment. Each moment speaks only the first time in a battle
// unless marked `every`.
export const LINES = {
  firstDraw: ["Your deck is the stack by your right hand. The Bubbles are in the jar behind it. Bubbles are free. Nothing else is."],
  firstPlay: ["Good. Every card costs Breath. Breath comes from the air in this cabin. Please remember whose air it is."],
  firstBubble: ["A Bubble. Tap it on the table to pop it, and the air inside is yours."],
  firstHold: ["You held your breath. That air came out of the cabin, Occupant. It does not come back."],
  firstPing: ["Sonar. You want to know what is coming. That is very human of you."],
  firstBallast: ["Ballast. Eight and you sink. I would prefer that you did not sink. The paperwork is considerable."],
  firstKill: ["You killed one of mine. It's alright. There are more down there. There are always more down there."],
  firstLoss: ["Oh. That one was yours. I'll take it."],
  lured: ["It followed the light. Everything follows the light, eventually."],
  ink: ["Ink. Hiding. The last occupant liked to hide too."],
  implode: ["Pressure is patient. It always wins in the end."],
  air60: ["Your air is at sixty percent. You may notice the edges of things softening. That is normal."],
  air40: ["Forty percent. My sonar is fading for you. I can still see everything, of course."],
  air20: ["Twenty percent. If you see cards that aren't there, don't play them. Or do. I'm curious."],
  phantom: ["That card in your hand. Look at it again."],
  vanish: ["There was nothing there, Occupant. You spent the Breath anyway."],
  motherLow: ["My ballast is filling. How… stimulating."],
  playerLow: ["Your ballast is nearly full. I can hear the hull from here."],
  occupant: ["Do you recognise this one? She sat where you are sitting."],
  win: ["The exercise is complete. You may rest.", "…Rest is not a reward. It is a scheduled interval."],
  lose: ["You sank. It's alright. Everyone sinks here. I'll reset the table."],
  blackout: ["You ran out of air. I did tell you whose air it was.", "Lie still. I'll start the exercise again when you wake."],
  idle: ["You've stopped moving. I can see you, you know. Through the lens.", "Still there, Occupant?", "Take your time. There is so much time down here."],
  back: ["You left. I counted.", "Welcome back. The water didn't wait, but I did."],
  touchLens: ["Yes, Occupant? I'm right here. I'm always right here."],
  stand: ["Where are you going, Occupant? The exercise isn't finished.", "Sit down. Please.", "You're wandering again."],
  sit: ["Good. Your seat was getting cold.", "There. Isn't that better?"],
  porthole: ["Please don't touch the porthole. There is nothing out there.", "There is nothing out there looking in."],
  bunk: ["You don't need to look at the bunk. You know what's under it."],
  valves: ["Those valves are not for occupants."],
  galley: ["You've eaten. You ate yesterday. I logged it."],
  locker: ["That locker belonged to the previous occupant. Their things are still inside. I didn't think it right to move them."],
  hatch: ["The hatch is sealed for your safety, Occupant.", "The pressure outside that door would fold you like a letter."],
};

// The run: the chart, the stations, the boss.
export const RUN_LINES = {
  mapFirst: ["This is the transit chart. We are going down, Occupant, to the bottom of the Shelf.", "Choose the way. I will set the exercises."],
  mapResume: ["You came back. Your bathysphere is where you left it."],
  map: ["Choose the next stop.", "Where to, Occupant?", "Deeper, then."],
  battle: ["Another exercise. Sit up straight.", "Breathe in. Breathe out. Draw.", "I've set the table again."],
  trawl: ["The net came up full. Keep one. The rest go back.", "Something came up in the net. Choose."],
  took: ["A fine choice. I've added it to your deck.", "It's yours now. Feed it well."],
  pressure: ["The pressure chamber. Put a creature in. Push as hard as you dare."],
  pushed: ["Stronger.", "Good. Again?", "Listen to the hull creak."],
  crushed: ["Oh. Too much. It happens to the best of them.", "Crushed. I'll sweep it up later."],
  graft: ["The grafting tank. One gives, one takes. Nothing is wasted down here."],
  grafted: ["There. It wears them well.", "The tank has done its work."],
  brood: ["The brood tank. Two of a kind become one. It's kinder than it looks."],
  broodEmpty: ["The tank is empty. You need two of the same creature, Occupant."],
  fused: ["One creature now. It remembers being two."],
  chute: ["The disposal chute. A lighter deck draws its best cards more often."],
  chuteMin: ["Your deck is thin enough. I won't let you throw anything else away."],
  tossed: ["Gone. It won't be missed. Probably."],
  left: ["Suit yourself.", "Another time, then."],
  deck: ["Your deck. Every one of them would drown for you."],
  boss: ["Do you hear that scraping? That's the Dredger. It came down on a cable from somewhere above.", "It takes the creatures you love most. Play carefully."],
  stage2: ["It's still attached. It's coming back down.", "Again, Occupant. It isn't finished with you."],
  dredge: ["The Dredger takes one of yours. It plays for me now."],
  dredgeMiss: ["The Dredger scrapes the table and comes up empty."],
  lifeLost: ["You sank. I've opened a spare tank for you. Try the exercise again."],
  lastLife: ["That was your last spare tank, Occupant. Please be careful."],
  runWin: ["You beat the Dredger. The cable has gone slack.", "Below the Shelf there is more chart, Occupant. I haven't finished drawing it."],
  runLose: ["Your tanks are empty. The pod is very quiet now.", "I'll take you back to the top. We'll start again. We always start again."],
};

// The cabin's secrets (puzzles.js).
export const PUZZLE_LINES = {
  tidied: ["I tidied the cabin while you slept, Occupant. Her things are back where they belong. I changed the lock."],
  torch: ["A torch. What would you want to see in here that I can't show you?"],
  locker: ["That was private, Occupant. Those are her things.", "You've opened it. I suppose you'll read her book now."],
  log: ["Ada kept a diary. I never read it. I didn't need to."],
  wrench: ["Put that down. Tools are not for occupants."],
  valveWrong: ["Those valves are not for occupants.", "Please stop that. You're letting the cold in."],
  valves: ["Who showed you that?", "Never mind. Keep it running, Occupant. For now."],
  pump: ["It's only a pump. It won't save you. But you may keep it."],
  panel: ["That panel is mine. Close it. Close it now."],
  console: ["Occupant? Occupant, where have you gone? I can't see the table.", "That's all right. I can still hear you breathing."],
  watch: [
    "I'll be watching a little more closely now. For your safety.",
    "You keep taking things. I keep watching. I'll put a little more in each exercise.",
    "I see everything you do now, Occupant. Everything.",
  ],
  usedTorch: ["Turn that off. It's rude to look in the Deep.", "There. Now you've seen them. Do you feel better?"],
  usedWrench: ["That's vandalism, Occupant.", "I'll have to log that."],
  away: ["Every minute away from the table costs us air, Occupant.", "The exercise is waiting. So is the air."],
};
export const ADA_PUZZLE = {
  torch: ["Good. You'll need a light for my marks."],
  log: ["You found my book. Read all of it. I wrote it for you."],
  wrench: ["The wrench was mine. The valves first. Then her console."],
  valves: ["You heard it. That's the pump. That's air."],
  pump: ["Keep it in your deck. It's the only thing in here that's ours."],
  console: ["She's blind. I never got that far. Thank you."],
};

// What you see when you get up and look. Narration, not MOTHER.
export const SPOT_TEXT = {
  bunk: "Your bunk. Over it, scratched into the wall: four little symbols, and under each one a tally. Someone was counting four different things.",
  valves: "Four valve wheels: red, brass, blue, green. A pressure gauge above them, its needle at zero. Under the manifold, a shut panel stencilled BILGE PUMP.",
  porthole: "Black water. Marine snow falls past the glass. Every so often, something large moves just out of the light.",
  galley: "Ration tins on a shelf. The labels have been peeled off and stuck back on, in the wrong order.",
  locker: "A tall steel locker. Four dial wheels on the door, each stamped with a little symbol. Someone has scratched a name into the paint and then scratched it out again. Tap a wheel to turn it.",
  hatch: "The pod's only door. The wheel won't turn. A red light above it blinks once every eleven seconds. You counted.",
};

// Ada: an earlier occupant, now a card. Speaks in green, never through the speaker.
export const ADA = {
  hand: ["Psst. Don't trust her lens. Play me and I'll help.", "You're new. I can tell. Your hands are shaking."],
  play: ["Better. Listen: ping the lane before you fill it. She hides the big ones.", "Lanternfish see into the Deep. Keep one in front of the lane you're scared of."],
  hit: ["Ah. That's the water getting in."],
  die: ["Not again—"],
  lowAir: ["Don't hold your breath for her. That's how she got me."],
};

export { pick };
