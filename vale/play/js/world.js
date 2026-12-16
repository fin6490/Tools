// world.js — Meridian Road in 3D: first person, from the bedsit's front door
// down to the foot of the tower. The street, the neon, the rain, the cables
// that run from every building to the tower, the robots, Dex, and the machine
// on your arm. Walk with WASD / the arrows / the stick on the left of a phone;
// drag to look; E, Space, ✋ or a tap to use what the prompt names.
/* global THREE */

export const W = { pois: [], robots: {}, solids: [], busy: 0, keys: new Set(), yaw: 0, pitch: 0, x: -5.4, z: -0.6, walk: 0 };
const tweens = new Set();
export function tween(ms, fn, ez = (t) => 1 - Math.pow(1 - t, 3)) {
  return new Promise((res) => tweens.add({ start: performance.now(), ms, fn, ez, res }));
}
const lerp = (a, b, k) => a + (b - a) * k;
const EYE = 1.62;

// ---- places on the street ----
// at: where it is; r: how near you need to be; id: what main.js hears.
export const POIS = [
  { id: "bedsit", at: [-7, 0.2], r: 1.8 },
  { id: "tally", at: [-5.0, -5.0], r: 2.6, robot: 1 },
  { id: "bookies", at: [-7, -8.5], r: 1.8 },
  { id: "pusher", at: [5.0, -10.0], r: 2.6, robot: 1 },
  { id: "plugged", at: [7, -14.5], r: 2.0 },
  { id: "laund", at: [-7, -18.5], r: 2.0 },
  { id: "fence", at: [6.0, -24.5], r: 2.2 },
  { id: "body", at: [-3.2, -28.5], r: 1.8 },
  { id: "dex", at: [-9.4, -34], r: 2.6 },
  { id: "gas", at: [6.2, -40.5], r: 2.0 },
  { id: "billboard", at: [-6.6, -44], r: 2.2 },
  { id: "loader", at: [-5.0, -51], r: 2.6, robot: 1 },
  { id: "warden", at: [0, -61.2], r: 2.8, robot: 1 },
  { id: "arrears", at: [0, -73.5], r: 3.0, robot: 1 },
  { id: "lift", at: [0, -78.6], r: 2.2 },
];
const ROBOT_FACE = { tally: Math.PI / 2, pusher: -Math.PI / 2, loader: Math.PI / 2, warden: 0, arrears: 0 };

// ---- textures, drawn on canvases ----
function cnv(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); draw(g, w, h); return c; }
function tex(c, rep) { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.NearestFilter; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function facadeTex(base, lit) {
  return cnv(128, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.25})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 1 + rnd() * 2); }
    for (let y = 8; y < h - 20; y += 32) for (let x = 10; x < w - 20; x += 30) {
      const on = rnd() < lit;
      g.fillStyle = on ? (rnd() < 0.7 ? "#e8a050" : "#7fd0e0") : "#0b0a10"; g.fillRect(x, y, 16, 22);
      if (on) { g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x, y + 11, 16, 2); }
      g.fillStyle = "#00000088"; g.fillRect(x - 1, y + 22, 18, 3);
    }
  });
}
function signTex(text, col, sub = "", w = 512, h = 128) {
  return cnv(w, h, (g) => {
    g.fillStyle = "#07060a"; g.fillRect(0, 0, w, h);
    g.strokeStyle = col; g.lineWidth = 4; g.shadowColor = col; g.shadowBlur = 16; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = col; g.font = `bold ${sub ? 54 : 64}px monospace`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, w / 2, sub ? h * 0.42 : h / 2);
    if (sub) { g.font = "bold 24px monospace"; g.shadowBlur = 6; g.fillText(sub, w / 2, h * 0.8); }
  });
}
function roadTex() {
  return cnv(256, 256, (g, w, h) => {
    g.fillStyle = "#16141a"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { const v = 18 + rnd() * 22; g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
    g.fillStyle = "#c8b060"; g.fillRect(w / 2 - 3, 0, 6, h * 0.45);
    g.fillStyle = "#26303a55"; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 30, 8 + rnd() * 12, 0, 0, 7); g.fill(); }
  });
}
function paveTex() {
  return cnv(128, 128, (g, w, h) => {
    g.fillStyle = "#2a2730"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#16141a"; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); }
    for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.3})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  });
}
function faceTex(col, mood = "on") {
  return cnv(64, 48, (g, w, h) => {
    g.fillStyle = "#050608"; g.fillRect(0, 0, w, h);
    if (mood === "off") { g.fillStyle = "#111"; g.fillRect(4, 4, w - 8, h - 8); return; }
    g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 8;
    g.fillRect(14, 16, 10, 8); g.fillRect(40, 16, 10, 8);
    g.fillRect(18, 34, 28, 3);
    g.fillStyle = "rgba(255,255,255,.06)"; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  });
}
export function reelTex(cols, lit = true) {
  // the face of a machine: its reels as little coloured cards
  const n = cols.length;
  return cnv(32 * n + 8, 104, (g, w, h) => {
    g.fillStyle = "#08070b"; g.fillRect(0, 0, w, h);
    cols.forEach((col, c) => col.forEach((m, r) => {
      g.fillStyle = lit ? m : "#222"; g.globalAlpha = r === 1 ? 1 : 0.55;
      g.fillRect(6 + c * 32, 6 + r * 32, 26, 28);
    }));
    g.globalAlpha = 1; g.strokeStyle = lit ? "#ff3b5c" : "#333"; g.lineWidth = 2; g.strokeRect(2, 37, w - 4, 32);
  });
}

