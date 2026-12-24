// Emoji Algebra: a daily fruit-picture simultaneous equations puzzle.
// Three puzzles a day (warm-up, main, brain-buster). Work out what each fruit
// is worth from the picture sums, then answer the last line. Three tries each.

import { el, escapeHtml } from "./quizkit.js?v=20261217p";
import { getState, save } from "./storage.js?v=20261217p";
import * as sound from "./sound.js?v=20261217p";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261217p";
import { renderDailyStrip, markDailyDone, dayNumber, lobbyHero, howToPlay } from "./dailies.js?v=20261217p";
import { track, shareLink } from "./track.js?v=20261217p";
import { FRUITS, LEVELS, TRIES, puzzlesForDay, puzzlesFor, puzzlePoints } from "./emojialgebra-data.js?v=20261217p";

const GAME = "emoji-algebra";
const fruitSvg = (f, cls = "ea-fruit") => `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true">${FRUITS[f].svg}</svg>`;
const termLabel = (t) => `${t.n} ${t.n === 1 ? FRUITS[t.f].one : FRUITS[t.f].many}`;
const opWord = { "+": "plus", "−": "minus", "×": "times" };
const resultEmoji = (p) => (p.solvedOn == null ? (p.tries.length ? "🟥".repeat(p.tries.length) : "⬛") : "🟥".repeat(p.solvedOn) + "🟩");

