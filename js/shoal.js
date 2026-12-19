// shoal.js — Shoal: the maths hivemind game. Five quick prompts a day ("Pick a
// number from 1 to 10", "Name a 3D shape"…) where the MOST COMMON answer wins —
// the opposite of Deep Dive. Each answer scores up to 100: 100 for matching the
// crowd's favourite, less the further your answer is from it. Until enough
// people have played, our starting guess at the crowd fills in (shoal-data.js).
// Answers post with the score so everyone can see what the shoal said.
import { el, escapeHtml } from "./quizkit.js?v=20261215d";
import { getState, save } from "./storage.js?v=20261215d";
import * as sound from "./sound.js?v=20261215d";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261215d";
import { renderDailyStrip, markDailyDone, dayNumber } from "./dailies.js?v=20261215d";
import { enabled as supaEnabled, puzzleDayPicks, myDeviceId } from "./supa.js?v=20261215d";
import { PROMPT_BY_ID, PER_DAY, promptsForDay, randomPrompts, matchAnswer, labelOf, pointsFor, blendedCounts } from "./shoal-data.js?v=20261215d";

const GAME = "shoal";
const fishFor = (pts) => (pts >= 80 ? "🐟" : pts >= 40 ? "🐠" : pts >= 10 ? "🦐" : "🫧");

// Real answer counts per prompt from today's posted rows (optionally leaving out
// this device). Returns { players, maps: [Map(id -> count)] }.
function crowdFrom(rows, skip) {
  const others = skip ? rows.filter((r) => String(r.device_id || "") !== skip) : rows;
  const maps = Array.from({ length: PER_DAY }, () => new Map());
  others.forEach((r) => String(r.picks || "").split(",").forEach((v, i) => {
    const id = parseInt(v, 10);
    if (i < PER_DAY && Number.isFinite(id)) maps[i].set(id, (maps[i].get(id) || 0) + 1);
  }));
  return { players: others.length, maps };
}

