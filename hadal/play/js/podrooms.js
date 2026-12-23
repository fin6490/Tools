// podrooms.js — every pod is built like yours, the same shell, the same table,
// the same lamp. What's in it is someone else's. When you go into a pod, your
// cabin's own things are put away and the pod's are set out in the same places
// (by the bunk, the locker, the valve wall, the galley, the hatch), so the same
// walking about works in every pod. Uses the page's global THREE.
/* global THREE */
import { fine, worn } from "./font.js?v=n0l";
import { W, ROOM, toTex, skinned, dressRoom } from "./world.js?v=n0l";

const mat = (o) => new THREE.MeshLambertMaterial(o);
const basic = (o) => new THREE.MeshBasicMaterial(o);
function cnv(w, h, draw) { const c = fine(w, h); const g = c.getContext("2d"); draw(g, w, h); return toTex(c); }
function txt(g, s, x, y, size, col, align = "center") { g.fillStyle = col; g.font = `600 ${size}px "Zilla Slab", Georgia, serif`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y); }
const speckle = worn;
function box(w, h, d, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === "number" ? mat({ color: m }) : m); o.position.set(x, y, z); return o; }
function cyl(r, h, m, x = 0, y = 0, z = 0, seg = 8) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), typeof m === "number" ? mat({ color: m }) : m); o.position.set(x, y, z); return o; }
function plane(w, h, m, x = 0, y = 0, z = 0, ry = 0) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry; return o; }
const LEFT = Math.PI / 2, RIGHT = -Math.PI / 2, BACK = Math.PI;

const R = { rooms: {}, now: null, parts: {} };
export const roomNow = () => R.now;
export const part = (key, name) => R.parts[key]?.[name];
export const roomGroup = (key) => R.rooms[key]?.group;

// A prop at one of the spots: tap it from the middle of the room to walk over.
function at(room, spot, g, label) {
  g.traverse((m) => { if (m.isMesh) { m.userData = { kind: "spot", spot, label, pod: room.key }; W.pickables.push(m); } });
  room.group.add(g);
  return g;
}
// the modelled piece called name (rooms.py) takes the place of g's plain shapes, all but the ones to keep
const sk = (room, name, g, ...keep) => skinned(name, g, { pack: room.key, world: true, keep });
const pc = (room, name, g, ...keep) => skinned(name, g, { pack: room.key, keep });
// The pod's own door, where your hatch would be: the way back to the corridor.
function door(room, col, label) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.08, 6, 18), mat({ color: 0x4a4f44 })); frame.position.y = 1.05;
  const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.5, 18), mat({ map: cnv(64, 64, (c, w, h) => { speckle(c, w, h, col); txt(c, "CORRIDOR", 32, 22, 8, "rgba(240,236,220,.85)"); c.strokeStyle = "#5a5040"; c.lineWidth = 3; c.beginPath(); c.arc(32, 40, 9, 0, 7); c.stroke(); }) }));
  leaf.position.set(0, 1.05, 0.01);
  g.add(frame, leaf);
  g.position.set(-1.1, 0, ROOM.z1 - 0.03); g.rotation.y = BACK;
  sk(room, "door", g);
  return at(room, "hatch", g, label || "The door back to the corridor");
}

