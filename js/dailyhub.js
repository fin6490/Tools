// dailyhub.js — the hub and /daily/ page side of the daily puzzles: ticks off
// the dailies you've finished today, shows today's progress, and (on /daily/)
// draws the combined Daily Champion leaderboard, syncing ticks from the server
// so games played in their own app (Lobster Pots) count too.
import { DAILIES, dailyDone, renderComboBoard, syncDoneFromBoard, renderSetCard, festiveNote } from "./dailies.js?v=20261217d";
import { renderCabinet } from "./trophies.js?v=20261217d";
import { renderReminder } from "./remind.js?v=20261217d";
import { myClass, classUrl } from "./classes.js?v=20261217d";
import { myLeagues, leagueUrl } from "./leagues.js?v=20261217d";
import { renderResultLine } from "./diveresult.js?v=20261217d";
import { getState } from "./storage.js?v=20261217d";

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

paintTicks();
document.addEventListener("spindeck:daily-done", paintTicks);
renderResultLine(document.getElementById("dailyResult"), getState().deepdive);
renderSetCard(document.getElementById("dailySetCard"));
renderReminder(document.getElementById("dailyReminder"), { source: "daily-page" });
// Through December and the first week of January: the festive days and the Christmas Quiz.
{
  const fm = document.getElementById("dailyFestive"), fn = festiveNote();
  if (fm && fn) {
    fm.innerHTML = `<section class="dl-festive"><p class="dl-festive-ttl">${fn.today || "🎄 Festive dailies"}</p>`
      + `<p class="dl-festive-txt">On Christmas Eve, Christmas Day, Boxing Day, New Year's Eve and New Year's Day, Deep Dive, Shoal, Connections and Percentile get festive prompts.</p>`
      + `<a class="btn ghost dl-festive-go" href="/christmas-quiz/">Warm up with the Christmas Quiz →</a></section>`;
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
