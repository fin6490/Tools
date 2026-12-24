// table.js — the card table in 3D: physical cards, the hand you hold, and the
// things you touch to play: the deck, the Bubble jar, the O2 valve, the
// lever that ends your turn, the sonar set, the ballast tubes and the air
// dial. MOTHER's lens watches from the wall; her arm deals her cards.
/* global THREE */
import { W, tween, lerp, ease, skinned, replaced } from "./world.js?v=n0s";
import { fine, worn, drawTextC, textWidth } from "./font.js?v=n0s";
import { paintCard, paintRegistry, newCardCanvas, newRegCanvas, cardBack, staticTex, toTex, TEX } from "./tex.js?v=n0s";

export const T = {};
const TOP = 0.74;               // table top height
const CW = 0.2, CH = 0.278;     // card size on the table
const LANE_X = [-0.345, -0.115, 0.115, 0.345];
const ROW_Z = { player: 0.29, mother: -0.04, deep: -0.37 };
const meshes = new Map();       // uid → card record

function mat(o) { return new THREE.MeshLambertMaterial(o); }
function pick(mesh, data) { mesh.userData = data; W.pickables.push(mesh); return mesh; }
function unpick(mesh) { const i = W.pickables.indexOf(mesh); if (i >= 0) W.pickables.splice(i, 1); }

let BACK, STATIC;

export function buildTable() {
  const { scene } = W;
  BACK = cardBack(); STATIC = staticTex();

  // the table
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 1.6), [mat({ color: 0x2a1e12 }), mat({ color: 0x2a1e12 }), mat({ map: TEX.table() }), mat({ color: 0x1a120a }), mat({ color: 0x2a1e12 }), mat({ color: 0x2a1e12 })]);
  top.position.set(0, TOP - 0.03, -0.08); scene.add(replaced(top));
  for (const [x, z] of [[-0.9, 0.6], [0.9, 0.6], [-0.9, -0.75], [0.9, -0.75]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, TOP - 0.06, 0.07), mat({ color: 0x20170e })); leg.position.set(x, (TOP - 0.06) / 2, z); scene.add(replaced(leg)); }
  const felt = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.06), mat({ map: TEX.felt() }));
  felt.rotation.x = -Math.PI / 2; felt.position.set(0, TOP + 0.001, -0.04); scene.add(replaced(felt));
  T.felt = felt;

  // slots
  T.slots = { player: [], mother: [], deep: [] };
  T.battleBits = [];
  const slotTex = TEX.slot();
  for (const row of ["player", "mother", "deep"]) {
    for (let l = 0; l < 4; l++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(CW + 0.01, CH + 0.01), new THREE.MeshBasicMaterial({ map: slotTex, transparent: true, opacity: row === "deep" ? 0.35 : 0.7, color: 0xffffff }));
      m.rotation.x = -Math.PI / 2; m.position.set(LANE_X[l], TOP + 0.002, ROW_Z[row]);
      scene.add(m);
      pick(m, { kind: "slot", side: row, lane: l });
      T.slots[row].push(m); T.battleBits.push(m);
    }
  }

  // row markers carved into the wood
  const mark = (text, z, color) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.06), new THREE.MeshBasicMaterial({ map: TEX.label(text, 128, 24, color), transparent: true, opacity: 0.55 })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.position.set(-0.54, TOP + 0.002, z); scene.add(m); T.battleBits.push(m); return m; };
  mark("DEEP", ROW_Z.deep, "#67c7c7"); T.foeMark = mark("MOTHER", ROW_Z.mother, "#d9a441"); mark("YOU", ROW_Z.player, "#d8e4dc");

  buildDeck(); buildJar(); buildValve(); buildLever(); buildSonar(); buildBallast(); buildDial(); buildMother(); buildTanks();
  T.hand = new THREE.Group();
  W.camera.add(T.hand);
}

/* ---------- props ---------- */
function buildDeck() {
  const g = new THREE.Group();
  T.deckCards = [];
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(CW * 0.8, 0.006, CH * 0.8), [mat({ color: 0xcfc5ab }), mat({ color: 0xcfc5ab }), mat({ map: BACK }), mat({ color: 0x10262a }), mat({ color: 0xcfc5ab }), mat({ color: 0xcfc5ab })]);
    c.position.set((Math.random() - 0.5) * 0.006, 0.003 + i * 0.006, (Math.random() - 0.5) * 0.006);
    c.rotation.y = (Math.random() - 0.5) * 0.06;
    g.add(c); T.deckCards.push(c);
    pick(c, { kind: "deck", label: "Your deck" });
  }
  g.position.set(0.6, TOP, 0.2);
  W.scene.add(g);
  T.deck = g;
}

// Spare air tanks: one is spent each time you lose an exercise.
function buildTanks() {
  T.tanks = [];
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 10), mat({ color: 0x3a7a6a }));
    body.position.y = 0.08;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat({ color: 0x3a7a6a }));
    cap.position.y = 0.16;
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.03, 6), mat({ color: 0x9a9a8a }));
    valve.position.y = 0.19;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 10), mat({ color: 0xd9a441 }));
    band.position.y = 0.11;
    g.add(body, cap, valve, band);
    g.position.set(0.86 + i * 0.075, TOP, 0.3 - i * 0.03);
    const data = { kind: "tanks", label: "Spare air tanks. Lose an exercise and one is spent." };
    for (const m of [body, cap, valve, band]) pick(m, data);
    W.scene.add(g); skinned("tank" + i, g);
    T.tanks.push({ g, body, cap, band, spent: false });
  }
}
export function setLives(n) {
  T.tanks.forEach((t, i) => {
    const spent = i >= n;
    if (spent === t.spent) return;
    t.spent = spent;
    const g = t.g, r0 = g.rotation.z;
    tween(500, (k) => { g.rotation.z = lerp(r0, spent ? 1.45 : 0, k); g.position.y = TOP + (spent ? Math.sin(k * Math.PI) * 0.03 : 0); }, ease.out);
    for (const m of [t.body, t.cap]) m.material.color.setHex(spent ? 0x3a4440 : 0x3a7a6a);
  });
}
export function setBattleVisible(v) { for (const m of T.battleBits) m.visible = v; if (!v) setTerrain([]); }