// ---- building it ----
const mats = {};
function lam(o) { return new THREE.MeshLambertMaterial(o); }
function basic(o) { return new THREE.MeshBasicMaterial(o); }
function box(w, h, d, m, x, y, z, ry = 0) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; W.scene.add(o); return o; }
function plane(w, h, m, x, y, z, ry = 0, rx = 0) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); W.scene.add(o); return o; }
function solid(x0, z0, x1, z1) { W.solids.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]); }

function sign(text, col, sub, x, y, z, ry, w = 3.4, h = 0.85) {
  const m = basic({ map: tex(signTex(text, col, sub)), toneMapped: false });
  const p = plane(w, h, m, x, y, z, ry);
  return p;
}
function light(col, x, y, z, i = 1.2, d = 12) { const l = new THREE.PointLight(col, i, d, 2); l.position.set(x, y, z); W.scene.add(l); return l; }

function buildStreet() {
  const S = W.scene;
  S.background = new THREE.Color(0x0a0710);
  S.fog = new THREE.FogExp2(0x120a16, 0.032);
  S.add(new THREE.HemisphereLight(0x6a4a7a, 0x120a08, 0.55));
  S.add(new THREE.AmbientLight(0x2a2030, 0.5));
  // road and pavements
  const road = lam({ map: tex(roadTex(), [1, 22]) });
  plane(8, 92, road, 0, 0, -38, 0, -Math.PI / 2);
  const pave = lam({ map: tex(paveTex(), [2, 46]) });
  plane(3.2, 92, pave, -5.6, 0.06, -38, 0, -Math.PI / 2); plane(3.2, 92, pave, 5.6, 0.06, -38, 0, -Math.PI / 2);
  const kerb = lam({ color: 0x4a4650 });
  box(0.18, 0.12, 92, kerb, -4.05, 0.06, -38); box(0.18, 0.12, 92, kerb, 4.05, 0.06, -38);
  // the buildings: a row each side, broken by the alley to Dex's
  const fac = [facadeTex("#3a2a2a", 0.25), facadeTex("#2c2a36", 0.2), facadeTex("#3a3228", 0.3)].map((c) => tex(c));
  const rowL = [[2, -6, 12], [-6, -14, 9], [-14, -23, 14], [-23, -32, 10], [-36, -46, 16], [-46, -56, 11], [-56, -64, 13]];
  const rowR = [[2, -6, 10], [-6, -17, 13], [-17, -28, 9], [-28, -37, 15], [-37, -46, 10], [-46, -55, 12], [-55, -64, 14]];
  rowL.forEach(([z0, z1, h], i) => { const t = fac[i % 3].clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.abs(z0 - z1) / 4, h / 8); const m = lam({ map: t }); box(6, h, Math.abs(z0 - z1) - 0.1, m, -10, h / 2, (z0 + z1) / 2); });
  rowR.forEach(([z0, z1, h], i) => { const t = fac[(i + 1) % 3].clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.abs(z0 - z1) / 4, h / 8); const m = lam({ map: t }); box(6, h, Math.abs(z0 - z1) - 0.1, m, 10, h / 2, (z0 + z1) / 2); });
  solid(-13, -64, -7, 3); solid(7, -64, 13, 3);
  // the alley: Dex's lock-up, shutter up, a bench lit by a work lamp
  W.solids = W.solids.filter((s) => !(s[0] === -13));
  solid(-13, -32, -7, 3); solid(-13, -64, -7, -36); solid(-13, -36, -11.4, -32);
  const brick = lam({ color: 0x2a1c1a });
  box(4.4, 3.2, 0.2, brick, -9.2, 1.6, -31.9); box(4.4, 3.2, 0.2, brick, -9.2, 1.6, -36.1); box(0.2, 3.2, 4.2, brick, -11.5, 1.6, -34);
  box(4.4, 0.2, 4.4, brick, -9.2, 3.2, -34);
  const bench = box(0.8, 0.9, 2.0, lam({ color: 0x4a3a2a }), -10.9, 0.45, -34);
  box(0.6, 0.05, 1.4, lam({ color: 0x8a7a6a }), -10.9, 0.93, -34);
  W.dexLamp = light(0xffc070, -10.2, 2.5, -34, 1.6, 7);
  sign("DEX", "#ffb040", "REPAIRS · NO QUESTIONS", -7.0, 3.6, -34, Math.PI / 2, 2.6, 0.7);
  // the shops: signs, lit windows, the doors
  const glass = (col) => basic({ color: col, transparent: true, opacity: 0.35 });
  const front = (x, z, ry, name, col, sub) => {
    sign(name, col, sub, x + (ry > 0 ? 0.05 : -0.05), 3.4, z, ry);
    plane(3.4, 2.2, glass(col), x + (ry > 0 ? 0.04 : -0.04), 1.3, z, ry);
    light(col, x + (ry > 0 ? 1.2 : -1.2), 2.6, z, 1.0, 9);
  };
  front(-7, -1.5, Math.PI / 2, "", "#ffe0a0", "");
  front(-7, -8.5, Math.PI / 2, "SURE THING", "#f0c04a", "TURF ACCOUNTANTS");
  front(7, -11.5, -Math.PI / 2, "GOLDEN MILE", "#ff9a3c", "AMUSEMENTS");
  front(-7, -18.5, Math.PI / 2, "SPIN CYCLE", "#3fc6d0", "LAUNDERETTE · OPEN 24 HRS");
  front(-7, -50, Math.PI / 2, "DEPOT 9", "#e9dfcf", "VALE LOGISTICS");
  // the bedsit's front door, next to the bookies
  box(0.12, 2.1, 1.0, lam({ color: 0x3a1410 }), -6.98, 1.05, 0.2);
  plane(0.9, 0.18, basic({ map: tex(signTex("17", "#ffe0a0", "", 128, 48)) }), -6.9, 2.35, 0.2, Math.PI / 2);
  // the plugged-in: people slumped at the arcade's machines, a cable from each forearm
  const flesh = lam({ color: 0x9a7a6a }), coat = lam({ color: 0x2a2a32 }), cab = lam({ color: 0x1a1420 }), cable = lam({ color: 0x111111 });
  for (let i = 0; i < 3; i++) {
    const z = -13.2 - i * 1.1;
    box(0.5, 1.5, 0.7, cab, 7.6, 0.75, z);
    plane(0.4, 0.3, basic({ color: [0xff9a3c, 0x3fc6d0, 0xb58cff][i] }), 7.34, 1.2, z, -Math.PI / 2);
    const p = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.26), coat); torso.position.set(0, 0.85, 0); torso.rotation.x = 0.4; p.add(torso);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.22), flesh); head.position.set(0, 1.2, 0.12); head.rotation.x = 0.7; p.add(head);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.5), coat); legs.position.set(0, 0.35, -0.1); p.add(legs);
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9), cable); cb.position.set(0.15, 0.95, 0.35); cb.rotation.x = 1.2; p.add(cb);
    p.position.set(6.9, 0, z); p.rotation.y = Math.PI / 2; S.add(p);
  }
  solid(6.6, -16, 8, -12.6);
  // the fence: a vending kiosk that sells things it shouldn't
  box(1.2, 2.4, 1.6, lam({ color: 0x1c2a2a }), 6.6, 1.2, -24.5);
  sign("SWAP", "#4af0a0", "VENDING · NO REFUNDS", 5.98, 1.75, -24.5, -Math.PI / 2, 1.5, 0.55);
  plane(1.2, 0.9, basic({ color: 0x1a4a3a }), 5.98, 0.95, -24.5, -Math.PI / 2);
  light(0x4af0a0, 5.0, 2.2, -24.5, 1.0, 7);
  solid(6.0, -25.3, 7.2, -23.7);
  // the gas main: a brick hut, door kicked in, a hiss
  box(1.8, 2.4, 2.2, lam({ color: 0x3a2420 }), 6.7, 1.2, -40.5);
  box(0.06, 1.9, 0.9, lam({ color: 0x1a0d0a }), 5.78, 0.95, -40.5);
  plane(1.2, 0.3, basic({ map: tex(signTex("VALE UTILITIES", "#c8ff8a", "", 512, 96)) }), 5.77, 2.1, -40.5, -Math.PI / 2);
  light(0x8aff6a, 5.2, 1.2, -40.5, 0.6, 5);
  solid(5.8, -41.6, 7.6, -39.4);
  // a body in the gutter: someone's port, sparking
  const dead = new THREE.Group();
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.6), coat); t1.position.y = 0.11; dead.add(t1);
  const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.7), coat); l1.position.set(0, 0.09, -0.6); dead.add(l1);
  const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.24), flesh); h1.position.set(0, 0.1, 0.45); dead.add(h1);
  const a1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.5), flesh); a1.position.set(0.35, 0.06, 0.1); a1.rotation.y = 0.6; dead.add(a1);
  W.spark = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), basic({ color: 0x9adfff })); W.spark.position.set(0.48, 0.1, -0.08); dead.add(W.spark);
  dead.position.set(-3.4, 0.02, -28.5); dead.rotation.y = 2.4; S.add(dead);
  // a billboard on the wall
  sign("EVERY PULL POWERS THE CITY", "#ff3b5c", "VALE ENERGY · THANK YOU FOR YOUR CONTRIBUTION", -6.95, 4.2, -44, Math.PI / 2, 7, 1.4);
  // street lamps, sodium orange
  const pole = lam({ color: 0x222228 });
  for (const [x, z] of [[-4.4, -3], [4.4, -16], [-4.4, -27], [4.4, -38], [-4.4, -47], [4.4, -58]]) {
    box(0.12, 5, 0.12, pole, x, 2.5, z);
    box(0.9, 0.1, 0.25, pole, x + (x < 0 ? 0.4 : -0.4), 5, z);
    plane(0.5, 0.2, basic({ color: 0xffb060 }), x + (x < 0 ? 0.6 : -0.6), 4.93, z, 0, Math.PI / 2);
    light(0xff9a40, x + (x < 0 ? 0.6 : -0.6), 4.6, z, 1.3, 13);
  }
  // the cables: from every building, over the road, to the tower
  const cm = lam({ color: 0x0c0c10 });
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1, z0 = -4 - i * 6.5, y0 = 8 + (i % 3) * 2;
    const a = new THREE.Vector3(side * 7, y0, z0), b = new THREE.Vector3(side * 1.5, 28 + i, -86);
    const mid = a.clone().lerp(b, 0.5); mid.y -= 3;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.06, 4), cm); S.add(m);
  }
  // the checkpoint: a barrier across the road, WARDEN in the gap
  W.barrier = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(6, 0.14, 0.14), lam({ color: 0xc03030 })); bar.position.set(3, 0, 0); W.barrier.add(bar);
  W.barrier.position.set(-3.2, 1.0, -62); S.add(W.barrier);
  box(0.4, 1.2, 0.4, pole, -3.4, 0.6, -62);
  box(0.4, 1.2, 0.4, pole, 6.0, 0.6, -62); box(0.4, 1.2, 0.4, pole, -6.0, 0.6, -62);
  // the tower: a wall of dark glass that goes up into the smog, lit red
  const tw = cnv(128, 512, (g, w, h) => { g.fillStyle = "#08080e"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const r = rnd(); g.fillStyle = r < 0.04 ? "#ff3b5c" : r < 0.12 ? "#3a2a4a" : "#0e0e18"; g.fillRect(x + 1, y + 1, 5, 5); } });
  const tt = tex(tw); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(3, 6);
  box(30, 160, 10, lam({ map: tt, emissive: 0x220010, emissiveMap: tt }), 0, 80, -86);
  solid(-15, -90, 15, -80.6);
  sign("VALE", "#ff3b5c", "", 0, 9, -80.9, 0, 8, 2);
  // the lobby: glass doors and, behind them, the lift
  plane(8, 4, glass(0xff3b5c), 0, 2, -80.5);
  W.liftDoor = box(1.6, 2.6, 0.1, lam({ color: 0x40404a }), 0, 1.3, -80.4);
  W.liftLamp = plane(0.5, 0.18, basic({ color: 0x330a10 }), 0, 2.9, -80.3);
  light(0xff3b5c, 0, 4, -76, 1.4, 14);
  // rain
  const N = 900, pos = new Float32Array(N * 6);
  W.rain = { N, pos, geo: new THREE.BufferGeometry() };
  for (let i = 0; i < N; i++) resetDrop(i, true);
  W.rain.geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  S.add(new THREE.LineSegments(W.rain.geo, new THREE.LineBasicMaterial({ color: 0x8a90b8, transparent: true, opacity: 0.35 })));
}
function resetDrop(i, any) {
  const p = W.rain.pos, x = W.x + (Math.random() - 0.5) * 24, z = W.z + (Math.random() - 0.5) * 24, y = any ? Math.random() * 12 : 12;
  p.set([x, y, z, x + 0.03, y - 0.4, z], i * 6);
}

