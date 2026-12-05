// tex.js — every texture in HADAL is painted here on small canvases and shown
// with nearest-neighbour filtering, so the pod reads as chunky pixel art.
/* global THREE */
import { SIGILS, ZONES, CARDS } from "./cards.js?v=m3d";
import { drawText, drawTextC, drawTextR, drawIcon, textWidth, wrap } from "./font.js?v=m3d";
import { sprite } from "./sprites.js?v=m3d";

export const CARD_W = 88, CARD_H = 124; // texture pixels

function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
export function toTex(c, rep) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.encoding = THREE.sRGBEncoding;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}

let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function hashRng(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  let a = h >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function shade(hex, k) { // k<0 darker, k>0 lighter
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const t = k < 0 ? 0 : 255, a = Math.abs(k);
  r = Math.round(r + (t - r) * a); g = Math.round(g + (t - g) * a); b = Math.round(b + (t - b) * a);
  return `rgb(${r},${g},${b})`;
}

function paper(g, x0, y0, w, h, base, seedStr) {
  g.fillStyle = base; g.fillRect(x0, y0, w, h);
  const r = hashRng(seedStr || base);
  for (let i = 0; i < w * h * 0.06; i++) { g.fillStyle = r() < 0.55 ? "rgba(60,40,20,.09)" : "rgba(255,255,240,.10)"; g.fillRect(x0 + Math.floor(r() * w), y0 + Math.floor(r() * h), 1, 1); }
  // a water stain or two
  for (let i = 0; i < 2; i++) { const cx = x0 + r() * w, cy = y0 + r() * h, rad = 4 + r() * 9; g.fillStyle = "rgba(90,70,40,.07)"; for (let a = 0; a < 40; a++) { const t = r() * 6.28, d = rad * Math.sqrt(r()); g.fillRect(Math.floor(cx + Math.cos(t) * d), Math.floor(cy + Math.sin(t) * d), 1, 1); } }
}

const PAPER = { player: "#e4d9bd", foe: "#cbc4b0", Drowned: "#c3ccb6", Machine: "#b8bab4", Air: "#cfe6ea" };

// The face of a card. Everything you need is on it: name, Breath cost (the
// bubbles), portrait, sigil icons, attack (fang) and health (heart).
export function paintCard(c, card, { foe = false, hurt = false, boost = 0 } = {}) {
  const g = c.getContext("2d");
  const w = CARD_W, h = CARD_H;
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, w, h);
  const hue = ZONES[card.zone]?.hue || "#777777";
  const base = card.id === "bubble" ? PAPER.Air : card.zone === "Drowned" ? PAPER.Drowned : card.zone === "Machine" ? PAPER.Machine : foe ? PAPER.foe : PAPER.player;
  // edge, then paper
  g.fillStyle = "#1a140e"; g.fillRect(0, 0, w, h);
  paper(g, 1, 1, w - 2, h - 2, base, card.id + (foe ? "f" : ""));
  g.fillStyle = "rgba(255,255,240,.35)"; g.fillRect(2, 2, w - 4, 1); g.fillRect(2, 2, 1, h - 4);
  g.fillStyle = "rgba(40,25,10,.25)"; g.fillRect(2, h - 3, w - 4, 1); g.fillRect(w - 3, 2, 1, h - 4);
  // name
  const name = (card.short || card.name).toUpperCase();
  drawTextC(g, name, w / 2, 5, "#1b1a16");
  // portrait
  const px = 5, py = 15, pw = 78, ph = 58;
  g.fillStyle = "#1a140e"; g.fillRect(px - 1, py - 1, pw + 2, ph + 2);
  for (let y = 0; y < ph; y++) {
    const t = y / ph;
    const a = shade(hue, -0.35 - t * 0.5), b = shade(hue, -0.45 - t * 0.5);
    for (let x = 0; x < pw; x++) { g.fillStyle = (x + y) % 2 && (y % 6 < 3) ? b : a; g.fillRect(px + x, py + y, 1, 1); }
  }
  const r = hashRng(card.id + "snow");
  for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(220,240,240,${0.15 + r() * 0.3})`; g.fillRect(px + Math.floor(r() * pw), py + Math.floor(r() * ph), 1, 1); }
  if (card.phantom) {
    for (let i = 0; i < 400; i++) { const v = Math.floor(r() * 120); g.fillStyle = `rgb(${v},${v + 10},${v + 10})`; g.fillRect(px + Math.floor(r() * pw), py + Math.floor(r() * ph), 1, 1); }
    drawTextC(g, "?", w / 2, py + 15, "#5a2a2a", 4);
  } else {
    const sp = sprite(card.id);
    if (sp) g.drawImage(sp, px + 1, py + 1);
  }
  // cost: one bubble per Breath, down the portrait's right edge
  for (let i = 0; i < card.cost; i++) {
    const bx = px + pw - 8, by = py + 2 + i * 7;
    g.fillStyle = "#0a1416"; g.fillRect(bx - 1, by - 1, 7, 7);
    drawIcon(g, "bubble", bx, by, "#9fe3ee");
    g.fillStyle = "#ffffff"; g.fillRect(bx + 1, by + 1, 1, 1);
  }
  // sigils: icons, large enough to learn at a glance
  const sig = card.sigils || [];
  const sc = sig.length > 2 ? 1 : 2, iw = 9 * sc, gap = 4;
  let sx = w / 2 - (sig.length * iw + (sig.length - 1) * gap) / 2;
  for (const s of sig) { drawIcon(g, s, Math.round(sx), 79, "#2e261a", sc); sx += iw + gap; }
  if (!sig.length) { g.fillStyle = "rgba(40,30,20,.18)"; g.fillRect(14, 87, w - 28, 1); }
  // attack and health
  const atk = card.power + boost;
  drawIcon(g, "attack", 6, 104, boost ? "#2f6d2f" : "#3a2f22", 2);
  drawText(g, String(atk), 22, 101, boost ? "#2f6d2f" : "#1b1a16", 2);
  drawIcon(g, "health", w - 20, 104, hurt ? "#a3271f" : "#7a2a24", 2);
  drawTextR(g, String(card.hp), w - 24, 101, hurt ? "#a3271f" : "#1b1a16", 2);
  // MOTHER's cards carry her stamp
  if (foe) { g.fillStyle = "rgba(150,30,20,.55)"; g.fillRect(w / 2 - 4, 100, 9, 1); g.fillRect(w / 2 - 4, 116, 9, 1); g.fillRect(w / 2 - 4, 100, 1, 17); g.fillRect(w / 2 + 4, 100, 1, 17); drawTextC(g, "M", w / 2 + 1, 105, "rgba(150,30,20,.6)"); }
}

// The back of an inspected card: its entry in the Thalassa marine registry.
export const REG_W = 176, REG_H = 248;
export function paintRegistry(c, card, { foe = false } = {}) {
  const g = c.getContext("2d"), w = REG_W, h = REG_H;
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#1a140e"; g.fillRect(0, 0, w, h);
  paper(g, 1, 1, w - 2, h - 2, "#e8e2cc", "reg" + card.id);
  for (let y = 30; y < h - 6; y += 10) { g.fillStyle = "rgba(70,110,160,.22)"; g.fillRect(4, y, w - 8, 1); }
  g.fillStyle = "rgba(170,50,40,.35)"; g.fillRect(16, 4, 1, h - 8);
  drawText(g, foe ? "PROPERTY OF THALASSA HOUSING" : "THALASSA MARINE REGISTRY", 20, 6, foe ? "#8a2a20" : "#3a5a7a");
  const name = (card.name || "").toUpperCase();
  const s2 = textWidth(name, 2) <= w - 26;
  drawText(g, name, 20, 16, "#1b1a16", s2 ? 2 : 1);
  let y = 36;
  const line = (txt, col = "#2a241a") => { drawText(g, txt, 20, y, col); y += 10; };
  line(`ZONE  ${card.zone || "?"}`, "#4a4030");
  line(`BREATH ${card.cost}   ATK ${card.power}   HP ${card.hp}`);
  y += 4;
  const sig = card.sigils || [];
  if (!sig.length) line("NO SIGILS.", "#6a6050");
  for (const s of sig) {
    const S = SIGILS[s];
    drawIcon(g, s, 20, y - 1, "#2e261a");
    drawText(g, S.name.toUpperCase(), 32, y, "#1b1a16"); y += 10;
    for (const l of wrap(S.text, 25)) line(l, "#3a3226");
    y += 3;
  }
  const flav = card.phantom ? "It flickers when you look at it." : CARDS[card.id]?.flavour;
  if (flav) {
    y = Math.max(y + 4, h - 12 - wrap(flav, 25).length * 10);
    for (const l of wrap(flav, 25)) line(l, "#6a5a48");
  }
  if (card.grafted?.length) { /* reserved for grafted sigils (part B) */ }
}

export function newCardCanvas() { return canvas(CARD_W, CARD_H); }
export function newRegCanvas() { return canvas(REG_W, REG_H); }

// Card back: MOTHER's crest on deep-water cloth.
export function cardBack() {
  const c = canvas(CARD_W, CARD_H), g = c.getContext("2d"), w = CARD_W, h = CARD_H;
  g.fillStyle = "#1a140e"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#10262a"; g.fillRect(1, 1, w - 2, h - 2);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) if ((x + y) % 4 === 0) { g.fillStyle = "rgba(80,160,160,.10)"; g.fillRect(x, y, 1, 1); }
  g.fillStyle = "#c08a2e"; g.fillRect(4, 4, w - 8, 1); g.fillRect(4, h - 5, w - 8, 1); g.fillRect(4, 4, 1, h - 8); g.fillRect(w - 5, 4, 1, h - 8);
  g.fillStyle = "#7a5a1e"; g.fillRect(6, 6, w - 12, 1); g.fillRect(6, h - 7, w - 12, 1); g.fillRect(6, 6, 1, h - 12); g.fillRect(w - 7, 6, 1, h - 12);
  // MOTHER's lens, in pixels
  const cx = w / 2, cy = h / 2;
  for (let y = -20; y <= 20; y++) for (let x = -20; x <= 20; x++) {
    const d = Math.sqrt(x * x + y * y);
    const col = d <= 4 ? "#3a1c04" : d <= 9 ? "#d9a441" : d <= 11 ? "#7a5a1e" : d <= 16 && d > 15 ? "#c08a2e" : d <= 20 && d > 19 ? "#7a5a1e" : null;
    if (col) { g.fillStyle = col; g.fillRect(cx + x, cy + y, 1, 1); }
  }
  g.fillStyle = "#fff1c8"; g.fillRect(cx - 4, cy - 5, 2, 2);
  drawTextC(g, "THALASSA", cx, h - 18, "#c08a2e");
  return toTex(c);
}

// Sonar static for cards the player can't make out.
export function staticTex() {
  const c = canvas(36, 50), g = c.getContext("2d");
  for (let y = 0; y < 50; y++) for (let x = 0; x < 36; x++) { const v = Math.floor(rnd() * 90); g.fillStyle = `rgb(${v},${v + 20},${v + 18})`; g.fillRect(x, y, 1, 1); }
  return toTex(c);
}

export const TEX = {
  wall: () => {
    const c = canvas(128, 128), g = c.getContext("2d");
    g.fillStyle = "#1d3532"; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,.12)" : "rgba(120,160,140,.05)"; g.fillRect(Math.floor(rnd() * 128), Math.floor(rnd() * 128), 1, 1); }
    // panel seams and rivets
    g.fillStyle = "#0c1a18"; g.fillRect(0, 0, 128, 2); g.fillRect(0, 0, 2, 128); g.fillRect(64, 0, 1, 128);
    g.fillStyle = "#3d5a52";
    for (let y = 6; y < 128; y += 20) { g.fillRect(5, y, 2, 2); g.fillRect(58, y, 2, 2); g.fillRect(68, y, 2, 2); g.fillRect(121, y, 2, 2); }
    // rust streaks
    for (let i = 0; i < 7; i++) { const x = Math.floor(rnd() * 128), y = Math.floor(rnd() * 80), l = 10 + rnd() * 40; const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, "rgba(130,70,30,.5)"); gr.addColorStop(1, "rgba(130,70,30,0)"); g.fillStyle = gr; g.fillRect(x, y, 2, l); }
    return toTex(c, [3, 1.5]);
  },
  floor: () => {
    const c = canvas(64, 64), g = c.getContext("2d");
    g.fillStyle = "#0b1413"; g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#2b3936";
    for (let i = 0; i < 64; i += 8) { g.fillRect(i, 0, 2, 64); g.fillRect(0, i, 64, 2); }
    g.fillStyle = "rgba(120,70,30,.25)"; for (let i = 0; i < 30; i++) g.fillRect(Math.floor(rnd() * 64), Math.floor(rnd() * 64), 2, 1);
    return toTex(c, [8, 8]);
  },
  ceiling: () => {
    const c = canvas(64, 64), g = c.getContext("2d");
    g.fillStyle = "#101c1b"; g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#23312f"; for (let i = 0; i < 64; i += 16) g.fillRect(0, i, 64, 5);
    return toTex(c, [4, 4]);
  },
  table: () => {
    const c = canvas(128, 128), g = c.getContext("2d");
    g.fillStyle = "#3a2b1c"; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "20,12,6" : "90,64,40"},${0.08 + rnd() * 0.1})`; g.fillRect(0, y, 128, 1); }
    for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(15,8,4,.35)"; g.fillRect(Math.floor(rnd() * 128), Math.floor(rnd() * 128), 1 + Math.floor(rnd() * 20), 1); }
    // cup rings and scratched tallies
    g.strokeStyle = "rgba(20,10,4,.35)"; g.beginPath(); g.arc(100, 100, 9, 0, 7); g.stroke();
    return toTex(c, [2, 2]);
  },
  felt: () => {
    const c = canvas(64, 64), g = c.getContext("2d");
    g.fillStyle = "#16302c"; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 400; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,.15)" : "rgba(120,180,160,.05)"; g.fillRect(Math.floor(rnd() * 64), Math.floor(rnd() * 64), 1, 1); }
    return toTex(c, [3, 3]);
  },
  slot: () => {
    const c = canvas(36, 50), g = c.getContext("2d");
    g.strokeStyle = "rgba(220,210,180,.35)"; g.setLineDash([3, 3]); g.strokeRect(1.5, 1.5, 33, 47);
    return toTex(c);
  },
  label: (text, w = 128, h = 24, color = "#d9a441") => {
    const c = canvas(w, h), g = c.getContext("2d");
    g.font = "bold 14px monospace"; g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 1);
    return toTex(c);
  },
};