/* ---------- the sea floor under each lane: rocks, vents, kelp, currents, sinkholes ---------- */
const TERR_COL = { rock: "#8a8676", vent: "#e0793a", kelp: "#6aa84f", current: "#5fb8c8", sinkhole: "#8a5ac8", weld: "#d8d4c8", ice: "#bfe8ff" };
function terrainTex(t) {   // a little enamel plate, screwed to the table
  const c = fine(128, 32), g = c.getContext("2d"), col = TERR_COL[t.id];
  const box = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.save(); box(1, 1, 126, 30, 6); g.clip(); worn(g, 128, 32, "#10201f", 160); g.restore();
  g.strokeStyle = col; g.lineWidth = 1.6; box(3, 3, 122, 26, 4.5); g.stroke();
  for (const x of [9, 119]) { g.fillStyle = "#b08a45"; g.beginPath(); g.arc(x, 16, 2.4, 0, 7); g.fill(); g.strokeStyle = "#3a2a10"; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x - 1.6, 15.2); g.lineTo(x + 1.6, 16.8); g.stroke(); }
  const word = { rock: `Rock ${Math.max(0, t.hp)}`, vent: "Vent +1", kelp: "Kelp -1", current: t.dir > 0 ? "Current \u25b8" : "\u25c2 Current", sinkhole: "Sinkhole", weld: `Welded ${t.hp}`, ice: `Iced ${t.hp}` }[t.id];
  const k = Math.min(2, 98 / textWidth(word, 1)); drawTextC(g, word, 64, 16 - 3.45 * k, col, k);
  return toTex(c);
}
const terr = [];
export function setTerrain(terrain, labels = {}) {
  T.floor = terrain || [];
  for (const m of terr.splice(0)) { W.scene.remove(m); const i = W.pickables.indexOf(m); if (i >= 0) W.pickables.splice(i, 1); m.traverse?.((x) => x.geometry?.dispose()); }
  (terrain || []).forEach((t, l) => {
    if (!t) return;
    const z = (ROW_Z.player + ROW_Z.mother) / 2 + 0.002;
    const chip = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.046), new THREE.MeshBasicMaterial({ map: terrainTex(t), transparent: true }));
    chip.rotation.x = -Math.PI / 2; chip.position.set(LANE_X[l], TOP + 0.003, z);
    pick(chip, { kind: "terrain", lane: l, label: labels[t.id] || t.id });
    W.scene.add(chip); terr.push(chip);
    // a little piece of the floor beside the chip
    const bit = new THREE.Group(); bit.position.set(LANE_X[l] + 0.105, TOP, z);
    if (t.id === "rock") { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.022), mat({ color: 0x6a665a })); r.position.y = 0.016; bit.add(r); }
    if (t.id === "vent") { const v = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.03, 6), mat({ color: 0x3a3028 })); v.position.y = 0.015; const glow = new THREE.Mesh(new THREE.SphereGeometry(0.007, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffa040 })); glow.position.y = 0.032; bit.add(v, glow); }
    if (t.id === "kelp") for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.004), mat({ color: 0x4a7a3a })); b.position.set((k - 1) * 0.008, 0.025, (k % 2) * 0.006); b.rotation.z = (k - 1) * 0.25; bit.add(b); }
    if (t.id === "sinkhole") { const h = new THREE.Mesh(new THREE.CircleGeometry(0.02, 10), new THREE.MeshBasicMaterial({ color: 0x050308 })); h.rotation.x = -Math.PI / 2; h.position.y = 0.003; bit.add(h); }
    if (t.id === "weld") { // a plate over your slot, with a bead of hot seam
      const pl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.008, 0.25), mat({ color: 0x34332f })); pl.position.set(-0.105, 0.004, (ROW_Z.player - z)); bit.add(pl);
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.004, 0.006), new THREE.MeshBasicMaterial({ color: 0xffa040 })); seam.position.set(-0.105, 0.01, (ROW_Z.player - z) - 0.12); bit.add(seam);
    }
    if (t.id === "ice") { // a slab of ice right across the lane, both sides
      const sl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.012, 0.62), new THREE.MeshLambertMaterial({ color: 0xcfefff, transparent: true, opacity: 0.45 })); sl.position.set(-0.105, 0.006, 0); bit.add(sl);
    }
    W.scene.add(bit); terr.push(bit);
  });
}

function buildJar() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.2, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0x9fd6e0, transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
  glass.position.y = 0.1;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.025, 12), mat({ color: 0x5a5040 }));
  lid.position.y = 0.21;
  g.add(glass, lid);
  pick(glass, { kind: "bubble", label: "Bubble jar" }); pick(lid, { kind: "bubble", label: "Bubble jar" });
  T.bubbles = [];
  const bm = new THREE.MeshBasicMaterial({ color: 0xc8f2f6, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 10; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), bm);
    b.position.set(Math.cos(i * 2.1) * 0.04, 0.03 + i * 0.016, Math.sin(i * 2.1) * 0.04);
    b.userData = { kind: "bubble", label: "Bubble jar" };
    g.add(b); T.bubbles.push(b);
  }
  g.position.set(0.66, TOP, -0.36); g.scale.setScalar(0.8); skinned("jar", g, { keep: T.bubbles });
  W.scene.add(g);
}

