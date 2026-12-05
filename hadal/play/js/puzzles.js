// puzzles.js — the cabin keeps Ada's secrets. Four steps, in order:
//   1. the bunk: four symbols scratched over the bed, each with a tally
//   2. the locker: four dial wheels stamped with the same symbols
//   3. Ada's logbook, inside: her story, and the order MOTHER opens the valves
//   4. the valve wall: turn them in that order and the bilge pump starts;
//      a panel opens with the Bilge Pump card in it
// Progress lives in MOTHER's memory (localStorage), so it survives runs.
/* global THREE */
import { W, tween, ease, lerp } from "./world.js?v=m4a";
import { paintCard, newCardCanvas, toTex } from "./tex.js?v=m4a";
import { CARDS } from "./cards.js?v=m4a";

// The symbols, as drawn in the scratches and stamped on the wheels.
const SYMS = ["diamond", "circle", "square", "triangle"];   // wheel order on the lock
const TALLY = { circle: 6, triangle: 3, square: 8, diamond: 2 }; // as scratched over the bunk
export const LOCK_CODE = SYMS.map((s) => TALLY[s]);              // 2 6 8 3
export const VALVE_NAMES = ["red", "brass", "blue", "green"];
export const VALVE_ORDER = [0, 3, 2, 1];                          // blood, kelp, the deep, her eye

export const LOG_PAGES = [
  { day: "Day 1", text: "Assigned to Pod 7-Hadal after the evacuation. The caretaker unit calls herself MOTHER. She says the all-clear will come soon, and that until then we will play some calming exercises. She is very kind." },
  { day: "Day 40", text: "I'm good at the exercises. MOTHER says if I win enough of them, we go up. I keep my tally over the bunk so I don't lose count of the days. Different marks for different things. She doesn't know which is which." },
  { day: "Day 212", text: "We don't go up. Every time I win, she draws more chart. I asked her where the other pods are. She played a card instead of answering." },
  { day: "Day 390", text: "The air goes thin at night. I worked out why: she vents the bilge to save power and the scrubbers stop. The bilge pump is behind the valve wall. I watched her open it through the lens's blind spot. The same order every night: first blood, then kelp, then the deep, and last of all, her eye." },
  { day: "Day 391", text: "It worked. I breathed all night. She noticed. She didn't say anything, but the exercises got harder." },
  { day: "Day 4??", text: "I've put this book in the locker and set the lock to my tally. Whoever sleeps in my bunk next: count what I counted. Start the pump. Don't hold your breath for her. — Ada" },
];

const P = { mem: null, cb: {}, lockDigits: [0, 0, 0, 0], valveSeq: [], busy: false };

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
  g.stroke();
}

export function initPuzzles(mem, cb) {
  P.mem = mem; P.cb = cb;
  mem.puzzle ||= {};
  buildTally();
  buildLock();
  buildValveParts();
  restore();
}
const done = (k) => !!P.mem.puzzle[k];
function mark(k) { P.mem.puzzle[k] = true; P.cb.save(); }

// ---------- 1. the tally over the bunk ----------
function buildTally() {
  const c = canvas(320, 120), g = c.getContext("2d");
  g.clearRect(0, 0, 320, 120);
  const scratch = "rgba(225,215,190,.85)", groove = "rgba(20,18,14,.7)";
  // the stray marks of someone who counted everything
  g.strokeStyle = "rgba(225,215,190,.25)"; g.lineWidth = 1;
  for (let i = 0; i < 40; i++) { const x = 8 + ((i * 53) % 300), y = 100 + ((i * 7) % 16); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 9); g.stroke(); }
  const order = ["circle", "triangle", "square", "diamond"]; // order on the wall differs from the lock
  order.forEach((name, gi) => {
    const x0 = 14 + gi * 78;
    sym(g, name, x0 + 28, 22, 22, groove); sym(g, name, x0 + 27, 21, 22, scratch);
    const n = TALLY[name];
    for (let k = 0; k < n; k++) {
      const grp = Math.floor(k / 5), j = k % 5, x = x0 + 6 + grp * 34 + j * 6;
      if (j === 4) { g.strokeStyle = scratch; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + 2 + grp * 34, 78); g.lineTo(x0 + 30 + grp * 34, 50); g.stroke(); continue; }
      g.strokeStyle = groove; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 1, 49); g.lineTo(x + 2, 81); g.stroke();
      g.strokeStyle = scratch; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 48); g.lineTo(x + 1, 80); g.stroke();
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.45), new THREE.MeshLambertMaterial({ map: nearest(new THREE.CanvasTexture(c)), transparent: true }));
  m.position.set(-3.18, 1.08, 1.75); m.rotation.y = Math.PI / 2;
  W.scene.add(m);
  pickable(m, { kind: "puzzle", spot: "bunk", what: "tally", label: "Scratches over the bunk" });
}