// ---------- shapes softer than a box ----------
// A box with rounded edges and corners.
function rbox(w, h, d, r, m, x = 0, y = 0, z = 0) {
  r = Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  const b = r * 0.6, sw = w - 2 * b, sh = h - 2 * b, rr = Math.max(0.0005, Math.min(r - b, sw / 2 - 0.0005, sh / 2 - 0.0005));
  const s = new THREE.Shape(), x0 = -sw / 2, y0 = -sh / 2;
  s.moveTo(x0 + rr, y0); s.lineTo(x0 + sw - rr, y0); s.quadraticCurveTo(x0 + sw, y0, x0 + sw, y0 + rr);
  s.lineTo(x0 + sw, y0 + sh - rr); s.quadraticCurveTo(x0 + sw, y0 + sh, x0 + sw - rr, y0 + sh);
  s.lineTo(x0 + rr, y0 + sh); s.quadraticCurveTo(x0, y0 + sh, x0, y0 + sh - rr);
  s.lineTo(x0, y0 + rr); s.quadraticCurveTo(x0, y0, x0 + rr, y0);
  const dd = Math.max(0.0005, d - 2 * b);
  const g = new THREE.ExtrudeGeometry(s, { depth: dd, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 3 });
  g.translate(0, 0, -dd / 2);
  const o = new THREE.Mesh(g, typeof m === "number" ? mat({ color: m }) : m); o.position.set(x, y, z); return o;
}
// Turned on a lathe: pts are [radius, height] from the bottom up.
function lathe(pts, m, x = 0, y = 0, z = 0, seg = 14) {
  const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(0.0001, r), h)), seg), typeof m === "number" ? mat({ color: m, side: THREE.DoubleSide }) : m);
  o.position.set(x, y, z); return o;
}
// A rounded rod between two points.
function rod(a, b, r, m, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len), 3, seg), typeof m === "number" ? mat({ color: m }) : m);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return o;
}
// A soft tube along a path (cables, tubing, hooks).
function tube(pts, r, m, seg = 24) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(c, seg, r, 5, false), typeof m === "number" ? mat({ color: m }) : m);
}
function ball(r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 10) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)), typeof m === "number" ? mat({ color: m }) : m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o;
}
// A flat outline, given thickness. pts in the plane it faces; it's then turned to face the room.
function slab(pts, depth, m, { holes = [], bevel = 0.006 } = {}) {
  const s = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([u, v]) => new THREE.Vector2(u, v))));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 8 });
  g.translate(0, 0, -depth / 2);
  return new THREE.Mesh(g, typeof m === "number" ? mat({ color: m }) : m);
}
const arc = (cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
// an arched panel, w wide and h tall, its curve rising from the shoulders
const archPts = (w, h, rise) => [[-w / 2, 0], [w / 2, 0], [w / 2, h - rise], ...arc(0, h - rise, w / 2, 0, Math.PI, 12).slice(1, -1), [-w / 2, h - rise]];
const faceZ = (o) => { o.rotation.y = LEFT; return o; };  // a slab built facing +z, turned to face the room from the bunk wall
const faceX = (o) => { o.rotation.y = RIGHT; return o; }; // ... from the valve wall

// ---------- the Nursery ----------
function nursery(room) {
  const pink = 0xe8c8d8, cream = 0xf0e8d8, blue = 0xa8c8e0, white = 0xf6f2ff, brass = 0xd8b048;
  // two cots by the bunk wall, a mobile of tin fish over them
  const cots = new THREE.Group();
  for (const z of [1.15, 2.35]) {
    const cot = new THREE.Group();
    cot.add(rbox(0.6, 0.05, 0.98, 0.02, cream, 0, 0.42, 0));
    cot.add(rbox(0.56, 0.1, 0.94, 0.045, white, 0, 0.495, 0));
    cot.add(rbox(0.36, 0.08, 0.2, 0.04, 0xfcf8ff, 0, 0.58, -0.33));
    cot.add(rbox(0.58, 0.05, 0.58, 0.025, z < 2 ? blue : pink, 0, 0.56, 0.17));
    cot.add(rbox(0.58, 0.03, 0.09, 0.014, 0xfcf8ff, 0, 0.58, -0.13));
    // the head and foot: arched boards between round posts with knobs on
    for (const e of [-0.48, 0.48]) {
      const end = slab(archPts(0.56, 0.42, 0.1), 0.025, cream); end.position.set(0, 0.45, e); cot.add(end);
      for (const x of [-0.3, 0.3]) { cot.add(cyl(0.024, 0.9, cream, x, 0.45, e, 10), ball(0.036, cream, x, 0.92, e)); cot.add(ball(0.03, 0x9aa0a8, x, 0.03, e)); }
    }
    // the sides: a rail top and bottom, spindles between
    for (const x of [-0.3, 0.3]) {
      cot.add(rod([x, 0.84, -0.46], [x, 0.84, 0.46], 0.016, cream), rod([x, 0.45, -0.46], [x, 0.45, 0.46], 0.012, cream));
      for (let k = 0; k < 8; k++) cot.add(cyl(0.009, 0.38, cream, x, 0.645, -0.385 + k * 0.11, 6));
    }
    const card = plane(0.22, 0.12, mat({ map: cnv(32, 16, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 32, 16); txt(c, z < 2 ? "No. 11" : "No. 12", 16, 8, 7, "#334"); }) }), 0.325, 0.7, z < 2 ? 0.42 : -0.42, LEFT); // side by side where the two cots meet, so you can read both at once
    cot.add(card); (R.parts.nursery.cards ||= []).push(card);
    cot.position.set(-2.8, 0, z); cots.add(cot);
  }
  const mobile = new THREE.Group(); mobile.position.set(-2.8, 1.5, 1.75);
  const wire = 0x9a9a9a;
  mobile.add(cyl(0.005, 1.2, wire, 0, 0.6, 0, 4), rod([0, 0, -0.4], [0, 0, 0.4], 0.006, wire), rod([-0.12, 0.02, 0], [0.12, 0.02, 0], 0.005, wire), ball(0.02, brass, 0, 0.02, 0));
  R.parts.nursery.fish = [];
  // fish from the left as you face the cots (the door end is on your left)
  const tailPts = [[0, 0], [0.055, 0.04], [0.045, 0], [0.055, -0.04]];
  for (let k = 0; k < 4; k++) {
    const z = 0.33 - k * 0.22, y = -0.16 - (k % 2) * 0.06, col = [0xe0c040, 0x4a80e0, 0xe05050, 0x50b060][k];
    const f = ball(0.055, col, 0, y, z, 0.32, 0.62, 1.25);
    const tail = slab(tailPts, 0.012, mat({ color: col }), { bevel: 0.002 }); tail.rotation.y = -Math.PI / 2; tail.position.set(0, y, z + 0.06);
    mobile.add(f, tail, cyl(0.003, 0.16 + (k % 2) * 0.06, wire, 0, y / 2, z, 3), ball(0.008, 0x1a1a1a, 0.017, y + 0.008, z - 0.045), ball(0.008, 0x1a1a1a, -0.017, y + 0.008, z - 0.045)); R.parts.nursery.fish.push(f);
  }
  cots.add(mobile); R.parts.nursery.mobile = mobile;
  const tins = mobile.children.filter((o) => R.parts.nursery.fish.some((f) => f.position.y === o.position.y && f.position.z === o.position.z) || R.parts.nursery.fish.includes(o) || Math.abs(o.position.x) === 0.017 || o.geometry.type === "ExtrudeGeometry");
  pc(room, "mobile", mobile, ...tins); sk(room, "cots", cots, mobile, ...R.parts.nursery.cards);
  at(room, "bunk", cots, "The cots");
  // the toy chest where the locker would be, ducks round the sides, a lid on top
  const chest = new THREE.Group();
  const duckTex = cnv(48, 32, (c, w, h) => { speckle(c, w, h, "#c89060", 80); c.fillStyle = "#a8743e"; c.fillRect(0, 0, w, 3); c.fillRect(0, h - 3, w, 3); for (let i = 0; i < 3; i++) { const x = 8 + i * 16; c.fillStyle = "#f0d040"; c.fillRect(x, 14, 8, 6); c.fillRect(x + 5, 10, 4, 5); c.fillStyle = "#e07a20"; c.fillRect(x + 9, 12, 2, 2); c.fillStyle = "#222"; c.fillRect(x + 6, 11, 1, 1); } });
  chest.add(box(0.5, 0.42, 0.9, mat({ map: duckTex }), -2.9, 0.25, -0.9));
  for (const [dz, dx] of [[-0.45, -0.25], [-0.45, 0.25], [0.45, -0.25], [0.45, 0.25]]) chest.add(cyl(0.03, 0.46, 0xb07a4a, -2.9 + dx, 0.24, -0.9 + dz, 8));
  chest.add(rbox(0.56, 0.05, 0.96, 0.02, 0xa06a3a, -2.9, 0.03, -0.9));
  const lid = rbox(0.54, 0.05, 0.94, 0.022, 0xb07a4a, -2.9, 0.48, -0.9); chest.add(lid); R.parts.nursery.lid = lid;
  pc(room, "lid", lid); sk(room, "chest", chest, lid);
  at(room, "locker", chest, "The toy chest");
  // a growth chart on the valve wall, and a music box on a shelf
  const wall = new THREE.Group();
  const chart = plane(0.5, 1.3, mat({ map: cnv(32, 96, (c, w, h) => { c.fillStyle = "#f4ecd8"; c.fillRect(0, 0, w, h); c.fillStyle = "#c88"; for (let y = 6; y < h; y += 6) c.fillRect(0, y, y % 18 ? 4 : 8, 1); c.fillStyle = "#335"; for (let i = 0; i < 12; i++) { const y = 70 - (i % 4) * 9; c.fillRect(10 + (i % 3) * 6, y, 5, 1); } txt(c, "GROWTH", 16, 4, 6, "#a55"); }) }), 3.17, 1.3, -1.25, RIGHT);
  const frame = faceX(slab([[-0.28, -0.68], [0.28, -0.68], [0.28, 0.68], [-0.28, 0.68]], 0.02, 0xe8c8d8, { holes: [[[-0.25, -0.65], [0.25, -0.65], [0.25, 0.65], [-0.25, 0.65]]] })); frame.position.set(3.175, 1.3, -1.25);
  const shelf = rbox(0.25, 0.03, 0.6, 0.01, cream, 3.07, 1.0, -0.45);
  const bracket = (z) => { const b = slab([[0, 0], [0, -0.14], [-0.16, 0]], 0.02, cream); b.position.set(3.19, 0.985, z); return b; };
  // the music box: a little chest with a domed lid, and its brass key beside it
  const mbox = new THREE.Group(); mbox.position.set(3.05, 1.07, -0.45);
  mbox.add(rbox(0.16, 0.08, 0.12, 0.012, 0xa06a3a, 0, -0.01, 0));
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12, 1, false, 0, Math.PI), mat({ color: 0x8a5428 })); dome.rotation.z = Math.PI / 2; dome.position.y = 0.03; mbox.add(dome);
  mbox.add(rbox(0.17, 0.012, 0.125, 0.004, brass, 0, 0.032, 0), ball(0.012, brass, 0, 0.09, 0));
  R.parts.nursery.musicbox = mbox;
  const key = new THREE.Group(); key.position.set(2.96, 1.1, -0.45);
  key.add(cyl(0.006, 0.05, brass, 0, -0.01, 0, 6)); const bow = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 5, 12), mat({ color: brass })); bow.position.y = 0.025; bow.rotation.y = Math.PI / 2; key.add(bow);
  R.parts.nursery.key = key;
  wall.add(chart, frame, shelf, bracket(-0.65), bracket(-0.25), mbox, key);
  pc(room, "musicbox", mbox); pc(room, "key", key); sk(room, "wallN", wall, chart, mbox, key);
  at(room, "valves", wall, "The growth chart");
  // a little round tea table laid for four, and a rocking horse by the galley
  const tea = new THREE.Group();
  tea.add(cyl(0.36, 0.025, pink, 1.3, 0.43, 3.4, 20), lathe([[0.4, 0.3], [0.385, 0.36], [0.37, 0.43]], mat({ color: 0xf8e8f0, side: THREE.DoubleSide }), 1.3, 0, 3.4, 20));
  tea.add(lathe([[0.16, 0], [0.16, 0.02], [0.05, 0.05], [0.035, 0.2], [0.05, 0.42]], pink, 1.3, 0, 3.4, 12));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.4, cx = 1.3 + Math.cos(a) * 0.22, cz = 3.4 + Math.sin(a) * 0.22;
    tea.add(cyl(0.045, 0.006, 0xffffff, cx, 0.446, cz, 12), lathe([[0.018, 0], [0.028, 0.01], [0.032, 0.04], [0.03, 0.045]], 0xffffff, cx, 0.449, cz, 10));
    const sx = 1.3 + Math.cos(a) * 0.52, sz = 3.4 + Math.sin(a) * 0.52;
    tea.add(cyl(0.1, 0.03, k % 2 ? blue : pink, sx, 0.25, sz, 12), cyl(0.012, 0.25, cream, sx, 0.125, sz, 6));
  }
  const pot = new THREE.Group(); pot.position.set(1.3, 0.445, 3.4);
  pot.add(ball(0.07, 0xffffff, 0, 0.06, 0, 1, 0.8, 1), ball(0.015, pink, 0, 0.125, 0), rod([0.06, 0.05, 0], [0.11, 0.11, 0], 0.01, 0xffffff));
  const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 5, 12, Math.PI * 1.2), mat({ color: 0xffffff })); hdl.position.set(-0.075, 0.07, 0); hdl.rotation.z = Math.PI * 0.6; pot.add(hdl);
  tea.add(pot);
  // the horse: rounded body on curved rockers, a mane and a red saddle
  const horse = new THREE.Group(); horse.position.set(2.3, 0, 3.3);
  const dapple = 0xece4d4;
  horse.add(rod([0, 0.6, -0.17], [0, 0.61, 0.15], 0.095, dapple, 10));
  horse.add(rod([0, 0.64, 0.14], [0, 0.8, 0.22], 0.062, dapple, 8), rod([0, 0.82, 0.21], [0, 0.78, 0.35], 0.048, dapple, 8), ball(0.045, 0xd8ccb8, 0, 0.765, 0.37, 1, 0.9, 1));
  horse.add(ball(0.012, 0x222222, 0.042, 0.83, 0.28), ball(0.012, 0x222222, -0.042, 0.83, 0.28));
  for (const x of [-0.025, 0.025]) horse.add(rod([x, 0.86, 0.22], [x, 0.92, 0.2], 0.012, dapple));
  horse.add(tube([[0, 0.88, 0.2], [0, 0.82, 0.15], [0, 0.73, 0.11], [0, 0.68, 0.08]], 0.024, 0x6a3a1a, 10));
  horse.add(tube([[0, 0.6, -0.25], [0, 0.55, -0.3], [0, 0.45, -0.31]], 0.02, 0x6a3a1a, 8));
  horse.add(rbox(0.19, 0.04, 0.16, 0.015, 0xb83030, 0, 0.69, -0.02));
  for (const zz of [-0.13, 0.12]) for (const xx of [-0.05, 0.05]) horse.add(rod([xx, 0.56, zz], [xx * 1.6, 0.07, zz * 1.45], 0.02, dapple));
  const span = 1.0;
  for (const xx of [-0.11, 0.11]) {
    const rock = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.016, 5, 20, span), mat({ color: 0x8a4a2a }));
    rock.rotation.set(0, Math.PI / 2, -Math.PI / 2 - span / 2); rock.position.set(xx, 0.64, 0);
    horse.add(rock);
  }
  horse.add(rod([-0.11, 0.085, 0.28], [0.11, 0.085, 0.28], 0.012, 0x8a4a2a), rod([-0.11, 0.085, -0.28], [0.11, 0.085, -0.28], 0.012, 0x8a4a2a));
  tea.add(horse);
  sk(room, "horse", horse); sk(room, "tea", tea, horse);
  at(room, "galley", tea, "The tea table");
  door(room, "#a8c8e0");
}

