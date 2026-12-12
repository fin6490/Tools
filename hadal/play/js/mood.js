// mood.js — how the cabin feels at each depth, and with each boss at the table:
// the lamp, the fog, the felt, the porthole, the sound, and the little things
// that happen on their own (a swinging lamp, a rumble, a welding flash).
import { W } from "./world.js?v=m9s";
import { T } from "./table.js?v=m9s";
import * as A from "./audio.js?v=m9s";

const ACT_MOODS = {
  shelf: { lamp: 0xffb45a, amb: 0x1d3a3a, ambI: 0.55, fog: 0x041214, dens: 0.16, felt: 0xffffff, back: 0x8c2b25, backI: 0.35, base: 1.6, view: "snow", water: 380, hum: 55 },
  slope: { lamp: 0xffc890, amb: 0x16283e, ambI: 0.5, fog: 0x030a16, dens: 0.18, felt: 0xc8d8f0, back: 0x5a2b45, backI: 0.35, base: 1.5, view: "glow", water: 320, hum: 50 },
  vents: { lamp: 0xff9a50, amb: 0x3a1c10, ambI: 0.55, fog: 0x140603, dens: 0.19, felt: 0xffd0b0, back: 0xc0501a, backI: 0.6, base: 1.6, view: "chimneys", water: 300, hum: 46 },
  city: { lamp: 0xeed8a0, amb: 0x1a2c20, ambI: 0.5, fog: 0x061008, dens: 0.2, felt: 0xc8e0c0, back: 0x4a6a3a, backI: 0.4, base: 1.45, view: "city", water: 260, hum: 42 },
  // the Corridor's pods: dry, and lit by whatever the occupants had
  nursery: { lamp: 0xf0d8ff, amb: 0x2a2a3e, ambI: 0.5, fog: 0x0c0a14, dens: 0.17, felt: 0xd8d0f0, back: 0x6a5ab0, backI: 0.45, base: 1.25, view: "dark", water: 520, hum: 62 },
  chapel: { lamp: 0xffc070, amb: 0x2a1e14, ambI: 0.5, fog: 0x0e0904, dens: 0.17, felt: 0xe8d0a8, back: 0xb07a30, backI: 0.5, base: 1.2, view: "dark", water: 560, hum: 58 },
  larder: { lamp: 0xd8f0ff, amb: 0x1a2a38, ambI: 0.55, fog: 0x08101a, dens: 0.2, felt: 0xc8e0f0, back: 0x5a90c0, backI: 0.4, base: 1.35, view: "dark", water: 600, hum: 70 },
  copies: { lamp: 0xe8f0f0, amb: 0x202a2a, ambI: 0.5, fog: 0x0a0e0e, dens: 0.18, felt: 0xd8e4e0, back: 0x80a0a0, backI: 0.35, base: 1.3, view: "dark", water: 540, hum: 66 },
  core: { lamp: 0xff8060, amb: 0x2a0e0a, ambI: 0.48, fog: 0x100403, dens: 0.2, felt: 0xf0c0b0, back: 0xff3020, backI: 0.6, base: 1.3, view: "eye", water: 480, hum: 34 },
  corridor: { lamp: 0xffb45a, amb: 0x1c2e2c, ambI: 0.55, fog: 0x050c0c, dens: 0.075, felt: 0xffffff, back: 0x8c2b25, backI: 0.35, base: 1.4, view: "dark", water: 420, hum: 90 },
  room: { lamp: 0x80e0c0, amb: 0x0a2a24, ambI: 0.55, fog: 0x031a16, dens: 0.2, felt: 0x9ad0b0, back: 0x1a8a5a, backI: 0.5, base: 1.2, view: "dark", water: 300, hum: 40 },
  trench: { lamp: 0xff9070, amb: 0x200a0a, ambI: 0.42, fog: 0x050102, dens: 0.22, felt: 0xe8b8b0, back: 0xc0201a, backI: 0.55, base: 1.35, view: "dark", water: 210, hum: 38 },
};
// A boss changes the room on top of its act's mood.
const BOSS_MOODS = {
  dredger: { view: "cable", swing: 1, scrape: 1 },
  lamplighter: { view: "lure", base: 0.75, ambI: 0.3, lure: 1 },
  smoker: { view: "smoke", rumble: 1, back: 0xff4a10, backI: 0.9, pulse: 1 },
  foreman: { view: "sparks", arcs: 1 },
  mother: { view: "eye", lamp: 0xff6a50, backI: 0.9, leds: 1 },
  matron: { lamp: 0xffe0f0, base: 0.9, swing: 1, pulse: 1, back: 0xa06ad0 },
  bookie: { pulse: 1, back: 0x40e080, backI: 0.7 },
  first: { base: 0.9, pulse: 1, back: 0xc0e0e0 },
  core: { view: "eye", lamp: 0xff6a50, backI: 0.9, leds: 1, pulse: 1 },
  deacon: { lamp: 0xffb050, base: 0.85, pulse: 1, back: 0xd08a30, backI: 0.7 },
  cook: { lamp: 0xe0f4ff, base: 1.1, swing: 1, scrape: 1, back: 0x80c0ff },
};
const STAGE2 = {
  dredger: { swing: 2 },
  lamplighter: { base: 0.35, ambI: 0.18 },
  smoker: { rumble: 2, dens: 0.24 },
  foreman: { arcs: 2 },
  mother: { strobe: 1, lamp: 0xff4030 },
  matron: { base: 0.5, swing: 2 },
  deacon: { base: 0.5, backI: 1 },
  first: { base: 0.5, swing: 1 },
  core: { strobe: 1, lamp: 0xff4030, rumble: 1 },
  cook: { swing: 2, rumble: 1 },
};

