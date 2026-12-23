// world.js — VALE's intake floor in 3D: first person, from the front door of
// Subject Housing 17 down a white corridor to the lift. A corporate lab after
// something went wrong: tiles, a red stripe, dead strip lights, tanks with
// things floating in them, the security units, and the Symbiont on your arm.
// Walk with WASD / the arrows / the stick on the left of a phone; drag to
// look; E, Space, ✋ or a tap to use what the prompt names.
/* global THREE */

export const W = { pois: [], units: {}, tanks: {}, solids: [], busy: 0, keys: new Set(), yaw: 0, pitch: 0, x: 0, z: 0.4, walk: 0 };
const tweens = new Set();
export function tween(ms, fn, ez = (t) => 1 - Math.pow(1 - t, 3)) {
  return new Promise((res) => tweens.add({ start: performance.now(), ms, fn, ez, res }));
}
const lerp = (a, b, k) => a + (b - a) * k;
const EYE = 1.62, H = 3;

// ---- the floor plan: x across, z down the corridor (negative is further in) ----
// rooms: [x0, z0, x1, z1]; the corridor runs x -2..2 from the housing doors to the lift lobby
const ROOMS = {
  corridor: [-2, -53, 2, 2],
  fitting: [-8, -8, -2, -2], reception: [2, -16, 10, -8],
  decon: [-10, -26, -2, -18], incub: [2, -26, 10, -18],
  contain: [-10, -38, -2, -30], genetics: [2, -38, 10, -30],
  records: [-10, -50, -2, -42], surgery: [2, -50, 10, -42],
  lobby: [-6, -65, 6, -53],
};
// doorways off the corridor: [side, z0, z1, name]
const DOORS1 = [
  [-1, -6, -4, "FITTING BAY"], [1, -13, -11, "RECEPTION"],
  [-1, -23, -21, "DECONTAMINATION"], [1, -23, -21, "INCUBATION"],
  [-1, -35, -33, "CONTAINMENT"], [1, -35, -33, "GENETICS"],
  [-1, -47, -45, "RECORDS"], [1, -47, -45, "SURGERY"],
];
// floor 2 has the same bones, different rooms
const DOORS2 = [
  [-1, -6, -4, "OBSERVATION"], [1, -13, -11, "COLD STORE"],
  [-1, -23, -21, "HATCHERY"], [1, -23, -21, "SEQUENCING"],
  [-1, -35, -33, "QUARANTINE"], [1, -35, -33, "SPLICING"],
  [-1, -47, -45, "ARCHIVE"], [1, -47, -45, "DORMITORY"],
];
// floor 40: the executive floor, where the original is kept
const DOORS40 = [
  [-1, -6, -4, "WAITING ROOM"], [1, -13, -11, "ACCOUNTS"],
  [-1, -23, -21, "SWITCHGEAR"], [1, -23, -21, "PRIVATE LAB"],
  [-1, -35, -33, "SECURITY"], [1, -35, -33, "GREENHOUSE"],
  [-1, -47, -45, "DINING ROOM"], [1, -47, -45, "INFIRMARY"],
];
let DOORS = DOORS1;
// at: where it is; r: how near you need to be; id: what main.js hears.
const POIS1 = [
  { id: "set17", at: [0, 1.3], r: 1.7 },
  { id: "door16", at: [-1.4, 0.2], r: 1.2 }, { id: "door15", at: [-1.4, -2.2], r: 1.2 },
  { id: "door18", at: [1.4, 0.2], r: 1.2 }, { id: "door19", at: [1.4, -2.2], r: 1.2 },
  { id: "cradle", at: [-6, -5], r: 2.2 }, { id: "note", at: [-4.3, -7.1], r: 1.4 }, { id: "tankF", at: [-7.3, -2.8], r: 1.5, tank: 1 },
  { id: "orderly", at: [6.6, -12], r: 2.6, unit: 1 }, { id: "logo", at: [6, -8.6], r: 1.6 },
  { id: "scrubber", at: [-6.6, -22], r: 2.6, unit: 1 }, { id: "gas", at: [-9.3, -19.2], r: 1.6 },
  { id: "incubator", at: [6, -19.3], r: 2.0 }, { id: "vat", at: [8.8, -24.2], r: 1.9 }, { id: "fuse", at: [2.6, -25.3], r: 1.5 },
  { id: "sentry", at: [-6.6, -34], r: 2.6, unit: 1 }, { id: "tankC1", at: [-9.2, -31], r: 1.6, tank: 1 }, { id: "tankC2", at: [-9.2, -37], r: 1.6, tank: 1 },
  { id: "splicer", at: [6, -31], r: 2.0 }, { id: "bath", at: [8.6, -36.2], r: 1.9 }, { id: "tankG", at: [3.0, -37.2], r: 1.4, tank: 1 },
  { id: "custodian", at: [-6.6, -46], r: 2.6, unit: 1 }, { id: "terminal", at: [-9.3, -43], r: 1.6 },
  { id: "graft", at: [6, -44.2], r: 2.0 }, { id: "med", at: [9.0, -48.8], r: 1.7 }, { id: "bodyRoom", at: [3.2, -49], r: 1.4 },
  { id: "curator", at: [0, -59], r: 3.0, unit: 1 }, { id: "lift", at: [0, -64.3], r: 2.2 },
];
const POIS2 = [
  { id: "liftDown", at: [0, 1.3], r: 1.7 },
  { id: "window", at: [-7.0, -5], r: 2.0 }, { id: "tank2A", at: [-4.4, -7.3], r: 1.5, tank: 1 },
  { id: "warden", at: [6.6, -12], r: 2.6, unit: 1 }, { id: "tank2B", at: [8.3, -8.9], r: 1.6, tank: 1 },
  { id: "pruner", at: [-6.6, -22], r: 2.6, unit: 1 }, { id: "hatch", at: [-9.0, -19.4], r: 1.8 },
  { id: "sequencer", at: [6, -19.4], r: 2.0 }, { id: "vat2", at: [8.8, -24.2], r: 1.9 },
  { id: "handler", at: [-6.6, -34], r: 2.6, unit: 1 }, { id: "tank2C", at: [-9.2, -31], r: 1.6, tank: 1 },
  { id: "splicer2", at: [6, -31], r: 2.0 }, { id: "board", at: [9.3, -35.5], r: 1.7 },
  { id: "assayer", at: [-6.6, -46], r: 2.6, unit: 1 }, { id: "terminal2", at: [-9.3, -43], r: 1.6 },
  { id: "graft2", at: [6, -44.2], r: 2.0 }, { id: "med2", at: [9.0, -48.8], r: 1.7 }, { id: "beds", at: [4.0, -48.2], r: 1.8 },
  { id: "gardener", at: [0, -59], r: 3.0, unit: 1 }, { id: "lift", at: [0, -64.3], r: 2.2 },
];
const POIS40 = [
  { id: "liftDown40", at: [0, 1.3], r: 1.7 },
  { id: "city", at: [-7.0, -5], r: 2.2 }, { id: "tank40A", at: [-3.4, -7.3], r: 1.5, tank: 1 },
  { id: "accountant", at: [6.6, -12], r: 2.6, unit: 1 }, { id: "ledger", at: [8.6, -9.4], r: 1.6 }, { id: "tank40B", at: [9.2, -14.8], r: 1.5, tank: 1 },
  { id: "linesman", at: [-6.6, -22], r: 2.6, unit: 1 }, { id: "meter", at: [-9.2, -19.4], r: 1.8 },
  { id: "sequencer", at: [6, -19.4], r: 2.0 }, { id: "vat2", at: [8.8, -24.2], r: 1.9 },
  { id: "nightwatch", at: [-6.6, -34], r: 2.6, unit: 1 }, { id: "monitors", at: [-9.2, -36.2], r: 2.0 },
  { id: "splicer2", at: [6, -31], r: 2.0 }, { id: "hatch", at: [8.8, -36.4], r: 1.8 },
  { id: "butler", at: [-6.6, -46], r: 2.6, unit: 1 }, { id: "table", at: [-6.0, -43.4], r: 1.6 }, { id: "tank40C", at: [-9.2, -49.0], r: 1.5, tank: 1 },
  { id: "graft2", at: [6, -44.2], r: 2.0 }, { id: "med2", at: [9.0, -48.8], r: 1.7 },
  { id: "original", at: [0, -60], r: 3.0, unit: 1 }, { id: "window40", at: [3.6, -64.3], r: 2.0 },
];
export const POIS = [...POIS1];
const FACE1 = { orderly: -Math.PI / 2, scrubber: Math.PI / 2, sentry: Math.PI / 2, custodian: Math.PI / 2, curator: 0 };
const FACE2 = { warden: -Math.PI / 2, pruner: Math.PI / 2, handler: Math.PI / 2, assayer: Math.PI / 2, gardener: 0 };
let UNIT_FACE = FACE1;
const FACE40 = { accountant: -Math.PI / 2, linesman: Math.PI / 2, nightwatch: Math.PI / 2, butler: Math.PI / 2, original: 0 };
const BOSSES = new Set(["curator", "gardener", "original"]);
function setLayout(floor) {
  W.floor = floor;
  DOORS = floor === 40 ? DOORS40 : floor === 2 ? DOORS2 : DOORS1;
  POIS.length = 0; POIS.push(...(floor === 40 ? POIS40 : floor === 2 ? POIS2 : POIS1));
  UNIT_FACE = floor === 40 ? FACE40 : floor === 2 ? FACE2 : FACE1;
}

