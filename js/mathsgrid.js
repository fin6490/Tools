// mathsgrid.js — Maths Grid: a daily 3×3 number grid. Every square needs a whole
// number from 1 to 100 that fits both its row rule and its column rule, with no
// number used twice, in 12 guesses. 100 points a square, +100 for a perfect grid
// (all nine, no wrong guesses). After a daily, the grid shows how rare each answer
// was among today's players (from the answers posted with each score) and the
// crowd's favourite for every square. Rules and the daily grid: mathsgrid-data.js.
import { el, escapeHtml } from "./quizkit.js?v=20261224o";
import { getState, save } from "./storage.js?v=20261224o";
import * as sound from "./sound.js?v=20261224o";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20261224o";
import { renderDailyStrip, markDailyDone, dayNumber, lobbyHero } from "./dailies.js?v=20261224o";
import { lobbyStatus, lobbyNext, lobbyLinks, howLink } from "./lobby.js?v=20261224o";
import { enabled as supaEnabled, puzzleDayPicks, myDeviceId } from "./supa.js?v=20261224o";
import { PROP, MAX_N, gridForDay, buildGrid, whyNot } from "./mathsgrid-data.js?v=20261224o";
import { track, shareLink } from "./track.js?v=20261224o";

const GAME = "maths-grid";
const GUESSES = 12;
const scoreOf = (picks, wrong) => picks.filter(Boolean).length * 100 + (picks.every(Boolean) && wrong === 0 ? 100 : 0);
const picksStr = (picks) => picks.map((p) => p || "").join(",");

// Crowd stats from today's posted answers, leaving out this device.
function crowdFrom(rows, me) {
  const others = rows.filter((r) => String(r.device_id || "") !== me);
  const cells = Array.from({ length: 9 }, () => new Map()), tot = Array(9).fill(0);
  others.forEach((r) => String(r.picks || "").split(",").forEach((v, i) => {
    const n = parseInt(v, 10);
    if (i < 9 && n >= 1 && n <= MAX_N) { cells[i].set(n, (cells[i].get(n) || 0) + 1); tot[i]++; }
  }));
  return { players: others.length, cells, tot };
}
// Share of other players who put the same number in square i (null = no data).
const pctSame = (crowd, i, n) => (crowd && crowd.tot[i] ? Math.round(100 * (crowd.cells[i].get(n) || 0) / crowd.tot[i]) : null);
const favourite = (crowd, i) => {
  if (!crowd || !crowd.tot[i]) return null;
  let best = null, c = 0; crowd.cells[i].forEach((v, k) => { if (v > c || (v === c && k < best)) { best = k; c = v; } });
  return { n: best, pct: Math.round(100 * c / crowd.tot[i]) };
};
// Originality 0–100: the average of (100 − % who matched you) over the nine squares;
// an empty square counts 0 and an answer nobody else gave counts 100.
function originality(crowd, picks) {
  if (!crowd || crowd.players < 1) return null;
  let sum = 0;
  picks.forEach((p, i) => { if (!p) return; const pc = pctSame(crowd, i, p); sum += pc == null ? 100 : 100 - pc; });
  return Math.round(sum / 9);
}
const rarityEmoji = (pc) => (pc == null ? "🟩" : pc === 0 ? "🟪" : pc < 10 ? "🟦" : pc < 35 ? "🟩" : "🟨");

