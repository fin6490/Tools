// world.js — the 3D pod: renderer (low-res, upscaled for chunky pixels), the
// room, lights, camera spots, tweens and picking. The card table lives in
// table.js and is added into this scene.
/* global THREE */
import { TEX, toTex, portholeView } from "./tex.js?v=m9r";

export const W = {};
const tweens = new Set();

// ---------- tweens ----------
export const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
export function tween(ms, fn, ez = ease.out) {
  return new Promise((res) => {
    const t = { start: performance.now(), ms, fn, ez, res };
    tweens.add(t);
  });
}
function runTweens(now) {
  for (const t of tweens) {
    const k = Math.min(1, (now - t.start) / t.ms);
    t.fn(t.ez(k), k);
    if (k >= 1) { tweens.delete(t); t.res(); }
  }
}
export const lerp = (a, b, k) => a + (b - a) * k;

// ---------- build ----------
export function initWorld(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.setClearColor(0x020809);
  const cv = renderer.domElement;
  cv.className = "world";
  host.appendChild(cv);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x041214, 0.16);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 40);
  scene.add(camera);

  Object.assign(W, { renderer, scene, camera, cv, host, pickables: [], hover: null, onPick: null, onHover: null, spot: "table", look: { yaw: 0, pitch: 0 }, shake: 0, lampBase: 1.6, lampDim: 1 });

  buildRoom();
  resize();
  window.addEventListener("resize", resize);
  bindPointer();

  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(64, now - last); last = now;
    runTweens(now);
    W.frame?.(dt, now);
    // lamp flicker
    const f = 1 + (Math.random() < 0.02 ? -0.5 * Math.random() : 0) + Math.sin(now * 0.003) * 0.03;
    W.lamp.intensity = W.lampBase * W.lampDim * f;
    W.moodTick?.(dt, now);
    W.port.draw(dt, W.fog || 0);
    applyCamera(now);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return W;
}

function resize() {
  const w = W.host.clientWidth, h = W.host.clientHeight;
  // Chunky pixels, but never so few that cards and the chart can't be read:
  // count in device pixels, and give a tall phone screen 560 across.
  const dpr = Math.min(3, window.devicePixelRatio || 1), dw = w * dpr, dh = h * dpr;
  const px = Math.max(1, w < h ? dw / 560 : Math.min(dh / 480, dw / 640));
  W.renderer.setSize(Math.floor(dw / px), Math.floor(dh / px), false);
  W.cv.style.width = w + "px"; W.cv.style.height = h + "px";
  W.camera.aspect = w / h;
  W.camera.updateProjectionMatrix();
  W.aspect = w / h;
  W.onResize?.();
}

// ---------- the room ----------
// Floor at y=0. The table sits at the origin; you sit on its +z side;
// MOTHER's wall is behind the table at -z.
const ROOM = { x: 3.2, z0: -2.6, z1: 4.0, y: 2.8 };

function mat(opts) { return new THREE.MeshLambertMaterial(opts); }

