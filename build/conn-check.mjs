// Checks the hand-made Connections grids in js/connbank.js: 4 groups of 4, 16
// different tiles, hidden words really hidden in every tile of their group and
// in no other tile, tiles that fit on a phone.   node build/conn-check.mjs [near]
// With "near", also lists tiles this bank has put in a similar group elsewhere:
// each one is either a trap (fine) or a second answer (not fine), so look.
import { GRIDS, SPARES, SPECIAL } from "../js/connbank.js";
const all = [...GRIDS.map((g, i) => ["day " + (i + 1), g]), ...SPARES.map((g, i) => ["spare " + (i + 1), g]), ...Object.entries(SPECIAL).map(([d, g]) => ["special " + d, g])];
const parse = (g) => g.split("\n").map((l) => { const [label, rest] = l.split(" | "); return { label, raw: rest.split(", ") }; });
const bare = (t) => t.replace(/\*/g, "");
const NUM = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
let bad = 0; const fail = (w, m) => { bad++; console.log("✗", w, m); };
const book = new Map(); // tile → [{ where, mates }]
for (const [w, g] of all) {
  const gs = parse(g);
  if (gs.length !== 4 || gs.some((x) => !x.label || x.raw.length !== 4)) { fail(w, "not 4 × 4"); continue; }
  const tiles = gs.flatMap((x) => x.raw.map(bare));
  if (new Set(tiles.map((t) => t.toLowerCase())).size !== 16) fail(w, "same tile twice");
  tiles.forEach((t) => { if (t.length > 17) fail(w, `long tile: ${t}`); if (t !== t.trim() || !t) fail(w, "stray space"); });
  if (new Set(gs.map((x) => x.label)).size !== 4) fail(w, "same label twice");
  for (const x of gs) {
    const m = x.raw.map((t) => (t.match(/\*(.+?)\*/) || [])[1]);
    if (m.some(Boolean) && !m.every(Boolean)) fail(w, `${x.label}: a tile without its mark`);
    const hid = x.label.match(/^Hiding (?:a |an )?(\w+)/);
    if (hid) {
      const words = hid[1] === "number" ? NUM : hid[1] === "length" ? ["mile", "inch", "yard", "foot", "metre"] : [hid[1]];
      x.raw.forEach((t) => { if (!words.some((k) => bare(t).toLowerCase().includes(k))) fail(w, `${bare(t)} hides nothing`); });
      gs.filter((y) => y !== x).flatMap((y) => y.raw.map(bare)).forEach((t) => { if (words.some((k) => t.toLowerCase().includes(k))) fail(w, `${t} also fits "${x.label}"`); });
    }
    x.raw.map(bare).forEach((t) => { const k = t.toLowerCase(); if (!book.has(k)) book.set(k, []); book.get(k).push({ w, label: x.label, mates: x.raw.map((y) => bare(y).toLowerCase()) }); });
  }
}
if (process.argv[2] === "near") for (const [w, g] of all) {
  const gs = parse(g);
  gs.forEach((x) => x.raw.map((t) => bare(t).toLowerCase()).forEach((t) => (book.get(t) || []).filter((b) => b.w !== w).forEach((b) => gs.forEach((y) => { if (y !== x && y.raw.some((r) => b.mates.includes(bare(r).toLowerCase()))) console.log(`${w}: ${t} (${x.label}) might also go in "${y.label}" [as in ${b.w}: ${b.label}]`); }))));
}
console.log(`${GRIDS.length} daily grids, ${SPARES.length} spare, ${Object.keys(SPECIAL).length} special · ${bad} problems`);
process.exit(bad ? 1 : 0);
