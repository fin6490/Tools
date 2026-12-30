// percentile.js — Percentile: the daily maths ladder. Eleven questions, each
// harder than the last, from one about 90% of people get right up to the 1%
// question. The first wrong answer (or running out of time) costs 50 points and
// the second puts you out; you can also pass on one question. After each answer you see what share of today's players
// got it right (from the results posted with each score), and the results show the
// whole ladder. Once you're out you can play the rest for fun.
// Questions: percentile-data.js and percentile-puzzles.js.
import { el, escapeHtml } from "./quizkit.js?v=20261230a";
import { getState, save } from "./storage.js?v=20261230a";
import * as sound from "./sound.js?v=20261230a";
import { seaMat, mood, creature } from "./playmat.js?v=20261230a";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261230a";
import { renderNextUp, markDailyDone, dayNumber, lobbyHero } from "./dailies.js?v=20261230a";
import { lobbyStatus, lobbyNext, lobbyLinks, howLink } from "./lobby.js?v=20261230a";
import { enabled as supaEnabled, puzzleDayPicks, myDeviceId } from "./supa.js?v=20261230a";
import { RUNGS, SECS, CHANCE, FIRST_KEY, optsClass, ladderForDay, randomLadder, isRight } from "./percentile-data.js?v=20261230a";
import { track, shareLink } from "./track.js?v=20261230a";

const GAME = "percentile";
const N = RUNGS.length;
// 100 points a question cleared, plus a speed bonus of up to 99 (a third of a
// point for every second left over), so clearing one more question always wins.
const bonusOf = (secsLeft) => Math.min(99, Math.round(secsLeft / 3));
// Your first miss costs this much but you climb on. The second one ends it.
const MISS = 50;
const missesOf = (results) => results.filter((x) => x === WRONG).length;
// How each question went: 1 right, 0 wrong or out of time, 2 passed.
const RIGHT = 1, WRONG = 0, PASS = 2;
const clearedOf = (results) => results.filter((x) => x === RIGHT).length;
// Your club is the hardest question you got right.
const clubOf = (results) => { const i = results.lastIndexOf(RIGHT); return i < 0 ? null : RUNGS[i] + "%"; };
const figHtml = (q) => (q.svg ? `<div class="pc-fig">${q.svg}</div>` : "");

// Today's real results so far, leaving out this device: per question, how many
// players answered it and how many got it right. picks = "1,1,2,0" (as above).
function statsFrom(rows, me) {
  const reached = Array(N).fill(0), right = Array(N).fill(0);
  let players = 0;
  rows.forEach((r) => {
    if (String(r.device_id || "") === me) return;
    const res = String(r.picks || "").split(",").filter((x) => /^[012]$/.test(x));
    if (!res.length) return;
    players++;
    res.slice(0, N).forEach((x, i) => { if (x === "2") return; reached[i]++; if (x === "1") right[i]++; });
  });
  return { players, reached, right };
}
const realPct = (st, i) => (st && st.reached[i] >= 3 ? Math.round(100 * st.right[i] / st.reached[i]) : null);