function buildValve() {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.12, 6), mat({ color: 0x4a4f44 }));
  post.position.y = 0.06;
  // the pipe runs to the edge of the table, bends down, and feeds from an air
  // tank standing on the floor beside it
  const pipeMat = mat({ color: 0x3a4a44 });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 6), pipeMat);
  pipe.rotation.z = Math.PI / 2; pipe.position.set(-0.29, 0.02, 0);
  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), pipeMat); elbow.position.set(-0.56, 0.02, 0);
  const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6), pipeMat); drop.position.set(-0.56, -0.04, 0);
  const tank = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.62, 12), mat({ color: 0x3f6a52 }));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat({ color: 0x3f6a52 })); dome.position.y = 0.31;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.113, 0.113, 0.06, 12), mat({ color: 0xc8b46a })); band.position.y = 0.12;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 8), mat({ color: 0x8a8a7a })); neck.position.y = 0.43;
  tank.add(shell, dome, band, neck);
  tank.position.set(-0.56, -0.55, 0);
  for (const m of [shell, dome, band, neck]) pick(m, { kind: "air", label: "The cabin's air tank" });
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 5, 12), mat({ color: 0x2f8d9a }));
  wheel.position.y = 0.14; wheel.rotation.x = -Math.PI / 2;
  const spokes = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.01, 0.012), mat({ color: 0x2f8d9a }));
  spokes.position.y = 0.14;
  const spokes2 = spokes.clone(); spokes2.rotation.y = Math.PI / 2;
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.14;
  g.add(post, pipe, elbow, drop, tank, wheel, spokes, spokes2, hit);
  const data = { kind: "hold", label: "O2 valve: +1 Breath for 10% cabin air" };
  pick(hit, data); pick(wheel, data);
  T.valveTurn = [wheel, spokes, spokes2];
  g.position.set(-0.62, TOP, 0.02); g.scale.setScalar(0.85); skinned("valveWheel", spokes); skinned("valve", g, { keep: [hit] });
  W.scene.add(g);
}

function buildLever() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.16), mat({ color: 0x3b3a30 }));
  base.position.y = 0.025;
  const arm = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 6), mat({ color: 0x777766 }));
  rod.position.y = 0.13;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), mat({ color: 0xa3271f, emissive: 0x220000 }));
  knob.position.y = 0.27;
  arm.add(rod, knob); arm.position.y = 0.05; arm.rotation.x = -0.5;
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.16), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.17;
  g.add(base, arm, hit);
  const data = { kind: "end", label: "Lever: end your turn" };
  pick(hit, data); pick(knob, data); pick(rod, data);
  T.lever = arm; T.leverKnob = knob; skinned("leverArm", arm, { keep: [] }); skinned("leverBase", g, { keep: [hit] });
  g.position.set(0.7, TOP, -0.06); g.rotation.y = -0.3;
  W.scene.add(g);
}

function buildSonar() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.14), mat({ color: 0x3a3f36 }));
  box.position.y = 0.075;
  const c = fine(32, 24);
  T.sonarCanvas = c; T.sonarTex = toTex(c);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.11), new THREE.MeshBasicMaterial({ map: T.sonarTex }));
  screen.position.set(0, 0.08, 0.076);
  g.add(box, screen);
  const data = { kind: "sonar", label: "Sonar: 1 Breath to reveal a lane of the Deep" };
  pick(box, data); pick(screen, data);
  skinned("sonar", g, { keep: [screen] }); g.position.set(-0.68, TOP, 0.27); g.rotation.y = 0.45; g.scale.setScalar(0.85);
  W.scene.add(g);
  T.sweep = 0;
}

function buildBallast() {
  T.tubes = {};
  for (const [side, z, col] of [["mother", -0.6, 0xd9a441], ["player", -0.42, 0xd8e4dc]]) {
    const g = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0xbfe0e0, transparent: true, opacity: 0.22, side: THREE.DoubleSide }));
    glass.position.y = 0.19;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10), mat({ color: col, emissive: col, emissiveIntensity: 0.15 }));
    cap.position.y = 0.37;
    const foot = cap.clone(); foot.position.y = 0.015;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 10), new THREE.MeshLambertMaterial({ color: 0x2f8d9a, emissive: 0x0b3a40, transparent: true, opacity: 0.85 }));
    water.position.y = 0.03; water.scale.y = 0.0001;
    for (let i = 1; i < 8; i++) { const tick = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.003, 0.003), mat({ color: 0x9aa })); tick.position.set(0.05, 0.03 + i * 0.04, 0); g.add(tick); }
    g.add(glass, cap, foot, water);
    const data = { kind: "ballast", side, label: side === "mother" ? "MOTHER's ballast. Eight sinks her." : "Your ballast. Eight sinks you." };
    T.tubeData = T.tubeData || {}; T.tubeData[side] = data;
    pick(glass, data);
    g.position.set(-0.8, TOP, z); g.scale.setScalar(0.85); skinned("tube_" + side, g, { keep: [water] });
    W.scene.add(g);
    T.tubes[side] = { water, level: 0 };
  }
}

