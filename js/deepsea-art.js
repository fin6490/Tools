// deepsea-art.js — Deep Dive's and Shoal's illustrated ocean. The submarine, the
// creatures you meet and both headers are Blender renders (assets/art/*.webp,
// modelled in build/art); the far silhouettes, walls and light are drawn here.
//
//   subSvg(palHtml)   the submersible, with your pal at the porthole
//   DS.*              creatures and props for the scene's decor
//   wallSvg(...)      jagged canyon / trench walls down the sides
//   raysHtml()        sunlight shafts near the surface
//   heroHtml(palHtml) the lobby banner · reefHeroHtml(school) Shoal's

let N = 0;
const uid = () => "ds" + (++N).toString(36) + Math.random().toString(36).slice(2, 5);
const f = (n) => (+n).toFixed(1);
// Small deterministic random, so the walls are the same on every visit.
function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------------- rendered pictures ---------------- */
// Bump when a picture in assets/art changes.
const ART_V = 1;
export const artUrl = (name) => `/assets/art/${name}.webp?v=${ART_V}`;
// w × h is the size on the page; the files are about 2.5 times that.
const pic = (name, w, h, cls = "", style = "") => `<img class="ds-art ds-img ${cls}" src="${artUrl(name)}" width="${w}" height="${h}" alt="" decoding="async" draggable="false"${style ? ` style="${style}"` : ""}>`;
// Lower light for creatures met further down.
const dim = (k) => (k < 1 ? `filter:brightness(${k})` : "");

/* ---------------- the submersible ---------------- */
// The picture is 520 × 400 with the porthole's glass at (263.5, 234.5) and the
// lamp at (504.5, 264); everything drawn over it is placed from those points.
const SUBPIC = { w: 520, h: 400, k: 138 / 520, x: 3, y: -4 };
const subX = (x) => f(SUBPIC.x + x * SUBPIC.k), subY = (y) => f(SUBPIC.y + y * SUBPIC.k);
export function subSvg(palHtml = "", cls = "") {
  const glass = uid(), beam = uid(), port = uid();
  const px = +subX(263.5), py = +subY(234.5), lx = +subX(500), ly = +subY(264);
  const pal = palHtml ? palHtml.replace(/^<svg\b[^>]*>/, `<svg class="pal-svg" x="${f(px - 12.5)}" y="${f(py - 12)}" width="25" height="25" style="width:25px;height:25px" viewBox="0 0 64 64">`) : "";
  return `<svg class="dd-sub ${cls}" viewBox="0 0 150 104" aria-hidden="true" overflow="visible">
  <defs>
    <radialGradient id="${glass}" cx=".34" cy=".26" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".3" stop-color="#d9f4ff" stop-opacity=".12"/><stop offset=".72" stop-color="#8fd8ff" stop-opacity="0"/><stop offset="1" stop-color="#bfeaff" stop-opacity=".5"/></radialGradient>
    <linearGradient id="${beam}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff7cf" stop-opacity=".8"/><stop offset=".55" stop-color="#fff7cf" stop-opacity=".18"/><stop offset="1" stop-color="#fff7cf" stop-opacity="0"/></linearGradient>
    <clipPath id="${port}"><circle cx="${px}" cy="${py}" r="13"/></clipPath>
  </defs>
  <path class="dd-sub-beam" d="M${f(lx)} ${f(ly - 6)} L292 ${f(ly - 50)} L292 ${f(ly + 58)} L${f(lx)} ${f(ly + 7)} Z" fill="url(#${beam})"/>
  <image href="${artUrl("sub")}" x="${SUBPIC.x}" y="${SUBPIC.y}" width="138" height="${f(400 * SUBPIC.k)}"/>
  <g clip-path="url(#${port})">${pal}</g>
  <circle cx="${px}" cy="${py}" r="13" fill="url(#${glass})"/>
</svg>`;
}

