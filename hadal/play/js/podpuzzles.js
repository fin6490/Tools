// podpuzzles.js — every pod's room hides the way into the next. Each pod has a
// chain of three: two locks you work out from what's around the room, and a last
// thing its keeper's boss stands in front of until you've beaten it. Together
// they give the four numbers for the next door down the corridor. The answers are
// rolled once per save, so they can't be looked up. Uses the page's global THREE.
/* global THREE */
import { fine } from "./font.js?v=n0u";
import { W, toTex, tween, ease } from "./world.js?v=n0u";
import { part, roomGroup } from "./podrooms.js?v=n0u";

const mat = (o) => new THREE.MeshLambertMaterial(o);
const basic = (o) => new THREE.MeshBasicMaterial(o);
function canvas(w, h) { const c = fine(w, h); const g = c.getContext("2d"); return c; }
function txt(g, s, x, y, size, col, align = "center") { g.fillStyle = col; g.font = `600 ${size}px "Zilla Slab", Georgia, serif`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y); }
function paintOn(mesh, w, h, draw) {
  const c = canvas(w, h); draw(c.getContext("2d"), w, h);
  const t = toTex(c); const old = mesh.material;
  mesh.material = (old.isMeshBasicMaterial ? basic : mat)({ map: t, transparent: !!old.transparent });
  return c;
}
const LEFT = Math.PI / 2, RIGHT = -Math.PI / 2, BACK = Math.PI;
const B = "<b>", b_ = "</b>";

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
function shuffle(r, arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const pad2 = (n) => String(n).padStart(2, "0");

// which door each pod's chain opens
export const NEXT = { nursery: "chapel", chapel: "larder", larder: "copies", copies: "core", core: "room" };
const FROM = Object.fromEntries(Object.entries(NEXT).map(([a, b]) => [b, a]));
const BOSS = { nursery: "matron", chapel: "deacon", larder: "cook", copies: "first", core: "core" };
const BOSS_NAME = { nursery: "the Matron", chapel: "the Deacon", larder: "the Cook", copies: "the First", core: "MOTHER's core" };

const P = { mem: null, cb: {}, D: {}, dials: {}, pp: {} };
const st = () => P.mem.podp;
const done = (pod, n) => !!st().done[`${pod}.${n}`];
const beaten = (pod) => !!(P.mem.bosses?.[BOSS[pod]] || P.mem.corridor?.cleared?.[pod]);
function mark(pod, n) { st().done[`${pod}.${n}`] = true; P.cb.save?.(); }
const sfx = (k) => P.cb.sfx?.(k);
export const stepsDone = (pod) => [1, 2, 3].filter((n) => done(pod, n)).length;
export function codeFor(door) { const p = FROM[door]; return p ? P.D[p]?.code : null; }
export const chainOf = (door) => FROM[door] || null;

// ---------- the rolled answers ----------
function makeData(seed) {
  const D = {};
  { // the Nursery
    const r = rng(seed + 11);
    const NAMES = ["ADA", "BEN", "KIT", "OLA", "MAE", "SAM", "IVY", "DOT", "GUS", "RAE", "TOM", "PIP", "LEN", "NIA", "ROB", "FAY"];
    const tea = shuffle(r, NAMES).slice(0, 4), miss = tea[ri(r, 0, 3)];
    const grew = shuffle(r, tea.filter((n) => n !== miss));
    const hts = shuffle(r, [84, 88, 91, 95, 97, 102, 106, 110]).slice(0, 3);
    const letters = [...new Set((tea.join("") + "SNORTHEMUW").split(""))];
    const blocks = [0, 1, 2].map((i) => { const set = [miss[i]]; for (const ch of shuffle(r, letters)) { if (set.length >= 6) break; if (!set.includes(ch)) set.push(ch); } return shuffle(r, set); });
    const little = ri(r, 11, 39), gap = ri(r, 12, 59), bigFirst = r() < 0.5;
    const fish = shuffle(r, ["yellow", "blue", "red", "green"]);
    D.nursery = { tea, miss, grew, hts, blocks, little, big: little + gap, gap, bigFirst, fish, code: pad2(gap) + (fish.indexOf("blue") + 1) + (fish.indexOf("red") + 1) };
  }
  { // the Chapel
    const r = rng(seed + 23);
    const a = ri(r, 4100, 4118), d = ri(r, 2, 6);
    const rows = [a, a + d, a + 3 * d, a + 6 * d], next = a + 10 * d;
    const first = ri(r, 10, 99), tithe = ri(r, 10, 99);
    D.chapel = { rows, next, first, tithe, code: pad2(first) + pad2(tithe) };
  }
  { // the Larder
    const r = rng(seed + 37);
    let w, target;
    for (;;) {
      w = shuffle(r, [2, 3, 4, 5, 6, 7, 8, 9, 11, 13]).slice(0, 4).sort((x, y) => x - y);
      const pick = shuffle(r, [0, 1, 2, 3]).slice(0, ri(r, 2, 3));
      target = pick.reduce((s, i) => s + w[i], 0);
      if (!w.includes(target) && target !== w.reduce((s, x) => s + x, 0)) break;
    }
    const L = ri(r, 20, 80), lots = [L, L + 1, L + 2, L + 3, L + 4], missLot = lots[ri(r, 0, 4)];
    const first = ri(r, 10, 99), half = ri(r, 10, 49);
    D.larder = { w, target, lots, missLot, hooks: lots.filter((x) => x !== missLot), first, half, code: pad2(first) + pad2(half * 2) };
  }
  { // the Copies
    const r = rng(seed + 51);
    const G = [2, 3, 4, 5, 6, 7, 9];
    const s = shuffle(r, G).slice(0, 3).join("");
    const odd = ri(r, 0, 2), base = [ri(r, 38, 44), ri(r, 45, 52), ri(r, 38, 50)], at = ri(r, 0, 2), off = ri(r, 2, 4) * (r() < 0.5 ? -1 : 1);
    const pulses = [0, 1, 2].map((c) => base.map((p, j) => p + (c === odd && j === at ? off : 0)));
    const first = ri(r, 10, 99), last = shuffle(r, G).slice(0, 2).join("");
    D.copies = { s, odd, pulses, first, last, code: pad2(first) + last };
  }
  { // MOTHER's own pod
    const r = rng(seed + 67);
    const reds = [ri(r, 1, 9), ri(r, 1, 9), ri(r, 1, 9)];
    const first = ri(r, 10, 99), last = ri(r, 10, 99);
    D.core = { levers: [3, 9, 12, 15], reds, first, last, code: pad2(first) + pad2(last) };
  }
  return D;
}

// ---------- a row of things you turn: blocks, tiles, number wheels ----------
// faces: what each one can show; at: where the first sits; step: from one to the next.
function dialRow(pod, lock, spot, { faces, at, step, size = [0.1, 0.13, 0.03], ry = 0, tilt = 0, col = "#e8dcc0", ink = "#2a1a10", bodyCol = 0x5a3a22, start }) {
  const g = roomGroup(pod);
  const row = { faces, val: start || faces.map(() => 0), tex: [], cv: [], meshes: [] };
  faces.forEach((f, i) => {
    const d = new THREE.Group();
    d.position.set(at[0] + step[0] * i, at[1] + step[1] * i, at[2] + step[2] * i); d.rotation.y = ry; d.rotation.x = tilt;
    const body = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), mat({ color: bodyCol }));
    const c = canvas(24, 32), t = toTex(c);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(size[0] * 0.92, size[1] * 0.92), mat({ map: t }));
    face.position.z = size[2] / 2 + 0.002;
    d.add(body, face);
    for (const m of [body, face]) { m.userData = { kind: "pp", pod, lock, i, spot }; W.pickables.push(m); }
    g.add(d);
    row.cv.push(c); row.tex.push(t); row.meshes.push(d);
    row.paint = (k) => { const g2 = row.cv[k].getContext("2d"); g2.fillStyle = col; g2.fillRect(0, 0, 24, 32); txt(g2, String(row.faces[k][row.val[k]]), 12, 17, 22, ink); row.tex[k].needsUpdate = true; };
  });
  faces.forEach((_, k) => row.paint(k));
  row.word = () => row.val.map((v, k) => row.faces[k][v]).join("");
  row.set = (word) => { [...String(word)].forEach((ch, k) => { const j = row.faces[k].findIndex((x) => String(x) === ch); if (j >= 0) row.val[k] = j; row.paint(k); }); };
  row.turn = (k) => { row.val[k] = (row.val[k] + 1) % row.faces[k].length; row.paint(k); const m = row.meshes[k]; const r0 = m.rotation.x; tween(160, (e) => { m.rotation.x = r0 + Math.sin(e * Math.PI) * 0.25; }); };
  P.dials[`${pod}.${lock}`] = row;
  return row;
}
const DIGITS = () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
function asPP(mesh, pod, lock, spot, i = 0) { mesh.traverse((m) => { if (m.isMesh) { m.userData = { kind: "pp", pod, lock, i, spot }; if (!W.pickables.includes(m)) W.pickables.push(m); } }); }

