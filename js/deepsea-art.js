// deepsea-art.js — Deep Dive's illustrated ocean. One style throughout: flat
// shapes with soft gradients and no outlines, silhouettes that fade with depth,
// and bioluminescence in the dark, so the dive reads as one illustration.
//
//   subSvg(palHtml)   the submersible, with your pal at the porthole
//   DS.*              creatures and props for the scene's decor
//   wallSvg(...)      jagged canyon / trench walls down the sides
//   raysHtml()        sunlight shafts near the surface
//   heroHtml(palHtml) the lobby banner

let N = 0;
const uid = () => "ds" + (++N).toString(36) + Math.random().toString(36).slice(2, 5);
const f = (n) => (+n).toFixed(1);
// Small deterministic random, so the walls are the same on every visit.
function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------------- the submersible ---------------- */
export function subSvg(palHtml = "", cls = "") {
  const hull = uid(), glass = uid(), rim = uid(), beam = uid(), port = uid(), body = uid(), fin = uid();
  const rivets = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return `<circle cx="${f(74 + 17.9 * Math.cos(a))}" cy="${f(58 + 17.9 * Math.sin(a))}" r="1.1"/>`; }).join("");
  const pal = palHtml ? palHtml.replace(/^<svg\b[^>]*>/, '<svg class="pal-svg" x="56" y="41" width="36" height="36" style="width:36px;height:36px" viewBox="0 0 64 64">') : "";
  return `<svg class="dd-sub ${cls}" viewBox="0 0 150 104" aria-hidden="true" overflow="visible">
  <defs>
    <linearGradient id="${hull}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe98f"/><stop offset=".4" stop-color="#ffc23a"/><stop offset="1" stop-color="#c96f10"/></linearGradient>
    <linearGradient id="${fin}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3a531"/><stop offset="1" stop-color="#a8560b"/></linearGradient>
    <radialGradient id="${glass}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#e2f8ff"/><stop offset=".42" stop-color="#5cc3ef"/><stop offset="1" stop-color="#0a3767"/></radialGradient>
    <linearGradient id="${rim}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4cf"/><stop offset=".45" stop-color="#d7a548"/><stop offset="1" stop-color="#7d4f12"/></linearGradient>
    <linearGradient id="${beam}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff7cf" stop-opacity=".8"/><stop offset=".55" stop-color="#fff7cf" stop-opacity=".18"/><stop offset="1" stop-color="#fff7cf" stop-opacity="0"/></linearGradient>
    <clipPath id="${port}"><circle cx="74" cy="58" r="15.4"/></clipPath>
    <clipPath id="${body}"><rect x="20" y="33" width="106" height="53" rx="26.5"/></clipPath>
  </defs>
  <path class="dd-sub-beam" d="M133 50 L290 6 L290 112 L133 62 Z" fill="url(#${beam})"/>
  <g class="dd-sub-prop"><ellipse cx="9" cy="59.5" rx="3" ry="13" fill="#8c6a35"/><ellipse cx="9" cy="59.5" rx="1.6" ry="13" fill="#c69a52"/></g>
  <rect x="9" y="57" width="14" height="5" rx="2" fill="#5b4a33"/>
  <path d="M27 47 L13 38 Q11 59.5 13 81 L27 72 Z" fill="url(#${fin})"/>
  <rect x="20" y="33" width="106" height="53" rx="26.5" fill="url(#${hull})"/>
  <g clip-path="url(#${body})">
    <rect x="18" y="66" width="110" height="8" fill="#178a8c"/>
    <rect x="18" y="74" width="110" height="14" fill="#5a2a00" opacity=".18"/>
    <ellipse cx="62" cy="38.5" rx="38" ry="5" fill="#fff" opacity=".42"/>
  </g>
  <path d="M55 34 Q56 19 70 19 H85 Q96 19 97 34 Z" fill="url(#${hull})"/>
  <path d="M60 24 Q63 21 70 21 H80" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>
  <rect x="81" y="8" width="3.4" height="12" rx="1.4" fill="#5b4a33"/><rect x="81" y="6.6" width="11" height="3.6" rx="1.6" fill="#5b4a33"/>
  <circle cx="74" cy="58" r="20.5" fill="url(#${rim})"/>
  <g fill="#7d4f12" opacity=".75">${rivets}</g>
  <circle cx="74" cy="58" r="15.4" fill="url(#${glass})"/>
  <g clip-path="url(#${port})">${pal}<path d="M58 66 Q74 76 90 66 V76 H58 Z" fill="#0a3767" opacity=".25"/></g>
  <path d="M63.5 51 A12.5 12.5 0 0 1 75 45.2" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
  <circle cx="107" cy="51" r="6.6" fill="url(#${rim})"/><circle cx="107" cy="51" r="4.6" fill="url(#${glass})"/>
  <rect x="121" y="50" width="13" height="12" rx="4.5" fill="#3a3448"/><circle class="dd-sub-lamp" cx="133.5" cy="56" r="4.6" fill="#fffbe2"/>
  <path d="M40 85 L35 95 M106 85 L111 95" stroke="#5b4a33" stroke-width="3.2" stroke-linecap="round"/>
  <rect x="27" y="93.5" width="92" height="4.4" rx="2.2" fill="#5b4a33"/>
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
  // Sea turtle, side on, swimming left.
  turtle: () => {
    const sh = uid();
    return svg("0 0 90 54", 72, 43, `<defs><radialGradient id="${sh}" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#a7b85a"/><stop offset=".6" stop-color="#6d7f2c"/><stop offset="1" stop-color="#40501a"/></radialGradient></defs>
      <path d="M30 34 Q18 50 6 50 Q14 40 22 30 Z" fill="#5f9a74"/><path d="M60 36 Q70 50 80 49 Q74 40 66 32 Z" fill="#4f8763"/>
      <ellipse cx="14" cy="27" rx="10" ry="7" fill="#6fae85"/><circle cx="10.5" cy="25" r="1.6" fill="#1b2b22"/>
      <path d="M22 30 Q26 10 48 9 Q70 10 76 28 Q60 36 22 30 Z" fill="url(#${sh})"/>
      <path d="M31 24 L39 17 L50 19 L58 15 M39 17 L41 27 M50 19 L52 29 M58 15 L64 25" fill="none" stroke="#d8e08f" stroke-width="1.4" opacity=".55"/>
      <path d="M24 30 Q50 36 75 29" fill="none" stroke="#e8d79a" stroke-width="2.4" opacity=".8"/>
      <path d="M30 14 Q42 8 56 10" fill="none" stroke="#fff" stroke-width="2" opacity=".3" stroke-linecap="round"/>`, "ds-turtle");
  },
  // Manta ray, seen from above, gliding.
  manta: (col = "#123a7a") => svg("0 0 110 56", 92, 47, `<path d="M55 12 Q72 12 106 30 Q80 30 70 42 Q63 50 55 50 Q47 50 40 42 Q30 30 4 30 Q38 12 55 12 Z" fill="${col}"/>
      <path d="M46 13 Q44 5 49 3 M64 13 Q66 5 61 3" fill="none" stroke="${col}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M55 50 Q57 60 66 66" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M20 28 Q40 20 55 20 Q70 20 90 28" fill="none" stroke="#7fb4ff" stroke-width="1.4" opacity=".35"/>`, "ds-manta"),
  // A great whale, far off: a soft silhouette.
  whale: (col = "#0c2a62") => svg("0 0 220 78", 200, 71, `<path d="M8 42 Q30 16 92 18 Q160 18 196 34 Q214 40 214 46 Q200 58 150 62 Q90 68 40 58 Q16 54 8 42 Z" fill="${col}"/>
      <path d="M196 34 Q210 22 218 10 Q214 28 208 38 Z M196 40 Q212 50 218 64 Q208 52 200 46 Z" fill="${col}"/>
      <path d="M70 58 Q64 72 50 76 Q56 64 58 56 Z" fill="${col}"/>
      <path d="M30 52 Q80 62 150 58 M40 56 Q90 64 140 61" fill="none" stroke="#5f8fe0" stroke-width="1.2" opacity=".25"/>
      <circle cx="34" cy="38" r="2" fill="#8fb8ff" opacity=".45"/>`, "ds-whale"),
  // Shark silhouette.
  shark: (col = "#0e2a5e") => svg("0 0 120 50", 104, 43, `<path d="M4 26 Q24 12 62 13 Q92 14 112 24 Q94 34 62 35 Q24 36 4 26 Z" fill="${col}"/>
      <path d="M52 14 Q58 0 66 -2 Q64 8 68 14 Z M100 22 Q112 10 118 6 Q114 18 110 24 Q114 30 118 42 Q110 36 100 28 Z M46 33 Q40 44 30 46 Q36 38 38 32 Z" fill="${col}"/>
      <path d="M10 27 Q40 31 80 30" fill="none" stroke="#7fa8ff" stroke-width="1.2" opacity=".3"/>`, "ds-shark"),
  // Lanternfish: dark little fish with glowing dots.
  lantern: () => {
    const one = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10 0 Q-2 -6 8 -2 L13 -5 L12 0 L13 5 L8 2 Q-2 6 -10 0 Z" fill="#071634"/><circle cx="-6" cy="-1" r="1.6" fill="#9ef3ff" class="ds-glow"/><g fill="#7fe8ff" class="ds-glow"><circle cx="-3" cy="2.2" r=".9"/><circle cx="0" cy="2.6" r=".9"/><circle cx="3" cy="2.3" r=".9"/></g></g>`;
    return svg("0 0 80 40", 76, 38, one(20, 12, 1.2) + one(52, 24, 1) + one(30, 31, 0.8), "ds-lantern");
  },
  // Bioluminescent jellyfish.
  jelly: (hue = "cyan") => {
    const g = uid(), c = hue === "violet" ? ["#f2ddff", "#b98cff", "#6a3cff"] : ["#e4fdff", "#69dcff", "#1a7dff"];
    return svg("0 0 48 92", 40, 77, `<defs><radialGradient id="${g}" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="${c[0]}" stop-opacity=".95"/><stop offset=".55" stop-color="${c[1]}" stop-opacity=".7"/><stop offset="1" stop-color="${c[2]}" stop-opacity=".15"/></radialGradient></defs>
      <g class="ds-tent" fill="none" stroke="${c[1]}" stroke-width="1.3" stroke-linecap="round" opacity=".7"><path d="M14 30 Q10 48 16 62 Q20 74 14 88"/><path d="M22 31 Q26 50 21 66 Q18 78 23 90"/><path d="M30 31 Q26 48 31 62 Q35 74 30 86"/><path d="M36 29 Q40 44 35 58"/></g>
      <path d="M18 30 Q20 44 24 50 Q28 44 30 30" fill="${c[1]}" opacity=".35"/>
      <path d="M4 30 Q4 6 24 6 Q44 6 44 30 Q38 34 32 30 Q28 34 24 30 Q20 34 16 30 Q10 34 4 30 Z" fill="url(#${g})"/>
      <path d="M11 20 Q14 11 22 10" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>`, "ds-jelly ds-glowbody");
  },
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
  // Treasure chest with a warm glow.
  chest: () => {
    const g = uid();
    return svg("0 0 70 52", 56, 42, `<defs><radialGradient id="${g}" cx=".5" cy=".4" r=".55"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="35" cy="22" rx="34" ry="20" fill="url(#${g})" class="ds-glow"/>
      <path d="M12 24 Q12 10 35 9 Q58 10 58 24 Z" fill="#6b3d1d"/><path d="M14 22 Q20 14 35 13" fill="none" stroke="#c98a4a" stroke-width="1.6" opacity=".7"/>
      <rect x="12" y="24" width="46" height="22" rx="2" fill="#7a4622"/><rect x="12" y="24" width="46" height="4" fill="#e0b54a"/>
      <rect x="32" y="26" width="6" height="8" rx="1.4" fill="#ffd76a"/>
      <g fill="#ffd76a"><circle cx="20" cy="22" r="3"/><circle cx="26" cy="20" r="2.6"/><circle cx="46" cy="21" r="3"/><circle cx="52" cy="23" r="2.2"/></g>`, "ds-chest");
  },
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
  // Anglerfish in the dark, with its lure.
  angler: () => svg("0 0 90 64", 80, 57, `<path d="M8 38 Q10 18 36 16 Q62 16 70 34 Q62 54 36 54 Q14 54 8 38 Z" fill="#070a18"/>
      <path d="M70 34 L86 24 L84 34 L86 44 Z" fill="#070a18"/>
      <path d="M14 38 L20 33 L24 39 L28 33 L32 40 L36 34 L40 40" fill="none" stroke="#c9d3ff" stroke-width="1.2" opacity=".55"/>
      <path d="M30 17 Q28 4 14 6" fill="none" stroke="#1b2040" stroke-width="1.6"/>
      <circle cx="13" cy="7" r="4" fill="#fff6b8" class="ds-lure"/>
      <circle cx="26" cy="28" r="2.4" fill="#9fb3ff" opacity=".6"/>`, "ds-angler"),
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
    <div class="ds-hero-sky"><span class="ds-hero-sun"></span></div>
    <div class="ds-hero-water">${raysHtml()}
      <span class="ds-hero-kelp l">${DS.kelp(150, 3)}</span><span class="ds-hero-kelp r">${DS.kelp(130, 7)}</span>
      <span class="ds-hero-school">${DS.school(9)}</span>
      <span class="ds-hero-manta">${DS.manta("#0f3b80")}</span>
      <span class="ds-hero-jelly">${DS.jelly("violet")}</span>
      <span class="ds-hero-bubbles">${"<i></i>".repeat(7)}</span>
      <span class="ds-hero-sub">${subSvg(palHtml)}</span>
    </div>
  </div>`;
}

/* ---------------- Shoal: the sunlit reef ---------------- */

// One fish for a shoal: tinted by `color` (currentColor), shaded with a dark
// back, a pale belly, a lateral stripe and a glossy eye. Faces left.
export const REEF_FISH = `<svg viewBox="0 0 40 24" class="sh-fish-svg" aria-hidden="true">`
  + `<path d="M28.5 12 38.5 4.2c.9-.6 1.6 0 1.3 1L37.6 12l2.2 6.8c.3 1-.4 1.6-1.3 1z" fill="currentColor"/>`
  + `<path d="M15 4.6 C18 1.2 23 1.4 25.6 5.4 Z" fill="currentColor"/><path d="M15 4.6 C18 1.2 23 1.4 25.6 5.4 Z" fill="#000" opacity=".22"/>`
  + `<path d="M29.5 12C25.4 5.2 18 3 11.4 4.4 7.4 5.3 4.3 8.1 2.2 12c2.1 3.9 5.2 6.7 9.2 7.6C18 21 25.4 18.8 29.5 12z" fill="currentColor"/>`
  + `<path d="M2.2 12C4.3 8.1 7.4 5.3 11.4 4.4 18 3 25.4 5.2 29.5 12 22 9.2 12 8.6 2.2 12z" fill="#000" opacity=".2"/>`
  + `<path d="M3.6 13.6c2.4 3 5 4.9 8.4 5.6 5.8 1.2 12.3-.4 16.4-5.4-7 3.4-16.6 3.6-24.8-.2z" fill="#fff" opacity=".42"/>`
  + `<path d="M7 12.4 C13 11 21 11.2 27 12.6" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".55"/>`
  + `<path d="M14.6 15.4 Q17.4 19.4 20.6 16.6 Z" fill="#000" opacity=".18"/>`
  + `<circle cx="8.4" cy="10.4" r="2.3" fill="#fff"/><circle cx="8" cy="10.5" r="1.35" fill="#16233a"/><circle cx="7.5" cy="9.9" r=".5" fill="#fff"/>`
  + `</svg>`;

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

// The reef the shoal starts from: 700 wide, cut to the middle on a phone.
export function reefSvg(seed = 5) {
  const r = rnd(seed), g = uid(), rk = uid(), sd = uid();
  // back reef: a soft teal ridge
  let back = "M0 130 L0 78";
  for (let x = 0; x <= 700; x += 35) back += ` Q${f(x + 17)} ${f(56 + r() * 26)} ${f(x + 35)} ${f(70 + r() * 18)}`;
  back += " L700 130 Z";
  const staghorn = (x, y, s, col) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round"><path d="M0 0 V-22 M0 -12 L-10 -26 M0 -16 L9 -30 M-10 -26 L-14 -36 M9 -30 L6 -40 M9 -30 L17 -36 M-5 -19 L-1 -32"/></g>`;
  const fan = (x, y, s, col) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C-24 -10 -26 -40 -10 -52 C0 -58 14 -56 22 -44 C32 -28 22 -8 0 0Z" fill="${col}" opacity=".9"/><g stroke="#fff" stroke-width="1" opacity=".35" fill="none"><path d="M0 0 L-12 -46 M0 0 L2 -54 M0 0 L16 -42 M0 0 L-20 -30 M0 0 L22 -26 M-18 -38 Q2 -46 20 -34 M-22 -20 Q0 -30 24 -18"/></g><path d="M0 0 V6" stroke="#7a3d8f" stroke-width="3"/></g>`;
  const brain = (x, y, w, col) => `<g transform="translate(${x} ${y})"><path d="M${-w} 0 Q${-w} ${-w * 0.95} 0 ${-w * 0.95} Q${w} ${-w * 0.95} ${w} 0 Z" fill="${col}"/><g fill="none" stroke="#000" stroke-opacity=".16" stroke-width="1.6"><path d="M${-w * 0.8} -4 q${w * 0.2} -6 ${w * 0.4} 0 t${w * 0.4} 0 t${w * 0.4} 0 t${w * 0.4} 0"/><path d="M${-w * 0.6} ${-w * 0.4} q${w * 0.2} -6 ${w * 0.4} 0 t${w * 0.4} 0 t${w * 0.4} 0"/></g><path d="M${-w * 0.6} ${-w * 0.7} Q0 ${-w * 1.05} ${w * 0.5} ${-w * 0.75}" fill="none" stroke="#fff" stroke-width="2" opacity=".35" stroke-linecap="round"/></g>`;
  const tube = (x, y, col) => `<g transform="translate(${x} ${y})"><rect x="-5" y="-30" width="9" height="30" rx="4" fill="${col}"/><rect x="5" y="-22" width="8" height="22" rx="4" fill="${col}"/><rect x="-13" y="-18" width="8" height="18" rx="4" fill="${col}"/><g fill="#000" opacity=".25"><ellipse cx="-.5" cy="-29" rx="3" ry="1.6"/><ellipse cx="9" cy="-21" rx="2.6" ry="1.4"/><ellipse cx="-9" cy="-17" rx="2.6" ry="1.4"/></g></g>`;
  const anemone = (x, y) => { let t = ""; for (let i = 0; i < 11; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 10); t += `<path d="M0 -6 Q${f(Math.cos(a) * 10)} ${f(-6 + Math.sin(a) * 18)} ${f(Math.cos(a) * 15)} ${f(-6 + Math.sin(a) * 22)}" />`; } return `<g transform="translate(${x} ${y})"><g class="ds-tent" fill="none" stroke="#ff9cc2" stroke-width="3.4" stroke-linecap="round">${t}</g><ellipse cx="0" cy="-3" rx="11" ry="6" fill="#c2457a"/></g>`; };
  const clown = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M10 0 L16 -5 V5 Z" fill="#ff7a1a"/><ellipse cx="0" cy="0" rx="11" ry="6.5" fill="#ff7a1a"/><path d="M-4 -6 Q-2 0 -4 6 M4 -6 Q6 0 4 6" stroke="#fff" stroke-width="2.6" fill="none"/><circle cx="-7" cy="-1.5" r="1.5" fill="#1b1b2a"/></g>`;
  const grass = (x, y, h, col) => `<g class="ds-weed" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round"><path d="M${x} ${y} q-3 ${f(-h * 0.5)} 2 ${f(-h)}"/><path d="M${x + 5} ${y} q4 ${f(-h * 0.45)} -1 ${f(-h * 0.85)}"/><path d="M${x + 10} ${y} q-2 ${f(-h * 0.4)} 3 ${f(-h * 0.7)}"/></g>`;
  const star = (x, y, rot) => { let p = ""; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 3 : 8; p += `${i ? "L" : "M"}${f(Math.cos(a) * rr)} ${f(Math.sin(a) * rr)} `; } return `<path transform="translate(${x} ${y}) rotate(${rot})" d="${p}Z" fill="#ff7a45" stroke="#d9552a" stroke-width="1" stroke-linejoin="round"/>`; };
  const rock = (x, y, w, h) => `<path d="M${x - w} ${y} Q${x - w} ${y - h} ${x - w * 0.2} ${y - h * 1.05} Q${x + w * 0.9} ${y - h * 0.95} ${x + w} ${y} Z" fill="url(#${rk})"/>`;
  return `<svg class="ds-reef" viewBox="0 0 700 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
    <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a8a95"/><stop offset="1" stop-color="#145a68"/></linearGradient>
    <linearGradient id="${rk}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c8f8c"/><stop offset="1" stop-color="#245a5f"/></linearGradient>
    <linearGradient id="${sd}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ecd9a6"/><stop offset="1" stop-color="#d9c38c"/></linearGradient></defs>
    <path d="${back}" fill="url(#${g})" opacity=".75"/>
    ${rock(90, 112, 46, 34)}${rock(300, 114, 38, 26)}${rock(470, 112, 52, 36)}${rock(640, 114, 44, 30)}
    ${fan(60, 84, 1, "#b65fd6")}${fan(520, 82, 0.8, "#d46ad1")}${fan(690, 92, 0.9, "#9b5fe0")}
    ${staghorn(140, 100, 1.1, "#ff8a7a")}${staghorn(380, 108, 0.9, "#ffb36b")}${staghorn(600, 98, 1, "#ff8a7a")}
    ${brain(225, 116, 22, "#e9a96b")}${brain(450, 98, 18, "#f2c066")}${brain(30, 116, 16, "#e9a96b")}
    ${tube(270, 112, "#f6b94a")}${tube(560, 116, "#ff7a8a")}${tube(410, 120, "#7fd0c0")}
    ${anemone(340, 116)}${clown(352, 92, 0.8)}
    ${grass(170, 124, 30, "#3fae6a")}${grass(500, 124, 26, "#56c07a")}${grass(10, 124, 24, "#3fae6a")}${grass(660, 124, 28, "#56c07a")}
    <path d="M0 116 Q60 110 120 116 T240 116 T360 117 T480 115 T600 117 T700 115 V130 H0Z" fill="url(#${sd})"/>
    <g fill="none" stroke="#c9ae72" stroke-width="1.2" opacity=".7"><path d="M40 124 q10 -3 20 0 M190 126 q10 -3 20 0 M430 125 q10 -3 20 0 M590 126 q10 -3 20 0"/></g>
    ${star(120, 122, 10)}${star(470, 124, -14)}
  </svg>`;
}