// ---------- the Chapel ----------
function chapel(room) {
  const wood = 0x5a3a22, dark = 0x3a2414, brass = 0xc8a048, stone = 0x9a9488;
  const pews = new THREE.Group();
  // pew ends: a scrolled top, cut from one board
  const endPts = [[0, 0], [0.5, 0], [0.5, 0.48], [0.44, 0.52], [0.08, 0.95], ...arc(0.04, 0.95, 0.04, 0, Math.PI, 6).slice(1, -1), [0, 0.95]];
  for (const z of [1.0, 2.1]) {
    pews.add(rbox(0.46, 0.05, 1.56, 0.015, wood, -2.75, 0.45, z));
    const back = rbox(0.05, 0.48, 1.56, 0.015, wood, -2.98, 0.74, z); back.rotation.z = -0.08; pews.add(back);
    pews.add(rbox(0.08, 0.04, 1.56, 0.012, dark, -2.96, 0.99, z), rbox(0.14, 0.04, 1.5, 0.01, dark, -2.6, 0.12, z));
    for (const e of [-0.79, 0.79]) { const end = slab(endPts, 0.05, dark); end.position.set(-3.02, 0, z + e); pews.add(end); }
    pews.add(rbox(0.17, 0.035, 0.12, 0.008, 0x8a2020, -2.62, 0.49, z - 0.4), rbox(0.15, 0.03, 0.11, 0.008, 0x2a3a5a, -2.62, 0.49, z + 0.25));
  }
  sk(room, "pews", pews);
  at(room, "bunk", pews, "The pews");
  // the hymn board where the locker would be: an arched board, candles either side
  const board = new THREE.Group();
  const back = faceZ(slab(archPts(0.78, 1.42, 0.39), 0.05, wood)); back.position.set(-3.13, 0.6, -0.9); board.add(back);
  const trim = faceZ(slab([...archPts(0.84, 1.48, 0.42)], 0.02, dark)); trim.position.set(-3.16, 0.57, -0.9); board.add(trim);
  board.add(ball(0.04, brass, -3.1, 2.1, -0.9));
  const nums = plane(0.62, 1.1, mat({ map: cnv(48, 84, (c, w, h) => { c.fillStyle = "#2a1a10"; c.fillRect(0, 0, w, h); txt(c, "HYMNS", 24, 7, 7, "#c8a040"); for (let i = 0; i < 4; i++) { c.fillStyle = "#e8dcc0"; c.fillRect(6, 14 + i * 17, 36, 13); txt(c, ["4108", "4109", "4110", "· · · ·"][i], 24, 21 + i * 17, 9, "#2a1a10"); } }) }), -3.08, 1.25, -0.9, LEFT);
  board.add(nums); R.parts.chapel.board = nums;
  for (const zz of [-1.25, -0.55]) {
    board.add(lathe([[0.05, 0], [0.05, 0.01], [0.015, 0.03], [0.012, 0.1], [0.03, 0.12], [0.032, 0.13]], brass, -2.95, 0.86, zz, 10));
    board.add(lathe([[0.02, 0], [0.02, 0.17], [0.012, 0.185], [0.003, 0.19]], 0xf0e8d0, -2.95, 0.99, zz, 8));
    board.add(lathe([[0.0, 0], [0.012, 0.015], [0.009, 0.035], [0.0, 0.06]], basic({ color: 0xffc860 }), -2.95, 1.17, zz, 8));
  }
  board.add(rbox(0.22, 0.04, 0.92, 0.012, wood, -2.98, 0.84, -0.9));
  for (const zz of [-1.3, -0.5]) { const br = slab([[0, 0], [0.18, 0], [0, -0.16]], 0.025, dark); br.position.set(-3.08, 0.82, zz); board.add(br); }
  sk(room, "board", board, nums);
  at(room, "locker", board, "The hymn board");
  // the organ on the valve wall: a case, a carved top, pipes in a fan, a bench
  const organ = new THREE.Group();
  organ.add(rbox(0.4, 0.8, 1.2, 0.02, wood, 3.0, 0.4, -0.85), rbox(0.44, 0.06, 1.26, 0.02, dark, 3.0, 0.82, -0.85));
  organ.add(rbox(0.2, 0.05, 1.0, 0.012, 0x2a1a10, 2.75, 0.82, -0.85));
  const front = plane(0.95, 0.55, mat({ map: cnv(48, 28, (c, w, h) => { c.fillStyle = "#4a2e1a"; c.fillRect(0, 0, w, h); c.strokeStyle = "#2e1a0e"; c.lineWidth = 2; for (let i = 0; i < 3; i++) c.strokeRect(3 + i * 15, 4, 12, 20); }) }), 2.795, 0.42, -0.85, RIGHT);
  organ.add(front);
  organ.add(rbox(0.06, 0.24, 0.5, 0.01, dark, 2.9, 1.0, -0.85));
  const pipeMat = mat({ color: 0xb8a060 });
  for (let k = 0; k < 9; k++) {
    const t = Math.sin((k / 8) * Math.PI), h = 0.55 + t * 0.75, z = -1.35 + k * 0.125, r = 0.035 + t * 0.012;
    organ.add(lathe([[0.004, 0], [r, 0.12], [r, h]], pipeMat, 3.08, 0.86, z, 10));
    organ.add(box(0.01, 0.035, r * 1.1, 0x2a2010, 3.08 - r, 1.0, z));
  }
  for (let k = 0; k < 10; k++) organ.add(box(0.01, 0.01, 0.07, 0x1a1a1a, 2.66, 0.85, -1.27 + k * 0.095));
  organ.add(rbox(0.3, 0.05, 0.8, 0.015, wood, 2.3, 0.45, -0.85));
  for (const [dx, dz] of [[-0.12, -0.35], [0.12, -0.35], [-0.12, 0.35], [0.12, 0.35]]) organ.add(cyl(0.02, 0.45, dark, 2.3 + dx, 0.22, -0.85 + dz, 6));
  sk(room, "organ", organ);
  at(room, "valves", organ, "The organ");
  // the font by the galley: a carved stone bowl on a stem, eight-sided
  const font = new THREE.Group();
  const stoneMat = mat({ color: stone, flatShading: true, side: THREE.DoubleSide });
  font.add(lathe([[0.3, 0], [0.3, 0.07], [0.2, 0.1], [0.15, 0.14], [0.13, 0.48], [0.18, 0.53], [0.34, 0.62], [0.43, 0.7], [0.45, 0.86], [0.41, 0.88], [0.38, 0.86], [0.37, 0.66], [0.3, 0.62], [0.0, 0.6]], stoneMat, 1.3, 0, 3.3, 8));
  font.add(lathe([[0.46, 0.78], [0.47, 0.8], [0.46, 0.82]], mat({ color: 0x8a8478, flatShading: true }), 1.3, 0, 3.3, 8));
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.37, 16), mat({ color: 0x6a7470, emissive: 0x1a2220 })); water.rotation.x = -Math.PI / 2; water.position.set(1.3, 0.84, 3.3); font.add(water); R.parts.chapel.water = water;
  font.add(plane(0.3, 0.08, mat({ map: cnv(48, 12, (c) => { c.fillStyle = "#b89a50"; c.fillRect(0, 0, 48, 12); txt(c, "THE MERIDIAN TRUST", 24, 6, 5, "#3a2a10"); }) }), 1.3, 0.4, 3.155, BACK));
  font.add(cyl(0.5, 0.03, 0x6a6458, 1.3, 0.015, 3.3, 8));
  sk(room, "water", water); sk(room, "font", font, water);
  at(room, "galley", font, "The font");
  door(room, "#5a4030");
}