function buildDial() {
  const c = fine(40, 40);
  T.dialCanvas = c; T.dialTex = toTex(c);
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.03, 14), mat({ color: 0x4a4f44 }));
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.075, 14), new THREE.MeshBasicMaterial({ map: T.dialTex }));
  face.rotation.x = -Math.PI / 2; face.position.y = 0.016;
  g.add(rim, face);
  pick(face, { kind: "air", label: "Cabin air" }); pick(rim, { kind: "air", label: "Cabin air" });
  skinned("dial", g, { keep: [face] }); g.position.set(-0.62, TOP + 0.03, -0.2); g.rotation.x = 0.6; g.scale.setScalar(0.65);
  W.scene.add(g);
  drawDial(100);
}

function drawDial(air) {
  const g = T.dialCanvas.getContext("2d"), A = (v) => Math.PI * (0.8 + 1.4 * (v / 100)), at = (a, r) => [20 + Math.cos(a) * r, 20 + Math.sin(a) * r];
  g.fillStyle = "#e2dac2"; g.fillRect(0, 0, 40, 40); const s = g.createRadialGradient(20, 20, 8, 20, 20, 20); s.addColorStop(0, "rgba(120,80,30,0)"); s.addColorStop(1, "rgba(90,55,20,.42)"); g.fillStyle = s; g.fillRect(0, 0, 40, 40);
  g.strokeStyle = "#a3271f"; g.lineWidth = 2.2; g.beginPath(); g.arc(20, 20, 15.4, A(0), A(25)); g.stroke();
  for (let v = 0; v <= 100; v += 5) { const big = v % 25 === 0; g.strokeStyle = "#1b1a16"; g.lineWidth = big ? 0.8 : 0.35; g.beginPath(); g.moveTo(...at(A(v), 16.6)); g.lineTo(...at(A(v), big ? 13.4 : 14.8)); g.stroke(); }
  drawTextC(g, "O2", 20, 10.5, "#5a4a34", 0.42); drawTextC(g, Math.round(air) + "%", 20, 26.5, air <= 25 ? "#a3271f" : "#1b1a16", 0.82);
  const a = A(air); g.strokeStyle = "#1b1a16"; g.lineWidth = 1.1; g.lineCap = "round"; g.beginPath(); g.moveTo(...at(a + Math.PI, 4)); g.lineTo(...at(a, 13.6)); g.stroke();
  g.fillStyle = "#b08a45"; g.beginPath(); g.arc(20, 20, 2, 0, 7); g.fill(); g.strokeStyle = "#4a3414"; g.lineWidth = 0.4; g.stroke();
  T.dialTex.needsUpdate = true;
}

function buildMother() {
  const g = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.18, 12), mat({ color: 0x2d2a24 }));
  housing.rotation.x = Math.PI / 2;
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), new THREE.MeshBasicMaterial({ color: 0xd9a441 }));
  lens.position.z = 0.06; lens.scale.z = 0.5;
  const iris = new THREE.Mesh(new THREE.CircleGeometry(0.035, 10), new THREE.MeshBasicMaterial({ color: 0x3a1c04 }));
  iris.position.z = 0.112;
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.04), mat({ color: 0x23211c }));
  grille.position.y = -0.22;
  g.add(housing, lens, iris, grille);
  g.position.set(0, 1.22, -1.0); skinned("lensHousing", g, { keep: [lens, iris] });
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.3), mat({ color: 0x2d2a24 })); bracket.position.set(0, 1.22, -1.12); W.scene.add(replaced(bracket));
  pick(lens, { kind: "mother", label: "MOTHER, the pod's caretaker" });
  W.scene.add(g);
  const glow = new THREE.PointLight(0xd9a441, 0.6, 2.4, 2);
  glow.position.set(0, 1.2, -0.8); W.scene.add(glow);
  T.lens = lens; T.iris = iris; T.lensGlow = glow;

  // the arm: shoulder on the wall, two segments and a claw
  const shoulder = new THREE.Group(); shoulder.position.set(0.32, 1.02, -1.15);
  const upper = new THREE.Group();
  const u = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.5), mat({ color: 0x55584c })); u.position.z = 0.25;
  upper.add(u);
  const elbow = new THREE.Group(); elbow.position.z = 0.5;
  const f = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.45), mat({ color: 0x6a6c5e })); f.position.z = 0.225;
  const claw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.05), mat({ color: 0x8a7a52 })); claw.position.z = 0.46;
  elbow.add(f, claw); upper.add(elbow); shoulder.add(upper);
  W.scene.add(shoulder);
  skinned("armClaw", claw); skinned("armElbow", elbow); skinned("armUpper", upper); skinned("armShoulder", shoulder);
  T.arm = { shoulder, upper, elbow, claw };
  armPose(0, 0);
}

// Pose the arm: yaw toward a lane, reach 0 (rest, folded up) → 1 (at the Deep row).
function armPose(yaw, reach) {
  const { shoulder, upper, elbow } = T.arm;
  shoulder.rotation.y = yaw;
  upper.rotation.x = lerp(-1.1, 0.15, reach);
  elbow.rotation.x = lerp(1.9, 0.2, reach);
}
let armState = { yaw: 0, reach: 0 };
export async function armTo(lane, reach = 1, ms = 380) {
  const from = { ...armState };
  const yaw = lane == null ? -0.25 : Math.atan2(LANE_X[lane] - 0.32, ROW_Z.deep + 1.15);
  await tween(ms, (k) => { armState = { yaw: lerp(from.yaw, yaw, k), reach: lerp(from.reach, reach, k) }; armPose(armState.yaw, armState.reach); }, ease.inOut);
}
function clawWorld() { const v = new THREE.Vector3(); T.arm.claw.getWorldPosition(v); return v; }

