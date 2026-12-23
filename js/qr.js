// qr.js — a QR code drawn as an SVG, for short links: version 3 (29 × 29),
// error correction L, up to 53 bytes. Used by the live rooms (js/diveroom.js).
export function qrSvg(text, label = "QR code") {
  const N = 29, DATA = 55, ECC = 15, bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > DATA - 2) return "";
  // Mode and length, the text, then padding.
  const bits = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach((b) => put(b, 8)); put(0, 4);
  const cw = [];
  for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join("").padEnd(8, "0"), 2));
  for (let pad = 0xec; cw.length < DATA; pad ^= 0xec ^ 0x11) cw.push(pad);
  // Reed-Solomon error correction.
  const exp = [], log = [];
  for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  const mul = (a, b) => (a && b ? exp[(log[a] + log[b]) % 255] : 0);
  let gen = [1];
  for (let i = 0; i < ECC; i++) { const nx = [...gen, 0]; gen.forEach((g, j) => { nx[j + 1] ^= mul(g, exp[i]); }); gen = nx; }
  const rem = [...cw, ...Array(ECC).fill(0)];
  for (let i = 0; i < DATA; i++) { const f = rem[i]; if (f) gen.forEach((g, j) => { rem[i + j] ^= mul(g, f); }); }
  const all = [...cw, ...rem.slice(DATA)];
  // The fixed patterns: three corners, the small square, the dotted lines.
  const m = Array.from({ length: N }, () => Array(N).fill(0)), fixed = Array.from({ length: N }, () => Array(N).fill(false));
  const set = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) { m[r][c] = v ? 1 : 0; fixed[r][c] = true; } };
  for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3, 3], [3, N - 4], [N - 4, 3]].forEach(([r, c]) => { for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(r + y, c + x, d !== 2 && d !== 4); } });
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(22 + y, 22 + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  const format = (k) => {
    const d = 8 | k; let r = d << 10;
    for (let i = 14; i >= 10; i--) if ((r >> i) & 1) r ^= 0x537 << (i - 10);
    const f = ((d << 10) | r) ^ 0x5412, b = (i) => (f >> i) & 1;
    for (let i = 0; i < 6; i++) set(i, 8, b(i));
    set(7, 8, b(6)); set(8, 8, b(7)); set(8, 7, b(8));
    for (let i = 9; i < 15; i++) set(8, 14 - i, b(i));
    for (let i = 0; i < 8; i++) set(8, N - 1 - i, b(i));
    for (let i = 8; i < 15; i++) set(N - 15 + i, 8, b(i));
    set(N - 8, 8, 1);
  };
  format(0);
  // The data, zigzagging up and down from the right.
  let n = 0;
  for (let right = N - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < N; v++) for (let j = 0; j < 2; j++) {
      const c = right - j, r = ((right + 1) & 2) === 0 ? N - 1 - v : v;
      if (!fixed[r][c]) { m[r][c] = n < all.length * 8 ? (all[n >> 3] >> (7 - (n & 7))) & 1 : 0; n++; }
    }
  }
  // Try each mask and keep the one with the fewest long runs and solid squares.
  const MASKS = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + ((c / 3) | 0)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];
  const flip = (k) => { for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!fixed[r][c] && MASKS[k](r, c) === 0) m[r][c] ^= 1; };
  const cost = () => {
    let s = 0;
    for (let a = 0; a < N; a++) for (const at of [(i) => m[a][i], (i) => m[i][a]]) for (let i = 1, run = 1; i < N; i++) { run = at(i) === at(i - 1) ? run + 1 : 1; s += run === 5 ? 3 : run > 5 ? 1 : 0; }
    for (let r = 1; r < N; r++) for (let c = 1; c < N; c++) if (m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) s += 3;
    return s;
  };
  let best = 0, low = Infinity;
  for (let k = 0; k < 8; k++) { format(k); flip(k); const s = cost(); if (s < low) { low = s; best = k; } flip(k); }
  format(best); flip(best);
  const d = m.map((row, r) => row.map((v, c) => (v ? `M${c} ${r}h1v1h-1z` : "")).join("")).join("");
  return `<svg class="qr" viewBox="-4 -4 ${N + 8} ${N + 8}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path fill="#fff" d="M-4-4h${N + 8}v${N + 8}h-${N + 8}z"/><path fill="#06263a" d="${d}"/></svg>`;
}
