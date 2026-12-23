// world.js — VALE's intake floor in 3D: first person, from the front door of
// Subject Housing 17 down a white corridor to the lift. A corporate lab after
// something went wrong: tiles, a red stripe, dead strip lights, tanks with
// things floating in them, the security units, and the Symbiont on your arm.
// Walk with WASD / the arrows / the stick on the left of a phone; drag to
// look; E, Space, the hand button or a tap to use what the prompt names.
/* global THREE */
import { makePost } from "./post.js?v=ve0";
import { buildPack, makeRooms, shootRoom, jarMat, sacMat } from "./pack.js?v=ve0";
import { loadStage, tickStage, stage } from "./stage.js?v=ve0";
const VER = "ve0";

export const W = { pois: [], units: {}, tanks: {}, solids: [], busy: 0, keys: new Set(), yaw: 0, pitch: 0, x: 0, z: 0.4, walk: 0, hazes: [], time: { value: 0 } };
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

// ---- pictures drawn on canvases: signs, screens, the city ----
function cnv(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h); return c; }
function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = W.aniso || 1; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
// the same canvas as a bump map: grout, panel seams, carpet pile catch the light
function bump(c, rep) { const t = new THREE.CanvasTexture(c); t.anisotropy = W.aniso || 1; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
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
function screenTex(lines, col = "#7fd6c4") {
  return cnv(256, 160, (g, w, h) => {
    g.fillStyle = "#06100e"; g.fillRect(0, 0, w, h);
    g.fillStyle = col; g.font = "bold 18px monospace";
    lines.forEach((l, i) => g.fillText(l, 12, 28 + i * 24));
    g.fillStyle = "rgba(255,255,255,.05)"; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  });
}


const B = (o) => new THREE.MeshBasicMaterial(o);
// something that gives off light: brighter than white, so it blooms
const G = (k, o) => { const m = B(o); m.color.multiplyScalar(k); return m; };
function plane(w, h, m, x, y, z, ry = 0, rx = 0) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); W.scene.add(o); return o; }
function sign(text, sub, x, y, z, ry, w = 2.2, h = 0.55, k = 0.75, bg, fg) { return plane(w, h, G(k, { map: tex(signTex(text, sub, 512, Math.round((512 * h) / w), bg, fg)) }), x, y, z, ry); }
function screen(lines, col, w, h, x, y, z, ry) { return plane(w, h, G(1.7, { map: tex(screenTex(lines, col)) }), x, y, z, ry); }

