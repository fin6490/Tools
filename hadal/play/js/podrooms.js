// podrooms.js — every pod is built like yours, the same shell, the same table,
// the same lamp. What's in it is someone else's. When you go into a pod, your
// cabin's own things are put away and the pod's are set out in the same places
// (by the bunk, the locker, the valve wall, the galley, the hatch), so the same
// walking about works in every pod. Uses the page's global THREE.
/* global THREE */
import { W, ROOM, toTex } from "./world.js?v=n0b";

const mat = (o) => new THREE.MeshLambertMaterial(o);
const basic = (o) => new THREE.MeshBasicMaterial(o);
function cnv(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; draw(g, w, h); return toTex(c); }
function txt(g, s, x, y, size, col, align = "center") { g.fillStyle = col; g.font = `bold ${size}px monospace`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y); }
function speckle(g, w, h, base, n = 200) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,.12)" : "rgba(255,255,255,.06)"; g.fillRect(Math.random() * w | 0, Math.random() * h | 0, 1, 1); } }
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
// The pod's own door, where your hatch would be: the way back to the corridor.
function door(room, col, label) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.08, 6, 18), mat({ color: 0x4a4f44 })); frame.position.y = 1.05;
  const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.5, 18), mat({ map: cnv(64, 64, (c, w, h) => { speckle(c, w, h, col); txt(c, "CORRIDOR", 32, 22, 8, "rgba(240,236,220,.85)"); c.strokeStyle = "#5a5040"; c.lineWidth = 3; c.beginPath(); c.arc(32, 40, 9, 0, 7); c.stroke(); }) }));
  leaf.position.set(0, 1.05, 0.01);
  g.add(frame, leaf);
  g.position.set(-1.1, 0, ROOM.z1 - 0.03); g.rotation.y = BACK;
  return at(room, "hatch", g, label || "The door back to the corridor");
}