// ---- textures, drawn on canvases ----
function cnv(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h); return c; }
function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// white tiles, grout, a red stripe at waist height, grime low down
const tileCanvas = cnv(256, 256, (g, w, h) => {
  g.fillStyle = "#d9dcd8"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const v = 210 + rnd() * 26; g.fillStyle = `rgb(${v},${v + 2},${v - 2})`; g.fillRect(x + 1, y + 1, 30, 30); }
  g.fillStyle = "#b5122c"; g.fillRect(0, h * 0.56, w, 18); g.fillStyle = "#7a0c1e"; g.fillRect(0, h * 0.56 + 18, w, 3);
  const gr = g.createLinearGradient(0, h * 0.75, 0, h); gr.addColorStop(0, "rgba(60,50,40,0)"); gr.addColorStop(1, "rgba(60,50,40,.45)"); g.fillStyle = gr; g.fillRect(0, h * 0.75, w, h * 0.25);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(80,60,40,${rnd() * 0.15})`; g.fillRect(rnd() * w, h * 0.6 + rnd() * h * 0.4, 1 + rnd() * 3, 4 + rnd() * 20); }
});
const tile2Canvas = cnv(256, 256, (g, w, h) => {
  g.fillStyle = "#e4ecee"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 64) { const v = 222 + rnd() * 20; g.fillStyle = `rgb(${v - 4},${v + 2},${v + 4})`; g.fillRect(x + 1, y + 1, 62, 30); }
  g.fillStyle = "#13a89a"; g.fillRect(0, h * 0.56, w, 12); g.fillStyle = "#b5122c"; g.fillRect(0, h * 0.56 + 14, w, 3);
  const gr = g.createLinearGradient(0, h * 0.8, 0, h); gr.addColorStop(0, "rgba(30,60,60,0)"); gr.addColorStop(1, "rgba(30,60,60,.3)"); g.fillStyle = gr; g.fillRect(0, h * 0.8, w, h * 0.2);
});
// floor 40: walnut panelling, cream above, a brass rail
const woodCanvas = cnv(256, 256, (g, w, h) => {
  g.fillStyle = "#e8dcc4"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(120,90,50,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h * 0.5, 3, 3); }
  const y0 = h * 0.5; g.fillStyle = "#4a2c1a"; g.fillRect(0, y0, w, h - y0);
  for (let x = 0; x < w; x += 64) { g.fillStyle = "#3a2012"; g.fillRect(x, y0, 3, h - y0); g.strokeStyle = "#5a3822"; g.strokeRect(x + 10, y0 + 14, 44, h - y0 - 28); }
  for (let i = 0; i < 80; i++) { g.strokeStyle = `rgba(20,10,4,${rnd() * 0.3})`; g.beginPath(); const yy = y0 + rnd() * (h - y0); g.moveTo(0, yy); g.lineTo(w, yy + rnd() * 6 - 3); g.stroke(); }
  g.fillStyle = "#c8a050"; g.fillRect(0, y0 - 6, w, 6);
});
const carpetCanvas = cnv(128, 128, (g, w, h) => {
  g.fillStyle = "#4a0e14"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? "0,0,0" : "120,30,40"},${rnd() * 0.25})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
  g.strokeStyle = "rgba(200,160,80,.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w - 8, h / 2); g.lineTo(w / 2, h - 8); g.lineTo(8, h / 2); g.closePath(); g.stroke();
});
// the city the grid keeps lit: no sun, every window the same laptop blue
function cityCanvas(wide = 512) {
  return cnv(wide, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#020308"); gr.addColorStop(1, "#141a2a"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w;) {
      const bw = 18 + rnd() * 40, bh = 60 + rnd() * 170; g.fillStyle = `rgb(${8 + rnd() * 10},${10 + rnd() * 10},${16 + rnd() * 12})`; g.fillRect(x, h - bh, bw, bh);
      for (let yy = h - bh + 6; yy < h - 4; yy += 7) for (let xx = x + 3; xx < x + bw - 3; xx += 6) if (rnd() < 0.55) { g.fillStyle = rnd() < 0.9 ? "rgba(110,170,255,.8)" : "rgba(255,210,140,.8)"; g.fillRect(xx, yy, 3, 3); }
      x += bw + 2;
    }
  });
}
const floorCanvas = cnv(256, 256, (g, w, h) => {
  g.fillStyle = "#5c6064"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) { const v = 70 + rnd() * 40; g.fillStyle = `rgb(${v},${v + 3},${v + 6})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
  g.strokeStyle = "#45484c"; g.lineWidth = 2; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); }
});
const ceilCanvas = cnv(128, 128, (g, w, h) => { g.fillStyle = "#b8bbb8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a8d8a"; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } });
function signTex(text, sub = "", w = 512, h = 128, bg = "#f2f2ee", fg = "#b5122c") {
  return cnv(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.fillRect(0, 0, 14, h);
    g.fillStyle = "#1a1a1a"; g.font = `bold ${sub ? 46 : 56}px Arial, sans-serif`; g.textBaseline = "middle";
    g.fillText(text, 34, sub ? h * 0.4 : h / 2, w - 44);
    if (sub) { g.fillStyle = fg; g.font = "bold 22px Arial, sans-serif"; g.fillText(sub, 34, h * 0.78, w - 44); }
  });
}
function logoTex() {
  return cnv(256, 256, (g, w) => {
    g.fillStyle = "#f2f2ee"; g.fillRect(0, 0, w, w);
    const o = (r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; g.lineTo(128 + Math.cos(a) * r, 120 + Math.sin(a) * r); } g.closePath(); g.fill(); };
    o(100, "#b5122c"); o(84, "#f2f2ee");
    g.fillStyle = "#b5122c"; g.beginPath(); g.moveTo(70, 70); g.lineTo(100, 70); g.lineTo(128, 140); g.lineTo(156, 70); g.lineTo(186, 70); g.lineTo(140, 176); g.lineTo(116, 176); g.closePath(); g.fill();
    g.fillStyle = "#1a1a1a"; g.font = "bold 30px Arial, sans-serif"; g.textAlign = "center"; g.fillText("V A L E", 128, 246);
  });
}
function faceTex(col, off) {
  return cnv(64, 32, (g, w, h) => {
    g.fillStyle = "#050608"; g.fillRect(0, 0, w, h);
    if (off) return;
    g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 8; g.fillRect(6, 12, w - 12, 6);
    g.fillStyle = "rgba(255,255,255,.08)"; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  });
}
// a unit's chest: its strands as jars, lit
function jarsTex(cols, lit = true) {
  const n = cols.length;
  return cnv(28 * n + 8, 92, (g, w, h) => {
    g.fillStyle = "#0a0c0e"; g.fillRect(0, 0, w, h);
    cols.forEach((col, c) => col.forEach((m, r) => {
      g.fillStyle = lit ? m : "#222"; g.globalAlpha = r === 1 ? 1 : 0.5;
      g.beginPath(); g.ellipse(18 + c * 28, 16 + r * 29, 10, 12, 0, 0, 7); g.fill();
    }));
    g.globalAlpha = 1; g.strokeStyle = lit ? "#ff3b4c" : "#333"; g.lineWidth = 2; g.strokeRect(2, 33, w - 4, 26);
  });
}
function screenTex(lines, col = "#7fd6c4") {
  return cnv(256, 160, (g, w, h) => {
    g.fillStyle = "#06100e"; g.fillRect(0, 0, w, h);
    g.fillStyle = col; g.font = "bold 18px monospace";
    lines.forEach((l, i) => g.fillText(l, 12, 28 + i * 24));
    g.fillStyle = "rgba(255,255,255,.05)"; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  });
}

// ---- building it ----
const L = (o) => new THREE.MeshLambertMaterial(o), B = (o) => new THREE.MeshBasicMaterial(o);
function box(w, h, d, m, x, y, z, ry = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; W.scene.add(o); return o; }
function plane(w, h, m, x, y, z, ry = 0, rx = 0) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); W.scene.add(o); return o; }
function cyl(rt, rb, h, m, x, y, z, seg = 16) { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); o.position.set(x, y, z); W.scene.add(o); return o; }
function solid(x0, z0, x1, z1) { W.solids.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]); }
function light(col, x, y, z, i = 1, d = 10) { const l = new THREE.PointLight(col, i, d, 2); l.position.set(x, y, z); W.scene.add(l); return l; }
const wallMats = new Map();
function wallMat(len) {
  const k = Math.max(1, Math.round(len));
  if (!wallMats.has(k)) { const t = tex(W.floor === 40 ? woodCanvas : W.floor === 2 ? tile2Canvas : tileCanvas, [k / 2, 1]); wallMats.set(k, L({ map: t })); }
  return wallMats.get(k);
}
// a wall along x (at z) or along z (at x), skipping the gaps
function wallX(z, x0, x1, gaps = []) { segs(x0, x1, gaps).forEach(([a, b]) => box(b - a, H, 0.2, wallMat(b - a), (a + b) / 2, H / 2, z)); }
function wallZ(x, z0, z1, gaps = []) { segs(z0, z1, gaps).forEach(([a, b]) => box(0.2, H, b - a, wallMat(b - a), x, H / 2, (a + b) / 2)); }
function segs(a, b, gaps) {
  const out = []; let s = Math.min(a, b); const e = Math.max(a, b);
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) { if (g0 > s) out.push([s, g0]); s = Math.max(s, g1); }
  if (e > s) out.push([s, e]);
  return out.filter(([p, q]) => q - p > 0.01);
}
function sign(text, sub, x, y, z, ry, w = 2.2, h = 0.55) { return plane(w, h, B({ map: tex(signTex(text, sub)) }), x, y, z, ry); }
const steel = () => L({ color: 0x9aa0a6 }), white = () => L({ color: 0xe4e6e2 }), dark = () => L({ color: 0x24262a });

