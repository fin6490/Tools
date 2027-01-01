// locker.js — Davy's Locker, the daily mystery number. A four-digit number locks the safe:
// pick one of two clue cards, make a guess, and the dials say which digits are right. Six
// goes. The panel of lights has one light for every number it could still be, and they go
// out as you narrow it down. Every number has a story, and a treasure for the shelf.
// The rules are in lockerlogic.js and the numbers in lockerbank.js.
import { el, escapeHtml, playTop } from "./quizkit.js?v=20270102a";
import { getState, save } from "./storage.js?v=20270102a";
import * as sound from "./sound.js?v=20270102a";
import { seaMat, mood } from "./playmat.js?v=20270102a";
import { renderPuzzleBoard } from "./puzzleboard.js?v=20270102a";
import { renderDailyStrip, markDailyDone, dayNumber, lobbyHero } from "./dailies.js?v=20270102a";
import { lobbyStatus, lobbyNext, lobbyLinks, lobbyStats, howLink } from "./lobby.js?v=20270102a";
import { track } from "./track.js?v=20270102a";
import { GOES, CARDS, digits, replay, clash, known, pointsFor } from "./lockerlogic.js?v=20270102a";
import { TREASURES, lockerFor, practiceFor } from "./lockerbank.js?v=20270102a";

const GAME = "locker", ART = "/assets/art/locker/";
const pic = (name) => `${ART}${name}.webp?v=1`;
const CALM = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmt = (n) => n.toLocaleString("en-GB");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SAYS = { 2: "right place", 1: "wrong place", 0: "not in it" };
const CHEER = ["", "First go! Incredible", "Two goes: brilliant", "Three goes: lovely", "Four goes: nicely done", "Five goes: got there", "Six goes: just in time"];
const trophy = (id, cls = "") => `<span class="lk-tr${cls ? " " + cls : ""}" aria-hidden="true" style="--at:${TREASURES.findIndex((t) => t.id === id)}"></span>`;

