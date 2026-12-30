// pal.js — your pal, in the bottom corner of every page. It bobs and blinks,
// cheers when you finish a daily, and announces each new trophy. Tap it for
// today's progress and your next trophy. Before your first daily, the daily
// pages show an egg to hatch instead. Optional: your pal as the mouse cursor.
// Records each finished daily for the trophies (pals.js holds the rules).
import { readT, writeT, award, currentPal, nextTrophy, statsOf, palSvg, cursorUrl, PAL_BY_ID, METAL_COLOR, dayNum, T_VERSION, hasEgg, eggReady, layEgg, hatchEgg } from "./pals.js?v=20261230d";

const DAILY_PATHS = ["/daily/", "/daily-angle/", "/maths-1-percent-quiz/", "/maths-daily-quiz/", "/maths-grid/", "/maths-hivemind/", "/maths-connections/", "/maths-pips/", "/chess-puzzle/", "/lexicon/", "/deep-dive/", "/math-krillion/", "/emoji-algebra/"];
const onDailyPage = DAILY_PATHS.includes(location.pathname);
const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));

let dock = null, bubbleTimer = null, tuckTimer = null, justOpened = false;
// On narrower screens the pal tucks itself mostly off the left edge after a few
// seconds, peeking out, so it never sits over the page; it pops back out to
// cheer, to announce, or when tapped or hovered.
const narrow = window.matchMedia ? window.matchMedia("(max-width: 999px)") : { matches: false };
function untuck(later) {
  clearTimeout(tuckTimer); tuckTimer = null;
  if (!dock) return;
  dock.classList.remove("pal-tuck");
  if (later) tuckTimer = setTimeout(() => {
    if (dock && narrow.matches && dock.querySelector(".pal-bubble").hidden && !dock.matches(":hover") && !dock.contains(document.activeElement)) dock.classList.add("pal-tuck");
  }, later);
}

function todayCount() {
  try {
    const r = JSON.parse(localStorage.getItem("spindeck.dailies") || "null");
    if (r && r.day === dayNum() && r.done) return Object.keys(r.done).filter((k) => k !== "lobster-pots").length;
  } catch {}
  return 0;
}

function applyCursor(t, id) {
  const on = !!(t.cursor && id);
  document.documentElement.classList.toggle("pal-cursor", on);
  let st = document.getElementById("palCursorStyle");
  if (!on) { if (st) st.remove(); return; }
  const url = cursorUrl(id);
  if (!st) { st = document.createElement("style"); st.id = "palCursorStyle"; document.head.appendChild(st); }
  st.textContent = `@media (pointer: fine) { html.pal-cursor, html.pal-cursor body { cursor: ${url}, auto; } html.pal-cursor a, html.pal-cursor button, html.pal-cursor [role="button"], html.pal-cursor label, html.pal-cursor summary, html.pal-cursor select { cursor: ${url}, pointer; } }`;
}

function render() {
  const t = readT(), id = currentPal(t);
  applyCursor(t, id);
  const show = t.palOn && (id || (onDailyPage && !t.eggHidden));
  if (!show) { if (dock) { dock.remove(); dock = null; } return; }
  const kind = id || "egg";
  if (dock && dock.dataset.pal === kind) return;
  if (!dock) {
    dock = document.createElement("div");
    dock.className = "pal-dock";
    dock.innerHTML = `<div class="pal-bubble" role="status" hidden></div><button type="button" class="pal-btn" aria-expanded="false"></button>`;
    document.body.appendChild(dock);
    dock.querySelector(".pal-btn").addEventListener("click", () => toggleBubble());
    dock.addEventListener("pointerenter", () => untuck());
    dock.addEventListener("pointerleave", () => untuck(2500));
    dock.addEventListener("focusin", () => untuck());
    dock.addEventListener("focusout", () => untuck(2500));
    untuck(5000);
  }
  dock.dataset.pal = kind;
  const btn = dock.querySelector(".pal-btn");
  btn.innerHTML = `<span class="pal-bob">${palSvg(kind)}</span>`;
  btn.setAttribute("aria-label", id ? `Your pal, ${PAL_BY_ID[id].name}. Tap for today's progress.` : "A pal's egg. Play a daily to hatch it.");
}