function buildComplex(floor) {
  skeleton(floor);
  if (floor === 40) furnish40(); else if (floor === 2) furnish2(); else furnish1();
  lobby(floor);
}
function skeleton(floor) {
  const S = W.scene;
  S.background = new THREE.Color(floor === 40 ? 0x080506 : floor === 2 ? 0x060a0c : 0x07080a);
  S.fog = new THREE.FogExp2(floor === 40 ? 0x120a08 : floor === 2 ? 0x0a1012 : 0x0b0d10, 0.045);
  S.add(new THREE.HemisphereLight(0xdde6f0, 0x2a2420, 0.5));
  S.add(new THREE.AmbientLight(0x303438, 0.55));
  // floor and ceiling
  plane(20.4, 68, L({ map: tex(floor === 40 ? carpetCanvas : floorCanvas, floor === 40 ? [20, 68] : [10, 34]) }), 0, 0, -31.5, 0, -Math.PI / 2);
  plane(20.4, 68, L({ map: tex(ceilCanvas, [20, 68]) }), 0, H, -31.5, 0, Math.PI / 2);
  // the corridor walls, broken by the doorways
  const left = DOORS.filter((d) => d[0] < 0).map((d) => [d[1], d[2]]), right = DOORS.filter((d) => d[0] > 0).map((d) => [d[1], d[2]]);
  wallZ(-2, -53, 2, left); wallZ(2, -53, 2, right); wallX(2, -2, 2);
  // the rooms: three walls each (the fourth is the corridor's)
  for (const [k, [x0, z0, x1, z1]] of Object.entries(ROOMS)) {
    if (k === "corridor" || k === "lobby") continue;
    const outer = x0 < 0 ? x0 : x1;
    wallZ(outer, z0, z1); wallX(z0, x0, x1); wallX(z1, x0, x1);
  }
  // the lobby, and the lift in its far wall
  wallX(-53, -6, 6, [[-2, 2]]); wallZ(-6, -65, -53); wallZ(6, -65, -53); wallX(-65, -6, 6, W.floor === 40 ? [] : [[-0.8, 0.8]]);
  // door frames and signs over each doorway
  const frame = steel();
  for (const [side, z0, z1, name] of DOORS) {
    const x = side * 2;
    box(0.26, H, 0.12, frame, x, H / 2, z0); box(0.26, H, 0.12, frame, x, H / 2, z1); box(0.26, 0.4, z1 - z0, frame, x, 2.6, (z0 + z1) / 2);
    sign(name, "", x - side * 0.14, 2.6, (z0 + z1) / 2, -side * Math.PI / 2, 1.9, 0.36);
  }
  // strip lights: panels in the ceiling, some dead, some flickering
  const lit = B({ color: floor === 40 ? 0xffe2b8 : 0xf4f8ff }), deadM = B({ color: 0x55585c });
  W.flicker = [];
  for (let z = 0.5; z > -52; z -= 4.2) { const on = rnd() > 0.28; const p = plane(0.5, 1.6, on ? lit.clone() : deadM, 0, H - 0.01, z, 0, Math.PI / 2); if (on && rnd() < 0.3) W.flicker.push(p); }
  const cl = floor === 40 ? 0xffd8a8 : 0xeaf2ff;
  light(cl, 0, 2.6, -3, 0.9, 13); light(cl, 0, 2.6, -28, 0.8, 16); light(cl, 0, 2.6, -46, 0.7, 13);
  // the emergency lamps: red, slow
  W.alarm = [light(0xff2030, -1.7, 2.7, -17, 0, 7), light(0xff2030, 1.7, 2.7, -40, 0, 7)];
  for (const a of W.alarm) box(0.16, 0.1, 0.16, B({ color: 0xff3040 }), a.position.x, 2.85, a.position.z);
  // hazard stripes where the corridor meets the lobby, and old blood
  const hz = cnv(128, 32, (g, w, h) => { g.fillStyle = "#e8c020"; g.fillRect(0, 0, w, h); g.fillStyle = "#111"; for (let x = -32; x < w; x += 24) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 12, h); g.lineTo(x + 28, 0); g.lineTo(x + 16, 0); g.fill(); } });
  plane(4, 0.5, L({ map: tex(hz) }), 0, 0.01, -52.6, 0, -Math.PI / 2);
  const blood = L({ color: 0x3a0a0c, transparent: true, opacity: 0.8 });
  if (floor !== 40) for (const [x, z, s] of [[0.6, -9, 0.8], [-0.4, -26.5, 1.2], [1.1, -41, 0.6], [-4.4, -6.8, 1.0]]) { const b = plane(s, s * 1.6, blood, x, 0.012, z, rnd() * 3, -Math.PI / 2); b.rotation.z = rnd() * 3; }
}
const addTo = (grp, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); grp.add(o); return o; };
function furnish1() {
  const S = W.scene;
  // --- the housing doors: 15, 16, 17, 18, 19 ---
  const doorM = L({ color: 0xc8ccc8 });
  const housing = (x, z, ry, num, lit17) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g);
    const d = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, 0.08), doorM); d.position.set(0, 1.05, 0); g.add(d);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.32), B({ color: lit17 ? 0x2a2018 : 0x8a6a3a })); win.position.set(0, 1.55, 0.045); g.add(win);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), B({ map: tex(signTex(`HOUSING ${num}`, "", 512, 128)) })); plate.position.set(0, 2.35, 0.045); g.add(plate);
  };
  housing(0, 1.89, Math.PI, 17, true);
  plane(2.4, 0.4, B({ map: tex(signTex("SUBJECT HOUSING 17", "", 512, 96, "#b5122c", "#f2f2ee")) }), 0, 2.72, 1.88, Math.PI);
  housing(-1.89, 0.2, Math.PI / 2, 16); housing(-1.89, -2.2, Math.PI / 2, 15); housing(1.89, 0.2, -Math.PI / 2, 18); housing(1.89, -2.2, -Math.PI / 2, 19);
  // Joyce's plate, from the Meridian's bedsit, washed and left outside 19 with its foil folded on top
  addTo(S, new THREE.CylinderGeometry(0.14, 0.09, 0.025, 20), L({ color: 0xe8e4da }), 1.62, 0.014, -2.2); addTo(S, new THREE.BoxGeometry(0.1, 0.012, 0.1), L({ color: 0xb8c0c8 }), 1.62, 0.033, -2.2).rotation.y = 0.4;
  sign("VALE BIOMECHANICS", "INTAKE · FLOOR 1 · AUTHORISED STAFF ONLY", 1.88, 1.9, -6.5, -Math.PI / 2, 2.6, 0.62);

  // --- the fitting bay: the cradle, its lamp, the dead researcher, a tank ---
  const cr = new THREE.Group(); cr.position.set(-6, 0, -5); S.add(cr);
  const add = (grp, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); grp.add(o); return o; };
  add(cr, new THREE.BoxGeometry(1.0, 0.8, 2.0), white(), 0, 0.4, 0);
  add(cr, new THREE.BoxGeometry(0.9, 0.06, 1.8), steel(), 0, 0.83, 0);
  const lid = add(cr, new THREE.CylinderGeometry(0.46, 0.46, 1.8, 20, 1, true, 0, Math.PI), B({ color: 0x9fd8e0, transparent: true, opacity: 0.18, side: THREE.DoubleSide }), 0, 0.86, 0); lid.rotation.set(0, 0, Math.PI / 2); lid.rotation.x = Math.PI / 2; lid.rotation.z = -0.9;
  W.cradleSym = symbiontMesh(3, 1.8); W.cradleSym.position.set(0, 0.95, 0); W.cradleSym.rotation.y = Math.PI / 2; cr.add(W.cradleSym);
  add(cr, new THREE.CylinderGeometry(0.03, 0.03, 1.2), steel(), 0.6, 2.4, 0); add(cr, new THREE.CylinderGeometry(0.25, 0.32, 0.18, 16), white(), 0.3, 2.0, 0);
  light(0xfff2e0, -6, 2.2, -5, 1.1, 6);
  const scr = plane(0.7, 0.44, B({ map: tex(screenTex(["SYMBIONT MK-0", "STATUS: GROWN", "AWAITING PORT", "SUBJECT: 17"])) }), -7.88, 1.6, -5, Math.PI / 2);
  W.cradleScreen = scr;
  solid(-6.5, -6, -5.5, -4);
  // the researcher
  const coat = L({ color: 0xeeeeea }), flesh = L({ color: 0x8a7060 });
  const rs = new THREE.Group(); rs.position.set(-4.4, 0.02, -7.0); rs.rotation.y = 1.9; S.add(rs);
  add(rs, new THREE.BoxGeometry(0.46, 0.2, 0.7), coat, 0, 0.1, 0); add(rs, new THREE.BoxGeometry(0.36, 0.16, 0.7), L({ color: 0x2a2a30 }), 0, 0.08, -0.7); add(rs, new THREE.BoxGeometry(0.2, 0.18, 0.22), flesh, 0, 0.1, 0.48); add(rs, new THREE.BoxGeometry(0.12, 0.02, 0.16), B({ color: 0xf0f0e0 }), 0.3, 0.03, 0.3);
  tank("tankF", -7.4, -2.8);

  // --- reception: the desk, the mark on the wall, chairs, ORDERLY ---
  box(3.2, 1.0, 0.7, white(), 6, 0.5, -9.6); box(3.3, 0.06, 0.8, steel(), 6, 1.03, -9.6); solid(4.4, -10, 7.6, -9.2);
  plane(1.6, 1.6, B({ map: tex(logoTex()) }), 6, 1.9, -8.11, Math.PI);
  for (let i = 0; i < 4; i++) { box(0.45, 0.45, 0.45, L({ color: 0xb5122c }), 9.5, 0.23, -10.5 - i * 0.6); }
  solid(9.2, -12.6, 9.8, -10.2);
  light(0xf0f4ff, 6, 2.6, -12, 0.9, 9);

  // --- decontamination: green light, shower roses, the valve wall ---
  const grate = cnv(64, 64, (g, w, h) => { g.fillStyle = "#2a2e30"; g.fillRect(0, 0, w, h); g.fillStyle = "#121416"; for (let y = 2; y < h; y += 8) g.fillRect(0, y, w, 4); });
  plane(7.8, 7.8, L({ map: tex(grate, [6, 6]) }), -6, 0.015, -22, 0, -Math.PI / 2);
  for (let i = 0; i < 6; i++) { const x = -8.5 + (i % 3) * 2.5, z = -20 - Math.floor(i / 3) * 4; cyl(0.12, 0.04, 0.12, steel(), x, H - 0.1, z); }
  light(0x6aff9a, -6, 2.5, -22, 1.2, 10);
  W.gasPipes = [];
  for (let i = 0; i < 4; i++) { const p = cyl(0.06, 0.06, 2.2, L({ color: 0x5a8a4a }), -9.85, 1.3, -18.6 - i * 0.35); W.gasPipes.push(p); }
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 20), L({ color: 0xb5122c })); wheel.position.set(-9.8, 1.2, -19.4); wheel.rotation.y = Math.PI / 2; S.add(wheel); W.gasWheel = wheel;
  sign("AMBIENT MIX", "VALVES · STAFF ONLY", -9.88, 2.2, -19.6, Math.PI / 2, 1.4, 0.36);

  // --- incubation: egg tanks, the cloning vat, the fuse panel ---
  W.power = { lights: [], eggs: [] };
  for (let i = 0; i < 6; i++) {
    const x = 4 + (i % 3) * 1.4, z = -19.2 - Math.floor(i / 3) * 0.01;
    if (i >= 3) continue;
    cyl(0.32, 0.32, 0.12, steel(), x, 0.06, z); cyl(0.32, 0.32, 0.12, steel(), x, 1.62, z);
    const egg = cyl(0.28, 0.28, 1.44, B({ color: 0x3a2a12, transparent: true, opacity: 0.7 }), x, 0.84, z); W.power.eggs.push(egg);
  }
  solid(3.4, -19.7, 7.6, -18.6);
  const vatG = new THREE.Group(); vatG.position.set(8.8, 0, -24.2); S.add(vatG);
  add(vatG, new THREE.CylinderGeometry(0.62, 0.62, 0.2, 24), steel(), 0, 0.1, 0); add(vatG, new THREE.CylinderGeometry(0.62, 0.62, 0.2, 24), steel(), 0, 2.4, 0);
  W.vatWater = add(vatG, new THREE.CylinderGeometry(0.58, 0.58, 2.1, 24, 1, true), B({ color: 0x1a2a2a, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), 0, 1.25, 0);
  // a half-grown copy, floating: your shape
  const cp = new THREE.Group(); cp.position.set(0, 1.0, 0); vatG.add(cp);
  add(cp, new THREE.BoxGeometry(0.3, 0.55, 0.18), flesh, 0, 0.3, 0); add(cp, new THREE.SphereGeometry(0.12, 10, 8), flesh, 0, 0.72, 0); add(cp, new THREE.BoxGeometry(0.1, 0.5, 0.1), flesh, -0.1, -0.2, 0); add(cp, new THREE.BoxGeometry(0.1, 0.45, 0.1), flesh, 0.1, -0.18, 0);
  W.vatCopy = cp;
  solid(8.1, -24.9, 9.5, -23.5);
  const fp = box(0.5, 0.7, 0.1, L({ color: 0x3a3c40 }), 2.15, 1.4, -25.3, Math.PI / 2); W.fusePanel = fp;
  plane(0.4, 0.14, B({ map: tex(signTex("FUSES", "", 256, 80)) }), 2.21, 1.85, -25.3, Math.PI / 2);
  W.power.lights.push(light(0xffb050, 6, 2.4, -22, 0, 9));
  W.power.screen = plane(0.8, 0.5, B({ map: tex(screenTex(["INCUBATION", "POWER: OFF", "BROOD: 0/3"], "#ff6a5a")) }), 9.88, 1.6, -20.5, -Math.PI / 2);

  // --- containment: big tanks with specimens floating, SENTRY ---
  tank("tankC1", -9.2, -31, 1.3); tank("tankC2", -9.2, -37, 1.3);
  for (const z of [-33, -35]) { cyl(0.5, 0.5, 2.6, B({ color: 0x0f2a2a, transparent: true, opacity: 0.4 }), -9.3, 1.3, z); solid(-9.8, z - 0.5, -8.8, z + 0.5); }
  light(0x3ad6c4, -6, 2.4, -34, 1.0, 10);

  // --- genetics: the splicer, the mutagen bath, a tank ---
  const sp = new THREE.Group(); sp.position.set(6, 0, -31); S.add(sp);
  add(sp, new THREE.BoxGeometry(2.4, 0.9, 0.8), white(), 0, 0.45, 0);
  for (const dx of [-0.75, 0.75]) { add(sp, new THREE.CylinderGeometry(0.28, 0.28, 0.9, 16, 1, true), B({ color: 0x9fd8e0, transparent: true, opacity: 0.25, side: THREE.DoubleSide }), dx, 1.35, 0); add(sp, new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16), steel(), dx, 1.82, 0); }
  add(sp, new THREE.BoxGeometry(1.4, 0.08, 0.08), steel(), 0, 1.86, 0); W.splicerArm = add(sp, new THREE.ConeGeometry(0.05, 0.25, 8), L({ color: 0xb5122c }), 0, 1.7, 0); W.splicerArm.rotation.x = Math.PI;
  solid(4.7, -31.5, 7.3, -30.5);
  const bathG = new THREE.Group(); bathG.position.set(8.6, 0, -36.2); S.add(bathG);
  add(bathG, new THREE.BoxGeometry(1.6, 0.8, 1.0), white(), 0, 0.4, 0); W.bath = add(bathG, new THREE.BoxGeometry(1.45, 0.04, 0.85), B({ color: 0x7aff4a }), 0, 0.81, 0);
  light(0x7aff4a, 8.6, 1.6, -36.2, 0.9, 6); solid(7.7, -36.8, 9.5, -35.6);
  tank("tankG", 3.0, -37.3, 0.9);
  light(0xeaf2ff, 6, 2.6, -33.5, 0.7, 9);

  // --- records: cabinets, the terminal, CUSTODIAN ---
  for (let i = 0; i < 5; i++) box(0.6, 1.8, 0.55, L({ color: 0x6a6e72 }), -9.65, 0.9, -45.6 - i * 0.62);
  solid(-10, -48.6, -9.3, -45.3);
  box(0.8, 0.9, 0.6, dark(), -9.4, 0.45, -43); W.terminal = plane(0.6, 0.38, B({ map: tex(screenTex(["RECORDS", "SUBJECTS: 40", "OUTPUT: 3.1 MW", "SOLAR: N/A"])) }), -9.08, 1.25, -43, Math.PI / 2);
  solid(-9.8, -43.4, -9.0, -42.6);
  light(0xc8d8ff, -6, 2.5, -46, 0.8, 9);

  // --- surgery: the graft table, the med bay, a gurney ---
  const tb = new THREE.Group(); tb.position.set(6, 0, -44.2); S.add(tb);
  add(tb, new THREE.CylinderGeometry(0.12, 0.2, 0.85, 12), steel(), 0, 0.42, 0); add(tb, new THREE.BoxGeometry(0.8, 0.08, 2.0), L({ color: 0x3a6a6a }), 0, 0.88, 0);
  add(tb, new THREE.CylinderGeometry(0.4, 0.5, 0.15, 20), white(), 0, 2.5, 0);
  for (let i = 0; i < 3; i++) add(tb, new THREE.SphereGeometry(0.09, 10, 8), L({ color: 0x8a2232, emissive: 0x2a0008 }), -0.2 + i * 0.2, 0.98, -0.4 + i * 0.35);
  solid(5.5, -45.3, 6.5, -43.1);
  light(0xfff6ea, 6, 2.3, -44.2, 1.0, 7);
  const med = box(0.5, 1.6, 0.9, white(), 9.7, 0.8, -48.8); solid(9.3, -49.3, 10, -48.3);
  plane(0.3, 0.3, B({ map: tex(cnv(64, 64, (g) => { g.fillStyle = "#1a8a4a"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#fff"; g.fillRect(26, 10, 12, 44); g.fillRect(10, 26, 44, 12); })) }), 9.44, 1.3, -48.8, -Math.PI / 2);
  const gur = box(0.7, 0.8, 1.8, steel(), 3.2, 0.4, -49.3); solid(2.8, -50, 3.6, -48.4);
  const dry = symbiontMesh(3, 1.3, true); dry.position.set(3.5, 0.02, -48.2); dry.rotation.y = 0.6; S.add(dry);
}
function lobby(floor) {
  if (floor === 40) return chairRoom();
  // --- the lift lobby: the mark, the lift, lockdown ---
  plane(2.2, 2.2, B({ map: tex(logoTex()) }), -3.6, 1.8, -64.88, 0);
  plane(2.2, 2.2, B({ map: tex(logoTex()) }), 3.6, 1.8, -64.88, 0);
  W.liftDoorL = box(0.8, 2.4, 0.1, steel(), -0.4, 1.2, -64.9); W.liftDoorR = box(0.8, 2.4, 0.1, steel(), 0.4, 1.2, -64.9);
  box(1.9, 0.35, 0.2, dark(), 0, 2.6, -64.9);
  W.liftLamp = plane(0.5, 0.16, B({ color: 0x55080e }), 0, 2.6, -64.79);
  sign("LOCKDOWN", floor === 2 ? "LIFT TO 40 DRAWS FROM 4 UNITS" : "LIFT DRAWS FROM 4 UNITS", 0, 2.72, -53.0, 0, 1.6, 0.4);
  light(floor === 2 ? 0x30ffb0 : 0xff3040, 0, 2.6, -60, 1.0, 12);
}
// ---- floor 40: the chair, and the city through the glass behind it ----
function chairRoom() {
  plane(11.6, 2.5, B({ map: tex(cityCanvas(1024)) }), 0, 1.5, -64.88, 0);
  for (const x of [-5.8, -2.9, 0, 2.9, 5.8]) box(0.12, 2.6, 0.12, dark(), x, 1.5, -64.85);
  box(11.8, 0.16, 0.16, dark(), 0, 0.22, -64.85); box(11.8, 0.16, 0.16, dark(), 0, 2.78, -64.85);
  sign("THE ORIGINAL", "SUBJECT 17 · RETAINED · DO NOT WAKE", 0, 2.72, -53.0, 0, 1.9, 0.44);
  // the cables, out of the ceiling, down into the chair
  const cm = L({ color: 0x1a1a1e });
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, x = Math.cos(a) * 0.5, z = -60.6 + Math.sin(a) * 0.3; const c = cyl(0.035, 0.05, 2.0, cm, x * 0.6, 2.0, z); c.rotation.z = x * 0.25; }
  cyl(0.6, 0.8, 0.12, cm, 0, H - 0.06, -60.6);
  light(0xb0c4ff, 0, 2.6, -62, 0.9, 10); light(0xff2a3a, 0, 1.0, -58.5, 0.5, 5);
  W.liftLamp = null;
}
// ---- floor 40: the executive floor ----
function furnish40() {
  const S = W.scene, add = addTo;
  const wood = L({ color: 0x4a2c1a }), leather = L({ color: 0x5a1a1e }), brass = L({ color: 0xc8a050 }), cream = L({ color: 0xe8dcc4 });
  // the lift you came up in
  box(0.8, 2.4, 0.1, brass, -0.42, 1.2, 1.88); box(0.8, 2.4, 0.1, brass, 0.42, 1.2, 1.88); box(1.9, 0.35, 0.2, dark(), 0, 2.6, 1.88);
  plane(0.5, 0.16, B({ color: 0x40ff80 }), 0, 2.6, 1.77, Math.PI);
  sign("VALE", "EXECUTIVE · FLOOR 40 · BY APPOINTMENT", 1.88, 1.9, -6.5, -Math.PI / 2, 2.6, 0.62);
  plane(1.4, 1.4, B({ map: tex(logoTex()) }), -1.88, 1.8, -1.2, Math.PI / 2);

  // --- waiting room: a sofa, low table, the city through the window ---
  W.city = plane(5.6, 2.2, B({ map: tex(cityCanvas()) }), -7.88, 1.55, -5, Math.PI / 2);
  for (const z of [-3.2, -6.8]) { box(0.9, 0.45, 1.6, leather, -6.6, 0.25, z); box(0.25, 0.7, 1.6, leather, -7.0, 0.6, z); solid(-7.1, z - 0.8, -6.15, z + 0.8); }
  box(0.8, 0.4, 1.2, wood, -5.0, 0.2, -5); solid(-5.4, -5.6, -4.6, -4.4);
  tank("tank40A", -3.4, -7.3, 0.9);
  light(0xffc890, -5, 2.4, -5, 0.9, 7);

  // --- accounts: desks, green-screen terminals, ACCOUNTANT ---
  for (const [x, z] of [[4.2, -9.4], [8.6, -9.4], [4.2, -14.6]]) {
    box(1.6, 0.75, 0.8, wood, x, 0.38, z); solid(x - 0.8, z - 0.4, x + 0.8, z + 0.4);
    const sc = plane(0.5, 0.34, B({ map: tex(screenTex(["LOAD 61%", "OWED: ∞", "SUBJ 17: PAID"], "#7aff7a")) }), x, 1.05, z + (z > -12 ? -0.1 : 0.1), z > -12 ? Math.PI : 0); sc.userData.k = 1;
  }
  tank("tank40B", 9.2, -14.8, 0.9);
  light(0xffd8a0, 6, 2.5, -12, 0.9, 9);

  // --- switchgear: tall cabinets, a meter, cables everywhere, LINESMAN ---
  W.blink = [];
  for (let i = 0; i < 6; i++) {
    const z = -18.8 - i * 1.25; box(0.7, 2.6, 1.1, L({ color: 0x3a3e44 }), -9.6, 1.3, z);
    for (let k = 0; k < 3; k++) { const b = plane(0.06, 0.06, B({ color: 0xff3040 }), -9.24, 0.8 + k * 0.5, z + 0.3 - k * 0.2, Math.PI / 2); W.blink.push(b); }
  }
  solid(-10, -25.6, -9.2, -18.2);
  W.meter = plane(0.7, 0.5, B({ map: tex(screenTex(["GRID LOAD", "3.1 GW", "SOURCE: HOUSING"], "#6ae0ff")) }), -9.22, 1.8, -19.4, Math.PI / 2);
  light(0x6ae0ff, -6, 2.4, -22, 1.0, 10);

  // --- private lab: the sequencer, the cloning vat ---
  const sq = new THREE.Group(); sq.position.set(6, 0, -19.4); S.add(sq);
  add(sq, new THREE.BoxGeometry(2.2, 1.0, 0.8), cream, 0, 0.5, 0);
  W.seqRing = add(sq, new THREE.TorusGeometry(0.42, 0.06, 10, 28), L({ color: 0xc8a050, emissive: 0x3a2808 }), 0, 1.65, 0);
  add(sq, new THREE.CylinderGeometry(0.05, 0.05, 0.7), brass, 0, 1.2, 0);
  solid(4.8, -19.9, 7.2, -18.9);
  const vatG = new THREE.Group(); vatG.position.set(8.8, 0, -24.2); S.add(vatG);
  add(vatG, new THREE.CylinderGeometry(0.62, 0.62, 0.2, 24), brass, 0, 0.1, 0); add(vatG, new THREE.CylinderGeometry(0.62, 0.62, 0.2, 24), brass, 0, 2.4, 0);
  add(vatG, new THREE.CylinderGeometry(0.58, 0.58, 2.1, 24, 1, true), B({ color: 0xffb070, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }), 0, 1.25, 0);
  solid(8.1, -24.9, 9.5, -23.5);
  light(0xffd0a0, 6, 2.5, -22, 0.9, 9);

  // --- security: a wall of screens, one for every bedsit, NIGHTWATCH in the dark ---
  const room = (lit) => cnv(64, 48, (g, w, h) => {
    g.fillStyle = "#0a0c10"; g.fillRect(0, 0, w, h); g.fillStyle = "#1a2030"; g.fillRect(4, 30, 56, 16);
    g.fillStyle = "#2a2a34"; g.fillRect(24, 18, 14, 16); g.fillStyle = lit ? "#6aaaff" : "#2a3a50"; g.fillRect(26, 14, 10, 7);
    if (lit) { g.fillStyle = "#8a7060"; g.fillRect(28, 22, 6, 10); }
    g.fillStyle = "rgba(255,255,255,.06)"; for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 1);
  });
  const rooms = [tex(room(true)), tex(room(false))];
  W.screens = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { const sc = plane(0.62, 0.46, B({ map: rooms[rnd() < 0.85 ? 0 : 1] }), -9.88, 0.6 + r * 0.55, -32.0 - k * 0.7, Math.PI / 2); W.screens.push(sc); }
  box(0.8, 0.8, 2.4, dark(), -9.3, 0.4, -36.6); solid(-9.8, -37.9, -8.8, -35.3);
  light(0x6a7aff, -7, 1.6, -34, 0.6, 8);

  // --- greenhouse: plants under grow lamps, the splicer, the brood rack ---
  const leaf = L({ color: 0x2a6a2a }), pot = L({ color: 0x8a4a2a });
  for (let i = 0; i < 6; i++) { const x = 3.2 + (i % 3) * 0.9, z = -36.8 - Math.floor(i / 3) * 0.9; cyl(0.2, 0.15, 0.35, pot, x, 0.18, z); const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), leaf); b.position.set(x, 0.6, z); b.scale.y = 1.3; S.add(b); }
  solid(2.9, -38, 5.2, -36.5);
  const sp = new THREE.Group(); sp.position.set(6, 0, -31); S.add(sp);
  add(sp, new THREE.BoxGeometry(2.4, 0.9, 0.8), cream, 0, 0.45, 0);
  for (const dx of [-0.75, 0.75]) { add(sp, new THREE.CylinderGeometry(0.28, 0.28, 0.9, 16, 1, true), B({ color: 0x9fd8a0, transparent: true, opacity: 0.25, side: THREE.DoubleSide }), dx, 1.35, 0); add(sp, new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16), brass, dx, 1.82, 0); }
  solid(4.7, -31.5, 7.3, -30.5);
  const egg = L({ color: 0xffa040, emissive: 0x401800 });
  box(0.9, 1.0, 1.4, wood, 9.3, 0.5, -36.4); solid(8.8, -37.2, 10, -35.6);
  for (let i = 0; i < 3; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), egg); e.scale.y = 1.3; e.position.set(9.2, 1.2, -36.9 + i * 0.5); S.add(e); }
  light(0xc0ff90, 6, 2.5, -34, 1.0, 9);

  // --- dining room: a long table laid for one, BUTLER ---
  box(1.2, 0.75, 4.4, wood, -6.0, 0.38, -43.4 + 0.0); solid(-6.6, -45.6, -5.4, -41.2);
  for (let i = 0; i < 4; i++) { box(0.4, 0.9, 0.4, leather, -7.0, 0.45, -42 - i * 1.0); box(0.4, 0.9, 0.4, leather, -5.0, 0.45, -42 - i * 1.0); }
  cyl(0.18, 0.18, 0.02, B({ color: 0xf4f4f0 }), -6.0, 0.77, -41.6); cyl(0.04, 0.05, 0.3, brass, -6.0, 0.92, -42.6); cyl(0.04, 0.05, 0.3, brass, -6.0, 0.92, -44.0);
  tank("tank40C", -9.2, -49.0, 0.9);
  light(0xffc080, -6, 2.3, -44, 1.0, 8);

  // --- infirmary: the graft table, the med bay ---
  const tb = new THREE.Group(); tb.position.set(6, 0, -44.2); S.add(tb);
  add(tb, new THREE.CylinderGeometry(0.12, 0.2, 0.85, 12), brass, 0, 0.42, 0); add(tb, new THREE.BoxGeometry(0.8, 0.08, 2.0), leather, 0, 0.88, 0);
  add(tb, new THREE.CylinderGeometry(0.4, 0.5, 0.15, 20), cream, 0, 2.5, 0);
  solid(5.5, -45.3, 6.5, -43.1);
  box(0.5, 1.6, 0.9, cream, 9.7, 0.8, -48.8); solid(9.3, -49.3, 10, -48.3);
  plane(0.3, 0.3, B({ map: tex(cnv(64, 64, (g) => { g.fillStyle = "#1a8a4a"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#fff"; g.fillRect(26, 10, 12, 44); g.fillRect(10, 26, 44, 12); })) }), 9.44, 1.3, -48.8, -Math.PI / 2);
  light(0xfff0e0, 6, 2.4, -46, 0.9, 9);
}
// THE ORIGINAL: someone in a dressing gown in a big chair, wired in, wearing the
// visor every unit's face was copied from. The grid's reels on a screen above.
function originalModel(col) {
  const g = new THREE.Group();
  const add = (geo, m, x, y, z, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
  const leather = L({ color: 0x3a0a10 }), gown = L({ color: 0x5a4a6a }), skin = L({ color: 0x8a7060 }), joint = L({ color: 0x1a1a1e });
  add(new THREE.BoxGeometry(1.2, 0.5, 1.0), leather, 0, 0.3, 0); add(new THREE.BoxGeometry(1.2, 1.9, 0.25), leather, 0, 1.2, -0.5);
  add(new THREE.BoxGeometry(0.22, 0.3, 0.9), leather, -0.6, 0.7, 0); add(new THREE.BoxGeometry(0.22, 0.3, 0.9), leather, 0.6, 0.7, 0);
  add(new THREE.BoxGeometry(0.52, 0.72, 0.3), gown, 0, 1.0, -0.22);
  for (const x of [-0.13, 0.13]) { add(new THREE.BoxGeometry(0.18, 0.18, 0.55), gown, x, 0.64, 0.12); add(new THREE.BoxGeometry(0.15, 0.55, 0.15), skin, x, 0.32, 0.4); }
  const armL = add(new THREE.BoxGeometry(0.13, 0.13, 0.6), gown, -0.4, 0.92, 0.02); const armR = add(new THREE.BoxGeometry(0.13, 0.13, 0.6), gown, 0.4, 0.92, 0.02);
  for (const x of [-0.4, 0.4]) { const c = add(new THREE.CylinderGeometry(0.025, 0.025, 1.6), joint, x, 1.6, 0.1); c.rotation.x = 0.15; }
  const head = new THREE.Group(); head.position.set(0, 1.55, -0.2); g.add(head);
  add(new THREE.BoxGeometry(0.3, 0.34, 0.3), skin, 0, 0, 0, head);
  const face = add(new THREE.PlaneGeometry(0.3, 0.1), B({ map: tex(faceTex("#ff2a3a")), toneMapped: false }), 0, 0.02, 0.155, head);
  const tip = add(new THREE.SphereGeometry(0.025, 6, 4), B({ color: col }), 0.12, 0.2, 0, head);
  const chest = add(new THREE.PlaneGeometry(1.6, 1.0), B({ map: tex(jarsTex([[col, col, col], [col, col, col], [col, col, col], [col, col, col]])), toneMapped: false }), 0, 2.55, -0.62);
  const glow = new THREE.PointLight(new THREE.Color(col), 0.7, 3.5, 2); glow.position.set(0, 1.5, 0.8); g.add(glow);
  g.scale.setScalar(1.25);
  W.scene.add(g);
  return { g, head, face, chest, tip, glow, armL, armR, col, dead: false, seated: true, t: Math.random() * 6 };
}
// ---- floor 2: Genetics ----
function furnish2() {
  const S = W.scene, add = addTo;
  const glass = (col, op = 0.3) => B({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false });
  // the lift you came up in, behind you
  box(0.8, 2.4, 0.1, steel(), -0.42, 1.2, 1.88); box(0.8, 2.4, 0.1, steel(), 0.42, 1.2, 1.88); box(1.9, 0.35, 0.2, dark(), 0, 2.6, 1.88);
  plane(0.5, 0.16, B({ color: 0x40ff80 }), 0, 2.6, 1.77, Math.PI);
  sign("VALE BIOMECHANICS", "GENETICS · FLOOR 2 · BREEDING STOCK ONLY", 1.88, 1.9, -6.5, -Math.PI / 2, 2.6, 0.62);
  plane(1.4, 1.4, B({ map: tex(logoTex()) }), -1.88, 1.8, -1.2, Math.PI / 2);

  // --- observation: a window into the stock tank, something enormous behind it ---
  const deep = cnv(256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0a3a4a"); gr.addColorStop(1, "#020a10"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(160,240,255,${rnd() * 0.25})`; g.fillRect(rnd() * w, rnd() * h, 1, 1 + rnd() * 3); }
    g.fillStyle = "#01060a"; g.beginPath(); g.ellipse(150, 80, 120, 46, -0.15, 0, 7); g.fill();
    g.fillStyle = "#e8d070"; g.beginPath(); g.arc(70, 70, 9, 0, 7); g.fill(); g.fillStyle = "#000"; g.beginPath(); g.ellipse(70, 70, 3, 8, 0, 0, 7); g.fill();
  });
  W.window = plane(5.4, 2.2, B({ map: tex(deep) }), -7.88, 1.5, -5, Math.PI / 2);
  box(0.2, 0.2, 5.6, steel(), -7.85, 0.35, -5); box(0.2, 0.2, 5.6, steel(), -7.85, 2.65, -5);
  for (const z of [-3.6, -6.4]) { box(1.6, 0.4, 0.4, L({ color: 0x2a3a40 }), -5.6, 0.2, z); solid(-6.4, z - 0.2, -4.8, z + 0.2); }
  light(0x40c0e0, -6.6, 1.8, -5, 1.1, 7);
  tank("tank2A", -4.4, -7.3);

  // --- cold store: frost, freezer cabinets, WARDEN ---
  plane(7.8, 7.8, L({ color: 0xdfeef4 }), 6, 0.014, -12, 0, -Math.PI / 2);
  for (let i = 0; i < 5; i++) { box(0.7, 2.2, 1.2, L({ color: 0xc8d8e0 }), 9.55, 1.1, -9.6 - i * 1.3); plane(0.3, 1.6, glass(0x9fe6ff, 0.5), 9.18, 1.2, -9.6 - i * 1.3, -Math.PI / 2); }
  solid(9.1, -15.6, 10, -9);
  tank("tank2B", 9.2 - 0.9, -9.2 + 0.3, 1.0);
  light(0x9fe6ff, 6, 2.5, -12, 1.2, 9);

  // --- hatchery: racks of egg pods, warm amber, PRUNER ---
  const egg = L({ color: 0xffa040, emissive: 0x401800 });
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
    const z = -19 - i * 1.2, x = r ? -9.4 : -8.6;
    if (r === 0 && i === 0) continue;
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), egg); e.scale.y = 1.3; e.position.set(x, 0.9 + (i % 2) * 0.6, z); S.add(e);
  }
  box(0.4, 2.0, 7.4, steel(), -9.75, 1.0, -22.2); solid(-10, -25.8, -8.3, -18.6);
  W.hatch = box(0.9, 1.3, 0.9, L({ color: 0x3a2a1a }), -9.2, 0.65, -19.4); plane(0.6, 0.4, B({ map: tex(screenTex(["BROOD", "READY"], "#ffb36a")) }), -8.74, 1.0, -19.4, Math.PI / 2);
  light(0xffa040, -6, 2.4, -22, 1.2, 10);

  // --- sequencing: the sequencer, the cloning vat ---
  const sq = new THREE.Group(); sq.position.set(6, 0, -19.4); S.add(sq);
  add(sq, new THREE.BoxGeometry(2.2, 1.0, 0.8), white(), 0, 0.5, 0);
  W.seqRing = add(sq, new THREE.TorusGeometry(0.42, 0.06, 10, 28), L({ color: 0x13a89a, emissive: 0x053a34 }), 0, 1.65, 0);
  add(sq, new THREE.CylinderGeometry(0.05, 0.05, 0.7), steel(), 0, 1.2, 0);
  W.seqScreen = plane(0.9, 0.5, B({ map: tex(screenTex(["SEQUENCER", "WRITE: READY", "SIGILS: 3 OF ANY"], "#5cf0d8")) }), 6, 1.6, -18.7, Math.PI);
  solid(4.8, -19.9, 7.2, -18.9);
  const vatG = new THREE.Group(); vatG.position.set(8.8, 0, -24.2); S.add(vatG);
  add(vatG, new THREE.CylinderGeometry(0.62, 0.62, 0.2, 24), steel(), 0, 0.1, 0); add(vatG, new THREE.CylinderGeometry(0.62, 0.62, 0.2, 24), steel(), 0, 2.4, 0);
  add(vatG, new THREE.CylinderGeometry(0.58, 0.58, 2.1, 24, 1, true), glass(0x2ad6b4, 0.4), 0, 1.25, 0);
  solid(8.1, -24.9, 9.5, -23.5);
  light(0x5cf0d8, 6, 2.5, -22, 1.0, 9);

  // --- quarantine: plastic curtains, a warning lamp, HANDLER ---
  for (let i = 0; i < 9; i++) plane(0.24, 2.6, glass(0xd8ffd0, 0.18), -2.3 - 0.0, 1.3, -32.6 - i * 0.28, Math.PI / 2);
  plane(7.8, 7.8, L({ color: 0x3a4a2a }), -6, 0.014, -34, 0, -Math.PI / 2);
  tank("tank2C", -9.2, -31, 1.3);
  for (const z of [-35.5, -37]) { cyl(0.5, 0.5, 2.6, glass(0x6aff4a, 0.25), -9.3, 1.3, z); solid(-9.8, z - 0.5, -8.8, z + 0.5); }
  light(0xc4ff6a, -6, 2.4, -34, 1.1, 10);

  // --- splicing: the splicer, a whiteboard of crosses ---
  const sp = new THREE.Group(); sp.position.set(6, 0, -31); S.add(sp);
  add(sp, new THREE.BoxGeometry(2.4, 0.9, 0.8), white(), 0, 0.45, 0);
  for (const dx of [-0.75, 0.75]) { add(sp, new THREE.CylinderGeometry(0.28, 0.28, 0.9, 16, 1, true), glass(0x9fd8e0, 0.25), dx, 1.35, 0); add(sp, new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16), steel(), dx, 1.82, 0); }
  add(sp, new THREE.BoxGeometry(1.4, 0.08, 0.08), steel(), 0, 1.86, 0);
  solid(4.7, -31.5, 7.3, -30.5);
  const wb = cnv(256, 160, (g, w, h) => {
    g.fillStyle = "#f4f6f4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a3aa0"; g.lineWidth = 2; g.font = "bold 13px Arial"; g.fillStyle = "#2a3aa0";
    [["LANTERN × KRILL", 20], ["ANGLER × 17 ?", 50], ["17 × 17 × 17", 80], ["DO NOT CROSS THE ORIGINAL", 110]].forEach(([t, y]) => g.fillText(t, 14, y));
    g.strokeStyle = "#b5122c"; g.beginPath(); g.moveTo(10, 104); g.lineTo(240, 116); g.stroke();
  });
  plane(2.0, 1.25, B({ map: tex(wb) }), 9.88, 1.6, -35.5, -Math.PI / 2);
  light(0xeaf2ff, 6, 2.6, -33.5, 0.8, 9);

  // --- archive: shelves of jars, the terminal, ASSAYER ---
  const jar = glass(0xc8e0a0, 0.45);
  for (let i = 0; i < 4; i++) { box(0.5, 2.2, 1.3, L({ color: 0x5a5e62 }), -9.7, 1.1, -45.2 - i * 1.35); for (let k = 0; k < 3; k++) cyl(0.14, 0.14, 0.32, jar, -9.4, 0.6 + k * 0.6, -45.2 - i * 1.35); }
  solid(-10, -50, -9.3, -44.4);
  box(0.8, 0.9, 0.6, dark(), -9.4, 0.45, -43); plane(0.6, 0.38, B({ map: tex(screenTex(["ARCHIVE", "LINES: 40", "STOCK: HADAL", "17: ORIGINAL"])) }), -9.08, 1.25, -43, Math.PI / 2);
  solid(-9.8, -43.4, -9.0, -42.6);
  light(0xe0e0ff, -6, 2.5, -46, 0.9, 9);

  // --- dormitory: rows of beds with someone under every sheet ---
  const sheetM = L({ color: 0xeeeeea }), frameM = steel();
  for (const [x, z] of [[3.2, -43.1], [4.8, -43.1], [3.2, -49.0], [4.8, -49.0], [6.4, -49.0]]) {
    box(0.8, 0.45, 1.6, frameM, x, 0.3, z); const b = box(0.7, 0.18, 1.4, sheetM, x, 0.6, z); b.scale.y = 1;
    box(0.26, 0.14, 0.3, sheetM, x, 0.74, z - 0.5); solid(x - 0.45, z - 0.85, x + 0.45, z + 0.85);
  }
  const tb = new THREE.Group(); tb.position.set(6.6, 0, -44.2); S.add(tb);
  add(tb, new THREE.CylinderGeometry(0.12, 0.2, 0.85, 12), steel(), 0, 0.42, 0); add(tb, new THREE.BoxGeometry(0.8, 0.08, 2.0), L({ color: 0x3a6a6a }), 0, 0.88, 0);
  solid(6.1, -45.3, 7.1, -43.1);
  box(0.5, 1.6, 0.9, white(), 9.7, 0.8, -48.8); solid(9.3, -49.3, 10, -48.3);
  plane(0.3, 0.3, B({ map: tex(cnv(64, 64, (g) => { g.fillStyle = "#1a8a4a"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#fff"; g.fillRect(26, 10, 12, 44); g.fillRect(10, 26, 44, 12); })) }), 9.44, 1.3, -48.8, -Math.PI / 2);
  light(0xfff0e0, 6, 2.4, -46, 0.9, 9);
}
// a tank with a specimen floating in it; main.js tells it which
function tank(key, x, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); W.scene.add(g);
  const r = 0.42 * s, h = 2.0 * s;
  const st = L({ color: 0x9aa0a6 });
  const m = (geo, mat, y) => { const o = new THREE.Mesh(geo, mat); o.position.y = y; g.add(o); return o; };
  m(new THREE.CylinderGeometry(r + 0.04, r + 0.06, 0.2, 20), st, 0.1); m(new THREE.CylinderGeometry(r + 0.04, r + 0.04, 0.16, 20), st, h + 0.25);
  const water = m(new THREE.CylinderGeometry(r, r, h, 20, 1, true), B({ color: 0x1fa08c, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }), h / 2 + 0.2);
  const spec = new THREE.Mesh(new THREE.PlaneGeometry(0.76 * s, 0.56 * s), B({ transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })); spec.position.y = h / 2 + 0.25; g.add(spec);
  const glow = new THREE.PointLight(0x2ad6b4, 0.5, 3, 2); glow.position.y = 0.6; g.add(glow);
  solid(x - r - 0.1, z - r - 0.1, x + r + 0.1, z + r + 0.1);
  W.tanks[key] = { g, water, spec, glow, t: Math.random() * 6 };
}
export function setTank(key, spriteCanvas, done) {
  const t = W.tanks[key]; if (!t) return;
  if (spriteCanvas) { const tx = new THREE.CanvasTexture(spriteCanvas); tx.magFilter = THREE.NearestFilter; tx.encoding = THREE.sRGBEncoding; t.spec.material.map = tx; t.spec.material.needsUpdate = true; }
  t.spec.visible = !done && !!spriteCanvas; t.water.visible = !done; t.glow.intensity = done ? 0 : 0.5;
}

// ---- the Symbiont: a living thing with strands along its back ----
function symbiontMesh(n, scale = 1, dried = false) {
  const g = new THREE.Group();
  const flesh = L({ color: dried ? 0x6a6060 : 0x8a2232, emissive: dried ? 0x000000 : 0x1a0006 });
  const vein = L({ color: dried ? 0x4a4444 : 0xb8485a, emissive: dried ? 0 : 0x2a0810 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), flesh); body.scale.set(1.0, 0.42, 1.6); g.add(body);
  const strands = [];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.05;
    const s = new THREE.Group(); s.position.set(x, 0.04, 0); g.add(s);
    for (let k = 0; k < 6; k++) { const seg = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), k % 2 ? vein : flesh); seg.position.z = -0.12 + k * 0.048; seg.scale.set(1, 1.2, 1.3); s.add(seg); }
    strands.push(s);
  }
  // tendrils that wrap the arm
  for (const z of [-0.1, 0.08]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 16, Math.PI * 1.3), flesh); t.position.set(0, -0.02, z); t.rotation.set(0, Math.PI / 2, Math.PI * 0.85); g.add(t); }
  g.scale.setScalar(scale);
  g.userData = { body, strands };
  return g;
}

// ---- the units: VALE security, white shells, a red visor, jars in the chest ----
function unitModel(col, boss, f2 = false) {
  const g = new THREE.Group();
  const shell = L({ color: f2 ? 0xdde8e6 : 0xe8e8e4 }), joint = L({ color: 0x2a2c30 }), red = L({ color: f2 ? 0x13a89a : 0xb5122c });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(new THREE.BoxGeometry(0.2, 0.9, 0.22), joint, -0.2, 0.45, 0); add(new THREE.BoxGeometry(0.2, 0.9, 0.22), joint, 0.2, 0.45, 0);
  add(new THREE.BoxGeometry(0.26, 0.4, 0.3), shell, -0.2, 0.3, 0.02); add(new THREE.BoxGeometry(0.26, 0.4, 0.3), shell, 0.2, 0.3, 0.02);
  add(new THREE.BoxGeometry(0.84, 0.9, 0.5), shell, 0, 1.33, 0);
  add(new THREE.BoxGeometry(0.86, 0.08, 0.52), red, 0, 1.05, 0);
  const chest = add(new THREE.PlaneGeometry(0.58, 0.38), B({ map: tex(jarsTex([[col, col, col], [col, col, col], [col, col, col]])), toneMapped: false }), 0, 1.4, 0.256);
  const armL = add(new THREE.BoxGeometry(0.17, 0.82, 0.2), shell, -0.54, 1.25, 0); armL.rotation.z = 0.12;
  const armR = add(new THREE.BoxGeometry(0.17, 0.82, 0.2), shell, 0.54, 1.25, 0); armR.rotation.z = -0.12;
  const head = new THREE.Group(); head.position.set(0, 1.98, 0); g.add(head);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.38, 0.44), shell); head.add(hb);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.16), B({ map: tex(faceTex("#ff2a3a")), toneMapped: false })); face.position.set(0, 0.02, 0.225); head.add(face);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), B({ color: col })); tip.position.set(0.16, 0.24, 0); head.add(tip);
  // the cable out of its back, into the ceiling
  const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4), joint); cb.position.set(0, 2.35, -0.3); cb.rotation.x = -0.3; g.add(cb);
  const glow = new THREE.PointLight(new THREE.Color(col), 0.7, 3.5, 2); glow.position.set(0, 1.4, 0.6); g.add(glow);
  g.scale.setScalar(boss ? 1.4 : 1);
  W.scene.add(g);
  return { g, head, face, chest, tip, glow, armL, armR, col, dead: false, t: Math.random() * 6 };
}