// ---------- the Nursery ----------
function nursery(room) {
  const pink = 0xe8c8d8, cream = 0xf0e8d8, blue = 0xa8c8e0;
  // two cots by the bunk wall, a mobile of tin fish over them
  const cots = new THREE.Group();
  for (const z of [1.15, 2.35]) {
    const cot = new THREE.Group();
    cot.add(box(0.62, 0.06, 1.0, cream, 0, 0.42, 0), box(0.58, 0.1, 0.96, 0xf4f0ff, 0, 0.5, 0), box(0.5, 0.05, 0.4, 0xd8e8f8, 0, 0.56, -0.2));
    for (const x of [-0.3, 0.3]) for (let k = 0; k < 7; k++) cot.add(cyl(0.012, 0.42, cream, x, 0.63, -0.45 + k * 0.15, 5));
    for (const x of [-0.3, 0.3]) cot.add(box(0.03, 0.03, 1.0, cream, x, 0.85, 0));
    for (const [x, zz] of [[-0.3, -0.48], [0.3, -0.48], [-0.3, 0.48], [0.3, 0.48]]) cot.add(cyl(0.02, 0.85, cream, x, 0.42, zz, 5));
    const card = plane(0.22, 0.12, mat({ map: cnv(32, 16, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 32, 16); txt(c, z < 2 ? "No. 11" : "No. 12", 16, 8, 7, "#334"); }) }), 0.32, 0.7, 0.5, LEFT);
    cot.add(card); (R.parts.nursery.cards ||= []).push(card);
    cot.position.set(-2.8, 0, z); cots.add(cot);
  }
  const mobile = new THREE.Group(); mobile.position.set(-2.8, 1.5, 1.75);
  mobile.add(cyl(0.006, 1.2, 0x888888, 0, 0.6, 0, 4), box(0.012, 0.012, 0.8, 0x888888, 0, 0, 0));
  R.parts.nursery.fish = [];
  // fish from the left as you face the cots (the door end is on your left)
  for (let k = 0; k < 4; k++) {
    const z = 0.33 - k * 0.22, y = -0.16 - (k % 2) * 0.06;
    const f = box(0.02, 0.07, 0.13, [0xe0c040, 0x4a80e0, 0xe05050, 0x50b060][k], 0, y, z);
    const tail = box(0.02, 0.07, 0.04, f.material, 0, y, z + 0.08); tail.rotation.x = Math.PI / 4;
    mobile.add(f, tail, cyl(0.003, 0.16 + (k % 2) * 0.06, 0x888888, 0, y / 2, z, 3)); R.parts.nursery.fish.push(f);
  }
  cots.add(mobile); R.parts.nursery.mobile = mobile;
  at(room, "bunk", cots, "The cots");
  // the toy chest where the locker would be, with blocks on top
  const chest = new THREE.Group();
  chest.add(box(0.5, 0.45, 0.9, mat({ map: cnv(32, 32, (c, w, h) => { speckle(c, w, h, "#c89060", 80); c.fillStyle = "#e8d070"; for (let i = 0; i < 4; i++) c.fillRect(4 + i * 7, 12, 4, 4); }) }), -2.9, 0.23, -0.9));
  const lid = box(0.52, 0.05, 0.92, 0xb07a4a, -2.9, 0.48, -0.9); chest.add(lid); R.parts.nursery.lid = lid;
  at(room, "locker", chest, "The toy chest");
  // a growth chart on the valve wall, and a music box on a shelf
  const wall = new THREE.Group();
  const chart = plane(0.5, 1.3, mat({ map: cnv(32, 96, (c, w, h) => { c.fillStyle = "#f4ecd8"; c.fillRect(0, 0, w, h); c.fillStyle = "#c88"; for (let y = 6; y < h; y += 6) c.fillRect(0, y, y % 18 ? 4 : 8, 1); c.fillStyle = "#335"; for (let i = 0; i < 12; i++) { const y = 70 - (i % 4) * 9; c.fillRect(10 + (i % 3) * 6, y, 5, 1); } txt(c, "GROWTH", 16, 4, 6, "#a55"); }) }), 3.17, 1.3, -1.25, RIGHT);
  const shelf = box(0.25, 0.03, 0.6, cream, 3.07, 1.0, -0.45);
  const mbox = box(0.16, 0.1, 0.12, 0xa06a3a, 3.05, 1.07, -0.45); R.parts.nursery.musicbox = mbox;
  const key = box(0.02, 0.05, 0.02, 0xd8b040, 2.96, 1.1, -0.45); R.parts.nursery.key = key;
  wall.add(chart, shelf, mbox, key);
  at(room, "valves", wall, "The growth chart");
  // a little tea table and a rocking horse by the galley
  const tea = new THREE.Group();
  tea.add(box(0.7, 0.04, 0.5, pink, 1.3, 0.42, 3.4), cyl(0.03, 0.4, pink, 1.05, 0.2, 3.25, 5), cyl(0.03, 0.4, pink, 1.55, 0.2, 3.25, 5), cyl(0.03, 0.4, pink, 1.05, 0.2, 3.55, 5), cyl(0.03, 0.4, pink, 1.55, 0.2, 3.55, 5));
  for (let k = 0; k < 4; k++) tea.add(cyl(0.035, 0.04, 0xffffff, 1.08 + k * 0.15, 0.46, 3.35 + (k % 2) * 0.12, 8));
  const horse = new THREE.Group(); horse.position.set(2.3, 0, 3.3);
  horse.add(box(0.12, 0.2, 0.5, 0xe8e0d0, 0, 0.55, 0), box(0.1, 0.22, 0.12, 0xe8e0d0, 0, 0.72, 0.22), box(0.04, 0.04, 0.6, 0x8a4a2a, 0, 0.1, 0));
  for (const zz of [-0.16, 0.16]) for (const xx of [-0.05, 0.05]) horse.add(box(0.03, 0.35, 0.03, 0xe8e0d0, xx, 0.3, zz));
  tea.add(horse);
  at(room, "galley", tea, "The tea table");
  door(room, "#a8c8e0");
}

