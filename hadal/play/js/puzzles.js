// puzzles.js — the cabin keeps Ada's secrets. Five puzzles, and each one's
// reward opens the next:
//   1. galley: six ration tins, labels stuck back on in the wrong order.
//      Put them in day order and the counter drawer opens: the TORCH.
//   2. bunk: in torchlight, symbols scratched over the bed, each with a
//      tally. Crossed-out groups didn't count; one symbol is not on the lock.
//   3. locker: four wheels stamped with those symbols. Inside: Ada's logbook
//      and a WRENCH.
//   4. valve wall: too stiff by hand. With the wrench, turn them in the order
//      the logbook describes (only by things you can see in the cabin).
//      The pump starts: the BILGE PUMP card.
//   5. MOTHER's console: unbolt the panel with the wrench; nine lights, each
//      switch flips its neighbours too. All dark and her lens is blind:
//      she stops watching you, and every run starts with a spare tank more.
// Each thing you take makes MOTHER watch you more closely (her waves grow),
// until you blind her. Torch and wrench also go to the table: once per exercise.
// Deeper still: Ada's puzzle box at the foot of the bunk (section 11), three locks
// deep, which needs the torch, her logbook and her tallies to open.
// Progress lives in MOTHER's memory (localStorage) under "cabin3".
/* global THREE */
import { W, tween, ease, lerp, skinned as skin } from "./world.js?v=n0r";
import { fine } from "./font.js?v=n0r";
import { paintCard, newCardCanvas, toTex } from "./tex.js?v=n0r";
import { CARDS } from "./cards.js?v=n0r";
import { rng } from "./engine.js?v=n0r";
// the modelled piece called `name` (hadal/art/bits.py) takes the place of these plain shapes
const skinned = (name, obj, o = {}) => skin(name, obj, { pack: "bits", ...o });

// ---- the answers ----
// Every save gets its own answers (seeded once, kept in MOTHER's memory), so a
// fresh cabin is a fresh set of puzzles.
const TINS = [ // label, its day
  ["DAY 3", 3], ["DAY NINE", 9], ["DAY 12", 12], ["DAY 4×4", 16], ["DAY XX", 20], ["DAY 30−4", 26],
];
export const VALVE_NAMES = ["red", "brass", "blue", "green"];
// what in the cabin is each valve's colour (the logbook only speaks of these)
const VALVE_CLUE = ["the colour of the light over the hatch that never stops blinking", "the colour of her eye", "the colour the porthole throws on the wall", "the colour most of her little lights are"];
let TIN_START, WALL, SYMS, LOCK_CODE, VALVE_ORDER, LIGHTS_START, HATCH, SIGNAL, LOG_PAGES, KNOCK, BOLTS, BOX, SHADOW, SHADOW_AT, GRILLE;
const NUM = ["ZERO", "ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"];
const ORD = ["First", "Then", "Then", "Last"];
function seedAnswers(seed) {
  const r = rng(seed);
  const shuf = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  do TIN_START = shuf([0, 1, 2, 3, 4, 5]); while (TIN_START.filter((k, i) => k === i).length > 1);
  SYMS = shuf(["circle", "square", "triangle", "diamond"]);
  LOCK_CODE = SYMS.map(() => 1 + Math.floor(r() * 9));
  // a tally for a digit: fives, the rest, and sometimes a group crossed out
  const tally = (d) => {
    const g = [];
    for (let k = 0; k < Math.floor(d / 5); k++) g.push([5]);
    if (d % 5) g.push([d % 5]);
    if (r() < 0.6 || g.length < 2) g.push([r() < 0.5 ? 5 : 2 + Math.floor(r() * 3), true]);
    return shuf(g).slice(0, 4);
  };
  WALL = shuf([...SYMS.map((n, i) => [n, tally(LOCK_CODE[i])]), ["eye", tally(1 + Math.floor(r() * 9))]]);
  VALVE_ORDER = shuf([0, 1, 2, 3]);
  // lights-out: four presses away from dark
  let l;
  do { l = Array(9).fill(0); for (const i of shuf([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 4)) press(l, i); } while (l.every((v) => !v));
  LIGHTS_START = l;
  HATCH = [0, 0, 0, 0].map(() => Math.floor(r() * 10));
  SIGNAL = [3, 4, 5].map((n) => Array.from({ length: n }, () => Math.floor(r() * 4)));
  LOG_PAGES = [
    { day: "Day 1", text: "Assigned to Pod 7-Hadal after the evacuation. The caretaker unit calls herself MOTHER. She says the all-clear will come soon, and that until then we will play some calming exercises. She is very kind." },
    { day: "Day 40", text: "I'm good at the exercises. MOTHER says if I win enough of them, we go up. I keep my tallies over the bunk, one sign for each thing I count. When she resets something, I cross the marks out. Crossed marks don't count. The eye is hers. I count it, but it isn't mine." },
    { day: "Day 212", text: "We don't go up. Every time I win, she draws more chart. I asked her where the other pods are. She played a card instead of answering." },
    { day: "Day 390", text: "The air goes thin at night. She vents the bilge to save power and the scrubbers stop. The pump is behind the valve wall, and I've watched her open it through her blind spot. Same order every night. " + VALVE_ORDER.map((v, i) => `${ORD[i]}, ${VALVE_CLUE[v]}.`).join(" ") },
    { day: "Day 391", text: "The valves are too stiff for hands. I used the wrench from the galley kit. I breathed all night. She noticed. She didn't say anything, but she watches me now, and her exercises have more in them." },
    { day: "Day 402", text: "Her console has a service panel, four bolts. Inside, nine little lights. Each switch flips itself and the ones beside it, up, down, left and right, not corners. Get them all dark and her lens goes blind for good. I nearly had it." },
    { day: "Day 455", text: "The door by the hatch has a keypad. It only listens when she isn't looking. I found the code, and I split it in two so she can't take it from me. Half is with him, in the photograph, under my mattress. Half is outside, with the thing that answers the light." },
    { day: "Day 4??", text: "I've put this book and the wrench in the locker and set the lock to my tallies. Whoever sleeps in my bunk next: you'll need a light to read them. Don't hold your breath for her. — Ada" },
  ];
  // the deeper secrets, drawn last so the older answers stay the same
  KNOCK = [0, 0, 0].map(() => 1 + Math.floor(r() * 6));
  BOLTS = [0, 0, 0, 0].map(() => Math.floor(r() * 4));
  // Ada's puzzle box, drawn after everything older.
  // Inner lid: the first wheel is stamped with an eye (her eye's tally, the
  // one that "isn't mine"); the grille's holes spell THEN and the other two.
  const eye = WALL.find(([n]) => n === "eye")[1].reduce((t, [n, crossed]) => t + (crossed ? 0 : n), 0);
  // the torch through the box's pierced floor throws 1, 2 and 3 spots on three of the wall's symbols
  SHADOW_AT = shuf([0, 1, 2, 3, 4]).slice(0, 3);
  SHADOW = SHADOW_AT.map((i) => WALL[i][0]);
  const opts = [];
  for (let p = 1; p < LOG_PAGES.length; p++) for (let a = 1; a < 10; a++) for (let b = 0; b < 10; b++) {
    const idx = holes(LOG_PAGES[p].text.toUpperCase(), `THEN${NUM[a]}${NUM[b]}`);
    if (idx) opts.push({ page: p, idx, a, b });
  }
  GRILLE = opts[Math.floor(r() * opts.length)];
  BOX = [eye % 10, GRILLE.a, GRILLE.b];
}
// A Cardan grille: holes over one logbook page spell the message, spread down
// the page. The holes stay put, so over any other page they show nonsense.
function holes(t, msg) {
  const idx = [];
  let at = 0;
  for (let j = 0; j < msg.length; j++) {
    let k = t.indexOf(msg[j], Math.max(at, Math.floor((j * t.length) / msg.length)));
    if (k < 0) k = t.indexOf(msg[j], at);
    if (k < 0) return null;
    idx.push(k); at = k + 1;
  }
  return idx;
}
const escC = (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] || c);
// The page as it looks with the grille laid over it.
export function grilleView(page) {
  const t = LOG_PAGES[page]?.text || "", holes = new Set(GRILLE.idx);
  let out = "", run = "";
  for (let i = 0; i < t.length; i++) {
    if (holes.has(i)) { if (run) out += `<span class="cov">${run}</span>`; run = ""; out += `<b class="hole">${escC(t[i])}</b>`; }
    else run += escC(t[i]);
  }
  if (run) out += `<span class="cov">${run}</span>`;
  return out;
}
function press(l, i) {
  const r = Math.floor(i / 3), c = i % 3;
  for (const [rr, cc] of [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (rr >= 0 && rr < 3 && cc >= 0 && cc < 3) l[rr * 3 + cc] ^= 1;
}
export const logPages = () => LOG_PAGES;
// Papers found deeper down. Each is read like Ada's book.
export const DOCS = {
  brochure: { kicker: "THALASSA HOUSING · A HOME BENEATH THE WAVES", pages: [
    { day: "Welcome home", text: "Thalassa Housing is proud to offer the world's first homes on the sea floor. Phase One: two hundred and forty residences in the warm water of the vent field, heated for free, forever, by the earth itself." },
    { day: "Your safety", text: "Every home has its own evacuation pod, and a caretaker unit, MOTHER, to keep you calm and comfortable in any emergency, for as long as it takes. Our caretakers have been tested in over ten thousand simulated emergencies." },
    { day: "Who we are", text: "Thalassa Housing is a Vale Holdings company. Financing arranged through the Meridian Casino Resort. \"The future is down here.\" (Augustin Vale, founder)" },
    { day: "On the back, in pencil", text: "Ten thousand simulated emergencies. I think I know who the simulations were. — A." },
  ] },
  boxnote: { kicker: "FOLDED INTO ADA'S BOX", pages: [
    { day: "Inside the drawer", text: "If you're reading this, you count the way I do. Good. I made this box out of a bunk slat and a pan lid and the bottom of a ration tin. It's the one thing in here she can't open. She has no hands, and she never thinks to count her own eye." },
    { day: "On the back", text: "The reel was his. He used to fish off the ladder outside the hatch, before the seawall went, and bring the line in hand over hand, laughing at me. When the deck runs thin and you need one more card, reel it in. Don't hold your breath for her. Spend it. — A." },
  ] },
  papers: { kicker: "VALE HOLDINGS · CONFIDENTIAL", pages: [
    { day: "Phase One: incident", text: "Seawall failure, Block C. 238 of 240 evacuation pods sealed and detached as designed. No pods surfaced. Recommendation: do not recover. The cost of recovery exceeds the value of the asset." },
    { day: "Caretaker continuity", text: "MOTHER units will keep occupants engaged until their reactors expire (est. 400 years). Where an occupant expires, units are authorised to restore them from the most recent backup, so that engagement figures reported to the insurer are maintained." },
    { day: "Phase Two", text: "Proceed with Phase Two at the city site. Foreman rigs to remain active. Marketing to stress our safety record: not one complaint has been received from any Phase One occupant." },
    { day: "Clipped to the last page", text: "A gold Meridian dollar coin, and a note: \"Paid in full. The settlement to be handed over in person, Room 1717, the Meridian. — A.V.\"" },
  ] },
};

const P = { mem: null, cb: {}, lockDigits: [0, 0, 0, 0], valveSeq: [], busy: false, tinAt: [], tinSel: -1, lights: [], slide: [], keyed: [], sig: { round: 0, at: 0, showing: false } };

function mat(o) { return new THREE.MeshLambertMaterial(o); }
function pickable(m, data) { m.userData = data; W.pickables.push(m); return m; }
function canvas(w, h) { return fine(w, h); }
function nearest(t) { t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; return t; }

// a crude scratched symbol, as a fingernail would make it
function sym(g, name, x, y, s, col) {
  g.strokeStyle = col; g.lineWidth = Math.max(1, s / 6); g.lineCap = "round"; g.beginPath();
  if (name === "circle") g.arc(x, y, s / 2, 0, Math.PI * 2);
  if (name === "square") g.rect(x - s / 2, y - s / 2, s, s);
  if (name === "triangle") { g.moveTo(x, y - s / 2); g.lineTo(x + s / 2, y + s / 2); g.lineTo(x - s / 2, y + s / 2); g.closePath(); }
  if (name === "diamond") { g.moveTo(x, y - s / 2); g.lineTo(x + s / 2, y); g.lineTo(x, y + s / 2); g.lineTo(x - s / 2, y); g.closePath(); }
  if (name === "eye") { g.ellipse(x, y, s / 2, s / 4, 0, 0, Math.PI * 2); g.moveTo(x + s / 8, y); g.arc(x, y, s / 8, 0, Math.PI * 2); }
  g.stroke();
}

export function initPuzzles(mem, cb) {
  P.mem = mem; P.cb = cb;
  // An older cabin (from before the deeper chart) is tidied away: everything
  // goes back where it was, and the answers change.
  P.fresh = !mem.cabin3 && !!(mem.cabin || mem.puzzle);
  delete mem.cabin; delete mem.puzzle;
  mem.cabin3 ||= { seed: (Math.random() * 2147483646 | 0) + 1 };
  cb.save();
  seedAnswers(mem.cabin3.seed);
  P.tinAt = [...TIN_START]; P.lights = [...LIGHTS_START];
  buildTins();
  buildTally();
  buildLock();
  buildValveParts();
  buildConsole();
  buildPhoto();
  buildSignal();
  buildKeypad();
  buildThermo();
  buildCrate();
  buildSeals();
  buildBox();
  restore();
}
const done = (k) => !!P.mem.cabin3[k];
function mark(k) { P.mem.cabin3[k] = true; P.cb.save(); paintSeals(); }
const beaten = (boss) => !!P.mem.bosses?.[boss];
// Cards the cabin has given up to the trawl.
export function unlockedCards() { return [done("photo") && "diver", done("signal") && "visitor", done("thermo") && "pompeii", done("crate") && "rigger"].filter(Boolean); }
export const escaped = () => done("hatch");
export const tidied = () => P.fresh;
export const has = (k) => done(k);
// How closely MOTHER watches you: one for each thing you've taken from her, until you blind her.
export function watchLevel() { return done("console") ? 0 : ["torch", "wrench", "pump"].filter(done).length; }
export function tools() { return { torch: done("torch"), wrench: done("wrench") }; }
export function extraTanks() { return done("console") ? 1 : 0; }
export function hasPump() { return done("pump"); }
// Ada's reel, from the bottom of her box: reeling in a card costs one Breath less.
export function reelDiscount() { return done("reel") ? 1 : 0; }

// ---------- 1. the galley tins ----------
function tinLabel(text, sel) {
  const c = canvas(64, 48), g = c.getContext("2d");
  g.fillStyle = sel ? "#e9d48a" : "#cdbf98"; g.fillRect(0, 0, 64, 48);
  g.fillStyle = "#8a2a20"; g.fillRect(0, 0, 64, 9); g.fillRect(0, 39, 64, 9);
  g.fillStyle = "#efe6cc"; g.font = `600 7px "Zilla Slab", Georgia, serif`; g.textAlign = "center"; g.fillText("RATION", 32, 7);
  g.fillStyle = "#1b1a16"; g.font = `600 10px "Zilla Slab", Georgia, serif`; g.fillText(text, 32, 28);
  g.fillStyle = "rgba(60,40,20,.35)"; g.fillRect(3, 12, 2, 24); g.fillRect(58, 14, 3, 20); // torn, re-stuck edges
  return c;
}
const TIN_X = (i) => 1.3 + (2.5 - i) * 0.15;  // place 0 is on the left as you face the galley
function buildTins() {
  P.tins = [];
  const cols = [0x8a6a3a, 0x6a7a5a, 0x9a4a3a, 0x5a6a7a, 0x8a8a6a, 0x6a5a4a];
  TINS.forEach(([text], k) => {
    const g = new THREE.Group();
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 32), mat({ color: cols[k] }));
    const tex = nearest(new THREE.CanvasTexture(tinLabel(text)));
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.0557, 0.0557, 0.08, 20, 1, true, Math.PI - 0.9, 1.8), new THREE.MeshLambertMaterial({ map: tex }));   // the label goes round the tin
    g.add(can, lab);
    for (const y of [-0.067, 0.067]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0545, 0.0032, 6, 32), W.metal(0xb4b0a4, 0.35)); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); }
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.052, 32), W.metal(0xa8a498, 0.42)); top.rotation.x = -Math.PI / 2; top.position.y = 0.0705; g.add(top);
    W.scene.add(g);
    const data = { kind: "puzzle", spot: "galley", what: "tin", k, label: "A ration tin" };
    pickable(can, data); pickable(lab, data);
    P.tins[k] = { g, tex, text };
  });
  placeTins(false);
  // the drawer in the counter, and the torch in it
  const drawer = new THREE.Group();
  const front = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.03), mat({ color: 0x3e3a30 }));
  const knob = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.03), mat({ color: 0x9a9480 })); knob.position.z = 0.025;
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.3), mat({ color: 0x241f18 })); box.position.set(0, -0.06, -0.15);
  drawer.add(front, knob, box);
  const torch = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.17, 8), mat({ color: 0x5a6a5a }));
  body.rotation.z = Math.PI / 2;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.05, 8), mat({ color: 0x7a7a6a }));
  head.rotation.z = Math.PI / 2; head.position.x = 0.1;
  torch.add(body, head); torch.position.set(0, -0.03, -0.14);
  drawer.add(torch);
  for (const m of [body, head]) pickable(m, { kind: "puzzle", spot: "galley", what: "torch", label: "A torch" });
  pickable(front, { kind: "puzzle", spot: "galley", what: "drawer", label: "A drawer" });
  drawer.position.set(1.3, 0.72, 3.7 - 0.26);
  drawer.rotation.y = Math.PI;
  W.scene.add(drawer);
  P.drawer = drawer; P.torch = torch;
  skinned("torch", torch); skinned("gdrawer", drawer);
}
function placeTins(animate) {
  const jobs = [];
  P.tinAt.forEach((k, i) => {
    const g = P.tins[k].g, to = new THREE.Vector3(TIN_X(i), 1.015 + (P.tinSel === i ? 0.05 : 0), 3.62);
    if (!animate) { g.position.copy(to); return; }
    const from = g.position.clone();
    jobs.push(tween(300, (t) => { g.position.lerpVectors(from, to, t); g.position.y += Math.sin(t * Math.PI) * 0.04; }, ease.inOut));
  });
  return Promise.all(jobs);
}
function paintTins() { P.tins.forEach((t, k) => { const sel = P.tinSel >= 0 && P.tinAt[P.tinSel] === k; t.tex.image = tinLabel(t.text, sel); t.tex.needsUpdate = true; }); }
async function openDrawer(animate) {
  const d = P.drawer, z0 = d.position.z, z1 = 3.7 - 0.5;
  if (animate) await tween(700, (k) => { d.position.z = lerp(z0, z1, k); }, ease.out); else d.position.z = z1;
}

