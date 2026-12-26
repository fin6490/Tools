// install.js — "Add to Home Screen" in one place.
// Chrome/Edge/Android fire `beforeinstallprompt` once, early; we hold on to it so
// a game can offer the install at a good moment (e.g. after today's daily).
// iPhone/iPad Safari has no prompt to trigger, so callers show the Share →
// Add to Home Screen steps instead. Imported early via support.js (app.js), so the
// event is caught even when the game module loads later.
import { track } from "./track.js?v=20261226f";
let deferred = null;
const subs = new Set();
const notify = () => subs.forEach((f) => { try { f(); } catch { /* ignore */ } });

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // no mini-infobar; we offer it ourselves
    deferred = e;
    notify();
  });
  window.addEventListener("appinstalled", () => { deferred = null; notify(); });
}

export const isStandalone = () =>
  (typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches) ||
  (typeof navigator !== "undefined" && navigator.standalone === true);

// iPhone/iPad (iPadOS reports itself as a Mac with touch).
export const isIOS = () =>
  typeof navigator !== "undefined" &&
  (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

export const canPrompt = () => !!deferred;

// Is there anything to offer? (A prompt to fire, or iOS steps to show.)
export const installOffer = () => (isStandalone() ? null : deferred ? "prompt" : isIOS() ? "ios" : null);

export function onInstallChange(fn) { subs.add(fn); return () => subs.delete(fn); }

// Fire the browser's own install dialog. Resolves "accepted", "dismissed" or "unavailable".
export async function promptInstall() {
  if (!deferred) return "unavailable";
  const ev = deferred;
  deferred = null;
  try {
    ev.prompt();
    track("install_prompt");
    const choice = await ev.userChoice;
    notify();
    const outcome = (choice && choice.outcome) || "dismissed";
    track("install_result", { outcome });
    return outcome;
  } catch {
    notify();
    return "dismissed";
  }
}