/* ---------- cards ---------- */
function cardRecord(card) {
  const canvas = newCardCanvas();
  const tex = toTex(canvas);
  const group = new THREE.Group();
  const faceMat = new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0x000000 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), faceMat);
  face.rotation.x = -Math.PI / 2; face.position.y = 0.002;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshLambertMaterial({ map: BACK }));
  back.rotation.x = Math.PI / 2; back.position.y = -0.0016;
  const edge = new THREE.Mesh(new THREE.BoxGeometry(CW, 0.003, CH), mat({ color: 0xbdb39a }));
  group.add(face, back, edge);
  const rec = { uid: card.uid, group, canvas, tex, face, back, faceMat, key: "", where: null, lane: -1, faceUp: true };
  for (const m of [face, back, edge]) { m.userData = { kind: "card", uid: card.uid }; W.pickables.push(m); }
  meshes.set(card.uid, rec);
  return rec;
}

function repaint(rec, card, side, board) {
  let boost = 0;
  if (board && card.zone === "Abyssal" && board[side].filter((c) => c && c.zone === "Abyssal").length >= 3) boost = 1;
  // Frenzy's rage, and +1 from each Shoaling creature beside it
  boost += card.rage || 0;
  const at = board && board[side] ? board[side].indexOf(card) : -1;
  if (at >= 0 && side !== "deep") for (const l of [at - 1, at + 1]) if (board[side][l]?.sigils?.includes("shoal")) boost++;
  if (at >= 0 && side !== "deep" && card.power > 0 && T.floor?.[at]?.id === "vent") boost++;   // the lane is hot: +1 attack
  const key = [card.name, card.power, card.hp, card.maxHp, card.sigils.join(), boost, side].join("|");
  if (key === rec.key) return;
  rec.key = key;
  paintCard(rec.canvas, card, { foe: side !== "player", hurt: card.hp < card.maxHp, boost });
  rec.tex.needsUpdate = true;
}

function disposeRec(rec) {
  rec.group.parent?.remove(rec.group);
  rec.group.traverse((m) => { if (m.isMesh) { unpick(m); m.geometry.dispose(); } });
  rec.tex.dispose();
  meshes.delete(rec.uid);
}

const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
function slotPose(side, lane, faceUp) {
  const pos = new THREE.Vector3(LANE_X[lane], TOP + 0.004, ROW_Z[side]);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, faceUp ? 0 : Math.PI));
  return { pos, q };
}

// Move a card's group to a world pose over time, optionally arcing up.
function flyTo(rec, pos, q, ms, arc = 0, slam = false) {
  const g = rec.group;
  if (g.parent !== W.scene) W.scene.attach(g);
  const p0 = g.position.clone(), q0 = g.quaternion.clone(), s0 = g.scale.x;
  return tween(ms, (k) => {
    g.position.lerpVectors(p0, pos, k);
    g.position.y += Math.sin(k * Math.PI) * arc;
    g.quaternion.slerpQuaternions(q0, q, k);
    g.scale.setScalar(lerp(s0, 1, k));
  }, slam ? ease.inOut : ease.out).then(() => { if (slam) { W.shake = 0.012; T.onSlam?.(); } });
}

// Bring every card on the table to match a board snapshot.
// deepView(l) → "card" | "blip" | "static" | "empty"
export async function syncBoard(board, deepView, { ms = 260 } = {}) {
  const seen = new Set();
  const jobs = [];
  for (const side of ["player", "mother", "deep"]) {
    for (let l = 0; l < 4; l++) {
      const c = board[side][l];
      if (!c) continue;
      seen.add(c.uid);
      let rec = meshes.get(c.uid);
      const fresh = !rec;
      if (fresh) {
        rec = cardRecord(c);
        W.scene.add(rec.group);
        if (side === "deep") { rec.group.position.copy(clawWorld()); rec.group.rotation.set(0, 0, Math.PI); }
        else { const { pos } = slotPose(side, l, true); rec.group.position.set(pos.x, pos.y + 0.25, pos.z); rec.group.scale.setScalar(0.3); }
      }
      const visible = side !== "deep" || deepView(l) === "card";
      const sideForPaint = side === "deep" ? "mother" : side;
      repaint(rec, c, sideForPaint, side === "deep" ? null : board);
      // what the back shows in the Deep
      if (side === "deep") {
        const v = deepView(l);
        rec.back.material.map = v === "static" ? STATIC : BACK;
        rec.blip = v === "blip";
      } else rec.blip = false;
      const moved = rec.where !== side || rec.lane !== l || rec.faceUp !== visible || fresh;
      rec.where = side; rec.faceMat.emissive.setScalar(W.aspect < 1 ? 0.3 : 0.14); rec.lane = l;   // a little light of its own, so a red room can't hide what it says rec.faceUp = visible;
      if (moved) {
        const { pos, q } = slotPose(side, l, visible);
        const fromHand = rec.group.parent === T.hand;
        jobs.push(flyTo(rec, pos, q, fromHand ? 520 : fresh ? 420 : ms, fromHand ? 0.16 : side === "mother" && !fresh ? 0.04 : 0.02, fromHand));
      }
    }
  }
  for (const rec of [...meshes.values()]) {
    if (rec.where === "hand" || seen.has(rec.uid)) continue;
    jobs.push(killFx(rec));
  }
  await Promise.all(jobs);
}

