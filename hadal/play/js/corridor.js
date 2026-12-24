// corridor.js — the corridor behind the hatch, built for real in the same scene
// as the cabin: through the open hatch you see straight down it, and you walk
// through. Round pod doors line both walls, each with its number stencilled on,
// a lamp over it (green: open, red: sealed, blue: been in, amber: open again),
// and MOTHER's own door at the far end. Uses the page's global THREE.
/* global THREE */
import { fine, worn } from "./font.js?v=n0s";
import { replaced, skinned, dressCorridor, W, ROOM, toTex, tween, ease } from "./world.js?v=n0s";

export const CX = -1.1;                     // the corridor runs straight back from the hatch
const HW = 1.2, H = 2.5;                    // half-width and height
const Z0 = ROOM.z1 + 0.06, LEN = 11.5, Z1 = Z0 + LEN;
const HATCH_Y = 1.05, HOLE = 0.46;
const EYE = 1.55;

const mat = (o) => new THREE.MeshLambertMaterial(o);
const basic = (o) => new THREE.MeshBasicMaterial(o);
function cnv(w, h, draw) { const c = fine(w, h); const g = c.getContext("2d"); draw(g, w, h); return c; }
const speckle = worn;
function stencil(g, text, x, y, size, col) { g.fillStyle = col; g.font = `600 ${size}px "Zilla Slab", Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, x, y); }

// A flat wall with round holes cut in it, its texture laid on like a plane's.
export function holedWall(w, h, holes, material) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.lineTo(-w / 2, -h / 2);
  for (const [x, y, r] of holes) { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(p); }
  const geo = new THREE.ShapeGeometry(s, 24);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  uv.needsUpdate = true;
  return new THREE.Mesh(geo, material);
}

// What each pod's door looks like.
const LOOK = {
  nursery: (g, w, h) => { speckle(g, w, h, "#8aa6b8"); g.fillStyle = "#e0c040"; g.fillRect(20, 40, 16, 9); g.fillRect(31, 34, 8, 8); g.fillStyle = "#d07a20"; g.fillRect(39, 37, 4, 2); g.fillStyle = "#222"; g.fillRect(34, 36, 1, 1); },
  chapel: (g, w, h) => { speckle(g, w, h, "#5a4030"); g.fillStyle = "#e8dcc0"; for (let i = 0; i < 9; i++) { const x = 6 + i * 6 + (Math.random() * 3 | 0); g.fillRect(x, h - 10 - (Math.random() * 10 | 0), 2, 14); } g.fillStyle = "#ffcf70"; g.fillRect(30, 40, 4, 6); g.fillStyle = "#e8dcc0"; g.fillRect(30, 46, 4, 8); },
  larder: (g, w, h) => { speckle(g, w, h, "#4a6070"); g.fillStyle = "rgba(230,245,255,.6)"; for (let i = 0; i < 160; i++) { const a = Math.random() * 6.3, r = 24 + Math.random() * 8; g.fillRect(32 + Math.cos(a) * r | 0, 32 + Math.sin(a) * r | 0, 2, 2); } g.fillStyle = "#2a3a44"; for (let i = 0; i < 4; i++) g.fillRect(24 + i * 4, 40, 1, 8); },
  copies: (g, w, h) => { speckle(g, w, h, "#5a6464"); g.fillStyle = "#a8c0c0"; g.fillRect(22, 36, 20, 16); g.fillStyle = "#d8ecec"; g.fillRect(24, 38, 6, 3); g.fillStyle = "#3a4444"; g.fillRect(31, 42, 2, 8); },
  core: (g, w, h) => { speckle(g, w, h, "#3a1010"); g.fillStyle = "#1a0606"; g.beginPath(); g.arc(32, 40, 12, 0, 7); g.fill(); g.fillStyle = "#ff3020"; g.beginPath(); g.arc(32, 40, 6, 0, 7); g.fill(); g.fillStyle = "#ffd0c0"; g.fillRect(30, 37, 2, 2); },
};
// What you can see through a pod's door when it opens: its light, and a shape or two.
function room(g, w, h, wall, floor) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0c0e0d"); gr.addColorStop(0.45, wall); gr.addColorStop(1, "#151816");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = floor; g.fillRect(0, h * 0.72, w, h * 0.28);
  g.fillStyle = "rgba(0,0,0,.35)"; for (let x = 0; x < w; x += 6) g.fillRect(x, h * 0.72, 1, h * 0.28);
  g.fillStyle = "rgba(255,240,200,.5)"; g.fillRect(w / 2 - 6, 4, 12, 2);   // the lamp over the table
  g.fillStyle = "#3a2a1a"; g.fillRect(w / 2 - 14, h * 0.62, 28, 4); g.fillRect(w / 2 - 12, h * 0.66, 2, 12); g.fillRect(w / 2 + 10, h * 0.66, 2, 12);   // the table
}
const GLIMPSE = {
  nursery: (g, w, h) => { room(g, w, h, "#b898b8", "#3a3040"); g.fillStyle = "#e8e0f0"; for (let i = 0; i < 6; i++) g.fillRect(4 + i * 3, 34, 1, 12); g.fillRect(4, 34, 16, 1); g.fillRect(4, 44, 16, 2); g.fillStyle = "#e0c040"; g.fillRect(44, 20, 5, 3); g.fillStyle = "#4a80e0"; g.fillRect(52, 23, 5, 3); },
  chapel: (g, w, h) => { room(g, w, h, "#8a6a40", "#2a2018"); g.fillStyle = "#e8dcc0"; g.fillRect(8, 26, 2, 8); g.fillRect(54, 26, 2, 8); g.fillStyle = "#ffcf70"; g.fillRect(8, 23, 2, 3); g.fillRect(54, 23, 2, 3); g.fillStyle = "#4a3020"; g.fillRect(6, 38, 14, 3); g.fillRect(44, 38, 14, 3); },
  larder: (g, w, h) => { room(g, w, h, "#6a8a9a", "#1e2a30"); g.fillStyle = "#9aaab4"; for (let y = 22; y < 46; y += 7) g.fillRect(4, y, 16, 1); g.fillStyle = "#c03030"; for (let y = 18; y < 46; y += 7) for (let x = 5; x < 19; x += 4) g.fillRect(x, y, 2, 3); },
  copies: (g, w, h) => { room(g, w, h, "#7a8686", "#222828"); for (const x of [6, 16, 46]) { g.fillStyle = "#5a6a70"; g.fillRect(x, 32, 7, 12); g.fillStyle = "#c8b8a0"; g.fillRect(x + 2, 27, 4, 4); } },
  core: (g, w, h) => { room(g, w, h, "#6a1a14", "#1a0806"); g.fillStyle = "#1a1e1c"; g.fillRect(3, 14, 10, 34); g.fillRect(51, 14, 10, 34); g.fillStyle = "#d8302a"; for (let y = 18; y < 46; y += 5) { g.fillRect(6, y, 2, 2); g.fillRect(55, y + 2, 2, 2); } g.fillStyle = "#ff3020"; g.beginPath(); g.arc(32, 22, 4, 0, 7); g.fill(); },
};
const LAMP = { open: 0x14c050, sealed: 0xb80e06, locked: 0xb80e06, cleared: 0x2a70c0, again: 0xe08a08 };

// left wall, right wall, the far end
const PLACE = {
  nursery: { side: -1, z: Z0 + 2.0 },
  chapel: { side: 1, z: Z0 + 3.3 },
  larder: { side: -1, z: Z0 + 5.2 },
  copies: { side: 1, z: Z0 + 6.5 },
  room: { side: -1, z: Z0 + 8.6, wood: true },
  core: { side: 0, z: Z1, big: true },
};

const C = { doors: {} };

export function buildCorridor(pods) {
  const g = new THREE.Group(); C.group = g;
  // cut the hatch through the cabin's back wall, so you can see down here from in there
  if (W.backWall) {
    const old = W.backWall, w = ROOM.x * 2;
    const cut = holedWall(w, ROOM.y, [[-CX, HATCH_Y - ROOM.y / 2, HOLE]], old.material);
    cut.position.copy(old.position); cut.rotation.copy(old.rotation);
    W.scene.remove(old); W.scene.add(replaced(cut)); W.backWall = cut;
  }
  const wallTex = (rx) => { const t = toTex(cnv(128, 128, (c, w, h) => { speckle(c, w, h, "#24403b", 900); c.fillStyle = "#0e1c1a"; c.fillRect(0, 0, 128, 2); c.fillRect(0, 0, 2, 128); c.fillStyle = "#4a6a60"; for (let y = 6; y < 128; y += 20) { c.fillRect(5, y, 2, 2); c.fillRect(121, y, 2, 2); } c.fillStyle = "#3a5a50"; c.fillRect(0, 92, 128, 3); }), [rx, 1.2]); return mat({ map: t }); };
  const sideMat = wallTex(LEN / 2.2), endMat = wallTex(1.1);
  // floor grating and ceiling
  const floorTex = toTex(cnv(64, 64, (c) => { c.fillStyle = "#0b1413"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#33433f"; for (let i = 0; i < 64; i += 8) { c.fillRect(i, 0, 2, 64); c.fillRect(0, i, 64, 2); } }), [3, 14]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, LEN), mat({ map: floorTex })); floor.rotation.x = -Math.PI / 2; floor.position.set(CX, 0, Z0 + LEN / 2); g.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, LEN), mat({ color: 0x182624 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(CX, H, Z0 + LEN / 2); g.add(ceil);

  // side walls, with round holes where the pod doors are (and a square one for 17)
  for (const side of [-1, 1]) {
    const here = pods.filter((p) => PLACE[p.key]?.side === side && !PLACE[p.key].wood);
    // the wall's own x runs along the corridor: on the left wall (facing +x) local x = -(z - mid)
    const mid = Z0 + LEN / 2, dir = side < 0 ? -1 : 1;
    const holes = here.map((p) => [dir * (PLACE[p.key].z - mid), HATCH_Y - H / 2, HOLE]);
    const w = holedWall(LEN, H, holes, sideMat);
    w.position.set(CX + side * HW, H / 2, mid); w.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(w);
  }
  // the near end: our own hatch, seen from outside
  const near = holedWall(HW * 2, H, [[0, HATCH_Y - H / 2, HOLE]], endMat); near.position.set(CX, H / 2, Z0); g.add(near);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(HOLE, HOLE, Z0 - ROOM.z1 + 0.02, 18, 1, true), mat({ color: 0x2a3632, side: THREE.DoubleSide }));
  sleeve.rotation.x = Math.PI / 2; sleeve.position.set(CX, HATCH_Y, (Z0 + ROOM.z1) / 2); g.add(sleeve);
  const ours = new THREE.Group();
  const oursRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.08, 6, 18), mat({ color: 0x4a4f44 })); oursRing.position.set(0, HATCH_Y, 0.02); ours.add(oursRing);
  const oursSign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.15), mat({ map: toTex(cnv(64, 16, (c, w, h) => { speckle(c, w, h, "#c8c0a8", 40); stencil(c, "HADAL", 32, 9, 11, "#2a2a24"); })) }));
  oursSign.position.set(0, 1.82, 0.01); ours.add(oursSign);
  ours.position.set(CX, 0, Z0 + 0.005);
  pickable(ours, { kind: "backHatch", label: "The hatch back into your pod" });
  g.add(ours);

  // the far end, MOTHER's wall, with her door in it
  const far = holedWall(HW * 2, H, [[0, 1.2 - H / 2, 0.66]], endMat); far.position.set(CX, H / 2, Z1); far.rotation.y = Math.PI; g.add(far);

  // ribs, pipes and strip lights
  const rib = mat({ color: 0x1e2c29 });
  for (let z = Z0 + 1.0; z < Z1 - 0.3; z += 1.65) {
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, H, 0.12), rib); r.position.set(CX + s * (HW - 0.05), H / 2, z); g.add(r); }
    const t = new THREE.Mesh(new THREE.BoxGeometry(HW * 2, 0.1, 0.12), rib); t.position.set(CX, H - 0.05, z); g.add(t);
  }
  const pipe = mat({ color: 0x34443f });
  for (const [x, y] of [[CX - HW + 0.18, H - 0.15], [CX - HW + 0.32, H - 0.12], [CX + HW - 0.2, H - 0.14]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, LEN, 6), pipe); p.rotation.x = Math.PI / 2; p.position.set(x, y, Z0 + LEN / 2); g.add(p); }
  C.strips = [];
  for (let z = Z0 + 1.6; z < Z1 - 0.5; z += 2.3) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.9), basic({ color: 0xcfe8de })); s.position.set(CX, H - 0.02, z); g.add(s); C.strips.push(s); }
  for (const z of [Z0 + 2.6, Z0 + 7.4]) { const l = new THREE.PointLight(0xcfe8de, 0.9, 4.6, 1.6); l.position.set(CX, H - 0.3, z); g.add(l); }
  const red = new THREE.PointLight(0xff3020, 0.5, 3.2, 2); red.position.set(CX, 1.8, Z1 - 0.8); g.add(red);

  // the plain shell steps aside when the modelled one arrives
  C.plain = g.children.filter((o) => o !== ours && !o.isLight); skinned("door_ours", ours, { pack: "corridor", world: true });
  for (const p of pods) buildDoor(g, p);
  W.scene.add(g);
  // one strip light that can't make its mind up
  const flick = C.strips[2];
  const prevFrame = W.frame;
  W.frame = (dt, now) => { prevFrame?.(dt, now); if (flick) flick.material.color.setHex(Math.sin(now * 0.013) + Math.sin(now * 0.0031) > 1.6 ? 0x3a4a44 : 0xcfe8de); };
  return C;
}

function pickable(o, data) { o.traverse((m) => { if (m.isMesh) { m.userData = data; W.pickables.push(m); } }); }

function buildDoor(g, pod) {
  const at = PLACE[pod.key]; if (!at) return;
  const d = new THREE.Group();
  const label = `Pod ${pod.num}`;
  const r = at.big ? 0.66 : 0.5;
  if (at.wood) {
    // not a pod door at all: a front door, wood, a brass 17, light under it
    const tex = toTex(cnv(48, 96, (c, w, h) => { speckle(c, w, h, "#5a3a22", 200); c.strokeStyle = "#3a2414"; c.lineWidth = 2; c.strokeRect(6, 8, 36, 36); c.strokeRect(6, 52, 36, 36); c.fillStyle = "#c8a040"; c.fillRect(17, 22, 14, 10); stencil(c, "17", 24, 27, 9, "#3a2410"); c.fillStyle = "#b0b0a8"; c.fillRect(38, 50, 5, 10); }));
    const leaf = new THREE.Group(); leaf.position.set(-0.45, 0, 0.02);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.0, 0.05), mat({ map: tex })); panel.position.set(0.45, 1.0, 0); leaf.add(panel);
    const frame = mat({ color: 0x3a2a1a });
    for (const [w, h, x, y] of [[0.08, 2.1, -0.49, 1.05], [0.08, 2.1, 0.49, 1.05], [1.06, 0.08, 0, 2.08]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), frame); f.position.set(x, y, 0.02); d.add(f); }
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.025), basic({ color: 0xfff0b0 })); glow.position.set(0, 0.012, 0.05); glow.rotation.x = -Math.PI / 2; d.add(glow);
    const behind = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.98), basic({ color: 0x0a0806 })); behind.position.set(0, 1.0, 0.004); d.add(behind);
    d.add(leaf);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), basic({ color: LAMP.sealed })); lamp.position.set(0.62, 1.9, 0.04); d.add(lamp);
    Object.assign(C.doors, { [pod.key]: { d, leaf, lamp, centre: 1.0, wood: true } });
    skinned("leaf_room", leaf, { pack: "corridor" }); skinned("door_room", d, { pack: "corridor", world: true, keep: [leaf, lamp, glow, behind] });
    buildKeypad(d, pod, -0.8, 1.15);
  } else {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(r + 0.05, 0.07, 6, 20), mat({ color: 0x4a4f44 })); frame.position.set(0, at.big ? 1.2 : HATCH_Y, 0.02); d.add(frame);
    // behind the door: a short round passage, and the pod's own light at the end of it
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.7, 20, 1, true), mat({ color: 0x24302c, side: THREE.DoubleSide }));
    sleeve.rotation.x = Math.PI / 2; sleeve.position.set(0, frame.position.y, -0.35); d.add(sleeve);
    const view = new THREE.Mesh(new THREE.CircleGeometry(r, 20), basic({ map: toTex(cnv(64, 64, (c, w, h) => (GLIMPSE[pod.key] || GLIMPSE.copies)(c, w, h))) }));
    view.position.set(0, frame.position.y, -0.7); d.add(view);
    const tex = toTex(cnv(64, 64, (c, w, h) => { (LOOK[pod.key] || LOOK.copies)(c, w, h); stencil(c, String(pod.num), 32, 18, 16, "rgba(230,226,210,.9)"); }));
    const leaf = new THREE.Group(); leaf.position.set(-r, frame.position.y, 0);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 20), mat({ map: tex })); disc.position.set(r, 0, 0); leaf.add(disc);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(r * 0.3, 0.022, 5, 12), mat({ color: 0x7a6a4a })); wheel.position.set(r, -r * 0.35, 0.04); leaf.add(wheel);
    d.add(leaf);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.15), mat({ map: toTex(cnv(64, 16, (c, w, h) => { speckle(c, w, h, "#c8c0a8", 40); stencil(c, `POD ${pod.num}`, 32, 9, 10, "#2a2a24"); })) }));
    sign.position.set(0, frame.position.y + r + 0.26, 0.01); d.add(sign);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), basic({ color: LAMP.sealed })); lamp.position.set(r + 0.2, frame.position.y + r * 0.8, 0.04); d.add(lamp);
    view.material.map.dispose(); new THREE.TextureLoader().load(new URL(`../assets/see_${pod.key}.webp?v=n0s`, import.meta.url).href, (t) => { t.encoding = THREE.sRGBEncoding; view.material.map = t; view.material.color.setScalar(0.8); });
    skinned("leaf_" + pod.key, leaf, { pack: "corridor" }); skinned("door_" + pod.key, d, { pack: "corridor", world: true, keep: [leaf, view, sign, lamp] });
    C.doors[pod.key] = { d, leaf, lamp, centre: frame.position.y };
    if (pod.key !== "nursery") buildKeypad(d, pod, at.big ? -0.95 : -(r + 0.4), frame.position.y);
  }
  // stand it in its wall, facing into the corridor
  if (at.side === 0) { d.position.set(CX, 0, at.z - 0.005); d.rotation.y = Math.PI; }
  else { d.position.set(CX + at.side * (HW - 0.005), 0, at.z); d.rotation.y = at.side < 0 ? Math.PI / 2 : -Math.PI / 2; }
  pickable(d, { kind: "pod", key: pod.key, label });
  const kp = C.keypads[pod.key];
  if (kp) { pickable(kp.plate, { kind: "keypad", key: pod.key, label: "A keypad" }); kp.wheels.forEach((w, i) => pickable(w, { kind: "wheel", key: pod.key, i, label: "A number wheel" })); }
  g.add(d);
}

// Every door after the first has a keypad beside it: four number wheels. The
// numbers are in the pod before it.
C.keypads = {};
function buildKeypad(d, pod, x, y) {
  // on a bracket, standing out past the wall's ribs
  const k = new THREE.Group(); k.position.set(x, y, 0.14);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.03), mat({ color: 0x2a3230 }));
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.13), mat({ color: 0x1e2624 })); bracket.position.z = -0.075; k.add(bracket);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.065), mat({ map: toTex(cnv(48, 12, (c, w, h) => { speckle(c, w, h, "#c8c0a8", 20); stencil(c, "CODE", 24, 7, 8, "#2a2a24"); })) }));
  lab.position.set(0, 0.1, 0.016);
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.009, 20), basic({ color: 0x5a1a14 })); led.position.set(0.11, -0.11, 0.016);
  k.add(plate, lab, led);
  const wheels = [], cvs = [], val = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Group(); w.position.set(-0.099 + i * 0.066, -0.025, 0.02);
    const c = cnv(16, 24, () => {}); const t = toTex(c);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.1, 0.03), mat({ color: 0x14181a }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.09), mat({ map: t })); face.position.z = 0.0155;
    w.add(body, face); k.add(w); wheels.push(w); cvs.push({ c, t });
  }
  d.add(k);
  const kp = { group: k, plate, wheels, cvs, val, led };
  kp.paint = (i) => { const g2 = cvs[i].c.getContext("2d"); g2.fillStyle = "#d8dcd0"; g2.fillRect(0, 0, 16, 24); g2.fillStyle = "#9aa098"; g2.fillRect(0, 0, 16, 3); g2.fillRect(0, 21, 16, 3); stencil(g2, String(val[i]), 8, 13, 15, "#1a1e1c"); cvs[i].t.needsUpdate = true; };
  for (let i = 0; i < 4; i++) kp.paint(i);
  C.keypads[pod.key] = kp;
}
export const dress = () => dressCorridor(C.group, C.plain);
export const hasKeypad = (key) => !!C.keypads[key];
export const wheelCode = (key) => C.keypads[key]?.val.join("") || "";
export function turnWheel(key, i) {
  const kp = C.keypads[key]; if (!kp) return "";
  kp.val[i] = (kp.val[i] + 1) % 10; kp.paint(i);
  const w = kp.wheels[i]; tween(150, (e) => { w.rotation.x = Math.sin(e * Math.PI) * 0.5; });
  return kp.val.join("");
}
export function setWheels(key, code) { const kp = C.keypads[key]; if (!kp) return; [...String(code)].forEach((ch, i) => { kp.val[i] = +ch; kp.paint(i); }); }
export function keypadLit(key, ok) { const kp = C.keypads[key]; if (kp) kp.led.material.color.setHex(ok ? 0x4ad06a : 0x5a1a14); }
// Up close to a keypad, square on.
export function keypadPose(key, aspect = 1.5) {
  const kp = C.keypads[key]; if (!kp) return null;
  kp.group.updateWorldMatrix(true, false);
  const c = new THREE.Vector3(); kp.group.getWorldPosition(c);
  const { n } = doorFrame(key), dist = aspect < 1 ? 0.95 : 0.6;
  return { pos: [c.x + n[0] * dist, c.y + 0.05, c.z + n[2] * dist], at: [c.x, c.y - 0.01, c.z] };
}

// Light each door's lamp for its state.
export function setDoors(states) {
  for (const s of states) { const o = C.doors[s.key]; if (o) o.lamp.material.color.setHex(LAMP[s.state] || LAMP.sealed); }
}

// Swing a door open (1) or shut (0).
export function shutAll() { for (const o of Object.values(C.doors)) o.leaf.rotation.y = 0; }
export function swing(key, to = 1, ms = 700) {
  const o = C.doors[key]; if (!o) return Promise.resolve();
  const target = to ? (o.wood ? -1.4 : -1.7) : 0, from = o.leaf.rotation.y;
  if (!ms) { o.leaf.rotation.y = target; return Promise.resolve(); }
  return tween(ms, (k) => { o.leaf.rotation.y = from + (target - from) * k; }, ease.inOut);
}

// Where to stand: just inside the hatch looking down the corridor; in front of a door.
export const ENTRY = { pos: [CX, EYE, Z0 + 1.0], at: [CX, 1.3, Z0 + 8] };
function doorFrame(key) {
  const at = PLACE[key], o = C.doors[key];
  const n = at.side === 0 ? [0, 0, -1] : [-at.side, 0, 0];
  const c = at.side === 0 ? [CX, o.centre, at.z] : [CX + at.side * HW, o.centre, at.z];
  return { n, c };
}
export function doorPose(key, aspect = 1.5) {
  const { n, c } = doorFrame(key);
  const dist = PLACE[key].side === 0 ? (aspect < 1 ? 2.6 : 1.9) : (aspect < 1 ? 1.95 : 1.65);
  return { pos: [c[0] + n[0] * dist, 1.45, c[2] + n[2] * dist], at: [c[0], c[1] + 0.05, c[2]] };
}
// Stepping into the doorway.
export function intoPose(key) {
  const { n, c } = doorFrame(key);
  return { pos: [c[0] + n[0] * 0.15, c[1] + 0.15, c[2] + n[2] * 0.15], at: [c[0] - n[0] * 2, c[1], c[2] - n[2] * 2] };
}
// Walking through our own hatch, either way.
export const THROUGH = {
  near: { pos: [CX, 1.28, ROOM.z1 - 1.1], at: [CX, 1.2, Z0 + 4] },   // in the cabin, lined up on the hatch
  past: { pos: [CX, 1.3, Z0 + 0.5], at: [CX, 1.3, Z0 + 6] },         // just through it
  back: { pos: [CX, 1.3, Z0 + 0.7], at: [CX, 1.15, ROOM.z1 - 3] },    // in the corridor, facing the hatch
  inside: { pos: [CX, 1.28, ROOM.z1 - 0.7], at: [CX, 1.1, 0] },       // back through, in the cabin
};
