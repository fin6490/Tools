// pals.js — the Daily Champion trophies and the pals they unlock. Eight tiers,
// from playing your first daily up to winning a week; each trophy hatches an
// animated sea pal (our own SVG art) that lives in the corner of every page,
// or rides along with your mouse cursor. No imports, so any page can load it.
// What's earned lives in this browser ("spindeck.trophies"); trophies.js checks
// the closed Champion boards and pal.js shows the pal.

const OUT = "#2b2140";
const KEY = "spindeck.trophies";

/* ---------- the trophies ---------- */
// test(stats) decides each one; prog(stats) says how close you are.
export const PALS = [
  { id: "krill", name: "Pip the Krill", short: "Pip", metal: "Bronze", req: "Play any daily", test: (s) => s.days >= 1, prog: (s) => [Math.min(s.days, 1), 1, ""] },
  { id: "crab", name: "Snips the Crab", short: "Snips", metal: "Bronze", req: "Play dailies on 3 different days", test: (s) => s.days >= 3, prog: (s) => [Math.min(s.days, 3), 3, `${Math.min(s.days, 3)} of 3 days`] },
  { id: "puffer", name: "Puff the Pufferfish", short: "Puff", metal: "Bronze", req: "Finish every daily in one day", test: (s) => s.fullSets >= 1, prog: (s) => [Math.min(s.bestCount, s.total), s.total, `Best day so far: ${s.bestCount} of ${s.total}`] },
  { id: "turtle", name: "Shelly the Turtle", short: "Shelly", metal: "Silver", req: "Play dailies 7 days in a row", test: (s) => s.streak >= 7, prog: (s) => [Math.min(s.streak, 7), 7, `Longest run: ${s.streak} ${s.streak === 1 ? "day" : "days"}`] },
  { id: "octopus", name: "Inky the Octopus", short: "Inky", metal: "Silver", req: "Finish a day in the top 10 on the Daily Champion board", test: (s) => s.bestRank <= 10, prog: (s) => rankProg(s.bestRank, 10) },
  { id: "dolphin", name: "Echo the Dolphin", short: "Echo", metal: "Gold", req: "Finish a day in the top 3 on the Daily Champion board", test: (s) => s.bestRank <= 3, prog: (s) => rankProg(s.bestRank, 3) },
  { id: "shark", name: "Fang the Shark", short: "Fang", metal: "Gold", req: "Be the Daily Champion: finish a day at #1", test: (s) => s.bestRank === 1, prog: (s) => rankProg(s.bestRank, 1) },
  { id: "whale", name: "Regal the Whale", short: "Regal", metal: "Legend", req: "Win a week: top of the weekly league when it closes", test: (s) => s.bestWeek === 1, prog: (s) => (s.bestWeek < Infinity ? [0, 1, `Best week so far: #${s.bestWeek}`] : [0, 1, "No finished week yet"]) },
];
function rankProg(best, need) {
  if (best === Infinity) return [0, 1, "No finished day yet"];
  return [best <= need ? 1 : 0, 1, `Best finish so far: #${best}`];
}
export const PAL_BY_ID = Object.fromEntries(PALS.map((p) => [p.id, p]));
export const METAL_COLOR = { Bronze: "#cd8a4b", Silver: "#b9c4cf", Gold: "#ffc93d", Legend: "#b98cff" };

