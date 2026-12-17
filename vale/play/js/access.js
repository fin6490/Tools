// access.js — VALE is hidden while it's being built: only the site owner gets
// in; everyone else goes back to /vale/, which shows nothing. A recent good check is remembered
// for a week, so the game still opens offline.
import * as supa from "/js/supa.js?v=20261214w";

const OK_KEY = "spindeck.vale.owner";
const WEEK = 7 * 864e5;
const out = () => location.replace("/vale/?from=play");

export async function checkAccess() {
  if (!supa.isSignedIn()) { out(); return false; }
  try {
    // Hidden for now: owner only. To launch, let premium players back in:
    // (await supa.getProfile())?.plan === "premium" || promoActive()
    const ok = await supa.isSiteOwner();
    if (ok) { try { localStorage.setItem(OK_KEY, String(Date.now())); } catch {} supa.logPlay && supa.logPlay("vale"); return true; }
    out(); return false;
  } catch {
    const at = Number(localStorage.getItem(OK_KEY) || 0);
    if (Date.now() - at < WEEK) return true;
    out(); return false;
  }
}
