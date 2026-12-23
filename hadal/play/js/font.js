// font.js — the lettering and symbols on everything drawn in the pod: cards, the
// chart, plates. A slab face for words, and HADAL's own symbols (icons.js).
// Sizes are in the drawing's own units; scale 1 is a capital about 7 units high.
import { ICONS } from "./icons.js?v=n0p";

const FACE = '"Zilla Slab", Rockwell, "Roboto Slab", Georgia, serif', SIZE = 10.2;
const probe = document.createElement("canvas").getContext("2d");
const font = (scale) => `600 ${SIZE * scale}px ${FACE}`;
export const fontReady = Promise.all(["600 20px", "400 20px"].map((f) => document.fonts?.load(`${f} "Zilla Slab"`))).catch(() => {});
export function textWidth(s, scale = 1) { probe.font = font(10); return (probe.measureText(String(s).toUpperCase()).width / 10) * scale; }

export function drawText(g, s, x, y, color = "#1b1a16", scale = 1, align = "left") {
  g.save(); g.fillStyle = color; g.font = font(scale); g.textAlign = align; g.textBaseline = "alphabetic";
  g.fillText(String(s).toUpperCase(), x, y + 6.9 * scale); g.restore();
}
export function drawTextC(g, s, cx, y, color, scale = 1) { drawText(g, s, cx, y, color, scale, "center"); }
export function drawTextR(g, s, rx, y, color, scale = 1) { drawText(g, s, rx, y, color, scale, "right"); }

// Word-wrap to a width in characters; returns lines.
export function wrap(s, chars) {
  const out = []; let line = "";
  for (const w of String(s).split(/\s+/)) {
    if (!w) continue;
    if ((line + " " + w).trim().length > chars) { if (line) out.push(line); line = w; } else line = (line + " " + w).trim();
  }
  if (line) out.push(line);
  return out;
}

// ---- symbols: sigils, attack, health, bubble, the chart's stops ----
const PATHS = {};
export const iconSize = (name) => (!ICONS[name] ? 0 : name === "bubble" ? 5 : name === "attack" || name === "health" ? 7 : name.startsWith("n_") ? 11 : 9);
export function drawIcon(g, name, x, y, color, scale = 1) {
  if (!ICONS[name]) return;
  const p = (PATHS[name] ||= new Path2D(ICONS[name])), k = (iconSize(name) * scale) / 24;
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = color; g.fill(p, "evenodd"); g.restore();
}

// A canvas you draw on in small units that's really much finer, so lettering and
// dials are sharp when you walk up to them.
export function fine(w, h) {
  const k = Math.max(1, Math.min(12, Math.ceil(512 / Math.max(w, h)))), c = document.createElement("canvas"); c.width = w * k; c.height = h * k;
  c.getContext("2d").scale(k, k); return c;
}
// Paint with wear on it: faint streaks, scuffs and a darker rim, in place of a flat colour.
export function worn(g, w, h, base, n = 200) {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const u = Math.max(w, h) / 100;
  for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * h, l = Math.random() * 5 * u; g.strokeStyle = Math.random() < 0.55 ? "rgba(0,0,0,.10)" : "rgba(255,255,255,.07)"; g.lineWidth = (0.15 + Math.random() * 0.5) * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * u, y + l); g.stroke(); }
  for (let i = 0; i < 7; i++) { const x = Math.random() * w, y = Math.random() * h, r = (6 + Math.random() * 20) * u, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(40,24,10,.13)"); q.addColorStop(1, "rgba(40,24,10,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(10,6,2,.38)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
}