// ---- the arm, and the Symbiont on it ----
function buildArm() {
  const g = new THREE.Group();
  const skin = L({ color: 0xa88470 }), chrome = L({ color: 0xb8c0c4, emissive: 0x111118 });
  const fore = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.5), skin); g.add(fore);
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.2), L({ color: 0x6a5a4a })); sleeve.position.z = 0.3; g.add(sleeve);
  const port = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 8, 16), chrome); port.rotation.x = Math.PI / 2; port.position.set(0, 0.042, 0.02); g.add(port);
  const portLed = new THREE.Mesh(new THREE.CircleGeometry(0.008, 10), B({ color: 0xff2a3a })); portLed.rotation.x = -Math.PI / 2; portLed.position.set(0, 0.043, 0.02); g.add(portLed);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.12), skin); hand.position.set(0, -0.005, -0.3); g.add(hand);
  const holder = new THREE.Group(); holder.position.set(0, 0.06, 0.0); g.add(holder);
  g.position.set(-0.24, -0.27, -0.42); g.rotation.set(0.62, 0.42, 0.18);
  W.camera.add(g);
  W.arm = { g, holder, sym: null, n: 0, portLed, rest: { p: [-0.24, -0.27, -0.42], r: [0.62, 0.42, 0.18] }, up: { p: [0, -0.17, -0.36], r: [1.05, 0, 0] } };
}
export function setArm(fitted, n = 3) {
  const a = W.arm; if (!a) return;
  if (!fitted) { if (a.sym) { a.holder.remove(a.sym); a.sym = null; } a.n = 0; return; }
  if (a.sym && a.n === n) return;
  if (a.sym) a.holder.remove(a.sym);
  a.sym = symbiontMesh(n, 0.42); a.sym.position.set(0, -0.012, -0.02); a.n = n; a.holder.add(a.sym);
}
export function raiseArm(up = true, ms = 600) {
  const a = W.arm; if (!a) return Promise.resolve();
  const p0 = a.g.position.toArray(), r0 = [a.g.rotation.x, a.g.rotation.y, a.g.rotation.z], to = up ? a.up : a.rest;
  return tween(ms, (k) => { a.g.position.set(lerp(p0[0], to.p[0], k), lerp(p0[1], to.p[1], k), lerp(p0[2], to.p[2], k)); a.g.rotation.set(lerp(r0[0], to.r[0], k), lerp(r0[1], to.r[1], k), lerp(r0[2], to.r[2], k)); });
}