// ---------- the Chapel ----------
function chapel(room) {
  const wood = 0x5a3a22, dark = 0x3a2414;
  const pews = new THREE.Group();
  for (const z of [1.0, 2.1]) { pews.add(box(0.5, 0.06, 1.6, wood, -2.75, 0.45, z), box(0.06, 0.55, 1.6, wood, -2.98, 0.72, z), box(0.5, 0.45, 0.05, dark, -2.75, 0.22, z - 0.78), box(0.5, 0.45, 0.05, dark, -2.75, 0.22, z + 0.78)); pews.add(box(0.18, 0.04, 0.14, 0x8a2020, -2.65, 0.5, z - 0.4)); }
  at(room, "bunk", pews, "The pews");
  // the hymn board where the locker would be
  const board = new THREE.Group();
  board.add(box(0.06, 1.3, 0.75, wood, -3.12, 1.25, -0.9));
  const nums = plane(0.62, 1.1, mat({ map: cnv(48, 84, (c, w, h) => { c.fillStyle = "#2a1a10"; c.fillRect(0, 0, w, h); txt(c, "HYMNS", 24, 7, 7, "#c8a040"); for (let i = 0; i < 4; i++) { c.fillStyle = "#e8dcc0"; c.fillRect(6, 14 + i * 17, 36, 13); txt(c, ["4108", "4109", "4110", "· · · ·"][i], 24, 21 + i * 17, 9, "#2a1a10"); } }) }), -3.08, 1.25, -0.9, LEFT);
  board.add(nums); R.parts.chapel.board = nums;
  for (const zz of [-1.25, -0.55]) { board.add(cyl(0.025, 0.25, 0xe8dcc0, -2.95, 0.98, zz, 6)); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), basic({ color: 0xffc860 })); fl.position.set(-2.95, 1.13, zz); board.add(fl); }
  board.add(box(0.2, 0.04, 0.9, wood, -2.98, 0.84, -0.9));
  at(room, "locker", board, "The hymn board");
  // the organ on the valve wall
  const organ = new THREE.Group();
  organ.add(box(0.4, 0.8, 1.2, wood, 3.0, 0.4, -0.85), box(0.2, 0.05, 1.0, 0xe8e0d0, 2.75, 0.82, -0.85));
  for (let k = 0; k < 9; k++) organ.add(cyl(0.04, 0.6 + Math.sin(k / 8 * Math.PI) * 0.7, 0xb8a060, 3.08, 1.1 + Math.sin(k / 8 * Math.PI) * 0.35, -1.35 + k * 0.125, 6));
  for (let k = 0; k < 10; k++) organ.add(box(0.01, 0.01, 0.07, 0x1a1a1a, 2.66, 0.85, -1.27 + k * 0.095));
  at(room, "valves", organ, "The organ");
  // the font by the galley
  const font = new THREE.Group();
  font.add(cyl(0.18, 0.55, 0x8a8478, 1.3, 0.28, 3.3, 10), new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.3, 14), mat({ color: 0x9a9488 })));
  font.children[1].position.set(1.3, 0.7, 3.3);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.37, 14), mat({ color: 0x6a7470, emissive: 0x1a2220 })); water.rotation.x = -Math.PI / 2; water.position.set(1.3, 0.84, 3.3); font.add(water); R.parts.chapel.water = water;
  font.add(plane(0.35, 0.1, mat({ map: cnv(48, 12, (c) => { c.fillStyle = "#b89a50"; c.fillRect(0, 0, 48, 12); txt(c, "THE MERIDIAN TRUST", 24, 6, 5, "#3a2a10"); }) }), 1.3, 0.6, 2.95, BACK + Math.PI));
  at(room, "galley", font, "The font");
  door(room, "#5a4030");
}