function bubbleHtml(msg, fresh) {
  const t = readT(), id = currentPal(t), s = statsOf(t), next = nextTrophy(t);
  const n = todayCount(), total = t.total || 10;
  const close = `<button type="button" class="pal-x" aria-label="Close">×</button>`;
  if (!id) {
    return `${close}<p class="pal-b-ttl">🥚 A pal's egg</p><p>${msg || "Play any daily puzzle to hatch your first pal. Each trophy you earn unlocks another."}</p>
      <p class="pal-b-links"><a href="/daily/">Today's dailies →</a></p><p class="pal-b-hide"><button type="button" class="pal-hide">Hide the egg</button></p>`;
  }
  if (fresh && fresh.length) {
    const np = PAL_BY_ID[fresh[0]], more = fresh.length - 1;
    return `${close}<div class="pal-b-new"><span class="pal-b-fig">${palSvg(np.id)}</span><div>
      <p class="pal-b-ttl">🎉 New pal unlocked!</p>
      <p><span class="pal-metal" style="--metal:${METAL_COLOR[np.metal]}">${np.metal}</span> <b>${esc(np.name)}</b></p></div></div>
      <p>${np.test(s) ? `${esc(np.metal)} trophy: ${esc(np.req.charAt(0).toLowerCase() + np.req.slice(1))}.` : "Hatched from your egg."}${more ? ` <span class="pal-b-more">+${more} more ${more === 1 ? "pal" : "pals"} in your trophies.</span>` : ""}</p>
      <p class="pal-b-links"><a href="/daily/#dailyTrophies">See your trophies →</a></p>`;
  }
  const p = PAL_BY_ID[id];
  let nextLine = "";
  if (next) { const [, , txt] = next.prog(s); nextLine = `<p class="pal-b-next">Next trophy: <b>${esc(next.name)}</b>. ${esc(next.req)}.${txt ? ` <span>${esc(txt)}</span>` : ""}</p>`; }
  else nextLine = `<p class="pal-b-next">You've unlocked every pal. Legend! 🦈</p>`;
  return `${close}<p class="pal-b-ttl"><span class="pal-metal" style="--metal:${METAL_COLOR[p.metal]}">${p.metal}</span> ${esc(p.name)}</p>
    <p>${msg || (n ? `${n} of ${total} dailies done today${n >= total ? ". All done! 🎉" : "."}` : "Ready for today's dailies?")}</p>${nextLine}
    <p class="pal-b-links"><a href="/daily/">Dailies →</a> <a href="/daily/#dailyTrophies">Trophies →</a></p>
    <p class="pal-b-hide"><button type="button" class="pal-hide">Hide my pal</button></p>`;
}
if (narrow.addEventListener) narrow.addEventListener("change", () => untuck(narrow.matches ? 3000 : 0));
function closeBubble() {
  if (!dock) return;
  const b = dock.querySelector(".pal-bubble");
  if (b.hidden) return;
  b.hidden = true; dock.classList.remove("pal-mini"); dock.querySelector(".pal-btn").setAttribute("aria-expanded", "false");
  untuck(2500);
}
function toggleBubble(msg, autoHide, fresh) {
  if (!dock) return;
  const b = dock.querySelector(".pal-bubble"), btn = dock.querySelector(".pal-btn");
  clearTimeout(bubbleTimer); bubbleTimer = null;
  if (!b.hidden && !msg && !fresh && !dock.classList.contains("pal-mini")) { closeBubble(); return; }
  untuck();
  dock.classList.remove("pal-mini");
  b.innerHTML = bubbleHtml(msg, fresh);
  b.hidden = false; btn.setAttribute("aria-expanded", "true");
  // the click that finished a daily is still bubbling: don't let it close this
  justOpened = true; setTimeout(() => { justOpened = false; }, 350);
  b.querySelector(".pal-x").addEventListener("click", closeBubble);
  const hide = b.querySelector(".pal-hide");
  if (hide) hide.addEventListener("click", () => {
    const t = readT();
    if (currentPal(t)) t.palOn = false; else t.eggHidden = true;
    writeT(t); render();
  });
  if (autoHide) bubbleTimer = setTimeout(closeBubble, autoHide);
}
// On a phone, news that arrives by itself is one line beside the pal, so it never
// covers the buttons of the result it's celebrating. Tap it for the full bubble.
function notice(line, ms, msg, fresh) {
  if (!dock) return;
  if (!narrow.matches) { toggleBubble(msg, ms, fresh); return; }
  const b = dock.querySelector(".pal-bubble");
  clearTimeout(bubbleTimer);
  untuck();
  b.innerHTML = `<button type="button" class="pal-line">${line}</button>`;
  b.hidden = false; dock.classList.add("pal-mini");
  justOpened = true; setTimeout(() => { justOpened = false; }, 350);
  b.querySelector(".pal-line").addEventListener("click", (e) => { e.stopPropagation(); toggleBubble(msg, 0, fresh); });
  bubbleTimer = setTimeout(closeBubble, ms);
}
function cheer() {
  if (!dock) return;
  untuck();
  dock.classList.remove("pal-cheer"); void dock.offsetWidth; dock.classList.add("pal-cheer");
  setTimeout(() => dock && dock.classList.remove("pal-cheer"), 2000);
}
function announce(fresh) {
  const t = readT();
  const ids = (fresh || []).filter((x) => PAL_BY_ID[x]);
  t.seen = [...new Set([...t.seen, ...Object.keys(t.got)])];
  writeT(t);
  if (!ids.length) return;
  render(); cheer();
  // The "your three" card (js/dailies.js) introduces Puff itself; a bubble would sit on top of it.
  // On a phone the results have a line for it, so nothing covers the next question.
  const say = () => {
    const line = narrow.matches && document.querySelector(".dd-palnews");
    if (line && line.parentElement.getClientRects().length) {
      line.innerHTML = `${palSvg(ids[0])}<span>New pal: <b>${esc(PAL_BY_ID[ids[0]].name)}</b>${ids.length > 1 ? ` +${ids.length - 1}` : ""}</span>`;
      untuck(2500); return;
    }
    notice(`🎉 New pal: <b>${esc(PAL_BY_ID[ids[0]].name)}</b>${ids.length > 1 ? ` +${ids.length - 1}` : ""}`, 9000, "", ids);
  };
  setTimeout(() => { if (ids.length > 1 || ids[0] !== "puffer" || !document.querySelector(".nx-done")) say(); }, 80);   // once the results are up
}