// ---------- the Larder ----------
function larder(room) {
  const steel = 0x8a9aa4, frost = 0xd8eef8, dsteel = 0x5a6a74;
  const shelves = new THREE.Group();
  for (let s = 0; s < 4; s++) { shelves.add(rbox(0.42, 0.025, 1.9, 0.008, steel, -2.95, 0.3 + s * 0.45, 1.75), box(0.02, 0.05, 1.9, steel, -2.745, 0.32 + s * 0.45, 1.75)); }
  for (const z of [0.81, 2.69]) for (const x of [-3.15, -2.75]) shelves.add(box(0.035, 1.75, 0.035, dsteel, x, 0.87, z));
  const tinTex = cnv(32, 16, (c) => { c.fillStyle = "#b8b8b0"; c.fillRect(0, 0, 32, 16); c.fillStyle = "#c03030"; c.fillRect(0, 5, 32, 6); txt(c, "PROTEIN", 16, 8, 5, "#fff"); });
  const tinMat = mat({ map: tinTex }), lidMat = mat({ color: 0xd0d0c8 }), jarMat = mat({ color: 0xc8d8c0, transparent: true, opacity: 0.6 }), pickled = mat({ color: 0x8a6a3a });
  for (let s = 0; s < 4; s++) for (let k = 0; k < 9; k++) {
    if ((s * 9 + k) % 7 === 3) continue;
    const x = -2.88 + (k % 2) * 0.1, y = 0.38 + s * 0.45 - 0.065, z = 0.95 + k * 0.2;
    if ((s * 9 + k) % 5 === 1) { // a jar of something, not a tin
      shelves.add(lathe([[0.045, 0], [0.05, 0.02], [0.05, 0.12], [0.035, 0.14], [0.035, 0.155]], jarMat, x, y, z, 10), cyl(0.04, 0.09, pickled, x, y + 0.06, z, 8), cyl(0.038, 0.02, 0x7a6a50, x, y + 0.16, z, 10));
    } else {
      shelves.add(cyl(0.05, 0.12, tinMat, x, y + 0.065, z, 12), cyl(0.052, 0.008, lidMat, x, y + 0.128, z, 12), cyl(0.052, 0.008, lidMat, x, y + 0.004, z, 12));
    }
  }
  R.parts.larder.shelves = shelves;
  sk(room, "shelves", shelves);
  at(room, "bunk", shelves, "The shelves of tins");
  // the cold room door, where the locker would be: a frame, hinges, a lever handle
  const cold = new THREE.Group();
  cold.add(box(0.08, 2.0, 1.0, mat({ map: cnv(32, 64, (c, w, h) => { speckle(c, w, h, "#9aaab4", 120); c.fillStyle = "rgba(240,250,255,.7)"; for (let i = 0; i < 60; i++) c.fillRect(Math.random() < 0.5 ? Math.random() * 5 | 0 : w - 5 + (Math.random() * 5 | 0), Math.random() * h | 0, 2, 2); txt(c, "COLD", 16, 12, 7, "#234"); txt(c, "ROOM", 16, 20, 7, "#234"); }) }), -3.12, 1.0, -0.9));
  const jamb = faceZ(slab([[-0.56, 0], [0.56, 0], [0.56, 2.1], [-0.56, 2.1]], 0.06, dsteel, { holes: [[[-0.5, 0.02], [0.5, 0.02], [0.5, 2.02], [-0.5, 2.02]]] })); jamb.position.set(-3.1, 0, -0.9); cold.add(jamb);
  for (const y of [0.45, 1.6]) cold.add(cyl(0.03, 0.22, 0x3a3a3a, -3.06, y, -1.38, 8), rbox(0.03, 0.12, 0.18, 0.01, 0x4a4a4a, -3.07, y, -1.3));
  const handle = new THREE.Group(); handle.position.set(-3.03, 1.0, -0.6);
  handle.add(rbox(0.04, 0.16, 0.1, 0.01, 0x3a3a3a, 0, 0, 0), rod([0.03, 0, 0], [0.06, 0, -0.26], 0.018, 0x2a2a2a), ball(0.03, 0xa03020, 0.06, 0, -0.28));
  cold.add(handle); R.parts.larder.handle = handle;
  const dial = cyl(0.07, 0.02, 0xe8e8e0, -3.07, 1.6, -0.9, 16); dial.rotation.z = Math.PI / 2; cold.add(dial); R.parts.larder.dial = dial;
  cold.add(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.01, 5, 16), mat({ color: 0x4a4a4a })));
  cold.children.at(-1).position.set(-3.065, 1.6, -0.9); cold.children.at(-1).rotation.y = Math.PI / 2;
  pc(room, "handle", handle); sk(room, "cold", cold, handle);
  at(room, "locker", cold, "The cold room door");
  // hooks on a rail, with frosted bags hanging off them, on the valve wall
  const hooks = new THREE.Group();
  hooks.add(rod([2.95, 2.2, -1.65], [2.95, 2.2, -0.05], 0.025, steel));
  for (const z of [-1.6, -0.1]) hooks.add(rbox(0.25, 0.04, 0.04, 0.01, dsteel, 3.07, 2.2, z));
  const bagMat = mat({ color: frost, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  for (let k = 0; k < 4; k++) {
    const z = -1.4 + k * 0.36;
    hooks.add(tube([[2.95, 2.22, z], [2.95, 2.26, z + 0.03], [2.95, 2.2, z + 0.05], [2.95, 2.1, z], [2.95, 2.03, z - 0.02], [2.95, 2.0, z + 0.02]], 0.006, 0x555555, 16));
    const bag = lathe([[0.0, 0], [0.06, 0.03], [0.1, 0.15], [0.115, 0.45], [0.105, 0.7], [0.06, 0.84], [0.025, 0.88], [0.035, 0.94], [0.0, 0.95]], bagMat, 2.95, 1.02, z, 10);
    bag.scale.set(0.9, 1, 1.05 - (k % 2) * 0.1); hooks.add(bag);
    hooks.add(new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 5, 10), mat({ color: 0xc8b090 }))); hooks.children.at(-1).position.set(2.95, 1.88, z); hooks.children.at(-1).rotation.x = Math.PI / 2;
    const tag = plane(0.1, 0.075, mat({ map: cnv(16, 12, (c) => { c.fillStyle = "#f8f0d8"; c.fillRect(0, 0, 16, 12); txt(c, String(4107 + k).slice(2), 8, 6, 6, "#333"); }) }), 2.83, 1.2, z, RIGHT); hooks.add(tag); (R.parts.larder.tags ||= []).push(tag);
    hooks.add(tube([[2.86, 1.87, z], [2.84, 1.55, z + 0.02], [2.83, 1.25, z]], 0.002, 0xb0a080, 6));
  }
  sk(room, "hooks", hooks, ...R.parts.larder.tags);
  at(room, "valves", hooks, "The hooks");
  // the butcher's block and the scales by the galley
  const block = new THREE.Group();
  const grain = mat({ map: cnv(32, 16, (c, w, h) => { speckle(c, w, h, "#c8a878", 60); c.fillStyle = "rgba(90,60,30,.35)"; for (let x = 0; x < w; x += 4) c.fillRect(x, 0, 1, h); }) });
  block.add(rbox(0.8, 0.22, 0.5, 0.03, grain, 1.3, 0.59, 3.45));
  for (const [dx, dz] of [[-0.34, -0.19], [0.34, -0.19], [-0.34, 0.19], [0.34, 0.19]]) block.add(rbox(0.07, 0.48, 0.07, 0.015, 0x7a5a3a, 1.3 + dx, 0.24, 3.45 + dz));
  block.add(rbox(0.72, 0.03, 0.42, 0.01, 0x7a5a3a, 1.3, 0.12, 3.45));
  // the cleaver, laid flat
  const cleaver = new THREE.Group(); cleaver.position.set(1.15, 0.705, 3.43); cleaver.rotation.y = 0.3;
  const blade = slab([[0, 0], [0.16, 0], [0.17, 0.09], [0.02, 0.09]], 0.004, mat({ color: 0xcfd8dc }), { bevel: 0.001 }); blade.rotation.x = -Math.PI / 2; cleaver.add(blade);
  cleaver.add(rod([-0.01, 0.005, -0.03], [-0.12, 0.005, -0.03], 0.013, 0x3a2a1a));
  block.add(cleaver);
  const scales = new THREE.Group(); scales.position.set(1.55, 0.7, 3.45);
  scales.add(rbox(0.25, 0.1, 0.24, 0.03, 0xd8d0b8, 0, 0.05, 0), lathe([[0.0, 0], [0.12, 0.005], [0.15, 0.025], [0.155, 0.03]], 0xc8c8c8, 0, 0.18, 0, 16), cyl(0.02, 0.1, 0x888888, 0, 0.14, 0, 8));
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.07, 18), mat({ map: cnv(32, 32, (c) => { c.fillStyle = "#f8f4e8"; c.beginPath(); c.arc(16, 16, 15, 0, 7); c.fill(); c.strokeStyle = "#a33"; c.lineWidth = 2; c.beginPath(); c.moveTo(16, 16); c.lineTo(24, 8); c.stroke(); txt(c, "kg", 16, 25, 6, "#333"); }) })); face.position.set(0, 0.05, -0.122); face.rotation.y = Math.PI; scales.add(face);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.008, 5, 18), mat({ color: 0xb8b0a0 })); bezel.position.set(0, 0.05, -0.122); scales.add(bezel);
  block.add(scales); R.parts.larder.scales = scales;
  pc(room, "scales", scales, face); sk(room, "block", block, scales);
  at(room, "galley", block, "The chopping block");
  door(room, "#7a8e9a");
}

