// stage.js — where a fight happens. The room's lights go, one caged lamp comes
// on over a steel table, and the unit leans across it. The table, the breaker
// and the fuses are modelled in Blender (vale/art/table.py); the lamp is a real
// light, so it swings and what it lights swings with it.
/* global THREE */
import { buildPack, makeRooms, dimmed } from "./pack.js?v=ve2";

const lerp = (a, b, k) => a + (b - a) * k;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const VISOR = 1.39, Z = 0.78, FY = 0.8045; // the table's top, and a fuse lying on the rubber
const T = { pack: null, g: null, on: false, spent: [], laid: [], smoke: [], swing: 0, sv: 0, power: 1, want: 1, tell: 0, kick: 0 };
export const stage = T;
let W = null, tw = null;

export async function loadStage(world, assets, ver, tween) {
  W = world; tw = tween;
  T.rooms = makeRooms({ table: [-4, -4, 4, 4] }); T.rooms.table.env = W.rooms.cor0.env;
  const hold = new THREE.Scene(); T.pack = await buildPack(W.renderer, hold, assets, "table", ver, T.rooms);
  const g = (T.g = new THREE.Group()), n = (k) => T.pack.find(k); g.visible = false; W.scene.add(g);
  g.add(T.pack.root); T.pack.root.position.set(0, 0, 0);
  for (const k of ["breaker", "strap", "leadIt", "leadMe", "junk", "lamp"]) T[k] = n(k);
  T.lever = n("lever"); T.tellNode = n("tell"); T.proto = { live: n("fuseL"), dead: n("fuseD") }; T.proto.live.visible = T.proto.dead.visible = false;
  // a live one has something burning in it. A dead one's just black glass
  const GL = { live: new THREE.MeshBasicMaterial({ color: 0xff5a14, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }), dead: new THREE.MeshBasicMaterial({ color: 0x050606, transparent: true, opacity: 0.55, depthWrite: false }) };
  for (const k of ["live", "dead"]) T.proto[k].traverse((o) => { if (!o.isMesh) return; if (o.userData.k === "p") o.material = k === "live" ? dimmed(o.material, 0.62, 0.42, 0.24) : dimmed(o.material, 0.20, 0.21, 0.22); if (o.userData.k === "glass") o.material = GL[k]; if (o.userData.k === "emit") o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.3, 0.25) }); });
  g.traverse((o) => { if (o.isMesh && o.userData.k !== "glass" && o.userData.k !== "emit") { o.receiveShadow = true; o.castShadow = true; } });
  T.lamp.traverse((o) => { o.castShadow = false; });
  T.tellNode.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: 0x300404 }); T.tellMat = o.material; } });
  T.lamp.traverse((o) => { if (o.isMesh && o.userData.k === "emit") { o.material = new THREE.MeshBasicMaterial({ color: 0xffd9a0 }); T.bulb = o.material; } });
  // the lights. Off until there's a fight: a light that's hidden costs nothing
  const key = (T.key = new THREE.SpotLight(0xffbe78, 0, 7, 1.18, 0.55, 1.2)); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = 0.12; key.shadow.camera.far = 6; key.shadow.bias = -0.0015; key.shadow.normalBias = 0.012; key.shadow.radius = 5;
  key.position.set(0, -0.06, 0); T.lamp.add(key); T.aim = new THREE.Object3D(); T.lamp.add(T.aim); T.aim.position.set(0, -2, 0); key.target = T.aim;
  T.red = new THREE.PointLight(0xff2a20, 0, 2.2, 2); g.add(T.red);
  T.back = new THREE.SpotLight(0x5fd6c0, 0, 6, 0.9, 0.8, 1); g.add(T.back); g.add(T.back.target);
  key.visible = T.red.visible = T.back.visible = false;
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,.5)"); r.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = r; x.fillRect(0, 0, 64, 64); T.puffTex = new THREE.CanvasTexture(c);
}