// A note for the service worker (it can't read this page's records), so that the daily
// reminder can say there's an egg waiting: the day it was found.
function eggNote(t) {
  try { caches.open("keep-egg").then((c) => (hasEgg(t) ? c.put("/egg", new Response(String(t.egg))) : c.delete("/egg"))).catch(() => {}); } catch { /* no caches here */ }
}

// A daily just finished: log it, award anything new, and cheer.
document.addEventListener("spindeck:daily-done", (e) => {
  const t = readT(), d = dayNum();
  const count = (e.detail && e.detail.count) || todayCount();
  if (e.detail && e.detail.total) t.total = e.detail.total;
  const before = t.counts[d] || 0;
  t.days.push(d);
  t.counts[d] = Math.max(before, count);
  const fresh = award(t);
  // Deep Dive leaves an egg for tomorrow. (One still waiting from before opens first.)
  if (e.detail && e.detail.id === "deep-dive") {
    if (eggReady(t)) { const id = hatchEgg(t); if (id) fresh.push(id); }
    layEgg(t); eggNote(t);
  }
  writeT(t);
  render();
  if (fresh.length) { announce(fresh); return; }
  // The results already say "2 of 3 today", so just a cheer, except for the full set.
  if (t.counts[d] > before) { cheer(); if (t.counts[d] >= (t.total || 10)) notice("Every daily done today! 🎉", 3500, "Every daily done today! 🎉"); }
});
window.addEventListener("spindeck:trophies", (e) => { render(); if (e.detail && e.detail.fresh) announce(e.detail.fresh); });
window.addEventListener("storage", (e) => { if (e.key === "spindeck.trophies") render(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBubble(); });
document.addEventListener("click", (e) => { if (dock && !dock.contains(e.target) && !justOpened) closeBubble(); });

render();
// Anything earned elsewhere (another page, or the board check) gets its moment here.
{
  const t = readT(), fresh = award(t);
  writeT(t);
  const unseen = Object.keys(t.got).filter((x) => !t.seen.includes(x));
  if (unseen.length) { const order = Object.keys(PAL_BY_ID); announce(unseen.sort((a, b) => order.indexOf(b) - order.indexOf(a))); }
  else if (fresh.length) announce(fresh);
}
// Yesterday's egg opens on the pages a day starts from, but not over a game that's
// begun, a class or a live room.
if (["/", "/daily/", "/deep-dive/", "/math-krillion/"].includes(location.pathname) && !/[?&](class|room|go|endless|day|c)=/.test(location.search) && eggReady(readT())) {
  import("./hatch.js?v=20261230d").then((m) => m.hatch((t) => { eggNote(t); window.dispatchEvent(new CustomEvent("spindeck:trophies")); })).catch(() => {});
}
// On the daily pages, check the closed Champion boards once a day (placings).
if (onDailyPage && location.pathname !== "/daily/" && (readT().checked !== dayNum() || readT().v !== T_VERSION)) {
  setTimeout(() => { import("./trophies.js?v=20261230d").then((m) => m.checkBoards()).catch(() => {}); }, 4000);
}