export function initShoal(root) {
  const panel = root.querySelector(".shoal-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };
  const cfg = () => { const s = getState(); if (!s.shoal) s.shoal = { streak: 0, last: 0 }; return s.shoal; };
  const savedDaily = () => { const d = cfg().daily; return d && d.day === dayNumber() ? d : null; };
  let g = null;

  function persist() {
    if (!g || g.mode !== "daily") return;
    cfg().daily = { day: g.day, ids: g.ids.slice(), pts: g.pts.slice(), over: g.over, score: g.score, secs: g.secs, startedAt: g.startedAt, crowdN: g.crowdN || 0 };
    save();
  }

  /* ================= LOBBY ================= */
  function renderLobby() {
    panel.innerHTML = ""; g = null;
    const card = el("div", "sh-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Daily puzzle · the maths hivemind game"));
    card.appendChild(el("h2", "dojo-title", "Shoal"));
    const strip = el("div", "dl-strip-mount"); card.appendChild(strip); renderDailyStrip(strip, GAME);
    card.appendChild(el("p", "dojo-lede", `Five quick maths prompts, and <b>the most common answer wins</b>. Don't be clever: say what you think everyone else will say. Match the shoal's favourite answer for 100 points; the less popular your answer, the fewer points it earns. Then see what everybody said.`));
    const sd = savedDaily();
    const btns = el("div", "mg-lobby-btns");
    const go = el("button", "btn primary dojo-begin", sd && sd.over ? "See today's result" : sd ? "Carry on with today's shoal" : "Swim with today's shoal");
    go.addEventListener("click", startDaily);
    const prac = el("button", "btn ghost", "Practice (5 random prompts)");
    prac.addEventListener("click", startPractice);
    btns.append(go, prac);
    card.appendChild(btns);
    if (sd && sd.over) card.appendChild(el("p", "dojo-hint", `✓ Today's shoal is done: ${sd.score}/${PER_DAY * 100}. New prompts at midnight (UK time).`));
    const cs = cfg(); if (cs.streak > 0) card.appendChild(el("p", "dojo-hint", `Daily streak: ${cs.streak} ${cs.streak === 1 ? "day" : "days"}.`));
    card.appendChild(el("p", "dojo-hint", `Prefer rare answers? <a href="/deep-dive/">Deep Dive</a> is the opposite: the rarer the answer, the deeper you go.`));
    const lb = el("div", "sh-board-lb"); card.appendChild(lb);
    renderPuzzleBoard(lb, { game: GAME, day: dayNumber(), preview: true });
    panel.appendChild(card);
  }

  /* ================= GAME ================= */
  function startDaily() {
    const day = dayNumber();
    g = { mode: "daily", day, prompts: promptsForDay(day), ids: [], pts: [], over: false, score: 0, secs: 0, startedAt: Date.now() };
    const sd = savedDaily();
    if (sd) Object.assign(g, { ids: sd.ids.slice(), pts: (sd.pts || []).slice(), over: !!sd.over, score: sd.score || 0, secs: sd.secs || 0, startedAt: sd.startedAt || g.startedAt, crowdN: sd.crowdN || 0 });
    else persist();
    if (g.over) renderResults(); else renderPrompt();
  }
  function startPractice() {
    g = { mode: "practice", day: 0, prompts: randomPrompts(), ids: [], pts: [], over: false, score: 0, secs: 0, startedAt: Date.now() };
    renderPrompt();
  }

  function shell(inner) {
    panel.innerHTML = "";
    const wrap = el("div", "sh-game");
    wrap.innerHTML = `
      <div class="dojo-toprow">
        <span class="dojo-set">${g.mode === "daily" ? `Shoal #${g.day}` : "Shoal practice"}</span>
        <span class="dojo-topbtns"><button class="btn ghost" data-sh="menu">Menu</button></span>
      </div>${inner}`;
    panel.appendChild(wrap);
    wrap.querySelector('[data-sh="menu"]').addEventListener("click", renderLobby);
    return wrap;
  }

  function renderPrompt() {
    const i = g.ids.length;
    if (i >= PER_DAY) { finish(); return; }
    const p = g.prompts[i];
    const dots = g.prompts.map((_, k) => `<span class="sh-dot${k < i ? " done" : k === i ? " on" : ""}">${k < i ? "🐟" : k + 1}</span>`).join("");
    const wrap = shell(`
      <div class="sh-dots" aria-label="Prompt ${i + 1} of ${PER_DAY}">${dots}</div>
      <p class="sh-kicker">Most common answer wins</p>
      <h3 class="sh-q">${escapeHtml(p.q)}</h3>
      <form class="sh-form" autocomplete="off">
        <input class="dojo-input sh-in" ${p.kind === "num" ? 'inputmode="numeric" pattern="[0-9]*"' : ""} maxlength="40" aria-label="Your answer" placeholder="${p.kind === "num" ? "A number" : "Your answer"}" />
        <button class="btn primary sh-go" type="submit">Lock in</button>
      </form>
      <p class="sh-err" aria-live="polite"></p>
      <p class="muted sh-tip">${i === 0 ? "Think about what most people would say first. One answer per prompt." : "&nbsp;"}</p>`);
    const input = wrap.querySelector(".sh-in"), err = wrap.querySelector(".sh-err");
    setTimeout(() => { try { input.focus({ preventScroll: true }); } catch {} }, 30);
    wrap.querySelector(".sh-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const r = matchAnswer(p, input.value);
      if (r.error) { err.textContent = r.error; fx(sound.buzz); input.select(); return; }
      g.ids.push(r.id); fx(sound.beep);
      persist();
      renderPrompt();
    });
  }

  async function finish() {
    shell(`<p class="sh-counting">🐟🐟🐟 Counting the shoal…</p>`);
    g.secs = Math.round((Date.now() - g.startedAt) / 1000);
    let crowd = { players: 0, maps: [] };
    if (g.mode === "daily" && supaEnabled) {
      try { crowd = crowdFrom(await puzzleDayPicks({ game: GAME, day: g.day }), myDeviceId()); } catch {}
    }
    g.pts = g.prompts.map((p, i) => pointsFor(p, g.ids[i], crowd.maps[i]));
    g.score = g.pts.reduce((a, b) => a + b, 0);
    g.crowdN = crowd.players;
    g.over = true;
    if (g.mode === "daily") {
      const cs = cfg();
      if (cs.last !== g.day) { cs.streak = cs.last === g.day - 1 ? (cs.streak || 0) + 1 : 1; cs.last = g.day; }
      persist();
    }
    fx(g.score >= 400 ? sound.fanfare : sound.beep);
    renderResults();
  }

  function shareText() {
    const title = g.mode === "daily" ? `Shoal #${g.day}` : "Shoal (practice)";
    return `${title} · ${g.score}/${PER_DAY * 100}\n${g.pts.map(fishFor).join("")}\nspindecks.app/maths-hivemind`;
  }

  function renderResults() {
    const wrap = shell(`
      <p class="conn-res-score">${g.score} / ${PER_DAY * 100}</p>
      <p class="sh-fish">${g.pts.map(fishFor).join(" ")}</p>
      <p class="muted sh-sub">${g.score >= 400 ? "You think like the shoal." : g.score >= 250 ? "Mostly with the shoal." : "A bit of a lone fish today."} 🐟 with the crowd · 🐠 close · 🦐 drifting · 🫧 on your own</p>
      <div class="sh-cards"></div>
      <div class="conn-res-btns sh-btns"></div>
      <div class="sh-after"></div>`);
    const cards = wrap.querySelector(".sh-cards");
    const drawCards = (crowd) => {
      cards.innerHTML = "";
      g.prompts.forEach((p, i) => {
        const id = g.ids[i];
        const c = el("div", "sh-card");
        c.appendChild(el("p", "sh-card-q", escapeHtml(p.q)));
        c.appendChild(el("p", "sh-card-me", `You said <b>${escapeHtml(labelOf(p, id))}</b> <span class="sh-pts">${fishFor(g.pts[i])} ${g.pts[i]} pts</span>`));
        // What the shoal said: real answers (including yours) once anyone else has played,
        // otherwise our starting guess.
        const real = crowd && crowd.players > 0;
        let rows;
        if (real) {
          const m = new Map(crowd.maps[i]);
          let n = 0; m.forEach((v) => { n += v; });
          rows = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => [k, Math.round(100 * v / Math.max(1, n))]);
        } else {
          const m = blendedCounts(p, null); let n = 0; m.forEach((v) => { n += v; });
          rows = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => [k, Math.round(100 * v / n)]);
        }
        const bars = rows.map(([k, pc]) => `<div class="sh-bar${k === id ? " me" : ""}"><span class="sh-bar-l">${escapeHtml(labelOf(p, k))}</span><span class="sh-bar-t"><span style="width:${Math.max(3, pc)}%"></span></span><span class="sh-bar-p">${pc}%</span></div>`).join("");
        c.appendChild(el("div", "sh-bars", `<p class="sh-bars-ttl">${real ? `What the shoal said (${crowd.players} player${crowd.players === 1 ? "" : "s"})` : "Our guess at the shoal"}</p>${bars}`));
        cards.appendChild(c);
      });
    };
    drawCards(null);

    const btns = wrap.querySelector(".sh-btns");
    const share = el("button", "btn primary", "Share result");
    share.addEventListener("click", async () => {
      const text = shareText();
      try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(text); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const again = el("button", "btn ghost", "Practice (5 random prompts)");
    again.addEventListener("click", startPractice);
    btns.append(share, again);

    const after = wrap.querySelector(".sh-after");
    if (g.mode !== "daily") { after.appendChild(el("p", "muted sh-note", "Practice is scored on our guess at the crowd. Today's shoal uses real players' answers.")); return; }
    if (!g.crowdN) after.appendChild(el("p", "muted sh-note", "🐣 You're one of the first in today's shoal, so your score used our guess at the crowd. Come back later to see what everyone said."));
    markDailyDone(GAME, g.score, `${g.score}/${PER_DAY * 100}`);
    const strip = el("div", "dl-strip-mount"); after.appendChild(strip); renderDailyStrip(strip, GAME);
    const lb = el("div", "sh-board-lb"); after.appendChild(lb);
    let loaded = false;
    renderPuzzleBoard(lb, {
      game: GAME, day: g.day, score: g.score, secs: g.secs, moves: 0, picks: g.ids.join(","),
      onPosted: async () => {
        if (loaded) return; loaded = true;
        const rows = await puzzleDayPicks({ game: GAME, day: g.day });
        const crowd = crowdFrom(rows, null);
        if (crowd.players > 1) drawCards(crowd);
      },
    });
  }

  renderLobby();
}