function buildRoom() {
  const { scene } = W;
  const wallTex = TEX.wall();
  const wallMat = mat({ map: wallTex });
  const depth = ROOM.z1 - ROOM.z0, cz = (ROOM.z0 + ROOM.z1) / 2;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x * 2, depth), mat({ map: TEX.floor() }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, cz); scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x * 2, depth), mat({ map: TEX.ceiling() }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, ROOM.y, cz); scene.add(ceil);

  const wall = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  wall(ROOM.x * 2, ROOM.y, 0, ROOM.y / 2, ROOM.z0, 0);              // MOTHER's wall
  wall(ROOM.x * 2, ROOM.y, 0, ROOM.y / 2, ROOM.z1, Math.PI);        // galley wall, behind you
  wall(depth, ROOM.y, -ROOM.x, ROOM.y / 2, cz, Math.PI / 2);        // bunk wall (left)
  wall(depth, ROOM.y, ROOM.x, ROOM.y / 2, cz, -Math.PI / 2);        // porthole wall (right)

  // ribs: the pod's curved frames
  const ribMat = mat({ color: 0x24302d });
  for (const z of [-1.95, 0.35, 3.1]) {
    for (const x of [-ROOM.x + 0.06, ROOM.x - 0.06]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, ROOM.y, 0.12), ribMat); r.position.set(x, ROOM.y / 2, z); scene.add(r); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(ROOM.x * 2, 0.12, 0.12), ribMat); top.position.set(0, ROOM.y - 0.06, z); scene.add(top);
  }
  // pipes along the ceiling
  const pipeMat = mat({ color: 0x3a4a44 });
  for (const [x, y] of [[-2.2, 2.6], [-1.95, 2.65], [2.1, 2.62]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, depth, 6), pipeMat); p.rotation.x = Math.PI / 2; p.position.set(x, y, cz); scene.add(p);
  }

  // lights: a single amber lamp over the table, cold spill from the porthole
  W.amb = new THREE.AmbientLight(0x1d3a3a, 0.55); scene.add(W.amb);
  const lamp = new THREE.PointLight(0xffb45a, 1.9, 6.5, 1.4);
  lamp.position.set(0, 2.0, 0.05); scene.add(lamp);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 8, 1, true), mat({ color: 0x2a2a22, side: THREE.DoubleSide }));
  shade.position.set(0, 2.1, 0.05); scene.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd28a }));
  bulb.position.set(0, 2.03, 0.05); scene.add(bulb);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6), mat({ color: 0x111111 }));
  cord.position.set(0, 2.48, 0.05); scene.add(cord);
  const blue = new THREE.PointLight(0x2f8d9a, 0.7, 4, 2);
  blue.position.set(ROOM.x - 0.5, 1.5, PORT_Z); scene.add(blue);
  W.lamp = lamp; W.bulb = bulb; W.shade = shade; W.cord = cord; W.blue = blue;

  // porthole on the right wall
  W.port = portholeView();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 6, 16), mat({ color: 0x4a4f44 }));
  ring.position.set(ROOM.x - 0.02, 1.45, PORT_Z); ring.rotation.y = -Math.PI / 2; scene.add(ring);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.33, 16), new THREE.MeshBasicMaterial({ map: W.port.tex, fog: false }));
  glass.position.set(ROOM.x - 0.03, 1.45, PORT_Z); glass.rotation.y = -Math.PI / 2; scene.add(glass);
  glass.userData = { kind: "spot", spot: "porthole", label: "Porthole" };
  W.pickables.push(glass);
  W.porthole = glass;

  // MOTHER's console: a cabinet from floor to ceiling behind the table. Her
  // lens and arm (table.js) are mounted on its face.
  const con = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, ROOM.y, 0.4), mat({ color: 0x232b28 }));
  body.position.y = ROOM.y / 2; con.add(body);
  const face = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.9, 0.02), mat({ color: 0x2c3632 }));
  face.position.set(0, 1.35, 0.21); con.add(face);
  for (let i = 0; i < 3; i++) { // vents (few and broad, so they don't shimmer) and tiny status lights
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.02), mat({ color: 0x151a18 }));
    v.position.set(0, 0.3 + i * 0.14, 0.21); con.add(v);
  }
  W.consoleLeds = [];
  for (let i = 0; i < 6; i++) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: i % 3 ? 0x2f6d3a : 0x8c2b25 }));
    led.position.set(-0.5 + i * 0.05, 2.15, 0.22); con.add(led); W.consoleLeds.push(led);
  }
  con.position.set(0, 0, -1.47); scene.add(con);
  // a dim red light behind the console, so the back of the room is never quite dark
  const back = new THREE.PointLight(0x8c2b25, 0.35, 3.5, 2); back.position.set(0, 2.2, ROOM.z0 + 0.5); scene.add(back);
  W.back = back;
}
const PORT_Z = 1.55;

// ---------- props for the other spots (puzzles arrive in part 2) ----------
export function addProp(mesh, spot, label) {
  mesh.userData = { kind: "spot", spot, label };
  mesh.traverse((m) => { if (m.isMesh) { m.userData = mesh.userData; W.pickables.push(m); } });
  W.scene.add(mesh);
  return mesh;
}

