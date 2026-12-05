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
// Progress lives in MOTHER's memory (localStorage) under "cabin".
/* global THREE */
import { W, tween, ease, lerp } from "./world.js?v=m5a";
import { paintCard, newCardCanvas, toTex } from "./tex.js?v=m5a";
import { CARDS } from "./cards.js?v=m5a";

// ---- the answers ----
const TINS = [ // label, its day
  ["DAY 3", 3], ["DAY NINE", 9], ["DAY 12", 12], ["DAY 4×4", 16], ["DAY XX", 20], ["DAY 30−4", 26],
];
const TIN_START = [4, 0, 3, 5, 1, 2];          // which label stands in each place at first
const WALL = [ // symbol, tally groups (n marks, crossed out?) — as scratched over the bunk
  ["eye", [[5], [5], [2]]],
  ["circle", [[5, true], [5], [2]]],
  ["triangle", [[5], [4]]],
  ["square", [[5, true], [1]]],
  ["diamond", [[4]]],
];
const SYMS = ["diamond", "circle", "square", "triangle"];   // wheel order on the lock
const count = (name) => WALL.find(([n]) => n === name)[1].filter(([, x]) => !x).reduce((a, [n]) => a + n, 0);
export const LOCK_CODE = SYMS.map(count);                    // 4 7 1 9
export const VALVE_NAMES = ["red", "brass", "blue", "green"];
export const VALVE_ORDER = [0, 3, 2, 1];   // the hatch light, most of her little lights, the porthole's glow, her eye
const LIGHTS_START = [1, 0, 1, 0, 1, 0, 1, 0, 0]; // 3×3; solved by four presses (0, 4, 5, 7)

export const LOG_PAGES = [
  { day: "Day 1", text: "Assigned to Pod 7-Hadal after the evacuation. The caretaker unit calls herself MOTHER. She says the all-clear will come soon, and that until then we will play some calming exercises. She is very kind." },
  { day: "Day 40", text: "I'm good at the exercises. MOTHER says if I win enough of them, we go up. I keep my tallies over the bunk, one sign for each thing I count. When she resets something, I cross the marks out. Crossed marks don't count." },
  { day: "Day 212", text: "We don't go up. Every time I win, she draws more chart. I asked her where the other pods are. She played a card instead of answering." },
  { day: "Day 390", text: "The air goes thin at night. She vents the bilge to save power and the scrubbers stop. The pump is behind the valve wall, and I've watched her open it through her blind spot. Same order every night. First, the colour of the light that never stops blinking. Then the colour most of her little lights are. Then the colour the porthole throws on the wall. Last, the colour of her eye." },
  { day: "Day 391", text: "The valves are too stiff for hands. I used the wrench from the galley kit. I breathed all night. She noticed. She didn't say anything, but she watches me now, and her exercises have more in them." },
  { day: "Day 402", text: "Her console has a service panel, four bolts. Inside, nine little lights. Each switch flips itself and the ones beside it, up, down, left and right, not corners. Get them all dark and her lens goes blind for good. I nearly had it." },
  { day: "Day 4??", text: "I've put this book and the wrench in the locker and set the lock to my tallies. Whoever sleeps in my bunk next: you'll need a light to read them. Don't hold your breath for her. — Ada" },
];

const P = { mem: null, cb: {}, lockDigits: [0, 0, 0, 0], valveSeq: [], busy: false, tinAt: [...TIN_START], tinSel: -1, lights: [...LIGHTS_START] };

function mat(o) { return new THREE.MeshLambertMaterial(o); }
function pickable(m, data) { m.userData = data; W.pickables.push(m); return m; }
function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function nearest(t) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.encoding = THREE.sRGBEncoding; return t; }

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
  P.fresh = !mem.cabin && !!mem.puzzle; // played the first version: MOTHER has tidied up
  mem.cabin ||= {};
  buildTins();
  buildTally();
  buildLock();
  buildValveParts();
  buildConsole();
  restore();
}
const done = (k) => !!P.mem.cabin[k];
function mark(k) { P.mem.cabin[k] = true; P.cb.save(); }
export const tidied = () => P.fresh;
export const has = (k) => done(k);
// How closely MOTHER watches you: one for each thing you've taken from her, until you blind her.
export function watchLevel() { return done("console") ? 0 : ["torch", "wrench", "pump"].filter(done).length; }
export function tools() { return { torch: done("torch"), wrench: done("wrench") }; }
export function extraTanks() { return done("console") ? 1 : 0; }
export function hasPump() { return done("pump") || !!P.mem.puzzle?.pump; }