// ---------- the Larder ----------
function larder(room) {
  const steel = 0x8a9aa4, frost = 0xd8eef8;
  const shelves = new THREE.Group();
  for (let s = 0; s < 4; s++) shelves.add(box(0.4, 0.03, 1.9, steel, -2.95, 0.3 + s * 0.45, 1.75));
  for (const z of [0.82, 2.68]) shelves.add(box(0.4, 1.7, 0.03, steel, -2.95, 0.85, z));
  const tinTex = cnv(16, 16, (c) => { c.fillStyle = "#b8b8b0"; c.fillRect(0, 0, 16, 16); c.fillStyle = "#c03030"; c.fillRect(0, 5, 16, 6); txt(c, "P", 8, 8, 6, "#fff"); });
  for (let s = 0; s < 4; s++) for (let k = 0; k < 9; k++) if ((s * 9 + k) % 7 !== 3) shelves.add(cyl(0.05, 0.12, mat({ map: tinTex }), -2.88 + (k % 2) * 0.1, 0.38 + s * 0.45, 0.95 + k * 0.2, 8));
  R.parts.larder.shelves = shelves;
  at(room, "bunk", shelves, "The shelves of tins");
  // the cold room door, where the locker would be
  const cold = new THREE.Group();
  cold.add(box(0.08, 2.0, 1.0, mat({ map: cnv(32, 64, (c, w, h) => { speckle(c, w, h, "#9aaab4", 120); c.fillStyle = "rgba(240,250,255,.7)"; for (let i = 0; i < 60; i++) c.fillRect(Math.random() < 0.5 ? Math.random() * 5 | 0 : w - 5 + (Math.random() * 5 | 0), Math.random() * h | 0, 2, 2); txt(c, "COLD", 16, 12, 7, "#234"); txt(c, "ROOM", 16, 20, 7, "#234"); }) }), -3.12, 1.0, -0.9));
  const handle = box(0.08, 0.06, 0.3, 0x3a3a3a, -3.03, 1.0, -0.6); cold.add(handle); R.parts.larder.handle = handle;
  const dial = cyl(0.07, 0.02, 0xe8e8e0, -3.07, 1.6, -0.9, 12); dial.rotation.z = Math.PI / 2; cold.add(dial); R.parts.larder.dial = dial;
  at(room, "locker", cold, "The cold room door");
  // hooks on a rail, with frosted bags, on the valve wall
  const hooks = new THREE.Group();
  hooks.add(box(0.05, 0.05, 1.5, steel, 2.95, 2.2, -0.85));
  for (let k = 0; k < 4; k++) { hooks.add(cyl(0.006, 0.3, 0x555555, 2.95, 2.05, -1.4 + k * 0.36, 4)); hooks.add(box(0.22, 0.9, 0.2, mat({ color: frost, transparent: true, opacity: 0.85 }), 2.95, 1.45, -1.4 + k * 0.36)); const tag = plane(0.1, 0.075, mat({ map: cnv(16, 12, (c) => { c.fillStyle = "#f8f0d8"; c.fillRect(0, 0, 16, 12); txt(c, String(4107 + k).slice(2), 8, 6, 6, "#333"); }) }), 2.83, 1.2, -1.4 + k * 0.36, RIGHT); hooks.add(tag); (R.parts.larder.tags ||= []).push(tag); }
  at(room, "valves", hooks, "The hooks");
  // the scales and the chopping block by the galley
  const block = new THREE.Group();
  block.add(box(0.8, 0.7, 0.5, 0x7a5a3a, 1.3, 0.35, 3.45), box(0.05, 0.02, 0.25, 0xcfd8dc, 1.15, 0.71, 3.4), box(0.04, 0.03, 0.1, 0x3a2a1a, 1.15, 0.71, 3.58));
  const scales = new THREE.Group(); scales.position.set(1.55, 0.7, 3.45);
  scales.add(cyl(0.12, 0.06, 0xd8d0b8, 0, 0.03, 0, 12), cyl(0.15, 0.015, 0xb8b8b8, 0, 0.2, 0, 14), cyl(0.02, 0.14, 0x888888, 0, 0.12, 0, 6));
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.07, 14), mat({ map: cnv(32, 32, (c) => { c.fillStyle = "#f8f4e8"; c.beginPath(); c.arc(16, 16, 15, 0, 7); c.fill(); c.strokeStyle = "#a33"; c.lineWidth = 2; c.beginPath(); c.moveTo(16, 16); c.lineTo(24, 8); c.stroke(); txt(c, "kg", 16, 25, 6, "#333"); }) })); face.position.set(0, 0.04, -0.125); face.rotation.y = Math.PI; scales.add(face);
  block.add(scales); R.parts.larder.scales = scales;
  at(room, "galley", block, "The chopping block");
  door(room, "#7a8e9a");
}