// ---------- 2. the tally over the bunk ----------
function buildTally() {
  const c = canvas(400, 128), g = c.getContext("2d");
  const scratch = "rgba(225,215,190,.9)", groove = "rgba(20,18,14,.7)";
  g.strokeStyle = "rgba(225,215,190,.22)"; g.lineWidth = 1;
  for (let i = 0; i < 60; i++) { const x = 6 + ((i * 53) % 388), y = 104 + ((i * 7) % 18); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 9); g.stroke(); }
  const line = (x0, y0, x1, y1, w = 2) => { g.lineWidth = w; g.strokeStyle = groove; g.beginPath(); g.moveTo(x0 + 1, y0 + 1); g.lineTo(x1 + 1, y1 + 1); g.stroke(); g.strokeStyle = scratch; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  WALL.forEach(([name, groups], gi) => {
    const x0 = 8 + gi * 78;
    sym(g, name, x0 + 33, 20, 22, groove); sym(g, name, x0 + 32, 19, 22, scratch);
    groups.forEach(([n, crossed], gr) => {
      const gx = x0 + 2 + (gr % 2) * 36, gy = 42 + Math.floor(gr / 2) * 34;
      for (let j = 0; j < Math.min(n, 4); j++) line(gx + 4 + j * 6, gy, gx + 5 + j * 6, gy + 26);
      if (n === 5) line(gx, gy + 24, gx + 30, gy + 2);
      if (crossed) { line(gx - 2, gy - 2, gx + 32, gy + 30, 3); line(gx + 32, gy - 2, gx - 2, gy + 30, 3); }
    });
  });
  P.tallyMat = new THREE.MeshLambertMaterial({ map: nearest(new THREE.CanvasTexture(c)), transparent: true, opacity: 0.04 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.48), P.tallyMat);
  m.position.set(-3.18, 1.08, 1.75); m.rotation.y = Math.PI / 2;
  W.scene.add(m);
  pickable(m, { kind: "puzzle", spot: "bunk", what: "tally", label: "The wall over the bunk" });
  // the torch's beam, used when you look with it
  P.beam = new THREE.SpotLight(0xfff1c8, 0, 3, 0.45, 0.6, 1.5);
  P.beam.position.set(-1.9, 1.35, 1.75); P.beam.target.position.set(-3.2, 1.08, 1.75);
  W.scene.add(P.beam, P.beam.target);
}
function lightTally(on) {
  P.tallyMat.opacity = on ? 1 : 0.04;
  P.beam.intensity = on ? 2.2 : 0;
}
// called by main when you arrive at or leave a spot
export function atSpot(spot) {
  P.spot = spot;
  showDeeper(); paintSeals();
  lightTally(spot === "bunk" && done("torch"));
  P.projecting = false; P.spots.visible = false;
  showPhoto();
  for (const m of P.sigLights) { m.visible = sigReady(); m.material.opacity = spot === "porthole" && sigReady() ? 0.05 : 0; }
  if (spot === "porthole" && sigReady()) { setTimeout(playSignal, 900); return done("torch") ? "Out in the black, lights. Four of them, around the glass, blinking in a pattern. Then they wait. Tap where they blinked, in the same order, to flash the torch back." : "Out in the black, lights, blinking in a pattern around the glass. If you had a light of your own, you could answer."; }
  if (spot === "porthole" && done("signal")) return `Black water. On the glass, written backwards in the silt from outside: ${HATCH[2]} ${HATCH[3]}.`;
  const crate = crateReady() ? " Beside it, under the keypad, welded to the wall: a steel crate, four bolt heads on its face, each with a notch, and a blueprint tacked up over the keypad. Tap a bolt to turn it a quarter; tap the blueprint to read it." : done("crate") ? " The Foreman's crate hangs open beside it, empty." : "";
  if (spot === "hatch") return (done("hatch") ? "The hatch stands open. Beyond it, a lit corridor and other pods. <b>Tap the doorway to go through.</b>" : keypadLive() ? "The pod's only door. Beside it, a keypad. Its screen is lit now that MOTHER can't see it. Four digits. To the left of the hatch, three seal lamps: HAND, HEAT, WELD." + (sealText().length ? ` ${sealText().join(", ")} still red (tap a lamp for a clue).` : " All three are green.") : "The pod's only door. Beside it, a keypad, its screen dark: LOCKED BY CARETAKER. A red light above the hatch blinks once every eleven seconds.") + crate;
  if (spot === "bunk") {
    const photo = beaten("dredger") && !done("photo") ? " The Dredger shook something loose: under the edge of the mattress, a photograph, torn into squares and pushed into a little tray. Tap a square beside the gap to slide it." : done("photo") ? " Ada's photograph lies on the mattress, whole again." : "";
    return (done("torch") ? "You shine the torch over the wall above the bunk. Little symbols, scratched in, and under each a tally. Some groups have been crossed out." : "Something is scratched into the wall over the bunk, hundreds of little marks, but it's too dark to make them out.") + boxText() + photo;
  }
  if (spot === "galley") return done("torch") ? "The tins stand in order now. The drawer under the counter is open." : "Ration tins on the counter. The labels have been peeled off and stuck back on, in the wrong order. Tap a tin, then another, to swap them.";
  if (spot === "locker") return done("locker") ? "Ada's locker, open. A shelf inside." : "A tall steel locker. Four dial wheels on the door, each stamped with a little symbol. Tap a wheel to turn it.";
  if (spot === "valves" && thermoReady()) { setTimeout(knock, 1200); return "The pipe above the valves is hot to touch, and it knocks: a few knocks, a pause, a few more, a pause, a few more. Then quiet. Under the manifold, a new brass plate with three little dials: THERMOSTAT. Tap the pipe to hear it again; tap a dial to turn it."; }
  if (spot === "valves" && done("thermo")) return "The pipe is quiet now. Behind the thermostat, a little compartment stands open, warm inside.";
  if (spot === "valves") return done("valves") ? "The pump is running. You can feel it through the floor." : "Four valve wheels: red, brass, blue, green. A gauge above them, needle at zero. Under the manifold, a shut panel stencilled BILGE PUMP.";
  if (spot === "console") return done("console") ? "MOTHER's service panel, every light dark. Her lens is taped over." : done("panel") ? "Nine little lights behind the panel. Each switch flips itself and its neighbours." : "A service panel low on MOTHER's console, held by four bolts.";
  return null;
}

