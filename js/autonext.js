// autonext.js — ten seconds after a daily is finished, on to the next one. A bar
// along the bottom counts down: tap it to go now, or ✕ (or Escape) to stay.
//
// Ten seconds is ten seconds: scrolling or tapping about neither pauses it nor
// starts it again. ✕ and Escape stop it, and so does starting something it would
// cut short: typing in a box, signing in, sharing or setting a reminder. It lands on
// the next puzzle's start screen, not in the puzzle: they're all against the clock.
import { el, escapeHtml } from "./quizkit.js?v=20261231h";
import { gameIcon } from "./art.js?v=20261231h";
import { track } from "./track.js?v=20261231h";

const SECONDS = 10;
let bar = null, stop = () => {}, stayed = false;
let running = { from: "", end: 0, seen: 0 };

// `mount` is the results' "next up" card: when it goes (another game, a tab), so does this.
// `log` hears when the bar takes them on: "auto" at zero, "auto_now" for a tap on it.
export function autoNext(mount, next, from, log) {
  stop();
  if (stayed || !next) return;
  // The results can be drawn again while it counts (a placing comes in): carry on from there.
  const now = Date.now(), end = running.from === from && now - running.seen < 1500 ? running.end : now + SECONDS * 1000;
  running = { from, end, seen: now };
  bar = el("div", "an-bar");
  bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Next puzzle");
  bar.innerHTML = `<a class="an-go" href="${next.href}"><span class="an-ring" aria-hidden="true"><b>${SECONDS}</b></span>`
    + `<span class="an-txt">Next: ${gameIcon(next.id)} <b>${escapeHtml(next.short)}</b></span><span class="an-now">Go now</span></a>`
    + `<button type="button" class="an-x" aria-label="Stay on this page">Stay ✕</button>`
    + `<span class="an-say" role="status">${escapeHtml(next.short)} opens in ${SECONDS} seconds. Press Escape to stay here.</span>`;
  const ring = bar.querySelector(".an-ring"), num = ring.firstChild;
  const place = () => { const b = document.getElementById("consentBanner"); bar.style.bottom = b ? `${Math.round(innerHeight - b.getBoundingClientRect().top + 10)}px` : ""; };
  const show = (left) => { num.textContent = Math.max(0, Math.ceil(left / 1000)); ring.style.setProperty("--p", Math.max(0, left / (SECONDS * 1000))); };
  const stay = (how) => { stayed = true; track("auto_next_stay", { from, how }); stop(); };
  const go = (where) => {
    stop();
    // The next one's first question, answered on the card but not sent: take it along.
    const f = mount.querySelector("form.dl-first"), typed = f && f.querySelector("input");
    if (typed && typed.value.trim()) { f.requestSubmit(); return; }
    track("next_game", { to: next.id, from, where }); if (log) log(where); location.href = next.href;
  };
  // In a box: at once for a name or a code, and from the first letter for the next puzzle's
  // own question (they've started it, and its button takes the answer along).
  const onType = (e) => { if (e.target.matches("input, textarea, select") && (e.type === "input" || !mount.contains(e.target))) stay("typing"); };
  const onUse = (e) => {
    const t = !bar.contains(e.target) && e.target.closest("a, button");
    if (t && (t.closest(".rm-mount") || /share|challenge|remind|calendar|sign in/i.test(t.textContent))) stay("busy");
  };
  const onKey = (e) => { if (e.key === "Escape") stay("cross"); };
  const tick = () => {
    if (!mount.isConnected || !mount.getClientRects().length) { stop(); return; }
    const t = Date.now(), left = end - t;
    running.seen = t; place(); show(left);
    if (left <= 0) go("auto");
  };
  const timer = setInterval(tick, 100);
  const on = [["click", onUse, document], ["focusin", onType, document], ["input", onType, document], ["keydown", onKey, document], ["pagehide", () => stop(), window]];
  on.forEach(([t, f, w]) => w.addEventListener(t, f, { passive: true, capture: true }));
  stop = () => { clearInterval(timer); on.forEach(([t, f, w]) => w.removeEventListener(t, f, { capture: true })); if (bar) bar.remove(); bar = null; document.body.classList.remove("an-on"); stop = () => {}; };
  bar.querySelector(".an-go").addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go("auto_now"); });
  bar.querySelector(".an-x").addEventListener("click", () => stay("cross"));
  document.body.appendChild(bar); document.body.classList.add("an-on"); place(); show(end - now);
}