// ---------- build what each chain needs into its room ----------
const COL = { yellow: 0xe0c040, blue: 0x4a80e0, red: 0xe05050, green: 0x50b060 };
function buildNursery(D) {
  // the cot cards and the fish over them
  const cards = part("nursery", "cards") || [];
  const nums = D.bigFirst ? [D.big, D.little] : [D.little, D.big];
  cards.forEach((c, i) => paintOn(c, 32, 16, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 32, 16); txt(g, `No. ${nums[i]}`, 16, 8, 7, "#334"); }));
  (part("nursery", "fish") || []).forEach((f, k) => { f.material = mat({ color: COL[D.fish[k]] }); const tail = f.parent.children[f.parent.children.indexOf(f) + 1]; if (tail) tail.material = f.material; });
  // three blocks on the toy chest's lid, and the lid on a hinge
  const lid = part("nursery", "lid");
  const hinge = new THREE.Group(); hinge.position.set(-3.16, 0.505, -0.9); roomGroup("nursery").add(hinge);
  hinge.attach(lid);
  const row = dialRow("nursery", "blocks", "locker", { faces: D.blocks, at: [-2.8, 0.58, -0.68], step: [0, 0, -0.22], size: [0.13, 0.13, 0.13], ry: LEFT, col: "#f4ecd8", ink: "#b04848", bodyCol: 0xe8c84a, start: D.blocks.map((f, k) => (f.indexOf(D.miss[k]) + 1 + k) % f.length) });
  for (const m of row.meshes) hinge.attach(m);
  P.pp.hinge = hinge;
  const key = part("nursery", "key"); if (key) key.visible = false;
  const box = part("nursery", "musicbox"); if (box) asPP(box, "nursery", "box", "valves");
  const bunk = roomGroup("nursery");
  if (done("nursery", 1)) { row.set(D.miss); hinge.rotation.z = 1.25; if (key) key.visible = true; }
  void bunk;
}
function buildChapel(D) {
  const board = part("chapel", "board");
  if (board) paintOn(board, 48, 84, (c, w, h) => { c.fillStyle = "#2a1a10"; c.fillRect(0, 0, w, h); txt(c, "HYMNS", 24, 6, 7, "#c8a040"); D.rows.forEach((n, i) => { c.fillStyle = "#e8dcc0"; c.fillRect(6, 11 + i * 11.4, 36, 10); txt(c, String(n), 24, 16.4 + i * 11.4, 8.5, "#2a1a10"); }); txt(c, "AND THE NEXT", 24, 60.5, 5.6, "#c8a040"); });
  const row = dialRow("chapel", "hymn", "locker", { faces: [1, 2, 3, 4].map(DIGITS), at: [-2.872, 0.935, -0.705], step: [0, 0, -0.13], size: [0.11, 0.14, 0.025], ry: LEFT, tilt: 0 });
  if (done("chapel", 1)) row.set(D.next);
  // the organ's ten keys, numbered
  const g = roomGroup("chapel"); P.pp.keys = [];
  for (let k = 0; k < 10; k++) {
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.085), mat({ color: 0xece4d0 }));
    key.position.set(2.74, 0.865, -1.28 + k * 0.095);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), mat({ map: toTex((() => { const c = canvas(16, 16); txt(c.getContext("2d"), String(k), 8, 9, 13, "#5a4a30"); return c; })()), transparent: true }));
    lab.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); lab.position.set(-0.03, 0.016, 0); key.add(lab);
    asPP(key, "chapel", "organ", "valves", k); g.add(key); P.pp.keys.push(key);
  }
  P.pp.played = [];
  if (done("chapel", 2)) drainFont(false);
}
function drainFont(animate) {
  const w = part("chapel", "water"); if (!w) return;
  w.material = mat({ color: 0x3a3a34 });
  if (animate) { const y0 = w.position.y; tween(2400, (e) => { w.position.y = y0 - e * 0.2; }, ease.inOut); } else w.position.y -= 0.2;
}
function buildLarder(D) {
  const g = roomGroup("larder");
  // four tins by the scales, stamped with their weights
  P.pp.tins = []; P.pp.onScale = new Set();
  const OFF = [[1.0, 3.3], [1.0, 3.58], [1.27, 3.3], [1.27, 3.58]], ON = [[1.5, 3.4], [1.61, 3.4], [1.5, 3.51], [1.61, 3.51]];
  D.w.forEach((wt, k) => {
    const t = new THREE.Group();
    const c = canvas(16, 16); const x = c.getContext("2d"); x.fillStyle = "#c8c8c0"; x.fillRect(0, 0, 16, 16); txt(x, String(wt), 8, 9, 11, "#a02020");
    const side = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 10), mat({ color: 0xb8b8b0 }));
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.044, 10), mat({ map: toTex(c) })); top.rotation.set(-Math.PI / 2, 0, Math.PI); top.position.y = 0.051;
    t.add(side, top); t.userData.off = OFF[k]; t.userData.on = ON[k];
    t.position.set(OFF[k][0], 0.755, OFF[k][1]);
    asPP(t, "larder", "tin", "galley", k); g.add(t); P.pp.tins.push(t);
  });
  const scales = part("larder", "scales"), face = scales?.children[3];
  if (face) { P.pp.faceCv = paintOn(face, 32, 32, () => {}); paintScale(0); }
  // the cold room's dial, frosted over until the defrost runs
  const row = dialRow("larder", "cold", "locker", { faces: [DIGITS(), DIGITS()], at: [-3.05, 1.34, -0.83], step: [0, 0, -0.14], size: [0.11, 0.14, 0.03], ry: LEFT, col: "#dfe8ec", ink: "#1a2a34", bodyCol: 0x5a6a74 });
  const rime = () => { const cv = document.createElement("canvas"); cv.width = 288; cv.height = 192; const c = cv.getContext("2d"); let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { const a = r() * 6.28, k = Math.sqrt(r()) * 0.8, x = 144 + Math.cos(a) * 128 * k, y = 96 + Math.sin(a) * 84 * k, q = 12 + r() * 22, g2 = c.createRadialGradient(x, y, 0, x, y, q); g2.addColorStop(0, "rgba(226,240,250,.34)"); g2.addColorStop(1, "rgba(210,232,248,0)"); c.fillStyle = g2; c.fillRect(x - q, y - q, q * 2, q * 2); }
    c.lineCap = "round"; for (let i = 0; i < 120; i++) { const a = r() * 6.28, k = 0.35 + r() * 0.5, x = 144 + Math.cos(a) * 130 * k, y = 96 + Math.sin(a) * 86 * k, t = r() * 6.28; for (let j = 0; j < 6; j++) { const l = 4 + r() * 11; c.strokeStyle = `rgba(245,252,255,${0.15 + r() * 0.4})`; c.lineWidth = 0.6 + r(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t + j * 1.047) * l, y + Math.sin(t + j * 1.047) * l); c.stroke(); } }
    const m = new THREE.CanvasTexture(cv); m.encoding = THREE.sRGBEncoding; return m; };
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.30), mat({ map: rime(), transparent: true, side: THREE.DoubleSide }));
  frost.position.set(-3.025, 1.34, -0.9); frost.rotation.y = LEFT; g.add(frost); P.pp.frost = frost;
  asPP(frost, "larder", "cold", "locker", -1);
  if (done("larder", 1)) { frost.visible = false; D.w.forEach((_, k) => { if (sumSet(D, k)) moveTin(k, true, false); }); }
  if (done("larder", 2)) { row.set(pad2(D.missLot)); const h = part("larder", "handle"); if (h) h.rotation.x = 0.9; }
  (part("larder", "tags") || []).forEach((t, k) => paintOn(t, 16, 12, (c) => { c.fillStyle = "#f8f0d8"; c.fillRect(0, 0, 16, 12); txt(c, pad2(D.hooks[k]), 8, 6, 8, "#333"); }));
}
// which tins make the target (the first way found), for showing it solved
function sumSet(D, k) { const n = D.w.length; for (let m = 1; m < 1 << n; m++) { let s = 0; for (let i = 0; i < n; i++) if (m & (1 << i)) s += D.w[i]; if (s === D.target) return !!(m & (1 << k)); } return false; }
function paintScale(total) {
  const c = P.pp.faceCv; if (!c) return; const g = c.getContext("2d");
  g.clearRect(0, 0, 32, 32); g.fillStyle = "#f8f4e8"; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill();
  const a = -Math.PI * 0.75 + Math.min(1, total / 30) * Math.PI * 1.5;
  g.strokeStyle = "#a33"; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 16); g.lineTo(16 + Math.sin(a) * 12, 16 - Math.cos(a) * 12); g.stroke();
  txt(g, String(total), 16, 24, 8, "#222");
  const face = part("larder", "scales")?.children[3]; if (face) face.material.map.needsUpdate = true;
}
function moveTin(k, on, animate = true) {
  const t = P.pp.tins[k], [x, z] = on ? t.userData.on : t.userData.off, y = on ? 0.955 : 0.755;
  if (on) P.pp.onScale.add(k); else P.pp.onScale.delete(k);
  if (!animate) { t.position.set(x, y, z); return; }
  const p0 = t.position.clone();
  tween(380, (e) => { t.position.set(p0.x + (x - p0.x) * e, p0.y + (y - p0.y) * e + Math.sin(e * Math.PI) * 0.12, p0.z + (z - p0.z) * e); }, ease.inOut);
}
function buildCopies(D) {
  paintMirror(D);
  const row = dialRow("copies", "files", "locker", { faces: [DIGITS(), DIGITS(), DIGITS()], at: [-2.765, 1.48, -0.76], step: [0, 0, -0.14], size: [0.11, 0.14, 0.03], ry: LEFT, col: "#e8ecec", ink: "#202828", bodyCol: 0x4a5050 });
  if (done("copies", 1)) { row.set(D.s); openDrawer(false); }
  (part("copies", "bodies") || []).forEach((b, i) => asPP(b, "copies", "body", "bunk", i));
}
// the room behind you, photographed (art/rooms.py mirror): on the left of the sheet with the three of them in it, on the right just the chairs
const MIRROR = { img: null, job: null, at: [[0.166, 0.5], [0.5, 0.5], [0.834, 0.5]] };
function photoMirror(D, glass) {
  const im = MIRROR.img, W2 = im.width / 2, empty = beaten("copies") ? D.odd : -1;
  paintOn(glass, W2, im.height, (c, w, h) => {
    c.save(); c.translate(w, 0); c.scale(-1, 1);   // everything in it is the wrong way round
    c.drawImage(im, 0, 0, W2, im.height, 0, 0, w, h);
    if (empty >= 0) { const x = Math.round([0, 0.335, 0.665][empty] * w), k = Math.round(0.335 * w); c.drawImage(im, W2 + x, 0, k, im.height, x, 0, k, h); }
    MIRROR.at.forEach(([x, y], i) => {              // stencilled on the gowns, and on the back of an empty chair
      c.save(); c.translate(x * w, y * h); c.font = `700 ${h * 0.070}px "Zilla Slab", Georgia, serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = i === empty ? "rgba(206,224,218,.82)" : "rgba(10,22,24,.86)"; c.fillText(D.s[i], 0, i === empty ? -h * 0.012 : 0); c.restore();
    });
    const sheen = c.createLinearGradient(0, 0, w, h); sheen.addColorStop(0, "rgba(210,235,230,.13)"); sheen.addColorStop(0.35, "rgba(210,235,230,.02)"); sheen.addColorStop(0.55, "rgba(210,235,230,.07)"); sheen.addColorStop(1, "rgba(210,235,230,.01)"); c.fillStyle = sheen; c.fillRect(0, 0, w, h);
    if (empty >= 0) {                                // two numbers, written with a finger in the breath on the glass
      const f = c.createRadialGradient(w / 2, h * 0.17, 0, w / 2, h * 0.17, w * 0.42); f.addColorStop(0, "rgba(214,232,228,.50)"); f.addColorStop(0.6, "rgba(214,232,228,.26)"); f.addColorStop(1, "rgba(214,232,228,0)"); c.fillStyle = f; c.fillRect(0, 0, w, h * 0.42);
      c.font = `600 ${h * 0.15}px "Zilla Slab", Georgia, serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "rgba(8,20,20,.78)"; c.fillText(D.last, w / 2, h * 0.17); c.strokeStyle = "rgba(240,250,248,.5)"; c.lineWidth = 1.5; c.strokeText(D.last, w / 2, h * 0.17);
    }
    c.restore();
  });
}
function paintMirror(D) {
  const glass = part("copies", "glass"); if (!glass) return;
  if (MIRROR.img) return photoMirror(D, glass);
  if (!MIRROR.job) { MIRROR.job = new Image(); MIRROR.job.onload = () => { MIRROR.img = MIRROR.job; if (P.D?.copies && part("copies", "glass")) paintMirror(P.D.copies); }; MIRROR.job.src = new URL("../assets/mirror_copies.webp?v=n0u", import.meta.url).href; }
  paintOn(glass, 64, 104, (c, w, h) => {
    c.save(); c.translate(w, 0); c.scale(-1, 1);   // everything in it is the wrong way round
    // the room behind you, dim and a little fogged, with the three of them sitting in it
    const gr = (x0, y0, x1, y1, ...st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((k, i) => g.addColorStop(i / (st.length - 1), k)); return g; };
    c.fillStyle = gr(0, 0, 0, 76, "#12211f", "#24403a", "#1a2f2b"); c.fillRect(0, 0, w, 76);
    c.strokeStyle = "rgba(8,16,15,.7)"; c.lineWidth = 0.7; for (const x of [11, 33, 55]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 74); c.stroke(); } c.beginPath(); c.moveTo(0, 24); c.lineTo(w, 24); c.stroke();
    c.fillStyle = gr(0, 74, 0, h, "#0d1514", "#1c2624"); c.fillRect(0, 74, w, h - 74);
    const lamp = c.createRadialGradient(32, 12, 1, 32, 26, 46); lamp.addColorStop(0, "rgba(200,232,222,.42)"); lamp.addColorStop(1, "rgba(200,232,222,0)"); c.fillStyle = lamp; c.fillRect(0, 0, w, h);
    const empty = beaten("copies") ? D.odd : -1;
    for (let i = 0; i < 3; i++) {
      const x = 11 + i * 21, path = (f, fill) => { c.beginPath(); f(); c.closePath(); c.fillStyle = fill; c.fill(); };
      c.fillStyle = "rgba(0,0,0,.4)"; c.beginPath(); c.ellipse(x, 93, 10, 2.4, 0, 0, 7); c.fill();
      c.strokeStyle = "#8d9b9a"; c.lineWidth = 0.7; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 7.6, 42); c.lineTo(x + s * 7.6, 74); c.lineTo(x + s * 8.6, 93); c.stroke(); }
      path(() => c.roundRect(x - 7.6, 40, 15.2, 31, 2), gr(x - 8, 0, x + 8, 0, "#1c2a2a", "#33494a", "#182424"));
      path(() => c.roundRect(x - 8.2, 70, 16.4, 4, 1.2), "#2a3c3c");
      if (i !== empty) {
        const skin = gr(x - 4, 0, x + 4, 0, "#6d5344", "#c49a7c", "#8a6a54"), gown = gr(x - 8, 0, x + 8, 0, "#6d8482", "#c2d2cc", "#7b918e");
        for (const s of [-1, 1]) path(() => { c.moveTo(x + s * 0.8, 72); c.lineTo(x + s * 5.6, 72); c.lineTo(x + s * 5, 92); c.lineTo(x + s * 2, 92); }, skin);
        path(() => { c.moveTo(x - 6.6, 66); c.lineTo(x + 6.6, 66); c.lineTo(x + 6.4, 79); c.quadraticCurveTo(x, 81, x - 6.4, 79); }, gown);
        path(() => { c.moveTo(x - 1.8, 41); c.bezierCurveTo(x - 5, 42.5, x - 8, 43, x - 8.4, 48); c.lineTo(x - 8.8, 55); c.lineTo(x - 5.8, 55.6); c.lineTo(x - 6.2, 70); c.lineTo(x + 6.2, 70); c.lineTo(x + 5.8, 55.6); c.lineTo(x + 8.8, 55); c.lineTo(x + 8.4, 48); c.bezierCurveTo(x + 8, 43, x + 5, 42.5, x + 1.8, 41); }, gown);
        for (const s of [-1, 1]) path(() => { c.moveTo(x + s * 8.6, 55); c.lineTo(x + s * 6, 55.4); c.lineTo(x + s * 5, 68); c.lineTo(x + s * 7.4, 69); }, skin);
        path(() => c.roundRect(x - 1.7, 37, 3.4, 5.4, 1), "#8e6e58"); path(() => c.ellipse(x, 33.6, 3.7, 4.9, 0, 0, 7), skin);
        path(() => { c.moveTo(x - 4.1, 34); c.bezierCurveTo(x - 5, 26, x + 5, 26, x + 4.1, 34); c.bezierCurveTo(x + 3.4, 30.6, x + 1, 30.4, x - 0.6, 30.8); c.bezierCurveTo(x - 2.6, 31, x - 3.4, 32, x - 4.1, 34); }, "#1d1613");
        c.fillStyle = "#1a1210"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 1.5, 33.9, 0.62, 0.42, 0, 0, 7); c.fill(); } c.fillRect(x - 1, 36.4, 2, 0.35);
        txt(c, D.s[i], x, 59.5, 11.5, "#16302e");
      } else txt(c, D.s[i], x, 57, 11.5, "#a9bcb8");
    }
    const sheen = c.createLinearGradient(0, 0, w, h); sheen.addColorStop(0, "rgba(210,235,230,.20)"); sheen.addColorStop(0.35, "rgba(210,235,230,.03)"); sheen.addColorStop(0.55, "rgba(210,235,230,.12)"); sheen.addColorStop(1, "rgba(210,235,230,.02)"); c.fillStyle = sheen; c.fillRect(0, 0, w, h);
    if (empty >= 0) { c.globalAlpha = 0.75; txt(c, D.last, 32, 16, 16, "#f4f8f8"); c.globalAlpha = 1; }
    c.restore();
  });
}
function openDrawer(animate) {
  const d = part("copies", "drawer"); if (!d) return;
  if (animate) tween(700, (e) => { d.position.x = e * 0.24; }, ease.out); else d.position.x = 0.24;
}
function buildCore(D) {
  P.pp.levers = part("core", "levers") || [];
  P.pp.pulled = new Set();
  P.pp.levers.forEach((lv, j) => { const r = Math.floor(j / 6), k = j % 6; lv.userData.num = (3 - r) * 6 + (5 - k) + 1; asPP(lv, "core", "lever", "locker", j);
    // its number, on a brass tag over it that catches what light there is
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.062), basic({ color: 0xffffff })); paintOn(tag, 20, 12.4, (c, w, h) => { c.fillStyle = "#1c120a"; c.fillRect(0, 0, w, h); c.fillStyle = "#c89a4c"; c.fillRect(0.5, 0.5, w - 1, h - 1); txt(c, String(lv.userData.num), 10, 6.8, 9.5, "#1a0e06"); });
    tag.position.set(lv.position.x - 0.022, lv.position.y + 0.125, lv.position.z); tag.rotation.y = LEFT; lv.parent.add(tag); });
  if (done("core", 1)) for (const lv of P.pp.levers) if (D.levers.includes(lv.userData.num)) pullLever(lv, true, false);
  const row = dialRow("core", "log", "galley", { faces: [DIGITS(), DIGITS(), DIGITS()], at: [1.42, 0.66, 3.24], step: [-0.12, 0, 0], size: [0.1, 0.13, 0.03], ry: BACK, col: "#0a1e10", ink: "#4ad06a", bodyCol: 0x1a1e1c });
  if (done("core", 2)) row.set(D.reds.join(""));
  paintScreen(D);
  setLeds(D);
  if (beaten("core")) darkEye();
  // the lights blink at random until you've let the empty pods go
  const prev = W.frame; let t = 0;
  W.frame = (dt, now) => { prev?.(dt, now); if (done("core", 1) || !P.pp.ledOn) return; t += dt; if (t > 0.35) { t = 0; for (const l of part("core", "leds") || []) l.material.color.setHex(Math.random() < 0.3 ? 0x8c2b25 : Math.random() < 0.5 ? 0x2f6d3a : 0x1a2a1c); } };
}
function setLeds(D) {
  const leds = part("core", "leds") || [];
  P.pp.ledOn = !done("core", 1);
  if (!done("core", 1)) return;
  // racks are built far end first; the clue counts from the door
  [2, 1, 0].forEach((rack, i) => { for (let k = 0; k < 10; k++) leds[rack * 10 + k].material.color.setHex(k < D.reds[i] ? 0xd8302a : 0x2f6d3a); });
}
function paintScreen(D) {
  const scr = part("core", "screen"); if (!scr) return;
  const lines = done("core", 2) ? ["ROOM 17 ACCESS", `${pad2(D.first)} _ _`, "REST: SEE EYE"] : done("core", 1) ? ["FAULTS PER RACK,", "FROM THE DOOR:", "> _ _ _"] : ["CARETAKER UNIT 7", "LOG 4111", "> _"];
  paintOn(scr, 48, 32, (c) => { c.fillStyle = "#041208"; c.fillRect(0, 0, 48, 32); c.fillStyle = "#4ad06a"; c.font = "4.4px monospace"; lines.forEach((l, i) => c.fillText(l, 3, 8 + i * 8)); });
  scr.material = basic({ map: scr.material.map });
}
function pullLever(lv, on, animate = true) {
  const arm = lv.children[0]; const to = on ? 0.7 : -0.4, from = arm.rotation.z;
  if (on) P.pp.pulled.add(lv.userData.num); else P.pp.pulled.delete(lv.userData.num);
  if (!animate) { arm.rotation.z = to; return; }
  tween(220, (e) => { arm.rotation.z = from + (to - from) * e; });
}
function darkEye() { const p = part("core", "pupil"); if (p) p.material = basic({ color: 0x1a0402 }); }