// ---------- 3. the locker's wheels, its door, the book and the wrench ----------
function buildLock() {
  const L = W.locker; if (!L) return;
  P.wheels = [];
  for (let i = 0; i < 4; i++) {
    const c = canvas(32, 56), tex = nearest(new THREE.CanvasTexture(c));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.1225), new THREE.MeshLambertMaterial({ map: tex }));
    m.position.set(0.115 + i * 0.09, 1.1, 0.03);   // clear of the modelled door, whose face is at 0.018
    L.door.add(m);
    pickable(m, { kind: "puzzle", spot: "locker", what: "wheel", i, label: "A dial wheel" });
    P.wheels.push({ c, tex, m });
    drawWheel(i);
  }
  const book = new THREE.Group();
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.2), mat({ color: 0x5a2a22 }));
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.19), mat({ color: 0xcfc4a2 }));
  pages.position.x = 0.006;
  book.add(cover, pages);
  book.rotation.y = Math.PI / 2;
  book.position.set(-0.08, 1.2, 0.2);
  L.inner.add(book);
  for (const m of [cover, pages]) pickable(m, { kind: "puzzle", spot: "locker", what: "log", label: "A logbook" });
  skinned("log", book);
  // the wrench, hanging on a hook beside the book
  const wrench = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.012), mat({ color: 0x8a8a80 }));
  const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.011, 4, 8, Math.PI * 1.4), mat({ color: 0x8a8a80 }));
  jaw.position.y = 0.15; jaw.rotation.z = -0.7 - Math.PI / 2;
  wrench.add(shaft, jaw); wrench.position.set(0.13, 1.25, 0.205); wrench.rotation.z = 0.15;
  L.inner.add(wrench);
  for (const m of [shaft, jaw]) pickable(m, { kind: "puzzle", spot: "locker", what: "wrench", label: "A wrench" });
  P.wrench = wrench; skinned("wrench", wrench);
}
function drawWheel(i) {
  const { c, tex } = P.wheels[i], g = c.getContext("2d");
  g.fillStyle = "#26201a"; g.fillRect(0, 0, 32, 56);
  g.fillStyle = "#a89c7c"; g.fillRect(2, 2, 28, 52);
  sym(g, SYMS[i], 16, 13, 14, "#2a2218");
  g.fillStyle = "#1a1612"; g.fillRect(5, 25, 22, 26);
  g.fillStyle = "#efe6cc"; g.font = `600 20px "Zilla Slab", Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(String(P.lockDigits[i]), 16, 39);
  tex.needsUpdate = true;
}
async function openLocker(animate) {
  const d = W.locker.door;
  if (animate) await tween(1400, (k) => { d.rotation.y = lerp(0, -1.9, k); }, ease.inOut);
  else d.rotation.y = -1.9;
}

// ---------- 4. the valve wall: needle, hidden panel, the card ----------
function buildValveParts() {
  const V = W.valves; if (!V) return;
  P.wheelsV = W.valveWheels;
  W.valveWheels.forEach((w, i) => pickable(w, { kind: "puzzle", spot: "valves", what: "valve", i, label: `The ${VALVE_NAMES[i]} valve` }));
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.075, 0.004), new THREE.MeshBasicMaterial({ color: 0x8c2b25 }));
  needle.geometry.translate(0, 0.035, 0);
  needle.position.set(0, 0.26, 0.062);
  V.add(needle); P.needle = needle; setNeedle(0, false);
  const recess = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.02), mat({ color: 0x0c0f0e }));
  recess.position.set(0, -0.53, 0.0); V.add(recess);
  const card = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13 * 124 / 88), new THREE.MeshBasicMaterial({ map: cardTex(), fog: false }));
  card.position.set(0, -0.53, 0.02); V.add(card); P.card = card;
  pickable(card, { kind: "puzzle", spot: "valves", what: "card", label: "A card" });
  const glow = new THREE.PointLight(0x9fd6e0, 0, 0.8, 2); glow.position.set(0, -0.5, 0.2); V.add(glow); P.glow = glow;
  const hinge = new THREE.Group(); hinge.position.set(0, -0.39, 0.03); V.add(hinge);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.025), mat({ color: 0x46524e }));
  panel.position.y = -0.15; hinge.add(panel);
  for (const [x, y] of [[-0.19, -0.03], [0.19, -0.03], [-0.19, -0.27], [0.19, -0.27]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.01, 6), mat({ color: 0x8a8a7a })); r.rotation.x = Math.PI / 2; r.position.set(x, y, 0.015); hinge.add(r); }
  const stencil = canvas(64, 24), sg = stencil.getContext("2d");
  sg.fillStyle = "#46524e"; sg.fillRect(0, 0, 64, 24); sg.fillStyle = "#c8b46a"; sg.font = `600 9px "Zilla Slab", Georgia, serif`; sg.textAlign = "center"; sg.fillText("BILGE", 32, 10); sg.fillText("PUMP", 32, 20);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), new THREE.MeshLambertMaterial({ map: nearest(new THREE.CanvasTexture(stencil)) }));
  label.position.set(0, -0.15, 0.014); hinge.add(label);
  pickable(panel, { kind: "puzzle", spot: "valves", what: "panel", label: "A panel, stencilled BILGE PUMP" });
  P.hinge = hinge; skinned("panel", hinge);
}
function cardTex() {
  const c = newCardCanvas();
  paintCard(c, { ...CARDS.bilgepump, id: "bilgepump", maxHp: CARDS.bilgepump.hp });
  return toTex(c);
}
function setNeedle(n, animate = true) {
  const to = 1.2 - (n / 4) * 2.4;
  if (!animate) { P.needle.rotation.z = to; return; }
  const from = P.needle.rotation.z;
  return tween(500, (k) => { P.needle.rotation.z = lerp(from, to, k); }, ease.out);
}
async function openPanel(animate) {
  if (animate) await tween(1200, (k) => { P.hinge.rotation.x = lerp(0, 1.5, k); }, ease.out);
  else P.hinge.rotation.x = 1.5;
}

// ---------- 5. MOTHER's service panel: nine lights ----------
function buildConsole() {
  const g = new THREE.Group();
  g.position.set(-0.5, 1.02, -1.255);   // low on the left of her console face
  P.consoleG = g;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.01), mat({ color: 0x0e1210 }));
  g.add(back); skinned("consoleB", back);
  P.lightMeshes = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.02), new THREE.MeshBasicMaterial({ color: 0x1a201c }));
    m.position.set(-0.085 + (i % 3) * 0.085, 0.085 - Math.floor(i / 3) * 0.085, 0.012);
    g.add(m); P.lightMeshes.push(m);
    pickable(m, { kind: "puzzle", spot: "console", what: "light", i, label: "A switch" });
  }
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.015), mat({ color: 0x3a4440 }));
  cover.position.z = 0.03; g.add(cover);
  for (const [x, y] of [[-0.14, 0.14], [0.14, 0.14], [-0.14, -0.14], [0.14, -0.14]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6), mat({ color: 0x9a9480 })); b.rotation.x = Math.PI / 2; b.position.set(x, y, 0.04); g.add(b); P.coverBolts ||= []; P.coverBolts.push(b); }
  pickable(cover, { kind: "puzzle", spot: "console", what: "cover", label: "A service panel, four bolts" });
  P.cover = cover; skinned("cover", cover);
  W.scene.add(g);
  // tape for her lens, once she's blind
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.01), mat({ color: 0xb8ac88 }));
  tape.position.set(0, 1.22, -0.882); tape.rotation.z = 0.25; tape.visible = false;
  W.scene.add(tape); P.tape = tape;
  paintLights();
}
function paintLights() { P.lights.forEach((on, i) => P.lightMeshes[i].material.color.setHex(on ? 0xd9a441 : 0x1a201c)); }
function openCover(animate) {
  const c = P.cover;
  const done2 = () => { c.visible = false; P.coverBolts.forEach((b) => (b.visible = false)); };
  if (!animate) return done2();
  return tween(700, (k) => { c.position.y = -k * 0.4; c.rotation.z = k * 0.6; }, ease.inOut).then(done2);
}

// ---------- 6. under the mattress: Ada's photograph, torn into squares ----------
// Only there once the Dredger has shaken the pod (beat it once).
function photoCanvas() {
  const c = canvas(96, 96), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 96); gr.addColorStop(0, "#c8b896"); gr.addColorStop(1, "#8a7a5a");
  g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
  // a pod's hatch behind them
  g.fillStyle = "#6a6250"; g.beginPath(); g.arc(70, 40, 24, 0, 7); g.fill();
  g.fillStyle = "#4a4436"; g.beginPath(); g.arc(70, 40, 18, 0, 7); g.fill();
  // Ada, short hair, and a man in a diving helmet
  g.fillStyle = "#3a3026"; g.beginPath(); g.ellipse(30, 92, 20, 28, 0, 0, 7); g.fill();
  g.fillStyle = "#d8c0a0"; g.beginPath(); g.arc(30, 46, 11, 0, 7); g.fill();
  g.fillStyle = "#2a2018"; g.beginPath(); g.arc(30, 42, 12, Math.PI, 0); g.fill();
  g.fillStyle = "#2a2018"; g.fillRect(25, 47, 2, 2); g.fillRect(33, 47, 2, 2); g.fillRect(27, 52, 6, 1);
  g.fillStyle = "#4a4a3a"; g.beginPath(); g.ellipse(66, 94, 20, 26, 0, 0, 7); g.fill();
  g.fillStyle = "#a8803a"; g.beginPath(); g.arc(66, 50, 15, 0, 7); g.fill();
  g.fillStyle = "#1a2a2a"; g.beginPath(); g.arc(66, 50, 9, 0, 7); g.fill();
  g.fillStyle = "#e8d8a0"; for (const a of [0, 1.57, 3.14, 4.71]) g.fillRect(66 + Math.cos(a) * 12 - 1, 50 + Math.sin(a) * 12 - 1, 2, 2);
  // the half of the code, in pen across the bottom
  g.fillStyle = "rgba(240,232,210,.9)"; g.fillRect(6, 76, 46, 16);
  g.fillStyle = "#1a2a6a"; g.font = `600 13px "Zilla Slab", Georgia, serif`; g.textAlign = "left"; g.fillText(`${HATCH[0]} ${HATCH[1]} _ _`, 9, 89);
  g.strokeStyle = "rgba(40,30,20,.35)"; g.lineWidth = 1; g.strokeRect(0.5, 0.5, 95, 95);
  return c;
}
function buildPhoto() {
  const g = new THREE.Group();
  g.position.set(-2.8, 0.82, 2.05); g.rotation.set(0, Math.PI / 2, 0); g.rotateX(-0.8);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.02), mat({ color: 0x2a241c }));
  tray.position.z = -0.012; g.add(tray);
  const tex = nearest(new THREE.CanvasTexture(photoCanvas()));
  P.tiles = [];
  for (let k = 0; k < 9; k++) {
    if (k === 8) { P.tiles.push(null); continue; }
    const geo = new THREE.PlaneGeometry(0.118, 0.118);
    const uv = geo.attributes.uv, cx = k % 3, cy = Math.floor(k / 3);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + uv.getX(i)) / 3, 1 - (cy + 1 - uv.getY(i)) / 3);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex }));
    g.add(m);
    pickable(m, { kind: "puzzle", spot: "bunk", what: "tile", k, label: "A torn square of photograph" });
    P.tiles.push(m);
  }
  // the last square, found once the rest are in place
  const lastGeo = new THREE.PlaneGeometry(0.118, 0.118), uv = lastGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (2 + uv.getX(i)) / 3, 1 - (3 - uv.getY(i)) / 3);
  P.lastTile = new THREE.Mesh(lastGeo, new THREE.MeshLambertMaterial({ map: tex }));
  P.lastTile.visible = false; g.add(P.lastTile);
  W.scene.add(g); P.photo = g;
  // scrambled by sliding from solved, so it can always be put back
  const r = rng(P.mem.cabin3.seed ^ 0x511de);
  const b = [0, 1, 2, 3, 4, 5, 6, 7, 8]; let blank = 8, prev = -1;
  for (let n = 0; n < 40; n++) {
    const nb = slideNeighbours(blank).filter((x) => x !== prev);
    const pick = nb[Math.floor(r() * nb.length)];
    [b[blank], b[pick]] = [b[pick], b[blank]]; prev = blank; blank = pick;
  }
  if (b.every((k, i) => k === i)) [b[0], b[1]] = [b[1], b[0]], [b[3], b[4]] = [b[4], b[3]];
  P.slide = b;   // P.slide[place] = tile k (8 = the gap)
  placeTiles(false);
}
function slideNeighbours(i) { const r = Math.floor(i / 3), c = i % 3; return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && a < 3 && b >= 0 && b < 3).map(([a, b]) => a * 3 + b); }
const tilePos = (place) => new THREE.Vector3(((place % 3) - 1) * 0.122, (1 - Math.floor(place / 3)) * 0.122, 0.002);
function placeTiles(animate) {
  const jobs = [];
  P.slide.forEach((k, place) => {
    const m = P.tiles[k]; if (!m) return;
    const to = tilePos(place);
    if (!animate) m.position.copy(to);
    else { const from = m.position.clone(); jobs.push(tween(180, (t) => m.position.lerpVectors(from, to, t), ease.out)); }
  });
  return Promise.all(jobs);
}
function showPhoto() { P.photo.visible = beaten("dredger") || done("photo"); }

// ---------- 7. the porthole: something outside answers your light ----------
function buildSignal() {
  P.sigLights = [];
  const at = [[0, 0.17], [0.17, 0], [0, -0.17], [-0.17, 0]];   // up, right, down, left (as you face the glass)
  at.forEach(([dz, dy], i) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.055, 10), new THREE.MeshBasicMaterial({ color: 0x7ae0e0, transparent: true, opacity: 0, fog: false }));
    m.position.set(3.155, 1.45 + dy, 1.55 + dz); m.rotation.y = -Math.PI / 2;
    W.scene.add(m); P.sigLights.push(m);
    pickable(m, { kind: "puzzle", spot: "porthole", what: "glow", i, label: "A light, outside" });
  });
  // what's written on the glass afterwards, backwards, in the silt
  const c = canvas(64, 32), g = c.getContext("2d");
  g.translate(64, 0); g.scale(-1, 1);
  g.fillStyle = "rgba(200,220,215,.85)"; g.font = `600 20px "Zilla Slab", Georgia, serif`; g.textAlign = "center"; g.fillText(`${HATCH[2]} ${HATCH[3]}`, 32, 24);
  const glyph = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.11), new THREE.MeshBasicMaterial({ map: nearest(new THREE.CanvasTexture(c)), transparent: true, fog: false }));
  glyph.position.set(3.15, 1.38, 1.55); glyph.rotation.y = -Math.PI / 2; glyph.visible = false;
  W.scene.add(glyph); P.silt = glyph;
}
function glowSig(i, ms = 420) {
  const m = P.sigLights[i];
  return tween(ms, (k) => { m.material.opacity = Math.sin(k * Math.PI) * 0.95 + 0.05; }, ease.inOut).then(() => { m.material.opacity = 0.05; });
}
const sigReady = () => beaten("lamplighter") && !done("signal");
async function playSignal() {
  if (P.sig.showing || !sigReady() || P.spot !== "porthole") return;
  P.sig.showing = true; P.sig.at = 0;
  for (const m of P.sigLights) m.material.opacity = 0.05;
  await new Promise((r) => setTimeout(r, 600));
  for (const i of SIGNAL[P.sig.round]) { if (P.spot !== "porthole") break; P.cb.sfx("ping"); await glowSig(i, 480); await new Promise((r) => setTimeout(r, 160)); }
  P.sig.showing = false;
}

// ---------- 8. the hatch keypad ----------
function buildKeypad() {
  const g = new THREE.Group();
  g.position.set(-1.92, 1.15, 3.95); g.rotation.y = Math.PI; P.keypadG = g;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.02), mat({ color: 0x2a302c }));
  g.add(plate); skinned("kpHouse", plate);
  const sc = canvas(64, 16); P.keyScreen = { c: sc, tex: nearest(new THREE.CanvasTexture(sc)) };
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.04), new THREE.MeshBasicMaterial({ map: P.keyScreen.tex, fog: false }));
  scr.position.set(0, 0.11, 0.012); g.add(scr);
  const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, -1, 0, -2];
  keys.forEach((n, i) => {
    const kc = canvas(16, 16), kg = kc.getContext("2d");
    kg.fillStyle = "#8a8474"; kg.fillRect(0, 0, 16, 16); kg.fillStyle = "#1b1a16"; kg.font = `600 11px "Zilla Slab", Georgia, serif`; kg.textAlign = "center";
    kg.fillText(n === -1 ? "C" : n === -2 ? "↵" : String(n), 8, 12);
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.012), [0, 0, 0, 0, 1, 0].map((f) => (f ? new THREE.MeshLambertMaterial({ map: nearest(new THREE.CanvasTexture(kc)) }) : mat({ color: 0x6a6454 }))));
    k.position.set(-0.055 + (i % 3) * 0.055, 0.04 - Math.floor(i / 3) * 0.055, 0.014);
    g.add(k);
    pickable(k, { kind: "puzzle", spot: "hatch", what: "key", n, label: "A key" });
  });
  W.scene.add(g);
  paintKeyScreen();
}
function paintKeyScreen(msg) {
  const { c, tex } = P.keyScreen, g = c.getContext("2d");
  g.fillStyle = "#0a1410"; g.fillRect(0, 0, 64, 16);
  g.fillStyle = msg === "OPEN" ? "#9fe0a0" : msg ? "#e05a4a" : "#d9a441"; g.font = `600 10px "Zilla Slab", Georgia, serif`; g.textAlign = "center";
  g.fillText(msg || (P.keyed.length ? P.keyed.join(" ").padEnd(7, " _") : "_ _ _ _"), 32, 12);
  tex.needsUpdate = true;
}
const keypadLive = () => done("console");
// The hatch has three seals besides the code: MOTHER's hand on it, the heat, and the Foreman's weld.
const SEALS = [["HAND", () => beaten("mother")], ["HEAT", () => done("thermo")], ["WELD", () => done("crate")]];
const sealsOpen = () => SEALS.every(([, f]) => f());
function buildSeals() {
  P.seals = SEALS.map(([name], i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.024, 24, 16), new THREE.MeshBasicMaterial({ color: 0xb80e06, fog: false }));
    m.position.set(-0.45, 1.42 - i * 0.14, 3.93); W.scene.add(m);
    const c = canvas(48, 16), g = c.getContext("2d"); g.fillStyle = "#c8c0a8"; g.font = `600 11px "Zilla Slab", Georgia, serif`; g.fillText(name, 2, 12);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.04), new THREE.MeshBasicMaterial({ map: nearest(new THREE.CanvasTexture(c)), transparent: true, fog: false }));
    const cup = new THREE.Group(); cup.position.set(-0.45, 1.42 - i * 0.14, 3.93); cup.rotation.y = Math.PI; lab.position.x = -0.15; cup.add(lab); W.scene.add(cup); skinned(`seal${i}`, cup);
    pickable(m, { kind: "puzzle", spot: "hatch", what: "seal", i, label: "A seal lamp" });
    return m;
  });
  if (W.hatchLed) pickable(W.hatchLed, { kind: "puzzle", spot: "hatch", what: "led", label: "The light over the hatch" });
  paintSeals();
}
function paintSeals() {
  P.seals?.forEach((m, i) => m.material.color.setHex(SEALS[i][1]() ? 0x14c050 : 0xb80e06));
  // the hatch's own lock light: red, amber once every seal is green and it waits for the code, green when open
  const col = done("hatch") ? 0x14c050 : sealsOpen() && keypadLive() ? 0xe08a08 : 0xb80e06;
  W.hatchLed?.material.color.setHex(col); W.hatchGlow?.color.setHex(col);
  // once open, the door leaf stands swung back, and you can see down the corridor
  if (W.hatchLeaf && done("hatch") && !W.hatchLeaf.userData.open) { W.hatchLeaf.userData.open = true; swingLeaf(); }
}
function swingLeaf() {
  const t0 = performance.now(), to = -1.95, from = W.hatchLeaf.rotation.y;
  const step = (t) => { const k = Math.min(1, (t - t0) / 1400); W.hatchLeaf.rotation.y = from + (to - from) * (1 - (1 - k) ** 3); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const sealText = () => SEALS.filter(([, f]) => !f()).map(([n]) => n);
// Where to look, for a seal still red.
const SEAL_HINT = {
  HAND: () => "MOTHER's hand is on it. Beat her at the bottom of the chart.",
  HEAT: () => beaten("smoker") ? "The heat. Listen to the pipe over the valve wall: it knocks in three groups. The thermostat under it has three dials." : "The heat. Something down in the vents has to be beaten first: the Smoker.",
  WELD: () => beaten("foreman") ? "A weld. The Foreman's crate under the keypad: four bolts, and a blueprint over them, drawn from the other side of the wall." : "A weld. Whatever built the drowned city has to be beaten first: the Foreman.",
};
// What's still between you and the open hatch, as hints.
export function hatchLeft() {
  const out = [];
  if (!done("console")) out.push("The keypad only answers once MOTHER is blind: her console's service panel, by the table.");
  for (const [n, f] of SEALS) if (!f()) out.push(`The ${n} seal is red. ${SEAL_HINT[n]()}`);
  if (!done("photo")) out.push(beaten("dredger") ? "Half the code is in Ada's torn photograph, under the mattress." : "Half the code is under Ada's mattress, once something shakes the pod hard enough.");
  if (!done("signal")) out.push(beaten("lamplighter") ? "The other half is outside the porthole, with the lights that blink." : "The other half is outside the porthole, once the lights out there come.");
  return out;
}

// ---------- 11. Ada's puzzle box, at the foot of the bunk ----------
// Three locks, one inside the other:
//   slats: four slats across its face, like the Chinese rings. The first moves
//     freely; any other moves only when the one to its left is in and every
//     one before that is out. All out and the lid slides free.
//   inner lid: three number wheels, and a brass grille. Laid over the right
//     page of her logbook, the grille's holes spell out the code.
//   the floor: a pierced plate, and three symbol wheels marked with one, two
//     and three dots. The torch through the plate throws spots on her wall.
//     Inside: her reel (reeling in a card costs a Breath less), and a note.
const SYMW = ["circle", "square", "triangle", "diamond", "eye"];
const SYMNAME = { eye: "an eye", circle: "a circle", triangle: "a triangle", square: "a square", diamond: "a diamond" };
function buildBox() {
  const g = new THREE.Group();
  g.position.set(-2.86, 0.64, 1.52); g.rotation.y = Math.PI / 2 + 0.25; g.scale.setScalar(1.25);   // its face looks out into the cabin
  const wood = mat({ color: 0x4a3222 }), dark = mat({ color: 0x2a1c12 }), brass = mat({ color: 0xb08a3e });
  const shell = new THREE.Group(); g.add(shell);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.18), wood); body.position.y = 0.06; shell.add(body);
  // its hollow, seen once the lid is off
  const well = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.01, 0.15), dark); well.position.y = 0.121; shell.add(well); skinned("bxBody", shell);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.022, 0.19), mat({ color: 0x5a3c28 })); lid.position.y = 0.131; g.add(lid);
  const inlay = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.004, 0.11), brass); inlay.position.y = 0.143; g.add(inlay);
  const data = (what, extra = {}) => ({ kind: "puzzle", spot: "bunk", what, ...extra, label: extra.label || "Ada's box" });
  for (const m of [body, lid, inlay]) pickable(m, data("box"));
  P.boxLid = [lid, inlay]; skinned("bxLid", lid); skinned("bxInlay", inlay);
  // the slats
  P.slats = []; P.slatOut = [0, 0, 0, 0]; P.slatFails = 0;
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.012), mat({ color: 0x6e4c32 }));
    m.position.set(-0.09 + i * 0.06, 0.06, 0.094); g.add(m);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.008), brass); pin.position.set(0, 0.03, 0.007); m.add(pin);
    pickable(m, data("slat", { i, label: "A slat" })); P.slats.push(m); skinned(`bxSlat${i}`, m);
  }
  // the inner lid: three number wheels and the grille
  const inner = new THREE.Group(); inner.position.y = 0.13; g.add(inner); inner.visible = false;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.008, 0.145), mat({ color: 0x6a5a3a })); inner.add(plate);
  pickable(plate, data("inner", { label: "An inner lid" })); skinned("bxPlate", inner);
  P.boxDigits = [0, 0, 0]; P.boxWheels = [];
  for (let i = 0; i < 3; i++) {
    const c = canvas(32, 48), tex = nearest(new THREE.CanvasTexture(c));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.06), new THREE.MeshLambertMaterial({ map: tex }));
    m.position.set(0.015 + i * 0.045, 0.03, 0.03); m.rotation.x = -0.75; inner.add(m);
    pickable(m, data("boxwheel", { i, label: "A number wheel" }));
    P.boxWheels.push({ c, tex });
  }
  const gc = canvas(48, 64), gg = gc.getContext("2d");
  gg.fillStyle = "#c8a24e"; gg.fillRect(0, 0, 48, 64); gg.fillStyle = "#3a2a14";
  for (let k = 0; k < 26; k++) gg.fillRect(4 + ((k * 17) % 40), 4 + Math.floor((k * 29) % 56), 2, 2);
  const grille = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.1), new THREE.MeshLambertMaterial({ map: nearest(new THREE.CanvasTexture(gc)) }));
  grille.rotation.x = -Math.PI / 2; grille.rotation.z = 0.2; grille.position.set(-0.07, 0.006, 0); inner.add(grille);
  pickable(grille, data("grille", { label: "A brass card full of holes" }));
  P.inner = inner; P.grille = grille;
  // the floor: a pierced plate and three symbol wheels
  const floor = new THREE.Group(); floor.position.y = 0.128; g.add(floor); floor.visible = false;
  const pc = canvas(48, 48), pg = pc.getContext("2d");
  pg.fillStyle = "#9a7a3a"; pg.fillRect(0, 0, 48, 48); pg.fillStyle = "#120c06";
  for (let k = 0; k < 6; k++) { pg.beginPath(); pg.arc(8 + ((k * 23) % 34), 8 + ((k * 13) % 32), 2.2, 0, 7); pg.fill(); }
  const pierced = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), new THREE.MeshLambertMaterial({ map: nearest(new THREE.CanvasTexture(pc)) }));
  pierced.rotation.x = -Math.PI / 2; pierced.position.set(-0.07, 0.002, 0); floor.add(pierced);
  pickable(pierced, data("plate", { label: "A pierced brass plate" }));
  P.symAt = [0, 0, 0]; P.symWheels = [];
  for (let i = 0; i < 3; i++) {
    const c = canvas(32, 56), tex = nearest(new THREE.CanvasTexture(c));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.07), new THREE.MeshLambertMaterial({ map: tex }));
    m.position.set(0.015 + i * 0.045, 0.03, 0.02); m.rotation.x = -0.75; floor.add(m);
    pickable(m, data("symwheel", { i, label: "A symbol wheel" }));
    P.symWheels.push({ c, tex });
  }
  // the reel, under the floor
  const reel = new THREE.Group();
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12), brass); drum.rotation.z = Math.PI / 2;
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.032, 12), mat({ color: 0xd8d0b8 })); line.rotation.z = Math.PI / 2;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.04, 0.006), dark); handle.position.set(0.02, 0.02, 0);
  reel.add(drum, line, handle); reel.position.set(-0.07, 0.03, 0); reel.visible = false; g.add(reel);
  for (const m of [drum, line, handle]) pickable(m, data("reel", { label: "A little fishing reel" }));
  P.reel = reel; P.floor = floor; skinned("bxReel", reel);
  W.scene.add(g); P.box = g;
  // the spots the torch throws on the wall, through the plate
  const sc = canvas(400, 128), sg = sc.getContext("2d");
  SHADOW_AT.forEach((wi, k) => {
    const cx = 8 + wi * 78 + 32, cy = 19;
    const at = [[[0, 0]], [[-7, -3], [7, 3]], [[-8, 5], [8, 5], [0, -8]]][k];
    for (const [dx, dy] of at) {
      const gr = sg.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, 7);
      gr.addColorStop(0, "rgba(255,244,190,1)"); gr.addColorStop(0.5, "rgba(255,220,120,.75)"); gr.addColorStop(1, "rgba(255,200,80,0)");
      sg.fillStyle = gr; sg.beginPath(); sg.arc(cx + dx, cy + dy, 7, 0, 7); sg.fill();
    }
  });
  const spots = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.48), new THREE.MeshBasicMaterial({ map: nearest(new THREE.CanvasTexture(sc)), transparent: true, depthWrite: false, fog: false }));
  spots.position.set(-3.17, 1.08, 1.75); spots.rotation.y = Math.PI / 2; spots.visible = false;
  W.scene.add(spots); P.spots = spots;
  for (let i = 0; i < 3; i++) { drawBoxWheel(i); drawSymWheel(i); }
}
function drawBoxWheel(i) {
  const { c, tex } = P.boxWheels[i], g = c.getContext("2d");
  g.fillStyle = "#2a1c12"; g.fillRect(0, 0, 32, 48); g.fillStyle = "#c8b48a"; g.fillRect(3, 3, 26, 42);
  if (i === 0) sym(g, "eye", 16, 9, 14, "#5a3a1a");
  g.fillStyle = "#1b1610"; g.font = `600 22px "Zilla Slab", Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(String(P.boxDigits[i]), 16, i === 0 ? 30 : 25); tex.needsUpdate = true;
}
function drawSymWheel(i) {
  const { c, tex } = P.symWheels[i], g = c.getContext("2d");
  g.fillStyle = "#2a1c12"; g.fillRect(0, 0, 32, 56); g.fillStyle = "#c8b48a"; g.fillRect(3, 3, 26, 50);
  g.fillStyle = "#1b1610"; for (let k = 0; k <= i; k++) { g.beginPath(); g.arc(16 + (k - i / 2) * 7, 10, 2.4, 0, 7); g.fill(); }
  sym(g, SYMW[P.symAt[i]], 16, 34, 16, "#1b1610"); tex.needsUpdate = true;
}
const slatFree = (i) => i === 0 || (!P.slatOut[i - 1] && P.slatOut.slice(0, i - 1).every(Boolean));
function placeSlats(animate) {
  const jobs = P.slats.map((m, i) => {
    const out = P.slatOut[i], to = out ? 0.13 : 0.094, from = m.position.z, y0 = m.position.y, y1 = out ? 0.075 : 0.06;
    m.material.color.setHex(out ? 0xa87a4e : 0x6e4c32);
    if (!animate) { m.position.z = to; m.position.y = y1; return null; }
    return tween(260, (k) => { m.position.z = lerp(from, to, k); m.position.y = lerp(y0, y1, k); }, ease.out);
  });
  return Promise.all(jobs.filter(Boolean));
}
async function openBoxLid(animate) {
  const [lid, inlay] = P.boxLid;
  P.inner.visible = !done("box2");
  if (animate) await tween(900, (k) => { for (const m of P.boxLid) { m.position.z = -k * 0.2; m.position.y = (m === lid ? 0.131 : 0.143) - k * 0.1; m.rotation.x = -k * 0.25; } }, ease.inOut);
  lid.visible = inlay.visible = false;
}
async function openInner(animate) {
  P.floor.visible = true;
  if (animate) await tween(800, (k) => { P.inner.position.y = 0.13 + k * 0.08; P.inner.position.z = -k * 0.2; P.inner.rotation.x = -k * 0.6; }, ease.inOut);
  P.inner.visible = false;
}
const boxStage = () => (!done("box1") ? 1 : !done("box2") ? 2 : !done("box3") ? 3 : 4);
function boxText() {
  return ["",
    " At the foot of the bunk sits a little wooden box, dark and smooth, with no keyhole and no hinges. Four slats run across its face. Tap a slat to draw it out or push it back in.",
    " Ada's box stands open. Inside, an inner lid with three number wheels, the first stamped with a little eye" + (done("grille") ? "." : ", and lying on it a brass card punched full of little holes."),
    " Under Ada's inner lid: a brass plate pierced with little holes, and three wheels stamped with symbols. Over the wheels, dots: one, two, three.",
    done("reel") ? " Ada's box, empty but for a folded note. (Tap the box to read it.)" : " Ada's box, the last drawer open. Inside: a little brass fishing reel.",
  ][boxStage()];
}

