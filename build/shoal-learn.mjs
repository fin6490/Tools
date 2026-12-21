// shoal-learn.mjs — how players really answer Shoal, to re-sort the answer banks.
//
//   node build/shoal-learn.mjs [fromDay] [toDay]
//
// Reads the public Shoal daily posts (answer codes only) for puzzle days
// fromDay..toDay (default: the last 14 days), decodes each day's seven prompts,
// and prints, per prompt, every answer given with its share, the tier it has
// now and the tier its share suggests. Nothing is changed: copy any re-sorting
// you agree with into the banks in js/deepdive.js by hand. Both Shoal and Deep
// Dive deal from those banks, so a re-sort helps both games.
globalThis.localStorage ??= { getItem() { return null; }, setItem() {} };
const { SHOAL_TEST: S } = await import("../js/shoal.js?v=20261215y");

const URL = "https://alysrhsucjhsrfhdkyco.supabase.co/rest/v1/puzzle_scores";
const KEY = "sb_publishable_E_EejJmRsdF6mJBAlDiK-Q_Y4NM8kt_";
const today = Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1;
const to = +process.argv[3] || today, from = +process.argv[2] || Math.max(354, to - 13);
// Share of players → suggested tier (0 = Hivemind … 5 = Lone fish).
const suggest = (share) => (share >= 0.25 ? 0 : share >= 0.12 ? 1 : share >= 0.06 ? 2 : share >= 0.03 ? 3 : share >= 0.01 ? 4 : 5);

const rows = [];
for (let off = 0; ; off += 1000) {
  const q = `select=day,picks,device_id&game=eq.shoal&mode=eq.daily&day=gte.${from}&day=lte.${to}&picks=not.is.null&order=created_at.asc,id.asc&limit=1000&offset=${off}`;
  const r = await fetch(`${URL}?${q}`, { headers: { apikey: KEY } });
  if (!r.ok) { console.error("Fetch failed:", r.status, await r.text()); process.exit(1); }
  const page = await r.json();
  rows.push(...page);
  if (page.length < 1000) break;
}
const byPrompt = new Map(); // prompt text → { players, answers: Map(label → { n, tier }) }
// One post per device per day (its first), as on the results screen.
const byDay = new Map();
rows.forEach((r) => {
  const d = byDay.get(r.day) || { devices: new Set(), rows: [] };
  if (d.devices.has(r.device_id)) return;
  d.devices.add(r.device_id); d.rows.push(r); byDay.set(r.day, d);
});
for (const [day, { rows: dayRows }] of byDay) {
  const prompts = S.dailyPrompts(day);
  const split = S.crowdSplit(prompts, dayRows);
  prompts.forEach((p, i) => {
    const e = byPrompt.get(p.text) || { players: 0, answers: new Map(), p };
    e.players += split[i].total;
    split[i].top.forEach(({ label, n }) => { const a = e.answers.get(label) || { n: 0 }; a.n += n; e.answers.set(label, a); });
    byPrompt.set(p.text, e);
  });
}
console.log(`Shoal days ${from}–${to}: ${rows.length} posts.\n`);
for (const [text, e] of [...byPrompt].sort((a, b) => b[1].players - a[1].players)) {
  if (!e.players) continue;
  console.log(`${text}  (${e.players} players)`);
  const tierOfLabel = (label) => { const t = (e.p.tiers || []).findIndex((csv) => csv.split(",").some((w) => w.trim().toLowerCase() === label.toLowerCase())); return t; };
  [...e.answers].sort((a, b) => b[1].n - a[1].n).forEach(([label, a]) => {
    const share = a.n / e.players, now = tierOfLabel(label), sug = suggest(share);
    const flag = now >= 0 && Math.abs(now - sug) >= 2 ? "  ← re-sort?" : "";
    console.log(`  ${(share * 100).toFixed(1).padStart(5)}%  ${label.padEnd(28)} now ${now >= 0 ? now : "-"}  suggests ${sug}${flag}`);
  });
  console.log("");
}