// ---- lay the table ----
export async function openStage(id) {
  const u = W.units[id], U = u.g.position, yaw = u.g.rotation.y, F = [Math.sin(yaw), Math.cos(yaw)]; // the way it faces is where you sit
  const tall = W.camera.aspect < 0.8, big = u.seated ? 0.34 : u.boss ? 0.16 : 0;
  T.unit = u; T.id = id; T.at = "it"; T.big = big;
  T.home = { pos: u.g.position.clone(), rot: u.g.rotation.clone(), arms: [u.armL, u.armR].map((a) => a && a.rotation.clone()) };
  const eye = new THREE.Vector3(U.x + F[0] * (1.70 + big), tall ? 1.52 : 1.46, U.z + F[1] * (1.70 + big));
  const from = new THREE.Vector3().copy(W.camera.position), y0 = W.yaw; let y1 = yaw; while (y1 - y0 > Math.PI) y1 -= Math.PI * 2; while (y1 - y0 < -Math.PI) y1 += Math.PI * 2;
  W.focus = { unit: true, boss: !!u.boss, pos: from.clone(), yaw: y0, pitch: W.pitch, back: { x: W.x, z: W.z, yaw: W.yaw, pitch: W.pitch } };
  W.keys.clear(); W.stick = null; if (W.stickEl) W.stickEl.hidden = true;
  T.dark = 0; await tw(260, (k) => { T.dark = k; });          // the breaker for the room goes
  T.cut = true; await wait(260);
  // while it's black: everything that isn't the unit or a wall goes, and the table's there
  const room = u.room, r = W.rooms[room], mine = new Set(); u.g.traverse((o) => mine.add(o)); T.hidden = [];
  const hide = (o) => { if (o.visible) { o.visible = false; T.hidden.push(o); } };
  W.pack.root.traverse((o) => { if (o.isMesh && !mine.has(o) && o.userData.room === room && o.userData.k !== "shell") hide(o); if (o.isMesh && (mine.has(o) || o.userData.k === "shell")) { o.receiveShadow = true; o.castShadow = mine.has(o); } });
  const v = new THREE.Vector3(); for (const o of W.scene.children) { if (o === W.pack.root || o === T.g || o === W.camera || o.isLight) continue; o.getWorldPosition(v); if (v.x > r.b0.x - 0.3 && v.x < r.b1.x + 0.3 && v.z > r.b0.z - 0.3 && v.z < r.b1.z + 0.3) hide(o); }
  T.g.position.set(U.x + F[0] * (0.80 + big), 0, U.z + F[1] * (0.80 + big)); T.g.rotation.y = yaw; T.g.visible = true;
  const at = (o, x, z, y = Z) => o.position.set(x, y, z);
  at(T.breaker, tall ? 0.27 : 0.47, tall ? -0.31 : -0.10); T.leadIt.position.copy(T.breaker.position); T.leadMe.position.copy(T.breaker.position);
  at(T.strap, -0.40, 0.30); at(T.junk, 0, 0); at(T.lamp, 0, -0.02, tall ? 1.98 : 1.93); T.leadIt.visible = true; T.leadMe.visible = false;
  T.back.position.set(-1.1, 2.3, -2.0); T.back.target.position.set(0, 1.1, -0.8); T.red.position.set(0, 1.30, -0.42);
  // whatever its size, it looks you in the eye
  if (!u.seated) { u.g.rotation.x = 0.17; u.g.updateMatrixWorld(true); const eyes = new THREE.Box3().setFromObject(u.face || u.head).getCenter(v).y; u.g.position.y = Math.max(-0.95, Math.min(-0.2, VISOR - eyes)); T.eyes = eyes; for (const [i, a] of [u.armL, u.armR].entries()) if (a) { a.rotation.x = u.arm0[i].x - 0.62; a.rotation.z = u.arm0[i].z + (i ? -0.10 : 0.10); } }
  // your arm, strapped down in front of you
  const a = W.arm?.g; if (a) { T.armWas = { p: a.position.toArray(), r: a.rotation.clone(), s: a.scale.x }; T.g.add(a); a.position.set(tall ? -0.24 : -0.40, Z + 0.062, 0.33); a.rotation.set(0.02, 0, 0); a.scale.setScalar(1); }
  wire(tall ? -0.24 : -0.40);
  T.key.visible = T.red.visible = T.back.visible = true; T.on = true; T.power = 0; T.want = 0; T.swing = 0.16; T.sv = 0; clearFuses();
  W.focus.pos.copy(eye); W.focus.yaw = y1; W.focus.pitch = tall ? -0.13 : -0.10; T.eye = eye.clone(); T.pitch = W.focus.pitch; T.tall = tall; T.lift = W.lift = 0.02;
  if (W.post) W.post.blink = true;
  await wait(320); T.cut = false; T.want = 1; T.power = 0.1; // and the lamp comes on
  await wait(700);
}
// the other cable: out of the breaker, across the table, and round your wrist
function wire(ax) {
  T.cuff?.parent?.remove(T.cuff); const g = (T.cuff = new THREE.Group()), b = T.breaker.position, V = (x, y, z) => new THREE.Vector3(x, y, z), w = V(ax + 0.03, Z + 0.040, 0.13);
  const path = new THREE.CatmullRomCurve3([V(b.x - 0.02, Z + 0.055, b.z + 0.09), V(b.x - 0.05, Z + 0.012, b.z + 0.17), V(b.x - 0.11, Z + 0.011, 0.19), V((b.x + ax) / 2 + 0.04, Z + 0.011, 0.24), V(ax + 0.125, Z + 0.03, 0.16), V(ax + 0.09, Z + 0.042, 0.13)]);
  const cab = new THREE.MeshStandardMaterial({ color: 0x0a1f26, roughness: 0.5 }), cop = new THREE.MeshStandardMaterial({ color: 0x3c1c0b, roughness: 0.4, metalness: 0.3 });
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.TubeGeometry(path, 60, 0.0095, 10), cab);
  const band = add(new THREE.TorusGeometry(0.043, 0.008, 10, 32), cop); band.position.copy(w).setX(ax + 0.03); band.scale.set(0.95, 0.86, 2.4); band.rotation.y = -0.08;
  const jaw = add(new THREE.CylinderGeometry(0.011, 0.016, 0.05, 14), cab); jaw.position.set(ax + 0.082, Z + 0.042, 0.13); jaw.rotation.z = Math.PI / 2;
  g.visible = false; T.g.add(g);
}
export async function closeStage() {
  if (!T.on) return;
  T.want = 0; await wait(260); T.cut = true; await wait(200);
  const u = T.unit; u.g.position.copy(T.home.pos); u.g.rotation.copy(T.home.rot); T.home.arms.forEach((r, i) => { const a = [u.armL, u.armR][i]; if (a && r) a.rotation.copy(r); });
  for (const o of T.hidden) o.visible = true; T.hidden = [];
  T.g.visible = false; T.key.visible = T.red.visible = T.back.visible = false; T.on = false; clearFuses();
  const a = W.arm?.g; if (a && T.armWas) { W.camera.add(a); a.position.set(...W.arm.rest.p); a.rotation.set(...W.arm.rest.r); a.scale.setScalar(T.armWas.s); }
  W.yaw = W.focus.back.yaw; W.pitch = W.focus.back.pitch; W.focus = null; W.lift = 0; if (W.post) W.post.blink = true;
  T.cut = false; await tw(420, (k) => { T.dark = 1 - k; }); T.dark = 0;
}