/* ---------------- light, walls, floor ---------------- */
export const raysHtml = () => `<div class="ds-rays">${Array.from({ length: 6 }, (_, i) => `<i style="--i:${i}"></i>`).join("")}</div>`;

// One side's wall: a jagged rock face as tall as the band it fills, stretched
// to the band's width. It starts as a sliver and widens with depth, so the
// open ocean narrows into a trench. side "l" or "r".
export function wallSvg(h, seed, side = "l") {
  const r = rnd(seed), pts = [[0, 0]], g = uid();
  for (let y = 10; y < h; y += 14 + r() * 34) {
    const k = Math.min(1, y / h), taper = 0.3 + 0.7 * Math.pow(k, 0.6);
    pts.push([100 * taper * (0.5 + r() * 0.5), y]);
  }
  pts.push([100 * (0.7 + r() * 0.3), h]);
  const edge = pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(" L");
  // cracks and ledges in the rock face
  let inner = "";
  for (let i = 2; i < pts.length - 2; i += 3) {
    const [x, y] = pts[i];
    inner += `<path d="M${f(x * 0.45)} ${f(y - 8)} L${f(x * 0.8)} ${f(y + 6)} L${f(x * 0.55)} ${f(y + 22)}" fill="none" stroke="rgba(0,0,10,.45)" stroke-width="1.2" vector-effect="non-scaling-stroke"/>`;
  }
  const flip = side === "r" ? ` transform="translate(100 0) scale(-1 1)"` : "";
  return `<svg class="ds-wall" viewBox="0 0 100 ${f(h)}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#03061a"/><stop offset=".55" stop-color="#0d1a48"/><stop offset="1" stop-color="#1f3478"/></linearGradient></defs><g${flip}><path d="M0 0 L${edge} L0 ${f(h)} Z" fill="url(#${g})"/>${inner}<path d="M${edge}" fill="none" stroke="rgba(150,190,255,.45)" stroke-width="1.8" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></g></svg>`;
}

/* ---------------- creatures and props ---------------- */
const svg = (vb, w, h, body, cls = "") => `<svg class="ds-art ${cls}" viewBox="${vb}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
const fishPath = (x, y, s = 1, flip = false) => `<path transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})" d="M-6 0 Q-1 -4.2 5 -1 L9 -3.6 L8.2 0 L9 3.6 L5 1 Q-1 4.2 -6 0 Z"/>`;

