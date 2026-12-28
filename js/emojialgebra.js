// Emoji Algebra: a daily set of picture puzzles. Work out what each picture is
// worth, then answer the question. Three a day of different kinds, easy to hard
// (all picture sums before day 362), three tries each. The values you
// type in light up the lines they fit.

import { el, escapeHtml } from "./quizkit.js?v=20261228b";
import { getState, save } from "./storage.js?v=20261228b";
import * as sound from "./sound.js?v=20261228b";
import { seaMat, mood } from "./playmat.js?v=20261228b";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261228b";
import { renderDailyStrip, markDailyDone, dayNumber, lobbyHero } from "./dailies.js?v=20261228b";
import { lobbyStatus, lobbyNext, lobbyLinks, howLink } from "./lobby.js?v=20261228b";
import { track, shareLink } from "./track.js?v=20261228b";
import { PICS, LEVELS, TRIES, KIND_TEXT, evalExpr, puzzlesForDay, setFor, pointsFor } from "./emojialgebra-data.js?v=20261228b";

const GAME = "emoji-algebra";
// Two sheets of nine pictures, in PICS order: the fruit (build/art/pieces.py), then
// the sea friends.
const picHtml = (f, cls = "") => `<span class="ea-fruit${f > 8 ? " sea" : ""}${cls ? " " + cls : ""}" aria-hidden="true" data-f="${f}" style="--at:${f % 9}"></span>`;
const COARSE = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
const termLabel = (t) => `${t.n} ${t.n === 1 ? PICS[t.f].one : PICS[t.f].many}`;
const opWord = { "+": "plus", "−": "minus", "×": "times" };
const resultEmoji = (p) => (p.solvedOn == null ? (p.tries.length ? "🟥".repeat(p.tries.length) : "⬛") : "🟥".repeat(p.solvedOn) + "🟩");

