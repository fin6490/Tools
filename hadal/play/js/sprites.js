// sprites.js — a portrait for every creature. Each is sketched with simple
// shapes on a small canvas, then snapped to its own palette and outlined, so
// it reads as hand-placed pixel art. Facing right, on a 76×56 canvas.
export const SW = 76, SH = 56;

function make(draw) {
  const c = document.createElement("canvas"); c.width = SW; c.height = SH;
  const g = c.getContext("2d");
  const pal = new Set();
  const col = (k) => { pal.add(k); return k; };
  const h = {
    e: (x, y, rx, ry, k, rot = 0) => { g.fillStyle = col(k); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); },
    c: (x, y, r, k) => { g.fillStyle = col(k); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); },
    p: (pts, k) => { g.fillStyle = col(k); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); },
    l: (x1, y1, x2, y2, w, k) => { g.strokeStyle = col(k); g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); },
    pl: (pts, w, k) => { g.strokeStyle = col(k); g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); },
    q: (pts, w, k) => { // smooth curve through points
      g.strokeStyle = col(k); g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(...pts[0]);
      for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
      g.lineTo(...pts[pts.length - 1]); g.stroke();
    },
    d: (x, y, k) => { g.fillStyle = col(k); g.fillRect(Math.round(x), Math.round(y), 1, 1); },
    r: (x, y, w, hh, k) => { g.fillStyle = col(k); g.fillRect(x, y, w, hh); },
  };
  draw(h);
  // snap every pixel to the palette, drop soft edges, then outline
  const P = [...pal].map((k) => { const n = parseInt(k.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; });
  const img = g.getImageData(0, 0, SW, SH), d = img.data;
  const solid = new Uint8Array(SW * SH);
  for (let i = 0; i < SW * SH; i++) {
    const a = d[i * 4 + 3];
    if (a < 120) { d[i * 4 + 3] = 0; continue; }
    const r = d[i * 4] * 255 / a, gg = d[i * 4 + 1] * 255 / a, b = d[i * 4 + 2] * 255 / a;
    let best = P[0], bd = 1e9;
    for (const p of P) { const dd = (p[0] - r) ** 2 + (p[1] - gg) ** 2 + (p[2] - b) ** 2; if (dd < bd) { bd = dd; best = p; } }
    d[i * 4] = best[0]; d[i * 4 + 1] = best[1]; d[i * 4 + 2] = best[2]; d[i * 4 + 3] = 255;
    solid[i] = 1;
  }
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const i = y * SW + x; if (solid[i]) continue;
    if ((x > 0 && solid[i - 1]) || (x < SW - 1 && solid[i + 1]) || (y > 0 && solid[i - SW]) || (y < SH - 1 && solid[i + SW])) {
      d[i * 4] = 10; d[i * 4 + 1] = 12; d[i * 4 + 2] = 12; d[i * 4 + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

const DRAW = {
  krill: (h) => {
    const segs = [];
    for (let i = 0; i < 8; i++) { const t = i / 7; segs.push([12 + i * 6.5, 36 - Math.sin(t * Math.PI) * 12]); }
    h.p([[12, 36], [3, 28], [5, 36], [3, 44]], "#c0583f");
    for (const [x, y] of segs) { h.l(x, y + 3, x - 3, y + 10, 1, "#c0583f"); }
    for (const [x, y] of segs) h.e(x, y, 4.5, 5, "#e07a5f");
    for (const [x, y] of segs) h.e(x, y - 2.5, 3, 1.4, "#f4b39a");
    h.e(62, 32, 6, 5, "#e07a5f");
    h.c(64, 30, 1.6, "#111111");
    h.q([[66, 30], [70, 18], [75, 10]], 1, "#f4b39a");
    h.q([[66, 32], [72, 26], [75, 22]], 1, "#f4b39a");
  },
  lanternfish: (h) => {
    h.p([[16, 30], [3, 19], [7, 30], [3, 41]], "#3e5a80");
    h.p([[30, 22], [37, 13], [42, 22]], "#3e5a80");
    h.e(37, 30, 24, 10, "#5a7aa0");
    h.e(39, 35, 20, 4.5, "#b8c8d8");
    h.p([[32, 37], [28, 45], [37, 39]], "#3e5a80");
    h.c(54, 27, 5.5, "#e8e8e8"); h.c(55, 27, 3, "#111111");
    h.l(57, 33, 61, 32, 1, "#2a3a50");
    for (let i = 0; i < 6; i++) h.c(22 + i * 6, 37, 1.3, "#7ff3ff");
    h.c(49, 33, 1.3, "#7ff3ff");
  },
  hermit: (h) => {
    for (let i = 0; i < 3; i++) { h.l(30 - i * 4, 40, 22 - i * 5, 50, 2, "#b8452f"); h.l(46 + i * 4, 40, 54 + i * 5, 50, 2, "#b8452f"); }
    h.e(18, 40, 8, 5.5, "#c9553a"); h.e(13, 37, 4, 2.5, "#e07a5f");
    h.e(58, 43, 6, 4, "#c9553a");
    h.c(38, 25, 18, "#8a6a2c");
    h.c(38, 25, 15, "#c49a46");
    h.c(38, 25, 8, "#22363a"); h.c(35, 22, 2.5, "#7fb3b8");
    for (const a of [0, 1.57, 3.14, 4.71]) h.c(38 + Math.cos(a) * 12, 25 + Math.sin(a) * 12, 1.4, "#f0d890");
    h.l(26, 38, 22, 30, 1, "#c9553a"); h.c(22, 29, 2, "#111111");
  },
  cuttlefish: (h) => {
    h.e(42, 28, 27, 13, "#c08aaa");
    h.e(42, 28, 24, 10.5, "#8a5a7a");
    for (let x = 28; x < 64; x += 6) h.l(x, 20, x + 3, 36, 1.4, "#5e3452");
    for (let i = 0; i < 5; i++) h.q([[18, 28], [10, 24 + i * 2], [3, 20 + i * 4]], 2, "#8a5a7a");
    h.e(20, 26, 5, 4, "#e0d080");
    h.pl([[17, 25], [19, 27], [20, 25], [21, 27], [23, 25]], 1, "#111111");
  },
  pufferfish: (h) => {
    for (let a = 0; a < Math.PI * 2; a += 0.42) h.l(37 + Math.cos(a) * 15, 30 + Math.sin(a) * 15, 37 + Math.cos(a) * 23, 30 + Math.sin(a) * 23, 1.3, "#8a7a3a");
    h.c(37, 30, 18, "#d8c060");
    h.e(37, 37, 14, 8, "#f0e4a8");
    for (const [x, y] of [[28, 20], [33, 16], [40, 19], [26, 27], [45, 22], [36, 24]]) h.c(x, y, 1.4, "#8a7a3a");
    h.p([[18, 26], [10, 20], [11, 34]], "#c0a040");
    h.c(47, 25, 4.5, "#ffffff"); h.c(48, 25, 2.2, "#111111");
    h.c(55, 32, 2.2, "#a05a3a");
    h.e(31, 34, 4, 6, "#c0a040");
  },
  hagfish: (h) => {
    h.q([[5, 42], [16, 28], [30, 40], [44, 30], [58, 27], [68, 29]], 8, "#9a7a7a");
    h.q([[5, 43], [16, 30], [30, 42], [44, 32], [58, 29], [66, 31]], 3, "#c8a8a8");
    for (const [x, y] of [[69, 26], [70, 30], [69, 33]]) h.l(67, 29, x + 4, y + 1, 1, "#d8b8b8");
    for (const [x, y] of [[20, 46], [34, 48], [50, 40], [12, 50]]) h.c(x, y, 1.6, "#bfe6d0");
    for (let i = 0; i < 6; i++) h.d(18 + i * 8, 34 + (i % 2) * 3, "#5a4040");
  },
  moray: (h) => {
    h.e(12, 30, 11, 17, "#3a4a44"); h.e(12, 30, 8, 14, "#0e1514");
    h.l(14, 36, 40, 30, 13, "#6a7a2a");
    h.e(48, 26, 15, 10, "#7a8a34");
    for (const [x, y] of [[22, 33], [30, 28], [36, 34], [44, 22], [52, 20], [40, 28]]) h.c(x, y, 1.5, "#4a5a1a");
    h.p([[50, 30], [70, 24], [66, 38]], "#2a0a0a");
    for (let i = 0; i < 5; i++) { h.d(53 + i * 3.4, 29 - i * 1.1, "#f0f0e0"); h.d(53 + i * 2.8, 32 + i * 1.1, "#f0f0e0"); }
    h.c(51, 20, 2.6, "#f0e080"); h.c(51.5, 20, 1.2, "#111111");
  },
  angler: (h) => {
    h.c(54, 11, 6, "#7a6a2a");
    h.q([[30, 18], [36, 4], [48, 6], [54, 11]], 1.4, "#5a4a5a");
    h.c(54, 11, 3.2, "#ffd76a");
    h.c(34, 33, 19, "#3a3040");
    h.p([[18, 38], [60, 30], [58, 48], [24, 50]], "#2a2230");
    h.p([[26, 38], [58, 32], [54, 44], [28, 46]], "#110608");
    for (let i = 0; i < 7; i++) { const x = 28 + i * 4.3; h.p([[x, 38 - i * 0.8], [x + 2, 38 - i * 0.8], [x + 1, 42 - i * 0.8]], "#e8e4d8"); h.p([[x, 46 - i * 0.3], [x + 2, 46 - i * 0.3], [x + 1, 42 - i * 0.3]], "#e8e4d8"); }
    h.c(40, 24, 3, "#c0d0a0"); h.c(40.5, 24, 1.3, "#111111");
    h.p([[16, 30], [6, 22], [8, 40]], "#2a2230");
  },
  siphonophore: (h) => {
    for (let i = 0; i < 6; i++) {
      const x = 12 + i * 10, y = 8 + i * 7;
      h.q([[x - 1, y + 3], [x - 5, y + 10], [x - 1, y + 16], [x - 4, y + 22]], 1, "#c06080");
    }
    for (let i = 0; i < 6; i++) {
      const x = 12 + i * 10, y = 8 + i * 7;
      h.e(x, y, 5.5, 4.5, "#e08aa0"); h.e(x, y - 1, 3, 2, "#f8c8d8");
      h.d(x + 2, y + 1, "#fff0f8");
    }
    for (const [x, y] of [[20, 34], [30, 44], [44, 50], [8, 26]]) h.d(x, y, "#ffe0f0");
  },
  isopod: (h) => {
    for (let i = 0; i < 7; i++) { const x = 20 + i * 6; h.l(x, 22, x - 3, 13, 1.4, "#8a8090"); h.l(x, 38, x - 3, 47, 1.4, "#8a8090"); }
    h.e(38, 30, 25, 14, "#a8a0b8");
    h.e(38, 26, 22, 7, "#c8c0d4");
    for (let x = 20; x <= 56; x += 5) h.l(x, 18, x, 42, 1, "#6e6480");
    h.e(63, 30, 6, 10, "#9890a8");
    h.l(66, 25, 75, 17, 1, "#9890a8"); h.l(66, 35, 75, 43, 1, "#9890a8");
    h.c(65, 24, 1.4, "#222222"); h.c(65, 36, 1.4, "#222222");
    h.p([[13, 22], [4, 30], [13, 38]], "#8a8098");
  },
  gulper: (h) => {
    h.q([[38, 34], [26, 38], [16, 44], [6, 48]], 2, "#2a2a35");
    h.c(5, 49, 2.2, "#ff6aa0");
    h.p([[34, 30], [74, 4], [74, 54]], "#3a3a48");
    h.p([[40, 30], [72, 9], [72, 50]], "#1a0e16");
    h.l(40, 30, 72, 9, 1, "#5a5a6a");
    h.e(36, 30, 7, 6, "#2a2a35");
    h.c(36, 27, 1.8, "#c0c0ff");
  },
  vampsquid: (h) => {
    h.e(30, 11, 5, 3, "#8a2a34", -0.4); h.e(46, 11, 5, 3, "#8a2a34", 0.4);
    h.p([[38, 8], [58, 26], [62, 44], [50, 40], [38, 48], [26, 40], [14, 44], [18, 26]], "#5a141e");
    h.p([[38, 18], [52, 30], [50, 38], [38, 42], [26, 38], [24, 30]], "#8a2a34");
    for (const x of [16, 28, 38, 48, 60]) h.d(x, x === 38 ? 47 : 42, "#f0e8e8");
    h.c(32, 22, 4.5, "#4ab0e0"); h.c(44, 22, 4.5, "#4ab0e0");
    h.c(32, 22, 2, "#0a1a2a"); h.c(44, 22, 2, "#0a1a2a");
  },
  frilled: (h) => {
    h.p([[10, 32], [2, 24], [4, 40]], "#5a4a3a");
    h.l(10, 32, 54, 28, 10, "#6a5a4a");
    h.l(12, 35, 52, 31, 3, "#8a7a6a");
    h.e(60, 27, 11, 7.5, "#7a6a5a");
    for (let i = 0; i < 6; i++) h.l(44 + i * 2.4, 20, 44 + i * 2.4, 36, 1.4, "#a0503a");
    h.p([[60, 29], [72, 25], [71, 35]], "#200a0a");
    for (let i = 0; i < 4; i++) { h.d(63 + i * 2.2, 28 - i * 0.6, "#ffffff"); h.d(63 + i * 2.2, 33 - i * 0.1, "#ffffff"); }
    h.c(61, 23, 1.6, "#e0e0a0");
    h.p([[30, 24], [36, 16], [40, 24]], "#5a4a3a");
  },
  ada: (h) => {
    for (const [x, t] of [[24, -10], [30, -14], [36, -16], [42, -15], [48, -12], [54, -8]]) h.q([[x, 22], [x + t / 4, 12], [x - t / 3, 2]], 3, "#2a2a2e");
    h.e(38, 22, 18, 13, "#2a2a2e");
    h.e(38, 30, 10, 12, "#c8d0c0");
    h.e(38, 34, 8, 6, "#b0bcae");
    h.l(33, 29, 36, 30, 1, "#5a6a6a"); h.l(40, 30, 43, 29, 1, "#5a6a6a");
    h.l(36, 37, 40, 37, 1, "#7a6a6a");
    h.e(38, 52, 18, 9, "#3a4a48");
    for (const [x, y, r] of [[54, 16, 2.2], [57, 9, 1.5], [52, 4, 1]]) h.c(x, y, r, "#cfeff0");
  },
  ballastweight: (h) => {
    h.l(28, 18, 30, 8, 3, "#3a3e3a"); h.l(48, 18, 46, 8, 3, "#3a3e3a"); h.l(30, 8, 46, 8, 3, "#3a3e3a");
    h.p([[18, 18], [58, 18], [64, 48], [12, 48]], "#4a4e4a");
    h.p([[20, 20], [56, 20], [58, 26], [18, 26]], "#5e625e");
    h.r(34, 30, 9, 2, "#d8c070"); h.r(40, 30, 3, 13, "#d8c070");
    for (const [x, y] of [[18, 44], [58, 44], [20, 24], [56, 24]]) h.c(x, y, 1.2, "#8a8e8a");
    h.l(26, 34, 26, 46, 2, "#7a4a2a"); h.l(50, 36, 51, 46, 1, "#7a4a2a");
  },
  rustcrab: (h) => {
    for (let i = 0; i < 3; i++) { h.l(30 - i * 4, 38, 20 - i * 5, 48, 2, "#7a3a1a"); h.l(46 + i * 4, 38, 56 + i * 5, 48, 2, "#7a3a1a"); }
    h.l(24, 30, 15, 24, 2, "#7a3a1a"); h.l(52, 30, 61, 24, 2, "#7a3a1a");
    h.e(13, 22, 7, 5, "#a0502a"); h.e(63, 22, 7, 5, "#a0502a");
    h.e(38, 32, 19, 11, "#a0502a");
    h.e(38, 29, 15, 6, "#c07a3a");
    for (const [x, y] of [[30, 28], [44, 26], [38, 34], [48, 32]]) h.c(x, y, 1.8, "#d0c8b0");
    h.l(33, 22, 32, 16, 1, "#7a3a1a"); h.l(43, 22, 44, 16, 1, "#7a3a1a");
    h.c(32, 15, 1.5, "#111111"); h.c(44, 15, 1.5, "#111111");
  },
  barracuda: (h) => {
    h.p([[10, 30], [2, 22], [5, 30], [2, 38]], "#6a7a80");
    h.e(36, 30, 28, 6.5, "#a8b4b8");
    h.e(36, 27, 26, 3, "#6a7a80");
    for (let x = 18; x < 52; x += 6) h.l(x, 26, x - 1, 31, 1, "#4a5a60");
    h.p([[60, 26], [74, 30], [60, 34]], "#a8b4b8");
    for (let i = 0; i < 4; i++) h.d(63 + i * 2.5, 32 - i * 0.4, "#ffffff");
    h.c(57, 28, 2, "#e0e0a0"); h.c(57.5, 28, 1, "#111111");
    h.p([[30, 24], [34, 18], [37, 24]], "#6a7a80");
  },
  moonjelly: (h) => {
    for (let x = 20; x <= 56; x += 4) h.q([[x, 26], [x + 2, 36], [x - 1, 44], [x + 1, 54]], 1, "#d0e8f0");
    h.e(38, 22, 23, 13, "#9ec8dc");
    h.e(38, 19, 20, 9, "#c4e2ee");
    for (const [x, y] of [[29, 18], [35, 15], [41, 15], [47, 18]]) { h.c(x, y, 3, "#e8a0c0"); h.c(x, y, 1.4, "#c4e2ee"); }
    h.e(38, 34, 22, 2, "#9ec8dc");
  },
  grenadier: (h) => {
    h.p([[48, 20], [48, 38], [2, 33], [2, 30]], "#6a6a5a");
    h.p([[34, 24], [40, 16], [44, 24]], "#5a5a4a");
    h.e(56, 28, 13, 10.5, "#7a7a6a");
    h.c(58, 25, 6.5, "#e0e0d0"); h.c(59, 25, 4, "#111111"); h.d(57, 23, "#ffffff");
    h.l(60, 37, 58, 44, 1, "#9a9a8a");
    h.e(48, 34, 5, 2, "#5a5a4a");
  },
  dragonfish: (h) => {
    h.q([[6, 38], [18, 30], [32, 34], [50, 28]], 8, "#151318");
    h.e(58, 28, 10, 7.5, "#1d1a20");
    for (let i = 0; i < 3; i++) h.l(62 + i * 3, 31, 63 + i * 3, 37, 1, "#e8e8e8");
    h.c(55, 32, 2.6, "#e02a2a");
    h.q([[58, 35], [56, 44], [50, 50]], 1, "#3a3a3a"); h.c(50, 51, 1.6, "#80e0ff");
    h.c(62, 25, 1.6, "#99ddee");
    for (let i = 0; i < 5; i++) h.d(18 + i * 7, 36 - (i % 2) * 3, "#4a8aff");
  },
  occupant: (h) => {
    h.e(38, 48, 18, 12, "#4a4a42");
    h.e(38, 46, 14, 8, "#5a5a50");
    h.c(38, 22, 15, "#6a5a2a");
    h.c(38, 22, 13, "#9a8a4a");
    h.c(38, 22, 8, "#101818");
    for (const a of [0, 1.57, 3.14, 4.71]) h.c(38 + Math.cos(a) * 10.5, 22 + Math.sin(a) * 10.5, 1.3, "#d8c890");
    h.d(35, 21, "#2a3a3a");
    h.e(20, 50, 4, 3, "#4a4a42"); h.e(56, 50, 4, 3, "#4a4a42");
  },
  bubble: (h) => {
    h.c(38, 28, 18, "#7fc6d6");
    h.c(38, 28, 15, "#b9e6ee");
    h.c(38, 28, 12, "#d8f4f8");
    h.e(31, 21, 4, 3, "#ffffff", -0.6);
    h.c(46, 36, 1.5, "#ffffff");
    h.c(60, 10, 3, "#b9e6ee"); h.c(16, 46, 2, "#b9e6ee");
  },
};

const cache = new Map();
export function sprite(id) {
  if (!cache.has(id)) cache.set(id, DRAW[id] ? make(DRAW[id]) : null);
  return cache.get(id);
}
export const hasSprite = (id) => !!DRAW[id];