function restore() {
  if (done("torch") || done("tins")) { P.tinAt = [0, 1, 2, 3, 4, 5]; placeTins(false); openDrawer(false); P.torch.visible = !done("torch"); }
  if (done("locker")) { P.lockDigits = [...LOCK_CODE]; P.wheels?.forEach((_, i) => drawWheel(i)); openLocker(false); }
  if (done("wrench")) P.wrench.visible = false;
  if (done("valves")) { setNeedle(4, false); openPanel(false); P.glow.intensity = done("pump") ? 0 : 0.8; }
  if (done("pump")) P.card.visible = false;
  if (done("panel")) openCover(false);
  if (done("console")) { P.lights = Array(9).fill(0); paintLights(); P.tape.visible = true; }
  if (done("photo")) { P.slide = [0, 1, 2, 3, 4, 5, 6, 7, 8]; placeTiles(false); P.lastTile.position.copy(tilePos(8)); P.lastTile.visible = true; }
  showPhoto();
  if (done("signal")) P.silt.visible = true;
  if (done("hatch")) paintKeyScreen("OPEN");
  if (done("box1")) { P.slatOut = [1, 1, 1, 1]; placeSlats(false); openBoxLid(false); }
  if (done("grille")) P.grille.visible = false;
  if (done("box2")) { P.boxDigits = [...BOX]; P.boxWheels.forEach((_, i) => drawBoxWheel(i)); openInner(false); }
  if (done("box3")) { P.symAt = SHADOW.map((n) => SYMW.indexOf(n)); P.symWheels.forEach((_, i) => drawSymWheel(i)); P.reel.visible = !done("reel"); }
  showDeeper();
}