// ---- units and rooms in the world ----
export function setUnit(id, state) {
  const r = W.units[id]; if (!r) return;
  r.dead = state === "dead";
  if (r.dead) {
    r.face.material.map = tex(faceTex("#000", true)); r.face.material.needsUpdate = true;
    r.chest.material.map = tex(jarsTex([["#222", "#222", "#222"], ["#222", "#222", "#222"], ["#222", "#222", "#222"]], false)); r.chest.material.needsUpdate = true;
    r.glow.intensity = 0; r.tip.material.color.set(0x222222);
    if (!r.seated) r.g.rotation.x = -0.2; r.head.rotation.x = 0.7; r.armL.rotation.z = 0.05; r.armR.rotation.z = -0.05;
  }
}
export function setUnitChest(id, cols) { const r = W.units[id]; if (!r || r.dead) return; r.chest.material.map = tex(jarsTex(cols)); r.chest.material.needsUpdate = true; }
export function setLift(on) { if (W.liftLamp) W.liftLamp.material.color.set(on ? 0x40ff80 : 0x55080e); }
export function openLift() { if (!W.liftDoorL) return Promise.resolve(); return tween(1400, (k) => { W.liftDoorL.position.x = -0.4 - 0.75 * k; W.liftDoorR.position.x = 0.4 + 0.75 * k; }); }
export function setPower(on) {
  const p = W.power; if (!p) return;
  for (const l of p.lights) l.intensity = on ? 1.0 : 0;
  for (const e of p.eggs) e.material.color.set(on ? 0xffa040 : 0x3a2a12);
  W.vatWater.material.color.set(on ? 0x2ad6b4 : 0x1a2a2a);
  p.screen.material.map = tex(screenTex(on ? ["INCUBATION", "POWER: ON", "BROOD TANKS READY"] : ["INCUBATION", "POWER: OFF", "BROOD: 0/3"], on ? "#7fd6c4" : "#ff6a5a")); p.screen.material.needsUpdate = true;
  W.powered = on;
}
export function setCradle(empty) { if (W.cradleSym) W.cradleSym.visible = !empty; if (W.cradleScreen) { W.cradleScreen.material.map = tex(screenTex(empty ? ["SYMBIONT MK-0", "STATUS: BONDED", "SUBJECT: 17"] : ["SYMBIONT MK-0", "STATUS: GROWN", "AWAITING PORT", "SUBJECT: 17"], empty ? "#ff6a5a" : "#7fd6c4")); W.cradleScreen.material.needsUpdate = true; } }