export const DS = {
  // A school of small silver fish.
  school: (n = 11, col = "#dff3ff") => {
    const r = rnd(n * 97 + 3);
    let fishes = "";
    for (let i = 0; i < n; i++) fishes += fishPath(f(10 + r() * 100), f(8 + r() * 40), f(0.8 + r() * 0.5));
    return svg("0 0 120 56", 96, 45, `<g fill="${col}">${fishes}</g>`, "ds-school");
  },
  turtle: () => pic("turtle", 84, 59),
  manta: (k = 1) => pic("manta", 104, 70, "", dim(k)),
  whale: (k = 0.85) => pic("whale", 190, 83, "", dim(k)),
  shark: (k = 0.85) => pic("shark", 124, 63, "", dim(k)),
  // Lanternfish: dark little fish with glowing dots.
  lantern: () => {
    const one = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10 0 Q-2 -6 8 -2 L13 -5 L12 0 L13 5 L8 2 Q-2 6 -10 0 Z" fill="#071634"/><circle cx="-6" cy="-1" r="1.6" fill="#9ef3ff" class="ds-glow"/><g fill="#7fe8ff" class="ds-glow"><circle cx="-3" cy="2.2" r=".9"/><circle cx="0" cy="2.6" r=".9"/><circle cx="3" cy="2.3" r=".9"/></g></g>`;
    return svg("0 0 80 40", 76, 38, one(20, 12, 1.2) + one(52, 24, 1) + one(30, 31, 0.8), "ds-lantern");
  },
  jelly: (hue = "cyan") => (hue === "violet" ? pic("jelly2", 46, 84, "ds-glowbody") : pic("jelly", 50, 81, "ds-glowbody")),
  // A siphonophore: a long string of glowing beads.
  siphon: () => {
    let beads = "";
    for (let i = 0; i < 16; i++) { const t = i / 15, x = 8 + t * 130, y = 30 + Math.sin(t * Math.PI * 2.2) * 18; beads += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2.6 - t * 1.4)}"/>`; }
    return svg("0 0 146 60", 120, 49, `<path d="M8 30 ${Array.from({ length: 30 }, (_, i) => { const t = (i + 1) / 30; return `L${f(8 + t * 130)} ${f(30 + Math.sin(t * Math.PI * 2.2) * 18)}`; }).join(" ")}" fill="none" stroke="#9ffcff" stroke-width=".8" opacity=".45"/><g fill="#b8fbff" class="ds-glow">${beads}</g>`, "ds-siphon");
  },
  // Squid silhouette with a glowing eye.
  squid: (col = "#0a1d4a") => svg("0 0 100 44", 86, 38, `<path d="M96 22 L80 10 L76 16 Q60 13 44 16 Q30 19 26 22 Q30 25 44 28 Q60 31 76 28 L80 34 Z" fill="${col}"/>
      <path d="M28 19 Q14 14 2 16 M28 21 Q12 20 4 23 M28 23 Q14 27 2 30 M28 25 Q16 31 8 36" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="40" cy="20" r="2.4" fill="#b7fbff" class="ds-glow"/>`, "ds-squid"),
  // Anchor and a length of chain.
  anchor: () => svg("0 0 50 92", 38, 70, `<g fill="#0d1838"><path d="M23 2 h4 v6 h-4z M22 10 h6 v6 h-6z M23 18 h4 v6 h-4z"/>
      <circle cx="25" cy="31" r="5.5" fill="none" stroke="#0d1838" stroke-width="3"/>
      <rect x="22.6" y="35" width="4.8" height="44" rx="2"/><rect x="13" y="42" width="24" height="4.4" rx="2"/>
      <path d="M4 66 Q8 86 25 88 Q42 86 46 66 L50 70 L44 60 L38 70 L42 68 Q38 80 25 81 Q12 80 8 68 L12 70 L6 60 L0 70 Z"/></g>
      <path d="M27 38 V76" stroke="#4f74c8" stroke-width="1" opacity=".5"/>`, "ds-anchor"),
  // The wreck: a broken hull on a rock ledge, masts and a torn sail.
  wreck: () => {
    const h = uid(), l = uid();
    return svg("0 0 200 110", 190, 104, `<defs><linearGradient id="${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3550"/><stop offset="1" stop-color="#14121f"/></linearGradient><linearGradient id="${l}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14204a"/><stop offset="1" stop-color="#060a1c"/></linearGradient></defs>
      <path d="M0 84 Q40 74 92 80 Q140 84 196 92 L200 110 H0 Z" fill="url(#${l})"/>
      <g transform="rotate(-9 100 66)">
        <path d="M18 58 L176 52 Q170 74 150 82 L44 86 Q26 78 18 58 Z" fill="url(#${h})"/>
        <path d="M18 58 L176 52" stroke="#7a8fd0" stroke-width="1.6" opacity=".5"/>
        <path d="M120 54 L134 66 L124 80 L110 70 Z" fill="#05070f"/>
        <g fill="#ffcf7a" opacity=".35" class="ds-glow"><circle cx="54" cy="68" r="3"/><circle cx="76" cy="67" r="3"/><circle cx="98" cy="66" r="3"/></g>
        <rect x="60" y="8" width="4" height="50" fill="#22203a"/><rect x="104" y="20" width="3.4" height="36" fill="#22203a" transform="rotate(14 106 56)"/>
        <path d="M64 12 Q84 18 82 34 Q72 30 64 34 Z" fill="#5d6a9a" opacity=".55"/>
        <path d="M44 18 H82" stroke="#22203a" stroke-width="2.6"/>
      </g>
      <g fill="none" stroke="#2f6b5a" stroke-width="2" stroke-linecap="round" class="ds-weed"><path d="M30 84 Q26 72 31 62 Q35 54 31 46"/><path d="M160 90 Q165 78 160 68"/><path d="M168 92 Q172 82 169 74"/></g>`, "ds-wreck");
  },
  chest: () => pic("chest", 84, 79, "ds-goldglow"),
  // Snailfish: the pale, see-through fish of the hadal zone.
  snail: () => svg("0 0 80 34", 64, 27, `<path d="M74 17 Q58 4 34 8 Q18 11 10 16 Q4 18 2 17 Q4 22 10 20 Q20 26 36 27 Q60 28 74 17 Z" fill="#f4d6e8" opacity=".55"/>
      <path d="M36 9 Q40 17 36 26" fill="none" stroke="#ffffff" stroke-width="1" opacity=".4"/><circle cx="64" cy="15" r="2.2" fill="#2a1830"/><circle cx="64.6" cy="14.4" r=".7" fill="#fff"/>`, "ds-snail"),
  // Giant isopod, crawling on the wall.
  isopod: () => {
    let seg = "";
    for (let i = 0; i < 7; i++) seg += `<ellipse cx="${12 + i * 6.2}" cy="16" rx="4.4" ry="${f(9 - Math.abs(i - 3) * 0.8)}" fill="${i % 2 ? "#8f8aa3" : "#a39fb6"}"/>`;
    return svg("0 0 60 32", 50, 27, `<g stroke="#6e6984" stroke-width="1.2" stroke-linecap="round"><path d="M14 24 l-2 6 M22 25 l-1 6 M30 25 v6 M38 25 l1 6 M46 24 l2 6"/></g>${seg}<path d="M52 12 l7 -4 M52 14 l7 1" stroke="#a39fb6" stroke-width="1.2" stroke-linecap="round"/><circle cx="51" cy="13" r="1.2" fill="#1c1626"/>`, "ds-isopod");
  },
  // Hydrothermal vents: chimneys with smoke, a warm glow and tube worms.
  vents: () => {
    const g = uid();
    const worm = (x, h) => `<path d="M${x} 100 V${100 - h}" stroke="#e8e2d6" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="${x}" cy="${100 - h - 2}" rx="2.6" ry="3.4" fill="#ff4d5e"/>`;
    return svg("0 0 140 120", 126, 108, `<defs><radialGradient id="${g}" cx=".5" cy=".85" r=".6"><stop offset="0" stop-color="#ff9a3d" stop-opacity=".55"/><stop offset="1" stop-color="#ff6a1d" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="70" cy="98" rx="70" ry="30" fill="url(#${g})" class="ds-glow"/>
      <g class="ds-smoke" fill="#1a1a26" opacity=".75"><circle cx="48" cy="40" r="7"/><circle cx="44" cy="28" r="9"/><circle cx="50" cy="14" r="11"/><circle cx="92" cy="54" r="6"/><circle cx="96" cy="42" r="8"/><circle cx="90" cy="28" r="10"/></g>
      <path d="M38 104 L42 56 Q48 50 54 56 L58 104 Z" fill="#241c22"/><path d="M84 104 L87 68 Q92 63 97 68 L100 104 Z" fill="#2b2027"/>
      <path d="M44 58 Q48 54 52 58" stroke="#ff8a3d" stroke-width="2" fill="none" opacity=".8"/><path d="M89 69 Q92 66 95 69" stroke="#ff8a3d" stroke-width="2" fill="none" opacity=".8"/>
      ${worm(18, 22)}${worm(24, 30)}${worm(30, 18)}${worm(110, 26)}${worm(116, 20)}${worm(122, 30)}
      <path d="M0 104 Q30 96 70 100 Q110 104 140 98 V120 H0 Z" fill="#0b0b14"/>`, "ds-vents");
  },
  angler: () => pic("angler", 100, 74, "ds-lureglow"),
  // The support ship at the surface, with its crane.
  ship: () => svg("0 0 120 56", 92, 43, `<path d="M4 34 H112 L102 50 H16 Z" fill="#e8eef5"/><path d="M8 42 H108" stroke="#d64541" stroke-width="4"/><path d="M16 50 H102 L100 54 H18 Z" fill="#34465e"/>
      <path d="M30 20 H74 V34 H30 Z" fill="#f7fafc"/><path d="M40 10 H66 V20 H40 Z" fill="#f7fafc"/><g fill="#5a7fa8"><rect x="35" y="24" width="7" height="5" rx="1"/><rect x="46" y="24" width="7" height="5" rx="1"/><rect x="57" y="24" width="7" height="5" rx="1"/><rect x="44" y="13" width="18" height="4" rx="1"/></g>
      <path d="M52 10 V3" stroke="#34465e" stroke-width="2"/><path d="M86 34 L94 8 L100 8 L96 34" fill="none" stroke="#f2a23a" stroke-width="3" stroke-linejoin="round"/><path d="M98 8 V30" stroke="#34465e" stroke-width="1"/>
      <path d="M4 34 H30" stroke="#c9d3de" stroke-width="2"/>`, "ds-ship"),
  // Eyes in the dark.
  eyes: () => svg("0 0 48 18", 40, 15, `<g fill="#fff4a8"><path d="M2 9 C6 3 15 3 19 9 C15 14 6 14 2 9Z"/><path d="M29 9 C33 3 42 3 46 9 C42 14 33 14 29 9Z"/></g><g fill="#1a1200"><ellipse cx="10.5" cy="9" rx="1.6" ry="4"/><ellipse cx="37.5" cy="9" rx="1.6" ry="4"/></g>`, "ds-eyes"),
  // Kelp fronds, rising from below.
  kelp: (h = 200, seed = 1) => {
    const r = rnd(seed), g = uid();
    let fronds = "";
    for (let k = 0; k < 3; k++) {
      const x0 = 10 + k * 14, pts = [];
      for (let y = h; y > 8 + k * 16; y -= 18) pts.push(`${f(x0 + Math.sin(y / 22 + k) * 6)} ${f(y)}`);
      fronds += `<path d="M${pts.join(" L")}" fill="none" stroke="url(#${g})" stroke-width="${3.4 - k * 0.6}" stroke-linecap="round"/>`;
      for (let y = h - 20; y > 20 + k * 16; y -= 26 + r() * 10) { const x = x0 + Math.sin(y / 22 + k) * 6, s = r() > 0.5 ? 1 : -1; fronds += `<path d="M${f(x)} ${f(y)} q${f(s * 10)} -4 ${f(s * 13)} -12 q${f(-s * 9)} 2 ${f(-s * 13)} 12 Z" fill="url(#${g})"/>`; }
    }
    return `<svg class="ds-art ds-kelp" viewBox="0 0 54 ${h}" width="54" height="${h}" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd46a"/><stop offset=".5" stop-color="#2f8f52"/><stop offset="1" stop-color="#0f4a40" stop-opacity=".2"/></linearGradient></defs>${fronds}</svg>`;
  },
};