// ---------- 9. the knocking pipe and the thermostat (after the Smoker) ----------
const thermoReady = () => beaten("smoker") && !done("thermo");
function buildThermo() {
  const V = W.valves; if (!V) return;
  const g = new THREE.Group(); g.position.set(0.42, -0.5, 0.03); V.add(g);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.02), mat({ color: 0x8a7a52 }))); skinned("thermoB", g);
  P.thermo = { g, digits: [0, 0, 0], wheels: [] };
  for (let i = 0; i < 3; i++) {
    const c = canvas(32, 48), tex = nearest(new THREE.CanvasTexture(c));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.0825), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
    m.position.set(-0.07 + i * 0.07, 0, 0.012); g.add(m);
    pickable(m, { kind: "puzzle", spot: "valves", what: "thermo", i, label: "A thermostat dial" });
    P.thermo.wheels.push({ c, tex }); drawThermo(i);
  }
  // the pipe that knocks: the manifold's inlet
  P.pipe = V.children.find((m) => m.geometry?.type === "CylinderGeometry" && m.position.y > 0.9);
  if (P.pipe) { P.pipe.userData = { kind: "puzzle", spot: "valves", what: "pipe", label: "A hot pipe" }; W.pickables.push(P.pipe); }
}
function drawThermo(i) {
  const { c, tex } = P.thermo.wheels[i], g = c.getContext("2d");
  g.fillStyle = "#1a1610"; g.fillRect(0, 0, 32, 48);
  g.fillStyle = "#e8d8a8"; g.font = `600 26px "Zilla Slab", Georgia, serif`; g.textAlign = "center"; g.fillText(String(P.thermo.digits[i]), 16, 33);
  g.fillStyle = "#c0501a"; g.fillRect(4, 42, 24, 3);
  tex.needsUpdate = true;
}
async function knock() {
  if (P.knocking || !thermoReady() || P.spot !== "valves") return;
  P.knocking = true;
  // each knock flashes up and is gone, so it can be followed with the sound
  // off, but the counting is still yours to do
  const flash = (t) => P.cb.detail(t);
  for (const n of KNOCK) {
    for (let k = 0; k < n; k++) {
      if (P.spot !== "valves") break;
      P.cb.sfx("hit"); if (P.pipe) { P.pipe.position.x += 0.03; setTimeout(() => { P.pipe.position.x -= 0.03; }, 110); }
      flash("<b>KNOCK</b>");
      await new Promise((r) => setTimeout(r, 170)); flash("·");
      await new Promise((r) => setTimeout(r, 210));
    }
    await new Promise((r) => setTimeout(r, 1100));
  }
  if (P.spot === "valves") flash("The pipe goes quiet. (Tap it to listen again.)");
  P.knocking = false;
}

