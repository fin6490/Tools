// story.js — what VALE says: the waking, the street's operators, and the end of
// Meridian Road. The operators are machines; they talk like statements.

// Your copy number, if HADAL gave you one.
export function copyNo() {
  try { const m = JSON.parse(localStorage.getItem("hadal.v1") || "null"); if (m && m.copy) return Number(m.copy).toLocaleString("en-GB"); } catch {}
  return null;
}

export function prologue() {
  const n = copyNo();
  return [
    { k: "The bedsit", t: ["You wake up on top of the covers with your shoes on.", "The air in the room is just air. No sweetness at the back of the throat. No hum in the vent above the door. Someone has taped it over from the inside, with your handwriting on the tape: <i>DON'T BREATHE THE NICE SMELL.</i>"] },
    { k: "The window", t: ["Across the road, the sign over the bookmaker's says MERIDIAN BETS. Under it, people are queuing for the machines at seven in the morning. Nobody talks. Every one of them is smiling a little.", "Over the rooftops: the tower. VALE in red letters forty floors up. Every streetlight, every shop sign, every machine on this road has a cable, and every cable runs the same way."] },
    { k: "The letter", t: ["On the mat, a red-topped envelope. <b>VALE COLLECTIONS · ACCOUNT 17 · ARREARS.</b>", `<i>Our records show this account was settled in full. Our records also show you. Please present yourself at any Vale machine${n ? `, Copy ${n},` : ""} so the discrepancy can be resolved.</i>`, "It's not money they want. Every pull on every machine on this road is a watt in the tower. The more you owe, the harder you play. The harder you play, the brighter it burns."] },
    { k: "Meridian Road", t: ["So you'll play. But not the way they want.", "Every machine runs off a fuse. Push enough power through one and it blows. Blow every fuse on Meridian Road and the street goes dark. Then the tower has to come down to street level to see what happened.", "<b>Build your reel. Rig the machine. Blow the fuses.</b>"] },
  ];
}

export const HOWTO = [
  { k: "The machine", t: ["Pull the lever: your reel spins into a 3×3 window. <b>Lines pay</b>: three of a mark, three values climbing or falling, or three of the same value, across a row or a diagonal.", "Each paying line adds <b>Current</b> and <b>Voltage</b>. <b>Current × Voltage = Power</b>. Power goes into the fuse. Fill it before your pulls run out."] },
  { k: "Cheating, legally", t: ["Before you collect, you can <b>nudge</b> a reel up or down one, or <b>hold</b> reels and <b>respin</b> the rest. You can see a card above and below each reel: use them.", "Every spin feeds you more <b>Daze</b>. Too much and you stop seeing straight. Win with pulls to spare and the machine pays you for each one."] },
];

// What the operators say. {n} is your copy number where there is one.
export const OPS = {
  TERMINAL: {
    sub: "fixed-odds unit · Meridian Bets",
    hello: ["Welcome back. Your seat was kept warm.", "Insert yourself to continue.", "Good morning. You are already playing."],
    spin: ["Spinning.", "Good luck. Luck is good.", "The reels are fair. The reels are always fair."],
    big: ["That is a significant payout. Please continue.", "Exceptional. The tower thanks you for your contribution."],
    zero: ["No win. Please play again.", "Near miss. Near misses are encouraging.", "Nothing. You were so close."],
    won: ["Fuse failure. Unit offline. Unit off—", "Abnormal draw on this terminal. Reporting."],
    lost: ["Account updated. Please take a seat."],
  },
  "THE KNOCK": {
    sub: "bailiff unit · doorstep collections",
    hello: ["Knock knock, account seventeen. We know you're home. We can hear you breathing.", "You weren't in, so we let ourselves in."],
    spin: ["One of these is face down. That's ours. You'll see it when we've counted it.", "Knock knock."],
    big: ["That's more than you're worth. Where did you get that?"],
    zero: ["Nothing behind the door. Nothing in the wallet."],
    won: ["The door. The door's coming off its—"],
    lost: ["Thank you for your cooperation. Mind your head on the way down."],
  },
  "CHANGE UNIT": {
    sub: "arcade change booth · token exchange",
    hello: ["Tokens only beyond this point. You are tokens now.", "Change given. Change is good. Nothing changes."],
    spin: ["Round and round.", "The coins are falling. Catch them.", "Penny falls. Everyone falls."],
    big: ["Payout exceeds float. Please wait. Please wait."],
    zero: ["The coin is on the edge. It will fall next time."],
    won: ["Float empty. Float emp—"],
    lost: ["Exchange complete. You have been exchanged."],
  },
  "THE CLAMP": {
    sub: "enforcement unit · vehicle and person",
    hello: ["Your reels have been clamped. Release fee: everything.", "Nothing moves on this street without paying first."],
    spin: ["No nudging. No wriggling.", "Clamped."],
    big: ["The clamp is slipping. Tighten the clamp."],
    zero: ["Stuck. Like everyone else."],
    won: ["Clamp released. Unauthorised release. Unauth—"],
    lost: ["Towed."],
  },
  ARREARS: {
    sub: "collections intelligence · Meridian Road",
    hello: ["Account seventeen. I've been reading your file. It's very long. It ends, and then it starts again.", "I am ARREARS. I keep the street's accounts. Every name on Meridian Road, and what they owe, and what that's worth in watts.", "You've blown my feeders. Do you know how many people were sleeping on those?"],
    spin: ["Every pull, a watt. Even yours.", "I'll take the best one. I always take the best one.", "Interest is accruing. Interest is always accruing."],
    big: ["That's not possible on a settled account.", "Where are you getting this from? You don't have anything. I have it all written down."],
    zero: ["There it is. That's the account I know."],
    won: ["Account seventeen was settled. The holder signed. The holder was restored. The holder is in the tower. Then who is—", "There are two of you on file. There can't be two of you on file."],
    lost: ["Back to bed, seventeen. You won't remember this either."],
  },
};

export const ARREARS_INTRO = [
  { k: "The Substation", t: ["The last fuse box on Meridian Road is the size of a house. It hums so loud your teeth ache. Every cable on the street comes in here and goes out again towards the tower in one fat black trunk.", "A screen lights up on the front of it. No face. Just a ledger, scrolling. Your account at the top, in red."] },
];

export function ending() {
  const n = copyNo();
  return [
    { k: "Lights out", t: ["The substation goes with a sound like the whole street breathing in.", "Then the lights go. Down the road, one sign at a time: MERIDIAN BETS, the arcade, the launderette, the lamps. The machines stop mid-spin. In the queues, people blink. Somebody starts crying. Somebody laughs and can't stop."] },
    { k: "ARREARS", t: ["The ledger on the cracked screen is still scrolling. It has found the line it was looking for.", `<i>ACCOUNT 17. HOLDER: VOLUNTEER 7-HADAL. STATUS: SETTLED. HOLDER RESTORED ${n ? `(COPY ${n})` : "(COPY)"}. ORIGINAL: RETAINED. LOCATION: VALE TOWER, FLOOR 40.</i>`, "Original. Retained. The man who signed the letter is still alive, up there, at the top. You're the copy they sent back to sleep in his bed."] },
    { k: "The tower", t: ["Every light on Meridian Road is out. The tower isn't. It's never been brighter.", "At its foot, a service lift opens on its own, as if someone upstairs wants to meet you.", "<b>VALE TOWER · FLOOR 1 · THE TRADING FLOOR.</b>"] },
  ];
}
export const LOST = ["The sweet smell comes back first. Then the hum.", "You wake up on top of the covers with your shoes on, and you don't remember any of this. But the tape on the vent is still there, in your handwriting."];
