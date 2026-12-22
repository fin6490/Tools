// pals.js — the Daily Champion trophies and the pals they unlock. Eight tiers,
// from playing your first daily up to winning a week; each trophy hatches an
// animated sea pal (our own SVG art) that lives in the corner of every page,
// or rides along with your mouse cursor. No imports, so any page can load it.
// What's earned lives in this browser ("spindeck.trophies"); trophies.js checks
// the closed Champion boards and pal.js shows the pal.

const OUT = "#2b2140";
const KEY = "spindeck.trophies";

/* ---------- the trophies ---------- */
// Six tiers, four trophies each. test(stats) decides each one; prog(stats)
// says how close you are: [have, need, text]. The first ones come quickly; the
// top tiers take months of play (long runs, many wins, winning weeks).
const count = (key, n, unit) => (s) => [Math.min(s[key], n), n, `${Math.min(s[key], n)} of ${n} ${unit}`];
const rankProg = (best, need) => (best === Infinity ? [0, 1, "No finished day yet"] : [best <= need ? 1 : 0, 1, `Best finish so far: #${best}`]);
export const TIERS = ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Legend"];
export const PALS = [
  // Bronze: your first week
  { id: "krill", name: "Pip the Krill", metal: "Bronze", req: "Play any daily", test: (s) => s.days >= 1, prog: (s) => [Math.min(s.days, 1), 1, ""] },
  { id: "crab", name: "Snips the Crab", metal: "Bronze", req: "Play dailies on 3 different days", test: (s) => s.days >= 3, prog: count("days", 3, "days") },
  { id: "puffer", name: "Puff the Pufferfish", metal: "Bronze", req: "Finish every daily in one day", test: (s) => s.fullSets >= 1, prog: (s) => [Math.min(s.bestCount, s.total), s.total, `Best day so far: ${s.bestCount} of ${s.total}`] },
  { id: "starfish", name: "Twinkle the Starfish", metal: "Bronze", req: "Get the top score of the day in any daily", test: (s) => s.gameWins >= 1, prog: count("gameWins", 1, "top scores") },
  // Silver
  { id: "turtle", name: "Shelly the Turtle", metal: "Silver", req: "Play dailies 7 days in a row", test: (s) => s.streak >= 7, prog: (s) => [Math.min(s.streak, 7), 7, `Longest run: ${s.streak} ${s.streak === 1 ? "day" : "days"}`] },
  { id: "octopus", name: "Inky the Octopus", metal: "Silver", req: "Finish a day in the top 10 on the Daily Champion board", test: (s) => s.bestRank <= 10, prog: (s) => rankProg(s.bestRank, 10) },
  { id: "seahorse", name: "Dash the Seahorse", metal: "Silver", req: "Play dailies on 14 different days", test: (s) => s.days >= 14, prog: count("days", 14, "days") },
  { id: "clownfish", name: "Coral the Clownfish", metal: "Silver", req: "Get the top score of the day in 10 dailies", test: (s) => s.gameWins >= 10, prog: count("gameWins", 10, "top scores") },
  // Gold
  { id: "dolphin", name: "Echo the Dolphin", metal: "Gold", req: "Finish a day in the top 3 on the Daily Champion board", test: (s) => s.bestRank <= 3, prog: (s) => rankProg(s.bestRank, 3) },
  { id: "shark", name: "Fang the Shark", metal: "Gold", req: "Be the Daily Champion: finish a day at #1", test: (s) => s.bestRank === 1, prog: (s) => rankProg(s.bestRank, 1) },
  { id: "jellyfish", name: "Glimmer the Jellyfish", metal: "Gold", req: "Play dailies 14 days in a row", test: (s) => s.streak >= 14, prog: (s) => [Math.min(s.streak, 14), 14, `Longest run: ${s.streak} ${s.streak === 1 ? "day" : "days"}`] },
  { id: "lobster", name: "Pinch the Lobster", metal: "Gold", req: "Finish every daily on 5 different days", test: (s) => s.fullSets >= 5, prog: count("fullSets", 5, "full days") },
  // Platinum
  { id: "whale", name: "Regal the Whale", metal: "Platinum", req: "Win a week: top of the weekly league when it closes", test: (s) => s.weekWins >= 1, prog: (s) => (s.bestWeek < Infinity ? [0, 1, `Best week so far: #${s.bestWeek}`] : [0, 1, "No finished week yet"]) },
  { id: "seal", name: "Splash the Seal", metal: "Platinum", req: "Be the Daily Champion on 5 different days", test: (s) => s.champDays >= 5, prog: count("champDays", 5, "wins") },
  { id: "penguin", name: "Pebble the Penguin", metal: "Platinum", req: "Play dailies 30 days in a row", test: (s) => s.streak >= 30, prog: (s) => [Math.min(s.streak, 30), 30, `Longest run: ${s.streak} ${s.streak === 1 ? "day" : "days"}`] },
  { id: "manta", name: "Glide the Manta Ray", metal: "Platinum", req: "Get the top score of the day in 50 dailies", test: (s) => s.gameWins >= 50, prog: count("gameWins", 50, "top scores") },
  // Diamond
  { id: "narwhal", name: "Frost the Narwhal", metal: "Diamond", req: "Win 3 weeks", test: (s) => s.weekWins >= 3, prog: count("weekWins", 3, "weeks won") },
  { id: "anglerfish", name: "Lumen the Anglerfish", metal: "Diamond", req: "Play dailies 60 days in a row", test: (s) => s.streak >= 60, prog: (s) => [Math.min(s.streak, 60), 60, `Longest run: ${s.streak} ${s.streak === 1 ? "day" : "days"}`] },
  { id: "orca", name: "Storm the Orca", metal: "Diamond", req: "Be the Daily Champion on 25 different days", test: (s) => s.champDays >= 25, prog: count("champDays", 25, "wins") },
  { id: "seadragon", name: "Sprig the Sea Dragon", metal: "Diamond", req: "Finish every daily on 30 different days", test: (s) => s.fullSets >= 30, prog: count("fullSets", 30, "full days") },
  // Legend
  { id: "kraken", name: "Tempest the Kraken", metal: "Legend", req: "Play dailies 100 days in a row", test: (s) => s.streak >= 100, prog: (s) => [Math.min(s.streak, 100), 100, `Longest run: ${s.streak} ${s.streak === 1 ? "day" : "days"}`] },
  { id: "oyster", name: "Pearl the Oyster", metal: "Legend", req: "A perfect day: the top score in every daily on one day", test: (s) => s.perfectDays >= 1, prog: (s) => [Math.min(s.bestWinDay, s.total), s.total, `Most top scores in one day: ${s.bestWinDay}`] },
  { id: "serpent", name: "Nessie the Sea Serpent", metal: "Legend", req: "Play dailies on 200 different days", test: (s) => s.days >= 200, prog: count("days", 200, "days") },
  { id: "megalodon", name: "Mega the Megalodon", metal: "Legend", req: "Win 10 weeks", test: (s) => s.weekWins >= 10, prog: count("weekWins", 10, "weeks won") },
];
export const PAL_BY_ID = Object.fromEntries(PALS.map((p) => [p.id, p]));
export const METAL_COLOR = { Bronze: "#cd8a4b", Silver: "#b9c4cf", Gold: "#ffc93d", Platinum: "#8fe3d6", Diamond: "#7cc8ff", Legend: "#c79bff" };