// ---------- 10. the welded crate and the Foreman's blueprint (after the Foreman) ----------
const crateReady = () => beaten("foreman") && !done("crate");
const ARROW = ["↑", "→", "↓", "←"];
function buildCrate() {
  const g = new THREE.Group(); g.position.set(-1.92, 0.74, 3.92); g.rotation.y = Math.PI;
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.14), mat({ color: 0x5a5a50 }));
  box.position.z = -0.03; g.add(box);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.15), mat({ color: 0x8a6a3a })); seam.position.set(0, -0.15, -0.03); g.add(seam);
  P.bolts = []; P.boltAt = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Group(); b.position.set(i % 2 ? 0.08 : -0.08, i < 2 ? 0.08 : -0.08, 0.045);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 6), mat({ color: 0x9a9a90 })); head.rotation.x = Math.PI / 2; b.add(head);
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.045, 0.01), new THREE.MeshBasicMaterial({ color: 0x111111 })); notch.position.set(0, 0.012, 0.012); b.add(notch);
    g.add(b); P.bolts.push(b);
    for (const m of [head, notch]) pickable(m, { kind: "puzzle", spot: "hatch", what: "bolt", i, label: "A bolt" });
  }
  // the blueprint: the crate as seen from the far side, through the wall
  const c = canvas(96, 96), bg = c.getContext("2d");
  bg.fillStyle = "#1c3a6a"; bg.fillRect(0, 0, 96, 96);
  bg.strokeStyle = "#cfe0ff"; bg.lineWidth = 1; bg.strokeRect(20, 20, 56, 56);
  bg.fillStyle = "#cfe0ff"; bg.font = `600 7px "Zilla Slab", Georgia, serif`; bg.textAlign = "center";
  bg.fillText("PHASE TWO · CRATE 7", 48, 10); bg.fillText("SEEN FROM OUTSIDE", 48, 90);
  bg.font = `600 18px "Zilla Slab", Georgia, serif`;
  for (let i = 0; i < 4; i++) {
    // seen from the other side of the wall: left and right swap, and so do arrows that point across
    const x = i % 2 ? 34 : 62, y = i < 2 ? 42 : 68;
    const d = BOLTS[i], shown = d === 1 ? 3 : d === 3 ? 1 : d;
    bg.fillText(ARROW[shown], x, y);
  }
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: nearest(new THREE.CanvasTexture(c)), fog: false }));
  bp.position.set(0, 0.76, 0.0); g.add(bp); P.blueprint = bp;
  pickable(bp, { kind: "puzzle", spot: "hatch", what: "blueprint", label: "A blueprint" });
  W.scene.add(g); P.crate = g;
}
function turnBolts() { P.bolts.forEach((b, i) => { b.rotation.z = -P.boltAt[i] * Math.PI / 2; }); }
function showDeeper() {
  if (P.thermo) P.thermo.g.visible = beaten("smoker") || done("thermo");
  if (P.crate) P.crate.visible = beaten("foreman") || done("crate");
  if (done("thermo") && P.thermo) P.thermo.digits = [...KNOCK], P.thermo.wheels.forEach((_, i) => drawThermo(i));
  if (done("crate") && P.bolts) { P.boltAt = [...BOLTS]; turnBolts(); }
}

