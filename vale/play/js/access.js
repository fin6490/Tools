// access.js — VALE is a SpinDecks Premium game, like HADAL and the Meridian.
// Premium subscribers and the site owner get in; everyone else goes back to
// /vale/, which explains how to unlock it. A recent good check is remembered
// for a week, so the game still opens offline.
import * as supa from "/js/supa.js?v=20261214u";
import { promoActive } from "/js/supa-config.js?v=20261214u";

const OK_KEY = "spindeck.vale.ok";
const WEEK = 7 * 864e5;
const out = () => location.replace("/vale/?from=play");

export async function checkAccess() {
  if (!supa.isSignedIn()) { out(); return false; }
  try {
    const profile = await supa.getProfile();
    let ok = !!(profile && profile.plan === "premium") || promoActive();
    if (!ok) ok = await supa.isSiteOwner();
    if (ok) { try { localStorage.setItem(OK_KEY, String(Date.now())); } catch {} supa.logPlay && supa.logPlay("vale"); return true; }
    out(); return false;
  } catch {
    const at = Number(localStorage.getItem(OK_KEY) || 0);
    if (Date.now() - at < WEEK) return true;
    out(); return false;
  }
}