/* ---------- storage ---------- */
export const dayNum = () => Math.max(1, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1);
export const T_VERSION = 2;   // bump to re-read the boards for new stats
export function readT() {
  let t = null;
  try { t = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {}
  if (!t || typeof t !== "object") t = {};
  if (!Array.isArray(t.days)) t.days = [];          // UTC day numbers with at least one daily
  if (!t.counts || typeof t.counts !== "object") t.counts = {}; // day -> dailies finished that day
  if (!t.got || typeof t.got !== "object") t.got = {};          // trophy id -> day earned
  if (!Array.isArray(t.seen)) t.seen = [];          // unlocks already celebrated
  if (!Array.isArray(t.fullDays)) t.fullDays = [];  // days with every daily done
  if (!t.board || typeof t.board !== "object") t.board = {};    // day -> [rank, played, top scores, dailies that ran, players]
  if (!t.weeks || typeof t.weeks !== "object") t.weeks = {};    // monday -> weekly rank
  if (typeof t.bestRank !== "number") t.bestRank = 0;   // 0 = none yet
  if (typeof t.bestWeek !== "number") t.bestWeek = 0;
  if (typeof t.total !== "number") t.total = 10;
  if (typeof t.palOn !== "boolean") t.palOn = true;
  if (typeof t.cursor !== "boolean") t.cursor = false;
  return t;
}
export function writeT(t) {
  // a full day is kept for good before the per-day counts are trimmed
  Object.keys(t.counts).forEach((d) => { if (t.counts[d] >= (t.total || 10) && !t.fullDays.includes(+d)) t.fullDays.push(+d); });
  t.fullDays = [...new Set(t.fullDays)].sort((a, b) => a - b).slice(-800);
  t.days = [...new Set(t.days)].sort((a, b) => a - b).slice(-800);
  const keep = new Set(t.days.slice(-60).map(String));
  Object.keys(t.counts).forEach((d) => { if (!keep.has(d)) delete t.counts[d]; });
  const old = dayNum() - 800;
  Object.keys(t.board).forEach((d) => { if (+d < old) delete t.board[d]; });
  Object.keys(t.weeks).forEach((d) => { if (+d < old) delete t.weeks[d]; });
  try { localStorage.setItem(KEY, JSON.stringify(t)); } catch {}
}

export function statsOf(t) {
  const days = [...new Set(t.days)].sort((a, b) => a - b);
  let streak = 0, run = 0;
  days.forEach((d, i) => { run = i && d === days[i - 1] + 1 ? run + 1 : 1; streak = Math.max(streak, run); });
  const counts = Object.values(t.counts).map(Number);
  const total = t.total || 10;
  const full = new Set([...(t.fullDays || []), ...Object.keys(t.counts).filter((d) => t.counts[d] >= total).map(Number)]);
  let bestRank = t.bestRank || Infinity, champDays = 0, gameWins = 0, perfectDays = 0, bestWinDay = 0;
  Object.entries(t.board || {}).forEach(([d, b]) => {
    const [rank, played, wins, ran] = b;
    if (rank) bestRank = Math.min(bestRank, rank);
    if (rank === 1) champDays++;
    gameWins += wins || 0;
    bestWinDay = Math.max(bestWinDay, wins || 0);
    if (ran >= 8 && wins >= ran) perfectDays++;
    if (ran >= 8 && played >= ran) full.add(+d);
  });
  let bestWeek = t.bestWeek || Infinity, weekWins = 0;
  Object.values(t.weeks || {}).forEach((r) => { if (r) bestWeek = Math.min(bestWeek, r); if (r === 1) weekWins++; });
  if (!weekWins && t.bestWeek === 1) weekWins = 1;
  if (!champDays && t.bestRank === 1) champDays = 1;
  return {
    days: days.length, streak, total, bestCount: counts.length ? Math.max(...counts) : 0,
    fullSets: full.size, bestRank, bestWeek, champDays, gameWins, perfectDays, bestWinDay, weekWins,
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
// The trophy you're closest to (ties go to the lower tier).
export function nextTrophy(t) {
  const s = statsOf(t);
  let best = null, bestF = -1;
  PALS.forEach((p) => {
    if (t.got[p.id]) return;
    const [have, need] = p.prog(s), f = need ? have / need : 0;
    if (f > bestF) { best = p; bestF = f; }
  });
  return best;
}

/* ---------- the art (64×64, flat SVG, animated by CSS classes) ---------- */
// Glossy kawaii eyes: a dark eye, a soft lighter iris low down, two catch-lights.
const f1 = (n) => n.toFixed(1);
const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${f1(r * 1.08)}" fill="#231a38"/><ellipse cx="${x}" cy="${f1(y + r * 0.38)}" rx="${f1(r * 0.62)}" ry="${f1(r * 0.42)}" fill="#7b6cc4" opacity=".55"/><circle cx="${f1(x + r * 0.32)}" cy="${f1(y - r * 0.34)}" r="${f1(r * 0.42)}" fill="#fff"/><circle cx="${f1(x - r * 0.38)}" cy="${f1(y + r * 0.3)}" r="${f1(r * 0.17)}" fill="#fff" opacity=".85"/>`;
const eyes = (x1, x2, y, r) => `<g class="pal-eyes">${eye(x1, y, r)}${eye(x2, y, r)}</g>`;
const cheeks = (x1, x2, y) => `<ellipse cx="${x1}" cy="${y}" rx="2.9" ry="1.9" fill="#ff7aa8" opacity=".5"/><ellipse cx="${x2}" cy="${y}" rx="2.9" ry="1.9" fill="#ff7aa8" opacity=".5"/>`;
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
    <path d="M15 46 l-9 3 M16 50 l-7 6 M49 46 l9 3 M48 50 l7 6" stroke="${OUT}" stroke-width="2.8" stroke-linecap="round"/>
    <g class="pal-p1"><path d="M17 39 Q9 37 9 29" fill="none" stroke="${OUT}" stroke-width="3.4" stroke-linecap="round"/><path d="M2 24 Q1 13 10 12 Q17 13 16 20 L10.5 19.5 L13.5 25 Q7 30 2 24 Z" fill="#ff6b4a" ${S()}/></g>
    <g class="pal-p2"><path d="M47 39 Q55 37 55 29" fill="none" stroke="${OUT}" stroke-width="3.4" stroke-linecap="round"/><path d="M62 24 Q63 13 54 12 Q47 13 48 20 L53.5 19.5 L50.5 25 Q57 30 62 24 Z" fill="#ff6b4a" ${S()}/></g>
    <path d="M26 33 L25 21 M38 33 L39 21" stroke="${OUT}" stroke-width="3"/>
    <ellipse cx="32" cy="42" rx="20" ry="13.5" fill="#ff6b4a" ${S()}/>
    <ellipse cx="32" cy="48" rx="12" ry="4.6" fill="#ffc2ad" opacity=".5"/>
    <circle cx="25" cy="19" r="6.6" fill="#ff8a6e" ${S('stroke-width="2"')}/><circle cx="39" cy="19" r="6.6" fill="#ff8a6e" ${S('stroke-width="2"')}/>
    ${eyes(25, 39, 19, 4.2)}${cheeks(22, 42, 43)}${smile(32, 42, 3.2)}`,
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
    <path d="M39 25 Q36 13 25 8 Q30 17 28 26 Z" fill="#3f8fd0" ${S()}/>
    <path d="M8 42 Q14 26 34 24 Q50 22 58 32 Q62 36 60 38 L52 38 Q46 46 30 47 Q16 48 8 42 Z" fill="#5ab0f0" ${S()}/>
    <path d="M18 44 Q32 46 46 40 Q50 38 56 38.6 Q48 44 34 45.6 Q24 46.4 18 44 Z" fill="#d6ecff"/>
    <path class="pal-p2" d="M31 42 q-2 8 -9 11 q2 -6 2 -11 Z" fill="#3f8fd0" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    <g class="pal-eyes">${eye(47, 30, 4)}</g><circle cx="46" cy="36" r="2.2" fill="#ff7aa8" opacity=".55"/>
    <path d="M51 35.5 q4 2.4 8 -0.6" fill="none" stroke="${OUT}" stroke-width="1.8" stroke-linecap="round"/>`,
  shark: () => `
    <path class="pal-p1" d="M11 36 L0 22 L4 36 L0 50 Z" fill="#7189a3" ${S()}/>
    <path d="M41 24 Q36 12 27 5 Q29 15 26 24 Z" fill="#7189a3" ${S()}/>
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
  starfish: () => {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = (-90 + i * 36) * Math.PI / 180, R = i % 2 ? 11.5 : 27; pts.push(`${(32 + R * Math.cos(a)).toFixed(1)} ${(36 + R * Math.sin(a)).toFixed(1)}`); }
    return `<g class="pal-twinkle"><path d="M${pts.join(" L")} Z" fill="#ffb347" ${S('stroke-linejoin="round"')}/>
      <circle cx="32" cy="16" r="1.6" fill="#ffd9a0"/><circle cx="15" cy="31" r="1.5" fill="#ffd9a0"/><circle cx="49" cy="31" r="1.5" fill="#ffd9a0"/><circle cx="22" cy="51" r="1.5" fill="#ffd9a0"/><circle cx="42" cy="51" r="1.5" fill="#ffd9a0"/>
      ${eyes(27, 37, 34, 3.6)}${cheeks(24, 40, 40)}${smile(32, 40, 2.6)}</g>
      <path class="pal-glow" d="M54 6 l1.6 3.6 l3.6 1.6 l-3.6 1.6 l-1.6 3.6 l-1.6 -3.6 l-3.6 -1.6 l3.6 -1.6 Z" fill="#fff3a6"/>`;
  },
  seahorse: () => `
    <path d="M31 44 Q27 54 32 58.5 Q38 62 40.5 56 Q41.5 50.5 36 51.5" fill="none" stroke="${OUT}" stroke-width="9.5" stroke-linecap="round"/>
    <path d="M31 44 Q27 54 32 58.5 Q38 62 40.5 56 Q41.5 50.5 36 51.5" fill="none" stroke="#f7a64a" stroke-width="5.2" stroke-linecap="round"/>
    <path class="pal-p1" d="M26 30 Q16 29 16 38 Q21 36.5 26.5 38 Z" fill="#ffd27a" ${S()}/>
    <path d="M27.5 25 Q21 35 26 43 Q30.5 49 36.5 44 Q41.5 36 38.5 26 Z" fill="#f7a64a" ${S()}/>
    <path d="M30 32 q4 1.2 7.2 -0.8 M29.6 37 q4 1.2 7 -0.8 M30.6 41.6 q3 1 5.4 -0.8" fill="none" stroke="#d9772b" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M24 17 L16 13.5 L23 10.5 L19 4 L26.5 6 L26.5 0 L32 5.5 L35 7 Z" fill="#ffd27a" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M41 14.5 L53.5 13 Q56.5 16.5 53.5 20 L42 21.5 Z" fill="#f7a64a" ${S()}/>
    <circle cx="33" cy="17" r="11.5" fill="#f7a64a" ${S()}/>
    <path d="M24.5 13 Q27 8 32 7" fill="none" stroke="#ffd8a3" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
    <g class="pal-eyes">${eye(36, 16, 4)}</g><ellipse cx="38.5" cy="23" rx="2.8" ry="1.8" fill="#ff7aa8" opacity=".5"/>`,
  clownfish: () => {
    const cx = 33, cy = 34, rx = 20, ry = 14;
    const yAt = (x) => ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
    const band = (x1, x2) => `<path d="M${x1} ${(cy - yAt(x1)).toFixed(1)} A${rx} ${ry} 0 0 1 ${x2} ${(cy - yAt(x2)).toFixed(1)} L${x2} ${(cy + yAt(x2)).toFixed(1)} A${rx} ${ry} 0 0 1 ${x1} ${(cy + yAt(x1)).toFixed(1)} Z" fill="#fff" stroke="${OUT}" stroke-width="1.8"/>`;
    return `<path class="pal-p1" d="M15 34 L3 24 L6 34 L3 44 Z" fill="#ff8c42" ${S()}/><path d="M7 28 L9 34 L7 40" fill="none" stroke="#fff" stroke-width="2.4"/>
      <path d="M22 23 Q30 11 42 22 Z" fill="#ff8c42" ${S()}/>
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#ff8c42" ${S()}/>
      ${band(22, 27)}${band(40, 44)}
      <path class="pal-p2" d="M28 44 q-3 8 -10 9 q2 -5 3 -9 Z" fill="#ff8c42" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
      <g class="pal-eyes">${eye(47.5, 30, 4)}</g><circle cx="46" cy="37" r="2.2" fill="#ff7aa8" opacity=".55"/>
      <path d="M49 39 q3.5 2 6.5 -0.5" fill="none" stroke="${OUT}" stroke-width="1.8" stroke-linecap="round"/>`;
  },
  jellyfish: () => `
    <g class="pal-tent">
      <path d="M17 33 q-3 6 0 12 q3 6 0 12" fill="none" stroke="#c76bbd" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M47 33 q3 6 0 12 q-3 6 0 12" fill="none" stroke="#c76bbd" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M26 34 q5 7 0 14 q-4 6 1 11" fill="none" stroke="${OUT}" stroke-width="7" stroke-linecap="round"/><path d="M26 34 q5 7 0 14 q-4 6 1 11" fill="none" stroke="#f2a7e6" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M38 34 q-5 7 0 14 q4 6 -1 11" fill="none" stroke="${OUT}" stroke-width="7" stroke-linecap="round"/><path d="M38 34 q-5 7 0 14 q4 6 -1 11" fill="none" stroke="#f2a7e6" stroke-width="3.8" stroke-linecap="round"/>
    </g>
    <path class="pal-glow" d="M10 32 Q10 6 32 6 Q54 6 54 32 Z" fill="#ffc8f2" opacity=".5"/>
    <path d="M11 32 Q11 8 32 8 Q53 8 53 32 Q48 36 42.5 32 Q37 36 32 32 Q27 36 21.5 32 Q16 36 11 32 Z" fill="#f7a8e0" ${S()}/>
    <path d="M17 18 Q21 11 29 10" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
    <circle cx="45" cy="16" r="1.6" fill="#fff" opacity=".8"/><circle cx="41" cy="12" r="1" fill="#fff" opacity=".8"/>
    ${eyes(25, 39, 22, 4.4)}${cheeks(21, 43, 28)}${smile(32, 27, 2.8)}`,
  lobster: () => `
    <path class="pal-p1" d="M27 21 Q19 8 8 5 M37 21 Q45 8 56 5" fill="none" stroke="${OUT}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M19 37 l-6 3 M19 42 l-5 4 M45 37 l6 3 M45 42 l5 4" stroke="${OUT}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M32 52 L21 61 Q32 65 43 61 Z" fill="#c92f3c" ${S()}/>
    <path d="M24.5 43 H39.5 L38 50 H26 Z" fill="#d83442" ${S()}/>
    <path d="M26.5 49 H37.5 L36 55 H28 Z" fill="#d83442" ${S()}/>
    <g class="pal-p1"><path d="M20 32 Q12 31 11 23" fill="none" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/><path d="M20 32 Q12 31 11 23" fill="none" stroke="#e63946" stroke-width="2.4" stroke-linecap="round"/><path d="M2 21 Q0 9 10 8 Q19 8 19 16 L12.5 15.4 L15.6 21.6 Q9 27 2 21 Z" fill="#e63946" ${S()}/></g>
    <g class="pal-p2"><path d="M44 32 Q52 31 53 23" fill="none" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/><path d="M44 32 Q52 31 53 23" fill="none" stroke="#e63946" stroke-width="2.4" stroke-linecap="round"/><path d="M62 21 Q64 9 54 8 Q45 8 45 16 L51.5 15.4 L48.4 21.6 Q55 27 62 21 Z" fill="#e63946" ${S()}/></g>
    <ellipse cx="32" cy="32" rx="14.5" ry="13.5" fill="#e63946" ${S()}/>
    <path d="M21 28 Q23 21 30 19.5" fill="none" stroke="#ff9aa2" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
    ${eyes(26.5, 37.5, 29, 4)}${cheeks(23.5, 40.5, 35.5)}${smile(32, 35.5, 2.8)}`,
  seal: () => `
    <g class="pal-p1"><circle cx="45" cy="9" r="6.5" fill="#4dabf7" ${S('stroke-width="2"')}/><path d="M45 2.5 Q41 9 45 15.5 Q49 9 45 2.5 Z" fill="#fff"/><path d="M39.6 6.4 Q45 8 50.4 6.4" fill="none" stroke="#ff5d73" stroke-width="2.2"/><circle cx="45" cy="9" r="6.5" fill="none" stroke="${OUT}" stroke-width="2"/></g>
    <path class="pal-p2" d="M12 42 L1 32 L3 44 Z M12 48 L1 58 L13 53 Z" fill="#7d8da0" ${S('stroke-width="2"')}/>
    <path d="M6 46 Q4 40 13 39 Q23 38 30 32 Q33 17 46 16 Q60 16 61 29 Q62 42 50 46 Q36 52 18 51 Q7 51 6 46 Z" fill="#9aabbd" ${S()}/>
    <path d="M14 49 Q34 52.5 51 44.6 Q45 50 30 50.6 Q20 51 14 49 Z" fill="#c9d5e1"/>
    <path d="M17 42 q4 -2 8 -1 M22 45 q3 -1.4 6 -0.6" fill="none" stroke="#7d8da0" stroke-width="1.6" stroke-linecap="round"/>
    <path class="pal-p1" d="M37 45 q-1 8 -9 11 q1 -6 0 -11 Z" fill="#7d8da0" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    ${eyes(43, 53, 26, 3.8)}
    <ellipse cx="50" cy="34" rx="6.4" ry="4.4" fill="#c9d5e1"/><ellipse cx="50" cy="32.2" rx="2.3" ry="1.7" fill="${OUT}"/>
    <path d="M44.5 33.6 l-5 -1.2 M44.5 35.6 l-5 1 M55.5 33.6 l5 -1.2 M55.5 35.6 l5 1" stroke="${OUT}" stroke-width="1.2" stroke-linecap="round"/>
    <circle cx="40" cy="33" r="2.3" fill="#ff7aa8" opacity=".55"/><circle cx="58.6" cy="31.6" r="1.9" fill="#ff7aa8" opacity=".55"/>
    <path d="M48 35.6 q2 2 4 0" fill="none" stroke="${OUT}" stroke-width="1.6" stroke-linecap="round"/>`,
  penguin: () => `
    <ellipse cx="25" cy="58" rx="6" ry="3" fill="#ffa94d" ${S('stroke-width="2"')}/><ellipse cx="39" cy="58" rx="6" ry="3" fill="#ffa94d" ${S('stroke-width="2"')}/>
    <path class="pal-p1" d="M17 34 q-9 6 -8 16 q6 -3 9 -9 Z" fill="#2f3b57" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    <path class="pal-p2" d="M47 34 q9 6 8 16 q-6 -3 -9 -9 Z" fill="#2f3b57" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="32" cy="34" rx="16" ry="23" fill="#2f3b57" ${S()}/>
    <path d="M32 18 Q20 18 21 30 Q19 42 22 50 Q32 58 42 50 Q45 42 43 30 Q44 18 32 18 Z" fill="#fff"/>
    <path d="M18 41 Q32 47 46 41 L46 46 Q32 52 18 46 Z" fill="#ff4d6d" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M40 44 l3 10 l5 -2 l-3 -9 Z" fill="#ff4d6d" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>
    ${eyes(26.5, 37.5, 27, 3.8)}${cheeks(24, 40, 34)}
    <path d="M28.5 32 L35.5 32 L32 37 Z" fill="#ffa94d" stroke="${OUT}" stroke-width="1.6" stroke-linejoin="round"/>`,
  manta: () => `
    <path d="M32 47 Q33 56 40 62" fill="none" stroke="${OUT}" stroke-width="2.2" stroke-linecap="round"/>
    <g class="pal-flap"><path d="M32 21 Q45 21 61 33 Q47 35 41 43 Q37 48 32 48 Q27 48 23 43 Q17 35 3 33 Q19 21 32 21 Z" fill="#4f63a6" ${S()}/>
    <path d="M14 32 Q24 30 26 38 M50 32 Q40 30 38 38" fill="none" stroke="#7d90d1" stroke-width="2" stroke-linecap="round"/></g>
    <path d="M26 22 q-4 -5 0 -9 M38 22 q4 -5 0 -9" fill="none" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/><path d="M26 22 q-4 -5 0 -9 M38 22 q4 -5 0 -9" fill="none" stroke="#4f63a6" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="32" cy="36" rx="9" ry="7" fill="#c3cdf0"/>
    ${eyes(27, 37, 30, 3.4)}${cheeks(25, 39, 36)}${smile(32, 37, 2.6)}`,
  narwhal: () => `
    <path d="M47 27 L62 4 L52 29 Z" fill="#fff6d8" ${S('stroke-width="2"')}/>
    <path d="M50 23 l4 1 M53 18 l3 1 M56 13 l2.4 1" stroke="#c9b98a" stroke-width="1.6" stroke-linecap="round"/>
    <path class="pal-p1" d="M11 38 Q3 31 3 22 Q9 28 13 28 Q9 23 13 16 Q17 27 16 34 Z" fill="#7d9ec7" ${S()}/>
    <path d="M8 40 Q8 23 32 23 Q54 23 58 38 Q58 52 34 52 Q12 52 8 40 Z" fill="#a9c6e8" ${S()}/>
    <path d="M17 46 Q34 54 55 44 Q52 50.5 34 50.5 Q22 50.5 17 46 Z" fill="#e3eefb"/>
    <circle cx="20" cy="31" r="2.2" fill="#7d9ec7"/><circle cx="27" cy="28" r="1.6" fill="#7d9ec7"/><circle cx="25" cy="36" r="1.8" fill="#7d9ec7"/><circle cx="16" cy="38" r="1.4" fill="#7d9ec7"/>
    <path class="pal-p2" d="M31 45 q-4 8 -11 8 q4 -4 4 -10 Z" fill="#7d9ec7" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    ${eyes(39, 50, 35, 3.8)}${cheeks(36, 53, 41)}${smile(44.5, 41.5, 2.8)}`,
  anglerfish: () => `
    <path d="M30 20 Q33 6 45 8" fill="none" stroke="${OUT}" stroke-width="2.2" stroke-linecap="round"/>
    <circle class="pal-glow" cx="47" cy="9" r="7.5" fill="#ffe066" opacity=".35"/>
    <circle class="pal-glow" cx="47" cy="9" r="4" fill="#fff3a6" stroke="${OUT}" stroke-width="1.8"/>
    <path class="pal-p1" d="M13 38 L2 28 L5 38 L2 48 Z" fill="#4b4f86" ${S()}/>
    <circle cx="31" cy="38" r="19" fill="#5a5f9e" ${S()}/>
    <path d="M18 46 Q31 56 44 46 Q38 53 31 53 Q24 53 18 46 Z" fill="#8a8fd0"/>
    <path d="M34 42 Q42 48 50 40" fill="#2b2140" ${S('stroke-width="2"')}/>
    <path d="M37 43 l1.6 3 l1.6 -2.4 l1.6 3 l1.6 -2.6 l1.6 2.6 l1.4 -3" fill="#fff" stroke="${OUT}" stroke-width="1" stroke-linejoin="round"/>
    <path class="pal-p2" d="M24 46 q-4 7 -10 7 q3 -4 4 -9 Z" fill="#4b4f86" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    <g class="pal-eyes">${eye(36, 30, 5.2)}</g><circle cx="28" cy="35" r="2.3" fill="#ff7aa8" opacity=".55"/>`,
  orca: () => `
    <path class="pal-p1" d="M11 39 L1 30 L4 40 L1 50 Z" fill="#262b3d" ${S()}/>
    <path d="M39 26 Q35 14 28 5 Q30 16 27 26 Z" fill="#262b3d" ${S()}/>
    <path d="M8 40 Q13 25 34 25 Q53 24 60 36 Q61 45 46 48 Q22 51 8 40 Z" fill="#353c56" ${S()}/>
    <path d="M19 43 Q34 50 52 44 Q56 43 59 40 Q56 46 46 47.6 Q28 49.6 19 43 Z" fill="#fff"/>
    <ellipse cx="45" cy="31.5" rx="7.6" ry="5" fill="#fff" transform="rotate(-10 45 31.5)"/>
    <path d="M22 32 Q27 28.5 33 31" fill="none" stroke="#6b759a" stroke-width="2" stroke-linecap="round"/>
    <path class="pal-p2" d="M33 45 q-3 9 -10 11 q2 -6 2 -11 Z" fill="#262b3d" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    <g class="pal-eyes">${eye(46, 32, 3.4)}</g><ellipse cx="53" cy="38.5" rx="2.6" ry="1.7" fill="#ff7aa8" opacity=".65"/>
    <path d="M51 41 q4 1.6 7.5 -1.4" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
  seadragon: () => `
    <path d="M7 49 Q3 41 10 38.5 Q16.5 37 18 43 Q20 50.5 29 49.5 Q38.5 48.5 40 37" fill="none" stroke="${OUT}" stroke-width="13" stroke-linecap="round"/>
    <path d="M7 49 Q3 41 10 38.5 Q16.5 37 18 43 Q20 50.5 29 49.5 Q38.5 48.5 40 37" fill="none" stroke="#6fbf72" stroke-width="8.6" stroke-linecap="round"/>
    <path d="M9 46.5 Q7 41.5 11 40.5 M20 46 Q23 47.5 28 47" fill="none" stroke="#a8e3a4" stroke-width="2.2" stroke-linecap="round"/>
    <g class="pal-tent">
      <path d="M23 44 q-7 -5 -3.5 -12 q5 4.5 3.5 12 Z M33 43 q-2 -9 4.5 -11.5 q1.6 6 -4.5 11.5 Z M12 36 q-7 -2 -6 -9 q6 2 6 9 Z" fill="#ffd166" stroke="${OUT}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M25 54 q-2 6 -8 7 q1 -5 8 -7 Z M35 53 q2.5 6 8.5 6.5 q-1.5 -5 -8.5 -6.5 Z" fill="#ffd166" stroke="${OUT}" stroke-width="1.7" stroke-linejoin="round"/>
    </g>
    <path d="M52 24 L62 23.6 Q63.6 27 62 30.4 L52 31 Z" fill="#6fbf72" ${S('stroke-width="2"')}/>
    <path d="M40 21 q-4 -7 1 -11 q3 5 0 11 Z M47 19 q0 -7.5 5.5 -8.6 q0.4 5.4 -3.4 9.4 Z" fill="#ffd166" stroke="${OUT}" stroke-width="1.7" stroke-linejoin="round"/>
    <ellipse cx="45.5" cy="28" rx="10.5" ry="9.5" fill="#6fbf72" ${S()}/>
    <path d="M37.5 24 Q39.5 20 44 19" fill="none" stroke="#b9ecb2" stroke-width="2" stroke-linecap="round" opacity=".85"/>
    <g class="pal-eyes">${eye(47, 27, 4)}</g><ellipse cx="43" cy="33.5" rx="2.8" ry="1.8" fill="#ff7aa8" opacity=".5"/>
    <path d="M51 33 q3 1.4 6 -0.6" fill="none" stroke="${OUT}" stroke-width="1.7" stroke-linecap="round"/>`,
  kraken: () => {
    const tents = ["M21 37 q-11 3 -14 13 q-1 7 5 6", "M26 40 q-7 8 -6 16 q2 4 5 2", "M30.5 41 q-2 10 -1 18", "M33.5 41 q2 10 1 18", "M38 40 q7 8 6 16 q-2 4 -5 2", "M43 37 q11 3 14 13 q1 7 -5 6"];
    return `<g class="pal-tent">${tents.map((d) => `<path d="${d}" fill="none" stroke="${OUT}" stroke-width="8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#c7385a" stroke-width="4.6" stroke-linecap="round"/>`).join("")}
      <circle cx="10" cy="48" r="1" fill="#ffd0da"/><circle cx="54" cy="48" r="1" fill="#ffd0da"/><circle cx="22" cy="51" r="1" fill="#ffd0da"/><circle cx="42" cy="51" r="1" fill="#ffd0da"/></g>
      <path d="M20 13 L9 19 L19 25 Z M44 13 L55 19 L45 25 Z" fill="#a62a4a" ${S()}/>
      <path d="M32 2 Q47 12 46 29 Q45 40 32 41 Q19 40 18 29 Q17 12 32 2 Z" fill="#d64561" ${S()}/>
      <circle cx="27" cy="13" r="2" fill="#ef8aa1"/><circle cx="37" cy="10" r="1.5" fill="#ef8aa1"/><circle cx="35" cy="17" r="1.2" fill="#ef8aa1"/>
      ${eyes(26, 38, 28, 5)}${cheeks(22, 42, 35)}${smile(32, 35, 3)}
      <path class="pal-glow" d="M7 6 l1.3 3 l3 1.3 l-3 1.3 l-1.3 3 l-1.3 -3 l-3 -1.3 l3 -1.3 Z M57 30 l1 2.4 l2.4 1 l-2.4 1 l-1 2.4 l-1 -2.4 l-2.4 -1 l2.4 -1 Z" fill="#ffe066"/>`;
  },
  oyster: () => `
    <path d="M6 41 Q8 59 32 59 Q56 59 58 41 Z" fill="#e7a9c4" ${S()}/>
    <path d="M14 44 Q16 54 20 57 M23 45 Q24 54 26 58 M32 45 V59 M41 45 Q40 54 38 58 M50 44 Q48 54 44 57" fill="none" stroke="#c97a9c" stroke-width="1.6"/>
    <ellipse cx="32" cy="41" rx="25" ry="5" fill="#ffe3ee" ${S('stroke-width="2"')}/>
    <g class="pal-lid"><path d="M7 33 Q8 6 32 4 Q56 6 57 33 Q45 24 32 24 Q19 24 7 33 Z" fill="#f3c2d8" ${S()}/>
    <path d="M14 25 Q18 14 22 10 M23 23 Q25 13 27 7.5 M32 22 V5 M41 23 Q39 13 37 7.5 M50 25 Q46 14 42 10" fill="none" stroke="#d895b4" stroke-width="1.6"/></g>
    <circle class="pal-glow" cx="32" cy="35" r="10" fill="#fff6d0" opacity=".45"/>
    <circle cx="32" cy="35" r="6.5" fill="#fffaf2" ${S('stroke-width="2"')}/><circle cx="29.8" cy="32.6" r="1.8" fill="#fff"/>
    ${eyes(24.5, 39.5, 49, 3.6)}${cheeks(20, 44, 53)}${smile(32, 53, 2.6)}`,
  serpent: () => `
    <path d="M3 52 Q11 33 21 52 Z M23 52 Q30 38 37 52 Z" fill="#4fb59b" ${S()}/>
    <path d="M8 44 l-1 -4.4 l3.4 2.2 M27 43 l0 -4.4 l3.2 3" fill="#ffd166" stroke="${OUT}" stroke-width="1.5" stroke-linejoin="round"/>
    <g class="pal-p1">
      <path d="M38 52 Q37 31 44 20.5 Q49 12 56.5 12 Q63.5 13 62.4 20.5 Q60.5 25.6 52.4 24.6 Q48.4 28.6 47.4 35.6 Q46.4 45 50 52 Z" fill="#4fb59b" ${S()}/>
      <path d="M38.6 40 l-4.4 -2 l4.4 -3 M39.6 31 l-4.4 -2 l4.8 -2.6 M42.6 22.6 l-3.8 -2.8 l5.2 -1.4" fill="#ffd166" stroke="${OUT}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M43.6 44 q1.6 -9 3 -13" fill="none" stroke="#8fe0c8" stroke-width="2.4" stroke-linecap="round"/>
      <g class="pal-eyes">${eye(54.5, 16.5, 3.6)}</g><ellipse cx="57.4" cy="21.6" rx="2.4" ry="1.6" fill="#ff7aa8" opacity=".55"/>
      <path d="M58 22 q2.4 0.8 3.6 -1.2" fill="none" stroke="${OUT}" stroke-width="1.6" stroke-linecap="round"/>
    </g>
    <path d="M0 53 Q4 49.5 8 53 T16 53 T24 53 T32 53 T40 53 T48 53 T56 53 T64 53" fill="none" stroke="#74c0fc" stroke-width="3" stroke-linecap="round"/>
    <path d="M8 58.5 q3 -2 6 0 M30 59.5 q3 -2 6 0 M48 58.5 q3 -2 6 0" fill="none" stroke="#74c0fc" stroke-width="2" stroke-linecap="round" opacity=".7"/>`,
  megalodon: () => `
    <path class="pal-p1" d="M11 36 L0 20 L4 36 L0 52 Z" fill="#3d4d66" ${S()}/>
    <path d="M42 24 Q37 11 27 2 Q29 14 24 24 Z" fill="#3d4d66" ${S()}/>
    <path d="M31 11 l2.4 -1.6 M31.4 16.6 l2.4 -1" stroke="#8b9bb4" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M7 36 Q14 20 36 20 Q56 20 63 33 Q56 48 36 48 Q14 48 7 36 Z" fill="#4b5d78" ${S()}/>
    <path d="M17 41 Q36 51 59 40 Q40 46 17 41 Z" fill="#dfe6ee"/>
    <path d="M36 27 q-2 4 0 8 M40 27 q-2 4 0 8 M44 27.6 q-2 3.6 0 7.4" fill="none" stroke="#33415a" stroke-width="1.6"/>
    <path class="pal-p2" d="M30 43 l-10 11 l14 -6 Z" fill="#3d4d66" stroke="${OUT}" stroke-width="2" stroke-linejoin="round"/>
    <g class="pal-eyes">${eye(53, 28, 3.6)}</g><path d="M48.5 23.6 l8 2.2" stroke="${OUT}" stroke-width="2" stroke-linecap="round"/>
    <path d="M44 36 Q53 44 62 34 Z" fill="#2b2140" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M45.6 36.6 l1.6 2.6 l1.6 -1.8 l1.6 2.6 l1.6 -2 l1.6 2.2 l1.6 -2.4 l1.4 2 l1.4 -2.8" fill="#fff" stroke="${OUT}" stroke-width="1" stroke-linejoin="round"/>
    <path d="M52.6 37.6 l1.6 2.6 l1.6 -2.2 Z" fill="#ffd23f" stroke="${OUT}" stroke-width="1"/>
    <path class="pal-glow" d="M58 8 l1.3 3 l3 1.3 l-3 1.3 l-1.3 3 l-1.3 -3 l-3 -1.3 l3 -1.3 Z" fill="#ffe066"/>`,
  egg: () => `<g class="pal-egg">
    <ellipse cx="32" cy="36" rx="17" ry="22" fill="#fff4dc" ${S()}/>
    <circle cx="24" cy="27" r="3" fill="#9fd8cb"/><circle cx="38" cy="21" r="2.5" fill="#9fd8cb"/><circle cx="41" cy="42" r="3.6" fill="#9fd8cb"/><circle cx="25" cy="47" r="2" fill="#9fd8cb"/>
    <path d="M17 35 l5 -3 l4 4 l5 -4 l4 4 l5 -3 l4 3" fill="none" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/></g>`,
};
// Shading: every outlined part gets a soft top-lit gradient of its own colour
// (lighter on top, deeper underneath), so the pals read as rounded, not flat.
// Ids are unique per drawing, so a pal hidden elsewhere on the page can't
// break another's gradients.
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (h, t, a) => "#" + rgb(h).map((v, i) => Math.round(v + (rgb(t)[i] - v) * a).toString(16).padStart(2, "0")).join("");
let UID = 0;
function shaded(art, uid) {
  const grads = new Map();
  const body = art.replace(/fill="(#[0-9a-fA-F]{6})"(\s+stroke="#2b2140")/g, (m, hex, rest) => {
    const k = hex.toLowerCase();
    if (!grads.has(k)) grads.set(k, `${uid}g${grads.size}`);
    return `fill="url(#${grads.get(k)})"${rest}`;
  });
  const defs = [...grads].map(([hex, gid]) => `<linearGradient id="${gid}" x1=".2" y1="0" x2=".55" y2="1"><stop offset="0" stop-color="${mix(hex, "#ffffff", 0.34)}"/><stop offset=".48" stop-color="${hex}"/><stop offset="1" stop-color="${mix(hex, "#1a1030", 0.26)}"/></linearGradient>`).join("");
  return (defs ? `<defs>${defs}</defs>` : "") + body;
}
export function palSvg(id, cls = "") {
  const art = ART[id] || ART.egg;
  const label = PAL_BY_ID[id] ? PAL_BY_ID[id].name : "A pal's egg";
  return `<svg class="pal-svg pal-${id} ${cls}" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="${label}">${shaded(art(), "pl" + (++UID))}</svg>`;
}
// A mouse cursor: a normal arrow with your pal riding beside it (hotspot 2,2).
export function cursorUrl(id) {
  const art = ART[id]; if (!art) return "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34"><path d="M2 2 L2 19 L6.5 14.8 L10 22 L13 20.6 L9.6 13.6 L15.5 13.4 Z" fill="#fff" stroke="#000" stroke-width="1.4" stroke-linejoin="round"/><svg x="13" y="13" width="21" height="21" viewBox="0 0 64 64">${shaded(art(), "cu")}</svg></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, " "))}") 2 2`;
}