export function initEmojiAlgebra(root) {
  const panel = root.querySelector(".emojialgebra-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };
  const cfg = () => { const s = getState(); if (!s.emojialgebra) s.emojialgebra = { streak: 0, last: 0 }; return s.emojialgebra; };
  const savedDaily = () => { const d = cfg().daily; return d && d.day === dayNumber() ? d : null; };

  let g = null;  // the game in play

  function persist() {
    if (!g || g.mode !== "daily") return;
    cfg().daily = { day: g.day, at: g.at, startedAt: g.startedAt, secs: g.secs, over: g.over, score: g.score,
      state: g.puzzles.map((p) => ({ tries: p.tries.slice(), solvedOn: p.solvedOn })) };
    save();
  }
  const scoreOf = () => g.puzzles.reduce((s, p) => s + puzzlePoints(p.level, p.solvedOn), 0);
  const wrongOf = () => g.puzzles.reduce((s, p) => s + (p.solvedOn == null ? p.tries.length : p.solvedOn), 0);

  function newGame(mode, seed, saved) {
    const puzzles = (mode === "daily" ? puzzlesForDay(seed) : puzzlesFor(seed)).map((p, i) => ({
      ...p, tries: saved ? saved.state[i].tries.slice() : [], solvedOn: saved ? saved.state[i].solvedOn : null, notes: {},
    }));
    g = { mode, day: mode === "daily" ? seed : 0, puzzles, at: saved ? saved.at : 0, startedAt: saved ? saved.startedAt : Date.now(),
      secs: saved ? saved.secs : 0, over: saved ? saved.over : false, score: 0 };
    g.score = scoreOf();
    // Resume on the first unfinished puzzle.
    const open = g.puzzles.findIndex((p) => p.solvedOn == null && p.tries.length < TRIES);
    g.at = open < 0 ? g.puzzles.length - 1 : open;
    // A finished daily re-opened from the lobby goes straight to the results.
    g.resultsShown = g.over;
  }

  /* ================= LOBBY ================= */
  function renderLobby(flash) {
    panel.innerHTML = "";
    g = null;
    const card = el("div", "ea-lobby");
    card.appendChild(lobbyHero("emojialgebra"));
    card.appendChild(el("p", "dojo-eyebrow", "Maths · daily puzzle"));
    card.appendChild(el("h2", "dojo-title", "Emoji Algebra"));
    card.appendChild(el("p", "dojo-lede", "Work out what each fruit is worth, then crack the last line."));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));

    const today = dayNumber();
    const sd = savedDaily();
    const btns = el("div", "ea-lobby-btns");
    if (sd && sd.over) {
      card.appendChild(el("p", "dojo-hint", `You've done today's puzzles: <b>${sd.score}</b> points. New ones at midnight (UK time).`));
      const view = el("button", "btn primary dojo-begin", "See today's results");
      view.addEventListener("click", () => { newGame("daily", today, sd); renderGame(); });
      btns.appendChild(view);
    } else {
      const go = el("button", "btn primary dojo-begin", sd ? "Carry on with today's puzzles" : "▶ Play today's puzzles");
      go.addEventListener("click", () => {
        fx(() => sound.unlock());
        if (!sd) track("daily_start", { game: GAME });
        newGame("daily", today, sd);
        persist();
        renderGame();
      });
      btns.appendChild(go);
    }
    card.appendChild(btns);
    const strip = el("div", "dl-strip-mount"); card.appendChild(strip); renderDailyStrip(strip, GAME);
    card.appendChild(howToPlay([
      "Each fruit stands for a number. If two apples make 10, an apple is 5.",
      "Three puzzles a day: a <b>warm-up</b>, a <b>main</b> and a <b>brain-buster</b>.",
      "Three tries at each. The fewer you need, the more you score.",
      "× comes before +, just like BIDMAS.",
      "<b>Teachers:</b> it's simultaneous equations without the letters, so put one on the board as a starter.",
    ]));
    const practice = el("button", "btn ghost conn-practice", "Random practice set");
    practice.addEventListener("click", () => startPractice());
    card.appendChild(practice);
    const cs = cfg();
    if (cs.streak > 0) card.appendChild(el("p", "dojo-hint", `Daily streak: ${cs.streak} ${cs.streak === 1 ? "day" : "days"}.`));
    panel.appendChild(card);
  }

  function startPractice() {
    fx(() => sound.unlock());
    newGame("practice", 100000 + Math.floor(Math.random() * 900000), null);
    track("practice_start", { game: GAME });
    renderGame();
  }

  /* ================= GAME ================= */
  function exprHtml(terms, ops) {
    return terms.map((t, i) => {
      const grp = `<span class="ea-term${t.n > 1 ? " ea-group" : ""}" role="img" aria-label="${escapeHtml(termLabel(t))}">${fruitSvg(t.f).repeat(t.n)}</span>`;
      return (i ? `<span class="ea-op" aria-label="${opWord[ops[i - 1]]}">${ops[i - 1]}</span>` : "") + grp;
    }).join("");
  }

  function renderGame() {
    panel.innerHTML = "";
    const p = g.puzzles[g.at];
    const wrap = el("div", "ea-game");
    const top = el("div", "pips-top");
    top.appendChild(el("span", "pips-ttl", g.mode === "daily" ? `Emoji Algebra #${g.day}` : "Practice set"));
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    top.appendChild(back); wrap.appendChild(top);

    // Progress: one pill per puzzle.
    const steps = el("div", "ea-steps");
    g.puzzles.forEach((q, i) => {
      const done = q.solvedOn != null || q.tries.length >= TRIES;
      const b = el("button", "ea-step" + (i === g.at ? " on" : "") + (q.solvedOn != null ? " won" : done ? " lost" : ""), `${LEVELS[i].name}${done ? " " + resultEmoji(q) : ""}`);
      b.type = "button";
      // You can look back at a finished puzzle, but not skip ahead.
      const reachable = i <= g.at || g.puzzles.slice(0, i).every((x) => x.solvedOn != null || x.tries.length >= TRIES);
      b.disabled = !reachable;
      b.addEventListener("click", () => { g.at = i; renderGame(); });
      steps.appendChild(b);
    });
    wrap.appendChild(steps);

    const head = el("p", "ea-head", `${LEVELS[p.level].name} · worth ${LEVELS[p.level].pts}`);
    wrap.appendChild(head);

    const board = el("div", "ea-board");
    p.lines.forEach((l) => {
      const row = el("div", "ea-line");
      row.innerHTML = `${exprHtml(l.terms, l.ops)}<span class="ea-eq">=</span><span class="ea-rhs">${l.rhs}</span>`;
      board.appendChild(row);
    });
    const finished = p.solvedOn != null || p.tries.length >= TRIES;
    const fin = el("div", "ea-line ea-final");
    fin.innerHTML = `${exprHtml(p.final.terms, p.final.ops)}<span class="ea-eq">=</span>`;
    const input = el("input", "dojo-input ea-input");
    input.type = "text"; input.inputMode = "numeric"; input.setAttribute("pattern", "[0-9]*"); input.autocomplete = "off";
    input.setAttribute("aria-label", "Your answer for the last line");
    if (finished) { input.value = String(p.answer); input.disabled = true; fin.classList.add(p.solvedOn != null ? "ok" : "miss"); }
    else input.placeholder = "?";
    fin.appendChild(input);
    board.appendChild(fin);
    wrap.appendChild(board);

    // Scratch notes: what you think each fruit is worth (not marked).
    const notes = el("div", "ea-notes");
    notes.appendChild(el("p", "ea-notes-ttl", finished ? "What each fruit was worth" : "Your notes (not marked)"));
    const nrow = el("div", "ea-notes-row");
    p.fruits.forEach((f) => {
      const lab = el("label", "ea-note");
      lab.innerHTML = `${fruitSvg(f, "ea-fruit sm")}<span>=</span>`;
      const ni = el("input", "dojo-input ea-note-in");
      ni.type = "text"; ni.inputMode = "numeric"; ni.autocomplete = "off"; ni.maxLength = 4;
      ni.setAttribute("aria-label", `Your note: one ${FRUITS[f].one} is worth`);
      if (finished) { ni.value = String(p.v[f]); ni.disabled = true; } else { ni.value = p.notes[f] || ""; ni.addEventListener("input", () => { p.notes[f] = ni.value.replace(/\D/g, "").slice(0, 4); ni.value = p.notes[f]; }); }
      lab.appendChild(ni);
      nrow.appendChild(lab);
    });
    notes.appendChild(nrow);
    wrap.appendChild(notes);

    const msg = el("p", "ea-msg");
    const btns = el("div", "ea-btns");
    if (!finished) {
      const left = TRIES - p.tries.length;
      if (p.tries.length) msg.innerHTML = `Not ${p.tries.map((t) => `<s>${t}</s>`).join(", ")}. ${left} ${left === 1 ? "try" : "tries"} left. <span class="ea-hint">Hint: ${escapeHtml(p.hint)}</span>`;
      else msg.textContent = `${left} tries. First try scores ${LEVELS[p.level].pts}, second ${puzzlePoints(p.level, 1)}, third ${puzzlePoints(p.level, 2)}.`;
      const check = el("button", "btn primary", "Check");
      const submit = () => {
        const raw = input.value.trim();
        if (!/^\d{1,5}$/.test(raw)) { input.focus(); msg.textContent = "Type a whole number."; return; }
        const n = +raw;
        if (p.tries.includes(n)) { msg.textContent = `You've already tried ${n}.`; return; }
        if (n === p.answer) { p.solvedOn = p.tries.length; fx(() => sound.fanfare()); }
        else { p.tries.push(n); fx(() => sound.buzz()); }
        afterMove();
      };
      check.addEventListener("click", submit);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } });
      btns.appendChild(check);
      setTimeout(() => input.focus(), 30);
    } else {
      msg.innerHTML = p.solvedOn != null
        ? `✅ ${p.answer} is right${p.solvedOn ? ` (try ${p.solvedOn + 1})` : " first time"}: +${puzzlePoints(p.level, p.solvedOn)}.`
        : `The answer was <b>${p.answer}</b>. ${escapeHtml(p.hint)}`;
      const nextOpen = g.puzzles.findIndex((q) => q.solvedOn == null && q.tries.length < TRIES);
      if (nextOpen >= 0) {
        const nx = el("button", "btn primary", `Next: ${LEVELS[nextOpen].name}`);
        nx.addEventListener("click", () => { g.at = nextOpen; renderGame(); });
        btns.appendChild(nx);
      }
    }
    wrap.appendChild(msg);
    wrap.appendChild(btns);

    const res = el("div", "ea-results");
    wrap.appendChild(res);
    panel.appendChild(wrap);
    if (g.over && g.resultsShown) renderResults(res);
  }

  function afterMove() {
    g.score = scoreOf();
    const allDone = g.puzzles.every((q) => q.solvedOn != null || q.tries.length >= TRIES);
    if (allDone && !g.over) {
      g.over = true;
      g.secs = Math.round((Date.now() - g.startedAt) / 1000);
      g.resultsShown = true;
      if (g.mode === "daily") {
        const cs = cfg(), today = g.day;
        if (cs.last !== today) { cs.streak = cs.last === today - 1 ? (cs.streak || 0) + 1 : 1; cs.last = today; }
      }
      track(g.mode === "daily" ? "daily_complete" : "practice_finish", { game: GAME, score: g.score });
    }
    persist();
    renderGame();
  }

  function shareText() {
    const title = g.mode === "daily" ? `Emoji Algebra #${g.day}` : "Emoji Algebra (practice)";
    const rows = g.puzzles.map((p) => `${resultEmoji(p)} ${LEVELS[p.level].name}`).join("\n");
    return `${title} · ${g.score}/1000\n${rows}\n${shareLink(GAME)}`;
  }

  function renderResults(box) {
    box.innerHTML = "";
    const solved = g.puzzles.filter((p) => p.solvedOn != null).length;
    const firsts = g.puzzles.filter((p) => p.solvedOn === 0).length;
    box.appendChild(el("p", "conn-res-score", `${solved}/3 solved · ${g.score} points`));
    box.appendChild(el("p", "muted ea-res-sub", firsts === 3 ? "🌟 All three first time. Top marks." : solved === 3 ? "All three solved." : solved ? `${3 - solved} got away. The answers and fruit values are on each puzzle.` : "Tough one today. Tap a puzzle above to see how it works."));
    const btns = el("div", "conn-res-btns");
    const share = el("button", "btn primary", "Share result");
    share.addEventListener("click", async () => {
      const text = shareText();
      track("share", { game: GAME }); try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(text); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const again = el("button", "btn ghost", "Random practice set");
    again.addEventListener("click", () => startPractice());
    btns.append(share, again);
    box.appendChild(btns);
    if (g.mode === "daily") {
      markDailyDone(GAME, g.score, `${solved}/3`);
      const strip = el("div", "dl-strip-mount"); box.appendChild(strip); renderDailyStrip(strip, GAME);
      const lb = el("div", "ea-board-lb"); box.appendChild(lb);
      renderPuzzleBoard(lb, { game: GAME, day: g.day, score: g.score, secs: g.secs, moves: wrongOf() });
    }
  }

  renderLobby();
}
