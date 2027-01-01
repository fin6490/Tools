// shoal-check.mjs — checks Shoal's question list (js/shoalbank.js):
//   node build/shoal-check.mjs          every line, and the next 90 days' line-ups
//   node build/shoal-check.mjs days 7   print the next 7 days' questions
// One favourite each, no answer listed twice, numbers inside their range, and every
// answer (and every other way of saying it) scored as the answer it's meant to be.
import { readFileSync } from "fs";
globalThis.localStorage ??= { getItem() { return null; }, setItem() {} };
const V = readFileSync(new URL("../js/shoal.js", import.meta.url), "utf8").match(/shoalbank\.js\?v=(\w+)/)[1];
const { SHOAL_TEST: S } = await import(`../js/shoal.js?v=${V}`), B = await import(`../js/shoalbank.js?v=${V}`);
const LISTS = { L: B.LOGIC, N: B.NUMS, M: B.NUMBERY, P: B.POP }, FROM = S.OWN_FROM + 1;
let bad = 0, said = 0; const no = (q, why) => { bad++; console.log(`${q}: ${why}`); }, seen = new Map();
for (const [kind, txt] of Object.entries(LISTS)) for (const line of txt.trim().split("\n")) {
  const [head, ...cols] = line.split(" | "), p = S.ownFactory(line, kind).make(), q = p.text;
  if (seen.has(q)) no(q, "asked twice"); seen.set(q, kind);
  if (cols.length < 2 || cols.length > 5) no(q, `${cols.length} columns`); if (cols[0].includes(", ")) no(q, "more than one favourite");
  if (q.length > 92) no(q, `${q.length} letters long`);
  const mine = new Map();   // way of saying it → the answer it belongs to
  cols.forEach((c, t) => c.split(", ").forEach((x) => {
    const ways = x.split(" = ").map((w) => w.trim()), name = ways[0]; if (!name) return no(q, `an empty answer in column ${t + 1}`);
    ways.forEach((w) => {
      said++; const k = w.toLowerCase(); if (mine.has(k) && mine.get(k) !== name) no(q, `“${w}” is under both ${mine.get(k)} and ${name}`); else if (mine.has(k)) no(q, `“${w}” is there twice`); mine.set(k, name);
      const got = p.match(w), want = p.match(name);
      if (got.tier !== t) no(q, `“${w}” scores ${got.tier} (${got.disp || "nothing"}), not ${t}`); else if (got.word !== want.word) no(q, `“${w}” is taken as ${got.disp}, not ${name}`);
    });
  }));
}
const day0 = Math.max(FROM, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1), last = new Map(); let gap = 999;
for (let d = FROM - 1; d < FROM + 90; d++) S.ownDayPlan(d).forEach((f) => { if (last.has(f.text)) gap = Math.min(gap, d - last.get(f.text)); if (last.get(f.text) === d) no(f.text, `twice on day ${d}`); last.set(f.text, d); });
if (process.argv[2] === "days") for (let d = day0; d < day0 + (+process.argv[3] || 7); d++) console.log(`#${d}\n` + S.ownDayPlan(d).map((f) => `  ${f.kind}  ${f.text}`).join("\n"));
console.log(`${seen.size} questions · ${said} ways of answering checked · shortest gap before a question comes back ${gap} days · ${bad} problems`);
process.exit(bad ? 1 : 0);
