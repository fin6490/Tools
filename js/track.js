// track.js — tiny analytics helper. Sends a Google Analytics 4 event only when
// the visitor has tapped Allow (consent.js loads gtag and sets __sdGA); with no
// consent, or off the live site, every call is a no-op. Events carry no
// personal data: just which game and what happened.
export function track(name, params = {}) {
  try {
    if (window.__sdGA && typeof window.gtag === "function") { window.gtag("event", name, params); return; }
    // Allowed already but GA hasn't started yet (it loads after the page is
    // parsed): queue a few events for consent.js to send once it has.
    if (localStorage.getItem("spindeck.consent") === "yes") {
      const q = (window.__sdQ ||= []);
      if (q.length < 20) q.push([name, params]);
    }
  } catch { /* analytics must never break a game */ }
}

// A shared result link. "?s=1" marks the visit as coming from a share, and
// consent.js turns that into a GA campaign (source "share") so shares show up
// in Traffic acquisition. Kept short because it sits in the share text.
export const shareLink = (slug) => `spindecks.app/${slug}/?s=1`;