export function buildProps() {
  // bunk on the left wall, behind you
  const bunk = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 1.9), mat({ color: 0x3b3a30 }));
  frame.position.y = 0.35;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 1.8), mat({ color: 0x6b6450 }));
  mattress.position.y = 0.58;
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.9), mat({ color: 0x2c4a48 }));
  blanket.position.set(0, 0.66, 0.4);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.3), mat({ color: 0x7a7462 }));
  pillow.position.set(0, 0.69, -0.7);
  bunk.add(frame, mattress, blanket, pillow);
  bunk.position.set(-ROOM.x + 0.45, 0, 1.75);
  addProp(bunk, "bunk", "Bunk");

  // locker on the left wall, ahead: tall, shut, four dial wheels on the door
  // (puzzles.js). The body is open at the front, so the door can swing.
  const locker = new THREE.Group();
  const lockMat = mat({ color: 0x3d4a47 });
  const lback = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.9, 0.4), lockMat);
  lback.position.set(0, 0.95, -0.05);
  const cavity = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 1.8), mat({ color: 0x141a18 }));
  cavity.position.set(0, 0.95, 0.151);
  const lshelf = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.02, 0.1), lockMat);
  lshelf.position.set(0, 1.05, 0.2);
  locker.add(lback, cavity, lshelf);
  for (const [w, h, x, y] of [[0.04, 1.9, -0.255, 0.95], [0.04, 1.9, 0.255, 0.95], [0.55, 0.05, 0, 1.875], [0.55, 0.05, 0, 0.025]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), lockMat); f.position.set(x, y, 0.2); locker.add(f);
  }
  const door = new THREE.Group(); door.position.set(-0.25, 0, 0.26);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.8, 0.02), mat({ color: 0x46524e }));
  doorPanel.position.set(0.25, 0.97, 0);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.03), mat({ color: 0x9a9480 }));
  handle.position.set(0.44, 0.9, 0.02);
  door.add(doorPanel, handle);
  for (let i = 0; i < 4; i++) { const slot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.01), mat({ color: 0x1a201e })); slot.position.set(0.25, 1.7 - i * 0.05, 0.015); door.add(slot); }
  locker.add(door);
  locker.position.set(-ROOM.x + 0.3, 0, -0.9); locker.rotation.y = Math.PI / 2;
  addProp(locker, "locker", "Locker");
  locker.door = door; locker.inner = locker;
  W.locker = locker;

  // valve wall: four wheels on a manifold, right wall ahead
  const valves = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.06), mat({ color: 0x3b4741 }));
  valves.add(plate);
  W.valveWheels = [];
  for (let i = 0; i < 4; i++) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 5, 10), mat({ color: [0x8c2b25, 0x8a7a52, 0x2f6d7a, 0x5c6b3a][i] }));
    wheel.position.set(-0.39 + i * 0.26, 0.05, 0.07);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 6), mat({ color: 0x222222 }));
    hub.rotation.x = Math.PI / 2; hub.position.copy(wheel.position);
    valves.add(wheel, hub);
    W.valveWheels.push(wheel);
  }
  const gauge = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), mat({ color: 0xd8d0b8 }));
  gauge.position.set(0, 0.26, 0.04); valves.add(gauge);
  const pipeIn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.3, 6), mat({ color: 0x3a4a44 }));
  pipeIn.position.set(-0.45, 1.0, -0.02); valves.add(pipeIn);
  valves.position.set(ROOM.x - 0.04, 1.25, -0.85); valves.rotation.y = -Math.PI / 2;
  addProp(valves, "valves", "Valve wall");
  W.valves = valves;

  // the hatch behind you: the way out, sealed, a red standby light
  const hatch = new THREE.Group();
  const hframe = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.08, 6, 18), mat({ color: 0x4a4f44 }));
  hframe.position.y = 1.05;
  const hdoor = new THREE.Mesh(new THREE.CircleGeometry(0.5, 18), mat({ color: 0x34403c }));
  hdoor.position.set(0, 1.05, -0.01);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 5, 12), mat({ color: 0x7a6a4a }));
  wheel.position.set(0, 1.05, 0.04);
  const spokes = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.025), mat({ color: 0x7a6a4a }));
  spokes.position.copy(wheel.position);
  const spokes2 = spokes.clone(); spokes2.rotation.z = Math.PI / 2;
  const redLed = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), new THREE.MeshBasicMaterial({ color: 0xc0392b }));
  redLed.position.set(0.68, 1.6, 0.02);
  // the door leaf swings on a hinge at its left edge; behind it, the lit corridor
  const leaf = new THREE.Group(); leaf.position.set(-0.5, 0, 0);
  for (const m of [hdoor, wheel, spokes, spokes2]) { m.position.x += 0.5; leaf.add(m); }
  const beyond = new THREE.Group(); beyond.visible = false;
  for (const [r, c, z] of [[0.47, 0x24403a, 0.004], [0.34, 0x4f7a70, 0.006], [0.2, 0x9fc8b8, 0.008]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), new THREE.MeshBasicMaterial({ color: c })); m.position.set(0, 1.05, z); beyond.add(m);
  }
  hatch.add(hframe, leaf, beyond, redLed);
  const glow = new THREE.PointLight(0xc0392b, 0.4, 1.6, 2); glow.position.set(0.68, 1.6, 0.25); hatch.add(glow);
  W.hatchLeaf = leaf; W.hatchBeyond = beyond; W.hatchGlow = glow;
  hatch.position.set(-1.1, 0, ROOM.z1 - 0.02); hatch.rotation.y = Math.PI;
  addProp(hatch, "hatch", "Hatch");
  W.hatchLed = redLed;

  // galley behind you, to the right of the hatch: a shelf of tins and a counter
  const galley = new THREE.Group();
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.5), mat({ color: 0x4a3a28 }));
  counter.position.set(0, 0.9, 0);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.86, 0.46), mat({ color: 0x33302a }));
  cab.position.set(0, 0.43, 0.02);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.25), mat({ color: 0x4a3a28 }));
  shelf.position.set(0, 1.55, -0.12);
  galley.add(counter, cab, shelf);
  const tinCols = [0x8a6a3a, 0x6a7a5a, 0x9a4a3a, 0x5a6a7a, 0x8a8a6a];
  for (let i = 0; i < 9; i++) {
    const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), mat({ color: tinCols[i % 5] }));
    tin.position.set(-0.6 + i * 0.15, 1.63, -0.12); galley.add(tin);
  }
  galley.position.set(1.3, 0, ROOM.z1 - 0.3); galley.rotation.y = Math.PI;
  addProp(galley, "galley", "Galley");
}