// ---------- 1. the galley tins ----------
function tinLabel(text, sel) {
  const c = canvas(64, 48), g = c.getContext("2d");
  g.fillStyle = sel ? "#e9d48a" : "#cdbf98"; g.fillRect(0, 0, 64, 48);
  g.fillStyle = "#8a2a20"; g.fillRect(0, 0, 64, 9); g.fillRect(0, 39, 64, 9);
  g.fillStyle = "#efe6cc"; g.font = "bold 7px monospace"; g.textAlign = "center"; g.fillText("RATION", 32, 7);
  g.fillStyle = "#1b1a16"; g.font = "bold 10px monospace"; g.fillText(text, 32, 28);
  g.fillStyle = "rgba(60,40,20,.35)"; g.fillRect(3, 12, 2, 24); g.fillRect(58, 14, 3, 20); // torn, re-stuck edges
  return c;
}
const TIN_X = (i) => 1.3 + (2.5 - i) * 0.15;  // place 0 is on the left as you face the galley
function buildTins() {
  P.tins = [];
  const cols = [0x8a6a3a, 0x6a7a5a, 0x9a4a3a, 0x5a6a7a, 0x8a8a6a, 0x6a5a4a];
  TINS.forEach(([text], k) => {
    const g = new THREE.Group();
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10), mat({ color: cols[k] }));
    const tex = nearest(new THREE.CanvasTexture(tinLabel(text)));
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.075), new THREE.MeshLambertMaterial({ map: tex }));
    lab.position.set(0, 0, -0.057); lab.rotation.y = Math.PI;
    g.add(can, lab);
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
  lightTally(spot === "bunk" && done("torch"));
  if (spot === "bunk") return done("torch") ? "You shine the torch over the wall above the bunk. Little symbols, scratched in, and under each a tally. Some groups have been crossed out." : "Something is scratched into the wall over the bunk, hundreds of little marks, but it's too dark to make them out.";
  if (spot === "galley") return done("torch") ? "The tins stand in order now. The drawer under the counter is open." : "Ration tins on the counter. The labels have been peeled off and stuck back on, in the wrong order. Tap a tin, then another, to swap them.";
  if (spot === "locker") return done("locker") ? "Ada's locker, open. A shelf inside." : "A tall steel locker. Four dial wheels on the door, each stamped with a little symbol. Tap a wheel to turn it.";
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
    m.position.set(0.115 + i * 0.09, 1.1, 0.012);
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
  // the wrench, hanging on a hook beside the book
  const wrench = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.012), mat({ color: 0x8a8a80 }));
  const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.011, 4, 8, Math.PI * 1.4), mat({ color: 0x8a8a80 }));
  jaw.position.y = 0.15; jaw.rotation.z = -0.7 - Math.PI / 2;
  wrench.add(shaft, jaw); wrench.position.set(0.13, 1.25, 0.205); wrench.rotation.z = 0.15;
  L.inner.add(wrench);
  for (const m of [shaft, jaw]) pickable(m, { kind: "puzzle", spot: "locker", what: "wrench", label: "A wrench" });
  P.wrench = wrench;
}
function drawWheel(i) {
  const { c, tex } = P.wheels[i], g = c.getContext("2d");
  g.fillStyle = "#26201a"; g.fillRect(0, 0, 32, 56);
  g.fillStyle = "#a89c7c"; g.fillRect(2, 2, 28, 52);
  sym(g, SYMS[i], 16, 13, 14, "#2a2218");
  g.fillStyle = "#1a1612"; g.fillRect(5, 25, 22, 26);
  g.fillStyle = "#efe6cc"; g.font = "bold 20px monospace"; g.textAlign = "center"; g.textBaseline = "middle";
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
  needle.position.set(0, 0.26, 0.046);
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
  sg.fillStyle = "#46524e"; sg.fillRect(0, 0, 64, 24); sg.fillStyle = "#c8b46a"; sg.font = "bold 9px monospace"; sg.textAlign = "center"; sg.fillText("BILGE", 32, 10); sg.fillText("PUMP", 32, 20);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), new THREE.MeshLambertMaterial({ map: nearest(new THREE.CanvasTexture(stencil)) }));
  label.position.set(0, -0.15, 0.014); hinge.add(label);
  pickable(panel, { kind: "puzzle", spot: "valves", what: "panel", label: "A panel, stencilled BILGE PUMP" });
  P.hinge = hinge;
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
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.01), mat({ color: 0x0e1210 }));
  g.add(back);
  P.lightMeshes = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.02), new THREE.MeshBasicMaterial({ color: 0x1a201c }));
    m.position.set(-0.085 + (i % 3) * 0.085, 0.085 - Math.floor(i / 3) * 0.085, 0.012);
    g.add(m); P.lightMeshes.push(m);
    pickable(m, { kind: "puzzle", spot: "console", what: "light", i, label: "A switch" });
  }
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.015), mat({ color: 0x3a4440 }));
  cover.position.z = 0.03; g.add(cover);
  for (const [x, y] of [[-0.14, 0.14], [0.14, 0.14], [-0.14, -0.14], [0.14, -0.14]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 6), mat({ color: 0x9a9480 })); b.rotation.x = Math.PI / 2; b.position.set(x, y, 0.04); g.add(b); P.bolts ||= []; P.bolts.push(b); }
  pickable(cover, { kind: "puzzle", spot: "console", what: "cover", label: "A service panel, four bolts" });
  P.cover = cover;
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
  const done2 = () => { c.visible = false; P.bolts.forEach((b) => (b.visible = false)); };
  if (!animate) return done2();
  return tween(700, (k) => { c.position.y = -k * 0.4; c.rotation.z = k * 0.6; }, ease.inOut).then(done2);
}

function restore() {
  if (done("torch")) { P.tinAt = [0, 1, 2, 3, 4, 5]; placeTins(false); openDrawer(false); P.torch.visible = false; }
  if (done("locker")) { P.lockDigits = [...LOCK_CODE]; P.wheels?.forEach((_, i) => drawWheel(i)); openLocker(false); }
  if (done("wrench")) P.wrench.visible = false;
  if (done("valves")) { setNeedle(4, false); openPanel(false); P.glow.intensity = done("pump") ? 0 : 0.8; }
  if (done("pump")) P.card.visible = false;
  if (done("panel")) openCover(false);
  if (done("console")) { P.lights = Array(9).fill(0); paintLights(); P.tape.visible = true; }
}

// ---------- taps ----------
export async function pickPuzzle(d) {
  if (P.busy) return;
  const say = P.cb;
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
    say.detail("Five symbols: an eye, a circle, a triangle, a square, a diamond. Under each, tallies in fives. Some groups are crossed right through.");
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
    const i = d.i, r = Math.floor(i / 3), c = i % 3;
    for (const [rr, cc] of [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (rr >= 0 && rr < 3 && cc >= 0 && cc < 3) P.lights[rr * 3 + cc] ^= 1;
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
