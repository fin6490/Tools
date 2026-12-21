// trophies.js — the trophy cabinet on /daily/ and the once-a-day check of the
// closed Daily Champion boards. A placing counts once that day's board has
// closed (midnight UK time); the check reads the last two weeks of boards, so
// recent results count straight away. Rules and art live in pals.js.
import { el, escapeHtml } from "./quizkit.js?v=20261215r";
import { PALS, METAL_COLOR, readT, writeT, award, statsOf, currentPal, palSvg, dayNum } from "./pals.js?v=20261215r";
import { DAILIES, dailyDone, computeCombo, computeWeek, weekStartDay } from "./dailies.js?v=20261215r";
import { enabled as supaEnabled, dailyComboRowsRange, myDeviceId } from "./supa.js?v=20261215r";

const fmtDay = (d) => new Date(Date.UTC(2026, 0, 1) + (d - 1) * 86400000).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const OPEN_KEY = "spindeck.trophyCabOpen";

// Fold today's ticks and the closed boards into the trophy record, award what's
// new, and tell the page (pal.js announces it). Safe to call often.
export async function checkBoards({ force = false } = {}) {
  const t = readT(), today = dayNum();
  t.total = DAILIES.length;
  const done = dailyDone(), n = DAILIES.filter((d) => done[d.id]).length;
  if (n || done["lobster-pots"]) { t.days.push(today); t.counts[today] = Math.max(t.counts[today] || 0, n); }
  if (supaEnabled && (force || t.checked !== today)) {
    const byDay = await dailyComboRowsRange(today - 14, today - 1);
    const me = "d:" + myDeviceId();
    if (!Array.isArray(t.fullDays)) t.fullDays = [];
    for (let d = today - 14; d < today; d++) {
      const day = byDay && byDay[d];
      if (!day) continue;
      const rows = computeCombo(day);
      const i = rows.findIndex((r) => r.key === me);
      if (i < 0) continue;
      t.days.push(d);
      t.counts[d] = Math.max(t.counts[d] || 0, rows[i].played);
      // a full set: every daily that ran that day (the line-up has grown over time)
      const games = new Set(day.puzzles.map((r) => r.game));
      if (day.dives.length) games.add("deep-dive");
      if (games.size >= 8 && rows[i].played >= games.size && !t.fullDays.includes(d)) t.fullDays.push(d);
      if (!t.bestRank || i + 1 < t.bestRank) { t.bestRank = i + 1; t.bestRankDay = d; }
    }
    // weekly leagues that have closed and sit wholly inside the two weeks read
    const mon = weekStartDay(today);
    [mon - 7, mon - 14].filter((m) => m >= today - 14).forEach((m) => {
      const rows = computeWeek(byDay, m, m + 6);
      const i = rows.findIndex((r) => r.key === me);
      if (i >= 0 && (!t.bestWeek || i + 1 < t.bestWeek)) { t.bestWeek = i + 1; t.bestWeekMon = m; }
    });
    t.fullDays = t.fullDays.slice(-60);
    t.checked = today;
  }
  const fresh = award(t);
  writeT(t);
  if (fresh.length) window.dispatchEvent(new CustomEvent("spindeck:trophies", { detail: { fresh } }));
  return t;
}

const tell = () => window.dispatchEvent(new CustomEvent("spindeck:trophies", { detail: {} }));