// ---- the fuses ----
const slot = () => new THREE.Vector3(T.breaker.position.x - 0.045, Z + 0.19, T.breaker.position.z);
function clearFuses() { for (const o of [...T.laid, ...T.spent, ...T.smoke]) (o.isSprite ? o : o).parent?.remove(o); T.laid = []; T.spent = []; T.smoke = []; }
const make = (live) => { const f = T.proto[live ? "live" : "dead"].clone(true); f.visible = true; f.rotation.set(0, 0, 0); T.g.add(f); return f; };
// look down at the table, or back up at it
export function look(where) { T.lift = where === "table" ? (T.tall ? 0.03 : 0.02) : where === "lever" ? (T.tall ? 0.10 : 0.07) : T.unit?.seated ? (T.tall ? 0.15 : 0.085) : T.tall ? 0.215 : 0.17; }
// so many live, so many dead, laid out for you to count
export async function layRack(live, dead, onEach) {
  if (!T.on) return;
  for (const f of T.spent) f.parent?.remove(f); T.spent = [];
  const n = live + dead;
  for (let i = 0; i < n; i++) {
    const f = make(i < live), x = -0.02 + (i - (n - 1) / 2) * 0.072; T.laid.push(f);
    tw(170, (k) => { f.position.set(x, FY + 0.16 * (1 - k * k), -0.13); f.rotation.z = (1 - k) * 0.6; }); await wait(150); onEach?.(i < live, i);
  }
}
// and into the breaker, where you can't see the order
export async function feedRack(onEach) {
  const s = slot(), L = T.laid; T.laid = [];
  const jobs = L.map((f, i) => wait(i * 120).then(async () => { const p = f.position.clone(); await tw(200, (k) => { f.position.set(lerp(p.x, s.x, k), lerp(p.y, s.y, Math.sin(k * Math.PI / 2)) + Math.sin(k * Math.PI) * 0.05, lerp(p.z, s.z, k)); f.rotation.x = -Math.PI / 2 * k; }); f.parent?.remove(f); T.tell = 1; onEach?.(i); }));
  await Promise.all(jobs);
}
export function clampStage(who) { T.at = who; if (!T.on) return; T.leadIt.visible = who === "it"; if (T.cuff) T.cuff.visible = who === "me"; T.kick = 0.4; }
function puff(p, n = 5, col = 0x4a443a) {
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.puffTex, color: col, transparent: true, opacity: 0.35, depthWrite: false })); s.position.copy(p); s.userData = { v: [(Math.random() - 0.5) * 0.10, 0.14 + Math.random() * 0.16, (Math.random() - 0.5) * 0.10], t: 0, l: 1.4 + Math.random() }; s.scale.setScalar(0.05); T.g.add(s); T.smoke.push(s); }
}
// a spent one jumps out and lies where you can see it: that's how you keep count
export async function spitFuse(live, smoke = true) {
  if (!T.on) return;
  const f = make(live), s = slot(), i = T.spent.length, x = T.tall ? -0.09 + (i % 6) * 0.052 : -0.22 + (i % 8) * 0.062, z = 0.04 + (i % 2) * 0.012, spin = 9 + Math.random() * 5; T.spent.push(f);
  if (live) f.traverse((o) => { if (o.isMesh && o.userData.k === "emit") { o.material = o.material.clone(); T.ember = { m: o.material, t: 1 }; } });
  if (smoke) puff(s, live ? 8 : 3);
  await tw(420, (k) => { f.position.set(lerp(s.x, x, k), lerp(s.y, FY, k * k) + Math.sin(k * Math.PI) * 0.22, lerp(s.z, z, k)); f.rotation.set(spin * (1 - k), (i % 2 ? 0.12 : -0.08) * k, 0); });
}
// the moment. The light drops, everything holds its breath, and the lever goes.
export async function throwLever(live, onMe, cues = {}) {
  if (!T.on) return;
  const e = T.eye, F = new THREE.Vector3(-Math.sin(W.focus.yaw), 0, -Math.cos(W.focus.yaw)), up = T.lever.rotation.x; T.want = 0.34; T.hush = true;
  cues.hush?.(); const hold = 760 + Math.random() * 620;
  tw(hold, (k) => { if (!T.on) return; W.focus.pos.copy(e).addScaledVector(F, 0.13 * k); }); tw(hold * 0.8, (k) => { T.lever.rotation.x = up - 0.22 * k; });
  await wait(hold); T.hush = false;
  await tw(95, (k) => { T.lever.rotation.x = lerp(up - 0.22, up + 1.25, k * k); });
  if (live) {
    T.tell = 6; T.flash = 1; T.power = 3.2; T.want = 1; cues.live?.();
    if (onMe) { W.shake = null; T.shock = 1; tw(520, (k) => { const j = (1 - k) * 0.05; W.focus.pitch = T.pitch + (Math.random() - 0.5) * j; W.focus.pos.copy(e).add(new THREE.Vector3((Math.random() - 0.5) * j, (Math.random() - 0.5) * j, (Math.random() - 0.5) * j)); }); }
    else { T.jolt = 1; }
    spitFuse(true); await wait(onMe ? 260 : 420);
    if (onMe) { T.cut = true; cues.out?.(); await wait(850); T.cut = false; T.power = 0.15; }
  } else { T.tell = 0; cues.dead?.(); T.want = 1; T.nod = 1; spitFuse(false); await wait(420); }
  tw(600, (k) => { if (T.on) { W.focus.pos.copy(e).addScaledVector(F, 0.13 * (1 - k)); W.focus.pitch = lerp(W.focus.pitch, T.pitch, k); } }); tw(420, (k) => { T.lever.rotation.x = lerp(up + 1.25, up, k); });
}