// ---- the floor: modelled and lit in Blender (vale/art), loaded as a pack ----
const ASSETS = new URL("../assets/", import.meta.url).href;
const PROBES = { cor0: [-1.9, -16.5, 1.9, 1.9], cor1: [-1.9, -34.5, 1.9, -16.5], cor2: [-1.9, -53, 1.9, -34.5] };
for (const [k, r] of Object.entries(ROOMS)) if (k !== "corridor") PROBES[k] = [r[0] + 0.1, r[1] + 0.1, r[2] - 0.1, r[3] - 0.1];
const roomAt = (x, z) => (Math.abs(x) <= 2.05 && z > -53 ? (z > -16.5 ? "cor0" : z > -34.5 ? "cor1" : "cor2") : z <= -53 ? "lobby" : Object.keys(ROOMS).find((k) => k !== "corridor" && k !== "lobby" && inRect(x, z, ROOMS[k], 0)) || "cor0");
async function loadFloor(floor, onStep) {
  W.rooms = makeRooms(PROBES);
  const blank = shootRoom(W.renderer, new THREE.Scene(), W.rooms.cor0); for (const r of Object.values(W.rooms)) { r.env = blank; r.shot = false; }
  W.pack = await buildPack(W.renderer, W.scene, ASSETS, "f" + floor, VER, W.rooms, (k) => onStep(k * 0.9));
  W.solids.push(...W.pack.solids);
  W.handRoom = makeRooms({ hand: [-30, -70, 30, 10] }); W.handRoom.hand.env = blank;
  W.common = await buildPack(W.renderer, new THREE.Scene(), ASSETS, "common", VER, W.handRoom); await loadStage(W, ASSETS, VER, tween); onStep(1);
  const dress = { 1: dress1, 2: dress2, 40: dress40 }[floor]; dress(); doorSigns(floor); haze();
}
const node = (n) => W.pack.find(n);
const meshOf = (n) => node(n)?.children.find((c) => c.isMesh);
function doorSigns(floor) {
  for (const [side, z0, z1, name] of DOORS) sign(name, "", side * 1.764, 2.74, (z0 + z1) / 2, -side * Math.PI / 2, 1.9, 0.36, floor === 40 ? 0.55 : 0.8, floor === 40 ? "#1a0d08" : undefined, floor === 40 ? "#d8b060" : undefined);
}
// the air's never quite clean in here: a faint cone under each working lamp
const hazeCanvas = cnv(4, 128, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, "rgba(255,255,255,.9)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, w, h); });
function haze() {
  const m = new THREE.MeshBasicMaterial({ map: tex(hazeCanvas), color: W.floor === 40 ? 0xffd8a8 : W.floor === 2 ? 0xc8fff0 : 0xdcecff, transparent: true, opacity: 0.028, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  for (const [x, z] of W.pack.strips || []) for (const s of [1, 0.6]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 1.15 * s, 2.8, 20, 1, true), m); o.position.set(x, 1.45, z); o.scale.z = 1.5; W.scene.add(o); W.hazes.push(o); }
}
// the tanks' water and what floats in it; main.js says what
function tank(key, x, z, s = 1, col = 0x1fae90) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); W.scene.add(g);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.405, 0.405, 1.92, 28, 1, true), waterMat(col)); water.position.y = 1.19; g.add(water); water.renderOrder = 1;
  const spec = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.56), B({ transparent: true, depthWrite: false, side: THREE.DoubleSide })); spec.renderOrder = 0; spec.position.y = 1.25; g.add(spec);
  W.tanks[key] = { g, water, spec, t: Math.random() * 6 };
}
export function setTank(key, url, done) {
  const t = W.tanks[key]; if (!t) return;
  if (url && t.url !== url) { t.url = url; new THREE.TextureLoader().load(url, (tx) => { tx.encoding = THREE.sRGBEncoding; tx.anisotropy = W.aniso; t.spec.material.map = tx; t.spec.material.needsUpdate = true; t.got = true; t.spec.visible = !t.done; }); }
  t.done = done; t.spec.visible = !done && !!t.got; t.water.material.uniforms.uK.value = done ? 0.12 : 1;
}
// lit from the ring at the bottom, thick at the edges, bubbles going up
function waterMat(col, k = 1) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(col) }, uK: { value: k }, uT: W.time },
    vertexShader: "varying vec3 vN; varying vec3 vV; varying vec3 vP; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -p.xyz; vP = position; gl_Position = projectionMatrix * p; }",
    fragmentShader: `uniform vec3 uC; uniform float uK; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5); }
void main() { float f = abs(dot(normalize(vN), normalize(vV))), y = clamp(vP.y / 1.92 + 0.5, 0.0, 1.0);
  float a = 0.16 + 0.55 * pow(1.0 - f, 2.0) + 0.75 * exp(-y * 5.0); a *= 0.9 + 0.1 * sin(vP.y * 9.0 + uT * 1.3 + atan(vP.x, vP.z) * 3.0);
  vec2 q = vec2(atan(vP.x, vP.z) * 5.0, vP.y * 9.0 - uT * 0.9); vec2 c = floor(q), l = fract(q) - 0.5; float r = h(c); vec2 o = vec2(sin(uT * 2.0 + r * 9.0) * 0.18, r - 0.5) * 0.6;
  a += smoothstep(0.09, 0.05, length(l - o)) * step(0.86, r) * 0.9; gl_FragColor = vec4(uC * a * uK, 1.0); }`,
  });
}
function vatWater(x, z, col, k = 1) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.585, 0.585, 2.06, 36, 1, true), waterMat(col, k)); w.position.set(x, 1.27, z); w.renderOrder = 1; W.scene.add(w); return w; }