// ---------- 2. the locker's four wheels, its door, the logbook ----------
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
  // the logbook, standing on the shelf inside
  const book = new THREE.Group();
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.2), mat({ color: 0x5a2a22 }));
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.19), mat({ color: 0xcfc4a2 }));
  pages.position.x = 0.006;
  book.add(cover, pages);
  book.rotation.y = Math.PI / 2;
  book.position.set(0.05, 1.2, 0.2);
  L.inner.add(book);
  for (const m of [cover, pages]) pickable(m, { kind: "puzzle", spot: "locker", what: "log", label: "A logbook" });
  P.book = book;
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
  W.valveWheels.forEach((w, i) => {
    pickable(w, { kind: "puzzle", spot: "valves", what: "valve", i, label: `The ${VALVE_NAMES[i]} valve` });
    w.userData.base = w.rotation.z;
  });
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.075, 0.004), new THREE.MeshBasicMaterial({ color: 0x8c2b25 }));
  needle.geometry.translate(0, 0.035, 0);
  needle.position.set(0, 0.26, 0.046);
  V.add(needle); P.needle = needle; setNeedle(0, false);
  // the panel under the manifold, and what is behind it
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

function restore() {
  if (done("locker")) { P.lockDigits = [...LOCK_CODE]; P.wheels?.forEach((_, i) => drawWheel(i)); openLocker(false); }
  if (done("valves")) { setNeedle(4, false); openPanel(false); P.glow.intensity = done("pump") ? 0 : 0.8; }
  if (done("pump")) P.card.visible = false;
}

// ---------- taps ----------
export async function pickPuzzle(d) {
  if (P.busy) return;
  const say = P.cb;
  if (d.what === "tally") {
    say.detail("Four little symbols scratched over the bunk: a circle, a triangle, a square, a diamond. Under each one, a tally.");
    return;
  }
  if (d.what === "wheel") {
    if (done("locker")) return;
    P.lockDigits[d.i] = (P.lockDigits[d.i] + 1) % 10;
    drawWheel(d.i); say.sfx("click");
    if (P.lockDigits.every((v, i) => v === LOCK_CODE[i])) {
      P.busy = true; mark("locker");
      say.sfx("unlock");
      await openLocker(true);
      P.busy = false;
      say.detail("The locker swings open. Inside: a shelf, and a logbook with a cracked red cover.");
      say.event("locker");
    } else say.detail("The wheels read " + P.lockDigits.join(" ") + ". The handle won't move.");
    return;
  }
  if (d.what === "log") { if (!done("locker")) return; const first = !done("log"); mark("log"); say.openLog(first); return; }
  if (d.what === "panel") { say.detail(done("valves") ? "" : "A panel under the manifold, stencilled BILGE PUMP. It's shut tight. Something behind the valve wall must open it."); return; }
  if (d.what === "valve") {
    if (done("valves")) { say.detail("The pump is running. You can feel it in the floor."); return; }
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
      } else say.detail("The needle climbs.");
    }
    P.busy = false;
    return;
  }
  if (d.what === "card") {
    if (!done("valves") || done("pump")) return;
    P.busy = true; mark("pump");
    say.sfx("take");
    const c = P.card, y0 = c.position.y, z0 = c.position.z;
    await tween(600, (k) => { c.position.y = y0 + k * 0.15; c.position.z = z0 + k * 0.25; c.material.opacity = 1 - k; c.material.transparent = true; }, ease.inOut);
    c.visible = false; P.glow.intensity = 0;
    P.busy = false;
    say.event("pump");
  }
}

// Puzzles that are not done yet, for hints.
export function progress() { const p = P.mem.puzzle || {}; return { locker: !!p.locker, log: !!p.log, valves: !!p.valves, pump: !!p.pump }; }