function killFx(rec) {
  rec.where = "dead"; rec.faceMat.emissive.setScalar(0);
  const g = rec.group;
  const p0 = g.position.clone();
  const dir = (Math.random() - 0.5) * 0.6;
  rec.faceMat.transparent = true;
  return tween(520, (k) => {
    g.position.set(p0.x + dir * k, p0.y + Math.sin(k * Math.PI) * 0.18, p0.z - 0.1 * k);
    g.rotation.z = k * 2.4 * Math.sign(dir || 1);
    g.scale.setScalar(1 - 0.5 * k);
  }, ease.out).then(() => disposeRec(rec));
}

export function cardAt(side, lane) {
  for (const rec of meshes.values()) if (rec.where === side && rec.lane === lane) return rec;
  return null;
}

export async function lunge(side, lane) {
  const rec = cardAt(side, lane);
  if (!rec) return;
  const g = rec.group, z0 = g.position.z, y0 = g.position.y;
  const dz = side === "player" ? -0.12 : 0.12;
  await tween(150, (k) => { g.position.z = z0 + dz * k; g.position.y = y0 + 0.03 * k; g.rotation.x = (side === "player" ? 0.25 : -0.25) * k; }, ease.out);
  await tween(160, (k) => { g.position.z = z0 + dz * (1 - k); g.position.y = y0 + 0.03 * (1 - k); g.rotation.x = (side === "player" ? 0.25 : -0.25) * (1 - k); }, ease.inOut);
}

export async function hitFx(side, lane) {
  const rec = cardAt(side, lane);
  if (!rec) return;
  const m = rec.faceMat;
  m.color.setRGB(1.8, 0.5, 0.4);
  const g = rec.group, x0 = g.position.x;
  await tween(220, (k) => { g.position.x = x0 + Math.sin(k * 30) * 0.008 * (1 - k); m.color.setRGB(lerp(1.8, 1, k), lerp(0.5, 1, k), lerp(0.4, 1, k)); });
}

export async function ballastFx(side) {
  W.shake = side === "player" ? 0.02 : 0.01;
}

/* ---------- inspecting a card ---------- */
// The card is lifted up to your face. Tap it to turn it over and read its
// registry entry; tap anywhere else to put it down.
const INS = { group: null, front: null, back: null, faceCv: null, regCv: null, faceTex: null, regTex: null, flipped: false, open: false, t: 0 };
function buildInspect() {
  INS.faceCv = newCardCanvas(); INS.regCv = newRegCanvas();
  INS.faceTex = toTex(INS.faceCv); INS.regTex = toTex(INS.regCv);
  INS.regTex.magFilter = INS.regTex.minFilter = THREE.LinearFilter; // the back is type, not pixels
  const g = new THREE.Group();
  const inner = new THREE.Group();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(1, 124 / 88), new THREE.MeshBasicMaterial({ map: INS.faceTex, fog: false }));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1, 124 / 88), new THREE.MeshBasicMaterial({ map: INS.regTex, fog: false }));
  back.rotation.y = Math.PI; back.position.z = -0.002;
  inner.add(front, back);
  g.add(inner);
  for (const m of [front, back]) { m.userData = { kind: "inspect" }; W.pickables.push(m); }
  g.visible = false;
  W.camera.add(g);
  Object.assign(INS, { group: g, inner, front, back });
}
// Held right up to your face: on a tall screen nearly as wide as the screen,
// with room underneath for what it does; on a wide one, left of the notes.
function inspectFit() {
  const cam = W.camera, dist = 0.5, R = 124 / 88;
  const halfH = Math.tan((cam.fov * Math.PI) / 360) * dist, halfW = halfH * cam.aspect;
  if (cam.aspect < 1) {
    const h = Math.min(halfH * 2 * 0.64, halfW * 2 * 0.94 * R);
    return { dist, s: h / R, x: 0, y: halfH * 0.8 - h / 2 }; // top edge 10% down the screen
  }
  const h = Math.min(halfH * 2 * 0.84, halfW * 2 * 0.5 * R);
  return { dist, s: h / R, x: -halfW * 0.27, y: halfH * 0.02 };
}
export const inspecting = () => INS.open;
export async function inspect(card, { foe = false } = {}) {
  if (!INS.group) buildInspect();
  paintCard(INS.faceCv, card, { foe, hurt: card.hp < (card.maxHp ?? card.hp) });
  paintRegistry(INS.regCv, card, { foe });
  INS.faceTex.needsUpdate = INS.regTex.needsUpdate = true;
  INS.flipped = false; INS.open = true;
  const { dist, s, x, y } = inspectFit();
  const g = INS.group; g.visible = true;
  INS.inner.rotation.set(0, 0, 0);
  await tween(320, (k) => { g.position.set(lerp(0, x, k), lerp(-0.4, y, k), -dist); g.scale.setScalar(s * lerp(0.4, 1, k)); g.rotation.set(lerp(-0.9, 0, k), 0, lerp(0.25, 0, k)); }, ease.out);
}
export async function flipInspect() {
  if (!INS.open) return;
  INS.flipped = !INS.flipped;
  const r0 = INS.inner.rotation.y, r1 = INS.flipped ? Math.PI : 0;
  await tween(300, (k) => { INS.inner.rotation.y = lerp(r0, r1, k); INS.inner.position.z = -Math.sin(k * Math.PI) * 0.05; }, ease.inOut);
}
export async function closeInspect() {
  if (!INS.open) return;
  INS.open = false;
  const g = INS.group, y0 = g.position.y, s0 = g.scale.x;
  await tween(240, (k) => { g.position.y = lerp(y0, -0.45, k); g.scale.setScalar(s0 * lerp(1, 0.5, k)); g.rotation.x = lerp(0, -0.8, k); }, ease.inOut);
  g.visible = false;
}
export function refitInspect() { if (INS.open) { const { dist, s, x, y } = inspectFit(); INS.group.position.set(x, y, -dist); INS.group.scale.setScalar(s); } }

