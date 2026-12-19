// topbar.js — on phones, the sticky header slides out of the way while you
// scroll down (so a game gets the whole screen) and comes straight back on any
// scroll up, near the top of the page, or while one of its menus is open.
const bar = document.querySelector(".topbar");
if (bar) {
  const mq = matchMedia("(max-width: 720px)");
  let lastY = window.scrollY, hidden = false, queued = false;
  const set = (h) => { if (h !== hidden) { hidden = h; bar.classList.toggle("topbar-hide", h); } };
  const menuOpen = () => !!(bar.querySelector("details[open]") || bar.querySelector(".menu-panel:not([hidden])"));
  const update = () => {
    queued = false;
    const y = Math.max(0, window.scrollY), dy = y - lastY;
    if (!mq.matches || y < bar.offsetHeight + 8 || menuOpen()) { set(false); lastY = y; return; }
    if (Math.abs(dy) < 8) return; // ignore jitter and tiny bounces
    set(dy > 0);
    lastY = y;
  };
  window.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  if (mq.addEventListener) mq.addEventListener("change", () => set(false));
  bar.addEventListener("focusin", () => set(false));
}