/* ---------------- the lobby banner ---------------- */
export function heroHtml(palHtml) {
  return `<div class="ds-hero" aria-hidden="true">
    <img class="ds-hero-bg" src="${artUrl("dive")}" width="1320" height="600" alt="" decoding="async">
    <span class="ds-hero-manta">${DS.manta(0.9)}</span>
    <span class="ds-hero-jelly">${DS.jelly("violet")}</span>
    <span class="ds-hero-bubbles">${"<i></i>".repeat(7)}</span>
    <span class="ds-hero-sub">${subSvg(palHtml)}</span>
  </div>`;
}

/* ---------------- Shoal: the sunlit reef ---------------- */

// One fish for a shoal, facing left; the page turns its colour a little.
export const REEF_FISH = `<img class="sh-fish-svg" src="${artUrl("fish")}" width="40" height="26" alt="" decoding="async" draggable="false">`;

// Surface light: a drifting web of caustics.
export function causticsHtml() {
  const r = rnd(42);
  let d = "";
  for (let i = 0; i < 26; i++) {
    const x = r() * 200, y = r() * 120, s = 14 + r() * 18;
    d += `M${f(x)} ${f(y)} q${f(s * 0.6)} ${f(-s * 0.5)} ${f(s)} ${f(-s * 0.1)} q${f(s * 0.5)} ${f(s * 0.5)} ${f(s * 0.2)} ${f(s)} q${f(-s * 0.6)} ${f(s * 0.3)} ${f(-s)} ${f(-s * 0.2)} q${f(-s * 0.4)} ${f(-s * 0.4)} ${f(-s * 0.2)} ${f(-s * 0.7)}z `;
  }
  const p = uid();
  return `<svg class="ds-caustics" aria-hidden="true" width="100%" height="100%"><defs><pattern id="${p}" width="200" height="120" patternUnits="userSpaceOnUse"><path d="${d}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".5"/></pattern></defs><rect width="100%" height="100%" fill="url(#${p})"/></svg>`;
}

