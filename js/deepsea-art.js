// deepsea-art.js — Deep Dive's and Shoal's illustrated ocean. The submarine, the
// creatures, boats and both headers are Blender renders (assets/art/*.webp,
// modelled in build/art); the canyon walls and the light are drawn here.
//
//   subSvg(palHtml)   the submersible, with your pal at the porthole
//   DS.*              creatures and props for the scene's decor
//   wallHtml(side)    jagged canyon / trench walls down the sides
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

// One side's canyon wall: a strip of rock that repeats down the page. It leans
// back at the top, so the open ocean narrows into a trench. side "l" or "r".
export const wallHtml = (side = "l") => `<div class="ds-wall ${side}" style="--rock:url(${artUrl("cliff")})"></div>`;

/* ---------------- creatures and props ---------------- */
const svg = (vb, w, h, body, cls = "") => `<svg class="ds-art ${cls}" viewBox="${vb}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
// A little silver fish, for the schools (the picture's nose points left).
const fry = (x, y, s) => `<image href="${artUrl("fry")}" x="${x}" y="${y}" width="${f(24 * s)}" height="${f(9 * s)}"/>`;

export const DS = {
  // A school of small silver fish.
  school: (n = 11) => {
    const r = rnd(n * 97 + 3), cols = 4, rows = Math.ceil(n / cols);
    let fishes = "";
    for (let i = 0; i < n; i++) { const row = Math.floor(i / cols); fishes += fry(f((i % cols) * 27 + (row % 2) * 13 + r() * 9), f(2 + row * (52 / rows) + r() * 9), 0.85 + r() * 0.4); }
    return svg("0 0 130 60", 130, 60, fishes, "ds-school");
  },
  turtle: () => pic("turtle", 84, 59),
  manta: (k = 1) => pic("manta", 104, 70, "", dim(k)),
  whale: (k = 0.85) => pic("whale", 190, 83, "", dim(k)),
  shark: (k = 0.85) => pic("shark", 124, 63, "", dim(k)),
  // Three lanternfish, lit along the belly.
  lantern: () => `<span class="ds-art ds-lantern ds-trio">${pic("lanternfish", 40, 21)}${pic("lanternfish", 32, 17)}${pic("lanternfish", 26, 14)}</span>`,
  jelly: (hue = "cyan") => (hue === "violet" ? pic("jelly2", 46, 84, "ds-glowbody") : pic("jelly", 50, 81, "ds-glowbody")),
  // A siphonophore: a long string of glowing beads.
  siphon: () => pic("siphon", 140, 34, "ds-glowbody"),
  squid: () => pic("squid", 104, 22),
  // Anchor and a length of chain.
  anchor: () => pic("anchor", 44, 82),
  // An old sailing ship on a ledge, with something still glowing inside.
  wreck: () => pic("wreck", 172, 96),
  chest: () => pic("chest", 84, 79, "ds-goldglow"),
  // The hadal zone's pale snailfish, and a giant isopod.
  snail: () => pic("snailfish", 76, 25),
  isopod: () => pic("isopod", 78, 28),
  // Black smokers: chimneys with fire in the cracks, tube worms and rolling smoke.
  vents: () => `<span class="ds-art ds-vents">${Array.from({ length: 6 }, (_, i) => `<i class="ds-puff" style="--i:${i}"></i>`).join("")}${pic("vents", 130, 78)}</span>`,
  angler: () => pic("angler", 100, 74, "ds-lureglow"),
  // The research ship at the surface, with its crane.
  ship: () => pic("ship", 96, 64),
  // Eyes in the dark.
  eyes: () => pic("eyes", 48, 14),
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
  sail: () => pic("sailboat", 64, 74),
  // Three reef fish (tangs) in a little group: blue, or tinted yellow.
  tangs: (tint = "") => `<span class="ds-art ds-tangs ${tint}">${pic("tang", 30, 23)}${pic("tang", 25, 19)}${pic("tang", 21, 16)}</span>`,
  // A gull, gliding, and a cloud.
  gull: () => pic("gull", 40, 21),
  cloud: () => pic("cloud", 62, 29),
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