// ---- people and robots ----
function robot(id, col, boss) {
  const g = new THREE.Group();
  const s = boss ? 1.35 : 1;
  const metal = lam({ color: 0x3a3a44 }), dark = lam({ color: 0x18181e });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(new THREE.BoxGeometry(0.22, 0.9, 0.24), dark, -0.2, 0.45, 0); add(new THREE.BoxGeometry(0.22, 0.9, 0.24), dark, 0.2, 0.45, 0);
  const torso = add(new THREE.BoxGeometry(0.8, 0.85, 0.45), metal, 0, 1.32, 0);
  const chest = add(new THREE.PlaneGeometry(0.56, 0.36), basic({ map: tex(reelTex([[col, col, col], [col, col, col], [col, col, col]])), toneMapped: false }), 0, 1.38, 0.231);
  const armL = add(new THREE.BoxGeometry(0.16, 0.8, 0.18), dark, -0.52, 1.25, 0); armL.rotation.z = 0.12;
  const armR = add(new THREE.BoxGeometry(0.16, 0.8, 0.18), dark, 0.52, 1.25, 0); armR.rotation.z = -0.12;
  const head = new THREE.Group(); head.position.set(0, 1.95, 0); g.add(head);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.42), metal); head.add(hb);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), basic({ map: tex(faceTex(col)), toneMapped: false })); face.position.z = 0.215; head.add(face);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3), dark); ant.position.set(0.15, 0.32, 0); head.add(ant);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), basic({ color: col })); tip.position.set(0.15, 0.48, 0); head.add(tip);
  // the cable out of its back, up to the wires
  const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4), lam({ color: 0x0c0c10 })); cb.position.set(0, 2.9, -0.35); cb.rotation.x = -0.35; g.add(cb);
  const glow = new THREE.PointLight(new THREE.Color(col), 0.9, 4, 2); glow.position.set(0, 1.4, 0.6); g.add(glow);
  g.scale.setScalar(s);
  W.scene.add(g);
  return { g, head, face, chest, tip, glow, armL, armR, col, dead: false, t: Math.random() * 6 };
}
function human(coatCol, skin = 0xb08870) {
  const g = new THREE.Group();
  const coat = lam({ color: coatCol }), flesh = lam({ color: skin }), dark = lam({ color: 0x1a1a1e });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(new THREE.BoxGeometry(0.18, 0.85, 0.2), dark, -0.12, 0.42, 0); add(new THREE.BoxGeometry(0.18, 0.85, 0.2), dark, 0.12, 0.42, 0);
  add(new THREE.BoxGeometry(0.52, 0.72, 0.3), coat, 0, 1.2, 0);
  const head = add(new THREE.BoxGeometry(0.24, 0.28, 0.26), flesh, 0, 1.72, 0);
  add(new THREE.BoxGeometry(0.26, 0.08, 0.06), lam({ color: 0x40c0ff }), 0, 1.76, 0.13); // goggles
  add(new THREE.BoxGeometry(0.14, 0.62, 0.16), coat, -0.35, 1.15, 0.05).rotation.x = -0.5;
  const arm = add(new THREE.BoxGeometry(0.14, 0.62, 0.16), coat, 0.35, 1.15, 0.05); arm.rotation.x = -0.9;
  add(new THREE.BoxGeometry(0.1, 0.1, 0.1), lam({ color: 0x7a7a88 }), 0.35, 0.95, 0.32); // a chrome hand
  W.scene.add(g);
  return { g, head, arm };
}