Object.assign(DS, {
  // Bottlenose dolphin, side on, facing left.
  dolphin: () => {
    const g = uid();
    return svg("0 0 120 52", 100, 43, `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d7f9e"/><stop offset=".55" stop-color="#8eb0c8"/><stop offset="1" stop-color="#e6f0f6"/></linearGradient></defs>
      <path d="M96 26 Q108 16 118 12 Q112 24 112 28 Q114 34 118 44 Q106 38 96 30 Z" fill="#5d7f9e"/>
      <path d="M52 14 Q56 2 66 0 Q62 8 64 16 Z" fill="#5d7f9e"/>
      <path d="M4 28 Q8 24 16 23 Q28 12 56 12 Q84 13 100 26 Q86 38 56 39 Q30 40 18 33 Q8 32 4 28 Z" fill="url(#${g})"/>
      <path d="M44 36 Q40 46 30 50 Q34 40 36 35 Z" fill="#6f91ae"/>
      <path d="M18 33 Q40 36 70 34" fill="none" stroke="#fff" stroke-width="1.4" opacity=".5"/>
      <circle cx="21" cy="24.5" r="1.8" fill="#1b2433"/><circle cx="20.5" cy="24" r=".6" fill="#fff"/>
      <path d="M30 15 Q46 10 62 12" fill="none" stroke="#fff" stroke-width="2" opacity=".35" stroke-linecap="round"/>`, "ds-dolphin");
  },
  // A small sailing boat.
  sail: () => svg("0 0 80 70", 64, 56, `<path d="M40 4 V50" stroke="#6b4a2f" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M38 8 Q20 30 12 48 H38 Z" fill="#fdfdfd"/><path d="M38 8 Q26 30 22 48 H38 Z" fill="#000" opacity=".05"/>
      <path d="M42 12 Q58 30 64 46 H42 Z" fill="#ffd6c9"/>
      <path d="M40 4 L50 7 L40 10 Z" fill="#e2574c"/>
      <path d="M6 52 H74 L66 64 H14 Z" fill="#e2574c"/><path d="M10 56 H70" stroke="#fff" stroke-width="2"/><path d="M14 64 H66 L64 67 H16 Z" fill="#a7372d"/>`, "ds-sail"),
  // Three reef fish (tangs) in a little group.
  tangs: (body = "#ffd23f", fin = "#f2a91e") => {
    const one = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M10 0 L17 -6 L16 0 L17 6 Z" fill="${fin}"/><path d="M-12 0 Q-6 -11 6 -9 Q12 -6 12 0 Q12 6 6 9 Q-6 11 -12 0 Z" fill="${body}"/><path d="M-12 0 Q-6 -11 6 -9 Q12 -6 12 0 Q0 -3 -12 0Z" fill="#000" opacity=".1"/><path d="M-6 -8 Q2 -14 8 -9" fill="${fin}"/><path d="M-6 8 Q2 14 8 9" fill="${fin}"/><circle cx="-6" cy="-2" r="1.6" fill="#1b1b2a"/><circle cx="-6.4" cy="-2.4" r=".5" fill="#fff"/><path d="M-11 1 L-14 2" stroke="${fin}" stroke-width="1.4"/></g>`;
    return svg("0 0 70 44", 58, 36, one(18, 14, 1) + one(46, 22, 0.9) + one(24, 33, 0.8), "ds-tangs");
  },
  // A gull, gliding.
  gull: () => svg("0 0 40 18", 30, 14, `<path d="M2 9 Q10 2 19 9 Q28 2 38 8 Q28 6 20 13 Q12 6 2 9 Z" fill="#fdfdfd"/><path d="M19 9 Q20 11 21 9" stroke="#55667a" stroke-width="1" fill="none"/><path d="M2 9 Q4 8 6 8.4 M34 7.4 Q36 7.6 38 8" stroke="#55667a" stroke-width="1.4" fill="none" stroke-linecap="round"/>`, "ds-gull"),
});

// Shoal's lobby banner: a sunlit reef with your shoal swirling above it.
export function reefHeroHtml(schoolHtml) {
  return `<div class="ds-hero sh-reefhero" aria-hidden="true">
    <div class="ds-hero-sky"><span class="ds-hero-sun"></span><span class="sh-hero-gull">${DS.gull()}</span></div>
    <div class="ds-hero-water">${raysHtml()}<div class="sh-hero-caustics">${causticsHtml()}</div>
      <span class="sh-hero-turtle">${DS.turtle()}</span>
      <span class="sh-hero-tangs">${DS.tangs("#3a8cff", "#ffd23f")}</span>
      <div class="sh-hero-reef">${reefSvg(5)}</div>
      <div class="sh-school sh-hero-school">${schoolHtml}</div>
    </div>
  </div>`;
}
