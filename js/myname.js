// myname.js — one display name for the whole site. Every leaderboard reads and
// writes it here; Lobster Pots (its own app, same browser storage) does too.
const KEY = "spindeck.name";
// Names nobody chose: "Swift Otter 42" (puzzle boards) and "Salty Krill" (dives).
const DIVE_ADJ = ["Brave", "Swift", "Sly", "Bold", "Deep", "Lucky", "Mighty", "Jolly", "Wily", "Plucky", "Salty", "Nimble", "Daring", "Fearless", "Curious", "Shimmering"];
const DIVE_CREA = ["Barnacle", "Seahorse", "Urchin", "Marlin", "Narwhal", "Lobster", "Octopus", "Pufferfish", "Anglerfish", "Stingray", "Cuttlefish", "Krill", "Dolphin", "Manta", "Eel", "Orca"];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const randomDiverName = () => pick(DIVE_ADJ) + " " + pick(DIVE_CREA);
export function isAutoName(n) {
  const s = String(n || "").trim(), [a, b, c] = s.split(" ");
  return !s || s === "Anon" || /^[A-Z][a-z]+ [A-Z][a-z]+ \d\d$/.test(s) || (!c && DIVE_ADJ.includes(a) && DIVE_CREA.includes(b));
}
export function siteName() { try { return (localStorage.getItem(KEY) || "").trim(); } catch { return ""; } }
export function setSiteName(n) { const s = String(n || "").trim().slice(0, 24); if (s) try { localStorage.setItem(KEY, s); } catch { /* private mode */ } }
// A game that kept its own name: a name somebody chose beats a made-up one, and
// the site's beats the game's. Returns the name to use, saved as the site's.
export function settleName(own) {
  const site = siteName(), mine = String(own || "").trim();
  const n = site && (!isAutoName(site) || isAutoName(mine)) ? site : mine || site;
  if (n !== site) setSiteName(n);
  return n;
}
