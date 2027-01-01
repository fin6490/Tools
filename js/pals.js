// pals.js — the Daily Champion trophies and the pals they unlock. Eight tiers,
// from playing your first daily up to winning a week; each trophy hatches an
// animated sea pal (our own SVG art) that lives in the corner of every page,
// or rides along with your mouse cursor. No imports, so any page can load it.
// What's earned lives in this browser ("spindeck.trophies"); trophies.js checks
// the closed Champion boards and pal.js shows the pal.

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
  { id: "puffer", name: "Puff the Pufferfish", metal: "Bronze", req: "Finish three dailies in one day", test: (s) => s.bestCount >= 3, prog: (s) => [Math.min(s.bestCount, 3), 3, `Best day so far: ${s.bestCount} of 3`] },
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

/* ---------- the egg ---------- */
// Finish today's Deep Dive and you find an egg. It hatches the next day into one of
// these, so in a first week there's somebody new most days. (The others are for keeping
// a run going, or for doing really well.) `egg` is the day it was found and `hatched`
// the day of the last one opened: both only ever go up, so two devices can't disagree.
export const EGG_PALS = ["starfish", "octopus", "clownfish", "dolphin", "lobster"];
const inEggs = (t) => EGG_PALS.filter((id) => !t.got[id]);
export const hasEgg = (t) => t.palOn !== false && (t.egg || 0) > (t.hatched || 0);
export const eggReady = (t) => hasEgg(t) && t.egg < dayNum();
export function layEgg(t) { if (t.palOn !== false && inEggs(t).length && !((t.egg || 0) >= dayNum())) t.egg = dayNum(); }
// Opens the egg and returns who was in it. (Somebody else, if they've all been won since.)
export function hatchEgg(t) {
  const all = inEggs(t), left = all.length ? all : PALS.filter((p) => !t.got[p.id]).slice(0, 1).map((p) => p.id);
  const id = left[Math.floor(Math.random() * left.length)];
  t.hatched = t.egg;
  if (id) t.got[id] = dayNum();
  return id || null;
}
// With no egg to wait for: the pal that playing tomorrow would earn, if there is one.
export function tomorrowPal(t) {
  const now = statsOf(t), then = statsOf({ ...t, days: [...t.days, dayNum() + 1] });
  return PALS.find((p) => !t.got[p.id] && !p.test(now) && p.test(then)) || null;
}

/* ---------- the art ---------- */
// Glossy little figures rendered in Blender (build/art/pals.py), each with its
// eyes open and shut so it can blink. mini.webp holds them all, 64px each.
const PAL_V = 2, SHEET = [...PALS.map((p) => p.id), "egg"];
const known = (id) => (PAL_BY_ID[id] ? id : "egg");
const labelOf = (id) => (PAL_BY_ID[id] ? PAL_BY_ID[id].name : "A pal's egg");
export const palUrl = (id, shut = false) => `/assets/art/pals/${known(id)}${shut ? "_shut" : ""}.webp?v=${PAL_V}`;
export function palSvg(id, cls = "") {
  const k = known(id);
  return `<svg class="pal-svg pal-${k} ${cls}" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="${labelOf(id)}"><image href="${palUrl(k)}" width="64" height="64"/>${k === "egg" ? "" : `<image class="pal-shut" href="${palUrl(k, true)}" width="64" height="64"/>`}</svg>`;
}
// A still picture that waits until it's on screen (the trophy cabinet's cards).
export const palImg = (id) => `<img class="pal-svg" src="${palUrl(id)}" width="72" height="72" alt="${labelOf(id)}" loading="lazy" decoding="async">`;
// A thumbnail cut from the shared sheet.
export const palMini = (id) => `<span class="pal-svg pal-thumb" style="background-position:${(SHEET.indexOf(known(id)) / (SHEET.length - 1) * 100).toFixed(3)}% 0"></span>`;
// A mouse cursor: a normal arrow with your pal riding beside it (hotspot 2,2).
export const cursorUrl = (id) => (PAL_BY_ID[id] ? `url("/assets/art/pals/cur/${id}.png?v=${PAL_V}") 2 2` : "");
