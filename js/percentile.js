// percentile.js — Percentile: the daily maths ladder. Eleven questions, each
// harder than the last, from one about 90% of people get right up to the 1%
// question. One wrong answer (or running out of time) and you're out. After each
// answer you see what share of today's players got it right (from the results
// posted with each score), and the results show the whole ladder. Questions:
// percentile-data.js.
import { el, escapeHtml } from "./quizkit.js?v=20261224d";
import { getState, save } from "./storage.js?v=20261224d";
import * as sound from "./sound.js?v=20261224d";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261224d";
import { renderDailyStrip, renderNextUp, markDailyDone, dayNumber, lobbyHero, howToPlay } from "./dailies.js?v=20261224d";
import { enabled as supaEnabled, puzzleDayPicks, myDeviceId } from "./supa.js?v=20261224d";
import { RUNGS, SECS, ladderForDay, randomLadder, isRight } from "./percentile-data.js?v=20261224d";
import { track, shareLink } from "./track.js?v=20261224d";

const GAME = "percentile";
const N = RUNGS.length;
// 100 points a question cleared, plus a speed bonus of up to 99 (a third of a
// point for every second left over), so clearing one more question always wins.
const bonusOf = (secsLeft) => Math.min(99, Math.round(secsLeft / 3));
const clubOf = (cleared) => (cleared >= N ? "1%" : cleared > 0 ? RUNGS[cleared - 1] + "%" : null);

// Today's real results so far, leaving out this device: per question, how many
// players reached it and how many got it right. picks = "1,1,1,0" (1 = right).
function statsFrom(rows, me) {
  const reached = Array(N).fill(0), right = Array(N).fill(0);
  let players = 0;
  rows.forEach((r) => {
    if (String(r.device_id || "") === me) return;
    const res = String(r.picks || "").split(",").filter((x) => x === "0" || x === "1");
    if (!res.length) return;
    players++;
    res.slice(0, N).forEach((x, i) => { reached[i]++; if (x === "1") right[i]++; });
  });
  return { players, reached, right };
}
const realPct = (st, i) => (st && st.reached[i] >= 3 ? Math.round(100 * st.right[i] / st.reached[i]) : null);