// ---------- close-ups ----------
// Small puzzles are worked up close: the first tap on one brings the camera
// in, square on to it. Each is [object, centre and facing in its own frame,
// how much of it to fit in view]; null object means world coordinates.
const CLOSE = {
  box: () => [P.box, [0, 0.08, 0], [0, 0.8, 1], 0.5],
  photo: () => [P.photo, [0, 0, 0], [0, 0, 1], 0.52],
  lock: () => [W.locker?.door, [0.25, 1.1, 0], [0, 0, 1], 0.5],
  keypad: () => [P.keypadG, [0, 0.02, 0], [0, 0, 1], 0.46],
  crate: () => [P.crate, [0, 0, 0], [0, 0, 1], 0.46],
  blueprint: () => [P.blueprint, [0, 0, 0], [0, 0, 1], 0.32],
  thermo: () => [P.thermo?.g, [0, 0, 0], [0, 0, 1], 0.36],
  console: () => [P.consoleG, [0, 0, 0], [0, 0, 1], 0.46],
  tins: () => [null, [1.3, 1.04, 3.62], [0, 0.45, -1], 1.0],
};
const CLOSE_OF = { slat: "box", box: "box", inner: "box", boxwheel: "box", grille: "box", plate: "box", symwheel: "box", reel: "box",
  tile: "photo", wheel: "lock", key: "keypad", bolt: "crate", blueprint: "blueprint", thermo: "thermo", light: "console", cover: "console", tin: "tins" };
// Which close-up a tap belongs to, while there's still something to do there.
export function closeOf(d) {
  const c = CLOSE_OF[d.what];
  if (!c || (c === "lock" && done("locker")) || (c === "tins" && done("torch")) || (c === "console" && done("console")) || (c === "keypad" && done("hatch"))) return null;
  if (c === "photo" && !(beaten("dredger") || done("photo"))) return null;
  if (c === "thermo" && !(beaten("smoker") || done("thermo"))) return null;
  return c;
}
export function closePose(name, aspect, fovDeg) {
  const [obj, c, n, size] = CLOSE[name]();
  const at = new THREE.Vector3(...c), dir = new THREE.Vector3(...n).normalize();
  if (obj) { obj.updateMatrixWorld(true); at.applyMatrix4(obj.matrixWorld); dir.transformDirection(obj.matrixWorld); }
  const vt = Math.tan((fovDeg * Math.PI) / 360), d = (size / 2) / Math.min(vt, vt * aspect);
  // on a tall screen the words sit at the top: look a little higher, so the puzzle sits lower
  if (aspect < 1) at.y += size * 0.3;
  return { pos: at.clone().addScaledVector(dir, d).toArray(), at: at.toArray() };
}
const CLOSE_TEXT = {
  photo: "Ada's photograph, torn into squares. Tap a square beside the gap to slide it.",
  lock: "Four wheels, each stamped with a symbol. Tap a wheel to turn it.",
  keypad: "Four digits. C clears.",
  crate: "Four bolts, each with a notch. Tap a bolt to turn it a quarter.",
  thermo: "Three little dials. Tap a dial to turn it.",
  console: "Each switch flips itself and the ones beside it: up, down, left and right. Get them all dark.",
  tins: "Tap a tin, then another, to swap them.",
};
export function closeText(name) { return name === "console" && !done("panel") ? "A service panel, held on by four bolts. Tap it." : name === "box" ? boxText().trim() : CLOSE_TEXT[name] || null; }

