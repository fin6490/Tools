// tex.js — the pod's drawn surfaces: the cards, MOTHER's registry, labels, and
// what's beyond the porthole. The cards' creatures are modelled in Blender (art/).
/* global THREE */
import { SIGILS, ZONES, CARDS, COMBOS, combosOf } from "./cards.js?v=n0u";
import { drawText, drawTextC, drawTextR, drawIcon, iconSize, textWidth } from "./font.js?v=n0u";
import { sprite } from "./sprites.js?v=n0u";

export const CARD_W = 88, CARD_H = 124; // texture pixels

function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
export function toTex(c, rep) {
  const t = new THREE.CanvasTexture(c);
  c.tex = t;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = c.width >= 128 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.generateMipmaps = c.width >= 128; t.anisotropy = 4;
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

// ---- the creatures, painted onto the cards as they arrive ----
const ART = new Map();
export function art(id) {
  if (!ART.has(id)) {
    const im = new Image(), rec = { im, ok: false, then: [] }; ART.set(id, rec); im.decoding = "async";
    im.onload = () => { rec.ok = true; for (const f of rec.then.splice(0)) f(); };
    im.onerror = () => { rec.then.length = 0; };
    im.src = `/art/creatures/${id}.webp?v=c1`;
  }
  return ART.get(id);
}
const PAPER = { player: "#e6dabb", foe: "#cdc4ac", Drowned: "#c5ceb6", Machine: "#bcbdb4", Air: "#d2e8ec" };
// card stock: fibres, foxing, a darker edge where hands have been
const STOCK = new Map();
function stock(base, seedStr) {
  const n = parseInt(seedStr.length % 4, 10) + base; if (STOCK.has(n)) return STOCK.get(n);
  const c = canvas(352, 496), g = c.getContext("2d"), r = hashRng(n), w = 352, h = 496;
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h, a = r() * 6.3, l = 2 + r() * 9; g.strokeStyle = r() < 0.55 ? "rgba(70,45,20,.07)" : "rgba(255,255,240,.12)"; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 5; i++) { const x = r() * w, y = r() * h, d = 16 + r() * 60, q = g.createRadialGradient(x, y, d * 0.5, x, y, d); q.addColorStop(0, "rgba(110,76,34,.05)"); q.addColorStop(0.86, "rgba(110,76,34,.13)"); q.addColorStop(1, "rgba(110,76,34,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  const v = g.createRadialGradient(w / 2, h / 2, w * 0.42, w / 2, h / 2, h * 0.66); v.addColorStop(0, "rgba(60,36,12,0)"); v.addColorStop(1, "rgba(60,36,12,.42)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
  STOCK.set(n, c); return c;
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// The face of a card. Everything you need is on it: name, Breath cost (the
// bubbles), portrait, sigil icons, attack (fang) and health (heart).
export function paintCard(c, card, opts = {}) {
  const { foe = false, hurt = false, boost = 0 } = opts, turn = (c.painted = (c.painted || 0) + 1);
  const g = c.getContext("2d"), w = CARD_W, h = CARD_H, S = c.width / w;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(S, S); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  const hue = ZONES[card.zone]?.hue || "#777777", INK = "#231a10", BAD = "#a3271f", GOOD = "#2c6a30";
  const base = card.id === "bubble" ? PAPER.Air : card.zone === "Drowned" ? PAPER.Drowned : card.zone === "Machine" ? PAPER.Machine : foe ? PAPER.foe : PAPER.player;
  g.fillStyle = "#140e08"; g.fillRect(0, 0, w, h);
  g.drawImage(stock(base, card.id), 0.8, 0.8, w - 1.6, h - 1.6);
  // a printed rule all round, broken by the portrait
  g.strokeStyle = foe ? "rgba(120,30,20,.55)" : "rgba(60,42,18,.45)"; g.lineWidth = 0.45; roundRect(g, 2.6, 2.6, w - 5.2, h - 5.2, 2.2); g.stroke();
  // name, squeezed to fit if it would overrun the edge
  const name = (card.short || card.name).toUpperCase(), avail = w - 11, nw = textWidth(name, 1.02);
  g.save(); g.translate(w / 2, 0); if (nw > avail) g.scale(avail / nw, 1); drawTextC(g, name, 0, 5.0, INK, 1.02); g.restore();
  // the portrait: a window on the water this one lives in
  const px = 5, py = 15.5, pw = 78, ph = 58, r = hashRng(card.id + "snow");
  g.save(); roundRect(g, px, py, pw, ph, 2); g.clip();
  const sky = g.createLinearGradient(0, py, 0, py + ph); sky.addColorStop(0, shade(hue, -0.18)); sky.addColorStop(0.45, shade(hue, -0.52)); sky.addColorStop(1, shade(hue, -0.86)); g.fillStyle = sky; g.fillRect(px, py, pw, ph);
  g.globalCompositeOperation = "screen";
  for (let i = 0; i < 4; i++) { const x = px + 6 + r() * pw * 0.9, k = 5 + r() * 9, q = g.createLinearGradient(0, py, 0, py + ph * 0.85); q.addColorStop(0, "rgba(190,235,235,.20)"); q.addColorStop(1, "rgba(190,235,235,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(x, py); g.lineTo(x + k, py); g.lineTo(x + k * 2.2 - 14, py + ph); g.lineTo(x - k * 0.6 - 14, py + ph); g.fill(); }
  const mid = g.createRadialGradient(px + pw / 2, py + ph * 0.5, 2, px + pw / 2, py + ph * 0.5, 36); mid.addColorStop(0, shade(hue, 0.1)); mid.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = 0.42; g.fillStyle = mid; g.fillRect(px, py, pw, ph); g.globalAlpha = 1;
  g.globalCompositeOperation = "source-over";
  const snow = (n, k) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(225,245,245,${(0.12 + r() * 0.4) * k})`; g.beginPath(); g.arc(px + r() * pw, py + r() * ph, 0.12 + r() * 0.38, 0, 7); g.fill(); } };
  snow(26, 1);
  if (card.phantom) {
    for (let i = 0; i < 900; i++) { const v = Math.floor(r() * 120); g.fillStyle = `rgba(${v},${v + 14},${v + 14},.75)`; g.fillRect(px + r() * pw, py + r() * ph, 0.4 + r() * 2.4, 0.35); }
    drawTextC(g, "?", w / 2, py + 12, "#c04a3a", 4.6);
  } else {
    const a = art(card.id);
    if (a.ok) { const k = Math.min((pw - 1) / a.im.naturalWidth, (ph - 1) / a.im.naturalHeight), iw = a.im.naturalWidth * k, ih = a.im.naturalHeight * k; g.shadowColor = "rgba(0,8,10,.55)"; g.shadowBlur = 5 * S; g.shadowOffsetY = 1.6 * S; g.drawImage(a.im, px + (pw - iw) / 2, py + (ph - ih) / 2, iw, ih); g.shadowColor = "transparent"; }
    else {
      // not here yet: a ghost of it for now, and paint again when it comes
      a.then.push(() => { if (c.painted === turn) { paintCard(c, card, opts); if (c.tex) c.tex.needsUpdate = true; } });
      const sp = sprite(card.id); if (sp) { g.globalAlpha = 0.35; g.imageSmoothingEnabled = false; g.drawImage(sp, px + 1, py + 1); g.imageSmoothingEnabled = true; g.globalAlpha = 1; } }
  }
  snow(8, 1.3);
  const vg = g.createRadialGradient(px + pw / 2, py + ph / 2, 26, px + pw / 2, py + ph / 2, 54); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,4,6,.62)"); g.fillStyle = vg; g.fillRect(px, py, pw, ph);
  g.restore();
  g.lineWidth = 1; g.strokeStyle = "#1a120a"; roundRect(g, px, py, pw, ph, 2); g.stroke(); g.lineWidth = 0.35; g.strokeStyle = foe ? "rgba(190,70,50,.8)" : "rgba(200,150,70,.85)"; roundRect(g, px + 0.85, py + 0.85, pw - 1.7, ph - 1.7, 1.4); g.stroke();
  // cost: one bubble per Breath, down the portrait's right edge
  for (let i = 0; i < card.cost; i++) {
    const x = px + pw - 6.2, y = py + 6 + i * 8.2, q = g.createRadialGradient(x - 1.1, y - 1.3, 0.3, x, y, 3.7);
    q.addColorStop(0, "#ffffff"); q.addColorStop(0.35, "#bdeef6"); q.addColorStop(0.8, "#3f9fb4"); q.addColorStop(1, "#155468");
    g.fillStyle = "rgba(0,14,18,.55)"; g.beginPath(); g.arc(x, y + 0.4, 4.3, 0, 7); g.fill(); g.fillStyle = q; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill();
  }
  // sigils: icons, large enough to learn at a glance
  const sig = card.sigils || [], sc = sig.length > 2 ? 1.75 : 2.05, iw = 9 * sc, gap = 4.5;
  let sx = w / 2 - (sig.length * iw + (sig.length - 1) * gap) / 2;
  // sigils that resonate with each other are inked in gold
  const lit = new Set(combosOf(sig).flatMap((k) => [COMBOS[k].a, COMBOS[k].b]));
  for (const s of sig) { const y = 78 + (18.5 - iw) / 2; if (lit.has(s)) { g.fillStyle = "rgba(230,170,40,.28)"; g.beginPath(); g.arc(sx + iw / 2, y + iw / 2, iw * 0.66, 0, 7); g.fill(); } drawIcon(g, s, sx, y, lit.has(s) ? "#9a6208" : "#33271a", sc); sx += iw + gap; }
  if (!sig.length) { g.fillStyle = "rgba(50,36,16,.32)"; g.fillRect(24, 87, w - 48, 0.5); g.beginPath(); g.moveTo(w / 2 - 2.6, 87.2); g.lineTo(w / 2, 84.8); g.lineTo(w / 2 + 2.6, 87.2); g.lineTo(w / 2, 89.6); g.fill(); }
  // attack and health
  const atk = card.power + boost; g.fillStyle = "rgba(50,36,16,.28)"; g.fillRect(7, 99.4, w - 14, 0.4);
  drawIcon(g, "attack", 6.5, 103.5, boost ? GOOD : "#4a3420", 1.95); drawText(g, String(atk), 21.5, 103.2, boost ? GOOD : INK, 2.05);
  drawIcon(g, "health", w - 20.2, 103.5, hurt ? BAD : "#8e2a22", 1.95); drawTextR(g, String(card.hp), w - 21.8, 103.2, hurt ? BAD : INK, 2.05);
  // MOTHER's cards carry her stamp
  if (foe) { g.save(); g.translate(w / 2, 110.4); g.rotate(-0.14); g.globalAlpha = 0.72; g.strokeStyle = "#9a2418"; g.lineWidth = 0.8; g.beginPath(); g.arc(0, 0, 6.4, 0, 7); g.stroke(); g.lineWidth = 0.35; g.beginPath(); g.arc(0, 0, 5.2, 0, 7); g.stroke(); drawTextC(g, "M", 0.1, -3.9, "#9a2418", 1.1); g.restore(); }
  g.setTransform(1, 0, 0, 1, 0, 0);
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

export function newCardCanvas(k = 4) { return canvas(CARD_W * k, CARD_H * k); }
export function newRegCanvas() { return canvas(REG_W, REG_H); }

// Card back: MOTHER's crest, brass on deep-water cloth.
export function cardBack() {
  const k = 4, c = canvas(CARD_W * k, CARD_H * k), g = c.getContext("2d"), w = CARD_W, h = CARD_H, cx = w / 2, cy = h / 2; g.scale(k, k);
  g.fillStyle = "#120c07"; g.fillRect(0, 0, w, h);
  const q = g.createRadialGradient(cx, cy, 6, cx, cy, 76); q.addColorStop(0, "#1d4a4c"); q.addColorStop(1, "#091a1e"); g.fillStyle = q; g.fillRect(0.8, 0.8, w - 1.6, h - 1.6);
  g.strokeStyle = "rgba(120,200,196,.13)"; g.lineWidth = 0.35;
  for (let y = -4; y < h + 8; y += 6) for (let x = (y / 6) % 2 ? 0 : 5; x < w + 8; x += 10) for (const r of [5, 3.2, 1.5]) { g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.stroke(); }
  const brass = g.createLinearGradient(0, 0, w, h); brass.addColorStop(0, "#f0cd7c"); brass.addColorStop(0.5, "#a8742a"); brass.addColorStop(1, "#e0b45c"); g.strokeStyle = g.fillStyle = brass;
  g.lineWidth = 1.1; roundRect(g, 4, 4, w - 8, h - 8, 3); g.stroke(); g.lineWidth = 0.4; roundRect(g, 6.2, 6.2, w - 12.4, h - 12.4, 2); g.stroke();
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, r1 = i % 2 ? 25 : 29; g.beginPath(); g.moveTo(cx + Math.cos(a - 0.035) * 21, cy + Math.sin(a - 0.035) * 21); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a + 0.035) * 21, cy + Math.sin(a + 0.035) * 21); g.fill(); }
  g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, 19.5, 0, 7); g.stroke(); g.lineWidth = 0.5; g.beginPath(); g.arc(cx, cy, 16.6, 0, 7); g.stroke();
  const eye = g.createRadialGradient(cx - 3, cy - 4, 1, cx, cy, 13.5); eye.addColorStop(0, "#fff0c0"); eye.addColorStop(0.3, "#eeb246"); eye.addColorStop(0.8, "#8a4a10"); eye.addColorStop(1, "#3a1c04"); g.fillStyle = eye; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill();
  g.fillStyle = "#1c0d02"; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); g.fillStyle = "rgba(255,250,230,.9)"; g.beginPath(); g.ellipse(cx - 4.4, cy - 5, 2.4, 1.5, -0.7, 0, 7); g.fill();
  drawTextC(g, "THALASSA", cx, h - 21, "#dcae5c", 0.92); drawTextC(g, "HOUSING", cx, 14, "#dcae5c", 0.92);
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
    // chalked onto the felt: corners and a faint ring
    const c = canvas(288, 400), g = c.getContext("2d"); g.strokeStyle = "rgba(236,226,196,.55)"; g.lineWidth = 3.5; g.lineCap = "round";
    for (const [x, y, dx, dy] of [[14, 14, 1, 1], [274, 14, -1, 1], [14, 386, 1, -1], [274, 386, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * 44); g.quadraticCurveTo(x, y, x + dx * 10, y); g.lineTo(x + dx * 44, y); g.stroke(); }
    g.strokeStyle = "rgba(236,226,196,.20)"; g.lineWidth = 2; roundRect(g, 14, 14, 260, 372, 12); g.stroke(); g.beginPath(); g.arc(144, 200, 46, 0, 7); g.stroke();
    return toTex(c);
  },
  label: (text, w = 128, h = 24, color = "#d9a441") => {
    const c = canvas(w * 4, h * 4), g = c.getContext("2d"); g.scale(4, 4);
    g.font = '600 17px "Zilla Slab", Georgia, serif'; g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; if ("letterSpacing" in g) g.letterSpacing = "2px";
    g.fillText(text, w / 2, h / 2 + 1, w - 4);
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