// ---- the loop ----
export function initWorld(host, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(1.25, window.devicePixelRatio || 1) * 0.7);
  renderer.outputEncoding = THREE.sRGBEncoding;
  const cv = renderer.domElement; cv.className = "world"; host.appendChild(cv);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, 1, 0.03, 120);
  scene.add(camera);
  Object.assign(W, { renderer, scene, camera, cv, host, onUse: opts.onUse, label: opts.label, solids: [] });
  if (opts.pos) Object.assign(W, opts.pos);
  setLayout(opts.floor || 1);
  buildComplex(W.floor);
  for (const id of Object.keys(UNIT_FACE)) {
    const p = POIS.find((q) => q.id === id);
    const r = id === "original" ? originalModel(opts.unitCol?.[id] || "#ff2a3a") : unitModel(opts.unitCol?.[id] || "#ff3b4c", BOSSES.has(id), W.floor === 2); r.boss = BOSSES.has(id); r.g.position.set(p.at[0], 0, p.at[1]); r.g.rotation.y = UNIT_FACE[id];
    W.units[id] = r;
  }
  buildArm();
  resize(); addEventListener("resize", resize);
  bindInput();
  let last = performance.now();
  const loop = (now) => {
    W.raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const t of tweens) { const k = Math.min(1, (now - t.start) / t.ms); t.fn(t.ez(k), k); if (k >= 1) { tweens.delete(t); t.res(); } }
    if (!W.focus) step(dt);
    animate(now / 1000, dt);
    applyCamera();
    updatePrompt();
    renderer.render(scene, camera);
  };
  W.raf = requestAnimationFrame(loop);
  return W;
}
function resize() {
  const w = W.host.clientWidth || innerWidth, h = W.host.clientHeight || innerHeight;
  W.renderer.setSize(w, h); W.camera.aspect = w / h; W.camera.fov = w / h < 0.8 ? 78 : 68; W.camera.updateProjectionMatrix();
  // keep the arm in the bottom-left of the view, whatever the screen's shape
  if (W.arm) {
    const hw = Math.tan((W.camera.fov * Math.PI) / 360) * 0.42 * W.camera.aspect;
    const tall = w / h < 0.8;
    W.arm.rest.p = [-Math.min(0.24, hw * 0.66), tall ? -0.3 : -0.27, -0.42];
    W.arm.g.scale.setScalar(tall ? 0.62 : 1);
    if (!W.focus) W.arm.g.position.set(...W.arm.rest.p);
  }
}
function animate(t, dt) {
  for (const r of Object.values(W.units)) {
    if (r.dead) continue;
    r.t += dt;
    r.head.rotation.y = Math.sin(r.t * 0.6) * 0.3; r.head.position.y = 1.98 + Math.sin(r.t * 2) * 0.008;
    r.glow.intensity = 0.55 + Math.sin(r.t * 4) * 0.15;
  }
  for (const tk of Object.values(W.tanks)) { tk.t += dt; tk.spec.position.y = tk.water.position.y + Math.sin(tk.t * 0.8) * 0.06; tk.spec.rotation.y = Math.sin(tk.t * 0.3) * 0.6; }
  for (const p of W.flicker || []) p.material.color.setScalar(Math.random() < 0.06 ? 0.2 : 1);
  for (const [i, a] of (W.alarm || []).entries()) a.intensity = Math.max(0, Math.sin(t * 1.6 + i * 2)) * 1.4;
  // the Symbiont breathes
  const sy = W.arm?.sym;
  if (sy) { const k = 1 + Math.sin(t * 2.4) * 0.05; sy.userData.body.scale.set(1.0 * k, 0.42 * k, 1.6); sy.userData.strands.forEach((s, i) => (s.position.y = 0.04 + Math.sin(t * 3 + i) * 0.004)); }
  if (W.cradleSym && W.cradleSym.visible) { const k = 1 + Math.sin(t * 1.6) * 0.06; W.cradleSym.userData.body.scale.set(k, 0.42 * k, 1.6); }
  if (W.arm?.portLed) W.arm.portLed.material.color.setScalar(0.5 + Math.max(0, Math.sin(t * 2.4)) * 0.5).multiply(new THREE.Color(1, 0.16, 0.22));
  if (W.vatCopy) { W.vatCopy.position.y = 1.0 + Math.sin(t * 0.7) * 0.05; W.vatCopy.rotation.y = Math.sin(t * 0.2) * 0.4; }
  if (W.bath) W.bath.material.color.setRGB(0.4 + Math.sin(t * 2) * 0.08, 1, 0.3);
  if (W.seqRing) W.seqRing.rotation.y = t * 0.8;
  for (const [i, b] of (W.blink || []).entries()) b.material.color.setHex(Math.sin(t * 3 + i * 1.7) > 0.2 ? 0xff3040 : 0x401010);
  if (W.screens && Math.random() < 0.05) { const sc = W.screens[Math.floor(Math.random() * W.screens.length)]; sc.material.color.setScalar(0.4 + Math.random() * 0.6); }
}
function applyCamera() {
  const c = W.camera;
  if (W.focus) { c.position.copy(W.focus.pos); c.rotation.set(W.focus.pitch, W.focus.yaw, 0, "YXZ"); return; }
  const bob = Math.sin(W.walk) * 0.025;
  c.position.set(W.x, EYE + bob, W.z);
  c.rotation.set(W.pitch, W.yaw, 0, "YXZ");
}