// ---------- camera spots ----------
// "table" is seated; "stand" is the middle of the room; the rest are close-ups.
export const SPOTS = {
  table: { pos: [0, 1.76, 1.04], at: [0, 0.3, -0.52] }, // aimed a little low, so the board sits clear of the hand
  deck: { pos: [0, 1.66, 0.7], at: [0, 0.7, 0.0] },  // leaning in over a station's spread of cards
  chart: { pos: [0, 1.66, 0.74], at: [0, 0.7, -0.12] },
  stand: { pos: [0, 1.62, 1.7], at: [0, 1.1, -1.2] },
  bunk: { pos: [-1.9, 1.35, 1.8], at: [-3.0, 0.88, 1.8] },
  locker: { pos: [-1.95, 1.3, -0.9], at: [-3.0, 1.12, -0.9] },
  valves: { pos: [1.9, 1.38, -0.85], at: [3.2, 1.08, -0.85] },
  porthole: { pos: [2.1, 1.5, PORT_Z], at: [3.2, 1.45, PORT_Z] },
  galley: { pos: [1.3, 1.5, 2.75], at: [1.3, 0.95, 4.0] },
  console: { pos: [-1.15, 1.25, -0.5], at: [-0.5, 1.0, -1.26] },
  hatch: { pos: [-1.1, 1.3, 2.6], at: [-1.1, 1.05, 4.0] },
};
// Standing in the middle, the directions you can face, clockwise.
export const FACINGS = [
  { name: "table", at: [0, 1.0, -1.2] },
  { name: "valves", at: [3.2, 1.2, -0.85] },
  { name: "porthole", at: [3.2, 1.4, PORT_Z] },
  { name: "galley", at: [1.3, 1.2, 4.0] },
  { name: "hatch", at: [-1.1, 1.1, 4.0] },
  { name: "bunk", at: [-3.0, 0.8, 1.75] },
  { name: "locker", at: [-3.0, 1.1, -0.9] },
];

