// dailyhub.js — the hub and /daily/ page side of the daily puzzles: ticks off
// the dailies you've finished today, shows today's progress, and (on /daily/)
// draws the combined Daily Champion leaderboard, syncing ticks from the server
// so games played in their own app (Lobster Pots) count too.
import { catchRun, DAILIES, BONUS, DAILY_SET, dayGoal, dailyDone, nextDaily, dayNumber, renderComboBoard, syncDoneFromBoard, renderSetCard, uiLabel } from "./dailies.js?v=20261231e";
import { renderCabinet } from "./trophies.js?v=20261231e";
import { renderReminder } from "./remind.js?v=20261231e";
import { myClass, classUrl } from "./classes.js?v=20261231e";
import { myLeagues, leagueUrl } from "./leagues.js?v=20261231e";
import { renderResultLine } from "./diveresult.js?v=20261231e";
import { getState } from "./storage.js?v=20261231e";
import { currentPal, readT, palSvg } from "./pals.js?v=20261231e";

function paintTicks() {
  const done = dailyDone();
  const n = DAILIES.filter((d) => done[d.id]).length;
  document.querySelectorAll("[data-daily-id]").forEach((card) => {
    const on = !!done[card.dataset.dailyId];
    card.classList.toggle("dl-done", on);
    let tick = card.querySelector(".dl-card-tick");
    if (on && !tick) { tick = document.createElement("span"); tick.className = "dl-card-tick"; card.appendChild(tick); }
    if (on) { const d = DAILIES.find((x) => x.id === card.dataset.dailyId), t = d ? uiLabel(done[d.id], d) : "done"; tick.textContent = "✓ " + (t === "done" ? "Done" : t); }
    if (!on && tick) tick.remove();
  });
  document.querySelectorAll("[data-daily-progress]").forEach((p) => {
    p.textContent = !n ? "" : n < DAILY_SET ? `${n} of ${DAILY_SET} done today` : n === DAILIES.length ? "All ten done today 🎉" : `${n} done today ✓`;
  });
}

// The home page picture: today's dive, then how you did and what's next.
function paintHubDive() {
  const a = document.querySelector("[data-hub-dive]"); if (!a) return;
  const set = (k, t) => { const e = a.querySelector(`[data-hub-${k}]`); if (e) e.textContent = t; };
  const port = a.querySelector("[data-hub-pal]"); if (port && !port.firstChild) { let id = "lobster"; try { id = currentPal(readT()) || id; } catch {} port.innerHTML = palSvg(id); }
  const day = dayNumber(), done = dailyDone(), me = done["deep-dive"];
  // Three puzzles, then the fishing trip, the same as after a game.
  const next = dayGoal().met && !done[BONUS.id] ? { ...BONUS, go: "Now go fishing →" } : nextDaily("deep-dive", done);
  a.dataset.dlTo = me && next ? next.id : "deep-dive"; a.dataset.dlFrom = "home"; a.dataset.dlWhere = "picture";
  if (!me) { set("kick", `Today's Deep Dive · #${day}`); return; }
  set("kick", `Dive #${day} · done ✓`);
  set("ttl", me.score > 0 ? `You reached ${Number(me.score).toLocaleString("en-GB")}\u00a0m` : "Today's dive is done");
  if (next) { a.href = next.href; set("go", next.go || `Next: ${next.short} →`); } else { a.href = "/daily/"; set("go", "See today's board →"); }
}

// The cards follow the line-up's order.
function orderCards() {
  const at = (c) => DAILIES.findIndex((d) => d.id === c.dataset.dailyId);
  const now = [...document.querySelectorAll(".hub-grid > [data-daily-id]")].filter((c) => at(c) >= 0), want = [...now].sort((a, b) => at(a) - at(b));
  if (want.every((c, i) => c === now[i])) return;
  const spots = now.map((c) => { const s = document.createComment(""); c.replaceWith(s); return s; });
  want.forEach((c, i) => spots[i].replaceWith(c));
}

// In a league or a class already (a friend's link, a code from a teacher)? Then the
// boards and the way back to it show from the start.
if (myLeagues().length || myClass()) document.documentElement.classList.remove("is-new");
orderCards(); paintTicks(); paintHubDive();
// Fished yesterday? Then the picture says what another day in a row is worth.
if (catchRun()) document.querySelectorAll(".lp-banner .hub-dive-ttl").forEach((e) => { e.textContent = catchRun(); });
document.addEventListener("spindeck:daily-done", () => { paintTicks(); paintHubDive(); });
renderResultLine(document.getElementById("dailyResult"), getState().deepdive);
renderSetCard(document.getElementById("dailySetCard"));
// The reminder is worth offering once there's a result to hear about.
if (Object.keys(dailyDone()).length) renderReminder(document.getElementById("dailyReminder"), { source: "daily-page" });
const mount = document.getElementById("dailyComboBoard");
if (mount) renderComboBoard(mount).then(({ me }) => { syncDoneFromBoard(me); paintTicks(); }).catch(() => {});
renderCabinet(document.getElementById("dailyTrophies"));
// Players in a class get a link to their class board.
{
  const a = document.getElementById("dailyClass"), c = myClass();
  if (a && c) { a.hidden = false; a.href = classUrl(c.code); a.textContent = `Your class board: ${c.name}`; }
}
// Players in a league get a link to it in place of "make a league".
{
  const a = document.getElementById("dailyLeague"), ls = myLeagues();
  if (a && ls.length) { a.href = ls.length === 1 ? leagueUrl(ls[0].code) : "/league/"; a.textContent = ls.length === 1 ? `Your league: ${ls[0].name}` : `Your leagues (${ls.length})`; }
}