// ---- walking ----
const inRect = (x, z, [x0, z0, x1, z1], m = 0.3) => x > x0 + m && x < x1 - m && z > z0 + m && z < z1 - m;
function walkable(x, z) {
  let ok = Object.values(ROOMS).some((r) => inRect(x, z, r));
  // through a doorway
  if (!ok) ok = DOORS.some(([side, z0, z1]) => z > z0 + 0.3 && z < z1 - 0.3 && Math.abs(x - side * 2) < 0.6);
  if (!ok && z < -52.4 && z > -53.6 && Math.abs(x) < 1.7) ok = true;
  if (!ok) return false;
  if (W.solids.some(([a, b, c, d]) => x > a - 0.25 && x < c + 0.25 && z > b - 0.25 && z < d + 0.25)) return false;
  for (const r of Object.values(W.units)) { const dx = x - r.g.position.x, dz = z - r.g.position.z; if (dx * dx + dz * dz < (r.boss ? 1.0 : 0.55)) return false; }
  return true;
}
function step(dt) {
  let fx = 0, fz = 0; const k = W.keys;
  if (k.has("w") || k.has("arrowup")) fz += 1; if (k.has("s") || k.has("arrowdown")) fz -= 1;
  if (k.has("a")) fx -= 1; if (k.has("d")) fx += 1;
  if (k.has("arrowleft")) W.yaw += dt * 1.9; if (k.has("arrowright")) W.yaw -= dt * 1.9;
  if (W.stick) { fx += W.stick.x; fz += -W.stick.y; }
  const len = Math.hypot(fx, fz); if (len > 1) { fx /= len; fz /= len; }
  if (len > 0.05 && !W.busy) {
    const sp = 3.2 * dt, sx = -Math.sin(W.yaw), sz = -Math.cos(W.yaw), rx = Math.cos(W.yaw), rz = -Math.sin(W.yaw);
    const nx = W.x + (sx * fz + rx * fx) * sp, nz = W.z + (sz * fz + rz * fx) * sp;
    if (walkable(nx, W.z)) W.x = nx; if (walkable(W.x, nz)) W.z = nz;
    W.walk += dt * 9;
  }
}
// what the prompt is on: the nearest place in reach, preferring what you face
export function nearPoi() {
  let best = null;
  const fx = -Math.sin(W.yaw), fz = -Math.cos(W.yaw);
  for (const p of POIS) {
    const dx = p.at[0] - W.x, dz = p.at[1] - W.z, d = Math.hypot(dx, dz);
    if (d > p.r) continue;
    const dot = d < 0.01 ? 1 : (dx * fx + dz * fz) / d;
    const score = d - dot * 1.2;
    if (dot < -0.2 && d > 1.2) continue;
    if (!W.label?.(p.id)) continue;
    if (!best || score < best.score) best = { ...p, score };
  }
  return best;
}
let promptFor = null;
function updatePrompt() {
  const el = W.promptEl; if (!el) return;
  const p = W.focus || W.busy ? null : nearPoi();
  const id = p ? p.id : null;
  if (id === promptFor) return;
  promptFor = id;
  if (!p) { el.hidden = true; return; }
  el.hidden = false; el.textContent = "✋ " + W.label(p.id);
}
export function refreshPrompt() { promptFor = undefined; }
export function use() { if (W.busy || W.focus) return; const p = nearPoi(); if (p) W.onUse?.(p.id); }