// ---------- the Copies ----------
function copies(room) {
  const grey = 0x8a9090;
  const chairs = new THREE.Group();
  for (const z of [0.9, 1.75, 2.6]) {
    chairs.add(box(0.45, 0.05, 0.45, grey, -2.7, 0.45, z), box(0.05, 0.5, 0.45, grey, -2.95, 0.7, z));
    for (const [x, zz] of [[-2.9, -0.2], [-2.5, -0.2], [-2.9, 0.2], [-2.5, 0.2]]) chairs.add(cyl(0.015, 0.45, grey, x, 0.22, z + zz, 4));
    // someone in every chair, very still
    const body = new THREE.Group(); body.position.set(-2.72, 0, z);
    body.add(box(0.3, 0.45, 0.32, 0x6a7a80, 0, 0.72, 0), box(0.4, 0.14, 0.3, 0x6a7a80, 0.12, 0.52, 0), new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat({ color: 0xd8c0a8 })));
    body.children[2].position.set(0, 1.05, 0);
    chairs.add(body); (R.parts.copies.bodies ||= []).push(body);
    chairs.add(cyl(0.004, 0.9, 0xc8e8f0, -2.5, 1.0, z + 0.22, 4));
  }
  R.parts.copies.chairs = chairs;
  at(room, "bunk", chairs, "The chairs");
  // filing cabinet where the locker would be
  const files = new THREE.Group();
  files.add(box(0.5, 1.4, 0.7, 0x6a7070, -2.95, 0.7, -0.9));
  for (let k = 0; k < 4; k++) { files.add(box(0.02, 0.28, 0.6, 0x7a8282, -2.69, 0.25 + k * 0.32, -0.9)); files.add(box(0.03, 0.03, 0.14, 0x2a2a2a, -2.67, 0.32 + k * 0.32, -0.9)); files.add(plane(0.16, 0.06, mat({ map: cnv(24, 8, (c) => { c.fillStyle = "#f0ecd8"; c.fillRect(0, 0, 24, 8); txt(c, ["0001-", "1000-", "2000-", "4000-"][k], 12, 4, 6, "#333"); }) }), -2.675, 0.39 + k * 0.32, -0.9, LEFT)); }
  R.parts.copies.files = files;
  at(room, "locker", files, "The filing cabinet");
  // a long mirror on the valve wall
  const mirror = new THREE.Group();
  mirror.add(box(0.06, 1.7, 1.1, 0x3a3a34, 3.15, 1.15, -0.85));
  const glass = plane(0.98, 1.58, mat({ color: 0xb8cccc, emissive: 0x202a2a }), 3.11, 1.15, -0.85, RIGHT); mirror.add(glass); R.parts.copies.glass = glass;
  at(room, "valves", mirror, "The mirror");
  // an IV stand and a clipboard rack by the galley
  const iv = new THREE.Group();
  iv.add(cyl(0.015, 1.7, 0xb8b8b8, 1.0, 0.85, 3.4, 5), box(0.5, 0.02, 0.02, 0xb8b8b8, 1.0, 1.7, 3.4), box(0.12, 0.2, 0.05, mat({ color: 0xd8f0f8, transparent: true, opacity: 0.7 }), 0.85, 1.55, 3.4));
  const rack = box(0.9, 0.7, 0.05, 0x5a5a50, 1.75, 1.05, 3.95); iv.add(rack);
  for (let k = 0; k < 6; k++) iv.add(plane(0.12, 0.17, mat({ map: cnv(12, 18, (c) => { c.fillStyle = "#f0ecd8"; c.fillRect(0, 0, 12, 18); c.fillStyle = "#444"; for (let y = 4; y < 18; y += 3) c.fillRect(2, y, 8, 1); c.fillStyle = "#888"; c.fillRect(3, 0, 6, 2); }) }), 1.43 + (k % 3) * 0.3, 1.2 - Math.floor(k / 3) * 0.3, 3.92, BACK));
  R.parts.copies.rack = rack;
  at(room, "galley", iv, "The clipboards");
  door(room, "#6a7474");
}

