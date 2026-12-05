// world.js — the 3D pod: renderer (low-res, upscaled for chunky pixels), the
// room, lights, camera spots, tweens and picking. The card table lives in
// table.js and is added into this scene.
/* global THREE */
import { TEX, toTex, portholeView } from "./tex.js?v=m2a";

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
  const px = Math.max(1, Math.min(h / 480, w / 640));
  W.renderer.setSize(Math.floor(w / px), Math.floor(h / px), false);
  W.cv.style.width = w + "px"; W.cv.style.height = h + "px";
  W.camera.aspect = w / h;
  W.camera.updateProjectionMatrix();
  W.aspect = w / h;
  W.onResize?.();
}

// ---------- the room ----------
// Floor at y=0. The table sits at the origin; you sit on its +z side;
// MOTHER's wall is behind the table at -z.
const ROOM = { x: 2.3, z0: -1.25, z1: 2.6, y: 2.45 };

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
  for (let z = ROOM.z0 + 0.6; z < ROOM.z1; z += 1.1) {
    for (const x of [-ROOM.x + 0.06, ROOM.x - 0.06]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, ROOM.y, 0.12), ribMat); r.position.set(x, ROOM.y / 2, z); scene.add(r); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(ROOM.x * 2, 0.12, 0.12), ribMat); top.position.set(0, ROOM.y - 0.06, z); scene.add(top);
  }
  // pipes along the ceiling
  const pipeMat = mat({ color: 0x3a4a44 });
  for (const [x, y] of [[-1.5, 2.25], [-1.25, 2.3], [1.4, 2.28]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, depth, 6), pipeMat); p.rotation.x = Math.PI / 2; p.position.set(x, y, cz); scene.add(p);
  }

  // lights: a single amber lamp over the table, cold spill from the porthole
  scene.add(new THREE.AmbientLight(0x1d3a3a, 0.55));
  const lamp = new THREE.PointLight(0xffb45a, 1.6, 5.5, 1.6);
  lamp.position.set(0, 1.75, 0.05); scene.add(lamp);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 8, 1, true), mat({ color: 0x2a2a22, side: THREE.DoubleSide }));
  shade.position.set(0, 1.85, 0.05); scene.add(shade);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd28a }));
  bulb.position.set(0, 1.78, 0.05); scene.add(bulb);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.55), mat({ color: 0x111111 }));
  cord.position.set(0, 2.17, 0.05); scene.add(cord);
  const blue = new THREE.PointLight(0x2f8d9a, 0.7, 4, 2);
  blue.position.set(ROOM.x - 0.4, 1.5, 1.0); scene.add(blue);
  W.lamp = lamp; W.bulb = bulb;

  // porthole on the right wall
  W.port = portholeView();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 6, 16), mat({ color: 0x4a4f44 }));
  ring.position.set(ROOM.x - 0.02, 1.45, 1.0); ring.rotation.y = -Math.PI / 2; scene.add(ring);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.33, 16), new THREE.MeshBasicMaterial({ map: W.port.tex, fog: false }));
  glass.position.set(ROOM.x - 0.03, 1.45, 1.0); glass.rotation.y = -Math.PI / 2; scene.add(glass);
  glass.userData = { kind: "spot", spot: "porthole", label: "Porthole" };
  W.pickables.push(glass);
  W.porthole = glass;
}

// ---------- props for the other spots (puzzles arrive in part 2) ----------
export function addProp(mesh, spot, label) {
  mesh.userData = { kind: "spot", spot, label };
  mesh.traverse((m) => { if (m.isMesh) { m.userData = mesh.userData; W.pickables.push(m); } });
  W.scene.add(mesh);
  return mesh;
}

export function buildProps() {
  const g = new THREE.Group();
  // bunk on the left wall
  const bunk = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 1.9), mat({ color: 0x3b3a30 }));
  frame.position.y = 0.35;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 1.8), mat({ color: 0x6b6450 }));
  mattress.position.y = 0.58;
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.9), mat({ color: 0x2c4a48 }));
  blanket.position.set(0, 0.66, 0.4);
  bunk.add(frame, mattress, blanket);
  bunk.position.set(-ROOM.x + 0.45, 0, 1.4);
  addProp(bunk, "bunk", "Bunk");

  // valve wall: four wheels on a manifold, back-right
  const valves = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.06), mat({ color: 0x3b4741 }));
  valves.add(plate);
  W.valveWheels = [];
  for (let i = 0; i < 4; i++) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 5, 10), mat({ color: [0x8c2b25, 0x8a7a52, 0x2f6d7a, 0x5c6b3a][i] }));
    wheel.position.set(-0.39 + i * 0.26, 0.05, 0.07);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 6), mat({ color: 0x222 }));
    hub.rotation.x = Math.PI / 2; hub.position.copy(wheel.position);
    valves.add(wheel, hub);
    W.valveWheels.push(wheel);
  }
  const gauge = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), mat({ color: 0xd8d0b8 }));
  gauge.position.set(0, 0.26, 0.04); valves.add(gauge);
  valves.position.set(ROOM.x - 0.04, 1.25, -0.35); valves.rotation.y = -Math.PI / 2;
  addProp(valves, "valves", "Valve wall");

  // galley behind you: a shelf of tins and a fold-down counter
  const galley = new THREE.Group();
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.5), mat({ color: 0x4a3a28 }));
  counter.position.set(0, 0.9, 0);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.25), mat({ color: 0x4a3a28 }));
  shelf.position.set(0, 1.55, -0.12);
  galley.add(counter, shelf);
  const tinCols = [0x8a6a3a, 0x6a7a5a, 0x9a4a3a, 0x5a6a7a, 0x8a8a6a];
  for (let i = 0; i < 9; i++) {
    const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), mat({ color: tinCols[i % 5] }));
    tin.position.set(-0.6 + i * 0.15, 1.63, -0.12); galley.add(tin);
  }
  galley.position.set(0.3, 0, ROOM.z1 - 0.3); galley.rotation.y = Math.PI;
  addProp(galley, "galley", "Galley");
  return g;
}