// The porthole: dark water with marine snow, redrawn each frame (it's tiny).
export function portholeView() {
  const c = canvas(48, 48), g = c.getContext("2d");
  const tex = toTex(c);
  const snow = Array.from({ length: 26 }, () => [rnd() * 48, rnd() * 48, 0.2 + rnd() * 0.5]);
  let shape = null;
  return {
    tex,
    pass() { shape = { x: -20, y: 14 + rnd() * 16, v: 0.06 + rnd() * 0.05 }; },
    draw(dt, fog = 0) {
      const gr = g.createRadialGradient(18, 16, 2, 24, 24, 30);
      gr.addColorStop(0, "#0f4148"); gr.addColorStop(1, "#020a0c");
      g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
      g.fillStyle = "#9cc";
      for (const p of snow) { p[1] += p[2] * dt * 0.01; if (p[1] > 48) p[1] = 0; g.fillRect(Math.floor(p[0]), Math.floor(p[1]), 1, 1); }
      if (shape) {
        shape.x += shape.v * dt;
        g.fillStyle = "#010506";
        g.beginPath(); g.ellipse(shape.x, shape.y, 16, 5, 0, 0, 7); g.fill();
        g.fillRect(Math.floor(shape.x) - 22, Math.floor(shape.y) - 3, 7, 6);
        g.fillStyle = "#f3c25a"; g.fillRect(Math.floor(shape.x) + 10, Math.floor(shape.y) - 2, 1, 1);
        if (shape.x > 80) shape = null;
      }
      if (fog > 0) { g.fillStyle = `rgba(190,210,205,${fog})`; g.fillRect(0, 0, 48, 48); }
      tex.needsUpdate = true;
    },
  };
}

export { CARDS };
