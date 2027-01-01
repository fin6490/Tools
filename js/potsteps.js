// potsteps.js — how far each visit to Lobster Pots gets, on the page around the game.
//
// The game calls lobsterStep(what, n) as things happen (Web.step in its scripts/ui/web.gd):
// loaded, set sail, each day, the finish, ashore. The first of each is kept as one anonymous
// row (supabase/pots_steps.sql), so we can see where people leave and put it right.
import { logPotStep } from "./supa.js?v=20270102a";

const MOST = 40, told = new Set();
const visit = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join("");
const today = () => Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1;
const secs = () => Math.round(performance.now() / 1000);
// Has a Daily Catch been finished in this browser before today's visit? (Each line of
// the game's coin ledger counts them: [earned, spent, finished, ...].)
const newcomer = (() => {
  try { return !Object.values(JSON.parse(localStorage.getItem("spindeck.lobster")).save.purse).some((l) => l[2] > 0); } catch { return true; }
})();

function step(what, n = 0) {
  const key = what === "day" || what === "village" ? what + n : what;
  if (navigator.webdriver || told.has(key) || told.size >= MOST) return;
  told.add(key);
  // Seconds since the page opened; for a game that didn't start, 1000s on top say why
  // (1: the browser can't run it, 2: it wouldn't load, even the second time).
  const at = what === "nogame" ? secs() + 1000 * (n || 0) : what === "menu" || what === "leave" ? secs() : n;
  logPotStep({ day: today(), visit, step: what, n: at, newcomer });
}

window.lobsterStep = step;
step("open");
window.addEventListener("pagehide", () => step("leave"));
