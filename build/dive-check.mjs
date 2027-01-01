// dive-check.mjs — looks at the coming daily dives for questions that turn people
// away. Run it once a week:  node build/dive-check.mjs <first day> <days> [counts file]
//
// The counts file is the result of this query (counts only, no answers):
//   with t as (select min(created_at) m from dive_answers),
//        g as (select pk, count(*) r from dive_grades, t where tier < 0 and created_at >= t.m group by pk),
//        a as (select pk, count(*) n from dive_answers group by pk)
//   select 'q|' || pk || '|' || coalesce(r, 0) || '|' || coalesce(n, 0) from g full join a using (pk)
//   union all
//   select 's|' || day || '|' || step || '|' || count(distinct device_id) || '|' ||
//     count(distinct device_id) filter (where outcome in ('time', 'pass')) || '|' || count(distinct device_id) filter (where outcome = 'try')
//   from dive_steps where mode = 'daily' and step between 1 and 7 and outcome in ('show', 'hit', 'time', 'pass', 'try') group by day, step;
//
// To take a question out, give it `until: <today's puzzle day>` in divebank.mjs
// (maths ones: RETIRED_MATHS in js/deepdive.js). Never change a `from` that has
// passed: that reshuffles dives people have already played.
import { readFileSync } from "node:fs";
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { DD_TEST: D } = await import("../js/deepdive.js");

const [first, days, file] = process.argv.slice(2);
if (!first) { console.log("node build/dive-check.mjs <first day> <days> [counts file]"); process.exit(1); }
// The same key the game files an answer under (pkOf in js/deepdive.js).
const pkOf = (t) => { let h = 0x811c9dc5; for (const ch of D.normA(String(t).replace(/<[^>]+>/g, ""))) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, "0"); };
const textOf = (f) => String(f.text || f.make(D.mulberry32(1)).text);
const counts = new Map(), steps = new Map();
if (file) for (const l of readFileSync(file, "utf8").split("\n")) {
  const c = l.trim().split("|");
  if (c[0] === "q") counts.set(c[1], { no: +c[2], yes: +c[3] });
  if (c[0] === "s") steps.set(`${c[1]}/${c[2]}`, { seen: +c[3], missed: +c[4], refused: +c[5] });
}
const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
// Refused too often: nearly half of a fair number of answers, or most of a few.
const verdict = (text) => {
  const c = counts.get(pkOf(text)); if (!c || c.no + c.yes < 3) return { word: "new", bad: false, note: "" };
  const all = c.no + c.yes, share = pct(c.no, all);
  return { word: "", bad: all >= 20 ? share >= 45 : all >= 6 && share >= 60, note: `${share}% of ${all} refused` };
};

if (steps.size) {
  console.log("Played lately: missed (out of time or skipped) and refused, as shares of the people who saw it");
  const seenDays = [...new Set([...steps.keys()].map((k) => +k.split("/")[0]))].filter((d) => d < +first).sort((a, b) => b - a).slice(0, 7);
  for (const d of seenDays) D.diveDayPlan(d).forEach((f, i) => {
    const s = steps.get(`${d}/${i + 1}`); if (!s || s.seen < 10) return;
    const m = pct(s.missed, s.seen), r = pct(s.refused, s.seen);
    if (m >= 20 || r >= 45) console.log(`  #${d} Q${i + 1} ${m}% missed, ${r}% refused of ${s.seen}: ${textOf(f)}`);
  });
}

console.log(`\nComing up: #${first} to #${+first + (+days || 7) - 1}`);
let bad = 0;
for (let d = +first; d < +first + (+days || 7); d++) {
  console.log(`#${d}`);
  D.diveDayPlan(d).forEach((f, i) => {
    const t = textOf(f), v = verdict(t); if (v.bad) bad++;
    console.log(`  ${v.bad ? "✗" : v.word === "new" ? "?" : "✓"} ${i + 1}. ${t}${v.note ? `  (${v.note})` : ""}`);
  });
}
console.log(file ? `\n${bad} to take out. ? = hardly asked before, so read it: could anyone answer in 25 seconds, and could they know they were right?` : "\nNo counts file given, so nothing is marked.");
process.exitCode = bad ? 2 : 0;