export function initMathsGrid(root) {
  const panel = root.querySelector(".mathsgrid-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };
  const cfg = () => { const s = getState(); if (!s.mathsgrid) s.mathsgrid = { streak: 0, last: 0 }; return s.mathsgrid; };
  const savedDaily = () => { const d = cfg().daily; return d && d.day === dayNumber() ? d : null; };

  let g = null;      // the game in play
  let crowd = null;  // today's crowd stats once loaded
  let infoSel = -1;  // which square the info line last described

  function persist() {
    if (!g || g.mode !== "daily") return;
    cfg().daily = { day: g.day, picks: g.picks.slice(), wrong: g.wrong, left: g.left, over: g.over, fullAt: g.fullAt || 0, startedAt: g.startedAt, secs: g.secs, score: g.score };
    save();
  }

  /* ================= LOBBY ================= */
  function renderLobby(flash) {
    panel.innerHTML = "";
    g = null; crowd = null;
    const sd = savedDaily(), done = !!(sd && sd.over);
    const card = el("div", "mg-lobby");
    card.appendChild(lobbyHero("mathsgrid"));
    card.appendChild(el("h2", "dojo-title", "Maths Grid"));
    if (!done) card.appendChild(el("p", "dojo-lede", "Find a number that fits both its row and its column."));
    card.appendChild(lobbyStatus({ done: done ? `Done today: ${sd.picks.filter(Boolean).length}/9` : "", streak: cfg().streak }));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));
    const go = el("button", "btn primary dojo-begin", done ? "See today's result" : sd ? "Carry on" : "Play today's grid");
    go.addEventListener("click", () => startDaily());
    card.appendChild(lobbyNext(go, GAME));
    card.appendChild(lobbyLinks([
      howLink([
      `Every square needs a whole number from <b>1 to ${MAX_N}</b> that fits <b>both</b> its row rule and its column rule.`,
      "You can only use each number once. Tap a square you've filled to change its number.",
      `You have <b>${GUESSES} guesses</b> for the nine squares.`,
      "At the end you see how rare your answers were, and everyone's favourite for each square.",
      "Easier on Monday, trickier by Saturday.",
    ]),
      { icon: "dice", label: "Practice", cls: "conn-practice", go: () => startPractice() },
    ]));
    const lb = el("div", "mg-board-lb"); card.appendChild(lb);
    renderPuzzleBoard(lb, { game: GAME, day: dayNumber(), preview: true });
    panel.appendChild(card);
  }

  /* ================= GAME ================= */
  function newGame(mode, grid, day) {
    return { mode, day, grid, picks: Array(9).fill(null), wrong: 0, left: GUESSES, over: false, sel: 0, entry: "", startedAt: Date.now(), secs: 0, score: 0 };
  }
  function startDaily() {
    const day = dayNumber();
    g = newGame("daily", gridForDay(day), day);
    const sd = savedDaily();
    if (sd) Object.assign(g, { picks: sd.picks.slice(0, 9), wrong: sd.wrong || 0, left: sd.left ?? GUESSES, over: !!sd.over, fullAt: sd.fullAt || 0, startedAt: sd.startedAt || g.startedAt, secs: sd.secs || 0, score: sd.score || 0 });
    else persist();
    g.sel = g.over ? null : firstEmpty();
    crowd = null;
    buildShell();
    if (g.over) renderResults();
  }
  function startPractice() {
    const seed = (Math.random() * 2 ** 31) >>> 0;
    g = newGame("practice", buildGrid(seed, 1 + Math.floor(Math.random() * 6)), 0);
    crowd = null;
    buildShell();
  }
  const firstEmpty = (from = 0) => { for (let k = 0; k < 9; k++) { const i = (from + k) % 9; if (!g.picks[i]) return i; } return null; };

  function buildShell() {
    panel.innerHTML = ""; infoSel = -1;
    const wrap = el("div", "mg-game");
    wrap.innerHTML = `
      <div class="dojo-toprow">
        <span class="dojo-set">${g.mode === "daily" ? `Maths Grid #${g.day}` : "Practice grid"}</span>
        <span class="dojo-topbtns">
          <button class="icon-btn dojo-icobtn" data-mg="mute" title="Toggle sound" aria-label="Toggle sound"></button>
          <button class="btn ghost" data-mg="menu">Menu</button>
        </span>
      </div>
      <p class="mg-left" aria-live="polite"></p>
      <div class="mg-board" role="grid" aria-label="Maths Grid"></div>
      <p class="mg-info" aria-live="polite"></p>
      <div class="mg-entry"></div>
      <p class="mg-status" aria-live="assertive"></p>
      <div class="mg-actions"></div>
      <div class="mg-results"></div>`;
    panel.appendChild(wrap);
    wrap.querySelector('[data-mg="menu"]').addEventListener("click", () => renderLobby());
    const mute = wrap.querySelector('[data-mg="mute"]');
    const paintMute = () => { mute.textContent = soundOn ? "♪" : "✕"; };
    mute.addEventListener("click", () => { soundOn = !soundOn; paintMute(); });
    paintMute();
    paint();
  }

  const q = (sel) => panel.querySelector(sel);
  function ruleBtn(id, cls) {
    const p = PROP[id];
    const b = el("button", "mg-rule " + cls, escapeHtml(p.label));
    b.addEventListener("click", () => { const info = q(".mg-info"); infoSel = g ? g.sel : -1; if (info) info.innerHTML = `<b>${escapeHtml(p.label)}</b>: ${escapeHtml(p.hint || "")}`; });
    return b;
  }

  function paint() {
    if (!g) return;
    const board = q(".mg-board"); if (!board) return;
    board.innerHTML = "";
    const corner = el("div", "mg-corner", g.over ? (g.mode === "daily" ? "🔢" : "✓") : `<b>${g.left}</b><span>left</span>`);
    board.appendChild(corner);
    g.grid.cols.forEach((id) => board.appendChild(ruleBtn(id, "mg-col")));
    g.grid.rows.forEach((rid, r) => {
      board.appendChild(ruleBtn(rid, "mg-row"));
      for (let c = 0; c < 3; c++) {
        const i = r * 3 + c, n = g.picks[i];
        const cell = el("button", "mg-cell" + (n ? " filled" : "") + (g.sel === i && !g.over ? " sel" : "") + (g.over && !n ? " missed" : ""));
        cell.dataset.i = i;
        cell.setAttribute("aria-label", `${PROP[rid].label} and ${PROP[g.grid.cols[c]].label}${n ? ": " + n : ""}`);
        let inner = n ? `<span class="mg-num">${n}</span>` : g.over ? "<span class=\"mg-num\">—</span>" : "";
        if (g.over && n && crowd) {
          const pc = pctSame(crowd, i, n);
          inner += `<span class="mg-pct ${pc == null || pc === 0 ? "uniq" : pc < 10 ? "rare" : pc < 35 ? "mid" : "pop"}">${pc == null || pc === 0 ? "only you" : pc + "%"}</span>`;
        }
        cell.innerHTML = inner;
        cell.addEventListener("click", () => onCell(i));
        board.appendChild(cell);
      }
    });
    const left = q(".mg-left");
    if (left) left.innerHTML = g.over ? "" : `Guesses left: <b>${g.left}</b> of ${GUESSES} · squares filled: <b>${g.picks.filter(Boolean).length}</b>/9`;
    paintEntry();
    paintActions();
  }

  function onCell(i) {
    if (g.over) { showAnswers(i); return; }
    // A filled square opens again to change its number; tapped twice, it's left as it was.
    g.sel = g.sel === i && g.picks[i] ? firstEmpty() : i; g.entry = ""; setStatus("");
    paint();
  }

  function paintEntry() {
    const box = q(".mg-entry"); if (!box) return;
    box.innerHTML = "";
    const info = q(".mg-info");
    if (!g.over && g.sel == null && info) { infoSel = -1; info.textContent = "All nine are in. Tap a square to change it."; }
    if (g.over || g.sel == null) return;
    const r = Math.floor(g.sel / 3), c = g.sel % 3, was = g.picks[g.sel];
    if (info && infoSel !== g.sel) infoSel = g.sel, info.innerHTML = `${was ? `Change <b>${was}</b>` : "This square"}: <b>${escapeHtml(PROP[g.grid.rows[r]].label)}</b> and <b>${escapeHtml(PROP[g.grid.cols[c]].label)}</b>. ${was ? "Free if the new number fits." : "Tap a rule for a reminder."}`;
    const show = el("div", "mg-typed", g.entry ? escapeHtml(g.entry) : `<span class="muted">1–${MAX_N}</span>`);
    box.appendChild(show);
    const pad = el("div", "mg-pad");
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "Enter"].forEach((k) => {
      const b = el("button", "mg-key" + (k === "Enter" ? " go" : ""), k === "Enter" ? "Enter ✓" : k);
      b.addEventListener("click", () => key(k));
      pad.appendChild(b);
    });
    box.appendChild(pad);
  }
  function paintActions() {
    const box = q(".mg-actions"); if (!box) return;
    box.innerHTML = "";
    if (g.over) return;
    if (g.picks.every(Boolean)) {
      const see = el("button", "btn primary mg-finish", "See my result");
      see.addEventListener("click", () => finish());
      box.appendChild(see);
      return;
    }
    const give = el("button", "btn ghost mg-giveup", "Finish now");
    give.title = "End the game with the squares you have";
    give.addEventListener("click", () => { if (confirm("Finish now? Empty squares score nothing.")) finish(); });
    box.appendChild(give);
  }
  function setStatus(msg, cls = "") { const s = q(".mg-status"); if (s) { s.textContent = msg; s.className = "mg-status " + cls; } }

  function key(k) {
    if (!g || g.over || g.sel == null) return;
    if (k === "⌫" || k === "Backspace") { g.entry = g.entry.slice(0, -1); }
    else if (k === "Enter") { submit(); return; }
    else if (/^\d$/.test(k)) { if (g.entry.length < 3) g.entry = (g.entry + k).replace(/^0+/, ""); fx(sound.tick); }
    paintEntry();
  }

  function submit() {
    const i = g.sel; if (i == null || !g.entry) return;
    const n = parseInt(g.entry, 10);
    if (!(n >= 1 && n <= MAX_N)) { setStatus(`Pick a whole number from 1 to ${MAX_N}.`, "warn"); g.entry = ""; paintEntry(); return; }
    const at = g.picks.indexOf(n);
    if (at >= 0) { setStatus(at === i ? `${n} is already in this square.` : `You've already used ${n}. Tap that square if you'd like to change it.`, "warn"); g.entry = ""; paintEntry(); return; }
    const r = Math.floor(i / 3), c = i % 3;
    const was = g.picks[i], fits = g.grid.answers[i].includes(n);
    // One number that fits swapped for another costs nothing; a miss costs a guess as ever.
    if (!was || !fits) g.left -= 1;
    g.entry = "";
    let missed = false;
    if (fits) {
      const first = !g.picks.some(Boolean);
      g.picks[i] = n; fx(sound.beep);
      setStatus(was ? `✓ ${was} is now ${n}.` : `✓ ${n} fits.${first ? " Tap it to change it." : ""}`, "ok");
      g.sel = firstEmpty(i + 1);
      if (g.sel == null) g.fullAt = Date.now(); // the clock stops here, not at the button
    } else {
      g.wrong += 1; missed = true; fx(sound.buzz);
      setStatus(`✗ ${whyNot(n, g.grid.rows[r], g.grid.cols[c])}`, "bad");
    }
    // All nine in: they can still change one, unless the guesses have gone too.
    if (g.left <= 0) { finish(); return; }
    persist();
    paint();
    if (missed) { const cell = q(`.mg-cell[data-i="${i}"]`); if (cell) cell.classList.add("shake"); }
  }

  function finish() {
    g.over = true; g.sel = null;
    g.secs = Math.round(((g.picks.every(Boolean) && g.fullAt || Date.now()) - g.startedAt) / 1000);
    g.score = scoreOf(g.picks, g.wrong);
    if (g.mode === "daily") {
      const cs = cfg(), today = g.day;
      if (cs.last !== today) { cs.streak = cs.last === today - 1 ? (cs.streak || 0) + 1 : 1; cs.last = today; }
      persist();
    }
    fx(g.picks.every(Boolean) ? sound.fanfare : sound.beep);
    if (g.picks.every(Boolean)) setStatus("");
    const info = q(".mg-info"); if (info) info.textContent = "Tap a square to see its answers.";
    paint();
    renderResults();
  }

  // After the game: tap a square to see every answer (yours and the crowd's favourite).
  function showAnswers(i) {
    const info = q(".mg-info"); if (!info) return;
    const r = Math.floor(i / 3), c = i % 3, all = g.grid.answers[i], mine = g.picks[i];
    const fav = favourite(crowd, i);
    const list = all.map((n) => (n === mine ? `<b class="mg-mine">${n}</b>` : fav && n === fav.n ? `<b class="mg-fav">${n}★</b>` : String(n))).join(", ");
    info.innerHTML = `<b>${escapeHtml(PROP[g.grid.rows[r]].label)}</b> and <b>${escapeHtml(PROP[g.grid.cols[c]].label)}</b>: ${all.length} answer${all.length === 1 ? "" : "s"}: ${list}.` +
      (fav ? ` <span class="mg-favline">Crowd favourite: <b>${fav.n}</b> (${fav.pct}% of players).</span>` : "");
  }

  function shareText() {
    const filled = g.picks.filter(Boolean).length;
    const rows = [0, 1, 2].map((r) => [0, 1, 2].map((c) => { const i = r * 3 + c, n = g.picks[i]; return n ? (crowd ? rarityEmoji(pctSame(crowd, i, n)) : "🟩") : "⬛"; }).join("")).join("\n");
    const og = originality(crowd, g.picks);
    const title = g.mode === "daily" ? `Maths Grid #${g.day}` : "Maths Grid (practice)";
    return `${title} · ${filled}/9 · ${g.score} pts\n${rows}${og != null && crowd.players >= 3 ? `\nOriginality ${og}/100` : ""}\n${shareLink("maths-grid")}`;
  }

  function renderResults() {
    const box = q(".mg-results"); if (!box) return;
    box.innerHTML = "";
    const filled = g.picks.filter(Boolean).length;
    const perfect = filled === 9 && g.wrong === 0;
    box.appendChild(el("p", "conn-res-score", `${filled}/9 squares · ${g.score} points`));
    box.appendChild(el("p", "muted mg-res-sub", perfect ? "🌟 Perfect grid: all nine with no wrong guesses (+100)." : filled === 9 ? `All nine, with ${g.wrong} wrong guess${g.wrong === 1 ? "" : "es"}.` : `${9 - filled} square${9 - filled === 1 ? "" : "s"} left empty. Tap any square to see its answers.`));
    const crowdBox = el("div", "mg-crowd");
    box.appendChild(crowdBox);
    if (g.mode === "daily") crowdBox.innerHTML = supaEnabled ? `<p class="muted">Checking how rare your answers were…</p>` : "";
    else crowdBox.innerHTML = `<p class="muted">Practice grids aren't shared, so there's no crowd to compare with. Tap any square to see its answers.</p>`;

    const btns = el("div", "conn-res-btns");
    const share = el("button", "btn primary", "Share result");
    share.addEventListener("click", async () => {
      const text = shareText();
      track("share", { game: "maths-grid" }); try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(text); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
    });
    const again = el("button", "btn ghost", "Random practice grid");
    again.addEventListener("click", () => startPractice());
    btns.append(share, again);
    box.appendChild(btns);

    if (g.mode === "daily") {
      markDailyDone(GAME, g.score, `${filled}/9`);
      const strip = el("div", "dl-strip-mount"); box.appendChild(strip); renderDailyStrip(strip, GAME);
      const lb = el("div", "mg-board-lb"); box.appendChild(lb);
      let loaded = false;
      renderPuzzleBoard(lb, { game: GAME, day: g.day, score: g.score, secs: g.secs, moves: g.wrong, picks: picksStr(g.picks), onPosted: () => { if (!loaded) { loaded = true; loadCrowd(crowdBox); } } });
      if (!supaEnabled) crowdBox.innerHTML = "";
    }
  }

  async function loadCrowd(box) {
    const rows = await puzzleDayPicks({ game: GAME, day: g.day });
    crowd = crowdFrom(rows, myDeviceId());
    paint();
    box.innerHTML = "";
    if (crowd.players < 1) {
      box.appendChild(el("p", "mg-crowd-note", "🐣 You're the first to finish today's grid, so there's nobody to compare with yet. Come back later to see how rare your answers were."));
    } else {
      const og = originality(crowd, g.picks);
      box.appendChild(el("p", "mg-crowd-head", crowd.players >= 3
        ? `Originality <b>${og}</b>/100 <span class="muted">compared with ${crowd.players} other player${crowd.players === 1 ? "" : "s"} today</span>`
        : `Compared with ${crowd.players} other player${crowd.players === 1 ? "" : "s"} so far today`));
      box.appendChild(el("p", "muted mg-crowd-key", "Each square shows the share of other players who picked the same number. <span class=\"mg-pct uniq\">only you</span> <span class=\"mg-pct rare\">under 10%</span> <span class=\"mg-pct mid\">10–34%</span> <span class=\"mg-pct pop\">35%+</span>. Tap a square for every answer and the crowd's favourite (★)."));
    }
    const refresh = el("button", "btn ghost mg-refresh", "Refresh crowd");
    refresh.addEventListener("click", () => { refresh.disabled = true; loadCrowd(box); });
    box.appendChild(refresh);
  }

  document.addEventListener("keydown", (e) => {
    if (!g || g.over || !q(".mg-board")) return;
    const host = panel.closest("[data-view-panel]");
    if (host && host.hidden) return;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (/^\d$/.test(e.key)) key(e.key);
    else if (e.key === "Backspace") { e.preventDefault(); key("⌫"); }
    else if (e.key === "Enter") { if (e.target.closest && e.target.closest(".mg-finish")) return; e.preventDefault(); key("Enter"); }
    else if (e.key.startsWith("Arrow") && g.sel != null) {
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key];
      let i = g.sel + d; if (i >= 0 && i < 9) { g.sel = i; g.entry = ""; paint(); }
    }
  });

  renderLobby();
}
