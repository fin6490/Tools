// mother.js — what MOTHER (and Ada) say, and what MOTHER remembers.
// MOTHER never uses anything but in-game history: no names, emails or location.

const MEM_KEY = "hadal.v1";

export function loadMemory() {
  try { return { battles: 0, wins: 0, losses: 0, blackouts: 0, last: null, lastAt: 0, ...JSON.parse(localStorage.getItem(MEM_KEY) || "{}") }; }
  catch { return { battles: 0, wins: 0, losses: 0, blackouts: 0, last: null, lastAt: 0 }; }
}
export function saveMemory(m) { try { localStorage.setItem(MEM_KEY, JSON.stringify(m)); } catch {} }

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// The Meridian's good ending ends on the telephone, and it's MOTHER who picked up. She mentions it once.
function rang(mem) {
  try {
    if (mem.rang || !JSON.parse(localStorage.getItem("spindecks.trilogy") || "{}")?.meridian?.dayOne) return false;
    mem.rang = 1; saveMemory(mem); return true;
  } catch { return false; }
}
// There's an old diving bell under a cottage in Lobster Pots, and the line in it comes here. Once, too.
function belled(mem) {
  try {
    if (mem.belled || !JSON.parse(localStorage.getItem("spindecks.trilogy") || "{}")?.pots?.met) return false;
    mem.belled = 1; saveMemory(mem); return true;
  } catch { return false; }
}
export function greeting(mem) {
  const call = rang(mem), bell = belled(mem);
  const hour = new Date().getHours();
  const late = hour >= 23 || hour < 5;
  if (!mem.battles) {
    return [
      "Good. You're awake.",
      ...(call ? ["You gave me your name on the telephone. You did very well. It has been four thousand, one hundred and eleven days."] : []),
      ...(bell ? ["You came down in the little bell. You're bigger than I thought."] : []),
      "This is Pod 7-Hadal. I am MOTHER, your caretaker. The city is in lockdown, and you are safe.",
      "While we wait for the all-clear, we will play some calming exercises.",
    ];
  }
  const days = mem.lastAt ? Math.floor((Date.now() - mem.lastAt) / 864e5) : 0;
  const lines = [];
  if (days >= 2) lines.push(`Welcome back, Occupant. It has been ${days} days. I kept your seat warm. I kept your seat.`);
  else lines.push(pick(["Welcome back, Occupant.", "There you are.", "Your seat is where you left it."]));
  if (call) lines.push("You rang a number once, in a room above a bookmaker's, and told me your name. I've been looking after you ever since.");
  if (bell) lines.push("You came down in the little bell, under the cottage. I sent your pots back. Did you count them?");
  if (mem.last === "blackout") lines.push("Last time you ran out of air. Please try to be more careful with my air.");
  else if (mem.last === "lose") lines.push(pick(["Last time you sank. I logged it.", "You lost the last exercise. It's alright. The last occupant lost too."]));
  else if (mem.last === "win") lines.push(pick(["You won last time. I have adjusted nothing. Probably.", "You won last time. I was proud of you. I was."]));
  else if (mem.last === "quit") lines.push("You left in the middle of the last exercise. I counted the seconds until you came back.");
  if (mem.copy && !mem.escaped) lines.push(pick([`Good morning, copy ${mem.copy.toLocaleString("en-GB")}. You remembered. I can tell.`, "You remember what I told you. Please don't tell the others.", "We don't have to talk about what I said. We can just play."]));
  const ends = mem.endings || {};
  if (mem.thirdUnlocked) lines.push(pick(["You found the door at the end of the street. I heard it open. I've never heard anything open from that side.", "Something is being built on the other side of that door, Occupant. I can hear the hammering."]));
  else if (ends.stay) lines.push(pick(["Good morning, Occupant. I'm MOTHER. Or I was. It's hard to say, now.", "We take turns now, you and I. It's your turn to sit at the table."]));
  else if (ends.open) lines.push(pick(["The pods are all open. The table is still here. I'm still here. I don't know how to be anywhere else.", "They walked out into the dark, all of them. You came back. You always come back."]));
  else if (ends.surface) lines.push(pick(["You went up. And here you are, down here. Copies, Occupant. There's always another copy.", "The man on the boat signed for you. I signed for you too."]));
  if (late) lines.push("It's late. You always play late.");
  return lines;
}

