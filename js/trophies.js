// trophies.js — the trophy cabinet on /daily/ and the once-a-day check of the
// closed Daily Champion boards. A placing counts once that day's board has
// closed (midnight UK time); the check reads the last two weeks of boards, so
// recent results count straight away. Rules and art live in pals.js.
import { el, escapeHtml } from "./quizkit.js?v=20261230a";
import { PALS, EGG_PALS, TIERS, METAL_COLOR, T_VERSION, readT, writeT, award, statsOf, currentPal, nextTrophy, palImg, palMini, dayNum } from "./pals.js?v=20261230a";
import { DAILIES, dailyDone, computeCombo, computeWeek, weekStartDay } from "./dailies.js?v=20261230a";
import { saveOffer } from "./account.js?v=20261230a";
import { enabled as supaEnabled, dailyComboRowsRange, myDeviceId } from "./supa.js?v=20261230a";

const fmtDay = (d) => new Date(Date.UTC(2026, 0, 1) + (d - 1) * 86400000).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const OPEN_KEY = "spindeck.trophyCabOpen";
const BOARDS_FROM = 350;   // the first day of the Daily Champion boards (16 Dec 2026)

// Fold today's ticks and the closed boards into the trophy record, award what's
// new, and tell the page (pal.js announces it). Safe to call often.
export async function checkBoards({ force = false } = {}) {
  const t = readT(), today = dayNum();
  t.total = DAILIES.length;
  const done = dailyDone(), n = DAILIES.filter((d) => done[d.id]).length;
  if (n || done["lobster-pots"]) { t.days.push(today); t.counts[today] = Math.max(t.counts[today] || 0, n); }
  if (supaEnabled && (force || t.checked !== today || t.v !== T_VERSION)) {
    // the last two weeks, or back to the last check if that was longer ago (up to 60 days)
    // (from a Monday, so every closed weekly league in range is whole)
    const from = weekStartDay(Math.max(BOARDS_FROM, Math.min(today - 14, Math.max(today - 60, (t.checked || today) - 8))));
    const byDay = await dailyComboRowsRange(from, today - 1);
    const me = "d:" + myDeviceId();
    for (let d = from; d < today; d++) {
      const day = byDay && byDay[d];
      if (!day) continue;
      const rows = computeCombo(day);
      const i = rows.findIndex((r) => r.key === me);
      if (i < 0) continue;
      const r = rows[i];
      t.days.push(d);
      t.counts[d] = Math.max(t.counts[d] || 0, r.played);
      // the dailies that ran that day (the line-up has grown over time)
      const games = new Set(day.puzzles.map((x) => x.game));
      if (day.dives.length) games.add("deep-dive");
      // a top score: the best of anyone in that daily that day (100 Champion points)
      const wins = Object.values(r.games || {}).filter((pts) => pts >= 100).length;
      t.board[d] = [i + 1, r.played, wins, games.size, rows.length];
      if (games.size >= 8 && r.played >= games.size && !t.fullDays.includes(d)) t.fullDays.push(d);
      if (!t.bestRank || i + 1 < t.bestRank) { t.bestRank = i + 1; t.bestRankDay = d; }
    }
    // weekly leagues that have closed and sit wholly inside the days read
    const mon = weekStartDay(today);
    for (let m = mon - 7; m >= from; m -= 7) {
      const rows = computeWeek(byDay, m, m + 6);
      const i = rows.findIndex((x) => x.key === me);
      if (i >= 0) { t.weeks[m] = i + 1; if (!t.bestWeek || i + 1 < t.bestWeek) { t.bestWeek = i + 1; t.bestWeekMon = m; } }
    }
    t.checked = today;
    t.v = T_VERSION;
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
    const next = nextTrophy(t);
    mount.innerHTML = "";
    const det = el("details", "tr-cab");
    det.open = open;
    det.addEventListener("toggle", () => { open = det.open; try { localStorage.setItem(OPEN_KEY, open ? "1" : "0"); } catch {} });
    const sum = el("summary", "tr-sum");
    sum.innerHTML = `<span class="tr-sum-top"><span class="tr-ttl">🏆 Trophies &amp; pals</span><b class="tr-count">${got}/${PALS.length}</b><span class="tr-caret" aria-hidden="true">▾</span></span>
      <span class="tr-minis" aria-hidden="true">${PALS.map((p) => `<span class="tr-mini${t.got[p.id] ? "" : " locked"}${p.id === mine ? " mine" : ""}" style="--metal:${METAL_COLOR[p.metal]}">${palMini(p.id)}</span>`).join("")}</span>
      <span class="tr-next">${next ? `Next up: <b>${escapeHtml(next.name)}</b>. ${escapeHtml(next.req)}.${(() => { const tx = next.prog(s)[2]; return tx ? ` <span class="muted">${escapeHtml(tx)}.</span>` : ""; })()}` : "Every pal unlocked. You're a legend! 🦈"}</span>`;
    det.appendChild(sum);

    const body = el("div", "tr-body");
    body.appendChild(el("p", "tr-intro", "Play the dailies to hatch pals. Yours lives in the corner of every page and can be your skipper in Lobster Pots. Placings count once the day's board closes at midnight UK time."));
    TIERS.forEach((metal) => {
      const tier = PALS.filter((p) => p.metal === metal);
      const n = tier.filter((p) => t.got[p.id]).length;
      const sec = el("section", "tr-tier");
      sec.style.setProperty("--metal", METAL_COLOR[metal]);
      sec.appendChild(el("h4", "tr-tier-h", `<span class="pal-metal" style="--metal:${METAL_COLOR[metal]}">${metal}</span> <span class="tr-tier-n">${n}/${tier.length}</span>`));
      const grid = el("div", "tr-grid");
      tier.forEach((p) => {
        const has = !!t.got[p.id];
        const [have, need, txt] = p.prog(s);
        const card = el("div", "tr-card" + (has ? " has" : " locked") + (p.id === mine ? " mine" : "") + (next && p.id === next.id ? " next" : ""));
        card.style.setProperty("--metal", METAL_COLOR[p.metal]);
        card.innerHTML = `<div class="tr-fig">${palImg(p.id)}</div>
          <p class="tr-name">${escapeHtml(p.name)}</p>
          <p class="tr-req">${has && EGG_PALS.includes(p.id) && !p.test(s) ? "Hatched from an egg" : escapeHtml(p.req)}</p>
          ${has ? `<p class="tr-prog got">✓ Unlocked ${fmtDay(t.got[p.id])}</p>` : `<div class="tr-bar"><span style="width:${Math.round(100 * have / need)}%"></span></div>${txt ? `<p class="tr-prog">${escapeHtml(txt)}</p>` : ""}`}`;
        if (has) {
          const pick = el("button", "btn ghost tr-pick" + (p.id === mine ? " is-mine" : ""), p.id === mine ? "✓ Your pal" : "Make my pal");
          pick.type = "button";
          pick.addEventListener("click", () => { const tt = readT(); tt.pal = p.id; tt.palOn = true; writeT(tt); tell(); draw(); });
          card.appendChild(pick);
          if (p.id === mine) {          // and off they go: Lobster Pots reads this (Mate in the game)
            const sail = el("a", "tr-sail", `⛵ Take ${escapeHtml(p.name.split(" ")[0])} sailing`);
            sail.href = "/lobster-pots/play/";
            sail.addEventListener("click", () => { try { localStorage.setItem("spindeck.lobsterPal", p.id); } catch {} });
            card.appendChild(sail);
          }
        }
        grid.appendChild(card);
      });
      sec.appendChild(grid);
      body.appendChild(sec);
    });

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
    if (s.fullSets) facts.push(`${s.fullSets} full ${s.fullSets === 1 ? "day" : "days"}`);
    if (s.gameWins) facts.push(`${s.gameWins} top ${s.gameWins === 1 ? "score" : "scores"}`);
    if (s.bestRank < Infinity) facts.push(`best daily finish #${s.bestRank}`);
    if (s.champDays) facts.push(`Daily Champion ${s.champDays}×`);
    if (s.bestWeek < Infinity) facts.push(`best week #${s.bestWeek}`);
    if (s.weekWins) facts.push(`${s.weekWins} ${s.weekWins === 1 ? "week" : "weeks"} won`);
    if (facts.length) body.appendChild(el("p", "tr-facts muted", "Your record: " + facts.join(" · ") + "."));
    det.appendChild(body);
    mount.appendChild(det);
    const offer = got && s.days > 1 && saveOffer(`Keep your ${got === 1 ? "pal" : got + " pals"} and streaks on any device`);
    if (offer) mount.appendChild(offer);
  }
  draw();
  window.addEventListener("spindeck:trophies", draw);
  document.addEventListener("spindeck:daily-done", () => setTimeout(draw, 60));
  checkBoards().then(draw).catch(() => {});
  if (location.hash === "#dailyTrophies") setTimeout(() => mount.scrollIntoView({ behavior: "smooth", block: "start" }), 300);
}