//DRESS//
function liftParts() { W.liftDoorL = node("liftL"); W.liftDoorR = node("liftR"); W.liftLamp = plane(0.5, 0.14, G(1, { color: 0x55080e }), 0, 2.6, -64.68); }
function dress1() {
  const H = Math.PI / 2;
  const plate = (n, x, z, ry) => sign("HOUSING " + n, "", x, 2.42, z, ry, 0.9, 0.22, 0.6);
  plate(17, 0, 1.812, Math.PI); plate(16, -1.812, 0.2, H); plate(15, -1.812, -2.2, H); plate(18, 1.812, 0.2, -H); plate(19, 1.812, -2.2, -H);
  sign("VALE BIOMECHANICS", "INTAKE · FLOOR 1 · AUTHORISED STAFF ONLY", 1.878, 1.6, -6.3, -H, 2.0, 0.5, 0.5);
  W.cradleSym = symbiont(3, 1.8); W.cradleSym.position.set(-6, 0.93, -5); W.cradleSym.rotation.y = H; W.scene.add(W.cradleSym);
  W.cradleScreen = screen(["SYMBIONT MK-0", "STATUS: GROWN", "AWAITING PORT", "SUBJECT: 17"], undefined, 0.7, 0.44, -7.818, 1.6, -5, H);
  tank("tankF", -7.35, -2.8); tank("tankC1", -9.1, -31, 1.25); tank("tankC2", -9.1, -37, 1.25); tank("tankG", 3.0, -37.3, 0.9); tank("x1", -9.2, -33, 1.1, 0x0f5a5a); tank("x2", -9.2, -35, 1.1, 0x0f5a5a);
  plane(1.7, 1.7, G(0.9, { map: tex(logoTex()) }), 6, 1.95, -8.152, Math.PI);
  sign("AMBIENT MIX", "VALVES · STAFF ONLY", -9.87, 2.35, -20.6, H, 1.2, 0.34, 0.6); W.gasWheel = node("gasWheel");
  W.power = { eggs: [0, 1, 2].map((i) => meshOfKind(`egg${i}`, "emit")) }; for (const e of W.power.eggs) if (e) e.material = sacMat(W.time);
  W.vatWater = vatWater(8.8, -24.2, 0x1fc8a4, 0.1); W.vatCopy = node("vatCopy");
  sign("FUSES", "", 2.27, 1.85, -25.3, H, 0.4, 0.14, 0.7);
  W.power.screen = screen(["INCUBATION", "POWER: OFF", "BROOD: 0/3"], "#ff6a5a", 0.8, 0.5, 9.818, 1.6, -20.5, -H);
  screen(["SPLICER", "BED: CLEAR"], "#6ad8ff", 0.42, 0.26, 6, 1.22, -30.698, 0).rotation.x = -0.384;
  W.bath = plane(1.42, 0.84, G(1.6, { color: 0x7aff4a }), 8.6, 0.735, -36.2, 0, -H);
  screen(["GENETICS", "MUTAGEN: 71%", "DO NOT TASTE"], "#a0ff6a", 0.7, 0.44, 9.818, 1.6, -33, -H);
  W.terminal = screen(["RECORDS", "SUBJECTS: 40", "OUTPUT: 3.1 MW", "SOLAR: N/A"], "#8ab0ff", 0.6, 0.38, -9.458 + 0.12, 1.26, -43, H);
  screen(["SURGERY", "PATIENT: —", "PULSE: 0"], "#ff6a5a", 0.7, 0.44, 9.818, 1.6, -44.2, -H);
  const dry = symbiont(3, 1.3, true); dry.position.set(3.95, 0.02, -48.0); dry.rotation.y = 0.6; W.scene.add(dry);
  // Joyce's plate, from the Meridian's bedsit, washed and left outside 19 with its foil folded on top
  const dark = tex(cnv(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 6, 32, 32, 32); r.addColorStop(0, "rgba(0,0,0,.75)"); r.addColorStop(0.55, "rgba(0,0,0,.45)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
  plane(0.4, 0.4, B({ map: dark, transparent: true, depthWrite: false }), 1.62, 0.006, -2.2, 0, -H);
  const pl = W.common.find("plate").clone(true); pl.position.set(1.62, 0.008, -2.2); pl.rotation.y = 0.5; W.scene.add(pl);
  liftParts(); for (const x of [-3.6, 3.6]) plane(1.9, 1.9, G(0.9, { map: tex(logoTex()) }), x, 1.8, -64.82);
  sign("LOCKDOWN", "LIFT DRAWS FROM 4 UNITS", 0, 2.72, -52.74, 0, 1.6, 0.42, 1.1, "#b5122c", "#ffffff");
}
function dress2() {
  const H = Math.PI / 2;
  const deep = cnv(1024, 420, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0a3a4a"); gr.addColorStop(1, "#020a10"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(160,240,255,${rnd() * 0.25})`; g.fillRect(rnd() * w, rnd() * h, 1, 1 + rnd() * 3); }
    g.fillStyle = "#01060a"; g.beginPath(); g.ellipse(640, 270, 470, 150, -0.15, 0, 7); g.fill();
    g.fillStyle = "#e8d070"; g.beginPath(); g.arc(300, 236, 26, 0, 7); g.fill(); g.fillStyle = "#000"; g.beginPath(); g.ellipse(300, 236, 7, 22, 0, 0, 7); g.fill();
  });
  W.window = plane(5.4, 2.2, G(1.6, { map: tex(deep), fog: false }), -8.5, 1.5, -5, H); W.window.scale.setScalar(1.25);
  plane(1.4, 1.4, G(0.7, { map: tex(logoTex()) }), -1.87, 1.62, -0.9, H);
  sign("VALE BIOMECHANICS", "GENETICS · FLOOR 2 · BREEDING STOCK ONLY", 1.878, 1.6, -6.3, -H, 2.0, 0.5, 0.5);
  tank("tank2A", -4.4, -7.3); tank("tank2B", 8.0, -8.75); tank("tank2C", -9.1, -31, 1.25); tank("y1", -9.2, -35.4, 1.1, 0x5cc020); tank("y2", -9.2, -37, 1.1, 0x5cc020);
  screen(["BROOD", "READY"], "#ffb36a", 0.6, 0.3, -9.0 + 0.336, 1.02, -19.0, H);
  W.seqRing = node("seqRing"); W.seqScreen = screen(["SEQUENCER", "WRITE: READY", "SIGILS: 3 OF ANY"], "#5cf0d8", 0.9, 0.5, 6, 1.75, -18.165, Math.PI);
  vatWater(8.8, -24.2, 0x1fc8a4); W.vatCopy = node("vatCopy");
  screen(["SPLICER", "BED: CLEAR"], "#6ad8ff", 0.42, 0.26, 6, 1.22, -30.698, 0).rotation.x = -0.384;
  const wb = cnv(768, 480, (g, w, h) => { g.scale(3, 3); w /= 3; h /= 3;
    g.fillStyle = "#f4f6f4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a3aa0"; g.lineWidth = 2; g.font = "bold 13px Arial"; g.fillStyle = "#2a3aa0";
    [["LANTERN × KRILL", 20], ["ANGLER × 17 ?", 50], ["17 × 17 × 17", 80], ["DO NOT CROSS THE ORIGINAL", 110]].forEach(([t, y]) => g.fillText(t, 14, y));
    g.strokeStyle = "#b5122c"; g.beginPath(); g.moveTo(10, 104); g.lineTo(240, 116); g.stroke();
  });
  plane(2.0, 1.25, G(0.55, { map: tex(wb) }), 9.834, 1.6, -35.5, -H);
  screen(["ARCHIVE", "LINES: 40", "STOCK: HADAL", "17: ORIGINAL"], "#8ab0ff", 0.6, 0.38, -9.338, 1.26, -43, H);
  liftParts(); for (const x of [-3.6, 3.6]) plane(1.9, 1.9, G(0.9, { map: tex(logoTex()) }), x, 1.8, -64.82);
  sign("LOCKDOWN", "LIFT TO 40 DRAWS FROM 4 UNITS", 0, 2.72, -52.74, 0, 1.6, 0.42, 1.1, "#b5122c", "#ffffff");
}
function dress40() {
  const H = Math.PI / 2;
  sign("VALE", "EXECUTIVE · FLOOR 40 · BY APPOINTMENT", 1.878, 1.75, -5.6, -H, 1.8, 0.44, 0.5, "#1a0d08", "#d8b060");
  plane(1.4, 1.4, G(0.7, { map: tex(logoTex()) }), -1.845, 1.8, -1.2, H);
  W.city = plane(9, 4.5, G(1.5, { map: tex(cityCanvas(1024)), fog: false }), -10.4, 1.6, -5, H);
  tank("tank40A", -3.4, -7.3, 0.9); tank("tank40B", 9.2, -14.8, 0.9); tank("tank40C", -9.2, -49.0, 0.9);
  for (const [x, z, r] of [[4.2, -9.4, 1], [8.6, -9.4, 1], [4.2, -14.6, 0]]) { const q = r ? -1 : 1; const m = screen(["LOAD 61%", "OWED: ∞", "SUBJ 17: PAID"], "#7aff7a", 0.5, 0.34, x - 0.32 * q, 1.07, z + 0.018 * -q + 0.0 + (r ? -0.0 : 0), r ? Math.PI : 0); m.rotation.order = "YXZ"; m.rotation.x = -0.105; m.position.z += q * 0.03 - q * 0.05; }
  W.meter = screen(["GRID LOAD", "3.1 GW", "SOURCE: HOUSING"], "#6ae0ff", 0.7, 0.5, -9.095, 1.6, -19.4, H);
  W.seqRing = node("seqRing"); vatWater(8.8, -24.2, 0xff8a30); W.vatCopy = node("vatCopy");
  const room = (lit) => cnv(192, 144, (g, w, h) => { g.scale(3, 3); w = 64; h = 48;
    g.fillStyle = "#0a0c10"; g.fillRect(0, 0, w, h); g.fillStyle = "#1a2030"; g.fillRect(4, 30, 56, 16);
    g.fillStyle = "#2a2a34"; g.fillRect(24, 18, 14, 16); g.fillStyle = lit ? "#6aaaff" : "#2a3a50"; g.fillRect(26, 14, 10, 7);
    if (lit) { g.fillStyle = "#8a7060"; g.fillRect(28, 22, 6, 10); }
    g.fillStyle = "rgba(255,255,255,.06)"; for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 1);
  });
  const rooms = [tex(room(true)), tex(room(false))];
  W.screens = [];
  for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) W.screens.push(plane(0.62, 0.46, G(1.3, { map: rooms[rnd() < 0.85 ? 0 : 1] }), -9.746, 0.6 + r * 0.55, -32.0 - k * 0.7, H));
  screen(["SPLICER", "BED: CLEAR"], "#ffcf8a", 0.42, 0.26, 6, 1.22, -30.698, 0).rotation.x = -0.384;
  const sky = plane(24, 6, G(1.5, { map: tex(cityCanvas(2048)), fog: false }), 0, 1.6, -69, 0); sky.renderOrder = -1;
  sign("THE ORIGINAL", "SUBJECT 17 · RETAINED · DO NOT WAKE", 0, 2.72, -52.74, 0, 1.9, 0.44, 0.9, "#1a0d08", "#ffcf7a"); W.liftLamp = null;
}
const meshOfKind = (n, k) => node(n)?.children.find((c) => c.isMesh && c.userData.k === k);