// ---- the arm, and the machine on it ----
function buildArm() {
  const g = new THREE.Group();
  const skin = lam({ color: 0xa88470 }), chrome = lam({ color: 0x9aa0aa, emissive: 0x111118 });
  const fore = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.5), skin); fore.position.set(0, 0, 0); g.add(fore);
  const port = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.09), chrome); port.position.set(0, 0.046, 0.02); g.add(port);
  const portLed = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.012), basic({ color: 0x40c0ff })); portLed.position.set(0, 0.054, -0.01); g.add(portLed);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.12), skin); hand.position.set(0, -0.005, -0.3); g.add(hand);
  const mach = new THREE.Group(); mach.position.set(0, 0.075, 0.03); mach.rotation.x = -0.25; g.add(mach);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.26), lam({ color: 0x23202c })); mach.add(body);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.16), basic({ color: 0xffffff, toneMapped: false })); screen.rotation.x = -Math.PI / 2; screen.position.y = 0.026; mach.add(screen);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.02, 0.02), basic({ color: 0xff3b5c })); rim.position.set(0, 0.03, 0.125); mach.add(rim);
  mach.visible = false;
  g.position.set(-0.24, -0.27, -0.42); g.rotation.set(0.62, 0.42, 0.18);
  W.camera.add(g);
  W.arm = { g, mach, screen, portLed, rest: { p: [-0.24, -0.27, -0.42], r: [0.62, 0.42, 0.18] }, up: { p: [0, -0.17, -0.36], r: [1.05, 0, 0] } };
}
export function setArm(fitted, cols) {
  if (!W.arm) return;
  W.arm.mach.visible = !!fitted;
  if (fitted && cols) {
    const t = tex(reelTex(cols)); t.magFilter = THREE.NearestFilter;
    W.arm.screen.material.map?.dispose(); W.arm.screen.material.map = t; W.arm.screen.material.needsUpdate = true;
    W.arm.screen.scale.set(Math.min(1, cols.length / 3.4) * 1.1, 1, 1);
  }
}
export function raiseArm(up = true, ms = 600) {
  const a = W.arm; if (!a) return Promise.resolve();
  const p0 = a.g.position.toArray(), r0 = [a.g.rotation.x, a.g.rotation.y, a.g.rotation.z], to = up ? a.up : a.rest;
  return tween(ms, (k) => { a.g.position.set(lerp(p0[0], to.p[0], k), lerp(p0[1], to.p[1], k), lerp(p0[2], to.p[2], k)); a.g.rotation.set(lerp(r0[0], to.r[0], k), lerp(r0[1], to.r[1], k), lerp(r0[2], to.r[2], k)); });
}

