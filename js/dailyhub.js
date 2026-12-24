// dailyhub.js — the hub and /daily/ page side of the daily puzzles: ticks off
// the dailies you've finished today, shows today's progress, and (on /daily/)
// draws the combined Daily Champion leaderboard, syncing ticks from the server
// so games played in their own app (Lobster Pots) count too.
import { DAILIES, dailyDone, nextDaily, dayNumber, renderComboBoard, syncDoneFromBoard, renderSetCard, festiveNote } from "./dailies.js?v=20261224d";
import { renderCabinet } from "./trophies.js?v=20261224d";
import { renderReminder } from "./remind.js?v=20261224d";
import { myClass, classUrl } from "./classes.js?v=20261224d";
import { myLeagues, leagueUrl } from "./leagues.js?v=20261224d";
import { renderResultLine } from "./diveresult.js?v=20261224d";
import { getState } from "./storage.js?v=20261224d";
import { currentPal, readT, palSvg } from "./pals.js?v=20261224d";

function paintTicks() {
  const done = dailyDone();
  const n = DAILIES.filter((d) => done[d.id]).length;
  document.querySelectorAll("[data-daily-id]").forEach((card) => {
    const on = !!done[card.dataset.dailyId];
    card.classList.toggle("dl-done", on);
    let tick = card.querySelector(".dl-card-tick");
    if (on && !tick) { tick = document.createElement("span"); tick.className = "dl-card-tick"; tick.textContent = "✓ Done today"; card.appendChild(tick); }
    if (!on && tick) tick.remove();
  });
  document.querySelectorAll("[data-daily-progress]").forEach((p) => {
    p.textContent = n ? `${n}/${DAILIES.length} done today${n === DAILIES.length ? " — all done! 🎉" : ""}` : "";
  });
}

// The home page picture: today's dive, then how you did and what's next.
function paintHubDive() {
  const a = document.querySelector("[data-hub-dive]"); if (!a) return;
  const set = (k, t) => { const e = a.querySelector(`[data-hub-${k}]`); if (e) e.textContent = t; };
  const port = a.querySelector("[data-hub-pal]"); if (port && !port.firstChild) { let id = "lobster"; try { id = currentPal(readT()) || id; } catch {} port.innerHTML = palSvg(id); }
  const day = dayNumber(), done = dailyDone(), me = done["deep-dive"], next = nextDaily("deep-dive", done);
  a.dataset.dlTo = me && next ? next.id : "deep-dive"; a.dataset.dlFrom = "home"; a.dataset.dlWhere = "picture";
  if (!me) { set("kick", `Today's Deep Dive · #${day}`); return; }
  set("kick", `Dive #${day} · done ✓`);
  set("ttl", me.score > 0 ? `You reached ${Number(me.score).toLocaleString("en-GB")}\u00a0m` : "Today's dive is done");
  if (next) { a.href = next.href; set("go", `Next: ${next.short} →`); } else { a.href = "/daily/"; set("go", "See today's board →"); }
}

paintTicks(); paintHubDive();
document.addEventListener("spindeck:daily-done", () => { paintTicks(); paintHubDive(); });
renderResultLine(document.getElementById("dailyResult"), getState().deepdive);
renderSetCard(document.getElementById("dailySetCard"));
renderReminder(document.getElementById("dailyReminder"), { source: "daily-page", result: Object.keys(dailyDone()).length > 0 });
// Through December and the first week of January: the festive days and the Christmas Quiz.
{
  const fm = document.getElementById("dailyFestive"), fn = festiveNote();
  if (fm && fn) {
    fm.innerHTML = `<section class="dl-festive"><p class="dl-festive-ttl">${fn.today || "🎄 Festive dailies"}</p>`
      + `<p class="dl-festive-txt">On Christmas Eve, Christmas Day, Boxing Day, New Year's Eve and New Year's Day, Deep Dive, Shoal, Connections and Percentile get festive prompts.</p>`
      + `<a class="btn ghost dl-festive-go" href="/christmas-quiz/">Warm up with the Christmas Quiz →</a>`
      + `<a class="btn ghost dl-festive-go" href="/deep-dive/?party=1">Got company? Pass the phone →</a></section>`;
  }
}
const mount = document.getElementById("dailyComboBoard");
if (mount) renderComboBoard(mount).then(({ me }) => { syncDoneFromBoard(me); paintTicks(); }).catch(() => {});
renderCabinet(document.getElementById("dailyTrophies"));
// Players in a class get a link to their class board in place of the teachers' link.
{
  const a = document.getElementById("dailyClass"), c = myClass();
  if (a && c) { a.href = classUrl(c.code); a.textContent = `Your class board: ${c.name} →`; }
}
// Players in a league get a link to it in place of "make a league".
{
  const a = document.getElementById("dailyLeague"), ls = myLeagues();
  if (a && ls.length) { a.href = ls.length === 1 ? leagueUrl(ls[0].code) : "/league/"; a.textContent = ls.length === 1 ? `Your league: ${ls[0].name} →` : `Your leagues (${ls.length}) →`; }
}