let cur = ACT_MOODS.shelf, from = null, k = 1, timer = 0, swingT = 0, arcT = 0;
const PORT_BLUE = 0x2f8d9a;
const col = (h) => new THREE.Color(h);

// key: an act key, optionally with a boss (and its second round).
export function setMood(act = "shelf", boss = null, stage = 1) {
  const m = { ...(ACT_MOODS[act] || ACT_MOODS.shelf), ...(boss ? BOSS_MOODS[boss] : {}), ...(boss && stage === 2 ? STAGE2[boss] : {}) };
  from = snapshot(); cur = m; k = 0; timer = 0;
  if (W.port) W.port.view = m.view;
  if (!m.leds) resetLeds();
  A.setDepthSound?.({ water: m.water, hum: m.hum });
}

function snapshot() {
  return { lamp: W.lamp.color.clone(), amb: W.amb.color.clone(), ambI: W.amb.intensity, fog: W.scene.fog.color.clone(), dens: W.scene.fog.density, felt: T.felt ? T.felt.material.color.clone() : col(0xffffff), back: W.back.color.clone(), backI: W.back.intensity, base: W.lampBase };
}

const lerp = (a, b, t) => a + (b - a) * t;
W.moodTick = (dt, now) => {
  if (!W.lamp || !from) return;
  if (k < 1) {
    k = Math.min(1, k + dt / 1800);
    const e = k * k * (3 - 2 * k);
    W.lamp.color.copy(from.lamp).lerp(col(cur.lamp), e);
    W.bulb.material.color.copy(W.lamp.color).lerp(col(0xffffff), 0.35);
    W.amb.color.copy(from.amb).lerp(col(cur.amb), e); W.amb.intensity = lerp(from.ambI, cur.ambI, e);
    W.scene.fog.color.copy(from.fog).lerp(col(cur.fog), e); W.scene.fog.density = lerp(from.dens, cur.dens, e);
    W.renderer.setClearColor(W.scene.fog.color);
    if (T.felt) T.felt.material.color.copy(from.felt).lerp(col(cur.felt), e);
    W.back.color.copy(from.back).lerp(col(cur.back), e);
    W.lampBase = lerp(from.base, cur.base, e);
  }
  // the lamp swings on its cord when something big is pulling at the pod
  swingT += dt * 0.001;
  const sw = cur.swing ? Math.sin(swingT * (cur.swing > 1 ? 1.9 : 1.3)) * 0.09 * cur.swing : 0;
  for (const m of [W.lamp, W.bulb, W.shade]) m.position.x = sw;
  W.cord.position.x = sw / 2; W.cord.rotation.z = -sw / 0.6;
  // a pulse from the back of the room: a heartbeat in the vents
  W.back.intensity = cur.pulse ? cur.backI * (0.75 + 0.35 * Math.sin(now * 0.004)) : cur.backI ?? 0.35;
  // the porthole light breathes yellow while the Lamplighter's lure is out there
  if (arcT > 0) { arcT -= dt; W.blue.color.setHex(0xcfe8ff); W.blue.intensity = 3; }
  else { W.blue.color.setHex(PORT_BLUE); W.blue.intensity = cur.lure ? 0.5 + 0.4 * Math.sin(now * 0.004) : 0.7; }
  if (cur.leds && W.consoleLeds) W.consoleLeds.forEach((l, i) => l.material.color.setHex(Math.sin(now * 0.006 + i) > 0 ? 0xff3020 : 0x3a0806));
  if (cur.strobe && Math.random() < 0.012) W.lampDim = W.lampDim > 0.5 ? 0.25 : 1;
  // things that happen every few seconds
  timer -= dt;
  if (timer <= 0) {
    timer = 5000 + Math.random() * 6000;
    if (cur.rumble) { A.rumble?.(); W.shake = Math.max(W.shake, 0.008 * cur.rumble); }
    if (cur.scrape) A.scrape?.();
    if (cur.arcs) { timer = 2500 + Math.random() * 4000 / cur.arcs; arc(); }
  }
};

// A welding flash: the porthole goes white and the room with it, for a moment.
function arc() {
  A.crackle?.(); W.port?.flash?.(); arcT = 110;
}

export function resetLeds() { W.consoleLeds?.forEach((l, i) => l.material.color.setHex(i % 3 ? 0x2f6d3a : 0x8c2b25)); }