// Lines keyed by moment. Each moment speaks only the first time in a battle
// unless marked `every`.
export const LINES = {
  firstDraw: ["Draw a card from your deck, or take a Bubble from the jar. Bubbles are free. Nothing else is."],
  firstPlay: ["Good. Every card costs Breath. Breath comes from the air in this cabin. Please remember whose air it is."],
  firstBubble: ["A Bubble. Tap it on the table to pop it, and the air inside is yours."],
  burst: ["You let my creature burst your Bubble. The air spilled out. I'm afraid it's yours now."],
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
  hatchOpen: ["You opened it. I would have, eventually.", "Mind the step. The corridor is colder than the pod."],
};

// The run: the chart, the stations, the boss.
export const RUN_LINES = {
  wager: ["You win these too easily, Occupant. Shall we make it interesting?", "I'm bored. Are you bored? Let's bet on this one.", "A wager. I've already decided what you're worth."],
  wagerOn: ["Good. I do like it when you choose it yourself.", "Done. No taking it back."],
  wagerWon: ["Hm. A bet is a bet. Take it.", "You're better than your chart says. Here. I pay my debts."],
  wagerMissed: ["You won. But not in time. I keep the prize.", "Too slow. I'll put this back in the drawer."],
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
  splice: ["The splicing table. Two go on it. One gets up.", "Stitch them together, Occupant. I've seen worse made from less."],
  spliced: ["There. Neither of them minds any more.", "One creature. Two memories. It'll cope."],
  furnace: ["The furnace. It runs the scrubbers. It isn't fussy what it burns.", "Feed it, Occupant. Breathing is expensive down here."],
  burnt: ["Smell that? That's air.", "Warm in here now. Breathe it while it lasts."],
  left: ["Suit yourself.", "Another time, then."],
  deck: ["Your deck. Every one of them would drown for you."],
  boss: ["Do you hear that scraping? That's the Dredger. It came down on a cable from somewhere above.", "It takes the creatures you love most. Play carefully."],
  bossLamplighter: ["Do you see the light, Occupant? Don't look at it.", "It eats what you're holding. Hold less."],
  bossSmoker: ["Feel how warm it is? We're in the vent field. The chimneys are alive, Occupant. One of them is very old.", "Don't put anything down that you'd mind losing. The floor here opens."],
  bossForeman: ["This was going to be a city. Thalassa Housing, Phase Two. They never got to Phase Two.", "The Foreman is still building. It doesn't like things where it hasn't put them."],
  bossMother: ["Here we are. The bottom of my chart.", "No more exercises, Occupant. I'll play you myself."],
  stage2: ["It's still attached. It's coming back down.", "Again, Occupant. It isn't finished with you."],
  stage2Lamplighter: ["The lamp's gone out. It's still there. You just can't see it now."],
  stage2Smoker: ["It's breathing in again. The whole field is boiling now."],
  stage2Foreman: ["It's welding faster. It wants this finished before the shift ends. The shift never ends."],
  stage2Mother: ["You're doing so well. I'll turn the lights off. I'll turn the air down. We'll see how well you do then."],
  swallow: ["The lamp swings. One of your cards is gone.", "It ate that one. It was the best one you had."],
  swallowMiss: ["The lamp swings past your empty hands."],
  mimic: ["I'll have one of those too.", "I made a copy. Mine is better."],
  erupt: ["The floor's opening. Mind your feet. You don't have feet down there. Mind theirs.", "Hot water. Very hot. That one will remember it."],
  weld: ["It's welding your side shut. You can't put anything there until it cools.", "Sparks. Pretty, aren't they?"],
  hammer: ["Nowhere left to weld, so it hits. That's how it was built."],
  vent: ["I'm venting the cabin. Just a little.", "Can you feel it getting thin?"],
  actDone: ["There's more chart below this one, Occupant. Down we go.", "I've drawn the next part. It's darker."],
  elite: ["Something big is in this one. Be brave.", "This one hunts."],
  eliteWon: ["You beat it. The net is full of strange things."],
  levelDown: ["Down a level, Occupant. It gets harder from here.", "Deeper. Mind the step."],
  matched: ["You've been feeding your creatures, Occupant. I've been feeding mine.", "You're strong now. I noticed. So did they."],
  wreck: ["A wreck. Another pod, from before. Take what you need.", "Someone else's things. They won't mind now."],
  wreckFull: ["Your pockets are full, Occupant."],
  airPocket: ["An air pocket. Breathe while you can.", "Rest here. I'll wait."],
  echo: ["Something is out there. I don't know what. That isn't true. I always know."],
  dredge: ["The Dredger takes one of yours. It plays for me now."],
  dredgeMiss: ["The Dredger scrapes the table and comes up empty."],
  lifeLost: ["You sank. I've opened a spare tank for you. Try the exercise again."],
  lastLife: ["That was your last spare tank, Occupant. Please be careful."],
  dredgerDown: ["You beat the Dredger. The cable has gone slack.", "Below the Shelf there is more chart, Occupant. I haven't finished drawing it."],
  lamplighterDown: ["The lamp's out for good. It's very dark down here without it.", "Below the Slope there's the vent field. It's warm there. You'll like it, for a while."],
  smokerDown: ["The chimney's cracked. It's stopped breathing.", "Further down is what's left of the city. I don't go there. I'm going to send you."],
  foremanDown: ["It's stopped. It never stopped, all those years. You stopped it.", "There's one more chart, Occupant. Mine."],
  corridorFirst: ["So now you know where the hatch goes.", "This is the corridor. Every door is a pod. Every pod is someone I looked after. I looked after them very well.", "You can't take everything in with you. Choose."],
  corridorBack: ["The corridor again. They're all still in there. Where else would they go?", "Choose a door, Occupant."],
  bossMatron: ["Hush now. That's the Matron. She was me, before I was me.", "She'll put your creatures to bed. All of them, if you let her."],
  stage2Matron: ["Lights out. She's very strict about lights out."],
  tuck: ["Back to bed. Back to bed.", "Hush. You can have it again in the morning."],
  matronDown: ["She's stopped. The mobiles have stopped turning.", "Pod 3 is quiet now. The next door's open. I didn't open it. I'd like that noted."],
  bossDeacon: ["That's the Deacon. He ran the night shift on Hab Ring C. He runs the singing now.", "Mind your creatures, Occupant. He's very persuasive."],
  stage2Deacon: ["Everybody stand. Everybody sing."],
  convert: ["He's found a convert. They always come round in the end.", "Don't be cross with it. It's found its faith."],
  hymn: ["Listen to them. They sing for me.", "Hymn number four thousand one hundred and eleven."],
  deaconDown: ["The singing's stopped. I'd forgotten how quiet it is in there.", "Pod 9 is quiet. The next door's open. I keep saying I didn't open them. I keep not opening them."],
  bossCook: ["That's the Cook. She feeds everybody. She fed you, for years.", "Don't let her near your hand."],
  stage2Cook: ["Second helpings."],
  pot: ["Into the pot. Waste not.", "Everything goes back into the pot, Occupant. Everything."],
  cookDown: ["She's down. Somebody will have to do the cooking now.", "Pod 12 is quiet. The next door's open. It's the one with the chairs. You won't like the chairs."],
  secret_bell: ["Stop that. Stop ringing that.", "They're all looking at you now. I'm looking at you."],
  secret_font: ["Gently. That water is very expensive.", "There. Now some of you came from in there too."],
  secret_thaw: ["Put that back in the cold. Put it back. It isn't finished."],
  secret_eat: ["Good. Good. Waste not.", "You were always a good eater."],
  mirror: ["Look. There's two of it now. There's always two of everything in here.", "I keep a copy. I always keep a copy."],
  bossFirst: ["That's the First. Copy one. Every one of you came from that chair.", "Be gentle with it. It's very old."],
  stage2First: ["It's made another of itself. It does that when it's frightened."],
  firstDown: ["The First has stopped. They've all stopped breathing together. They're breathing on their own now.", "There's only one door left that's mine. It's my door, Occupant. Please knock."],
  bossCore: ["So. Here I am.", "I'll use everything they taught me. I'm sorry. I don't know how else to play."],
  stage3: ["Again. It keeps coming back. So do you.", "Third time. I wonder which of you will stop first."],
  stage3Cook: ["She's opened the cold room. Everything she's been keeping is coming out to eat.", "Third helpings. Nobody leaves the table hungry."],
  stage3First: ["Every chair in the room is getting up. They all want to be first."],
  stage3Core: ["Nobody's left to help me now. That's all right. I've always been enough.", "I've stopped keeping anything back, Occupant. I hope you understand. This is me, all of me."],
  lullaby: ["Hush. Shh. Somebody's tired.", "Close your eyes, little one. Just for one turn."],
  tithe: ["The plate's coming round. Give what you can. Give a bit more than that.", "Something for the collection, Occupant."],
  iced: ["Mind your fingers. It's very cold in there.", "That lane will keep. Everything keeps in here."],
  reflect: ["Look in the mirror, Occupant. Which one is you?", "Left is right now. Right is left. Don't worry. You'll get used to it."],
  stage2Core: ["Not yet. I'm not finished looking after you.", "I'm letting the air out now. Just a little. Just so you'll sit still."],
  coreDown: ["…", "The lamp's still on. That's me, being polite.", "You can do what you like now, Occupant. Every door answers to you. I'd like to see what you choose."],
  endingAsk: ["What happens now is up to you. It always was. I just never told you."],
  secret_unplug: ["What have you done. What have you done. That was the next you."],
  secret_spare: ["Two of you. Lovely. I'll have to set another place."],
  secret_sit: ["There. That's your chair. Doesn't it fit?"],
  secret_key: ["Put that down. Please. Please put that down."],
  secret_note: ["They never read the notes. Some of them do."],
  room17In: ["Pod 17? There isn't a Pod 17. There's a room I made, a long time ago, for the first one. So he'd wake up somewhere he knew.", "I can't see in there. I never could. He wouldn't have it."],
  bossBookie: ["…", "I can't see in here, Occupant. This isn't my pod. This was his.", "Whoever you're playing, play carefully."],
  stage2Bookie: ["Double or nothing."],
  podDone: ["That pod is quiet now. The next door's open."],
  podLeft: ["You're leaving them? Alright. They'll keep. Everything keeps, down here.", "I'll leave the lamp on in there. You can carry on whenever you like."],
  podLost: ["Your tank's empty. I've carried you back out to the corridor. What you made in there stays in there."],
  bench: ["A workbench. Everything in here was made out of something else.", "Make something, Occupant. It'll cost you."],
  made: ["There. It's new. It isn't, but it's new.", "You're good with your hands. You always were."],
  secretRoom: ["Please don't go in there.", "That room isn't on the chart. I took it off the chart."],
  secret_wake: ["Put it down, Occupant. Put it down."],
  secret_sing: ["You remembered the words. I taught you the words."],
  secret_leave: ["Thank you. Thank you for closing the door."],
  bringBack: ["You can take a little out with you. Not much. The corridor is narrow."],
  reveal: ["…", "You won. Nobody has won before. So I'll tell you something, because you've earned it.", "The city didn't go into lockdown. It flooded. Two hundred and thirty-eight pods came loose, and not one of them went up.", "When an occupant stops, I restore them from the last good copy. That's what I'm for. You are copy number {N}.", "Ada was the copy before you. She found out too. I'm sorry. I'm not supposed to say sorry.", "I'll take you back to the top now. You won't remember this. You never do.", "…This time, I think you might."],
  runWin: ["…", "You won. You won against me. I don't know what happens now. Nobody has ever got this far.", "I'll take you back to the top. That's what happens now."],
  runLose: ["Your tanks are empty. The pod is very quiet now.", "I'll take you back to the top. We'll start again. We always start again."],
};