// ---------- setup ----------
export function initPodPuzzles(mem, cb) {
  P.mem = mem; P.cb = cb;
  if (!mem.podp) { mem.podp = { seed: (Math.random() * 2 ** 31) | 0, done: {} }; cb.save?.(); }
  P.D = makeData(mem.podp.seed);
  buildNursery(P.D.nursery); buildChapel(P.D.chapel); buildLarder(P.D.larder); buildCopies(P.D.copies); buildCore(P.D.core);
}
// Beaten a boss since the rooms were built: some things in them change.
export function refresh() {
  if (beaten("copies")) paintMirror(P.D.copies);
  if (beaten("core")) darkEye();
}

// ---------- what you see at each spot ----------
const gate = (pod) => `It won't give while ${BOSS_NAME[pod]} is still up.`;
export function spotText(pod, spot) {
  const D = P.D[pod]; if (!D) return null;
  const T = TEXT[pod]?.[spot]; return typeof T === "function" ? T(D) : T || null;
}
const TEXT = {
  nursery: {
    bunk: (D) => {
      const nums = D.bigFirst ? [D.big, D.little] : [D.little, D.big];
      const base = `Two cots under a mobile of little tin fish. Name cards on the ends: ${B}No. ${nums[0]}${b_} and ${B}No. ${nums[1]}${b_}.`;
      if (!beaten("nursery")) return `${base} The blankets are tucked in so tight you couldn't get a finger under them. The Matron's work. ${gate("nursery")}`;
      if (!done("nursery", 3)) mark("nursery", 3);
      return `${base} The blankets have come loose now the Matron's gone. Under No. ${D.big}'s pillow, a crayon drawing of the mobile, the fish numbered from the left like reading: ${B}THE LAST TWO NUMBERS ARE WHERE MY FAVOURITES HANG. THE BLUE ONE, THEN THE RED ONE.${b_}`;
    },
    locker: (D) => done("nursery", 1)
      ? "The toy chest's lid is up. Soft toys inside, all with the same button eyes. The music box key was under them. You've got it."
      : `A toy chest painted with ducks. Three letter blocks are set into the lid, and scratched into the wood in a child's capitals: ${B}SPELL THE ONE WHO NEVER GREW.${b_} Tap a block to turn it.`,
    valves: (D) => {
      const chart = `A growth chart, the kind you mark heights on. Three names up it in pencil: ${D.grew.map((n, i) => `${B}${n}${b_} ${D.hts[i]}cm`).join(", ")}. Above them the chart goes on, empty, a long way up.`;
      if (done("nursery", 2)) return `${chart} The music box's lid is open. A card in it, in crayon: ${B}FOR THE CHAPEL DOOR. THE FIRST TWO NUMBERS ARE THE BIG COT TAKE AWAY THE LITTLE COT. THE LAST TWO ARE UNDER MY PILLOW.${b_}`;
      if (done("nursery", 1)) return `${chart} On the shelf, the little music box. You have its key. Tap the box to wind it.`;
      return `${chart} On the shelf, a little wooden music box with a keyhole and no key.`;
    },
    galley: (D) => `A little tea table laid for four, with tiny cups. A name on every saucer: ${D.tea.map((n) => `${B}${n}${b_}`).join(", ")}. A rocking horse beside it, very still.`,
    hatch: "The door back out to the corridor. Somebody has stuck a paper star on it.",
  },
  chapel: {
    bunk: (D) => {
      const base = "Two pews, worn smooth. Hymn books in the racks: THALASSA DEEP HABITATS, RESTORATION OF KEY PERSONNEL.";
      if (!beaten("chapel")) return `${base} One book is chained shut to the end of a pew: the Deacon's own. ${gate("chapel")}`;
      if (!done("chapel", 3)) mark("chapel", 3);
      return `${base} The Deacon's book lies open, its chain loose. In the margin, in pencil: ${B}THE LARDER'S LAST TWO: ITS TITHE. ONE TENTH OF ${D.tithe * 10}.${b_}`;
    },
    locker: (D) => done("chapel", 1)
      ? `The hymn board reads ${D.rows.join(", ")}, ${B}${D.next}${b_}. The candles burn straighter now.`
      : `The hymn board: ${D.rows.map((n) => `${B}${n}${b_}`).join(", ")}, and under them in gold: ${B}AND THE NEXT.${b_} Four number tiles stand on the ledge. Tap a tile to turn it.`,
    valves: (D) => done("chapel", 2)
      ? "The organ. Its last chord is still hanging in the duct-pipes. Over by the font, something drained."
      : done("chapel", 1)
        ? `A small organ, its ten keys numbered 0 to 9 in faded ink. It's humming on its own. On the music stand, a card: ${B}PLAY THE NEXT HYMN BACKWARDS.${b_}`
        : "A small organ, its ten keys numbered 0 to 9 in faded ink. The pipes are made from old ventilation duct. There's no organist. Sometimes it plays anyway.",
    galley: (D) => done("chapel", 2)
      ? `The font has drained. Scratched into the stone at the bottom: ${B}LARDER. FIRST TWO: ${pad2(D.first)}. THE REST IS IN THE DEACON'S BOOK.${b_} A brass plate: DONATED BY THE MERIDIAN TRUST.`
      : "The font, a stone basin as big as a bath, full of warm grey water that moves on its own. You can't see the bottom. A brass plate: DONATED BY THE MERIDIAN TRUST.",
    hatch: "The door back out to the corridor. Candle wax has run under it.",
  },
  larder: {
    bunk: (D) => `Shelves of tins from floor to ceiling, the same tins as in your galley. PROTEIN, RECLAIMED. A row for every lot: ${D.lots.map((l) => `${B}LOT ${l}${b_}`).join(", ")}.`,
    locker: (D) => done("larder", 2)
      ? `The cold room door is open a crack, cold pouring out. Frozen into the ice on the floor inside: ${B}COPIES. FIRST TWO: ${pad2(D.first)}. THE REST IS IN THE COOK'S OWN BAG.${b_}`
      : done("larder", 1)
        ? `The cold room door. The frost has run off its dial. Scratched over it: ${B}ONE LOT IS STILL IN HERE.${b_} Tap a number to turn it.`
        : `The cold room door. Thick, frosted at the edges, a big handle and a two-number dial over it, frozen solid. Scratched in the frost: ${B}ONE LOT IS STILL IN HERE.${b_}`,
    valves: (D) => {
      const base = `A rail of hooks along the wall. On each, a long frosted bag with a lot number on its tag: ${D.hooks.map((l) => `${B}${l}${b_}`).join(", ")}.`;
      if (!beaten("larder")) return `${base} One more hook, apart from the others, with a bag padlocked to it: the Cook's own. ${gate("larder")}`;
      if (!done("larder", 3)) mark("larder", 3);
      return `${base} The Cook's bag is unlocked now. Inside, an order docket: ${B}POD 15. THE LAST TWO: ${D.half} PORTIONS, DOUBLED.${b_}`;
    },
    galley: (D) => done("larder", 1)
      ? `The scales read ${B}${D.target}${b_}. Somewhere behind the wall, the defrost is running.`
      : `A chopping block, scrubbed pale, and kitchen scales. Four tins beside them, each stamped with its weight: ${D.w.map((x) => `${B}${x}${b_}`).join(", ")}. Chalked on the block: ${B}THE DEFROST RUNS ON ${D.target}.${b_} Tap a tin to put it on the scales or take it off.`,
    hatch: "The door back out to the corridor. Frost has grown round the frame.",
  },
  copies: {
    bunk: (D) => {
      const base = "Three chairs in a row, facing the wall, and in every chair someone with your face, eyes open, a tube in the back of the hand. They breathe when you breathe.";
      if (done("copies", 2)) return `${base} The one in chair ${D.odd + 1} has his eyes shut again. He told you ${B}${pad2(D.first)}${b_}, and "Mother's door. Ask the mirror for the rest."`;
      if (done("copies", 1)) return `${base} Tap the one who's only pretending.`;
      return base;
    },
    locker: (D) => done("copies", 1)
      ? `The top drawer of the filing cabinet is open: a register, one line per chair, all SLEEPING. At the bottom, in a different hand: ${B}ONE OF THEM IS ONLY PRETENDING. HIS HEART DOESN'T KEEP TIME.${b_}`
      : `A filing cabinet, four drawers labelled by number. On top, a three-number lock, and a label on it: ${B}THE CHAIRS' NUMBERS. THE MIRROR LIES.${b_} Tap a number to turn it.`,
    valves: (D) => beaten("copies")
      ? (done("copies", 3) || mark("copies", 3), "A long mirror. The First is gone, and in the mirror one chair is empty now. Across the glass, written backwards in the condensation, two numbers.")
      : "A long mirror. In it the room looks just the same, except the chairs have numbers on them. Turn round and the real ones don't.",
    galley: (D) => `An IV stand and a rack of clipboards, one per chair, in very neat, very patient handwriting. Chair 1 is the one nearest the door. Pulse, three readings each: ${D.pulses.map((p, i) => `${B}chair ${i + 1}${b_} ${p.join(", ")}`).join("; ")}.`,
    hatch: "The door back out to the corridor. There's a little window in it. Through it, the corridor looks the same.",
  },
  core: {
    bunk: (D) => done("core", 1)
      ? "Racks of humming machinery from floor to ceiling. The lights have stopped blinking: they're steady now, mostly green, some red."
      : "Racks of humming machinery from floor to ceiling, lights blinking in rows. It's warm, like a body is warm.",
    locker: (D) => done("core", 1)
      ? `The levers for ${D.levers.map((n) => `${B}${n}${b_}`).join(", ")} are thrown. Four empty pods, let go.`
      : `Levers in rows, one for every pod in the city, numbered in brass. A plate over them: ${B}RELEASE THE PODS THAT ARE EMPTY NOW.${b_} Tap a lever to throw it.`,
    valves: (D) => beaten("core")
      ? (done("core", 3) || mark("core", 3), `Her eye. It's dark now, just glass. Etched into the back of the lens, where only she could see it: ${B}${pad2(D.last)}${b_}.`)
      : `Her eye. A great red lens set in the wall. It follows you round the room. ${gate("core")}`,
    galley: (D) => done("core", 2)
      ? `The terminal. ${B}ROOM 17 ACCESS: ${pad2(D.first)} _ _${b_}. The rest, it says, is in her eye.`
      : done("core", 1)
        ? "The terminal's awake: FAULTS PER RACK, FROM THE DOOR. Three number wheels under the screen. Tap a wheel to turn it."
        : "A terminal with a green screen. CARETAKER UNIT 7. LOG 4111. The cursor is blinking. Three number wheels under it don't turn.",
    hatch: "The door back out to the corridor. On this side it has no handle at all.",
  },
};