/* ---------- the hand ---------- */
// How far up from the bottom the buttons and gauges reach, so a tall screen's hand sits above them.
function barClear() {
  const H = W.host.clientHeight, tops = [];
  for (const id of ["nav", "hud"]) {
    const el = document.getElementById(id);
    if (!el || el.hidden || !el.offsetHeight) continue;
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.top > H * 0.5) tops.push(r.top);
  }
  return tops.length ? H - Math.min(...tops) + 10 : 64;
}
export function layoutHand(hand, { sel = null, hover = null, poor = () => false, show = true } = {}) {
  const ids = new Set(hand.map((c) => c.uid));
  // release cards that left the hand (they're animated by syncBoard or vanish)
  for (const rec of meshes.values()) {
    if (rec.where === "hand" && !ids.has(rec.uid)) { rec.where = "limbo"; }
  }
  const cam = W.camera;
  const dist = 0.55;
  const halfH = Math.tan((cam.fov * Math.PI) / 360) * dist;
  const halfW = halfH * cam.aspect;
  const n = hand.length;
  // on a wide screen the whole card shows, a little smaller, under the board; on a tall one it can be bigger
  const tall = cam.aspect < 1;
  const scale = Math.min(0.5, (halfW * 2 * 0.86) / Math.max(1, n) / CW / 0.92, (halfH * (tall ? 0.9 : 0.4)) / CH);
  const step = Math.min(CW * scale * 1.04, (halfW * 2 * (tall ? 0.88 : 0.5)) / Math.max(1, n));   // on a wide screen it fans, between the buttons and the hint
  hand.forEach((card, i) => {
    let rec = meshes.get(card.uid);
    if (!rec) { rec = cardRecord(card); T.hand.add(rec.group); rec.group.position.set(halfW * 0.9, -halfH - 0.2, -dist); }
    if (rec.group.parent !== T.hand) T.hand.attach(rec.group);
    rec.where = "hand"; rec.lane = i;
    repaint(rec, card, "player", null);
    rec.faceMat.color.setScalar(poor(card) ? 0.66 : 1); rec.faceMat.emissive.setScalar((poor(card) ? 0.14 : 0.34) * (tall ? 1.5 : 1)); // held up close to you, away from the lamp
    const lift = i === sel ? 0.05 : i === hover ? 0.04 : 0;
    const x = (i - (n - 1) / 2) * step;
    // on tall screens, lift the hand clear of the button bar and show more of each card
    const pad = (tall ? Math.max(64, barClear()) : 14) / Math.max(1, W.host.clientHeight) * halfH * 2;
    const y = -halfH + pad + CH * scale * (tall ? 0.44 : 0.5) + lift * 2.2 + (show ? 0 : -0.4);
    const target = new THREE.Vector3(x, y, -dist + i * 0.001);
    const rot = new THREE.Euler(Math.PI / 2 - 0.25, 0, -(i - (n - 1) / 2) * 0.05);
    const q = new THREE.Quaternion().setFromEuler(rot);
    const g = rec.group;
    const p0 = g.position.clone(), q0 = g.quaternion.clone(), s0 = g.scale.x;
    tween(220, (k) => { g.position.lerpVectors(p0, target, k); g.quaternion.slerpQuaternions(q0, q, k); g.scale.setScalar(lerp(s0, scale, k)); });
  });
}

export function vanishFromHand(uid) {
  const rec = meshes.get(uid);
  if (!rec) return;
  rec.faceMat.transparent = true;
  const g = rec.group;
  tween(500, (k) => { rec.faceMat.opacity = 1 - k; g.scale.multiplyScalar(0.98); }).then(() => disposeRec(rec));
}

export function resetCards() { for (const rec of [...meshes.values()]) disposeRec(rec); }