// ---------- the Copies ----------
function copies(room) {
  const chrome = 0xb8c0c0, seat = 0x7a8484, gown = 0x8fa09c, skin = 0xd8c0a8;
  const chairs = new THREE.Group();
  for (const z of [0.9, 1.75, 2.6]) {
    // a waiting-room chair: tubular legs, a moulded seat and back
    chairs.add(rbox(0.46, 0.05, 0.46, 0.02, seat, -2.72, 0.45, z));
    const back = rbox(0.05, 0.5, 0.44, 0.02, seat, -2.96, 0.76, z); back.rotation.z = -0.1; chairs.add(back);
    for (const zz of [-0.2, 0.2]) {
      chairs.add(rod([-2.52, 0.0, z + zz], [-2.55, 0.43, z + zz], 0.012, chrome), rod([-2.93, 0.0, z + zz], [-2.93, 0.98, z + zz], 0.012, chrome));
      chairs.add(rod([-2.93, 0.42, z + zz], [-2.53, 0.42, z + zz], 0.01, chrome));
    }
    // someone in every chair, very still: torso, lap, head (in that order: the head turns), then the rest
    const body = new THREE.Group(); body.position.set(-2.72, 0, z);
    const cloth = mat({ color: gown }), flesh = mat({ color: skin });
    const torso = rod([-0.1, 0.56, 0], [-0.14, 0.86, 0], 0.13, cloth, 10); torso.scale.set(0.75, 1, 1.05);
    const lap = rbox(0.4, 0.13, 0.32, 0.06, cloth, 0.1, 0.53, 0);
    const head = new THREE.Group(); head.position.set(-0.13, 1.1, 0);
    head.add(ball(0.095, flesh, 0, 0, 0, 0.95, 1.12, 0.9, 14), ball(0.1, 0x5a4a3a, -0.03, 0.035, 0, 0.85, 0.95, 0.92, 12));
    head.add(ball(0.009, 0x2a2a2a, 0.082, 0.012, -0.03), ball(0.009, 0x2a2a2a, 0.082, 0.012, 0.03), ball(0.013, skin, 0.09, -0.022, 0, 1, 1.2, 0.7), rbox(0.01, 0.006, 0.03, 0.002, 0x9a6a60, 0.083, -0.05, 0));
    body.add(torso, lap, head);
    body.add(rod([-0.13, 0.94, 0], [-0.13, 1.02, 0], 0.035, flesh));
    for (const s of [-1, 1]) {
      body.add(rod([-0.12, 0.88, s * 0.15], [-0.02, 0.65, s * 0.17], 0.035, cloth), rod([-0.02, 0.65, s * 0.17], [0.18, 0.6, s * 0.12], 0.03, flesh), ball(0.035, flesh, 0.2, 0.6, s * 0.11, 1.2, 0.6, 1));
      body.add(rod([0.27, 0.5, s * 0.09], [0.29, 0.08, s * 0.09], 0.045, cloth), rbox(0.14, 0.05, 0.08, 0.02, 0xd8dcdc, 0.33, 0.03, s * 0.09));
    }
    chairs.add(body); (R.parts.copies.bodies ||= []).push(body);
    // a drip on a stand beside each, its line to the back of the hand
    chairs.add(cyl(0.008, 1.5, chrome, -2.42, 0.75, z + 0.3, 5), rod([-2.42, 1.5, z + 0.3], [-2.42, 1.5, z + 0.2], 0.006, chrome));
    chairs.add(rbox(0.035, 0.14, 0.07, 0.015, mat({ color: 0xd8f0f8, transparent: true, opacity: 0.7 }), -2.42, 1.4, z + 0.2));
    chairs.add(tube([[-2.42, 1.32, z + 0.2], [-2.38, 1.0, z + 0.26], [-2.42, 0.72, z + 0.22], [-2.52, 0.62, z + 0.12]], 0.004, 0xc8e8f0, 14));
  }
  R.parts.copies.chairs = chairs;
  R.parts.copies.bodies.forEach((b, i) => { pc(room, "head" + i, b.children[2]); pc(room, "body" + i, b, b.children[2]); }); sk(room, "chairs", chairs, ...R.parts.copies.bodies);
  at(room, "bunk", chairs, "The chairs");
  // the filing cabinet where the locker would be (its top drawer slides out)
  const files = new THREE.Group();
  files.add(rbox(0.5, 1.4, 0.7, 0.02, 0x6a7070, -2.95, 0.7, -0.9));
  const drawer = new THREE.Group(); files.add(drawer);
  for (let k = 0; k < 4; k++) {
    const to = k === 3 ? drawer : files;
    to.add(rbox(0.025, 0.28, 0.62, 0.01, 0x7a8282, -2.69, 0.25 + k * 0.32, -0.9));
    to.add(rod([-2.665, 0.32 + k * 0.32, -0.97], [-2.665, 0.32 + k * 0.32, -0.83], 0.012, 0x2a2a2a));
    to.add(plane(0.16, 0.06, mat({ map: cnv(24, 8, (c) => { c.fillStyle = "#f0ecd8"; c.fillRect(0, 0, 24, 8); txt(c, ["0001-", "1000-", "2000-", "4000-"][k], 12, 4, 6, "#333"); }) }), -2.675, 0.39 + k * 0.32, -0.9, LEFT));
  }
  // what's in the top drawer, shut away inside the cabinet until it opens
  const inside = new THREE.Group(); drawer.add(inside);
  inside.add(box(0.3, 0.01, 0.58, 0x39443f, -2.86, 1.09, -0.9), box(0.3, 0.16, 0.01, 0x4a5652, -2.86, 1.17, -0.62), box(0.3, 0.16, 0.01, 0x4a5652, -2.86, 1.17, -1.18));
  for (let i = 0; i < 11; i++) { const m = box(0.006, 0.2 + (i % 3) * 0.008, 0.52, [0xb89a5a, 0xa88a4e, 0xc4a868][i % 3], -2.99 + i * 0.024, 1.2, -0.9); m.rotation.z = 0.12; inside.add(m); if (i % 2) inside.add(box(0.007, 0.03, 0.09, 0xe8dcb8, -3.0 + i * 0.024, 1.315, -1.1 + (i % 5) * 0.1)); }
  R.parts.copies.files = files; R.parts.copies.drawer = drawer;
  sk(room, "drawer", drawer, inside, ...drawer.children.filter((o) => o.geometry?.type === "PlaneGeometry"));
  sk(room, "files", files, drawer, ...files.children.filter((o) => o.geometry?.type === "PlaneGeometry"));
  at(room, "locker", files, "The filing cabinet");
  // a long mirror on the valve wall, in an arched frame
  const mirror = new THREE.Group();
  const outer = archPts(1.16, 1.86, 0.3).map(([u, v]) => [u, v - 0.93]), inner = archPts(1.0, 1.66, 0.22).map(([u, v]) => [u, v - 0.83]);
  const frame = faceX(slab(outer, 0.05, 0x4a4438, { holes: [inner] })); frame.position.set(3.14, 1.15, -0.85); mirror.add(frame);
  mirror.add(box(0.02, 1.7, 1.05, 0x2a2a26, 3.17, 1.15, -0.85));
  const glass = plane(0.98, 1.58, mat({ color: 0xb8cccc, emissive: 0x202a2a }), 3.13, 1.1, -0.85, RIGHT); mirror.add(glass); R.parts.copies.glass = glass;
  sk(room, "mirror", mirror, glass);
  at(room, "valves", mirror, "The mirror");
  // an IV stand on castors, and a rack of clipboards, by the galley
  const iv = new THREE.Group();
  iv.add(cyl(0.013, 1.7, chrome, 1.0, 0.88, 3.4, 8));
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; iv.add(rod([1.0, 0.06, 3.4], [1.0 + Math.cos(a) * 0.22, 0.04, 3.4 + Math.sin(a) * 0.22], 0.01, chrome), ball(0.02, 0x2a2a2a, 1.0 + Math.cos(a) * 0.22, 0.02, 3.4 + Math.sin(a) * 0.22)); }
  iv.add(rod([0.82, 1.72, 3.4], [1.18, 1.72, 3.4], 0.008, chrome));
  iv.add(lathe([[0, 0], [0.04, 0.02], [0.06, 0.1], [0.055, 0.2], [0.03, 0.24], [0, 0.245]], mat({ color: 0xd8f0f8, transparent: true, opacity: 0.7 }), 0.85, 1.45, 3.4, 10));
  iv.children.at(-1).scale.z = 0.4;
  iv.add(tube([[0.85, 1.45, 3.4], [0.8, 1.1, 3.35], [0.95, 0.8, 3.3], [0.9, 0.5, 3.4]], 0.004, 0xc8e8f0, 16));
  iv.add(rbox(0.94, 0.72, 0.04, 0.015, 0x5a5a50, 1.75, 1.05, 3.95)); const rack = iv.children.at(-1);
  for (let k = 0; k < 6; k++) {
    const x = 1.43 + (k % 3) * 0.3, y = 1.2 - Math.floor(k / 3) * 0.3;
    iv.add(rbox(0.15, 0.21, 0.012, 0.005, 0x8a6a40, x, y, 3.925));
    iv.add(plane(0.12, 0.17, mat({ map: cnv(12, 18, (c) => { c.fillStyle = "#f0ecd8"; c.fillRect(0, 0, 12, 18); c.fillStyle = "#444"; for (let yy = 4; yy < 18; yy += 3) c.fillRect(2, yy, 8, 1); }) }), x, y - 0.01, 3.917, BACK));
    iv.add(rbox(0.06, 0.025, 0.02, 0.008, 0xb8b8b8, x, y + 0.095, 3.915));
  }
  R.parts.copies.rack = rack;
  // a steel trolley: a kidney dish, a few bottles, a roll of tape
  const trolley = new THREE.Group(); trolley.position.set(2.15, 0, 3.45);
  for (const y of [0.25, 0.75]) trolley.add(rbox(0.6, 0.025, 0.4, 0.01, chrome, 0, y, 0));
  for (const [dx, dz] of [[-0.28, -0.18], [0.28, -0.18], [-0.28, 0.18], [0.28, 0.18]]) trolley.add(cyl(0.012, 0.75, chrome, dx, 0.4, dz, 6), ball(0.025, 0x2a2a2a, dx, 0.025, dz));
  const dish = lathe([[0, 0], [0.05, 0.005], [0.07, 0.02], [0.075, 0.03]], 0xd0d8d8, -0.12, 0.765, 0, 14); dish.scale.z = 0.55; trolley.add(dish);
  for (let k = 0; k < 3; k++) trolley.add(lathe([[0.025, 0], [0.025, 0.07], [0.012, 0.09], [0.012, 0.1]], mat({ color: [0xc8e0e8, 0x8a5a30, 0xe8e8e8][k], transparent: k === 0, opacity: 0.7 }), 0.1 + k * 0.06, 0.765, -0.08 + (k % 2) * 0.08, 10));
  const tape = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.012, 6, 14), mat({ color: 0xf0f0e8 })); tape.rotation.x = Math.PI / 2; tape.position.set(-0.15, 0.275, 0.05); trolley.add(tape);
  iv.add(trolley);
  sk(room, "iv", iv);
  at(room, "galley", iv, "The clipboards");
  door(room, "#6a7474");
}