const camPos = new THREE.Vector3(...SPOTS.table.pos);
const camAt = new THREE.Vector3(...SPOTS.table.at);

// Fit the table to narrow (portrait) screens: widen the lens, then pull back a little.
const BASE_FOV = 55;
export function fitLens() {
  const a = W.aspect || 1.5;
  const fov = a < 1.3 ? Math.min(80, (2 * Math.atan(Math.tan((BASE_FOV * Math.PI) / 360) * 1.3 / a) * 180) / Math.PI) : BASE_FOV;
  if (Math.abs(W.camera.fov - fov) > 0.01) { W.camera.fov = fov; W.camera.updateProjectionMatrix(); }
  // horizontal half-width we have, against what the table needs
  const htan = Math.tan((fov * Math.PI) / 360) * a, need = Math.tan((BASE_FOV * Math.PI) / 360) * 1.3;
  return Math.min(1.35, Math.max(1, need / htan));
}
// On a tall screen, lean right over the table: the chart seen from above,
// the board from high up, so the cards are big and square-on.
const PORTRAIT = {
  chart: { pos: [0, 2.12, 0.86], at: [0, 0.74, -0.02] },
  table: { pos: [0, 2.3, 0.98], at: [0, 0.74, -0.1] },
  deck: { pos: [0, 1.98, 0.9], at: [0, 0.74, 0.12] },
};
function seatedFit(kind = "table") {
  // on a tall screen, lean right over the chart so it fills the view
  const fit = fitLens();
  if ((W.aspect || 1.5) < 1) return PORTRAIT[kind] || PORTRAIT.table;
  const s = SPOTS[kind] || SPOTS.table;
  return {
    pos: [s.pos[0], s.at[1] + (s.pos[1] - s.at[1]) * fit, s.at[2] + (s.pos[2] - s.at[2]) * fit],
    at: s.at,
  };
}

// Close-ups on a tall screen stand further back, so the whole thing fits across.
const PORTRAIT_SPOTS = {
  bunk: { pos: [-1.25, 1.4, 1.8], at: [-3.0, 0.88, 1.8] },
  locker: { pos: [-1.55, 1.32, -0.9], at: [-3.0, 1.12, -0.9] },
  valves: { pos: [1.3, 1.42, -0.85], at: [3.2, 1.08, -0.85] },
  galley: { pos: [1.3, 1.5, 2.3], at: [1.3, 0.95, 4.0] },
  console: { pos: [-0.95, 1.3, -0.4], at: [-0.5, 1.0, -1.26] },
  hatch: { pos: [-1.55, 1.3, 2.3], at: [-1.6, 1.1, 4.0] },
  porthole: { pos: [1.7, 1.5, 1.55], at: [3.2, 1.45, 1.55] },
};
export function spotPose(spot) { return ((W.aspect || 1.5) < 1 && PORTRAIT_SPOTS[spot]) || SPOTS[spot]; }

export function seatedPose(kind = W.tableView || "table") { return seatedFit(kind); }