// ---- the Symbiont: a living thing with strands along its back ----
function symbiont(n, scale = 1, dried = false) {
  const g = new THREE.Group(), src = W.common.find("sym"), st = W.common.find("strand");
  const body = src.clone(true); body.position.set(0, 0, 0); g.add(body); const strands = [];
  for (let i = 0; i < n; i++) { const s = st.clone(true); s.position.set((i - (n - 1) / 2) * 0.046, 0.034, 0); g.add(s); strands.push(s); }
  if (dried) g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.onBeforeCompile = () => {}; o.material = new THREE.MeshStandardMaterial({ color: 0x3a3230, roughness: 0.95 }); } });
  g.scale.setScalar(scale); g.userData = { body, strands }; return g;
}

// ---- the units: they were lit where they stand ----
function wireUnit(id, col) {
  const g = node("unit:" + id), sub = (n) => { let r = null; g.traverse((o) => { if (o.name === n) r ||= o; }); return r; };
  g.rotation.order = "YXZ"; g.rotation.set(0, UNIT_FACE[id], 0);
  const r = { g, head: sub("head"), armL: sub("armL"), armR: sub("armR"), face: sub("visor")?.children[0], tip: sub("tip")?.children[0], jars: [], col, dead: false, seated: id === "original", t: Math.random() * 6, room: roomAt(g.position.x, g.position.z) };
  g.traverse((o) => { const m = /^jar(\d+)_(\d+)$/.exec(o.name); if (m && o.children[0]) { o.children[0].material = jarMat(col); r.jars.push({ c: +m[1], r: +m[2], m: o.children[0].material }); } });
  if (r.tip) r.tip.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(3) });
  r.arm0 = [r.armL, r.armR].map((a) => a && a.rotation.clone()); return r;
}