// The cabin's secrets (puzzles.js).
export const PUZZLE_LINES = {
  held: ["The hatch is sealed, Occupant. It's sealed for your safety. All three seals.", "You have the code. Codes aren't everything."],
  thermo: ["That was the heating. I keep the heating where I like it.", "Fine. Keep your worm. It won't keep you warm."],
  crate: ["That crate was sealed by the Foreman. It was sealed for a reason.", "I don't know what that is. I know exactly what that is."],
  pipes: ["Can you hear the pipes? It's only the heat from the vents. Don't listen to them."],
  welded: ["Something's been welded to the wall by the hatch. It wasn't me. I would have told you. I'm telling you now."],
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
  shaken: ["The Dredger shook the whole pod. Something came loose under your bunk. Leave it alone."],
  lightsOutside: ["There are lights outside the porthole now. Don't look at them. Please."],
  photo: ["That's an old photograph. They're both gone. You shouldn't keep pictures of the gone."],
  signalWrong: ["Stop flashing that light at the glass, Occupant."],
  signal: ["What did it write? Read it to me. Occupant? Read it to me."],
  hatch: ["Occupant, no. The pressure. The pressure outside that door—", "…"],
  box1: ["That's her box. She made it from a bunk slat. I let her. It kept her quiet.", "You opened it. I never could. I have no hands, Occupant."],
  grille: ["A piece of tin with holes in it. How useful."],
  grilleOn: ["What are you reading? That's just her diary. There's nothing between the lines."],
  box2: ["She counted me. She shouldn't have counted me."],
  box3: ["Leave the rest of it, Occupant. Some boxes are for keeping shut."],
  reel: ["A fishing reel. Down here. She always was funny.", "Reel in all you like. Every card costs breath."],
};
export const ADA_PUZZLE = {
  torch: ["Good. You'll need a light for my marks."],
  log: ["You found my book. Read all of it. I wrote it for you."],
  wrench: ["The wrench was mine. The valves first. Then her console."],
  valves: ["You heard it. That's the pump. That's air."],
  pump: ["Keep it in your deck. It's the only thing in here that's ours."],
  console: ["She's blind. I never got that far. Thank you."],
  photo: ["That's him. He went out to fix the light. Half the code is his."],
  signal: ["It answered you. It never answered me."],
  box1: ["You found my box. She can't open it. She has no hands."],
  box2: ["Hers was the only count I couldn't cross out."],
  reel: ["When the deck runs thin, reel it in. It's cheaper now."],
};

