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
  // A game has a question up (playTop in quizkit.js): bring it to the top, header away.
  window.addEventListener("sd:play", (e) => {
    const y = Math.round(window.scrollY + e.detail.getBoundingClientRect().top - 6);
    if (!mq.matches || menuOpen() || y < bar.offsetHeight + 8) return;
    e.preventDefault();
    window.scrollTo({ top: y, behavior: "instant" });
    lastY = Math.max(0, window.scrollY);
    set(lastY >= bar.offsetHeight + 8);
  });
  if (mq.addEventListener) mq.addEventListener("change", () => set(false));
  bar.addEventListener("focusin", () => set(false));
}

// The header's dropdown menus (Daily, Games, Quizzes, Tools): one open at a time,
// a tap or click anywhere else closes them, and Escape closes the open one.
// This runs on every page; app.js (game pages) only adds closing on soft
// navigation. Without it, content pages left every menu open, stacked on top
// of each other on phones.
const groups = [...document.querySelectorAll(".navgroup")];
if (groups.length) {
  const closeAll = (except) => groups.forEach((d) => { if (d !== except && d.open) d.open = false; });
  groups.forEach((d) => d.addEventListener("toggle", () => { if (d.open) closeAll(d); }));
  document.addEventListener("click", (e) => { if (!(e.target instanceof Element) || !e.target.closest(".navgroup")) closeAll(); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const open = groups.find((d) => d.open);
    if (open) { open.open = false; const s = open.querySelector("summary"); if (s) s.focus(); }
  });
}
