// tex.js — every texture in HADAL is painted here on small canvases and shown
// with nearest-neighbour filtering, so the pod reads as chunky pixel art.
/* global THREE */
import { SIGILS, ZONES, CARDS, COMBOS, combosOf } from "./cards.js?v=n0k";
import { drawText, drawTextC, drawTextR, drawIcon, iconSize, textWidth, wrap } from "./font.js?v=n0k";
import { sprite } from "./sprites.js?v=n0k";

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
  // name — squeezed horizontally to fit the card if it would overrun the edge
  const name = (card.short || card.name).toUpperCase();
  const avail = w - 6, nw = textWidth(name, 1);
  if (nw > avail) {
    g.save(); g.translate(w / 2, 0); g.scale(avail / nw, 1);
    drawText(g, name, -nw / 2, 5, "#1b1a16", 1);
    g.restore();
  } else {
    drawTextC(g, name, w / 2, 5, "#1b1a16");
  }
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
  // sigils that resonate with each other are inked in gold
  const lit = new Set(combosOf(sig).flatMap((k) => [COMBOS[k].a, COMBOS[k].b]));
  for (const s of sig) { drawIcon(g, s, Math.round(sx), 79, lit.has(s) ? "#a8700c" : "#2e261a", sc); sx += iw + gap; }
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
// The back of a card: MOTHER's registry plate. Drawn at 5× the card face in
// a plain, readable typeface (not the pixel font), and shrunk to fit so no
// line ever runs off the edge.
export const REG_W = 440, REG_H = 620;
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
function wrapPx(g, text, maxW) {
  const out = []; let line = "";
  for (const w of String(text).split(/\s+/)) {
    if (!w) continue;
    const t = line ? line + " " + w : w;
    if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
export function paintRegistry(c, card, { foe = false } = {}) {
  const g = c.getContext("2d"), w = REG_W, h = REG_H, pad = 34, inner = w - pad * 2;
  const brass = "#c08a2e", cream = "#efe6cc", soft = "#a9b8b2", amber = "#f0c46a";
  // plate: deep-water cloth, double brass border
  g.fillStyle = "#1a140e"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#10262a"; g.fillRect(4, 4, w - 8, h - 8);
  g.fillStyle = "rgba(80,160,160,.06)";
  for (let y = 6; y < h - 6; y += 5) for (let x = 6 + (y % 10 ? 0 : 2); x < w - 6; x += 5) g.fillRect(x, y, 2, 2);
  g.strokeStyle = brass; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28);
  g.strokeStyle = "#7a5a1e"; g.lineWidth = 2; g.strokeRect(22, 22, w - 44, h - 44);

  const sig = card.sigils || [];
  const extra = [];
  if (card.id === "bubble") extra.push(["bubble", card.puff > 1 ? "Double Bubble" : "Bubble", `Pop it on the board for ${card.puff || 1} Breath. If something kills it, it bursts: ${card.puff || 1} Breath next turn.`]);
  if (card.talks) extra.push([null, "Drowned", "She talks to you while she is on the table."]);
  if (card.id === "dredger") extra.push([null, "Dredge", "Every few turns it drags your strongest creature over to MOTHER's side."]);
  for (const id of sig) if (SIGILS[id]) extra.push([id, SIGILS[id].name, SIGILS[id].text]);
  for (const k of combosOf(sig)) extra.push([null, `✧ ${COMBOS[k].name}`, COMBOS[k].text]);
  const mods = [];
  if (card.fused) mods.push(`fused from ${card.fused}`);
  if (card.pressed) mods.push(`pressed ${card.pressed}×`);
  if (card.grafted) mods.push(`grafted ${card.grafted}×`);
  if (card.mutated) mods.push(`mutated ${card.mutated}×`);
  if (card.moulted) mods.push(`moulted ${card.moulted}×`);
  if (card.cloned) mods.push("a copy");
  if (card.mutant) mods.push("a mutant");
  const flav = card.phantom ? "It flickers when you look at it." : card.id === "bubble" ? "" : CARDS[card.id]?.flavour || "";

  // lay out at a given size; shrink until it fits
  const layout = (k, draw) => {
    let y = 40;
    g.textAlign = "center"; g.textBaseline = "top";
    g.font = `700 ${Math.round(14 * k)}px ${SANS}`;
    const head = foe ? "PROPERTY OF THALASSA HOUSING" : "THALASSA MARINE REGISTRY";
    let hs = 14 * k; while (g.measureText(head).width > inner && hs > 9) { hs -= 0.5; g.font = `700 ${hs}px ${SANS}`; }
    if (draw) { g.fillStyle = foe ? "#e0705a" : brass; g.fillText(head, w / 2, y); }
    y += hs + 12 * k;
    let ns = 34 * k; g.font = `700 ${ns}px ${SERIF}`;
    while (g.measureText(card.name).width > inner && ns > 16) { ns -= 1; g.font = `700 ${ns}px ${SERIF}`; }
    if (draw) { g.fillStyle = cream; g.fillText(card.name, w / 2, y); }
    y += ns + 6 * k;
    g.font = `italic ${Math.round(17 * k)}px ${SERIF}`;
    if (draw) { g.fillStyle = ZONES[card.zone]?.hue ? lighten(ZONES[card.zone].hue) : soft; g.fillText(card.zone === "Machine" || card.zone === "Air" || card.zone === "Drowned" ? card.zone : `${card.zone} zone`, w / 2, y); }
    y += 17 * k + 16 * k;
    // stats: three boxes
    const bw = (inner - 20) / 3, bh = 62 * k;
    [["bubble", "BREATH", card.cost, "#9fd6e0"], ["attack", "ATTACK", card.power, "#e9dcc0"], ["health", "HEALTH", card.hp, "#e06a5a"]].forEach(([ic, lab, v, col], i) => {
      const x = pad + i * (bw + 10);
      if (!draw) return;
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x, y, bw, bh);
      g.strokeStyle = "rgba(192,138,46,.6)"; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
      const sc = Math.max(2, Math.round(3 * k)), isz = iconSize(ic) * sc;
      g.font = `700 ${Math.round(30 * k)}px ${SANS}`; g.textAlign = "left";
      const tw = g.measureText(String(v)).width, tot = isz + 8 + tw, x0 = x + (bw - tot) / 2;
      drawIcon(g, ic, Math.round(x0), Math.round(y + 10 * k + (30 * k - isz) / 2), col, sc);
      g.fillStyle = cream; g.fillText(String(v), x0 + isz + 8, y + 8 * k);
      g.textAlign = "center"; g.font = `600 ${Math.round(11 * k)}px ${SANS}`; g.fillStyle = soft;
      g.fillText(lab, x + bw / 2, y + bh - 16 * k);
    });
    y += bh + 20 * k;
    // powers
    g.textAlign = "left";
    if (!extra.length) {
      g.font = `italic ${Math.round(18 * k)}px ${SERIF}`;
      if (draw) { g.fillStyle = soft; g.textAlign = "center"; g.fillText("No special powers.", w / 2, y); g.textAlign = "left"; }
      y += 18 * k + 14 * k;
    }
    const isc = Math.max(2, Math.round(3 * k)), box = 9 * isc + 10;
    for (const [ic, name, text] of extra) {
      const tx = pad + box + 12, tw = w - pad - tx;
      g.font = `700 ${Math.round(19 * k)}px ${SANS}`;
      if (draw) {
        if (ic) { g.fillStyle = "#d8d0b8"; g.fillRect(pad, y, box, box); drawIcon(g, ic, pad + 5 + Math.floor((9 - iconSize(ic)) * isc / 2), y + 5 + Math.floor((9 - iconSize(ic)) * isc / 2), "#1b1a16", isc); }
        g.fillStyle = amber; g.fillText(name, tx, y);
      }
      let ty = y + 19 * k + 5;
      g.font = `${Math.round(17 * k)}px ${SANS}`;
      for (const l of wrapPx(g, text, tw)) { if (draw) { g.fillStyle = cream; g.fillText(l, tx, ty); } ty += 22 * k; }
      y = Math.max(y + box, ty) + 14 * k;
    }
    if (mods.length) {
      g.font = `${Math.round(16 * k)}px ${SANS}`;
      for (const l of wrapPx(g, "This one has been " + mods.join(", ") + ".", inner)) { if (draw) { g.fillStyle = "#9fd6e0"; g.fillText(l, pad, y); } y += 21 * k; }
      y += 8 * k;
    }
    // flavour sits at the foot
    g.font = `italic ${Math.round(17 * k)}px ${SERIF}`;
    const fl = flav ? wrapPx(g, flav, inner - 10) : [];
    const fh = fl.length * 22 * k;
    const fy = Math.max(y + 6, h - 40 - fh);
    if (draw && fl.length) {
      g.fillStyle = "rgba(192,138,46,.5)"; g.fillRect(w / 2 - 40, fy - 12, 80, 2);
      g.fillStyle = soft; g.textAlign = "center"; fl.forEach((l, i) => g.fillText(l, w / 2, fy + i * 22 * k)); g.textAlign = "left";
    }
    return fy + fh;
  };
  let k = 1.35;
  while (k > 0.6 && layout(k, false) > h - 36) k -= 0.05;
  layout(k, true);
}
function lighten(hex) {
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.min(255, Math.round(v + (255 - v) * 0.35));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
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
// What you see through the porthole changes with the depth, and with whatever
// is out there with you. view: snow | glow | chimneys | city | dark, or a boss's
// cable | lure | smoke | sparks | eye.
const PORT_SKY = {
  snow: ["#0f4148", "#020a0c"], glow: ["#0c2a4a", "#01040a"], chimneys: ["#4a1c0c", "#0a0302"], city: ["#24402c", "#030805"], dark: ["#160606", "#010000"],
  cable: ["#0f4148", "#020a0c"], lure: ["#06080c", "#000000"], smoke: ["#5a200a", "#0a0201"], sparks: ["#1c3424", "#020503"], eye: ["#100202", "#000000"],
};
export function portholeView() {
  const c = canvas(48, 48), g = c.getContext("2d");
  const tex = toTex(c);
  const snow = Array.from({ length: 26 }, () => [rnd() * 48, rnd() * 48, 0.2 + rnd() * 0.5]);
  const lights = Array.from({ length: 10 }, () => [rnd() * 48, rnd() * 48, rnd() * 6]);
  const puffs = Array.from({ length: 7 }, (_, i) => [14 + rnd() * 20, 48 - i * 7, 3 + rnd() * 3]);
  let shape = null, t = 0, flash = 0;
  const px = (x, y, k) => { g.fillStyle = k; g.fillRect(Math.floor(x), Math.floor(y), 1, 1); };
  const chimneys = (tips) => {
    for (const [x, w, h] of [[8, 6, 18], [22, 8, 26], [38, 5, 14]]) {
      g.fillStyle = "#0a0504"; g.fillRect(x, 48 - h, w, h); g.fillRect(x - 1, 48 - h + 3, w + 2, 2);
      if (tips) { g.fillStyle = (t * 0.004 + x) % 2 < 1 ? "#ff8a3a" : "#ffb060"; g.fillRect(x + 1, 48 - h - 1, w - 2, 1); }
    }
  };
  const city = () => {
    for (const [x, w, h] of [[2, 10, 22], [14, 7, 30], [24, 12, 18], [38, 9, 26]]) {
      g.fillStyle = "#040806"; g.fillRect(x, 48 - h, w, h);
      for (let yy = 48 - h + 3; yy < 46; yy += 4) for (let xx = x + 2; xx < x + w - 1; xx += 3) if (((xx * 7 + yy * 13) % 11) === 0) px(xx, yy, Math.sin(t * 0.002 + xx) > -0.6 ? "#e0c060" : "#5a4a20");
    }
  };
  const api = {
    tex, view: "snow",
    pass() { shape = { x: -20, y: 14 + rnd() * 16, v: 0.06 + rnd() * 0.05 }; },
    flash() { flash = 1; },
    draw(dt, fog = 0) {
      t += dt;
      const v = api.view, sky = PORT_SKY[v] || PORT_SKY.snow;
      const gr = g.createRadialGradient(18, 16, 2, 24, 24, 30);
      gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]);
      g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
      if (v === "chimneys" || v === "smoke") chimneys(true);
      if (v === "city" || v === "sparks") city();
      if (v === "smoke") {
        for (const p of puffs) { p[1] -= dt * 0.006; p[2] += dt * 0.0012; if (p[1] < -8) { p[1] = 30; p[2] = 3; p[0] = 22 + rnd() * 8; }
          g.fillStyle = "#120806"; g.beginPath(); g.arc(p[0] + Math.sin(t * 0.001 + p[1]) * 2, p[1], p[2], 0, 7); g.fill(); }
      }
      // marine snow; warm sparks rise in the vents
      const up = v === "chimneys" || v === "smoke";
      const dens = v === "dark" || v === "eye" || v === "lure" ? 8 : 26;
      for (let i = 0; i < dens; i++) { const p = snow[i]; p[1] += (up ? -1 : 1) * p[2] * dt * 0.01; if (p[1] > 48) p[1] = 0; if (p[1] < 0) p[1] = 48;
        px(p[0], p[1], up ? (i % 3 ? "#e07030" : "#ffc070") : v === "city" || v === "sparks" ? "#9a9" : "#9cc"); }
      if (v === "glow") for (const l of lights) { const on = Math.sin(t * 0.002 + l[2]) > 0.4; if (on) { px(l[0], l[1], "#7ae0ff"); px(l[0] + 1, l[1], "#2a8aa0"); } }
      if (v === "cable") { // the Dredger's cable, taut and swaying
        const x = 30 + Math.sin(t * 0.0012) * 4;
        g.fillStyle = "#2a2418"; g.fillRect(Math.floor(x), 0, 2, 48);
        for (let y = (t * 0.02) % 6; y < 48; y += 6) px(x, y, "#6a5a3a");
      }
      if (v === "lure") { // a lamp, far off, with nothing visible under it
        const x = 24 + Math.sin(t * 0.0006) * 10, y = 18 + Math.cos(t * 0.0009) * 5, k = 0.6 + 0.4 * Math.sin(t * 0.004);
        g.fillStyle = `rgba(255,215,106,${0.18 * k})`; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
        g.fillStyle = `rgba(255,235,160,${0.6 * k})`; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
        px(x, y, "#fff4c0");
      }
      if (v === "sparks" && rnd() < 0.01) flash = 1;
      if (v === "eye") { // a red ring, watching
        const k = 0.5 + 0.5 * Math.sin(t * 0.0015);
        g.strokeStyle = `rgba(200,40,30,${0.4 + 0.5 * k})`; g.lineWidth = 2; g.beginPath(); g.arc(24, 24, 10, 0, 7); g.stroke();
        g.fillStyle = `rgba(255,80,60,${0.5 * k})`; g.beginPath(); g.arc(24, 24, 3, 0, 7); g.fill();
      }
      if (shape && v !== "eye") {
        shape.x += shape.v * dt;
        g.fillStyle = "#010506";
        g.beginPath(); g.ellipse(shape.x, shape.y, 16, 5, 0, 0, 7); g.fill();
        g.fillRect(Math.floor(shape.x) - 22, Math.floor(shape.y) - 3, 7, 6);
        g.fillStyle = "#f3c25a"; g.fillRect(Math.floor(shape.x) + 10, Math.floor(shape.y) - 2, 1, 1);
        if (shape.x > 80) shape = null;
      }
      if (flash > 0) { // a welding arc somewhere out in the city
        g.fillStyle = `rgba(200,230,255,${flash * 0.8})`; g.fillRect(0, 0, 48, 48);
        for (let i = 0; i < 6; i++) px(30 + rnd() * 10, 20 + rnd() * 10, "#ffffff");
        flash = Math.max(0, flash - dt * 0.006);
      }
      if (fog > 0) { g.fillStyle = `rgba(190,210,205,${fog})`; g.fillRect(0, 0, 48, 48); }
      tex.needsUpdate = true;
    },
  };
  return api;
}

export { CARDS };
