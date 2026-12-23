// result.js — the "your result is in" reminder. Places every device that dived
// on a past daily (its deepest dive that day), and words the nudge: the place
// itself for the top ten, a tease for everyone else.
export function placings(rows) {
  const best = new Map();
  for (const r of rows || []) {
    if (!r.device_id) continue;
    const d = Number(r.depth) || 0;
    if (!best.has(r.device_id) || best.get(r.device_id) < d) best.set(r.device_id, d);
  }
  const depths = [...best.values()].sort((a, b) => b - a);
  const out = new Map();
  for (const [dev, d] of best) out.set(dev, { place: depths.indexOf(d) + 1, total: depths.length });
  return out;
}
const ord = (n) => { const t = n % 100; return n + (t > 10 && t < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"); };
export function message(day, res) {
  const base = { url: "/deep-dive/?r=1", tag: "daily-" + day };
  if (res && res.total >= 5) {
    return { ...base, title: `Your Dive #${day - 1} result is in`,
      body: res.place <= 10 && res.place * 2 <= res.total ? `You finished ${ord(res.place)} of ${res.total} divers. See how your answers held up, then take on dive #${day}.`
        : `See where you finished out of ${res.total} divers, then take on dive #${day}.` };
  }
  return { ...base, title: "Today's daily five is ready", body: `Deep Dive #${day}, Shoal, Connections, Angle and Percentile. New puzzles, the same for everyone.` };
}