export function initEmojiAlgebra(root) {
  const panel = root.querySelector(".emojialgebra-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { mood(panel, fn); if (soundOn) try { fn(); } catch {} };
  const cfg = () => { const s = getState(); if (!s.emojialgebra) s.emojialgebra = { streak: 0, last: 0 }; return s.emojialgebra; };
  const savedDaily = () => { const d = cfg().daily; return d && d.day === dayNumber() ? d : null; };

  let g = null;  // the game in play

  function persist() {
    if (!g || g.mode !== "daily") return;
    cfg().daily = { day: g.day, at: g.at, startedAt: g.startedAt, secs: g.secs, over: g.over, score: g.score,
      state: g.puzzles.map((p) => ({ tries: p.tries.slice(), solvedOn: p.solvedOn, ms: Math.round(p.ms || 0), clue: !!p.clue, notes: p.notes })) };
    save();
  }
  const scoreOf = () => g.puzzles.reduce((s, p) => s + pointsFor(p), 0);
  const wrongOf = () => g.puzzles.reduce((s, p) => s + (p.solvedOn == null ? p.tries.length : p.solvedOn), 0);

  function newGame(mode, seed, saved) {
    const puzzles = (mode === "daily" ? puzzlesForDay(seed) : setFor(seed)).map((p, i) => {
      const was = saved && saved.state[i];
      return { ...p, tries: was ? was.tries.slice() : [], solvedOn: was ? was.solvedOn : null, ms: (was && was.ms) || 0, clue: !!(was && was.clue), notes: { ...((was && was.notes) || {}) } };
    });
    g = { mode, day: mode === "daily" ? seed : 0, puzzles, at: saved ? saved.at : 0, startedAt: saved ? saved.startedAt : Date.now(),
      secs: saved ? saved.secs : 0, over: saved ? saved.over : false, score: 0 };
    g.score = scoreOf();
    // Resume on the first unfinished puzzle.
    const open = g.puzzles.findIndex((p) => !finished(p));
    g.at = open < 0 ? g.puzzles.length - 1 : open;
    // A finished daily re-opened from the lobby goes straight to the results.
    g.resultsShown = g.over;
  }

  /* ================= LOBBY ================= */
  function renderLobby(flash) {
    panel.innerHTML = "";
    g = null;
    const today = dayNumber(), sd = savedDaily(), done = !!(sd && sd.over);
    const card = el("div", "ea-lobby");
    card.appendChild(lobbyHero("emojialgebra"));
    card.appendChild(el("h2", "dojo-title", "Emoji Algebra"));
    if (!done) card.appendChild(el("p", "dojo-lede", "Work out what each picture is worth."));
    card.appendChild(lobbyStatus({ done: done ? `Done today: ${sd.score} points` : "", streak: cfg().streak }));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));
    const go = el("button", "btn primary dojo-begin", done ? "See today's result" : sd ? "Carry on" : "Play today's puzzles");
    go.addEventListener("click", () => {
      if (!done) { fx(() => sound.unlock()); if (!sd) track("daily_start", { game: GAME }); }
      newGame("daily", today, sd);
      if (!done) persist();
      renderGame();
    });
    card.appendChild(lobbyNext(go, GAME));
    card.appendChild(lobbyLinks([
      howLink([
      "Each picture stands for a number. If two apples make 10, an apple is 5.",
      "Type what each one's worth under the puzzle. The clues it fits turn green.",
      "Three puzzles a day, easy to hard, with three tries at each. Quick, right-first-time answers score most, and a clue costs a fifth.",
      "× comes before +, just like BIDMAS.",
    ]),
      { icon: "dice", label: "Practice", cls: "conn-practice", go: () => startPractice() },
    ]));
    panel.appendChild(card);
  }

  function startPractice() {
    fx(() => sound.unlock());
    newGame("practice", 100000 + Math.floor(Math.random() * 900000), null);
    track("practice_start", { game: GAME });
    renderGame();
  }

  /* ================= GAME ================= */
  const finished = (p) => p.solvedOn != null || p.tries.length >= TRIES;
  const pics = (fs, cls) => fs.map((f) => picHtml(f, cls)).join("");
  function exprHtml(terms, ops) {
    return terms.map((t, i) => {
      const grp = `<span class="ea-term${t.n > 1 ? " ea-group" : ""}" role="img" aria-label="${escapeHtml(termLabel(t))}">${pics(Array(t.n).fill(t.f))}</span>`;
      return (i ? `<span class="ea-op" aria-label="${opWord[ops[i - 1]]}">${ops[i - 1]}</span>` : "") + grp;
    }).join("");
  }
  // What a lot of pictures says to a screen reader: "2 crabs and 1 seal".
  const lotLabel = (fs) => [...new Set(fs)].map((f) => termLabel({ f, n: fs.filter((x) => x === f).length })).join(" and ");
  const lot = (fs, extra = "") => `<span class="ea-lot" role="img" aria-label="${escapeHtml(lotLabel(fs))}">${pics(fs)}</span>${extra}`;

  // A puzzle's clues. Each is a row of the board (or a number on it) with a
  // data-c, and lights up when the values typed in fit it: see light().
  function cluesOf(p) {
    const sum = (v, fs) => fs.reduce((s, f) => s + v[f], 0), all = [];
    (p.lines || []).forEach((l) => all.push({ fs: l.terms.map((t) => t.f), ok: (v) => evalExpr(l.terms, l.ops, v) === l.rhs }));
    (p.scales || []).forEach((s) => all.push({ fs: [...s.l, ...s.r], ok: (v) => sum(v, s.l) === sum(v, s.r) + s.rn }));
    (p.swaps || []).forEach((s) => all.push({ fs: [...s.l, ...s.r], ok: (v) => sum(v, s.l) === sum(v, s.r) }));
    if (p.cells) [...p.cells, ...[0, 1, 2].map((c) => p.cells.map((r) => r[c]))].forEach((fs, i) => all.push(p.totals[i] == null ? null : { fs, ok: (v) => sum(v, fs) === p.totals[i] }));
    if (p.under) p.under.forEach((fs, i) => all.push(p.bricks[i] == null ? null : { fs, ok: (v) => sum(v, fs) === p.bricks[i] }));
    return all;
  }
  function cluesHtml(p) {
    if (p.scales) return p.scales.map((s, i) => `<div class="ea-scale" data-c="${i}"><span class="ea-pan">${lot(s.l)}</span><span class="ea-pan">${s.r.length ? lot(s.r) : ""}${s.rn ? `<b class="ea-wt">${s.rn}</b>` : ""}</span></div>`).join("");
    if (p.swaps) return p.swaps.map((s, i) => `<div class="ea-line ea-swap" data-c="${i}">${lot(s.l)}<span class="ea-op" aria-label="is worth">⇄</span>${lot(s.r)}</div>`).join("");
    if (p.cells) {
      const total = (i) => (i === p.ask ? '<span class="ea-tot ask"></span>' : p.totals[i] == null ? '<span class="ea-tot none"></span>' : `<b class="ea-tot" data-c="${i}">${p.totals[i]}</b>`);
      return `<div class="ea-grid">${p.cells.map((r, i) => r.map((f) => `<span class="ea-cell" role="img" aria-label="${escapeHtml(PICS[f].one)}">${picHtml(f)}</span>`).join("") + total(i)).join("")}${[3, 4, 5].map(total).join("")}<span></span></div>`;
    }
    if (p.under) {
      const brick = (i) => `<b class="ea-brick${p.bricks[i] == null ? " none" : ""}" data-c="${i}">${p.bricks[i] ?? ""}</b>`;
      return `<div class="ea-wall"><div>${brick(5)}</div><div>${brick(3)}${brick(4)}</div><div>${[0, 1, 2].map(brick).join("")}</div><div>${p.base.map((f) => `<span class="ea-brick" role="img" aria-label="${escapeHtml(PICS[f].one)}">${picHtml(f)}</span>`).join("")}</div></div>`;
    }
    return p.lines.map((l, i) => `<div class="ea-line" data-c="${i}">${exprHtml(l.terms, l.ops)}<span class="ea-eq">=</span><span class="ea-rhs">${l.rhs}</span></div>`).join("");
  }

  // Thinking time for the puzzle on screen. A gap of over 90 seconds (the phone put
  // down) counts as 90.
  let since = 0, ticker = null;
  const lap = () => { if (!g || !since) return; const p = g.puzzles[g.at], now = Date.now(); if (!finished(p)) p.ms = (p.ms || 0) + Math.min(90000, now - since); since = now; };
  document.addEventListener("visibilitychange", () => { if (document.hidden && g && !g.over && since) { lap(); persist(); } });
  const stopClock = () => { clearInterval(ticker); ticker = null; since = 0; };

  function renderGame() {
    stopClock();
    panel.innerHTML = "";
    const p = g.puzzles[g.at], over = finished(p), mixed = !p.old;
    const wrap = el("div", "ea-game");
    const top = el("div", "pips-top");
    top.appendChild(el("span", "pips-ttl", g.mode === "daily" ? `Emoji Algebra #${g.day}` : "Practice set"));
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => { lap(); persist(); stopClock(); renderLobby(); });
    top.appendChild(back); wrap.appendChild(top);

    // Progress: one pill per puzzle, and what this one's worth right now.
    const steps = el("div", "ea-steps");
    g.puzzles.forEach((q, i) => {
      const done = finished(q);
      const b = el("button", "ea-step" + (mixed ? " num" : "") + (i === g.at ? " on" : "") + (q.solvedOn != null ? " won" : done ? " lost" : ""), mixed ? `${i + 1}` : `${LEVELS[i].name}${done ? " " + resultEmoji(q) : ""}`);
      b.type = "button"; if (mixed) b.setAttribute("aria-label", `Puzzle ${i + 1}${q.solvedOn != null ? ", solved" : done ? ", missed" : ""}`);
      // You can look back at a finished puzzle, but not skip ahead.
      b.disabled = !(i <= g.at || g.puzzles.slice(0, i).every(finished));
      b.addEventListener("click", () => { lap(); g.at = i; renderGame(); });
      steps.appendChild(b);
    });
    const worth = mixed ? el("span", "ea-worth", "") : null;
    if (worth) steps.appendChild(worth);
    wrap.appendChild(steps);

    const board = el("div", "ea-board" + (mixed ? " is-" + p.kind : ""));
    const ask = p.kind === "swaps" ? `How many ${PICS[p.unit].many} is the last line worth?` : mixed ? KIND_TEXT[p.kind] : "";
    board.innerHTML = (ask ? `<p class="ea-ask">${escapeHtml(ask)}</p>` : "") + cluesHtml(p);
    const input = el("input", "dojo-input ea-input");
    input.type = "text"; input.inputMode = COARSE ? "none" : "numeric"; input.maxLength = 4; input.autocomplete = "off";
    input.setAttribute("aria-label", "Your answer");
    if (over) { input.value = String(p.answer); input.disabled = true; } else input.placeholder = "?";
    let fin = board.querySelector(".ea-tot.ask");
    if (fin) fin.appendChild(input);
    else {
      fin = el("div", "ea-line ea-final");
      fin.innerHTML = `${exprHtml(p.final.terms, p.final.ops)}<span class="ea-eq">=</span>`;
      fin.appendChild(input);
      if (p.kind === "swaps") fin.insertAdjacentHTML("beforeend", `<span class="ea-term">${picHtml(p.unit)}</span>`);
      board.appendChild(fin);
    }
    if (over) fin.classList.add(p.solvedOn != null ? "ok" : "miss");
    wrap.appendChild(board);

    // What each picture's worth: work it out here. Lines light up when they fit.
    const notes = el("div", "ea-notes");
    const nrow = el("div", "ea-notes-row"), boxes = new Map();
    p.fruits.forEach((f) => {
      if (f === p.unit) return;   // everything's counted in these
      const lab = el("label", "ea-note");
      lab.innerHTML = `${picHtml(f, "sm")}<span>=</span>`;
      const ni = el("input", "dojo-input ea-note-in");
      ni.type = "text"; ni.inputMode = COARSE ? "none" : "numeric"; ni.autocomplete = "off"; ni.maxLength = 3;
      ni.setAttribute("aria-label", `One ${PICS[f].one} is worth`);
      if (over) { ni.value = String(p.v[f]); ni.disabled = true; } else {
        ni.value = p.notes[f] || "";
        ni.addEventListener("input", () => { p.notes[f] = ni.value = ni.value.replace(/\D/g, "").slice(0, 3); light(); persist(); });
      }
      boxes.set(f, ni); lab.appendChild(ni); nrow.appendChild(lab);
    });
    notes.appendChild(nrow);
    wrap.appendChild(notes);
    const clues = cluesOf(p), els = clues.map((c, i) => c && board.querySelector(`[data-c="${i}"]`));
    let lit = 0;
    const light = (quiet) => {
      const v = p.unit == null ? {} : { [p.unit]: 1 }; boxes.forEach((b, f) => { if (/^\d+$/.test(b.value)) v[f] = +b.value; });
      let n = 0;
      clues.forEach((c, i) => { const on = !!c && c.fs.every((f) => f in v) && c.ok(v); if (els[i]) els[i].classList.toggle("fits", on); if (on) n++; });
      if (n > lit && !quiet) fx(sound.beep);
      lit = n;
    };
    light(true);
    // Tap a picture to jump to its box.
    board.addEventListener("click", (e) => { const pic = e.target.closest("[data-f]"); if (!pic || over) return; const b = boxes.get(+pic.dataset.f); if (b && !b.disabled) { b.focus(); b.select(); } });

    const msg = el("p", "ea-msg"), btns = el("div", "ea-btns");
    if (!over) {
      const left = TRIES - p.tries.length;
      const clueLine = () => `<span class="ea-hint">${escapeHtml(p.hint)}</span>`;
      if (p.tries.length) msg.innerHTML = `Not ${p.tries.map((t) => `<s>${t}</s>`).join(", ")}. ${left} ${left === 1 ? "try" : "tries"} left. ${clueLine()}`;
      else if (p.clue) msg.innerHTML = clueLine();
      const submit = () => {
        const raw = input.value.trim();
        if (!/^\d{1,5}$/.test(raw)) { input.focus(); msg.textContent = "Type your answer in the box with the question mark."; return; }
        const n = +raw;
        if (p.tries.includes(n)) { msg.textContent = `You've already tried ${n}.`; return; }
        lap();
        if (n === p.answer) { p.solvedOn = p.tries.length; fx(sound.fanfare); }
        else { p.tries.push(n); fx(sound.buzz); }
        afterMove();
      };
      const check = el("button", "btn primary", "Check");
      check.addEventListener("click", submit);
      if (COARSE) btns.appendChild(padFor(wrap, input, check)); else btns.appendChild(check);
      wrap.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); submit(); } });
      if (mixed && !p.clue && !p.tries.length) {
        const c = el("button", "btn ghost ea-clue", "Clue");
        c.addEventListener("click", () => { p.clue = true; msg.innerHTML = clueLine(); tick(); persist(); input.focus({ preventScroll: true }); });
        msg.appendChild(c);
      }
      setTimeout(() => {
        input.focus({ preventScroll: true });
        // On a short screen, start with the whole puzzle in view.
        const t = steps.getBoundingClientRect().top - 6, over = btns.getBoundingClientRect().bottom + 12 - innerHeight;
        if (COARSE && (t < 0 || over > 0)) window.scrollBy({ top: t < 0 ? t : Math.min(t, over) });
      }, 30);
      const tick = () => { lap(); if (worth) worth.textContent = `${pointsFor(p, p.tries.length)} pts`; };
      since = Date.now(); tick();
      if (mixed) ticker = setInterval(() => { if (!wrap.isConnected) { stopClock(); return; } tick(); }, 1000);
    } else {
      if (worth) worth.textContent = p.solvedOn != null ? `+${pointsFor(p)}` : "0 pts";
      msg.innerHTML = p.solvedOn != null
        ? (mixed ? "" : `✅ ${p.answer} is right${p.solvedOn ? ` (try ${p.solvedOn + 1})` : " first time"}: +${pointsFor(p)}.`)
        : `The answer was <b>${p.answer}</b>. ${escapeHtml(p.hint)}`;
      const nextOpen = g.puzzles.findIndex((q) => !finished(q));
      if (nextOpen >= 0) {
        const nx = el("button", "btn primary ea-next", mixed ? "Next ▸" : `Next: ${LEVELS[nextOpen].name}`);
        nx.addEventListener("click", () => { g.at = nextOpen; renderGame(); });
        btns.appendChild(nx);
        if (mixed) setTimeout(() => nx.focus({ preventScroll: true }), 60);
      }
    }
    wrap.appendChild(msg);
    wrap.appendChild(btns);

    const res = el("div", "ea-results");
    wrap.appendChild(res);
    seaMat(wrap, "emojialgebra", { until: ".ea-results" });
    panel.appendChild(wrap);
    if (g.over && g.resultsShown) renderResults(res);
  }

  // A number pad for phones (their own would cover half the puzzle). It types into
  // whichever box was tapped last.
  function padFor(wrap, first, check) {
    const pad = el("div", "ea-pad"); let cur = first;
    wrap.addEventListener("focusin", (e) => { if (e.target.matches("input")) { cur = e.target; wrap.querySelectorAll("input.at").forEach((x) => x.classList.remove("at")); cur.classList.add("at"); } });
    ["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0"].forEach((k) => {
      const b = el("button", "mg-key", k); b.type = "button"; if (k === "⌫") b.setAttribute("aria-label", "Delete");
      b.addEventListener("pointerdown", (e) => e.preventDefault());   // the box keeps its place
      b.addEventListener("click", () => {
        const sel = cur.selectionStart !== cur.selectionEnd;
        cur.value = k === "⌫" ? (sel ? "" : cur.value.slice(0, -1)) : ((sel ? "" : cur.value) + k).slice(0, cur.maxLength);
        cur.dispatchEvent(new Event("input", { bubbles: true })); cur.focus({ preventScroll: true });
      });
      pad.appendChild(b);
    });
    pad.appendChild(check);
    return pad;
  }

  function afterMove() {
    g.score = scoreOf();
    const allDone = g.puzzles.every(finished);
    if (allDone && !g.over) {
      g.over = true;
      g.secs = g.puzzles[0].old ? Math.round((Date.now() - g.startedAt) / 1000) : Math.round(g.puzzles.reduce((s, p) => s + (p.ms || 0), 0) / 1000);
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
    const rows = g.puzzles[0].old ? g.puzzles.map((p) => `${resultEmoji(p)} ${LEVELS[p.level].name}`).join("\n") : g.puzzles.map((p) => (p.solvedOn == null ? "🟥" : ["🟩", "🟨", "🟧"][p.solvedOn])).join("");
    return `${title} · ${g.score}/1000\n${rows}\n${shareLink(GAME)}`;
  }

  function renderResults(box) {
    box.innerHTML = "";
    const all = g.puzzles.length, solved = g.puzzles.filter((p) => p.solvedOn != null).length;
    const firsts = g.puzzles.filter((p) => p.solvedOn === 0).length;
    box.appendChild(el("p", "conn-res-score", `${solved}/${all} solved · ${g.score} points`));
    box.appendChild(el("p", "muted ea-res-sub", firsts === all ? "🌟 Every one first time." : solved === all ? "All solved." : `${all - solved} got away. Tap ${all - solved === 1 ? "it" : "one"} above to see how it works.`));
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
      markDailyDone(GAME, g.score, `${solved}/${all}`);
      const strip = el("div", "dl-strip-mount"); box.appendChild(strip); renderDailyStrip(strip, GAME);
      const lb = el("div", "ea-board-lb"); box.appendChild(lb);
      renderPuzzleBoard(lb, { game: GAME, day: g.day, score: g.score, secs: g.secs, moves: wrongOf() });
    }
  }

  renderLobby();
}
