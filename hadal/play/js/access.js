// access.js — HADAL is a SpinDecks Premium game. The play page checks the
// signed-in account before the game starts: premium subscribers and the site
// owner get in; everyone else goes back to the /hadal/ page, which explains
// how to unlock it. A recent successful check is remembered for a week so the
// game still opens offline.
import * as supa from "/js/supa.js?v=20261217d";
import { promoActive } from "/js/supa-config.js?v=20261217d";

const OK_KEY = "spindeck.hadal.ok";
const WEEK = 7 * 864e5;
const out = () => location.replace("/hadal/?from=play");

export async function checkAccess() {
  if (!supa.isSignedIn()) { out(); return false; }
  try {
    const profile = await supa.getProfile();
    let ok = !!(profile && profile.plan === "premium") || promoActive();
    if (!ok) ok = await supa.isSiteOwner();
    if (ok) { try { localStorage.setItem(OK_KEY, String(Date.now())); } catch {} supa.logPlay && supa.logPlay("hadal"); return true; }
    out(); return false;
  } catch {
    // Offline or the server is unreachable: trust a recent successful check.
    const at = Number(localStorage.getItem(OK_KEY) || 0);
    if (Date.now() - at < WEEK) return true;
    out(); return false;
  }
}