// ---- your arm, and the Symbiont on it ----
function buildArm() {
  const g = W.common.find("arm").clone(true); g.position.set(0, 0, 0); const holder = new THREE.Group(); holder.position.set(0, 0.06, 0); g.add(holder);
  let portLed = null; g.traverse((o) => { if (o.name === "portLed") portLed = o.children[0]; if (o.isMesh) o.frustumCulled = false; }); // (never clone these materials: a clone loses its shader)
  if (portLed) portLed.material = B({ color: 0xff2a3a });
  g.position.set(-0.2, -0.27, -0.36); g.rotation.set(0.16, -0.34, -0.3); W.camera.add(g);
  W.arm = { g, holder, sym: null, n: 0, portLed, rest: { p: [-0.2, -0.27, -0.36], r: [0.16, -0.34, -0.3] }, up: { p: [0, -0.17, -0.36], r: [1.05, 0, 0] } };
}
export function setArm(fitted, n = 3) {
  const a = W.arm; if (!a) return;
  if (!fitted) { if (a.sym) { a.holder.remove(a.sym); a.sym = null; } a.n = 0; return; }
  if (a.sym && a.n === n) return;
  if (a.sym) a.holder.remove(a.sym);
  a.sym = symbiont(n, 0.42); a.sym.position.set(0, -0.012, -0.02); a.n = n; a.holder.add(a.sym);
}
export function raiseArm(up = true, ms = 600) {
  const a = W.arm; if (!a) return Promise.resolve();
  const p0 = a.g.position.toArray(), r0 = [a.g.rotation.x, a.g.rotation.y, a.g.rotation.z], to = up ? (W.camera.aspect < 0.8 && W.focus?.unit ? { p: [0.02, -0.40, -0.40], r: a.up.r } : wideFight() && W.focus?.unit ? { p: [-0.36, -0.42, -0.46], r: [0.8, -0.25, -0.1] } : a.up) : a.rest; // on a phone, just the fingertips: the unit is what you're looking at
  return tween(ms, (k) => { a.g.position.set(lerp(p0[0], to.p[0], k), lerp(p0[1], to.p[1], k), lerp(p0[2], to.p[2], k)); a.g.rotation.set(lerp(r0[0], to.r[0], k), lerp(r0[1], to.r[1], k), lerp(r0[2], to.r[2], k)); });
}