function bindInput() {
  const cv = W.cv; cv.style.touchAction = "none";
  addEventListener("keydown", (e) => {
    if (W.blockKeys?.()) return;
    const k = e.key.toLowerCase();
    if (["e", " ", "enter"].includes(k)) { e.preventDefault(); use(); return; }
    W.keys.add(k);
  });
  addEventListener("keyup", (e) => W.keys.delete(e.key.toLowerCase()));
  addEventListener("blur", () => W.keys.clear());
  const pts = new Map();
  cv.addEventListener("pointerdown", (e) => {
    e.preventDefault(); if (W.focus) return;
    try { cv.setPointerCapture(e.pointerId); } catch {}
    const left = e.pointerType === "touch" && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.4;
    pts.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, stick: left, t0: performance.now(), look: e.pointerType !== "touch" });
    if (left && W.stickEl) { W.stickEl.hidden = false; W.stickEl.style.left = e.clientX - 50 + "px"; W.stickEl.style.top = e.clientY - 50 + "px"; }
  });
  cv.addEventListener("pointermove", (e) => {
    const p = pts.get(e.pointerId); if (!p || W.focus) return;
    if (!p.look && !p.stick) { if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 9) return; p.look = true; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (p.stick) {
      const sx = (p.x - p.x0) / 50, sy = (p.y - p.y0) / 50, l = Math.hypot(sx, sy);
      W.stick = { x: l > 1 ? sx / l : sx, y: l > 1 ? sy / l : sy };
      if (W.stickEl) W.stickEl.firstElementChild.style.transform = `translate(${W.stick.x * 32}px, ${W.stick.y * 32}px)`;
    } else if (e.buttons || e.pointerType === "touch") { W.yaw -= dx * 0.0055; W.pitch = Math.max(-1.0, Math.min(1.0, W.pitch - dy * 0.0045)); }
  });
  const up = (e) => {
    const p = pts.get(e.pointerId); if (!p) return; pts.delete(e.pointerId);
    if (p.stick) { W.stick = null; if (W.stickEl) W.stickEl.hidden = true; }
    else if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 14 && performance.now() - p.t0 < 600) use();
  };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
}

// ---- zooming in on something: a unit to fight, a station, a panel ----
export async function focusOn(id, dist = 2.3, ms = 750) {
  const p = POIS.find((q) => q.id === id); if (!p) return;
  const tx = p.at[0], tz = p.at[1];
  let dx = W.x - tx, dz = W.z - tz; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  const to = new THREE.Vector3(tx + dx * dist, p.unit ? 1.7 : EYE, tz + dz * dist);
  const yaw1 = Math.atan2(-(tx - to.x), -(tz - to.z));
  const from = new THREE.Vector3(W.x, EYE, W.z);
  let y0 = W.yaw; while (yaw1 - y0 > Math.PI) y0 += Math.PI * 2; while (yaw1 - y0 < -Math.PI) y0 -= Math.PI * 2;
  const p0 = W.pitch, p1 = p.unit ? -0.02 : -0.18;
  W.focus = { pos: from.clone(), yaw: y0, pitch: p0, back: { x: W.x, z: W.z, yaw: W.yaw, pitch: W.pitch } };
  W.keys.clear(); W.stick = null; if (W.stickEl) W.stickEl.hidden = true;
  await tween(ms, (k) => { W.focus.pos.lerpVectors(from, to, k); W.focus.yaw = lerp(y0, yaw1, k); W.focus.pitch = lerp(p0, p1, k); });
}
export async function unfocus(ms = 600) {
  const f = W.focus; if (!f) return;
  const from = f.pos.clone(), to = new THREE.Vector3(f.back.x, EYE, f.back.z), y0 = f.yaw, p0 = f.pitch;
  let y1 = f.back.yaw; while (y1 - y0 > Math.PI) y1 -= Math.PI * 2; while (y1 - y0 < -Math.PI) y1 += Math.PI * 2;
  await tween(ms, (k) => { f.pos.lerpVectors(from, to, k); f.yaw = lerp(y0, y1, k); f.pitch = lerp(p0, f.back.pitch, k); });
  W.yaw = y1; W.pitch = f.back.pitch;
  W.focus = null; refreshPrompt();
}
export function shake(amt = 0.05, ms = 300) {
  const f = W.focus; if (!f) return;
  const base = f.pos.clone();
  return tween(ms, (k) => { const a = amt * (1 - k); f.pos.set(base.x + (Math.random() - 0.5) * a, base.y + (Math.random() - 0.5) * a, base.z + (Math.random() - 0.5) * a); }).then(() => f.pos.copy(base));
}
export const posNow = () => ({ x: Math.round(W.x * 100) / 100, z: Math.round(W.z * 100) / 100, yaw: Math.round(W.yaw * 100) / 100 });