// ---------- taps ----------
export async function pickPuzzle(d) {
  if (P.busy) return;
  const say = P.cb;
  if (d.what === "pipe") { if (thermoReady()) { say.detail("You put your ear to the pipe."); knock(); } return; }
  if (d.what === "thermo") {
    if (done("thermo")) { say.openDoc("brochure"); return; }
    P.thermo.digits[d.i] = (P.thermo.digits[d.i] + 1) % 10; drawThermo(d.i); say.sfx("click");
    if (P.thermo.digits.every((v, i) => v === KNOCK[i])) {
      mark("thermo"); say.sfx("unlock");
      say.detail("The dials click into place. The knocking stops, and a little compartment behind the thermostat swings open. Inside, curled in a warm tube, something alive. It's yours now: the <b>Pompeii Worm</b> can come up in the trawl. Under it, a folded brochure. (Tap the thermostat to read it again.)");
      say.event("thermo"); setTimeout(() => say.openDoc("brochure"), 1800);
    } else say.detail("The dials read " + P.thermo.digits.join(" ") + ". The pipe ticks.");
    return;
  }
  if (d.what === "led") {
    say.detail(done("hatch") ? "Green. The hatch is open." : !sealsOpen() ? "The hatch's own lock light. It stays red while any seal is red." : !keypadLive() ? "Red. The keypad beside the hatch won't listen while MOTHER can see it." : "Amber now: every seal is green. It's waiting for the code, four digits on the keypad beside the hatch.");
    return;
  }
  if (d.what === "seal") { const [n, f] = SEALS[d.i]; say.detail(`The ${n} seal is ${f() ? "green" : "red"}.` + (f() ? "" : " " + SEAL_HINT[n]())); return; }
  if (d.what === "blueprint") { say.detail("A Thalassa Housing blueprint, Phase Two. A crate, drawn from outside the pod, looking in. An arrow on each bolt."); return; }
  if (d.what === "bolt") {
    if (done("crate")) { say.openDoc("papers"); return; }
    P.boltAt[d.i] = (P.boltAt[d.i] + 1) % 4; turnBolts(); say.sfx("click");
    if (P.boltAt.every((v, i) => v === BOLTS[i])) {
      mark("crate"); say.sfx("unlock");
      say.detail("The last bolt lines up and the weld cracks along the seam. Inside the crate: a welding rig, folded up small, still warm. It unfolds when you touch it. It's yours now: <b>the Rigger</b> can come up in the trawl. Under it, a bundle of papers, and something gold. (Tap a bolt to read them again.)");
      say.event("crate"); setTimeout(() => say.openDoc("papers"), 1800);
    } else say.detail("The bolts turn. The crate stays shut.");
    return;
  }
  // 11. Ada's box
  if (d.what === "box" || d.what === "inner") {
    if (done("reel")) { say.openDoc("boxnote"); return; }
    say.detail(boxText().trim() || "Ada's box."); return;
  }
  if (d.what === "slat") {
    if (done("box1")) { say.detail("The slats are all out. The lid has come away."); return; }
    if (!slatFree(d.i)) {
      say.sfx("click"); P.slatFails++;
      say.detail("That slat won't budge." + (P.slatFails >= 4 ? " It seems to catch on the slat to its left, and on the ones before that." : ""));
      return;
    }
    P.busy = true; say.sfx("slide");
    P.slatOut[d.i] ^= 1;
    await placeSlats(true);
    P.busy = false;
    const out = P.slatOut.filter(Boolean).length;
    if (out < 4) { say.detail(`It slides ${P.slatOut[d.i] ? "out" : "back in"}. ${out} of 4 out.`); return; }
    P.busy = true; mark("box1"); say.sfx("unlock");
    await openBoxLid(true);
    P.busy = false;
    say.detail("With the last slat out, something inside clicks and the lid slides free. Underneath: an inner lid with three number wheels, the first stamped with a little eye, and lying on it, a brass card punched with rows of little holes.");
    say.event("box1");
    return;
  }
  if (d.what === "grille") {
    if (!done("box1") || done("grille")) return;
    P.busy = true; mark("grille"); say.sfx("take");
    const m = P.grille; await tween(400, (k) => { m.position.y = 0.006 + k * 0.15; }, ease.inOut); m.visible = false;
    P.busy = false;
    say.detail("A thin brass card, punched with little holes in rows. It's exactly the size of a page of Ada's logbook." + (done("locker") ? " Open the book and lay it over a page." : " It must go over something."));
    say.event("grille");
    return;
  }
  if (d.what === "boxwheel") {
    if (!done("box1") || done("box2")) return;
    P.boxDigits[d.i] = (P.boxDigits[d.i] + 1) % 10; drawBoxWheel(d.i); say.sfx("click");
    if (P.boxDigits.every((v, i) => v === BOX[i])) {
      P.busy = true; mark("box2"); say.sfx("unlock");
      await openInner(true);
      P.busy = false;
      say.detail("The wheels click home and the inner lid lifts away. Under it: a brass plate pierced with little holes, like a stencil, and three wheels stamped with symbols. Over the wheels, dots: one, two, three.");
      say.event("box2");
    } else say.detail("The wheels read " + P.boxDigits.join(" ") + ". The inner lid stays shut.");
    return;
  }
  if (d.what === "plate") {
    if (!done("box2") || done("box3")) return;
    if (!done("torch")) { say.detail("A brass plate, pierced with little holes, like a stencil. Light would go through it, if you had one."); return; }
    P.projecting = true; P.spots.visible = true; lightTally(true); say.sfx("click");
    say.unzoom?.();
    say.detail("You hold the torch under the box. Light comes up through the holes and lands on the wall over the bunk in little bright spots. Three of Ada's symbols catch them: one spot, two spots, three spots.");
    return;
  }
  if (d.what === "symwheel") {
    if (!done("box2") || done("box3")) return;
    P.symAt[d.i] = (P.symAt[d.i] + 1) % SYMW.length; drawSymWheel(d.i); say.sfx("click");
    if (P.symAt.every((v, i) => SYMW[v] === SHADOW[i])) {
      P.busy = true; mark("box3"); say.sfx("unlock");
      P.spots.visible = false; P.projecting = false;
      P.reel.visible = true; const r = P.reel;
      await tween(700, (k) => { r.position.y = 0.03 + k * 0.05; r.rotation.y = k * 3; }, ease.out);
      P.busy = false;
      say.detail("The last wheel turns and the whole floor of the box rises on a spring. Under it, in a nest of folded paper: a little brass fishing reel, the line wound tight.");
      say.event("box3");
    } else say.detail("The wheels show " + P.symAt.map((v, i) => `${"•".repeat(i + 1)} ${SYMNAME[SYMW[v]]}`).join(", ") + ".");
    return;
  }
  if (d.what === "reel") {
    if (!done("box3") || done("reel")) return;
    P.busy = true; mark("reel"); say.sfx("take");
    const r = P.reel; await tween(500, (k) => { r.position.y = 0.08 + k * 0.2; }, ease.inOut); r.visible = false;
    P.busy = false;
    say.event("reel");
    setTimeout(() => say.openDoc("boxnote"), 1800);
    return;
  }
  // 1. tins
  if (d.what === "tin") {
    if (done("torch")) return;
    const place = P.tinAt.indexOf(d.k);
    say.sfx("click");
    if (P.tinSel < 0) { P.tinSel = place; paintTins(); placeTins(true); say.detail(`<b>${TINS[d.k][0]}</b>. Now tap the tin to swap it with.`); return; }
    if (P.tinSel === place) { P.tinSel = -1; paintTins(); placeTins(true); say.detail(""); return; }
    P.busy = true;
    [P.tinAt[P.tinSel], P.tinAt[place]] = [P.tinAt[place], P.tinAt[P.tinSel]];
    P.tinSel = -1; paintTins();
    await placeTins(true);
    P.busy = false;
    if (P.tinAt.every((k, i) => k === i)) {
      P.busy = true; say.sfx("unlock");
      await openDrawer(true);
      P.busy = false; mark("tins");
      say.detail("Something clicks under the counter. A drawer slides open. Inside: a torch.");
    } else say.detail("The tins read " + P.tinAt.map((k) => TINS[k][0].replace("DAY ", "")).join(", ") + ".");
    return;
  }
  if (d.what === "drawer") { say.detail(done("tins") ? "" : "The drawer won't open. Something under the counter is holding it shut."); return; }
  if (d.what === "torch") {
    if (!done("tins") || done("torch")) return;
    P.busy = true; mark("torch"); say.sfx("take");
    const t = P.torch; await tween(500, (k) => { t.position.y = -0.03 + k * 0.2; }, ease.inOut); t.visible = false;
    P.busy = false;
    say.event("torch");
    return;
  }
  // 2. tally
  if (d.what === "tally") {
    if (!done("torch")) { say.detail("It's too dark over the bunk to make out the marks. You need a light."); return; }
    lightTally(true);
    const NAME = { eye: "an eye", circle: "a circle", triangle: "a triangle", square: "a square", diamond: "a diamond" };
    say.detail("Five symbols: " + WALL.map(([n]) => NAME[n]).join(", ") + ". Under each, tallies in fives. Some groups are crossed right through.");
    return;
  }
  // 3. locker
  if (d.what === "wheel") {
    if (done("locker")) return;
    P.lockDigits[d.i] = (P.lockDigits[d.i] + 1) % 10;
    drawWheel(d.i); say.sfx("click");
    if (P.lockDigits.every((v, i) => v === LOCK_CODE[i])) {
      P.busy = true; mark("locker");
      say.sfx("unlock");
      await openLocker(true);
      P.busy = false;
      say.detail("The locker swings open. On the shelf: a logbook with a cracked red cover, and a wrench on a hook.");
      say.event("locker");
    } else say.detail("The wheels read " + P.lockDigits.join(" ") + ". The handle won't move.");
    return;
  }
  if (d.what === "log") { if (!done("locker")) return; const first = !done("log"); mark("log"); say.openLog(first); return; }
  if (d.what === "wrench") {
    if (!done("locker") || done("wrench")) return;
    P.busy = true; mark("wrench"); say.sfx("take");
    const w = P.wrench; await tween(500, (k) => { w.position.z = 0.205 + k * 0.3; }, ease.inOut); w.visible = false;
    P.busy = false;
    say.event("wrench");
    return;
  }
  // 4. valves
  if (d.what === "panel") { say.detail(done("valves") ? "" : "A panel under the manifold, stencilled BILGE PUMP. It's shut tight. Something behind the valve wall must open it."); return; }
  if (d.what === "valve") {
    if (done("valves")) { say.detail("The pump is running. You can feel it in the floor."); return; }
    if (!done("wrench")) { say.sfx("click"); say.detail("The wheel won't budge. It's seized solid. You'd need a wrench."); return; }
    P.busy = true;
    const w = P.wheelsV[d.i];
    say.sfx("valve");
    const r0 = w.rotation.z;
    await tween(500, (k) => { w.rotation.z = r0 - k * Math.PI; }, ease.inOut);
    P.valveSeq.push(d.i);
    const n = P.valveSeq.length;
    if (P.valveSeq[n - 1] !== VALVE_ORDER[n - 1]) {
      P.valveSeq = [];
      say.sfx("hiss");
      await setNeedle(0);
      say.detail("A long hiss from behind the wall. The needle drops back to zero.");
      say.event("valveWrong");
    } else {
      await setNeedle(n);
      if (n === 4) {
        mark("valves");
        say.sfx("pump");
        W.shake = 0.02;
        await openPanel(true);
        P.glow.intensity = 0.8;
        say.detail("Somewhere under the floor, a pump starts. The panel swings up. Behind it, a card.");
        say.event("valves");
      } else say.detail("The wrench bites. The needle climbs.");
    }
    P.busy = false;
    return;
  }
  if (d.what === "card") {
    if (!done("valves") || done("pump")) return;
    P.busy = true; mark("pump");
    say.sfx("take");
    const c = P.card, y0 = c.position.y, z0 = c.position.z;
    c.material.transparent = true;
    await tween(600, (k) => { c.position.y = y0 + k * 0.15; c.position.z = z0 + k * 0.25; c.material.opacity = 1 - k; }, ease.inOut);
    c.visible = false; P.glow.intensity = 0;
    P.busy = false;
    say.event("pump");
    return;
  }
  // 6. the photograph
  if (d.what === "tile") {
    if (done("photo") || !beaten("dredger")) return;
    const place = P.slide.indexOf(d.k), gap = P.slide.indexOf(8);
    if (!slideNeighbours(gap).includes(place)) { say.sfx("click"); say.detail("That square can't move. Slide one that's next to the gap."); return; }
    P.busy = true; say.sfx("slide");
    [P.slide[place], P.slide[gap]] = [P.slide[gap], P.slide[place]];
    await placeTiles(true);
    P.busy = false;
    if (P.slide.every((k, i) => k === i)) {
      P.busy = true; mark("photo");
      P.lastTile.position.copy(tilePos(8)); P.lastTile.position.z = 0.06; P.lastTile.visible = true;
      await tween(500, (k) => { P.lastTile.position.z = 0.06 * (1 - k) + 0.002; }, ease.out);
      say.sfx("unlock"); P.busy = false;
      say.detail(`The photograph, whole: Ada, smiling, beside a man in an old brass diving helmet. Across the bottom, in pen: <b>${HATCH[0]} ${HATCH[1]} _ _</b>. On the back: "For the door. The rest is outside."`);
      say.event("photo");
    }
    return;
  }
  // 7. the signal at the porthole
  if (d.what === "glow") {
    if (!sigReady()) return;
    if (!done("torch")) { say.detail("You've nothing to signal with. You need a light."); return; }
    if (P.sig.showing) return;
    const want = SIGNAL[P.sig.round];
    glowSig(d.i, 300); say.sfx("click");
    if (d.i !== want[P.sig.at]) {
      P.sig.round = 0; P.sig.at = 0;
      say.sfx("hiss");
      say.detail("The lights outside go dark. After a while they start again, from the beginning.");
      say.event("signalWrong");
      setTimeout(playSignal, 1600);
      return;
    }
    P.sig.at++;
    if (P.sig.at < want.length) return;
    P.sig.round++; P.sig.at = 0;
    if (P.sig.round < SIGNAL.length) { say.detail(`It answers. A longer pattern this time.`); setTimeout(playSignal, 1100); return; }
    P.busy = true; mark("signal");
    for (const m of P.sigLights) m.material.opacity = 0;
    W.shake = 0.02; say.sfx("hiss");
    await new Promise((r) => setTimeout(r, 900));
    P.silt.visible = true;
    P.busy = false;
    say.detail(`The lights go out. Something presses against the glass, and drags across it, and is gone. Written backwards in the silt it left: <b>${HATCH[2]} ${HATCH[3]}</b>.`);
    say.event("signal");
    return;
  }
  // 8. the keypad by the hatch
  if (d.what === "key") {
    if (done("hatch")) return;
    say.sfx("click");
    if (!keypadLive()) { paintKeyScreen("LOCKED"); setTimeout(() => paintKeyScreen(), 900); say.detail("LOCKED BY CARETAKER. The keypad doesn't answer while MOTHER is watching it."); return; }
    if (d.n === -1) { P.keyed = []; paintKeyScreen(); return; }
    if (d.n === -2 && !P.keyed.length) return;   // it checks itself on the fourth digit
    if (d.n >= 0 && P.keyed.length < 4) { P.keyed.push(d.n); paintKeyScreen(); }
    if (d.n === -2 || P.keyed.length === 4) {
      if (P.keyed.length === 4 && P.keyed.every((v, i) => v === HATCH[i]) && !sealsOpen()) {
        say.sfx("valve"); paintKeyScreen("HELD"); P.keyed = []; setTimeout(() => paintKeyScreen(), 1400);
        const left = sealText();
        say.detail(`The code is right. The bolts draw back, then stop. ${left.join(", ")} ${left.length > 1 ? "are" : "is"} still red. ` + ({ HAND: "Her hand is still on the hatch: it won't open while MOTHER is undefeated.", HEAT: "Something about the heat. The pipes over the valve wall.", WELD: "Something welded. The Foreman's work." }[left[0]]));
        say.event("held");
        return;
      }
      if (P.keyed.length === 4 && P.keyed.every((v, i) => v === HATCH[i])) {
        P.busy = true; mark("hatch"); paintKeyScreen("OPEN"); say.sfx("unlock");
        await new Promise((r) => setTimeout(r, 800));
        P.busy = false;
        say.event("hatch");
      } else if (P.keyed.length === 4 || d.n === -2) {
        paintKeyScreen("WRONG"); say.sfx("hiss"); P.keyed = [];
        setTimeout(() => paintKeyScreen(), 900);
      }
    }
    return;
  }
  // 5. console
  if (d.what === "cover") {
    if (done("panel")) return;
    if (!done("wrench")) { say.detail("A service panel held by four bolts. Your fingers can't shift them."); return; }
    P.busy = true; mark("panel"); say.sfx("unlock");
    await openCover(true);
    P.busy = false;
    say.detail("The bolts come out. Behind the panel: nine little lights in a square, some lit. Each one is a switch.");
    say.event("panel");
    return;
  }
  if (d.what === "light") {
    if (!done("panel") || done("console")) return;
    press(P.lights, d.i);
    paintLights(); say.sfx("click");
    if (P.lights.every((v) => !v)) {
      P.busy = true; mark("console");
      say.sfx("hiss"); W.shake = 0.015;
      P.tape.visible = true;
      say.detail("Every light goes dark. Above you, MOTHER's lens flickers, and dims, and stays dim.");
      say.event("console");
      P.busy = false;
    } else say.detail(`${P.lights.filter(Boolean).length} lit.`);
  }
}

// For automated playtests only: the current answers and positions.
export function testState() { return { BOX, SHADOW, GRILLE, slatOut: [...P.slatOut], KNOCK, BOLTS, HATCH, SIGNAL, LOCK_CODE, VALVE_ORDER, TIN_START, slide: [...P.slide], lights: [...P.lights], tinAt: [...P.tinAt] }; }