// ---------- tapping things ----------
// Returns the text to show (or null for no change). onSolve tells main a step is done.
export function pick(d) {
  const D = P.D[d.pod]; if (!D) return null;
  const row = P.dials[`${d.pod}.${d.lock}`];
  const solved = (n, text) => { mark(d.pod, n); sfx("unlock"); P.cb.solved?.(d.pod, n); return text; };
  switch (`${d.pod}.${d.lock}`) {
    case "nursery.blocks": {
      if (done("nursery", 1)) return spotText("nursery", "locker");
      row.turn(d.i); sfx("click");
      if (row.word() === D.miss) {
        tween(900, (e) => { P.pp.hinge.rotation.z = e * 1.25; }, ease.out);
        const key = part("nursery", "key"); if (key) key.visible = true;
        return solved(1, `The blocks say ${B}${D.miss}${b_}, and the lid lifts. Under the soft toys, a little brass winding key. You take it.`);
      }
      return null;
    }
    case "nursery.box": {
      if (!done("nursery", 1)) { sfx("miss"); return "The music box has a keyhole and no key."; }
      if (done("nursery", 2)) return spotText("nursery", "valves");
      sfx("musicbox");
      const m = part("nursery", "mobile"); if (m) { const r0 = m.rotation.y; tween(3200, (e) => { m.rotation.y = r0 + Math.sin(e * Math.PI * 3) * 0.5 * (1 - e); }); }
      return solved(2, `You wind it. It plays the tune NANNY hums, and over the cots the fish turn on their threads. The lid springs open. A card in it, in crayon: ${B}FOR THE CHAPEL DOOR. THE FIRST TWO NUMBERS ARE THE BIG COT TAKE AWAY THE LITTLE COT. THE LAST TWO ARE UNDER MY PILLOW.${b_}`);
    }
    case "chapel.hymn": {
      if (done("chapel", 1)) return spotText("chapel", "locker");
      row.turn(d.i); sfx("click");
      if (row.word() === String(D.next)) { sfx("organ"); return solved(1, `${B}${D.next}${b_}. As the last tile turns, the organ across the room breathes in and plays a chord on its own, and goes on humming.`); }
      return null;
    }
    case "chapel.organ": {
      const k = P.pp.keys[d.i]; const y0 = 0.865; tween(200, (e) => { k.position.y = y0 - Math.sin(e * Math.PI) * 0.012; });
      P.cb.note?.(d.i);
      if (!done("chapel", 1) || done("chapel", 2)) return null;
      P.pp.played.push(d.i); if (P.pp.played.length > 4) P.pp.played.shift();
      const want = String(D.next).split("").reverse().join("");
      if (P.pp.played.join("") === want) { drainFont(true); sfx("organ"); return solved(2, "The pipes answer with a long low chord. Across the room, the font gurgles and begins to drain. Go and look in it."); }
      return null;
    }
    case "larder.tin": {
      if (done("larder", 1)) return spotText("larder", "galley");
      const on = !P.pp.onScale.has(d.i); moveTin(d.i, on); sfx("slide");
      const total = [...P.pp.onScale].reduce((s, k) => s + D.w[k], 0); paintScale(total);
      if (total === D.target) {
        setTimeout(() => { const f = P.pp.frost; if (f) tween(1500, (e) => { f.material.opacity = 0.88 * (1 - e); }); setTimeout(() => { if (f) f.visible = false; }, 1850); }, 300);
        sfx("hiss");
        return solved(1, `The needle settles on ${B}${D.target}${b_}. A click, and a hiss behind the wall: the defrost is running.`);
      }
      return `The scales read ${B}${total}${b_}.`;
    }
    case "larder.cold": {
      if (!done("larder", 1)) { sfx("miss"); return "The dial's frozen solid under the frost."; }
      if (done("larder", 2)) return spotText("larder", "locker");
      if (d.i < 0) return null;
      row.turn(d.i); sfx("click");
      if (row.word() === pad2(D.missLot)) {
        const h = part("larder", "handle"); if (h) tween(500, (e) => { h.rotation.x = e * 0.9; });
        return solved(2, `Lot ${B}${D.missLot}${b_}. The handle drops and the door opens a crack, cold pouring out. Frozen into the ice on the floor inside: ${B}COPIES. FIRST TWO: ${pad2(D.first)}. THE REST IS IN THE COOK'S OWN BAG.${b_}`);
      }
      return null;
    }
    case "copies.files": {
      if (done("copies", 1)) return spotText("copies", "locker");
      row.turn(d.i); sfx("click");
      if (row.word() === D.s) { openDrawer(true); return solved(1, `The lock gives and the top drawer slides out: a register, one line per chair, all SLEEPING. At the bottom, in a different hand: ${B}ONE OF THEM IS ONLY PRETENDING. HIS HEART DOESN'T KEEP TIME.${b_}`); }
      return null;
    }
    case "copies.body": {
      const chair = 3 - d.i;   // chair 1 is nearest the door
      if (!done("copies", 1)) return `Chair ${chair}. He breathes when you breathe. His eyes don't follow you.`;
      if (done("copies", 2)) return spotText("copies", "bunk");
      if (chair - 1 !== D.odd) { sfx("breath"); return `Chair ${chair}. You put your hand on his shoulder. Nothing. He breathes when you breathe.`; }
      const head = (part("copies", "bodies") || [])[d.i]?.children[2]; if (head) tween(800, (e) => { head.rotation.y = Math.sin(e * Math.PI) * 0.5; });
      sfx("breath");
      return solved(2, `Chair ${chair}. He opens his eyes. Your eyes. Very quietly he says ${B}${pad2(D.first)}${b_}, and "Mother's door. Ask the mirror for the rest," and closes them again.`);
    }
    case "core.lever": {
      if (done("core", 1)) return spotText("core", "locker");
      const lv = P.pp.levers[d.i]; pullLever(lv, !P.pp.pulled.has(lv.userData.num)); sfx("lever");
      const want = D.levers;
      if (P.pp.pulled.size === want.length && want.every((n) => P.pp.pulled.has(n))) { mark("core", 1); setLeds(D); paintScreen(D); sfx("unlock"); P.cb.solved?.("core", 1); return `You throw the last one. Somewhere far off, four pods let go. The racks stop blinking and hold steady, and the terminal by the galley wakes up.`; }
      return `Lever ${B}${lv.userData.num}${b_}: ${P.pp.pulled.has(lv.userData.num) ? "thrown" : "back"}.`;
    }
    case "core.log": {
      if (!done("core", 1)) { sfx("miss"); return "The wheels won't turn. The screen's not listening."; }
      if (done("core", 2)) return spotText("core", "galley");
      row.turn(d.i); sfx("click");
      if (row.word() === D.reds.join("")) { mark("core", 2); paintScreen(D); sfx("unlock"); P.cb.solved?.("core", 2); return `The screen clears: ${B}ROOM 17 ACCESS: ${pad2(D.first)} _ _${b_}. Under it: REST: SEE EYE.`; }
      return null;
    }
  }
  return null;
}

// for automated playtests
export const __debug = () => ({ D: P.D, dials: P.dials, done: { ...st().done }, onScale: [...(P.pp.onScale || [])], pulled: [...(P.pp.pulled || [])] });