// ---------- MOTHER's own pod ----------
function core(room) {
  const racks = new THREE.Group();
  R.parts.core.leds = [];
  const vent = mat({ map: cnv(16, 32, (c, w, h) => { c.fillStyle = "#1e2422"; c.fillRect(0, 0, w, h); c.fillStyle = "#121614"; for (let y = 2; y < h; y += 3) c.fillRect(2, y, w - 4, 1); }) });
  for (const z of [0.9, 1.75, 2.6]) {
    racks.add(rbox(0.6, 2.0, 0.7, 0.02, 0x1e2422, -2.85, 1.0, z));
    racks.add(plane(0.5, 0.9, vent, -2.545, 1.55, z, -LEFT + Math.PI), plane(0.5, 0.4, vent, -2.545, 0.25, z, -LEFT + Math.PI));
    for (let k = 0; k < 10; k++) { const l = box(0.012, 0.042, 0.042, basic({ color: k % 3 ? 0x2f6d3a : 0x8c2b25 }), -2.505, 0.3 + k * 0.16, z - 0.21 + (k % 2) * 0.14 + (k % 4 > 1 ? 0.14 : 0)); racks.add(l); R.parts.core.leds.push(l); }
    // cables up into the ceiling, sagging
    for (const dz of [-0.2, 0.05, 0.22]) racks.add(tube([[-2.85, 2.0, z + dz], [-2.7 + dz * 0.4, 2.15, z + dz * 1.4], [-2.95, 2.3, z + dz]], 0.018, dz > 0 ? 0x2a2a2a : 0x3a1a1a, 10));
  }
  racks.add(tube([[-2.6, 0.02, 0.9], [-2.4, 0.03, 1.3], [-2.55, 0.02, 1.75], [-2.35, 0.03, 2.2], [-2.6, 0.02, 2.6]], 0.02, 0x2a2a2a, 24));
  sk(room, "racks", racks, ...R.parts.core.leds);
  at(room, "bunk", racks, "The racks");
  // the levers where the locker would be: one for every pod, with knobs
  const levers = new THREE.Group();
  const plate = box(0.08, 1.2, 1.2, 0x4a3a2a, -3.12, 1.2, -0.9); levers.add(plate); R.parts.core.plate = plate;
  const surround = faceZ(slab([[-0.66, -0.66], [0.66, -0.66], [0.66, 0.66], [-0.66, 0.66]], 0.05, 0x2a2018, { holes: [[[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]] })); surround.position.set(-3.1, 1.2, -0.9); levers.add(surround);
  R.parts.core.levers = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) {
    const lv = new THREE.Group(); lv.position.set(-3.05, 0.75 + r * 0.28, -1.35 + k * 0.18);
    const arm = rbox(0.12, 0.016, 0.016, 0.006, 0xc8a040, 0.06, 0, 0); arm.rotation.z = -0.4;
    arm.add(ball(0.018, 0x2a1a10, 0.065, 0, 0));
    lv.add(arm, cyl(0.022, 0.04, 0x2a2a2a, 0, 0, 0, 10)); lv.children[1].rotation.z = Math.PI / 2;
    levers.add(lv); R.parts.core.levers.push(lv);
  }
  sk(room, "plate", levers, ...R.parts.core.levers);
  at(room, "locker", levers, "The levers");
  // her eye on the valve wall, in a hood, cables running from it
  const eye = new THREE.Group();
  const hood = lathe([[0.46, 0], [0.46, 0.04], [0.42, 0.1], [0.38, 0.16], [0.36, 0.16]], mat({ color: 0x2a2a2a, side: THREE.DoubleSide }), 3.2, 1.3, -0.85, 24); hood.rotation.z = Math.PI / 2; eye.add(hood);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 10, 28), mat({ color: 0x3a3a3a })); rim.position.set(3.13, 1.3, -0.85); rim.rotation.y = RIGHT;
  const iris = new THREE.Mesh(new THREE.CircleGeometry(0.32, 28), basic({ color: 0x3a0806 })); iris.position.set(3.14, 1.3, -0.85); iris.rotation.y = RIGHT;
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.11, 22), basic({ color: 0xff3020 })); pupil.position.set(3.12, 1.3, -0.85); pupil.rotation.y = RIGHT;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 24), basic({ color: 0x6a1410 })); ring.position.set(3.125, 1.3, -0.85); ring.rotation.y = RIGHT;
  const glass = ball(0.33, mat({ color: 0xffffff, transparent: true, opacity: 0.12 }), 3.16, 1.3, -0.85, 0.25, 1, 1, 18);
  eye.add(rim, iris, ring, pupil, glass); R.parts.core.pupil = pupil;
  for (const [dy, dz] of [[0.4, -0.2], [0.42, 0.15], [-0.4, 0.05]]) eye.add(tube([[3.15, 1.3 + dy * 0.9, -0.85 + dz], [3.17, 1.3 + dy * 1.6, -0.85 + dz * 1.5], [3.18, dy > 0 ? 2.3 : 0.0, -0.85 + dz * 2]], 0.02, 0x2a2a2a, 10));
  sk(room, "eyeR", eye, iris, ring, pupil);
  at(room, "valves", eye, "Her eye");
  // the logs terminal by the galley: a desk, a heavy screen, a keyboard
  const term = new THREE.Group();
  term.add(rbox(0.9, 0.75, 0.5, 0.02, 0x2a2e2c, 1.3, 0.38, 3.5));
  term.add(rbox(0.62, 0.48, 0.12, 0.04, 0x1a1e1c, 1.3, 1.0, 3.48));
  const crtBack = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.3, 4, 1), mat({ color: 0x1a1e1c, flatShading: true })); crtBack.rotation.set(Math.PI / 2, Math.PI / 4, 0); crtBack.position.set(1.3, 1.0, 3.68); term.add(crtBack);
  term.add(rbox(0.2, 0.05, 0.18, 0.015, 0x1a1e1c, 1.3, 0.78, 3.6), rbox(0.08, 0.06, 0.08, 0.01, 0x1a1e1c, 1.3, 0.73, 3.6));
  term.add(rbox(0.5, 0.025, 0.16, 0.01, 0x24282a, 1.3, 0.765, 3.33));
  const scr = plane(0.5, 0.34, basic({ map: cnv(48, 32, (c) => { c.fillStyle = "#041208"; c.fillRect(0, 0, 48, 32); c.fillStyle = "#4ad06a"; c.font = "5px monospace"; ["CARETAKER UNIT 7", "LOG 4111", "> _"].forEach((l, i) => c.fillText(l, 3, 8 + i * 7)); }) }), 1.3, 1.03, 3.3925, BACK);
  term.add(scr); R.parts.core.screen = scr;
  sk(room, "term", term, scr);
  at(room, "galley", term, "The logs");
  door(room, "#3a1010");
}