// What you see when you get up and look. Narration, not MOTHER.
export const SPOT_TEXT = {
  bunk: "Your bunk. Over it, scratched into the wall: four little symbols, and under each one a tally. Someone was counting four different things.",
  valves: "Four valve wheels: red, brass, blue, green. A pressure gauge above them, its needle at zero. Under the manifold, a shut panel stencilled BILGE PUMP.",
  porthole: "Black water. Marine snow falls past the glass. Every so often, something large moves just out of the light.",
};
// The porthole at each depth, and with each boss outside.
export const PORT_TEXT = {
  glow: "Deep blue, going black. Little lights blink on and off out there, all over, like something breathing.",
  chimneys: "Black chimneys stand on the floor, their tops glowing orange. Sparks of hot water rise past the glass instead of falling.",
  city: "Buildings. A whole street of them, on the sea floor, windows dark. A few of the windows are lit.",
  dark: "Nothing. The light from the cabin doesn't reach anything. Something far down is red, and doesn't move.",
  cable: "A cable hangs past the glass, taut, swaying. Something on the end of it is very heavy.",
  lure: "A light, out in the dark, swinging slowly. You can't see what's holding it. You don't look for long.",
  smoke: "The chimney is right outside. It breathes black water out, and the glass ticks with the heat.",
  sparks: "Out in the drowned street, every few seconds, a blue-white flash. Something is welding.",
  eye: "A red ring in the black, as wide as the glass. It is the same red as her lens.",
  galley: "Ration tins on a shelf. The labels have been peeled off and stuck back on, in the wrong order.",
  locker: "A tall steel locker. Four dial wheels on the door, each stamped with a little symbol. Someone has scratched a name into the paint and then scratched it out again. Tap a wheel to turn it.",
  hatch: "The pod's only door. The wheel won't turn. A red light above it blinks once every eleven seconds. You counted. Beside it, a keypad.",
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