// ---- robots in the world ----
export function setRobot(id, state) {
  const r = W.robots[id]; if (!r) return;
  r.dead = state === "dead";
  if (r.dead) {
    r.face.material.map = tex(faceTex(r.col, "off")); r.face.material.needsUpdate = true;
    r.chest.material.map = tex(reelTex([["#222", "#222", "#222"], ["#222", "#222", "#222"], ["#222", "#222", "#222"]], false)); r.chest.material.needsUpdate = true;
    r.glow.intensity = 0; r.tip.material.color.set(0x222222);
    r.g.rotation.x = -0.18; r.head.rotation.x = 0.6; r.armL.rotation.z = 0.05; r.armR.rotation.z = -0.05;
    if (id === "warden") W.barrier.rotation.z = 1.4;
  }
}
export function setRobotChest(id, cols) { const r = W.robots[id]; if (!r || r.dead) return; r.chest.material.map = tex(reelTex(cols)); r.chest.material.needsUpdate = true; }
export function setLift(on) { if (W.liftLamp) W.liftLamp.material.color.set(on ? 0x40ff80 : 0x330a10); }

// ---- the loop ----
export function initWorld(host, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(1.25, window.devicePixelRatio || 1) * 0.7);
  renderer.outputEncoding = THREE.sRGBEncoding;
  const cv = renderer.domElement; cv.className = "world"; host.appendChild(cv);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, 1, 0.03, 220);
  scene.add(camera);
  Object.assign(W, { renderer, scene, camera, cv, host, onUse: opts.onUse, label: opts.label, solids: [] });
  if (opts.pos) Object.assign(W, opts.pos);
  buildStreet();
  for (const [id, col, boss] of [["tally", "#f0c04a"], ["pusher", "#ff9a3c"], ["loader", "#e9dfcf"], ["warden", "#b58cff"], ["arrears", "#ff3b5c", 1]]) {
    const p = POIS.find((q) => q.id === id);
    const r = robot(id, col, boss); r.g.position.set(p.at[0], 0, p.at[1]); r.g.rotation.y = ROBOT_FACE[id];
    W.robots[id] = r;
  }
  W.dex = human(0x3a3020); W.dex.g.position.set(-10.0, 0, -34.2); W.dex.g.rotation.y = Math.PI / 2;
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
  for (const [id, r] of Object.entries(W.robots)) {
    if (r.dead) continue;
    r.t += dt;
    r.head.rotation.y = Math.sin(r.t * 0.7) * 0.25; r.head.position.y = 1.95 + Math.sin(r.t * 2) * 0.01;
    r.glow.intensity = 0.7 + Math.sin(r.t * 5) * 0.2;
    if (id === "warden" && !W.focus) { /* stands its post */ }
  }
  if (W.spark) W.spark.visible = Math.random() < 0.3;
  if (W.dex) W.dex.head.rotation.y = Math.sin(t * 0.5) * 0.3;
  // rain falls, and follows you
  const p = W.rain.pos;
  for (let i = 0; i < W.rain.N; i++) {
    const k = i * 6; p[k + 1] -= dt * 14; p[k + 4] -= dt * 14;
    if (p[k + 4] < 0 || Math.abs(p[k] - W.x) > 13 || Math.abs(p[k + 2] - W.z) > 13) resetDrop(i);
  }
  W.rain.geo.attributes.position.needsUpdate = true;
}
function applyCamera() {
  const c = W.camera;
  if (W.focus) { c.position.copy(W.focus.pos); c.rotation.set(W.focus.pitch, W.focus.yaw, 0, "YXZ"); return; }
  const bob = Math.sin(W.walk) * 0.025;
  c.position.set(W.x, EYE + bob, W.z);
  c.rotation.set(W.pitch, W.yaw, 0, "YXZ");
}

