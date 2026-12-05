// tex.js — every texture in HADAL is painted here on small canvases and shown
// with nearest-neighbour filtering, so the pod reads as chunky pixel art.
/* global THREE */
import { SIGILS, ZONES, CARDS } from "./cards.js?v=m2a";

export const CARD_W = 72, CARD_H = 100; // texture pixels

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

// A symmetric creature sprite on a grid, seeded by the card id.
function drawCreature(g, id, zone, x0, y0, px) {
  const r = hashRng(id);
  const hue = ZONES[zone]?.hue || "#777";
  const W = 5, H = 8;
  g.fillStyle = hue;
  const cells = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const centre = (x / (W - 1)) * 0.55 + (1 - Math.abs(y - 3.5) / 4) * 0.42;
    if (r() < centre) cells.push([x, y]);
  }
  for (const [x, y] of cells) {
    g.fillRect(x0 + (4 - x) * px, y0 + y * px, px, px);
    g.fillRect(x0 + (5 + x) * px, y0 + y * px, px, px);
  }
  // shading: darker bottom-right edges
  g.fillStyle = "rgba(0,0,0,.28)";
  for (const [x, y] of cells) if (y > 4) g.fillRect(x0 + (5 + x) * px, y0 + y * px, px, px);
  const ey = 2 + Math.floor(r() * 2);
  g.fillStyle = "#f3c25a";
  g.fillRect(x0 + 3 * px, y0 + ey * px, px, px);
  g.fillRect(x0 + 6 * px, y0 + ey * px, px, px);
}

function paper(g, w, h, base) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const r = hashRng(base);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.05)"; g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 1, 1); }
  // worn corners and edge
  g.fillStyle = "rgba(60,40,20,.25)";
  g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h);
}

// The face of a card, repainted whenever its numbers change.
export function paintCard(c, card, { foe = false, hurt = false, boost = 0 } = {}) {
  const g = c.getContext("2d");
  const w = CARD_W, h = CARD_H;
  g.imageSmoothingEnabled = false;
  const base = card.id === "bubble" ? "#b9dfe8" : card.zone === "Drowned" ? "#c6cfba" : foe ? "#cfc5ab" : "#e3dac2";
  paper(g, w, h, base);
  g.fillStyle = ZONES[card.zone]?.hue || "#777";
  g.fillRect(0, 0, w, 5);
  // name
  g.fillStyle = "#1b1a16";
  g.font = "bold 10px monospace";
  g.textBaseline = "top";
  const name = card.name.length > 10 ? card.name.slice(0, 9) + "." : card.name;
  g.fillText(name, 4, 8);
  // cost pips (oxygen)
  for (let i = 0; i < card.cost; i++) {
    g.fillStyle = "#0d3d44"; g.fillRect(w - 9, 19 + i * 7, 6, 6);
    g.fillStyle = "#3fb6c4"; g.fillRect(w - 8, 20 + i * 7, 4, 4);
  }
  // art window
  g.fillStyle = "rgba(10,30,34,.16)"; g.fillRect(5, 20, w - 18, 44);
  if (card.id === "bubble") {
    g.strokeStyle = "#ffffff"; g.lineWidth = 2; g.beginPath(); g.arc(30, 42, 14, 0, 7); g.stroke();
    g.fillStyle = "#fff"; g.fillRect(23, 34, 4, 4);
  } else if (card.phantom) {
    g.fillStyle = "#5a2a2a"; g.font = "bold 26px monospace"; g.fillText("?", 22, 28);
  } else {
    drawCreature(g, card.id, card.zone, 6, 24, 5);
  }
  // sigils
  g.font = "bold 11px monospace"; g.fillStyle = "#3a2f20";
  const sig = (card.sigils || []).map((s) => SIGILS[s].glyph).join(" ");
  g.textAlign = "center"; g.fillText(sig, w / 2, 67); g.textAlign = "left";
  // stats
  g.font = "bold 16px monospace";
  g.fillStyle = boost ? "#2f6d2f" : "#1b1a16";
  g.fillText(String(card.power + boost), 5, h - 20);
  g.fillStyle = hurt ? "#a3271f" : "#1b1a16";
  g.textAlign = "right"; g.fillText(String(card.hp), w - 5, h - 20); g.textAlign = "left";
  g.font = "8px monospace"; g.fillStyle = "rgba(0,0,0,.45)";
  g.fillText("ATK", 5, h - 27); g.textAlign = "right"; g.fillText("HP", w - 5, h - 27); g.textAlign = "left";
}

export function newCardCanvas() { return canvas(CARD_W, CARD_H); }

// Card back: MOTHER's crest on deep-water cloth.
export function cardBack() {
  const c = canvas(CARD_W, CARD_H), g = c.getContext("2d");
  g.fillStyle = "#10262a"; g.fillRect(0, 0, CARD_W, CARD_H);
  for (let y = 0; y < CARD_H; y += 4) for (let x = (y / 4) % 2 * 2; x < CARD_W; x += 4) { g.fillStyle = "rgba(80,160,160,.08)"; g.fillRect(x, y, 2, 2); }
  g.strokeStyle = "#c08a2e"; g.lineWidth = 2; g.strokeRect(4, 4, CARD_W - 8, CARD_H - 8);
  g.beginPath(); g.arc(CARD_W / 2, CARD_H / 2, 14, 0, 7); g.stroke();
  g.fillStyle = "#d9a441"; g.fillRect(CARD_W / 2 - 3, CARD_H / 2 - 3, 6, 6);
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