export function renderCabinet(mount) {
  if (!mount) return;
  let open = false;
  try { open = localStorage.getItem(OPEN_KEY) === "1"; } catch {}
  if (location.hash === "#dailyTrophies") open = true;

  function draw() {
    const t = readT(), s = statsOf(t), mine = currentPal(t);
    const got = PALS.filter((p) => t.got[p.id]).length;
    const next = PALS.find((p) => !t.got[p.id]);
    mount.innerHTML = "";
    const det = el("details", "tr-cab");
    det.open = open;
    det.addEventListener("toggle", () => { open = det.open; try { localStorage.setItem(OPEN_KEY, open ? "1" : "0"); } catch {} });
    const sum = el("summary", "tr-sum");
    sum.innerHTML = `<span class="tr-sum-top"><span class="tr-ttl">🏆 Trophies &amp; pals</span><b class="tr-count">${got}/${PALS.length}</b><span class="tr-caret" aria-hidden="true">▾</span></span>
      <span class="tr-minis" aria-hidden="true">${PALS.map((p) => `<span class="tr-mini${t.got[p.id] ? "" : " locked"}${p.id === mine ? " mine" : ""}">${palSvg(p.id)}</span>`).join("")}</span>
      <span class="tr-next">${next ? `Next: <b>${escapeHtml(next.name)}</b>. ${escapeHtml(next.req)}.` : "Every pal unlocked. You're a legend! 🐋"}</span>`;
    det.appendChild(sum);

    const body = el("div", "tr-body");
    body.appendChild(el("p", "tr-intro", "Each trophy hatches a pal. Your pal lives in the corner of every page (tap it for today's progress), and you can make it your mouse cursor too. Board placings count once a day's board closes at midnight UK time."));
    const grid = el("div", "tr-grid");
    PALS.forEach((p) => {
      const has = !!t.got[p.id];
      const [have, need, txt] = p.prog(s);
      const card = el("div", "tr-card" + (has ? " has" : " locked") + (p.id === mine ? " mine" : ""));
      card.style.setProperty("--metal", METAL_COLOR[p.metal]);
      card.innerHTML = `<div class="tr-fig">${palSvg(p.id)}</div>
        <span class="tr-metal">${p.metal}</span>
        <p class="tr-name">${escapeHtml(p.name)}</p>
        <p class="tr-req">${escapeHtml(p.req)}</p>
        ${has ? `<p class="tr-prog got">✓ Unlocked ${fmtDay(t.got[p.id])}</p>` : `<div class="tr-bar"><span style="width:${Math.round(100 * have / need)}%"></span></div>${txt ? `<p class="tr-prog">${escapeHtml(txt)}</p>` : ""}`}`;
      if (has) {
        const pick = el("button", "btn ghost tr-pick" + (p.id === mine ? " is-mine" : ""), p.id === mine ? "✓ Your pal" : "Make my pal");
        pick.type = "button";
        pick.addEventListener("click", () => { const tt = readT(); tt.pal = p.id; tt.palOn = true; writeT(tt); tell(); draw(); });
        card.appendChild(pick);
      }
      grid.appendChild(card);
    });
    body.appendChild(grid);

    const opts = el("div", "tr-opts");
    const opt = (key, label, disabled) => {
      const lab = el("label", "tr-opt" + (disabled ? " off" : ""));
      lab.innerHTML = `<input type="checkbox"${t[key] ? " checked" : ""}${disabled ? " disabled" : ""}/> <span>${label}</span>`;
      lab.querySelector("input").addEventListener("change", (e) => { const tt = readT(); tt[key] = e.target.checked; if (key === "palOn" && e.target.checked) tt.eggHidden = false; writeT(tt); tell(); });
      return lab;
    };
    opts.append(opt("palOn", "Show my pal in the corner of every page"), opt("cursor", "Use my pal as my mouse cursor (on a computer)", !mine));
    body.appendChild(opts);
    const facts = [];
    if (s.days) facts.push(`${s.days} ${s.days === 1 ? "day" : "days"} played`);
    if (s.streak > 1) facts.push(`best run ${s.streak} days`);
    if (t.bestRank) facts.push(`best daily finish #${t.bestRank}`);
    if (t.bestWeek) facts.push(`best week #${t.bestWeek}`);
    if (facts.length) body.appendChild(el("p", "tr-facts muted", "Your record: " + facts.join(" · ") + "."));
    det.appendChild(body);
    mount.appendChild(det);
  }
  draw();
  window.addEventListener("spindeck:trophies", draw);
  document.addEventListener("spindeck:daily-done", () => setTimeout(draw, 60));
  checkBoards().then(draw).catch(() => {});
  if (location.hash === "#dailyTrophies") setTimeout(() => mount.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
}