// ---- walking ----
function walkable(x, z) {
  const main = x > -6.6 && x < 6.6 && z > -79 && z < 1.6;
  const alley = x > -11.0 && x <= -6.5 && z > -35.4 && z < -32.6;
  if (!main && !alley) return false;
  if (W.solids.some(([a, b, c, d]) => x > a - 0.25 && x < c + 0.25 && z > b - 0.25 && z < d + 0.25)) return false;
  if (!W.robots.warden?.dead && z < -61.6 && z > -62.4) return false;
  for (const r of Object.values(W.robots)) { const dx = x - r.g.position.x, dz = z - r.g.position.z; if (dx * dx + dz * dz < 0.55) return false; }
  if (W.dex) { const dx = x - W.dex.g.position.x, dz = z - W.dex.g.position.z; if (dx * dx + dz * dz < 0.3) return false; }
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

// ---- zooming in on something: a robot to fight, a machine, a hut ----
export async function focusOn(id, dist = 2.3, ms = 750) {
  const p = POIS.find((q) => q.id === id); if (!p) return;
  const tx = p.at[0], tz = p.at[1];
  let dx = W.x - tx, dz = W.z - tz; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  const to = new THREE.Vector3(tx + dx * dist, p.robot ? 1.7 : EYE, tz + dz * dist);
  const yaw1 = Math.atan2(-(tx - to.x), -(tz - to.z));
  const from = new THREE.Vector3(W.x, EYE, W.z);
  let y0 = W.yaw; while (yaw1 - y0 > Math.PI) y0 += Math.PI * 2; while (yaw1 - y0 < -Math.PI) y0 -= Math.PI * 2;
  const p0 = W.pitch, p1 = p.robot ? -0.02 : -0.12;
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