// ---------- MOTHER's own pod ----------
function core(room) {
  const racks = new THREE.Group();
  R.parts.core.leds = [];
  for (const z of [0.9, 1.75, 2.6]) {
    racks.add(box(0.6, 2.0, 0.7, 0x1e2422, -2.85, 1.0, z));
    for (let k = 0; k < 10; k++) { const l = box(0.01, 0.05, 0.05, basic({ color: k % 3 ? 0x2f6d3a : 0x8c2b25 }), -2.54, 0.3 + k * 0.16, z - 0.21 + (k % 2) * 0.14 + (k % 4 > 1 ? 0.14 : 0)); racks.add(l); R.parts.core.leds.push(l); }
  }
  at(room, "bunk", racks, "The racks");
  // the levers where the locker would be: one for every pod
  const levers = new THREE.Group();
  const plate = box(0.08, 1.2, 1.2, 0x4a3a2a, -3.12, 1.2, -0.9); levers.add(plate); R.parts.core.plate = plate;
  R.parts.core.levers = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { const lv = new THREE.Group(); lv.position.set(-3.05, 0.75 + r * 0.28, -1.35 + k * 0.18); const arm = box(0.12, 0.015, 0.015, 0xc8a040, 0.06, 0, 0); arm.rotation.z = -0.4; lv.add(arm, box(0.02, 0.03, 0.03, 0x2a2a2a, 0, 0, 0)); levers.add(lv); R.parts.core.levers.push(lv); }
  at(room, "locker", levers, "The levers");
  // her eye on the valve wall
  const eye = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 8, 24), mat({ color: 0x2a2a2a })); rim.position.set(3.13, 1.3, -0.85); rim.rotation.y = RIGHT;
  const iris = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), basic({ color: 0x3a0806 })); iris.position.set(3.14, 1.3, -0.85); iris.rotation.y = RIGHT;
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.11, 18), basic({ color: 0xff3020 })); pupil.position.set(3.12, 1.3, -0.85); pupil.rotation.y = RIGHT;
  eye.add(rim, iris, pupil); R.parts.core.pupil = pupil;
  at(room, "valves", eye, "Her eye");
  // the logs terminal by the galley
  const term = new THREE.Group();
  term.add(box(0.9, 0.75, 0.5, 0x2a2e2c, 1.3, 0.38, 3.5), box(0.6, 0.45, 0.35, 0x1a1e1c, 1.3, 1.0, 3.6));
  const scr = plane(0.5, 0.34, basic({ map: cnv(48, 32, (c) => { c.fillStyle = "#041208"; c.fillRect(0, 0, 48, 32); c.fillStyle = "#4ad06a"; c.font = "5px monospace"; ["CARETAKER UNIT 7", "LOG 4111", "> _"].forEach((l, i) => c.fillText(l, 3, 8 + i * 7)); }) }), 1.3, 1.0, 3.42, BACK);
  term.add(scr); R.parts.core.screen = scr;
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
  chapel: { locker: { pos: [-1.6, 1.3, -0.9], at: [-3.0, 1.15, -0.9] }, valves: (a) => (a < 1 ? { pos: [1.15, 1.5, -0.85], at: [3.2, 0.85, -0.85] } : { pos: [1.85, 1.4, -0.85], at: [3.2, 0.9, -0.85] }) },
  larder: { galley: { pos: [1.3, 1.6, 2.45], at: [1.3, 0.65, 3.55] } },
  copies: { locker: { pos: [-1.9, 1.45, -0.9], at: [-3.0, 1.2, -0.9] }, valves: { pos: [1.55, 1.3, -0.85], at: [3.2, 1.2, -0.85] } },
  // her racks run the length of the wall: stand well back to see all three
  core: { galley: { pos: [1.3, 1.55, 2.3], at: [1.3, 0.75, 3.55] }, locker: { pos: [-1.65, 1.3, -0.9], at: [-3.0, 1.2, -0.9] },
    bunk: (a) => (a < 1 ? { pos: [1.3, 1.5, 1.75], at: [-2.6, 1.0, 1.75] } : { pos: [-0.5, 1.35, 1.75], at: [-2.6, 1.0, 1.75] }) },
};
export const podSpot = (key, spot) => { const p = POSES[key]?.[spot]; return (typeof p === "function" ? p(W.aspect || 1.5) : p) || (spot === "galley" ? GALLEY : null); };

export function showRoom(key) {
  if (!BUILD[key]) key = null;
  R.now = key;
  if (R.cabin) R.cabin.visible = !key;
  for (const [k, r] of Object.entries(R.rooms)) r.group.visible = k === key;
  if (W.wallMat) W.wallMat.color.setHex(key ? TINT[key] : 0xffffff);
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