export function initPercentile(root) {
  const panel = root.querySelector(".percentile-panel");
  if (!panel) return;
  const fx = (fn) => { if (getState().soundOn !== false) try { fn(); } catch { /* no audio */ } };
  const cfg = () => { const s = getState(); if (!s.percentile || typeof s.percentile !== "object") s.percentile = { streak: 0, last: 0, best: 0 }; return s.percentile; };
  const savedDaily = () => { const d = cfg().daily; return d && d.day === dayNumber() ? d : null; };

  let g = null, timer = null, stats = null;
  const stopTimer = () => { if (timer) { clearInterval(timer); timer = null; } };

  function persist() {
    if (!g || g.mode !== "daily") return;
    cfg().daily = { day: g.day, results: g.results.slice(), secsLeft: g.secsLeft, over: g.over, pending: g.pending, startedAt: g.startedAt, secs: g.secs, score: g.score };
    save();
  }
  const loadStats = (day) => (supaEnabled ? puzzleDayPicks({ game: GAME, day }).then((rows) => { stats = statsFrom(rows, myDeviceId()); return stats; }).catch(() => null) : Promise.resolve(null));

  function ladderHtml(results, current) {
    return `<ol class="pc-ladder" aria-label="The ladder">${RUNGS.map((pc, i) => {
      const r = results[i];
      const cls = r === 1 ? " ok" : r === 0 ? " out" : i === current ? " cur" : "";
      return `<li class="pc-rung${cls}"><span>${pc}%</span></li>`;
    }).reverse().join("")}</ol>`;
  }

  /* ================= LOBBY ================= */
  function renderLobby() {
    stopTimer();
    panel.innerHTML = "";
    g = null;
    const sd = savedDaily();
    const card = el("div", "pc-lobby");
    card.appendChild(lobbyHero("ladder"));
    card.appendChild(el("p", "dojo-eyebrow", "Daily maths ladder"));
    card.appendChild(el("h2", "dojo-title", 'Percentile <span class="dojo-title-sub">(maths 1% Club)</span>'));
    card.appendChild(el("p", "dojo-lede", "Eleven questions, from one that <b>90%</b> of people get right up to the <b>1%</b> question. One wrong answer and you're out."));
    if (sd && sd.over) {
      const c = sd.results.filter((x) => x === 1).length, club = clubOf(c);
      card.appendChild(el("p", "dojo-flash", `✓ Today's ladder is done: ${c}/${N}${club ? `, in the ${club} club` : ""} · ${sd.score} pts. A new ladder comes at midnight UK time.`));
    }
    const btns = el("div", "pc-lobby-btns");
    const go = el("button", "btn primary dojo-begin", sd && sd.over ? "See today's result" : sd ? "Carry on with today's ladder" : "Start today's ladder");
    go.addEventListener("click", () => startDaily());
    const prac = el("button", "btn ghost", "Random practice ladder");
    prac.addEventListener("click", () => startPractice());
    btns.append(go, prac);
    card.appendChild(btns);
    const strip = el("div", "dl-strip-mount"); card.appendChild(strip); renderDailyStrip(strip, GAME);
    // Started or finished today: the rungs you've climbed.
    if (sd) { const wrap = el("div", "pc-lobby-row"); wrap.innerHTML = ladderHtml(sd.results, -1); card.appendChild(wrap); }
    card.appendChild(howToPlay([
      "30 seconds a question, rising to 60 for the 1% question. Run out of time and you're out.",
      "Type a number (or tap an option) and lock it in. No second tries.",
      "100 points for every question you clear, plus a speed bonus.",
      "Afterwards, see what share of today's players got each question right.",
    ]));
    // Yesterday's 1% question, answer folded away: something to come back for.
    try {
      const yq = ladderForDay(dayNumber() - 1)[N - 1];
      const y = el("details", "pc-yest");
      y.innerHTML = `<summary><span class="pc-yest-ttl">Yesterday's 1% question</span> <span class="pc-yest-q">${escapeHtml(yq.text)}</span></summary>`
        + `<p class="pc-yest-a">Answer: <b>${escapeHtml(String(yq.say ?? yq.answer))}</b>. ${escapeHtml(yq.explain)}</p>`;
      card.appendChild(y);
    } catch { /* no ladder for that day */ }
    panel.appendChild(card);
  }

  function newGame(mode) {
    const day = dayNumber();
    return { mode, day, qs: mode === "daily" ? ladderForDay(day) : randomLadder(), i: 0, results: [], secsLeft: 0, over: false, pending: null, startedAt: Date.now(), secs: 0, score: 0 };
  }
  function startDaily() {
    const sd = savedDaily();
    g = newGame("daily");
    loadStats(g.day);
    if (sd) {
      g.results = sd.results.slice(); g.secsLeft = sd.secsLeft || 0; g.startedAt = sd.startedAt || g.startedAt; g.secs = sd.secs || 0; g.score = sd.score || 0; g.over = !!sd.over;
      g.i = g.results.length;
      if (!g.over && (g.results.includes(0) || g.results.length >= N)) settle();
      // Leaving in the middle of a question counts as running out of time.
      if (!g.over && sd.pending != null && sd.pending === g.results.length) { g.results.push(0); g.i = g.results.length; return finish("You left in the middle of a question, which counts as out of time."); }
      if (g.over) { renderResults(); return; }
    }
    renderQuestion();
  }
  function startPractice() { stats = null; g = newGame("practice"); renderQuestion(); }

  /* ================= QUESTION ================= */
  function renderQuestion() {
    stopTimer();
    if (g.i >= N) { finish(); return; }
    const q = g.qs[g.i], i = g.i, secs = SECS[i];
    g.pending = i; persist();
    panel.innerHTML = "";
    const card = el("div", "pc-game");
    const head = el("div", "pc-head");
    head.innerHTML = `<span class="pc-qno">${g.mode === "daily" ? `Percentile #${g.day}` : "Practice ladder"} · Question ${i + 1}/${N}</span><span class="pc-badge">The ${RUNGS[i]}% question</span>`;
    card.appendChild(head);
    const side = el("div", "pc-play");
    side.innerHTML = ladderHtml(g.results, i);
    const main = el("div", "pc-main");
    const bar = el("div", "pc-timer"); const fill = el("div", "pc-timer-fill"); bar.appendChild(fill); main.appendChild(bar);
    main.appendChild(el("p", "pc-q", escapeHtml(q.text)));
    const fb = el("div", "pc-fb"); fb.setAttribute("aria-live", "polite");
    let done = false;
    const lock = (raw) => {
      if (done) return; done = true; stopTimer();
      const ok = raw != null && isRight(q, raw);
      answer(ok, raw, fb, main);
    };
    if (q.options) {
      const opts = el("div", "pc-opts" + (q.options.length > 4 ? " many" : ""));
      q.options.forEach((o) => {
        const b = el("button", "btn ghost pc-opt", escapeHtml(o)); b.type = "button";
        b.addEventListener("click", () => { if (done) return; b.classList.add("picked"); opts.querySelectorAll("button").forEach((x) => { x.disabled = true; }); lock(o); });
        opts.appendChild(b);
      });
      main.appendChild(opts);
    } else {
      const form = el("form", "pc-form");
      form.innerHTML = `<input class="dojo-input pc-input" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="Your answer" placeholder="Your answer" /><button class="btn primary pc-lock" type="submit">Lock it in</button>`;
      const input = form.querySelector("input");
      form.addEventListener("submit", (e) => { e.preventDefault(); const v = input.value.trim(); if (!v) { input.focus(); return; } input.disabled = true; form.querySelector("button").disabled = true; lock(v); });
      main.appendChild(form);
      setTimeout(() => { try { input.focus({ preventScroll: true }); } catch { /* old browsers */ } }, 60);
    }
    main.appendChild(fb);
    side.appendChild(main);
    card.appendChild(side);
    panel.appendChild(card);
    const t0 = Date.now();
    g.qStart = t0;
    timer = setInterval(() => {
      const left = Math.max(0, secs * 1000 - (Date.now() - t0));
      fill.style.width = (left / (secs * 1000) * 100) + "%";
      fill.classList.toggle("low", left < 8000);
      if (left <= 0) { fx(sound.buzz); lock(null); }
    }, 100);
  }

  function answer(ok, raw, fb, main) {
    const i = g.i, q = g.qs[i];
    const left = Math.max(0, SECS[i] - (Date.now() - g.qStart) / 1000);
    g.results.push(ok ? 1 : 0);
    g.pending = null;
    if (ok) g.secsLeft += left;
    g.i++;
    persist();
    if (!ok || g.i >= N) settle();
    const pc = realPct(stats, i);
    const crowd = pc != null ? ` <span class="pc-real">${pc}% of today's players who got this far got it right.</span>` : "";
    if (ok) {
      fx(sound.beep);
      fb.className = "pc-fb good";
      fb.innerHTML = `<b>✓ Correct!</b> ${escapeHtml(q.explain)}${crowd}`;
      const nx = el("button", "btn primary pc-next", g.i >= N ? "💯 See your result" : `Next: the ${RUNGS[g.i]}% question →`);
      nx.type = "button";
      nx.addEventListener("click", () => (g.i >= N ? finish() : renderQuestion()));
      main.appendChild(nx);
      setTimeout(() => { try { nx.focus({ preventScroll: true }); } catch { /* old browsers */ } }, 30);
    } else {
      fx(sound.buzz);
      fb.className = "pc-fb bad";
      const yours = raw == null ? "Out of time!" : `<b>✗ Not quite.</b> You said ${escapeHtml(String(raw))}.`;
      fb.innerHTML = `${yours} The answer is <b>${escapeHtml(String(q.say ?? q.answer))}</b>. ${escapeHtml(q.explain)}${crowd}`;
      const nx = el("button", "btn primary pc-next", "See your result");
      nx.type = "button";
      nx.addEventListener("click", () => finish());
      main.appendChild(nx);
    }
  }

  /* ================= RESULTS ================= */
  // Lock the run in the moment it ends, so a reload can't carry on after a miss.
  function settle() {
    if (g.over) return;
    g.over = true; g.pending = null;
    const c = g.results.filter((x) => x === 1).length;
    g.secs = Math.round((Date.now() - g.startedAt) / 1000);
    g.score = c * 100 + bonusOf(g.secsLeft);
    if (g.mode === "daily") {
      const cs = cfg();
      if (cs.last !== g.day) { cs.streak = cs.last === g.day - 1 ? (cs.streak || 0) + 1 : 1; cs.last = g.day; }
      if (g.score > (cs.best || 0)) cs.best = g.score;
      persist();
    }
  }
  function finish(note) { stopTimer(); settle(); renderResults(note); }

  function shareText() {
    const c = g.results.filter((x) => x === 1).length, club = clubOf(c);
    const sq = RUNGS.map((_, i) => (g.results[i] === 1 ? "🟩" : g.results[i] === 0 ? "🟥" : "⬛")).join("");
    return `${g.mode === "daily" ? `Percentile #${g.day}` : "Percentile (practice)"} · ${c}/${N}${club ? ` · ${club} club` : ""}\n${sq}\n${shareLink("maths-1-percent-quiz")}`;
  }

  function renderResults(note) {
    stopTimer();
    panel.innerHTML = "";
    const c = g.results.filter((x) => x === 1).length, club = clubOf(c);
    const wrap = el("div", "pc-results");
    wrap.appendChild(el("p", "dd-count", g.mode === "daily" ? `Percentile #${g.day}` : "Practice ladder"));
    wrap.appendChild(el("p", "pc-club", c >= N ? "💯 You're in the 1%!" : club ? `You're in the <b>${club}</b> club` : "Out on the first rung"));
    wrap.appendChild(el("p", "pc-sub", `${c}/${N} questions · <b>${g.score}</b> pts${c ? ` (${c * 100} + ${g.score - c * 100} speed bonus)` : ""}`));
    if (note) wrap.appendChild(el("p", "muted pc-note", escapeHtml(note)));
    if (g.mode === "daily" && cfg().streak > 1) wrap.appendChild(el("p", "dd-streakline", `🔥 ${cfg().streak}-day streak`));

    if (g.mode === "daily") {
      markDailyDone(GAME, g.score, `${c}/${N}`);
      const nx = el("div", "dl-teaser-mount"); wrap.appendChild(nx); renderNextUp(nx, GAME, { reminder: true });
    }

    const recap = el("div", "pc-recap");
    const paintRecap = () => {
      recap.innerHTML = "";
      RUNGS.forEach((pc, i) => {
        const r = g.results[i], q = g.qs[i];
        const real = realPct(stats, i);
        const row = el("details", "pc-row" + (r === 1 ? " ok" : r === 0 ? " out" : " unseen"));
        row.innerHTML = `<summary><span class="pc-row-pc">${pc}%</span><span class="pc-row-q">${escapeHtml(q.text)}</span><span class="pc-row-r">${r === 1 ? "✓" : r === 0 ? "✗" : "·"}</span>${real != null ? `<span class="pc-row-real" title="Today's players who reached it and got it right">${real}% today</span>` : ""}</summary><p class="pc-row-a">Answer: <b>${escapeHtml(String(q.say ?? q.answer))}</b>. ${escapeHtml(q.explain)}</p>`;
        recap.appendChild(row);
      });
    };
    paintRecap();
    wrap.appendChild(el("p", "pc-recap-ttl", "The whole ladder: tap a question for its answer"));
    wrap.appendChild(recap);

    const btns = el("div", "conn-res-btns");
    const share = el("button", g.mode === "daily" ? "btn" : "btn primary", "Share result");
    share.addEventListener("click", async () => {
      const text = shareText();
      track("share", { game: "percentile" }); try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(text); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const again = el("button", "btn ghost", "Random practice ladder");
    again.addEventListener("click", () => startPractice());
    const back = el("button", "btn ghost", "Back");
    back.addEventListener("click", () => renderLobby());
    btns.append(share, again, back);
    wrap.appendChild(btns);

    if (g.mode === "daily") {
      const lb = el("div", "pc-board"); wrap.appendChild(lb);
      renderPuzzleBoard(lb, { game: GAME, day: g.day, score: g.score, secs: g.secs, moves: c, picks: g.results.join(","), onPosted: () => loadStats(g.day).then(paintRecap) });
    } else {
      wrap.appendChild(el("p", "muted pc-note", "Practice ladders aren't posted. Play today's ladder to get on the board."));
    }
    panel.appendChild(wrap);
    fx(c >= 6 ? sound.fanfare : sound.beep);
  }

  // "Climb it" on another daily's results (/maths-1-percent-quiz/?go=1) opens on the first question.
  let go = false;
  try { const q = new URLSearchParams(location.search); if (q.has("go")) { go = true; q.delete("go"); history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash); } } catch { /* no history */ }
  if (go) startDaily(); else renderLobby();
}
