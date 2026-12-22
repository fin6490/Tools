// dailyhub.js — the hub and /daily/ page side of the daily puzzles: ticks off
// the dailies you've finished today, shows today's progress, and (on /daily/)
// draws the combined Daily Champion leaderboard, syncing ticks from the server
// so games played in their own app (Lobster Pots) count too.
import { DAILIES, dailyDone, renderComboBoard, syncDoneFromBoard, renderSetCard } from "./dailies.js?v=20261216i";
import { renderCabinet } from "./trophies.js?v=20261216i";
import { renderReminder } from "./remind.js?v=20261216i";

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
renderSetCard(document.getElementById("dailySetCard"));
renderReminder(document.getElementById("dailyReminder"), { source: "daily-page" });
const mount = document.getElementById("dailyComboBoard");
if (mount) renderComboBoard(mount).then(({ me }) => { syncDoneFromBoard(me); paintTicks(); }).catch(() => {});
renderCabinet(document.getElementById("dailyTrophies"));