/* ---------- gauges, highlights, idle animation ---------- */
export function setCounts(deck, bubbles) {
  T.deckCards.forEach((c, i) => { c.visible = i < Math.ceil((deck / 15) * 16) && deck > 0; });
  T.bubbles.forEach((b, i) => { b.visible = i < bubbles; });
}
export function setAir(air) { drawDial(air); }
// How much sinks each side (MOTHER's hull grows in the deeper pods).
const HULL = { mother: 8, player: 8 };
const WORDS = ["", "", "", "", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export function setHull(side, n) {
  HULL[side] = n;
  if (T.tubeData?.[side]) T.tubeData[side].label = side === "mother" ? `MOTHER's ballast. ${WORDS[n] || n} sinks her.` : `Your ballast. ${WORDS[n] || n} sinks you.`;
}
export function setBallast(side, n) {
  const tube = T.tubes[side];
  const max = HULL[side] || 8;
  const from = tube.level, to = Math.max(0.0001, (n / max) * 0.32);
  tube.level = to;
  tween(500, (k) => { tube.water.scale.y = lerp(from, to, k); tube.water.position.y = 0.03 + tube.water.scale.y / 2; tube.water.material.color.setHex(n >= max - 2 ? 0xa3271f : 0x2f8d9a); });
}
export async function pullLever() {
  await tween(160, (k) => { T.lever.rotation.x = lerp(-0.5, 0.6, k); }, ease.out);
  W.shake = 0.008;
  tween(400, (k) => { T.lever.rotation.x = lerp(0.6, -0.5, k); }, ease.inOut);
}
export function turnValve() { const r0 = T.valveTurn[0].rotation.z; tween(400, (k) => { for (const m of T.valveTurn) m.rotation.y = (m.rotation.y || 0) + 0; T.valveTurn[0].rotation.z = r0 + k * 2; T.valveTurn[1].rotation.y = k * 2; T.valveTurn[2].rotation.y = Math.PI / 2 + k * 2; }); }
export function highlight({ targets = [], pingable = [], active = {} } = {}) {
  for (const side of ["player", "mother", "deep"]) T.slots[side].forEach((m, l) => {
    const t = side === "player" && targets.includes(l);
    const p = side === "deep" && pingable.includes(l);
    m.material.color.setHex(t ? 0xffc060 : p ? 0x67e0e0 : 0xffffff);
    m.material.opacity = t || p ? 1 : side === "deep" ? 0.35 : 0.7;
  });
  T.leverKnob.material.emissive.setHex(active.end ? 0x661010 : 0x220000);
  T.deckCards.forEach((c) => { c.material[2].color.setHex(active.draw ? 0xffe0a0 : 0xffffff); });
  T.bubbles.forEach((b) => { b.material.color.setHex(active.draw ? 0xffffff : 0xc8f2f6); });
}

// Whoever's looking after this pod looks out of the lens: a pod's caretaker has its own colour.
export function setLensColour(css) {
  if (!css) { T.lensRGB = null; T.lensGlow?.color.setHex(0xd9a441); return; }
  const c = new THREE.Color(css); T.lensRGB = [c.r, c.g, c.b]; T.lensGlow?.color.copy(c);
}
export function frame(dt, now, { talking = false, watching = false, airLow = false } = {}) {
  if (INS.open && INS.inner) { INS.inner.rotation.x = Math.sin(now * 0.0013) * 0.04; INS.inner.rotation.z = Math.sin(now * 0.0009) * 0.02; }
  // sonar sweep
  T.sweep += dt * 0.004;
  const g = T.sonarCanvas.getContext("2d"), ink = airLow ? "90,140,140" : "70,255,130", sw = -Math.PI / 2 + Math.sin(T.sweep) * 1.15;
  g.fillStyle = "rgba(0,14,8,.14)"; g.fillRect(0, 0, 32, 24);
  g.strokeStyle = `rgba(${ink},.10)`; g.lineWidth = 0.18; for (const r of [7, 13, 19]) { g.beginPath(); g.arc(16, 22, r, Math.PI, 0); g.stroke(); } for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) { g.beginPath(); g.moveTo(16, 22); g.lineTo(16 + Math.sin(a) * 20, 22 - Math.cos(a) * 20); g.stroke(); }
  g.strokeStyle = `rgba(${ink},.85)`; g.lineWidth = 0.45; g.beginPath(); g.moveTo(16, 22); g.lineTo(16 + Math.cos(sw) * 19.5, 22 + Math.sin(sw) * 19.5); g.stroke();
  for (const [a, r] of [[-2.1, 12], [-1.2, 16], [-0.8, 9]]) if (Math.abs(sw - a) < 0.06) { g.fillStyle = `rgba(${ink},.9)`; g.beginPath(); g.arc(16 + Math.cos(a) * r, 22 + Math.sin(a) * r, 0.7, 0, 7); g.fill(); }
  T.sonarTex.needsUpdate = true;
  // MOTHER's lens
  const pulse = talking ? 0.55 + Math.abs(Math.sin(now * 0.012)) * 0.6 : 0.5 + Math.sin(now * 0.002) * 0.08;
  T.lensGlow.intensity = pulse;
  const [lr, lg, lb] = T.lensRGB || [0.85, 0.64, 0.25];
  T.lens.material.color.setRGB(lr * (0.8 + pulse * 0.3), lg * (0.8 + pulse * 0.3), lb * (0.8 + pulse * 0.3));
  // the iris follows the camera, or drops to the table when she is watching your cards
  const look = watching ? new THREE.Vector3(0, -0.02, 0) : new THREE.Vector3(Math.max(-0.02, Math.min(0.02, W.camera.position.x * 0.02)), Math.max(-0.02, Math.min(0.02, (W.camera.position.y - 1.5) * 0.04)), 0);
  T.iris.position.x += (look.x - T.iris.position.x) * 0.1;
  T.iris.position.y += (look.y - T.iris.position.y) * 0.1;
  // blips glow
  for (const rec of meshes.values()) {
    if (rec.where === "deep") rec.back.material.color.setScalar(rec.blip ? 0.8 + Math.sin(now * 0.005 + rec.lane) * 0.35 : 0.7);
  }
  // bubbles bob
  T.bubbles.forEach((b, i) => { b.position.y = 0.03 + i * 0.016 + Math.sin(now * 0.002 + i) * 0.003; });
}

export { LANE_X, ROW_Z, TOP };
export const getRec = (uid) => meshes.get(uid) || null;

// The row across the table is the keeper's, inside a pod.
export function setFoeLabel(name) {
  const m = T.foeMark; if (!m || m.userData.name === name) return;
  m.userData.name = name;
  m.material.map?.dispose(); m.material.map = TEX.label(name, 128, 24, "#d9a441"); m.material.needsUpdate = true;
}