// ---- units and rooms in the world ----
export function setUnit(id, state) {
  const r = W.units[id]; if (!r) return;
  r.dead = state === "dead";
  if (r.dead) {
    if (r.face) r.face.material = B({ color: 0x0a0203 }); if (r.tip) r.tip.material.color.set(0x111111);
    for (const j of r.jars) { j.m.uniforms.uK.value = 0; j.m.uniforms.uC.value.set(0x000000); }
    if (!r.seated) r.g.rotation.x = 0.1; if (r.head) { r.head.rotation.set(0.62, 0.2, 0.12); } r.armL && (r.armL.rotation.x += 0.3); r.armR && (r.armR.rotation.x += 0.16);
  }
}
export function setUnitChest(id, cols) { const r = W.units[id]; if (!r || r.dead) return; for (const j of r.jars) { const c = cols[j.c]?.[j.r]; j.m.uniforms.uK.value = c ? (j.r === 1 ? 2.1 : 0.9) : 0.05; if (c) { const q = new THREE.Color(c); j.m.uniforms.uC.value.setRGB(q.r ** 1.5, q.g ** 1.5, q.b ** 1.5); } } }
export function setLift(on) { if (W.liftLamp) W.liftLamp.material.color.set(on ? 0x40ff80 : 0x55080e).multiplyScalar(on ? 3 : 1); }
export function openLift() { if (!W.liftDoorL) return Promise.resolve(); return tween(1400, (k) => { W.liftDoorL.position.x = -0.4 - 0.75 * k; W.liftDoorR.position.x = 0.4 + 0.75 * k; }); }
export function setPower(on) {
  const p = W.power; if (!p) return;
  if (on) W.rooms.incub.tint.set(1, 1, 1); else W.rooms.incub.tint.set(0.13, 0.2, 0.34);
  for (const e of p.eggs) if (e) e.material.uniforms.uK.value = on ? 1 : 0.07;
  W.vatWater.material.uniforms.uK.value = on ? 1 : 0.1;
  p.screen.material.map = tex(screenTex(on ? ["INCUBATION", "POWER: ON", "BROOD TANKS READY"] : ["INCUBATION", "POWER: OFF", "BROOD: 0/3"], on ? "#7fd6c4" : "#ff6a5a")); p.screen.material.needsUpdate = true;
  W.powered = on;
}
export function setCradle(empty) { if (W.cradleSym) W.cradleSym.visible = !empty; if (W.cradleScreen) { W.cradleScreen.material.map = tex(screenTex(empty ? ["SYMBIONT MK-0", "STATUS: BONDED", "SUBJECT: 17"] : ["SYMBIONT MK-0", "STATUS: GROWN", "AWAITING PORT", "SUBJECT: 17"], empty ? "#ff6a5a" : "#7fd6c4")); W.cradleScreen.material.needsUpdate = true; } }