/* ================= the lights ================= */
// One light for each number from 1,000 to 9,999, two hundred to a row.
const ACROSS = 200, DOWN = 45, EDGE = 4;   // EDGE: room round the outside for a glow
function lightPanel() {
  const box = el("div", "lk-lights"), cv = el("canvas", "lk-canvas"), line = el("p", "lk-left");
  cv.setAttribute("aria-hidden", "true"); box.append(cv, line);
  const on = new Uint8Array(9000).fill(1), out = new Float64Array(9000);   // out: when a light starts to go
  let count = 9000, shown = 9000, raf = 0, until = 0, glow = null, last = 0, win = false;
  const c = cv.getContext("2d");
  const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const size = () => { const w = Math.round(cv.clientWidth * Math.min(3, devicePixelRatio || 1)); if (w && cv.width !== w) { cv.width = w; cv.height = Math.round(w * (DOWN + 2 * EDGE) / (ACROSS + 2 * EDGE)); glow = null; } return cv.width / (ACROSS + 2 * EDGE); };
  // The fewer there are, the bigger they glow.
  const reach = () => Math.min(11, Math.max(1.5, 13 / Math.pow(Math.max(1, count), 0.34)));
  function sprite(col) {
    const s = document.createElement("canvas"); s.width = s.height = 64; const x = s.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#fff"); g.addColorStop(0.16, "#fff"); g.addColorStop(0.3, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return s;
  }
  function draw(now) {
    const u = size(); if (!u) return;
    if (!glow) glow = [sprite("rgba(90,240,255,.75)"), sprite("rgba(255,205,80,.8)")];
    c.clearRect(0, 0, cv.width, cv.height);
    const few = count <= 200, r = reach() * u, s = Math.max(1, u * 0.66), pad = (u - s) / 2;
    for (let i = 0; i < 9000; i++) {
      let a = 1;
      if (!on[i]) { if (!out[i]) continue; const t = (now - out[i]) / 380; if (t >= 1) { out[i] = 0; continue; } a = t <= 0 ? 1 : (1 - t) * (1 - t); }
      const h = rnd(i), x = (i % ACROSS + EDGE) * u, y = (Math.floor(i / ACROSS) + EDGE) * u, gold = win || h > 0.86;
      if (few && on[i]) {
        c.globalCompositeOperation = "lighter"; c.globalAlpha = CALM() ? 1 : 0.78 + 0.22 * Math.sin(now / 420 + h * 40);
        const q = r * (win ? 1.5 : 1); c.drawImage(glow[gold ? 1 : 0], x + u / 2 - q, y + u / 2 - q, q * 2, q * 2); c.globalCompositeOperation = "source-over";
      } else {
        c.globalAlpha = a * (0.55 + 0.45 * rnd(i + 99)); c.fillStyle = gold ? "#ffd66b" : "#6fe9f7"; c.fillRect(x + pad, y + pad, s, s);
      }
    }
    c.globalAlpha = 1;
  }
  function loop(now) {
    raf = 0; if (!cv.isConnected) return;
    const busy = now < until;
    if (busy || now - last > 60) { last = now; draw(now); }
    if (shown !== count) { shown += Math.sign(count - shown) * Math.max(1, Math.ceil(Math.abs(count - shown) * 0.16)); words(); }
    if (busy || shown !== count || (count <= 200 && !CALM())) raf = requestAnimationFrame(loop);
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const words = () => { line.innerHTML = `<b>${fmt(shown)}</b> ${shown === 1 ? "number" : "numbers"} left`; };
  if (typeof ResizeObserver === "function") new ResizeObserver(() => { last = 0; go(); }).observe(cv);
  words();
  return { node: box,
    // Leave only these on. `now`: no fading, for a game that's being picked up again.
    show(cands, now = false) {
      const keep = new Uint8Array(9000), t = performance.now(); cands.forEach((n) => { keep[n - 1000] = 1; });
      for (let i = 0; i < 9000; i++) if (on[i] && !keep[i]) { on[i] = 0; if (!now && !CALM()) out[i] = t + rnd(i + 7) * 420; } else if (keep[i]) on[i] = 1;
      count = cands.length; if (now || CALM()) { shown = count; words(); } until = t + 900; go();
    },
    win(ans) { win = true; this.show([ans]); box.classList.add("won"); },
  };
}

/* ================= the game ================= */
export function initLocker(root) {
  const panel = root.querySelector(".locker-panel");
  if (!panel) return;
  const soundOn = getState().soundOn !== false;
  const fx = (fn) => { mood(panel, fn); if (soundOn) try { fn(); } catch { /* no sound */ } };
  const play = (...notes) => { if (soundOn) sound.notes(notes); };
  const cfg = () => { const s = getState(); if (!s.locker) s.locker = { streak: 0, last: 0, played: 0, solved: 0, dist: [0, 0, 0, 0, 0, 0, 0], got: [] }; return s.locker; };
  const savedDaily = () => { const d = cfg().daily; return d && d.day === dayNumber() ? d : null; };
  // The days whose lockers you've opened say which treasures you have, and how many.
  const shelf = () => { const n = {}; (cfg().got || []).forEach((d) => { const t = lockerFor(+d).treasure; n[t] = (n[t] || 0) + 1; }); return n; };

  let g = null;   // the game in play
  const persist = () => { if (g && g.mode === "daily") { cfg().daily = { day: g.day, moves: g.moves, ms: Math.round(g.ms), secs: g.secs, over: g.over, won: g.won, score: g.score }; save(); } };

  function newGame(mode, seed, was) {
    g = { mode, day: mode === "daily" ? seed : 0, ...(mode === "daily" ? lockerFor(seed) : practiceFor(seed)), moves: was ? was.moves.map((m) => ({ ...m })) : [],
      ms: (was && was.ms) || 0, secs: (was && was.secs) || 0, over: !!(was && was.over), won: !!(was && was.won), score: (was && was.score) || 0 };
  }

  /* ---------- the start screen ---------- */
  function renderLobby() {
    panel.innerHTML = ""; g = null;
    const today = dayNumber(), sd = savedDaily(), done = !!(sd && sd.over), cs = cfg(), n = Object.keys(shelf()).length;
    const card = el("div", "lk-lobby");
    card.appendChild(lobbyHero("locker"));
    card.appendChild(el("h2", "dojo-title", `Davy's Locker <span class="dojo-title-sub">(mystery number)</span>`));
    if (!done) card.appendChild(el("p", "dojo-lede", "Pick a clue. Make a guess. Six goes to open the locker."));
    card.appendChild(lobbyStatus({ done: done ? (sd.won ? `Opened in ${goWord(sd.moves.length)} today: ${sd.score} points` : `Done today: ${sd.score} points`) : "", streak: cs.streak }));
    const go = el("button", "btn primary dojo-begin", done ? "See today's result" : sd && sd.moves.length ? "Carry on" : "Open today's locker");
    go.addEventListener("click", () => {
      if (!done) { fx(() => sound.unlock()); if (!sd) track("daily_start", { game: GAME }); }
      newGame("daily", today, sd); if (!done) persist(); renderGame();
    });
    card.appendChild(lobbyNext(go, GAME));
    card.appendChild(lobbyLinks([
      howLink([
        "The locker opens with a number from 1,000 to 9,999. Digits can repeat.",
        "Before each go, turn over one of two clue cards. You don't get the other one.",
        `After each guess: ${key("2", "right place")} ${key("1", "wrong place")} ${key("0", "not in it")}`,
        "Each light is a number it could still be. They go out as you work it out.",
        "The fewer goes you need, the more points. Every locker you open has a treasure in it.",
      ]),
      cs.played ? { icon: "trophy", label: `Treasures ${n}/${TREASURES.length}`, cls: "lk-shelflink", panel: shelfPanel() } : null,
      { icon: "dice", label: "Practice", cls: "conn-practice", go: () => startPractice() },
    ]));
    if (cs.played) card.appendChild(lobbyStats(`${cs.played} played`, `${cs.solved || 0} opened`));
    panel.appendChild(card);
  }
  const key = (m, words) => `<span class="lk-key"><span class="lk-dial sm m${m}" aria-hidden="true"></span>${words}</span>`;
  const goWord = (n) => ["", "one go", "two goes", "three goes", "four goes", "five goes", "six goes"][n];

  // Everything you've found, and how many goes your lockers took.
  function shelfPanel() {
    const have = shelf(), dist = cfg().dist || [], top = Math.max(1, ...dist.slice(1)), box = el("div", "lk-shelfbox");
    box.innerHTML = `<div class="lk-case">${TREASURES.map((t) => `<div class="lk-slot${have[t.id] ? "" : " none"}">${trophy(t.id)}<span>${have[t.id] ? escapeHtml(t.name) : "?"}${have[t.id] > 1 ? ` <b>×${have[t.id]}</b>` : ""}</span></div>`).join("")}</div>`
      + `<p class="lk-sub">Goes it took you</p><div class="lk-dist">${[1, 2, 3, 4, 5, 6].map((i) => `<span>${i}</span><span class="lk-bar" style="--w:${Math.round(100 * (dist[i] || 0) / top)}%">${dist[i] || 0}</span>`).join("")}</div>`;
    return box;
  }

  function startPractice() {
    fx(() => sound.unlock()); newGame("practice", 1 + Math.floor(Math.random() * 900000), null);
    track("practice_start", { game: GAME }); renderGame();
  }

  // Thinking time. A gap of over 90 seconds (the phone put down) counts as 90.
  let since = 0;
  const lap = () => { if (g && since && !g.over) { const now = Date.now(); g.ms += Math.min(90000, now - since); since = now; } };
  document.addEventListener("visibilitychange", () => { if (document.hidden && g && !g.over && since) { lap(); persist(); } });

  /* ---------- playing ---------- */
  function renderGame() {
    panel.innerHTML = "";
    const me = g, first = !cfg().played, wrap = el("div", "lk-game");
    const top = el("div", "pips-top"); top.appendChild(el("span", "pips-ttl", g.mode === "daily" ? `Davy's Locker #${g.day}` : "Practice locker"));
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => { lap(); persist(); since = 0; renderLobby(); }); top.appendChild(back);
    const lights = lightPanel(), rows = el("div", "lk-rows"), msg = el("p", "lk-msg"), dock = el("div", "lk-dock"), live = el("p", "lk-live");
    live.setAttribute("aria-live", "polite"); msg.setAttribute("role", "status");
    const board = el("div", "lk-board"); board.append(lights.node, rows);
    const res = el("div", "lk-results");
    wrap.append(top, board, msg, dock, live, res);
    seaMat(wrap, "locker", { until: ".lk-results" });
    panel.appendChild(wrap);

    const rowAt = [];
    for (let i = 0; i < GOES; i++) { const r = el("div", "lk-row", `<div class="lk-dials">${'<span class="lk-dial"></span>'.repeat(4)}</div><p class="lk-clue"></p>`); rows.appendChild(r); rowAt.push(r); }
    const dials = (i) => [...rowAt[i].querySelectorAll(".lk-dial")];
    const clueOf = (r) => (r.card === "story" ? g.hint : r.card ? r.text : r.from > 1 ? "No clues left" : "Only one number left!");
    const alive = () => g === me && wrap.isConnected;
    let typed = [], at = 0, busy = false, warned = 0, phase = "", go = null, keys = null;

    function paintRow(i, r, flat = true) {
      const row = rowAt[i]; row.querySelector(".lk-clue").textContent = clueOf(r); row.classList.toggle("story", r.card === "story");
      if (!r.marks) return;
      row.classList.add("done"); if (flat) dials(i).forEach((d, k) => { d.textContent = digits(r.guess)[k]; d.className = `lk-dial m${r.marks[k]}`; });
      row.setAttribute("aria-label", `Go ${i + 1}: ${digits(r.guess).map((d, k) => `${d} ${SAYS[r.marks[k]]}`).join(", ")}`); row.setAttribute("role", "img");
    }
    const say = (html, cls = "") => { msg.innerHTML = html || "&nbsp;"; msg.className = `lk-msg${cls ? " " + cls : ""}`; };
    const LEGEND = `${key("2", "right place")} ${key("1", "wrong place")} ${key("0", "not in it")}`;

    const s0 = replay(g.ans, g.deck, g.moves);
    s0.rows.forEach((r, i) => paintRow(i, r));
    lights.show(s0.cands, true);

    // What's next: two cards to choose from, or the number pad.
    function next(s) {
      if (!alive()) return;
      busy = false;
      if (!s.picking) return pad(s);
      if (s.offer.length > 1) return cards(s);
      // Nothing to choose: one number's left, or there's only one card that would help.
      g.moves.push({ c: s.offer[0] || "" }); persist();
      const t = replay(g.ans, g.deck, g.moves), i = t.rows.length - 1;
      paintRow(i, t.rows[i]); lights.show(t.cands); rowAt[i].classList.add("pop"); play([880, 0], [1174.7, 0.09]); pad(t);
    }

    function cards(s) {
      phase = "cards"; go = keys = null; dock.innerHTML = ""; const i = s.goes;
      rowAt.forEach((r, k) => r.classList.toggle("on", k === i));
      say(i === 0 ? "Pick a clue. You only get one of them." : first && i === 1 ? LEGEND : "Pick a clue");
      const box = el("div", "lk-cards"); box.setAttribute("role", "group"); box.setAttribute("aria-label", "Pick a clue");
      s.offer.forEach((id, k) => {
        const story = id === "story", q = story ? "What's its story?" : CARDS[id][1], eg = story ? "" : CARDS[id][3] || "";
        const b = el("button", `lk-card${story ? " story" : ""}`, `<span class="lk-flip"><span class="lk-face"><b>${escapeHtml(q)}</b>${eg ? `<small>${escapeHtml(eg)}</small>` : ""}</span><span class="lk-face lk-rev"></span></span>`);
        b.type = "button"; b.style.setProperty("--i", k); b.addEventListener("click", () => turn(id, b, box, i)); box.appendChild(b);
      });
      dock.appendChild(box);
      if (i && matchMedia("(pointer: fine)").matches) box.firstChild.focus({ preventScroll: true });
    }

    async function turn(id, b, box, i) {
      if (busy) return; busy = true; lap();
      g.moves.push({ c: id }); persist();
      const s = replay(g.ans, g.deck, g.moves), r = s.rows[i];
      b.querySelector(".lk-rev").innerHTML = `<b>${escapeHtml(clueOf(r))}</b>`;
      box.classList.add("picked"); b.classList.add("up"); play([587.3, 0], [880, 0.1]);
      live.textContent = `${clueOf(r)}. ${fmt(s.cands.length)} numbers left.`;
      await wait(CALM() ? 500 : 620); if (!alive()) return;
      paintRow(i, r); rowAt[i].classList.add("pop"); lights.show(s.cands); if (s.cands.length < r.from) dim();
      await wait(CALM() ? 500 : 780); if (!alive()) return;
      busy = false; pad(s);
    }
    // Lights going out.
    const dim = () => play([1318.5, 0, 0.3, 0.05, "sine"], [1046.5, 0.08, 0.3, 0.05, "sine"], [784, 0.16, 0.3, 0.05, "sine"], [587.3, 0.24, 0.4, 0.05, "sine"]);

    function pad(s) {
      phase = "pad"; typed = []; at = 0; warned = 0; dock.innerHTML = ""; const i = s.rows.length - 1, k = known(s.rows);
      rowAt.forEach((r, j) => r.classList.toggle("on", j === i));
      say(i === 0 ? "Now guess a number that fits" : first ? LEGEND : "");
      const box = el("div", "lk-pad"); keys = [];
      ["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0"].forEach((x) => {
        const b = el("button", `lk-k${k[x] === undefined || x === "⌫" ? "" : ` k${k[x]}`}`, x); b.type = "button";
        b.setAttribute("aria-label", x === "⌫" ? "Delete" : k[x] === undefined ? x : `${x}, ${k[x] ? "in it" : "not in it"}`);
        b.addEventListener("pointerdown", (e) => e.preventDefault()); b.addEventListener("click", () => press(x)); box.appendChild(b); keys.push(b);
      });
      go = el("button", "lk-k go", "Guess"); go.type = "button"; go.addEventListener("pointerdown", (e) => e.preventDefault()); go.addEventListener("click", guess); box.appendChild(go);
      dock.appendChild(box); draw();
      dials(i).forEach((d, n) => { d.onclick = () => { if (phase === "pad" && !busy && rowAt[i].classList.contains("on") && !rowAt[i].classList.contains("done")) { at = n; draw(); } }; });
    }
    const cur = () => g.moves.length - 1;
    function draw() {
      dials(cur()).forEach((d, n) => { d.textContent = typed[n] ?? ""; d.className = `lk-dial${typed[n] === undefined ? "" : " in"}${n === at ? " at" : ""}`; });
      const full = [0, 1, 2, 3].every((n) => typed[n] !== undefined); go.classList.toggle("ready", full); go.textContent = warned ? "Guess anyway" : "Guess"; go.classList.toggle("warn", !!warned);
    }
    function press(x) {
      if (busy || phase !== "pad") return;
      if (warned) { warned = 0; say(""); }
      if (x === "⌫") { if (typed[at] !== undefined) typed[at] = undefined; else if (at > 0) { at = Math.min(3, at - 1); typed[at] = undefined; } }
      else {
        if (at === 0 && x === "0") { say("It never starts with 0", "warn"); return; }
        if (at > 3) return;
        typed[at] = x; const gap = [0, 1, 2, 3].find((n) => n > at && typed[n] === undefined) ?? [0, 1, 2, 3].find((n) => typed[n] === undefined); at = gap ?? 4;
        play([659.3, 0, 0.07, 0.05]);
      }
      draw();
    }

    async function guess() {
      if (busy || phase !== "pad") return;
      const i = cur(); if ([0, 1, 2, 3].some((n) => typed[n] === undefined)) { say("Four digits, please", "warn"); wiggle(rowAt[i]); return; }
      const n = +typed.join(""), before = replay(g.ans, g.deck, g.moves);
      if (before.rows.some((r) => r.guess === n)) { say("You've tried that one", "warn"); wiggle(rowAt[i]); return; }
      const why = clash(before.rows, n);
      if (why && warned !== n) {
        warned = n; say(why.clue ? `That doesn't fit: “${escapeHtml(why.text)}”` : `That can't be it: ${escapeHtml(why.text)}`, "warn"); wiggle(rowAt[why.row]); fx(sound.buzz); draw(); return;
      }
      busy = true; phase = ""; lap(); g.moves[i].g = n; say("");
      const s = replay(g.ans, g.deck, g.moves), r = s.rows[i];
      if (s.over) settle(s); persist();
      dock.classList.add("wait");
      const ds = dials(i), tone = { 2: 1046.5, 1: 698.5, 0: 311.1 };
      for (let k = 0; k < 4; k++) {
        ds[k].className = `lk-dial m${r.marks[k]} turn`; play([tone[r.marks[k]], 0, 0.22, r.marks[k] === "0" ? 0.07 : 0.12]);
        await wait(CALM() ? 60 : 230); if (!alive()) return;
      }
      paintRow(i, r, false); live.textContent = `${rowAt[i].getAttribute("aria-label")}. ${s.won ? "That's it!" : `${fmt(s.cands.length)} numbers left.`}`;
      if (s.won) lights.win(g.ans); else if (!s.over) { lights.show(s.cands); if (s.cands.length < r.clued) dim(); }
      await wait(s.over ? 700 : CALM() ? 300 : 760); if (!alive()) return;
      dock.classList.remove("wait");
      if (s.over) finish(s, false); else next(s);
    }
    const wiggle = (r) => { r.classList.remove("no"); void r.offsetWidth; r.classList.add("no"); };

    // The keyboard: digits, Backspace and Enter; arrows move between the cards or the dials.
    const onKey = (e) => {
      if (!alive()) { document.removeEventListener("keydown", onKey); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || (e.target.matches && e.target.matches("input, textarea, select, [contenteditable]"))) return;
      const side = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (phase === "cards" && side) { const c = [...dock.querySelectorAll(".lk-card")]; c[side < 0 ? 0 : c.length - 1].focus({ preventScroll: true }); e.preventDefault(); }
      if (phase !== "pad") return;
      if (/^\d$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === "Backspace") { press("⌫"); e.preventDefault(); }
      else if (side) { at = Math.max(0, Math.min(3, at + side)); draw(); e.preventDefault(); }
      else if (e.key === "Enter" && !e.target.closest("a, .pips-top")) { guess(); e.preventDefault(); }
    };
    document.addEventListener("keydown", onKey);

    /* ---------- the end ---------- */
    // Written down the moment it's over, before any of the show.
    function settle(s) {
      g.over = true; g.won = s.won; g.score = pointsFor(s.won, s.goes); g.secs = Math.max(1, Math.round(g.ms / 1000));
      if (g.mode === "daily") {
        const cs = cfg();
        if (cs.last !== g.day) {
          cs.streak = cs.last === g.day - 1 ? (cs.streak || 0) + 1 : 1; cs.last = g.day; cs.played = (cs.played || 0) + 1;
          cs.dist = cs.dist || [0, 0, 0, 0, 0, 0, 0]; cs.dist[s.won ? s.goes : 0]++;
          if (s.won) { cs.solved = (cs.solved || 0) + 1; cs.got = [...new Set([...(cs.got || []), String(g.day)])]; }
        }
        markDailyDone(GAME, g.score, s.won ? `${s.goes}/${GOES}` : `X/${GOES}`);
      }
      track(g.mode === "daily" ? "daily_complete" : "practice_finish", { game: GAME, score: g.score });
    }

    async function finish(s, still) {
      phase = "end"; busy = true; since = 0; dock.remove(); msg.remove();
      const have = shelf(), t = TREASURES.find((x) => x.id === g.treasure), fresh = s.won && t && have[t.id] === 1, n = Object.keys(have).length;
      const stage = el("div", `lk-stage${s.won ? " won" : ""}`);
      stage.innerHTML = `<div class="lk-safe"><i class="lk-rays"></i><img class="lk-body" src="${pic("body")}" alt="" width="860" height="860">${s.won && t ? `<img class="lk-prize" src="${pic(t.id)}" alt="${escapeHtml(t.name)}" width="360" height="360">` : ""}`
        + `<div class="lk-door"><img src="${pic("door")}" alt="" width="860" height="860">${digits(g.ans).map((d, k) => `<b style="--k:${k}">${d}</b>`).join("")}<img class="lk-wheel" src="${pic("door")}" alt="" width="860" height="860"></div></div>`;
      const won = s.rows[s.rows.length - 1], lefts = [9000, ...s.rows.filter((r) => r.guess !== g.ans).map((r) => r.left)].filter((x, i, a) => x !== a[i - 1]);
      const luck = !s.won ? "" : won.clued === 1 ? "Pure logic: it was the only number left." : `${won.clued > 9 ? "What a guess!" : "Lucky guess!"} It could still have been ${fmt(won.clued)} numbers.`;
      const words = el("div", "lk-words", `<p class="lk-cheer">${s.won ? CHEER[s.goes] : "It stayed shut. The number was"}</p><p class="lk-num">${g.ans}</p><p class="lk-story">${escapeHtml(g.story)}</p>`
        + `<p class="lk-luck">${luck}</p><p class="lk-funnel" aria-label="Numbers left after each go">${lefts.map((x) => `<span>${fmt(x)}</span>`).join('<i aria-hidden="true">›</i>')}${s.won ? '<i aria-hidden="true">›</i><span>open!</span>' : ""}</p>`
        + (t && g.mode === "daily" ? `<p class="lk-found">${s.won ? (fresh ? `<b>${escapeHtml(t.name)}</b> found! Treasure ${n} of ${TREASURES.length}` : `Another <b>${escapeHtml(t.name.toLowerCase())}</b> for the shelf`) : `You'll get another chance at the ${escapeHtml(t.name.toLowerCase())}`}</p><div class="lk-shelf">${TREASURES.map((x) => trophy(x.id, `${have[x.id] ? "" : "none"}${s.won && x.id === t.id ? " new" : ""}`)).join("")}</div>` : ""));
      const mine = el("button", "dd-textbtn lk-mine", "See my goes"); mine.type = "button"; mine.addEventListener("click", () => { rows.hidden = !rows.hidden; mine.textContent = rows.hidden ? "See my goes" : "Hide my goes"; });
      const swap = () => { lights.node.remove(); rows.hidden = true; board.append(stage, words, mine, rows); if (!still && wrap.getBoundingClientRect().top < 0) playTop(wrap); };
      if (still || CALM()) { stage.classList.add("still", ...(s.won ? ["open", "up"] : [])); words.classList.add("in"); swap(); if (!still) fx(s.won ? sound.fanfare : sound.storm); results(s); return; }
      // The show: the number goes in, the wheel turns, the door swings open and up it comes. A tap skips to the end.
      await Promise.all([...stage.querySelectorAll("img")].map((im) => Promise.race([im.decode ? im.decode().catch(() => {}) : 0, wait(900)]))); if (!alive()) return;
      swap(); let skip = false; const hold = async (ms) => { for (let d = 0; d < ms && !skip; d += 40) await wait(40); return alive(); };
      stage.addEventListener("click", () => { skip = true; });
      const ds = [...stage.querySelectorAll(".lk-door b")];
      if (!(await hold(260))) return;
      for (const d of ds) { d.classList.add("in"); if (!skip) play([440, 0, 0.06, 0.12, "square"]); if (!(await hold(130))) return; }
      if (s.won) {
        stage.classList.add("spin"); if (!skip) play(...Array.from({ length: 7 }, (_, k) => [330 + k * 22, k * 0.085, 0.05, 0.06, "square"])); if (!(await hold(720))) return;
        stage.classList.add("open"); if (!skip) { play([92, 0, 0.8, 0.07, "sawtooth"], [104, 0.25, 0.6, 0.05, "sawtooth"]); } if (!(await hold(480))) return;
        stage.classList.add("up"); fx(sound.fanfare); if (!(await hold(620))) return;
      } else { stage.classList.add("shut"); fx(sound.buzz); if (!(await hold(500))) return; }
      words.classList.add("in"); if (!(await hold(900))) return;
      results(s);
    }

    function results(s) {
      res.appendChild(el("p", "conn-res-score", s.won ? `Opened in ${s.goes} · ${g.score} points` : `${g.score} points`));
      if (g.mode !== "daily") {
        const btns = el("div", "conn-res-btns"), again = el("button", "btn primary", "Another practice locker"); again.addEventListener("click", () => startPractice()); btns.append(again); res.appendChild(btns); return;
      }
      const strip = el("div", "dl-strip-mount"); res.appendChild(strip); renderDailyStrip(strip, GAME);
      const lb = el("div", "ea-board-lb"); res.appendChild(lb);
      renderPuzzleBoard(lb, { game: GAME, day: g.day, score: g.score, secs: g.secs, moves: s.goes });
    }

    if (g.over) finish(s0, true); else { since = Date.now(); next(s0); }
  }

  renderLobby();
}