const BUILD = { nursery, chapel, larder, copies, core };
// The walls take the pod's colour.
const TINT = { nursery: 0xf0d8f0, chapel: 0xe8d0b0, larder: 0xc8e0ee, copies: 0xd0d6d6, core: 0xe8a898 };

export function buildRooms(cabinSet) {
  // your cabin's own things go in one box, put away as a whole when you're in a pod:
  // the cabin's puzzles show and hide their own pieces, so hiding them one by one won't hold
  const cabin = new THREE.Group(); cabin.name = "cabin";
  for (const o of cabinSet) cabin.add(o);
  W.scene.add(cabin); R.cabin = cabin;
  for (const key of Object.keys(BUILD)) {
    const room = { key, group: new THREE.Group() };
    R.parts[key] = {};
    BUILD[key](room);
    room.group.visible = false;
    W.scene.add(room.group);
    R.rooms[key] = room;
  }
}

// Set out one pod's room (or your own cabin, with null).
// close-ups that differ from the cabin's: the galley furniture here is low and set back
const GALLEY = { pos: [1.3, 1.75, 2.0], at: [1.3, 0.6, 3.5] };
const POSES = {
  nursery: { bunk: (a) => (a < 1 ? { pos: [-1.3, 1.2, 1.75], at: [-3.0, 1.12, 1.75] } : { pos: [-1.6, 1.3, 1.75], at: [-3.0, 1.0, 1.75] }), locker: { pos: [-2.0, 1.25, -0.9], at: [-3.0, 0.5, -0.9] } },
  chapel: { bunk: (a) => (a < 1 ? { pos: [-1.2, 1.35, 1.55], at: [-3.0, 0.65, 1.55] } : { pos: [-1.5, 1.4, 1.55], at: [-3.0, 0.6, 1.55] }), locker: { pos: [-1.6, 1.3, -0.9], at: [-3.0, 1.15, -0.9] }, valves: (a) => (a < 1 ? { pos: [1.15, 1.5, -0.85], at: [3.2, 0.85, -0.85] } : { pos: [1.85, 1.4, -0.85], at: [3.2, 0.9, -0.85] }) },
  larder: { galley: { pos: [1.3, 1.6, 2.45], at: [1.3, 0.65, 3.55] } },
  copies: { bunk: (a) => (a < 1 ? { pos: [1.2, 1.55, 1.75], at: [-2.6, 0.75, 1.75] } : null), locker: { pos: [-1.9, 1.45, -0.9], at: [-3.0, 1.2, -0.9] }, valves: { pos: [1.55, 1.3, -0.85], at: [3.2, 1.2, -0.85] } },
  // her racks run the length of the wall: stand well back to see all three
  core: { galley: { pos: [1.3, 1.55, 2.3], at: [1.3, 0.75, 3.55] }, locker: (a) => (a < 1 ? { pos: [-0.62, 1.36, -0.9], at: [-3.0, 1.2, -0.9] } : { pos: [-1.65, 1.3, -0.9], at: [-3.0, 1.2, -0.9] }),
    bunk: (a) => (a < 1 ? { pos: [1.3, 1.5, 1.75], at: [-2.6, 1.0, 1.75] } : { pos: [-0.5, 1.35, 1.75], at: [-2.6, 1.0, 1.75] }) },
};
export const podSpot = (key, spot) => { const p = POSES[key]?.[spot]; return (typeof p === "function" ? p(W.aspect || 1.5) : p) || (spot === "galley" ? GALLEY : null); };