// ---- the loop ----
export async function initWorld(host, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  const mobile = matchMedia("(pointer: coarse)").matches;
  W.prMax = Math.min(mobile ? 1.75 : 2, window.devicePixelRatio || 1); W.pr = mobile ? Math.min(1.35, W.prMax) : W.prMax;
  renderer.setPixelRatio(W.pr);
  renderer.outputEncoding = THREE.sRGBEncoding;
  W.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; // only a fight's lamp casts any
  W.post = makePost(renderer);
  const cv = renderer.domElement; cv.className = "world"; host.appendChild(cv);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, 1, 0.03, 80);
  scene.add(camera);
  Object.assign(W, { renderer, scene, camera, cv, host, onUse: opts.onUse, label: opts.label, solids: [] });
  if (opts.pos) Object.assign(W, opts.pos);
  setLayout(opts.floor || 1);
  scene.background = new THREE.Color(0x020304); scene.fog = new THREE.FogExp2(W.floor === 40 ? 0x0a0604 : W.floor === 2 ? 0x040a0a : 0x05070a, 0.028);
  await loadFloor(W.floor, opts.onStep || (() => {}));
  for (const id of Object.keys(UNIT_FACE)) { const r = wireUnit(id, opts.unitCol?.[id] || "#ff3b4c"); r.boss = BOSSES.has(id); W.units[id] = r; }
  buildArm();
  resize(); addEventListener("resize", resize);
  bindInput();
  let last = performance.now();
  const loop = (now) => {
    W.raf = requestAnimationFrame(loop);
    adapt(now);   // before anything's drawn: changing size wipes the picture
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const t of tweens) { const k = Math.min(1, (now - t.start) / t.ms); t.fn(t.ez(k), k); if (k >= 1) { tweens.delete(t); t.res(); } }
    if (!W.focus) step(dt);
    animate(now / 1000, dt); tickStage(now / 1000, dt);
    applyCamera();
    updatePrompt();
    W.post.render(scene, camera, now / 1000);
  };
  W.raf = requestAnimationFrame(loop);
  return W;
}
function resize() {
  const w = W.host.clientWidth || innerWidth, h = W.host.clientHeight || innerHeight;
  W.renderer.setSize(w, h); const db = W.renderer.getDrawingBufferSize(new THREE.Vector2()); W.post?.setSize(db.x, db.y); W.camera.aspect = w / h; W.camera.fov = w / h < 0.8 ? 78 : 68; W.camera.updateProjectionMatrix();
  // keep the arm in the bottom-left of the view, whatever the screen's shape
  if (W.arm) {
    const hw = Math.tan((W.camera.fov * Math.PI) / 360) * 0.42 * W.camera.aspect;
    const tall = w / h < 0.8;
    W.arm.rest.p = [-Math.min(0.24, hw * 0.66), tall ? -0.3 : -0.27, -0.42];
    W.arm.g.scale.setScalar(tall ? 0.62 : 1);
    if (!W.focus) W.arm.g.position.set(...W.arm.rest.p);
  }
}
// keep it smooth: if frames are slow, render fewer pixels; if there's room, more
let aT = 0, aN = 0, aLast = 0;
function adapt(now) {
  if (aLast) { aT += now - aLast; aN++; } aLast = now;
  if (aT < 2000) return;
  const ms = aT / aN; aT = 0; aN = 0;
  let pr = W.pr;
  if (ms > 24 && pr > (W.prMin || 0.7)) pr = Math.max(W.prMin || 0.7, pr - 0.2);
  else if (ms < 15 && pr < W.prMax) pr = Math.min(W.prMax, pr + 0.1);
  if (ms > 45 && pr <= 0.7 && !W.prMin) W.post.on = false;
  if (pr !== W.pr) { W.pr = pr; W.renderer.setPixelRatio(pr); resize(); }
}
// the light in each room, roughly: what falls on your arm
const LIGHT = { 1: { decon: [0.5, 1.05, 0.62], incub: [1.15, 0.8, 0.45], contain: [0.45, 0.95, 0.9], genetics: [0.85, 1.05, 0.75], records: [0.7, 0.82, 1.05], surgery: [1.1, 1.0, 0.88], lobby: [1.0, 0.36, 0.36], fitting: [1.0, 0.95, 0.88] },
  2: { fitting: [0.4, 0.9, 1.05], reception: [0.8, 1.0, 1.15], decon: [1.1, 0.72, 0.36], incub: [0.6, 1.05, 0.95], contain: [0.75, 1.05, 0.5], lobby: [0.4, 1.0, 0.7] },
  40: { cor0: [1, 0.82, 0.6], cor1: [1, 0.82, 0.6], cor2: [1, 0.82, 0.6], fitting: [0.9, 0.75, 0.7], reception: [1, 0.85, 0.6], decon: [0.5, 0.85, 1.05], contain: [0.5, 0.55, 1.0], genetics: [0.85, 1.05, 0.7], records: [1.05, 0.75, 0.45], lobby: [0.55, 0.6, 0.95] } };