// ---------- camera spots ----------
// "table" is seated; "stand" is the middle of the room; the rest are close-ups.
export const SPOTS = {
  table: { pos: [0, 1.36, 1.06], at: [0, 0.78, -0.44] },
  stand: { pos: [0, 1.62, 1.35], at: [0, 1.2, -1.2] },
  bunk: { pos: [-1.0, 1.35, 1.5], at: [-2.2, 0.6, 1.4] },
  valves: { pos: [1.15, 1.35, -0.3], at: [2.3, 1.25, -0.35] },
  porthole: { pos: [1.2, 1.5, 1.0], at: [2.3, 1.45, 1.0] },
  galley: { pos: [0.3, 1.5, 1.4], at: [0.3, 1.2, 2.6] },
};
// Standing in the middle, the four directions you can face.
export const FACINGS = [
  { name: "table", at: [0, 1.0, -1.2] },
  { name: "valves", at: [2.3, 1.2, -0.35] },
  { name: "porthole", at: [2.3, 1.4, 1.0] },
  { name: "galley", at: [0.3, 1.2, 2.6] },
  { name: "bunk", at: [-2.2, 0.8, 1.4] },
];

const camPos = new THREE.Vector3(...SPOTS.table.pos);
const camAt = new THREE.Vector3(...SPOTS.table.at);

// Fit the table to narrow (portrait) screens by pulling back.
function seatedFit() {
  const s = SPOTS.table;
  const fit = W.aspect < 1.25 ? Math.min(2.4, 1.25 / W.aspect) : 1;
  return {
    pos: [s.pos[0], s.at[1] + (s.pos[1] - s.at[1]) * fit, s.at[2] + (s.pos[2] - s.at[2]) * fit],
    at: s.at,
  };
}

export function seatedPose() { return seatedFit(); }

export function moveCamera(pos, at, ms = 900) {
  const p0 = camPos.clone(), a0 = camAt.clone();
  const p1 = new THREE.Vector3(...pos), a1 = new THREE.Vector3(...at);
  W.look.yaw = 0; W.look.pitch = 0;
  return tween(ms, (k) => {
    camPos.lerpVectors(p0, p1, k);
    camAt.lerpVectors(a0, a1, k);
    camPos.y += Math.sin(k * Math.PI) * 0.04; // a small step bob
  }, ease.inOut);
}
export function snapCamera(pos, at) { camPos.set(...pos); camAt.set(...at); }

function applyCamera(now) {
  const c = W.camera;
  c.position.copy(camPos);
  const dir = camAt.clone().sub(camPos);
  // small free look around the current target
  const yaw = W.look.yaw, pitch = W.look.pitch;
  dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
  dir.applyAxisAngle(right, pitch);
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
  cv.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, yaw: W.look.yaw, pitch: W.look.pitch, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", (e) => {
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 8) down.moved = true;
      if (down.moved && W.canLook?.()) {
        const lim = W.spot === "table" ? 0.45 : 0.6;
        W.look.yaw = Math.max(-lim, Math.min(lim, down.yaw - dx * 0.004));
        W.look.pitch = Math.max(-0.3, Math.min(0.3, down.pitch - dy * 0.003));
      }
      return;
    }
    const o = pickAt(e.clientX, e.clientY);
    if (o !== W.hover) { W.hover = o; W.onHover?.(o ? o.userData : null, o); }
    cv.style.cursor = o ? "pointer" : "default";
  });
  cv.addEventListener("pointerup", (e) => {
    if (!down) return;
    const moved = down.moved; down = null;
    if (moved) { if (W.spot === "table") tween(500, (k) => { W.look.yaw *= 1 - k; W.look.pitch *= 1 - k; }); return; }
    const o = pickAt(e.clientX, e.clientY);
    W.onPick?.(o ? o.userData : null, o);
  });
  cv.addEventListener("pointercancel", () => { down = null; });
}

export { ROOM, toTex };