export function initPercentile(root) {
  const panel = root.querySelector(".percentile-panel");
  if (!panel) return;
  const fx = (fn) => { mood(panel, fn); if (getState().soundOn !== false) try { fn(); } catch { /* no audio */ } };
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

  // Eleven steps, 90% up to 1%, with the crab on the one you're at.
  function ladderHtml(results, current, at = current) {
    return `<ol class="pc-ladder" aria-label="The ladder">${RUNGS.map((pc, i) => {
      const r = results[i];
      const cls = r === RIGHT ? " ok" : r === WRONG ? " out" : r === PASS ? " pass" : i === current ? " cur" : "";
      return `<li class="pc-rung${cls}" style="--n:${i}">${i === at ? creature("ladder", "pc-climber") : ""}<span>${pc}%</span></li>`;
    }).reverse().join("")}</ol>`;
  }

  /* ================= LOBBY ================= */
  function renderLobby() {
    stopTimer();
    panel.innerHTML = "";
    g = null;
    const sd = savedDaily(), done = !!(sd && sd.over);
    const card = el("div", "pc-lobby");
    card.appendChild(lobbyHero("ladder"));
    card.appendChild(el("h2", "dojo-title", 'Percentile <span class="dojo-title-sub">(maths 1% Club)</span>'));
    if (!done) card.appendChild(el("p", "dojo-lede", "Eleven questions, from <b>90%</b> easy to <b>1%</b> hard."));
    else { const club = clubOf(sd.results); card.appendChild(lobbyStatus({ done: club ? `Done today: the ${club} club` : "Done today" })); }
    const go = el("button", "btn primary dojo-begin", done ? "See today's result" : sd ? "Carry on" : "Start today's ladder");
    go.addEventListener("click", () => startDaily());
    card.appendChild(lobbyNext(go, GAME));
    card.appendChild(lobbyLinks([
      howLink([
      "30 seconds a question, rising to 60 for the 1% question. Running out of time counts as a miss.",
      dayNumber() >= CHANCE ? "Your first miss costs 50 points and you climb on. The second puts you out." : "One miss and you're out. From tomorrow, it takes two.",
      "You can pass on one question. It scores nothing, but you climb on.",
      "100 points for every question you clear, plus a speed bonus.",
      "Afterwards, see what share of today's players got each question right.",
    ]),
      { icon: "dice", label: "Practice", go: () => startPractice() },
    ]));
    // Started or finished today: the rungs you've climbed.
    if (sd) { const wrap = el("div", "pc-lobby-row"); wrap.innerHTML = ladderHtml(sd.results, -1); card.appendChild(wrap); }
    // Yesterday's 1% question, answer folded away: something to come back for, so
    // it's for people who've been before. A first visit is just the Start button.
    if (cfg().last || cfg().best || cfg().daily) try {
      const yq = ladderForDay(dayNumber() - 1)[N - 1];
      const y = el("details", "pc-yest");
      y.innerHTML = `<summary><span class="pc-yest-ttl">Yesterday's 1% question</span> <span class="pc-yest-q">${escapeHtml(yq.text)}</span></summary>${figHtml(yq)}${yq.pics ? `<div class="pc-fig is-small">${yq.pics[yq.answer]}</div>` : ""}`
        + `<p class="pc-yest-a">Answer: <b>${escapeHtml(String(yq.say ?? yq.answer))}</b>. ${escapeHtml(yq.explain)}</p>`;
      card.appendChild(y);
    } catch { /* no ladder for that day */ }
    panel.appendChild(card);
  }

  function newGame(mode) {
    const day = dayNumber();
    // The second chance starts on a new day, so nobody gets one halfway through a day.
    return { mode, day, pass: true, lives: mode !== "daily" || day >= CHANCE ? 2 : 1, qs: mode === "daily" ? ladderForDay(day) : randomLadder(), i: 0, results: [], secsLeft: 0, over: false, pending: null, startedAt: Date.now(), secs: 0, score: 0 };
  }
  function startDaily() {
    const sd = savedDaily();
    g = newGame("daily");
    loadStats(g.day);
    if (sd) {
      g.results = sd.results.slice(); g.secsLeft = sd.secsLeft || 0; g.startedAt = sd.startedAt || g.startedAt; g.secs = sd.secs || 0; g.score = sd.score || 0; g.over = !!sd.over;
      g.i = g.results.length;
      if (g.results.includes(PASS)) g.pass = false;
      const out = () => missesOf(g.results) >= g.lives || g.results.length >= N;
      if (!g.over && out()) settle();
      // Leaving in the middle of a question counts as running out of time.
      if (!g.over && sd.pending != null && sd.pending === g.results.length) {
        const left = "You left in the middle of a question, which counts as out of time.";
        g.results.push(WRONG); g.i = g.results.length;
        if (out()) return finish(left);
        return renderQuestion(left);
      }
      if (g.over) { renderResults(); return; }
    }
    renderQuestion("", sd ? "" : takeFirst(g.day));
  }
  // The first question's answer, if it was given on the results of the daily before
  // this one (js/dailies.js). Used once, and only on the day it was asked.
  function takeFirst(day) {
    try { const v = JSON.parse(sessionStorage.getItem(FIRST_KEY) || "null"); sessionStorage.removeItem(FIRST_KEY); return v && v.day === day && typeof v.a === "string" ? v.a.trim().slice(0, 60) : ""; } catch { return ""; }
  }
  function startPractice() { stats = null; g = newGame("practice"); renderQuestion(); }
  // Out, but curious: the questions you didn't reach, with nothing to lose. The day's result stays as it is.
  function playOn() {
    const d = g;
    g = { ...d, mode: "fun", from: d, results: d.results.slice(), first: d.results.length, i: d.results.length, over: false, pass: false };
    renderQuestion();
  }

  // Each new screen starts at its top: "Next" is at the bottom of the one before, and the clock is running.
  const toTop = (node) => { const y = node.getBoundingClientRect().top; if (y < 60 || y > window.innerHeight * 0.6) try { node.scrollIntoView({ block: "start" }); } catch { /* old browsers */ } };

  /* ================= QUESTION ================= */
  // Two hearts: a wrong answer takes one.
  function livesHtml() {
    if (g.mode === "fun" || g.lives < 2) return "";
    const left = g.lives - missesOf(g.results);
    return `<span class="pc-lives" role="img" aria-label="${left === 2 ? "One wrong answer won't put you out" : "The next wrong answer puts you out"}">♥<i${left < 2 ? ' class="gone"' : ""}>♥</i></span>`;
  }
  function renderQuestion(note, given = "") {
    stopTimer();
    if (g.i >= N) { finish(); return; }
    const q = g.qs[g.i], i = g.i, secs = SECS[i];
    g.pending = i; persist();
    panel.innerHTML = "";
    const card = el("div", "pc-game");
    const head = el("div", "pc-head");
    head.innerHTML = `<span class="pc-qno">${g.mode === "daily" ? `Percentile #${g.day}` : g.mode === "fun" ? "Just for fun" : "Practice ladder"} · Question ${i + 1}/${N}</span>${livesHtml()}<span class="pc-badge">The ${RUNGS[i]}% question</span>`;
    card.appendChild(head);
    if (note) card.appendChild(el("p", "muted pc-note", escapeHtml(note)));
    const side = el("div", "pc-play");
    side.innerHTML = ladderHtml(g.results, i);
    const main = el("div", "pc-main");
    const bar = el("div", "pc-timer"); const fill = el("div", "pc-timer-fill"); bar.appendChild(fill); main.appendChild(bar);
    main.appendChild(el("p", "pc-q", escapeHtml(q.text)));
    if (q.svg) main.appendChild(el("div", "pc-fig", q.svg));
    const fb = el("div", "pc-fb"); fb.setAttribute("aria-live", "polite");
    let done = false, give = null;   // give: answer with something they've already said
    let passBtn = null;
    const lock = (raw) => {
      if (done) return; done = true; stopTimer();
      if (passBtn) passBtn.remove();
      const ok = raw != null && isRight(q, raw);
      answer(ok, raw, fb, main);
    };
    if (q.options) {
      const opts = el("div", optsClass(q));
      q.options.forEach((o) => {
        const b = el("button", "btn ghost pc-opt", q.pics ? `<b>${o}</b>${q.pics[o]}` : escapeHtml(o)); b.type = "button";
        b.addEventListener("click", () => { if (done) return; b.classList.add("picked"); opts.querySelectorAll("button").forEach((x) => { x.disabled = true; }); lock(o); });
        opts.appendChild(b);
      });
      give = (v) => { const b = opts.children[q.options.indexOf(v)]; if (b) b.click(); };
      main.appendChild(opts);
    } else {
      const form = el("form", "pc-form");
      form.innerHTML = `<input class="dojo-input pc-input" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="Your answer" placeholder="Your answer" /><button class="btn primary pc-lock" type="submit">Lock it in</button>`;
      const input = form.querySelector("input");
      form.addEventListener("submit", (e) => { e.preventDefault(); const v = input.value.trim(); if (!v) { input.focus(); return; } input.disabled = true; form.querySelector("button").disabled = true; lock(v); });
      give = (v) => { input.value = v; form.requestSubmit(); };
      main.appendChild(form);
      setTimeout(() => { try { input.focus({ preventScroll: true }); } catch { /* old browsers */ } }, 60);
    }
    if (g.pass) {
      passBtn = el("button", "pc-pass", "Pass <span>you get one</span>"); passBtn.type = "button";
      passBtn.addEventListener("click", () => {
        if (done) return; done = true; stopTimer(); fx(sound.tick);
        track("percentile_pass", { q: i + 1 });
        g.pass = false; g.results.push(PASS); g.pending = null; g.i++; persist();
        if (g.i >= N) finish(); else renderQuestion();
      });
      main.appendChild(passBtn);
    }
    main.appendChild(fb);
    side.appendChild(main);
    card.appendChild(side);
    seaMat(card, "ladder", { who: false });
    panel.appendChild(card);
    toTop(card);
    const t0 = Date.now();
    g.qStart = t0;
    timer = setInterval(() => {
      const left = Math.max(0, secs * 1000 - (Date.now() - t0));
      fill.style.width = (left / (secs * 1000) * 100) + "%";
      fill.classList.toggle("low", left < 8000);
      if (left <= 0) { fx(sound.buzz); lock(null); }
    }, 100);
    if (given) give(given);
  }

  function answer(ok, raw, fb, main) {
    const i = g.i, q = g.qs[i];
    const left = Math.max(0, SECS[i] - (Date.now() - g.qStart) / 1000);
    g.results.push(ok ? RIGHT : WRONG);
    g.pending = null;
    if (ok) g.secsLeft += left;
    g.i++;
    persist();
    const fun = g.mode === "fun", over = g.i >= N || (!fun && missesOf(g.results) >= g.lives);
    if (over) settle();
    const pc = realPct(stats, i);
    const crowd = pc != null ? ` <span class="pc-real">${pc}% of today's players who got this far got it right.</span>` : "";
    if (ok) {
      fx(sound.beep);
      fb.className = "pc-fb good";
      fb.innerHTML = `<b>✓ Correct!</b> ${escapeHtml(q.explain)}${crowd}`;
    } else {
      fx(sound.buzz);
      fb.className = "pc-fb bad";
      const yours = raw == null ? "Out of time!" : `<b>✗ Not quite.</b> You said ${escapeHtml(String(raw))}.`;
      fb.innerHTML = `${yours} The answer is <b>${escapeHtml(String(q.say ?? q.answer))}</b>. ${escapeHtml(q.explain)}${!over && !fun ? `<span class="pc-still">You lose ${MISS} points, but you're still in. One more miss and you're out.</span>` : ""}${crowd}`;
      const h = !fun && panel.querySelector(".pc-lives i"); if (h) h.className = "gone";
    }
    const nx = el("button", "btn primary pc-next", !over ? `The ${RUNGS[g.i]}% question →` : ok && !fun ? "💯 See your result" : "See your result");
    nx.type = "button";
    nx.addEventListener("click", () => (over ? finish() : renderQuestion()));
    main.appendChild(nx);
    if (!over) setTimeout(() => { try { nx.focus({ preventScroll: true }); } catch { /* old browsers */ } }, 30);
    nx.scrollIntoView({ block: "nearest" });
  }

  /* ================= RESULTS ================= */
  // Lock the run in the moment it ends, so a reload can't carry on after a miss.
  function settle() {
    if (g.over) return;
    g.over = true; g.pending = null;
    if (g.mode === "fun") return;
    const c = clearedOf(g.results);
    g.secs = Math.round((Date.now() - g.startedAt) / 1000);
    g.score = Math.max(0, c * 100 + bonusOf(g.secsLeft) - lostOf());
    if (g.mode === "daily") {
      const cs = cfg();
      if (cs.last !== g.day) { cs.streak = cs.last === g.day - 1 ? (cs.streak || 0) + 1 : 1; cs.last = g.day; }
      if (g.score > (cs.best || 0)) cs.best = g.score;
      persist();
    }
  }
  // What the misses cost: 50, once. (Under the old rules, one miss ended it and cost nothing.)
  const lostOf = () => (g.lives > 1 && missesOf(g.results) ? MISS : 0);
  function finish(note) { stopTimer(); settle(); renderResults(note); }

  function shareText() {
    const c = clearedOf(g.results), club = clubOf(g.results);
    const sq = RUNGS.map((_, i) => ["🟥", "🟩", "🟦"][g.results[i]] || "⬛").join("");
    return `${g.mode === "daily" ? `Percentile #${g.day}` : "Percentile (practice)"} · ${c}/${N}${club ? ` · ${club} club` : ""}\n${sq}\n${shareLink("maths-1-percent-quiz")}`;
  }

  function renderResults(note) {
    stopTimer();
    panel.innerHTML = "";
    // Back from playing on: the day's own result, with a line about the rest.
    let fun = null;
    if (g.mode === "fun") { fun = { got: clearedOf(g.results.slice(g.first)), of: N - g.first, results: g.results }; g = g.from; g.played = fun; }
    fun = fun || g.played;
    const c = clearedOf(g.results), club = clubOf(g.results);
    const wrap = el("div", "pc-results");
    wrap.appendChild(el("p", "dd-count", g.mode === "daily" ? `Percentile #${g.day}` : "Practice ladder"));
    wrap.appendChild(el("p", "pc-club", g.results[N - 1] === RIGHT ? "💯 You're in the 1%!" : club ? `You're in the <b>${club}</b> club` : "Out on the first rung"));
    wrap.appendChild(el("p", "pc-sub", `${c}/${N} questions · <b>${g.score}</b> pts${c ? ` (${c * 100} + ${g.score - c * 100 + lostOf()} speed bonus${lostOf() ? ` − ${MISS} for a miss` : ""})` : ""}`));
    wrap.firstChild.insertAdjacentHTML("afterend", ladderHtml(g.results, -1, Math.max(0, g.results.length - 1)));
    seaMat(wrap, "ladder", { who: false });
    if (fun) wrap.appendChild(el("p", "pc-funline", `Just for fun: <b>${fun.got} of the other ${fun.of}</b>`));
    if (note) wrap.appendChild(el("p", "muted pc-note", escapeHtml(note)));
    if (!fun && g.results.length < N) {
      const more = el("button", "btn ghost pc-more", "Play the rest for fun"); more.type = "button";
      more.addEventListener("click", () => { track("percentile_fun", { from: g.results.length }); playOn(); });
      wrap.appendChild(more);
    }
    if (g.mode === "daily" && cfg().streak > 1) wrap.appendChild(el("p", "dd-streakline", `🔥 ${cfg().streak}-day streak`));

    if (g.mode === "daily") {
      markDailyDone(GAME, g.score, `${c}/${N}`);
      const nx = el("div", "dl-teaser-mount"); wrap.appendChild(nx); renderNextUp(nx, GAME, { reminder: true });
    }

    const recap = el("div", "pc-recap");
    const paintRecap = () => {
      recap.innerHTML = "";
      RUNGS.forEach((pc, i) => {
        const r = (fun ? fun.results : g.results)[i], q = g.qs[i], later = !!fun && i >= g.results.length;
        const real = realPct(stats, i);
        const row = el("details", "pc-row" + (r === RIGHT ? " ok" : r === WRONG ? " out" : r === PASS ? " pass" : " unseen") + (later ? " later" : ""));
        row.innerHTML = `<summary><span class="pc-row-pc">${pc}%</span><span class="pc-row-q">${escapeHtml(q.text)}</span><span class="pc-row-r">${r === RIGHT ? "✓" : r === WRONG ? "✗" : r === PASS ? "Pass" : "·"}</span>${real != null ? `<span class="pc-row-real" title="Today's players who answered it and got it right">${real}% today</span>` : ""}</summary>${figHtml(q)}${q.pics ? `<div class="pc-fig is-small">${q.pics[q.answer]}</div>` : ""}<p class="pc-row-a">Answer: <b>${escapeHtml(String(q.say ?? q.answer))}</b>. ${escapeHtml(q.explain)}</p>`;
        recap.appendChild(row);
      });
    };
    paintRecap();
    // After the daily it folds away, under the board: eleven questions is a long way to scroll.
    const ladder = el("details", "dd-fold pc-recapfold", "<summary>All 11 questions and answers</summary>");
    ladder.open = g.mode !== "daily" || !!fun; ladder.appendChild(recap);

    const btns = el("div", "conn-res-btns");
    const share = el("button", g.mode === "daily" ? "btn" : "btn primary", "Share result");
    share.addEventListener("click", async () => {
      const text = shareText();
      track("share", { game: "percentile" }); try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(text); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const back = el("button", g.mode === "daily" ? "dd-textbtn" : "btn ghost", "Back");
    back.addEventListener("click", () => renderLobby());
    btns.append(share);
    if (g.mode !== "daily") {   // after the daily, Practice is on the start screen
      const again = el("button", "btn ghost", "Random practice ladder");
      again.addEventListener("click", () => startPractice());
      btns.append(again);
    }
    btns.append(back);
    wrap.appendChild(btns);

    if (g.mode === "daily") {
      const lb = el("div", "pc-board"); wrap.appendChild(lb);
      renderPuzzleBoard(lb, { game: GAME, day: g.day, score: g.score, secs: g.secs, moves: c, picks: g.results.join(","), onPosted: () => loadStats(g.day).then(paintRecap) });
    } else {
      wrap.appendChild(el("p", "muted pc-note", "Practice ladders aren't posted. Play today's ladder to get on the board."));
    }
    wrap.appendChild(ladder);
    panel.appendChild(wrap);
    toTop(wrap);
    fx(c >= 6 ? sound.fanfare : sound.beep);
  }

  // "Climb it" on another daily's results (/maths-1-percent-quiz/?go=1) opens on the first question.
  let go = false;
  try { const q = new URLSearchParams(location.search); if (q.has("go")) { go = true; q.delete("go"); history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash); } } catch { /* no history */ }
  if (go) startDaily(); else renderLobby();
}