export function showRoom(key) {
  if (!BUILD[key]) key = null;
  R.now = key;
  if (R.cabin) R.cabin.visible = !key;
  for (const [k, r] of Object.entries(R.rooms)) r.group.visible = k === key;
  if (W.wallMat) W.wallMat.color.setHex(key ? TINT[key] : 0xffffff);
  W.podNow = key; W.podTint = key ? new THREE.Color(TINT[key]) : null; W.stale = true;
  return dressRoom(key, R.rooms[key]?.group);
}

// What you see when you walk up to something in a pod.
export const SPOT_TEXT = {
  nursery: {
    bunk: "Two cots, side by side, with mobiles of little tin fish over them. Name cards on the ends: No. 11, No. 12. The blankets are folded very neatly. Nobody has slept in them for a long time.",
    locker: "A toy chest painted with ducks, and three wooden blocks on the lid: A, B, C.",
    valves: "A growth chart on the wall, the kind you mark heights on. The marks go up and stop, go up and stop. On the shelf beside it, a little wooden music box with a brass key.",
    galley: "A little tea table laid for four, with tiny cups. A rocking horse beside it, very still.",
    hatch: "The door back out to the corridor. Somebody has stuck a paper star on it.",
  },
  chapel: {
    bunk: "Two pews, worn smooth. Hymn books in the racks: THALASSA DEEP HABITATS, RESTORATION OF KEY PERSONNEL, REVISION 9. Somebody has set it to music.",
    locker: "The hymn board. 4108, 4109, 4110, and a last slot with no number in it yet. Two candles burn under it.",
    valves: "A small organ. The pipes are made from old ventilation duct. There's no organist. Sometimes it plays anyway.",
    galley: "The font, a stone basin as big as a bath, full of warm grey water that moves on its own. A brass plate: DONATED BY THE MERIDIAN TRUST.",
    hatch: "The door back out to the corridor. Candle wax has run under it.",
  },
  larder: {
    bunk: "Shelves of tins from floor to ceiling, the same tins as in your galley. PROTEIN, RECLAIMED. A lot number stamped on every one.",
    locker: "The cold room door. Thick, frosted at the edges, a big handle and a dial over it. It's very cold to stand near.",
    valves: "A rail of hooks along the wall. On every hook, a long frosted bag with a paper tag. You don't read the tags.",
    galley: "A chopping block, scrubbed pale, a cleaver, and a set of kitchen scales with the needle sitting not quite on zero.",
    hatch: "The door back out to the corridor. Frost has grown round the frame.",
  },
  copies: {
    bunk: "Three chairs in a row, facing the wall, and in every chair someone with your face, eyes open, a tube in the back of the hand. They breathe when you breathe.",
    locker: "A filing cabinet. Four drawers, labelled by number: 0001-, 1000-, 2000-, 4000-.",
    valves: "A long mirror. In it the room looks just the same, except the chairs are on the other side, and one of them is empty.",
    galley: "An IV stand and a rack of clipboards, one for every chair, in very neat, very patient handwriting.",
    hatch: "The door back out to the corridor. There's a little window in it. Through it, the corridor looks the same.",
  },
  core: {
    bunk: "Racks of humming machinery from floor to ceiling, lights blinking in rows. It's warm, like a body is warm.",
    locker: "Levers, rows and rows of them, each with a little brass number. One for every pod.",
    valves: "Her eye. A great red lens set in the wall. It follows you round the room.",
    galley: "A terminal with a green screen. CARETAKER UNIT 7. LOG 4111. The cursor is blinking.",
    hatch: "The door back out to the corridor. On this side it has no handle at all.",
  },
};