let shotAt = 0;
function lights(t, dt) {
  const here = roomAt(W.x, W.z); W.here = here;
  // photograph rooms for their reflections: this one first, then the rest, a few frames apart
  if (W.frame > 1 && W.frame - shotAt > 2 && !stage.on && !stage.cut) {
    const k = !W.rooms[here].shot ? here : Object.keys(W.rooms).find((q) => !W.rooms[q].shot);
    if (k) { shotAt = W.frame; shootRoom(W.renderer, W.scene, W.rooms[k], [W.arm.g, ...W.hazes]); }
  }
  const h = W.handRoom.hand, r = W.rooms[here];
  if (r.shot && h.env !== r.env) { h.env = r.env; for (const m of h.mats) m.envMap = r.env; }
  const c = LIGHT[W.floor]?.[here] || [0.8, 0.88, 0.95], k = Math.min(1, dt * 5), dim = W.rooms[here].tint; h.tint.lerp(tmpV.set(c[0] * Math.max(0.3, dim.x), c[1] * Math.max(0.3, dim.y), c[2] * Math.max(0.3, dim.z)), W.frame < 3 ? 1 : k);
  // tubes that stutter, and the red lamp turning
  if (W.floor === 40) return;
  const a = Math.max(0, Math.sin(t * 1.6)), b = Math.max(0, Math.sin(t * 1.6 + 2));
  if (t > nextDip) { dip = 0.25 + Math.random() * 0.4; dipEnd = t + 0.04 + Math.random() * 0.09; nextDip = dipEnd + (Math.random() < 0.6 ? 0.06 : 2 + Math.random() * 6); }
  const f = t < dipEnd ? dip : 1;
  W.rooms.cor1.tint.set(f * (1 + a * 0.35), f, f); W.rooms.cor2.tint.set(1 + b * 0.35, 1, 1);
}
let nextDip = 3, dip = 1, dipEnd = 0; const tmpV = new THREE.Vector3();
function animate(t, dt) {
  for (const r of Object.values(W.units)) {
    if (r.dead || (stage.on && r === stage.unit)) continue;
    r.t += dt;
    if (r.head) { r.head.rotation.y = Math.sin(r.t * 0.6) * 0.26; r.head.rotation.x = Math.sin(r.t * 0.43) * 0.05; r.headY ??= r.head.position.y; r.head.position.y = r.headY + Math.sin(r.t * 2) * 0.004; }
    if (!r.seated) for (const [i, a] of [r.armL, r.armR].entries()) if (a) a.rotation.x = r.arm0[i].x + Math.sin(r.t * 0.9 + i * 2) * 0.025;
  }
  for (const tk of Object.values(W.tanks)) { tk.t += dt; tk.spec.position.y = 1.25 + Math.sin(tk.t * 0.8) * 0.06; tk.spec.rotation.y = Math.sin(tk.t * 0.3) * 0.6; }
  W.time.value = t % 1000; W.frame = (W.frame || 0) + 1; lights(t, dt);
  // the Symbiont breathes
  const sy = W.arm?.sym;
  if (sy) { const k = 1 + Math.sin(t * 2.4) * 0.05; sy.userData.body.scale.set(k, k, 1); sy.userData.strands.forEach((s, i) => (s.position.y = 0.034 + Math.sin(t * 3 + i) * 0.004)); }
  if (W.cradleSym && W.cradleSym.visible) { const k = 1 + Math.sin(t * 1.6) * 0.06; W.cradleSym.userData.body.scale.set(k, k, 1); }
  if (W.arm?.portLed) W.arm.portLed.material.color.setScalar(0.5 + Math.max(0, Math.sin(t * 2.4)) * 0.5).multiply(new THREE.Color(1, 0.16, 0.22));
  if (W.vatCopy) { W.vatCopy.position.y = 1.0 + Math.sin(t * 0.7) * 0.05; W.vatCopy.rotation.y = Math.sin(t * 0.2) * 0.4; }
  if (W.bath) W.bath.material.color.setRGB(0.4 + Math.sin(t * 2) * 0.08, 1, 0.3);
  if (W.seqRing) W.seqRing.rotation.y = t * 0.8;
  for (const [i, b] of (W.blink || []).entries()) b.material.color.setHex(Math.sin(t * 3 + i * 1.7) > 0.2 ? 0xff3040 : 0x401010);
  if (W.screens && Math.random() < 0.05) { const sc = W.screens[Math.floor(Math.random() * W.screens.length)]; sc.material.color.setScalar(0.4 + Math.random() * 0.6); }
}
const wideFight = () => W.host.clientWidth >= 820 && W.camera.aspect > 1.15; // matches the wide fight in vale.css
function applyCamera() {
  const c = W.camera; if (!W.busy) W.glance = false;
  // in a fight the reels cover the bottom half, so the unit stands in the top half
  const up = W.lift = lerp(W.lift || 0, stage.on ? stage.lift : W.focus?.unit ? 0.2 : W.camera.aspect < 0.8 ? ( W.glance && W.busy ? 0.24 : 0) : 0, 0.08), sz = W.host;
  // on a wide screen the reels are on the right, so the unit stands on the left
  const side = W.side = lerp(W.side || 0, 0, 0.08);
  if (up > 0.002 || side > 0.002) c.setViewOffset(sz.clientWidth, sz.clientHeight, sz.clientWidth * side, sz.clientHeight * up, sz.clientWidth, sz.clientHeight); else if (c.view) c.clearViewOffset();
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
  el.hidden = false; el.textContent = "\uE004 " + W.label(p.id);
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
  W.focus = { unit: !!p.unit, boss: !!W.units[id]?.boss, pos: from.clone(), yaw: y0, pitch: p0, back: { x: W.x, z: W.z, yaw: W.yaw, pitch: W.pitch } };
  W.keys.clear(); W.stick = null; if (W.stickEl) W.stickEl.hidden = true;
  await tween(ms, (k) => { W.focus.pos.lerpVectors(from, to, k); W.focus.yaw = lerp(y0, yaw1, k); W.focus.pitch = lerp(p0, p1, k); });
}
// turning to a machine as you use it, so it's what you see above its panel
export function glance(id, ms = 450) {
  const p = POIS.find((q) => q.id === id); if (!p || W.focus) return;
  const y0 = W.yaw, p0 = W.pitch, d = ((Math.atan2(W.x - p.at[0], W.z - p.at[1]) - y0 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  W.glance = true; return tween(ms, (k) => { if (!W.focus) { W.yaw = y0 + d * k; W.pitch = lerp(p0, -0.3, k); } });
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
