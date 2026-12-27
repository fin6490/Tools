// ea-check.mjs — every Emoji Algebra puzzle has one answer, and only one.
//   node build/ea-check.mjs [days]
// Tries every set of whole-number values against the clues (nothing here ships).
import { setFor, MIX_FROM, evalExpr, PICS } from "../js/emojialgebra-data.js";
const N = +process.argv[2] || 400, TOP = 26, bad = [], kinds = {}, answers = {}, seen = new Map();
const sum = (v, fs) => fs.reduce((s, f) => s + v[f], 0);
for (let day = MIX_FROM; day < MIX_FROM + N; day++) {
  const set = setFor(day); if (set.length !== 3 || new Set(set.map((p) => p.kind)).size !== 3) bad.push(`${day}: not three kinds`);
  set.forEach((p, i) => {
    const id = `${day} #${i + 1} ${p.kind}`, F = p.fruits, no = (m) => bad.push(`${id}: ${m}`);
    kinds[`${i + 1} ${p.kind}`] = (kinds[`${i + 1} ${p.kind}`] || 0) + 1; (answers[i] ||= []).push(p.answer);
    const fits = (v) => (p.lines || []).every((l) => evalExpr(l.terms, l.ops, v) === l.rhs)
      && (p.scales || []).every((s) => sum(v, s.l) === sum(v, s.r) + s.rn) && (p.swaps || []).every((s) => sum(v, s.l) === sum(v, s.r))
      && (!p.cells || [...p.cells, ...[0, 1, 2].map((c) => p.cells.map((r) => r[c]))].every((l, k) => p.totals[k] == null || sum(v, l) === p.totals[k]))
      && (!p.under || p.under.every((u, k) => p.bricks[k] == null || sum(v, u) === p.bricks[k]));
    const ans = (v) => (p.final ? evalExpr(p.final.terms, p.final.ops, v) : sum(v, p.ask < 3 ? p.cells[p.ask] : p.cells.map((r) => r[p.ask - 3])));
    if (!fits(p.v)) no("its own values don't fit"); if (ans(p.v) !== p.answer || !(p.answer > 0) || p.answer > 200) no(`answer ${p.answer}`);
    const free = F.filter((f) => f !== p.unit), found = new Set(), v = p.unit != null ? { [p.unit]: 1 } : {};
    const go = (k) => { if (k === free.length) { if (fits(v)) found.add(ans(v)); return; } for (v[free[k]] = 1; v[free[k]] <= TOP; v[free[k]]++) go(k + 1); };
    go(0); if (found.size !== 1) no(`${found.size} answers`);
    if (F.length < 3 && p.kind !== "swaps") no("too few pictures"); if (F.some((f) => !PICS[f])) no("picture missing");
    const wide = Math.max(0, ...(p.swaps || []).map((s) => s.l.length + s.r.length), ...(p.scales || []).map((s) => s.l.length + s.r.length + (s.rn ? 1 : 0))); if (wide > 9) no(`row of ${wide}`);
    const key = JSON.stringify([p.kind, p.lines, p.scales, p.swaps, p.cells, p.totals, p.bricks, p.base]); if (seen.has(key) && day - seen.get(key) < 90) no("same as day " + seen.get(key)); seen.set(key, day);
  });
}
console.log(kinds); for (const k in answers) { const a = answers[k].sort((x, y) => x - y); console.log(`#${+k + 1} answers ${a[0]} … ${a[a.length >> 1]} … ${a[a.length - 1]}`); }
console.log(bad.length ? bad.slice(0, 30).join("\n") + `\n${bad.length} problems` : `${N} days: every puzzle has exactly one answer`);