/* ---------- storage ---------- */
export const dayNum = () => Math.max(1, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1);
export function readT() {
  let t = null;
  try { t = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {}
  if (!t || typeof t !== "object") t = {};
  if (!Array.isArray(t.days)) t.days = [];          // UTC day numbers with at least one daily
  if (!t.counts || typeof t.counts !== "object") t.counts = {}; // day -> dailies finished that day
  if (!t.got || typeof t.got !== "object") t.got = {};          // trophy id -> day earned
  if (!Array.isArray(t.seen)) t.seen = [];          // unlocks already celebrated
  if (typeof t.bestRank !== "number") t.bestRank = 0;   // 0 = none yet
  if (typeof t.bestWeek !== "number") t.bestWeek = 0;
  if (typeof t.total !== "number") t.total = 10;
  if (typeof t.palOn !== "boolean") t.palOn = true;
  if (typeof t.cursor !== "boolean") t.cursor = false;
  return t;
}
export function writeT(t) {
  t.days = [...new Set(t.days)].sort((a, b) => a - b).slice(-400);
  const keep = new Set(t.days.slice(-60).map(String));
  Object.keys(t.counts).forEach((d) => { if (!keep.has(d)) delete t.counts[d]; });
  try { localStorage.setItem(KEY, JSON.stringify(t)); } catch {}
}

export function statsOf(t) {
  const days = [...new Set(t.days)].sort((a, b) => a - b);
  let streak = 0, run = 0;
  days.forEach((d, i) => { run = i && d === days[i - 1] + 1 ? run + 1 : 1; streak = Math.max(streak, run); });
  const counts = Object.values(t.counts).map(Number);
  const bestCount = counts.length ? Math.max(...counts) : 0;
  return {
    days: days.length, streak, total: t.total || 10, bestCount,
    fullSets: new Set([...(t.fullDays || []), ...Object.keys(t.counts).filter((d) => t.counts[d] >= (t.total || 10)).map(Number)]).size,
    bestRank: t.bestRank || Infinity, bestWeek: t.bestWeek || Infinity,
  };
}
// Award anything newly earned; returns the new ids (best first).
export function award(t) {
  const s = statsOf(t), fresh = [];
  PALS.forEach((p) => { if (!t.got[p.id] && p.test(s)) { t.got[p.id] = dayNum(); fresh.push(p.id); } });
  return fresh.reverse();
}
export const unlocked = (t) => PALS.filter((p) => t.got[p.id]);
// Your pal: the one you picked, else the best you've unlocked.
export function currentPal(t) {
  if (t.pal && t.got[t.pal]) return t.pal;
  const u = unlocked(t);
  return u.length ? u[u.length - 1].id : null;
}
export const nextTrophy = (t) => PALS.find((p) => !t.got[p.id]) || null;

/* ---------- the art (64×64, flat SVG, animated by CSS classes) ---------- */
const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${OUT}" stroke-width="1.8"/><circle cx="${(x + r * 0.22).toFixed(1)}" cy="${(y + r * 0.15).toFixed(1)}" r="${(r * 0.52).toFixed(1)}" fill="${OUT}"/><circle cx="${(x + r * 0.42).toFixed(1)}" cy="${(y - r * 0.18).toFixed(1)}" r="${(r * 0.2).toFixed(1)}" fill="#fff"/>`;
const eyes = (x1, x2, y, r) => `<g class="pal-eyes">${eye(x1, y, r)}${eye(x2, y, r)}</g>`;
const cheeks = (x1, x2, y) => `<circle cx="${x1}" cy="${y}" r="2.3" fill="#ff7aa8" opacity=".55"/><circle cx="${x2}" cy="${y}" r="2.3" fill="#ff7aa8" opacity=".55"/>`;
const smile = (cx, cy, w = 3) => `<path d="M${cx - w} ${cy} q${w} ${w} ${2 * w} 0" fill="none" stroke="${OUT}" stroke-width="1.8" stroke-linecap="round"/>`;
const S = (extra = "") => `stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round" ${extra}`;

const ART = {
  krill: () => `
    <path class="pal-p1" d="M46 20 Q52 7 62 5 M42 20 Q44 8 53 3" fill="none" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/>
    <path d="M14 36 L3 27 L5 37 L3 47 Z" fill="#e0607e" ${S()}/>
    <ellipse cx="28" cy="39" rx="17" ry="11" fill="#ff8fab" ${S()}/>
    <path d="M20 29 q-3 10 0 20 M27 28 q-3 11 0 22" fill="none" stroke="#e0607e" stroke-width="2"/>
    <g class="pal-p2"><path d="M20 49 l-2 7 M26 50 l-1 7 M32 50 l0 7" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/></g>
    <circle cx="44" cy="33" r="13" fill="#ff8fab" ${S()}/>
    ${eyes(40, 49, 31, 3.8)}${cheeks(38, 51, 37)}${smile(44.5, 38, 2.5)}`,
  crab: () => `
    <path d="M16 47 l-9 4 M17 51 l-7 7 M48 47 l9 4 M47 51 l7 7" stroke="${OUT}" stroke-width="2.6" stroke-linecap="round"/>
    <g class="pal-p1"><path d="M19 40 Q10 37 10 30" fill="none" stroke="${OUT}" stroke-width="3"/><circle cx="9" cy="24" r="7" fill="#ff6b4a" ${S()}/><path d="M4 19 L9 24 L13 18" fill="#ffb199" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/></g>
    <g class="pal-p2"><path d="M45 40 Q54 37 54 30" fill="none" stroke="${OUT}" stroke-width="3"/><circle cx="55" cy="24" r="7" fill="#ff6b4a" ${S()}/><path d="M51 18 L55 24 L60 19" fill="#ffb199" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/></g>
    <path d="M26 33 L24 21 M38 33 L40 21" stroke="${OUT}" stroke-width="2.6"/>
    <ellipse cx="32" cy="42" rx="19" ry="13" fill="#ff6b4a" ${S()}/>
    <circle cx="22" cy="37" r="1.7" fill="#ffb199"/><circle cx="42" cy="36" r="1.4" fill="#ffb199"/><circle cx="36" cy="50" r="1.4" fill="#ffb199"/>
    ${eyes(24, 40, 18, 5)}${cheeks(24, 40, 45)}${smile(32, 44, 3)}`,
  puffer: () => {
    let spikes = "";
    for (let a = 0; a < 360; a += 30) {
      const r = (d) => (d * Math.PI) / 180, P = (d, R) => `${(34 + R * Math.cos(r(d))).toFixed(1)} ${(34 - R * Math.sin(r(d))).toFixed(1)}`;
      spikes += `<path d="M${P(a - 8, 19)} L${P(a, 27)} L${P(a + 8, 19)} Z" fill="#e0a93a" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`;
    }
    return `<g class="pal-puff">${spikes}
      <path class="pal-p1" d="M14 34 L3 26 L5 34 L3 42 Z" fill="#e0a93a" ${S()}/>
      <circle cx="34" cy="34" r="20" fill="#ffd166" ${S()}/>
      <ellipse cx="34" cy="45" rx="13" ry="6" fill="#fff1c7"/>
      <circle cx="26" cy="21" r="1.8" fill="#e0a93a"/><circle cx="34" cy="18" r="1.5" fill="#e0a93a"/><circle cx="42" cy="21" r="1.8" fill="#e0a93a"/>
      <path class="pal-p2" d="M28 40 q-7 5 -3 11 q4 -2 6 -8 Z" fill="#e0a93a" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>
      ${eyes(28, 41, 30, 4.6)}${cheeks(25, 44, 37)}<ellipse cx="35" cy="39.5" rx="2.6" ry="2.1" fill="${OUT}"/></g>`;
  },
  turtle: () => `
    <ellipse class="pal-p2" cx="14" cy="46" rx="7.5" ry="4" fill="#6cc070" ${S()} transform="rotate(-25 14 46)"/>
    <ellipse class="pal-p1" cx="42" cy="48" rx="8.5" ry="4.5" fill="#6cc070" ${S()} transform="rotate(25 42 48)"/>
    <path d="M8 42 Q10 16 31 16 Q50 16 53 40 Q31 46 8 42 Z" fill="#3f8f4a" ${S()}/>
    <path d="M18 24 L23 31 L31 27 L39 31 L44 24 M23 31 L21 41 M31 27 V42 M39 31 L41 41" fill="none" stroke="#2c6b36" stroke-width="2"/>
    <path d="M9 42 Q31 47 53 40" fill="none" stroke="#a7d98b" stroke-width="3"/>
    <circle cx="53" cy="33" r="10" fill="#6cc070" ${S()}/>
    ${eyes(49.5, 56.5, 31, 3)}${cheeks(48, 58.5, 36)}${smile(53, 37, 2.2)}`,
  octopus: () => {
    const tent = ["M18 34 q-6 12 -1 18 q3 4 -3 8", "M27 37 q-2 12 2 17 q2 4 -2 7", "M37 37 q2 12 -2 17 q-2 4 2 7", "M46 34 q6 12 1 18 q-3 4 3 8"];
    return `<g class="pal-tent">${tent.map((d) => `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="9" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#9b6fe0" stroke-width="5.5" stroke-linecap="round"/>`).join("")}</g>
      <path d="M12 38 Q10 8 32 8 Q54 8 52 38 Q32 44 12 38 Z" fill="#b388eb" ${S()}/>
      <circle cx="20" cy="18" r="2.6" fill="#d9c6f8"/><circle cx="44" cy="17" r="2" fill="#d9c6f8"/><circle cx="39" cy="12" r="1.4" fill="#d9c6f8"/>
      ${eyes(25, 39, 26, 5)}${cheeks(21, 43, 33)}${smile(32, 33, 3)}`;
  },
  dolphin: () => `
    <path class="pal-p1" d="M11 41 L1 32 L4 42 L1 52 Z" fill="#3f8fd0" ${S()}/>
    <path d="M27 25 Q29 12 38 9 Q35 18 37 26 Z" fill="#3f8fd0" ${S()}/>
    <path d="M8 42 Q14 26 34 24 Q50 22 58 32 Q62 36 60 38 L52 38 Q46 46 30 47 Q16 48 8 42 Z" fill="#5ab0f0" ${S()}/>
    <path d="M18 44 Q32 46 46 40 Q50 38 56 38.6 Q48 44 34 45.6 Q24 46.4 18 44 Z" fill="#d6ecff"/>
    <path class="pal-p2" d="M31 42 q-2 8 -9 11 q2 -6 2 -11 Z" fill="#3f8fd0" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    <g class="pal-eyes">${eye(47, 30, 4)}</g><circle cx="46" cy="36" r="2.2" fill="#ff7aa8" opacity=".55"/>
    <path d="M51 35.5 q4 2.4 8 -0.6" fill="none" stroke="${OUT}" stroke-width="1.8" stroke-linecap="round"/>`,
  shark: () => `
    <path class="pal-p1" d="M11 36 L0 22 L4 36 L0 50 Z" fill="#7189a3" ${S()}/>
    <path d="M25 24 L33 5 L40 24 Z" fill="#7189a3" ${S()}/>
    <path d="M8 36 Q16 22 36 22 Q54 22 62 34 Q54 46 36 46 Q16 46 8 36 Z" fill="#8fa3b8" ${S()}/>
    <path d="M18 40 Q36 49 58 39 Q40 45 18 40 Z" fill="#e8eef4"/>
    <path d="M38 29 q-2 4 0 8 M42 29 q-2 4 0 8" fill="none" stroke="#5d7390" stroke-width="1.6"/>
    <path class="pal-p2" d="M31 42 l-9 10 l13 -6 Z" fill="#7189a3" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    <g class="pal-eyes">${eye(52, 29, 3.6)}</g><path d="M47.5 24.5 l8 2" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/>
    <path d="M45 37 Q53 42 60.5 35.5 Z" fill="#fff" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M47 37.6 l1.6 2 l1.6 -1.4 l1.6 2 l1.6 -1.6 l1.6 1.4 l1.6 -2.2" fill="none" stroke="${OUT}" stroke-width="1"/>`,
  whale: () => `
    <g class="pal-spout"><path d="M22 18 q-3 -6 -8 -8 M22 18 q0 -7 0 -12 M22 18 q3 -6 8 -8" fill="none" stroke="#7fd3ff" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="8" r="1.8" fill="#7fd3ff"/><circle cx="32" cy="8" r="1.8" fill="#7fd3ff"/></g>
    <path class="pal-p1" d="M10 38 Q2 30 2 21 Q8 28 12 28 Q8 22 12 15 Q16 26 16 34 Z" fill="#2f4fb8" ${S()}/>
    <path d="M8 40 Q8 20 34 20 Q58 20 60 38 Q60 54 36 54 Q12 54 8 40 Z" fill="#3d63dd" ${S()}/>
    <path d="M18 46 Q36 56 57 44 Q53 52.5 36 52.5 Q24 52.5 18 46 Z" fill="#a9c4ff"/>
    <path d="M28 49 l1 3 M35 50 l0.5 3 M42 49.5 l0 3 M49 48 l-0.5 3" stroke="#7d9cf0" stroke-width="1.4"/>
    <path class="pal-p2" d="M30 46 q-4 8 -11 8 q4 -4 4 -10 Z" fill="#2f4fb8" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M35 22 L35 11 L40 16 L44 7 L48 16 L53 11 L53 22 Z" fill="#ffd23f" ${S()}/>
    <circle cx="44" cy="15" r="1.9" fill="#ff4d6d"/><circle cx="38.5" cy="19" r="1.3" fill="#4dd0ff"/><circle cx="49.5" cy="19" r="1.3" fill="#4dd0ff"/>
    ${eyes(38, 51, 34, 4)}${cheeks(35, 54, 40.5)}${smile(44.5, 41, 3)}`,
  egg: () => `<g class="pal-egg">
    <ellipse cx="32" cy="36" rx="17" ry="22" fill="#fff4dc" ${S()}/>
    <circle cx="24" cy="27" r="3" fill="#9fd8cb"/><circle cx="38" cy="21" r="2.5" fill="#9fd8cb"/><circle cx="41" cy="42" r="3.6" fill="#9fd8cb"/><circle cx="25" cy="47" r="2" fill="#9fd8cb"/>
    <path d="M17 35 l5 -3 l4 4 l5 -4 l4 4 l5 -3 l4 3" fill="none" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/></g>`,
};
export function palSvg(id, cls = "") {
  const art = ART[id] || ART.egg;
  const label = PAL_BY_ID[id] ? PAL_BY_ID[id].name : "A pal's egg";
  return `<svg class="pal-svg pal-${id} ${cls}" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="${label}">${art()}</svg>`;
}
// A mouse cursor: a normal arrow with your pal riding beside it (hotspot 2,2).
export function cursorUrl(id) {
  const art = ART[id]; if (!art) return "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34"><path d="M2 2 L2 19 L6.5 14.8 L10 22 L13 20.6 L9.6 13.6 L15.5 13.4 Z" fill="#fff" stroke="#000" stroke-width="1.4" stroke-linejoin="round"/><svg x="13" y="13" width="21" height="21" viewBox="0 0 64 64">${art()}</svg></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, " "))}") 2 2`;
}
