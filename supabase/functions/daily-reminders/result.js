// result.js — "Tell me where I finished". Places every device that played one of
// yesterday's dailies, and words the message: the place itself, always, since
// that's what the button promised. The dive comes first; someone who didn't dive
// gets their best finish in the other games. "of 32" is only said on a busy day: a
// small number reads as an empty site (the site's js/busy.js has the same rule).
const CROWD = 100;
const of = (n) => (n >= CROWD ? ` of ${n}` : "");
export function placings(rows, field = "depth") {
  const best = new Map();
  for (const r of rows || []) {
    if (!r.device_id) continue;
    const d = Number(r[field]) || 0;
    if (!best.has(r.device_id) || best.get(r.device_id) < d) best.set(r.device_id, d);
  }
  const all = [...best.values()].sort((a, b) => b - a);
  const out = new Map();
  for (const [dev, d] of best) out.set(dev, { place: all.indexOf(d) + 1, total: all.length, beat: all.length - 1 - all.lastIndexOf(d) });
  return out;
}
// puzzle_scores names the game; these are the ones worth telling someone about.
export const GAMES = {
  angle: "Daily Angle", percentile: "Percentile", shoal: "Shoal", connections: "Maths Connections",
  "axiom-daily": "Axiom Daily", "maths-grid": "Maths Grid", pips: "Maths Pips", "chess-puzzle": "Daily Chess Puzzle", "emoji-algebra": "Emoji Algebra",
};
// Each device's best finish across the other games: { game, place, total }.
export function bestPlacings(rows) {
  const by = {};
  for (const r of rows || []) if (GAMES[r.game]) (by[r.game] = by[r.game] || []).push(r);
  const out = new Map();
  for (const game of Object.keys(by)) for (const [dev, p] of placings(by[game], "score")) {
    if (p.total < 3) continue;
    const cur = out.get(dev);
    if (!cur || p.place / p.total < cur.place / cur.total) out.set(dev, { game, ...p });
  }
  return out;
}
const ord = (n) => { const t = n % 100; return n + (t > 10 && t < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"); };
export function message(day, dive, other) {
  const tag = "daily-" + day;
  if (dive && dive.total >= 3) {
    const beat = dive.beat || 0;
    return { tag, url: "/deep-dive/?r=1", title: `You finished ${ord(dive.place)}${of(dive.total)} in Dive #${day - 1}`,
      body: beat && dive.total >= CROWD && dive.place * 2 <= dive.total ? `Deeper than ${beat} other ${beat === 1 ? "diver" : "divers"}. See how rare your answers turned out, then take on Dive #${day}.`
        : `See how rare your answers turned out, then beat it in Dive #${day}.` };
  }
  if (other) {
    return { tag, url: "/daily/?r=1", title: `You finished ${ord(other.place)}${of(other.total)} in yesterday's ${GAMES[other.game]}`,
      body: `Today's puzzles are ready: Dive #${day}, then Percentile and Shoal.` };
  }
  return { tag, url: "/deep-dive/?r=1", title: "Today's dive is ready", body: `Dive #${day}, then Percentile and Shoal: three quick puzzles, the same for everyone.` };
}
// A friend in your league has dived and you haven't. Opens on their depth to beat.
export function nudgeMessage({ name, depth, day }) {
  const who = String(name || "A friend").replace(/\s+/g, " ").trim().slice(0, 24), m = Math.max(0, depth | 0);
  return { tag: "nudge-" + (day | 0), url: `/deep-dive/?c=${m}&n=${encodeURIComponent(who)}&d=${day | 0}`, title: `${who} is waiting for you`,
    body: `They got to ${m.toLocaleString("en-GB")} m in today's Deep Dive. Can you go deeper?` };
}