export function moveCamera(pos, at, ms = 900) {
  const p0 = camPos.clone(), a0 = camPos.clone().add(lookDir());
  const p1 = new THREE.Vector3(...pos), a1 = new THREE.Vector3(...at);
  W.look.yaw = 0; W.look.pitch = 0;
  return tween(ms, (k) => {
    camPos.lerpVectors(p0, p1, k);
    camAt.lerpVectors(a0, a1, k);
    camPos.y += Math.sin(k * Math.PI) * 0.04; // a small step bob
  }, ease.inOut);
}
export function snapCamera(pos, at) { camPos.set(...pos); camAt.set(...at); }

// where the camera is really looking: the target, turned by the free look
function lookDir() {
  const dir = camAt.clone().sub(camPos);
  dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), W.look.yaw);
  const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
  dir.applyAxisAngle(right, W.look.pitch);
  return dir;
}
// Which way you're facing, in radians around the room (0 = towards the table).
export function headingNow() { const d = lookDir(); return Math.atan2(d.x, -d.z); }

function applyCamera(now) {
  const c = W.camera;
  c.position.copy(camPos);
  const dir = lookDir();
  // breathing sway, and shake on impacts
  const sway = Math.sin(now * 0.0011) * 0.004;
  c.position.y += sway;
  if (W.shake > 0) { c.position.x += (Math.random() - 0.5) * W.shake; c.position.y += (Math.random() - 0.5) * W.shake; W.shake *= 0.86; if (W.shake < 0.0005) W.shake = 0; }
  c.lookAt(c.position.clone().add(dir));
}

// ---------- pointer: hover, tap, drag to look ----------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pickAt(x, y) {
  const r = W.cv.getBoundingClientRect();
  ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, W.camera);
  const hits = ray.intersectObjects(W.pickables.filter((o) => o.visible !== false && isShown(o)), false);
  return hits.length ? hits[0].object : null;
}
function isShown(o) { let p = o; while (p) { if (p.visible === false) return false; p = p.parent; } return true; }

function bindPointer() {
  let down = null;
  const cv = W.cv;
  cv.style.touchAction = "none";
  cv.addEventListener("pointerdown", (e) => {
    if (e.button === 2) return;
    const d = { x: e.clientX, y: e.clientY, yaw: W.look.yaw, pitch: W.look.pitch, moved: false, long: false };
    // hold still on something to inspect it
    d.timer = setTimeout(() => { if (down === d && !d.moved) { const o = pickAt(d.x, d.y); if (o && W.onLongPress?.(o.userData, o)) d.long = true; } }, 450);
    down = d;
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener("contextmenu", (e) => { e.preventDefault(); const o = pickAt(e.clientX, e.clientY); if (o) W.onLongPress?.(o.userData, o); });
  cv.addEventListener("pointermove", (e) => {
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 8) down.moved = true;
      if (down.moved && W.canLook?.()) {
        const free = W.lookMode === "free";
        const lim = W.lookMode === "seated" ? 0.6 : 0.9;
        const yaw = down.yaw - dx * 0.005;
        W.look.yaw = free ? yaw : Math.max(-lim, Math.min(lim, yaw));
        W.look.pitch = Math.max(-0.45, Math.min(0.45, down.pitch - dy * 0.004));
      }
      return;
    }
    const o = pickAt(e.clientX, e.clientY);
    if (o !== W.hover) { W.hover = o; W.onHover?.(o ? o.userData : null, o); }
    cv.style.cursor = o ? "pointer" : "default";
  });
  cv.addEventListener("pointerup", (e) => {
    if (!down) return;
    clearTimeout(down.timer);
    const moved = down.moved, long = down.long; down = null;
    if (long) return;
    if (moved) { W.onLooked?.(); return; }
    const o = pickAt(e.clientX, e.clientY);
    W.onPick?.(o ? o.userData : null, o);
  });
  cv.addEventListener("pointercancel", () => { if (down) clearTimeout(down.timer); down = null; });
}

// Ease the free look back to straight ahead (used when you ask for it).
export function recentre(ms = 500) { const y0 = W.look.yaw, p0 = W.look.pitch; return tween(ms, (k) => { W.look.yaw = y0 * (1 - k); W.look.pitch = p0 * (1 - k); }); }

export { ROOM, PORT_Z, toTex };