// The reef the shoal starts from: a strip of coral, cut to `at`% along on a phone.
export const reefHtml = (at = 50) => `<img class="ds-reef" src="${artUrl("reefstrip")}" width="1400" height="259" style="object-position:${at}% 100%" alt="" decoding="async">`;

Object.assign(DS, {
  dolphin: () => pic("dolphin", 112, 55),
  // A small sailing boat.
  sail: () => svg("0 0 80 70", 64, 56, `<path d="M40 4 V50" stroke="#6b4a2f" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M38 8 Q20 30 12 48 H38 Z" fill="#fdfdfd"/><path d="M38 8 Q26 30 22 48 H38 Z" fill="#000" opacity=".05"/>
      <path d="M42 12 Q58 30 64 46 H42 Z" fill="#ffd6c9"/>
      <path d="M40 4 L50 7 L40 10 Z" fill="#e2574c"/>
      <path d="M6 52 H74 L66 64 H14 Z" fill="#e2574c"/><path d="M10 56 H70" stroke="#fff" stroke-width="2"/><path d="M14 64 H66 L64 67 H16 Z" fill="#a7372d"/>`, "ds-sail"),
  // Three reef fish (tangs) in a little group: blue, or tinted yellow.
  tangs: (tint = "") => `<span class="ds-art ds-tangs ${tint}">${pic("tang", 30, 23)}${pic("tang", 25, 19)}${pic("tang", 21, 16)}</span>`,
  // A gull, gliding.
  gull: () => svg("0 0 40 18", 30, 14, `<path d="M2 9 Q10 2 19 9 Q28 2 38 8 Q28 6 20 13 Q12 6 2 9 Z" fill="#fdfdfd"/><path d="M19 9 Q20 11 21 9" stroke="#55667a" stroke-width="1" fill="none"/><path d="M2 9 Q4 8 6 8.4 M34 7.4 Q36 7.6 38 8" stroke="#55667a" stroke-width="1.4" fill="none" stroke-linecap="round"/>`, "ds-gull"),
});

// Shoal's lobby banner: a sunlit reef with your shoal swirling above it.
export function reefHeroHtml(schoolHtml) {
  return `<div class="ds-hero sh-reefhero" aria-hidden="true">
    <img class="ds-hero-bg" src="${artUrl("reef")}" width="1320" height="600" alt="" decoding="async">
    <div class="sh-hero-caustics">${causticsHtml()}</div>
    <span class="sh-hero-turtle">${DS.turtle()}</span>
    <div class="sh-school sh-hero-school">${schoolHtml}</div>
  </div>`;
}