// ---- every frame ----
export function tickStage(t, dt) {
  const P = W.post?.comp.uniforms; const dark = T.on ? 1 : T.dark || 0;
  if (P) { P.uCut.value = T.cut ? 0 : 1; T.grit = lerp(T.grit || 0, T.on ? 1 : 0.42, Math.min(1, dt * 5)); P.uGrit.value = T.grit; W.post.bright.uniforms.uMax.value = T.on ? 2.6 : 60; T.flash = Math.max(0, (T.flash || 0) - dt * 3.2); P.uFlash.value = T.flash * (T.at === "me" ? 0.9 : 0.35); }
  if (dark > 0) for (const r of Object.values(W.rooms)) { r.tint0 ||= r.tint.clone(); r.tint.copy(r.tint0).multiplyScalar(lerp(1, 0.034, dark)); }
  else if (T.was) for (const r of Object.values(W.rooms)) if (r.tint0) { r.tint.copy(r.tint0); r.tint0 = null; }
  T.was = dark > 0;
  if (!T.on) return;
  // the lamp: a pendulum somebody knocked, and a bulb that isn't well
  T.sv += (-T.swing * 9.5 - T.sv * 0.10) * dt; T.swing += T.sv * dt; if (Math.abs(T.swing) + Math.abs(T.sv) < 0.09) T.sv += (Math.random() - 0.5) * 0.02; if (T.kick) { T.sv += T.kick * 0.25; T.kick = 0; }
  T.lamp.rotation.z = T.swing; T.lamp.rotation.x = Math.sin(t * 0.7) * 0.02;
  if (T.jolt || T.shock) T.sv += (Math.random() - 0.5) * 0.5;
  T.power = lerp(T.power, T.want, Math.min(1, dt * (T.hush ? 5 : 7))); if (t > (T.nextDip || 0)) { T.dip = 0.35 + Math.random() * 0.4; T.dipEnd = t + 0.03 + Math.random() * 0.07; T.nextDip = T.dipEnd + (Math.random() < 0.5 ? 0.07 : 3 + Math.random() * 7) * (T.low ? 0.35 : 1); }
  const k = Math.max(0, T.power) * (t < (T.dipEnd || 0) ? T.dip : 1);
  T.key.intensity = 3.4 * k; T.back.intensity = 0.55 * (0.4 + 0.6 * k); T.bulb?.color.setRGB(5.2 * k + 0.02, 3.9 * k + 0.01, 2.2 * k); const tt = T.rooms.table.tint; tt.setScalar(0.10 + 0.42 * k);
  W.handRoom.hand.tint.setScalar(0.05 + 0.16 * k);
  T.tell = Math.max(T.hush ? 1.2 + Math.sin(t * 38) : 0.35, T.tell - dt * 4); T.tellMat?.color.setRGB(T.tell, T.tell * 0.05, T.tell * 0.04);
  // the unit: it breathes on you, it flinches, it tips its head at a dud
  const u = T.unit; if (u && !u.dead) {
    const j = (T.jolt = Math.max(0, (T.jolt || 0) - dt * 1.5)); T.nod = Math.max(0, (T.nod || 0) - dt * 0.9); T.shock = Math.max(0, (T.shock || 0) - dt * 2);
    if (u.head) { u.head.rotation.y = Math.sin(t * 0.5) * 0.07 + (j ? (Math.random() - 0.5) * 0.5 * j : 0); u.head.rotation.x = (u.seated ? 0 : -0.10) + (T.hush ? 0.10 : 0) + j * 0.35 * Math.random(); u.head.rotation.z = Math.sin(Math.min(1, T.nod * 1.4) * Math.PI) * 0.24 + Math.sin(t * 0.31) * 0.03; }
    if (!u.seated) { u.g.rotation.x = 0.17 + Math.sin(t * 1.1) * 0.010 + (T.hush ? 0.05 : 0) - j * 0.10; u.g.rotation.z = j ? (Math.random() - 0.5) * 0.07 * j : 0; for (const [i, a] of [u.armL, u.armR].entries()) if (a) a.rotation.x = u.arm0[i].x - 0.62 + Math.sin(t * 1.1 + i) * 0.012 + (j ? (Math.random() - 0.5) * 0.4 * j : 0); }
  }
  T.red.intensity = 0.55 + 0.12 * Math.sin(t * 7) + (T.jolt || 0) * 5 * Math.random();
  if (T.ember) { T.ember.t -= dt * 0.6; T.ember.m.color.setRGB(5 * T.ember.t, 1.3 * T.ember.t ** 1.6, 0.25 * T.ember.t ** 3); if (T.ember.t <= 0) T.ember = null; }
  for (const s of T.smoke) { const d = s.userData; d.t += dt; const q = d.t / d.l; s.position.x += d.v[0] * dt; s.position.y += d.v[1] * dt * (1 - q * 0.6); s.position.z += d.v[2] * dt; s.scale.setScalar(0.05 + q * 0.34); s.material.opacity = 0.34 * (1 - q) * Math.min(1, k + 0.15); }
  T.smoke = T.smoke.filter((s) => { if (s.userData.t < s.userData.l) return true; s.parent?.remove(s); s.material.dispose(); return false; });
}
