// autonext.js — ten seconds after a daily is finished, on to the next one. A bar
// along the bottom counts down: tap it to go now, or ✕ (or Escape) to stay.
//
// It doesn't take anyone away from something they're doing. The count waits while
// they scroll, while a window is open and while the tab is in the background.
// Tapping anything on the page starts it again from ten; typing, sharing or setting
// a reminder gets half a minute first. Only ✕ or Escape stops it. It lands on the
// next puzzle's start screen, not in the puzzle: they're all against the clock.
import { el, escapeHtml } from "./quizkit.js?v=20261230c";
import { gameIcon } from "./art.js?v=20261230c";
import { track } from "./track.js?v=20261230c";

const SECONDS = 10, PAUSE = 1200, LONGER = 30000;
const USES = "a, button, input, textarea, select, summary, label, [role=button]";
let bar = null, stop = () => {}, stayed = false;

// `mount` is the results' "next up" card: when it goes (another game, a tab), so does this.
// `log` hears when the bar takes them on: "auto" at zero, "auto_now" for a tap on it.
export function autoNext(mount, next, from, log) {
  stop();
  if (stayed || !next) return;
  let left = SECONDS * 1000, last = Date.now(), moved = 0, until = 0;
  bar = el("div", "an-bar");
  bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Next puzzle");
  bar.innerHTML = `<a class="an-go" href="${next.href}"><span class="an-ring" aria-hidden="true"><b>${SECONDS}</b></span>`
    + `<span class="an-txt">Next: ${gameIcon(next.id)} <b>${escapeHtml(next.short)}</b></span><span class="an-now">Go now</span></a>`
    + `<button type="button" class="an-x" aria-label="Stay on this page">Stay ✕</button>`
    + `<span class="an-say" role="status">${escapeHtml(next.short)} opens in ${SECONDS} seconds. Press Escape to stay here.</span>`;
  const ring = bar.querySelector(".an-ring"), num = ring.firstChild;
  const place = () => { const b = document.getElementById("consentBanner"); bar.style.bottom = b ? `${Math.round(innerHeight - b.getBoundingClientRect().top + 10)}px` : ""; };
  const show = () => { num.textContent = Math.max(0, Math.ceil(left / 1000)); ring.style.setProperty("--p", Math.max(0, left / (SECONDS * 1000))); };
  const stay = (how) => { track("auto_next_stay", { from, how }); stop(); };
  const go = (where) => {
    stop();
    // The next one's first question, answered on the card but not sent: take it along.
    const f = mount.querySelector("form.dl-first"), typed = f && f.querySelector("input");
    if (typed && typed.value.trim()) { f.requestSubmit(); return; }
    track("next_game", { to: next.id, from, where }); if (log) log(where); location.href = next.href;
  };
  const onMove = () => { moved = Date.now(); };
  const onUse = (e) => {
    const t = !bar.contains(e.target) && e.target.closest && e.target.closest(USES);
    if (!t) return;
    left = SECONDS * 1000; show();
    until = t.matches("input, textarea, select, label") || t.closest(".rm-mount, .ng-row") || /share|copy|picture|remind|calendar/i.test(t.textContent) ? Date.now() + LONGER : 0;
  };
  const onKey = (e) => { if (e.key === "Escape") { stayed = true; stay("cross"); } };
  const busy = () => document.hidden || Date.now() - moved < PAUSE || Date.now() < until
    || [...document.querySelectorAll('dialog[open], [aria-modal="true"]')].some((m) => m.getClientRects().length > 0);
  const tick = () => {
    const now = Date.now(), dt = Math.min(now - last, 500); last = now;
    if (!mount.isConnected || !mount.getClientRects().length) { stop(); return; }
    place();
    if (busy()) return;
    left -= dt; show();
    if (left <= 0) go("auto");
  };
  const timer = setInterval(tick, 200);
  const on = [["scroll", onMove, window], ["wheel", onMove, window], ["touchmove", onMove, window], ["click", onUse, document], ["input", onUse, document], ["keydown", onKey, document], ["pagehide", () => stop(), window]];
  on.forEach(([t, f, w]) => w.addEventListener(t, f, { passive: true, capture: true }));
  stop = () => { clearInterval(timer); on.forEach(([t, f, w]) => w.removeEventListener(t, f, { capture: true })); if (bar) bar.remove(); bar = null; document.body.classList.remove("an-on"); stop = () => {}; };
  bar.querySelector(".an-go").addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go("auto_now"); });
  bar.querySelector(".an-x").addEventListener("click", () => { stayed = true; stay("cross"); });
  document.body.appendChild(bar); document.body.classList.add("an-on"); place();
}
