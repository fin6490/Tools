// angle.js — Daily Angle: guess the angle in six tries. One angle a day (the same
// for everyone), drawn as two rays at a random tilt, so you can't just line it up
// with the page edge — you have to estimate. Each guess tells you how close you
// are (Scorching / Hot / Warm / Cool / Cold) and whether the real angle is bigger
// or smaller. Hit it exactly to win. After the game every guess is drawn on the
// diagram so you can see your estimates, with a short note on the angle type.
// Practice mode deals endless random angles and has a protractor overlay for
// learning. Seeded by date, resumes on refresh, one go a day, shared daily board.
import { el, escapeHtml } from "./quizkit.js?v=20261217p";
import { getState, save } from "./storage.js?v=20261217p";
import * as sound from "./sound.js?v=20261217p";
import { renderPuzzleBoard, displayName } from "./puzzleboard.js?v=20261217p";
import { renderDailyStrip, markDailyDone, dayNumber, lobbyHero, howToPlay } from "./dailies.js?v=20261217p";
import { enabled as supaEnabled, puzzleDayRows, submitPuzzleScore, myDeviceId } from "./supa.js?v=20261217p";
import { renderAngle2, ANGLE2_DAY } from "./angle2.js?v=20261217p";
import { track, shareLink } from "./track.js?v=20261217p";

const MAX_GUESSES = 6;

/* ---------- seeded RNG (shared daily) ---------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const dateSeed = () => { const d = new Date(); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
// Local-calendar day number of a yyyymmdd seed (1 = 1 Jan 2026). From day
// ANGLE2_DAY (20 Dec 2026) the daily is the four-round game in angle2.js.
const localDayOf = (seed) => { const y = Math.floor(seed / 10000), m = Math.floor(seed / 100) % 100, d = seed % 100; return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 0, 1)) / 86400000) + 1; };
const todayIsGen2 = () => localDayOf(dateSeed()) >= ANGLE2_DAY;

// "How everyone did today": a bar per round-1 result (1–6 guesses, X = missed)
// from today's posted scores, with your own bar highlighted. Falls back to this
// device's own record when offline or nobody else has played yet.
async function renderEveryone(mount, { gen, myBucket, personal }) {
  const draw = (counts, title, note) => {
    const mx = Math.max(1, ...counts), total = counts.reduce((a, b) => a + b, 0);
    mount.innerHTML = "";
    mount.appendChild(el("p", "ang-dist-ttl", title));
    const dist = el("div", "ang-dist");
    counts.forEach((n, i) => {
      const pct = total ? Math.round(n / total * 100) : 0;
      const row = el("div", "ang-distrow" + (i === myBucket ? " mine" : ""));
      row.innerHTML = `<span class="ang-distk">${i < MAX_GUESSES ? i + 1 : "X"}</span><span class="ang-distbar" style="width:${Math.max(10, Math.round(n / mx * 100))}%">${pct}%${i === myBucket ? " · you" : ""}</span>`;
      dist.appendChild(row);
    });
    mount.appendChild(dist);
    if (note) mount.appendChild(el("p", "ang-dist-note muted", note));
  };
  const counts = new Array(MAX_GUESSES + 1).fill(0);
  let rows = [];
  if (supaEnabled) rows = await puzzleDayRows({ game: "angle", day: dayNumber() });
  const me = myDeviceId();
  let mine = false;
  rows.forEach((r) => {
    const mv = +r.moves || 0, sc = +r.score || 0;
    // gen 1 posted the guess count with a miss scoring under 200; gen 2 posts 7 for a miss
    const won = gen === 2 ? mv >= 1 && mv <= MAX_GUESSES : sc >= 200 && mv >= 1 && mv <= MAX_GUESSES;
    counts[won ? mv - 1 : MAX_GUESSES] += 1;
    if (r.device_id === me) mine = true;
  });
  if (!mine && myBucket != null) counts[myBucket] += 1;   // your post may still be on its way
  const total = counts.reduce((a, b) => a + b, 0);
  if (total >= 2) draw(counts, `How everyone did today · ${total} players`, "Round 1: guesses needed to find the angle.");
  else if (personal) draw(personal, "Your games so far", "Everyone's results appear here as more people play today.");
}

// The puzzle for a seed: the angle (1–359, never exactly 90/180/270 — too easy)
// and the tilt of the first ray, so the picture is never squared to the page.
export function anglePuzzle(seed) {
  const rng = mulberry32((seed >>> 0) ^ 0x5eed1e);
  let deg = 0;
  for (let i = 0; i < 20 && (!deg || deg % 90 === 0); i++) deg = 1 + Math.floor(rng() * 359);
  const tilt = Math.floor(rng() * 360);
  return { seed, deg, tilt };
}

// Closeness bands (our own scale). d = |guess − answer| in degrees.
const BANDS = [
  { max: 0, key: "hit", label: "Bang on!", emo: "🎯" },
  { max: 5, key: "scorch", label: "Scorching", emo: "🔥" },
  { max: 15, key: "hot", label: "Hot", emo: "🟧" },
  { max: 30, key: "warm", label: "Warm", emo: "🟨" },
  { max: 60, key: "cool", label: "Cool", emo: "🟦" },
  { max: Infinity, key: "cold", label: "Cold", emo: "⬜" },
];
export const bandFor = (guess, answer) => BANDS.find((b) => Math.abs(guess - answer) <= b.max);

// Points: a solve scores 1000 on the first guess, −120 per extra guess, minus a
// small time penalty (−1 per 3s, capped at 300), never below 200. A miss still
// earns a little for how close the best guess got (up to 180).
export function scoreAngle(won, guesses, answer, secs) {
  if (won) return Math.max(200, 1000 - (guesses.length - 1) * 120 - Math.min(300, Math.floor((secs || 0) / 3)));
  const best = guesses.reduce((m, g) => Math.min(m, Math.abs(g - answer)), 360);
  return Math.max(0, 180 - best * 6);
}

function angleType(d) {
  if (d < 90) return { name: "acute", note: "An acute angle — smaller than a right angle (90°)." };
  if (d < 180) return { name: "obtuse", note: "An obtuse angle — between a right angle (90°) and a straight line (180°)." };
  return { name: "reflex", note: `A reflex angle — more than a straight line. The angle on the other side is 360° − ${d}° = ${360 - d}°.` };
}

/* ---------- drawing ---------- */
const CX = 150, CY = 150, RAY = 122, ARC = 36;
const pt = (deg, r) => { const a = deg * Math.PI / 180; return [CX + r * Math.cos(a), CY - r * Math.sin(a)]; };
const f = (n) => n.toFixed(1);

// SVG for an angle: ray A at `tilt`, ray B at tilt + deg (anticlockwise), the
// marked sector between them, optional guess rays and protractor ring.
function angleSvg({ deg, tilt }, { ghosts = [], protractor = false } = {}) {
  const [ax, ay] = pt(tilt, RAY), [bx, by] = pt(tilt + deg, RAY);
  const [s1x, s1y] = pt(tilt, ARC), [s2x, s2y] = pt(tilt + deg, ARC);
  const large = deg > 180 ? 1 : 0;
  let ring = "";
  if (protractor) {
    for (let k = 0; k < 360; k += 10) {
      const major = k % 30 === 0;
      const [x1, y1] = pt(tilt + k, 132), [x2, y2] = pt(tilt + k, major ? 144 : 139);
      ring += `<line class="ang-tick${major ? " major" : ""}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`;
      if (major) { const [lx, ly] = pt(tilt + k, 120); ring += `<text class="ang-ticklbl" x="${f(lx)}" y="${f(ly)}">${k}</text>`; }
    }
  }
  const ghostRays = ghosts.map((g) => { const [gx, gy] = pt(tilt + g.deg, RAY - 6); return `<line class="ang-ghost ang-${g.band}" x1="${CX}" y1="${CY}" x2="${f(gx)}" y2="${f(gy)}"><title>${g.deg}°</title></line>`; }).join("");
  return `<svg class="ang-svg" viewBox="0 0 300 300" role="img" aria-label="An angle between two rays">
    ${ring}
    <path class="ang-sector" d="M${CX} ${CY} L${f(s1x)} ${f(s1y)} A${ARC} ${ARC} 0 ${large} 0 ${f(s2x)} ${f(s2y)} Z"/>
    <path class="ang-arc" d="M${f(s1x)} ${f(s1y)} A${ARC} ${ARC} 0 ${large} 0 ${f(s2x)} ${f(s2y)}"/>
    ${ghostRays}
    <line class="ang-ray" x1="${CX}" y1="${CY}" x2="${f(ax)}" y2="${f(ay)}"/>
    <line class="ang-ray" x1="${CX}" y1="${CY}" x2="${f(bx)}" y2="${f(by)}"/>
    <circle class="ang-vertex" cx="${CX}" cy="${CY}" r="5"/>
  </svg>`;
}

export const ANGLE_TEST = { anglePuzzle, bandFor, scoreAngle, angleSvg };

export function initAngle(root) {
  const panel = root.querySelector(".angle-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };

  const cfg = () => {
    const s = getState(); if (!s.angle) s.angle = {};
    const d = s.angle;
    if (typeof d.played !== "number") d.played = 0;
    if (typeof d.solved !== "number") d.solved = 0;
    if (typeof d.streak !== "number") d.streak = 0;
    if (typeof d.lastWin !== "number") d.lastWin = 0;
    if (!Array.isArray(d.dist) || d.dist.length !== MAX_GUESSES + 1) d.dist = new Array(MAX_GUESSES + 1).fill(0);
    if (typeof d.game !== "object") d.game = null; // { seed, guesses, over, won, startedAt, secs, score }
    return d;
  };

  let puzzle = null, state = null, protractor = false;
  const persist = () => { if (state && !state.practice) { cfg().game = state; save(); } };

  function startGame(practice) {
    const seed = practice ? ((Math.floor(Math.random() * 2 ** 31) >>> 0) || 11) : dateSeed();
    puzzle = anglePuzzle(seed);
    state = { seed, guesses: [], over: false, won: false, practice: !!practice, startedAt: Date.now(), gen: practice || todayIsGen2() ? 2 : 1 };
    protractor = false;
    if (!practice) { cfg().game = state; cfg().played += 1; save(); }
    renderGame();
  }
  function resumeOrLobby() {
    const d = cfg();
    if (d.game && d.game.seed === dateSeed() && !d.game.practice) { state = d.game; puzzle = anglePuzzle(state.seed); renderGame(); return; }
    renderLobby();
  }

  /* ---------- lobby ---------- */
  function renderLobby() {
    panel.innerHTML = "";
    const card = el("div", "ang-lobby");
    card.appendChild(lobbyHero("angle"));
    card.appendChild(el("p", "dojo-eyebrow", "Maths · daily puzzle"));
    card.appendChild(el("h2", "dojo-title", "Daily Angle"));
    card.appendChild(el("p", "dojo-lede", "How big is today's angle? You get six guesses. Then play on for up to 1000 points."));
    const d = cfg();
    const doneToday = d.game && d.game.seed === dateSeed() && d.game.over;
    const go = el("button", "btn primary dojo-begin", doneToday ? "See today's result" : d.game && d.game.seed === dateSeed() ? (d.game.r1Over ? "Play the other rounds" : "Carry on with today's angle") : "▶ Play today's angle");
    go.addEventListener("click", () => { fx(sound.beep); if (doneToday || (d.game && d.game.seed === dateSeed())) resumeOrLobby(); else startGame(false); });
    card.appendChild(go);
    const strip = el("div", "dl-strip-mount"); card.appendChild(strip); renderDailyStrip(strip, "angle");
    card.appendChild(howToPlay([
      "<b>Guess</b> the angle in six tries. Each guess says how close you are, and whether it's bigger or smaller. That's today's puzzle done; the other three rounds are for more points.",
      "<b>Draw</b> three angles by eye.",
      "Pick the <b>bigger</b> of two angles as they get closer and closer.",
      "<b>Spot it</b>: four close angles, which one is the number?",
      "Up to 1000 points in all. It's the same four rounds for everyone, and new every day.",
    ]));
    const sr = el("div", "conn-stats");
    const tile = (v, l) => `<div class="conn-stat"><span class="conn-stat-v">${v}</span><span class="conn-stat-l">${l}</span></div>`;
    sr.innerHTML = tile(d.played, "Played") + tile(d.solved, "Solved") + tile(d.streak || 0, "Streak");
    card.appendChild(sr);
    const practice = el("button", "btn ghost conn-practice", "Practice all four rounds (not scored)");
    practice.addEventListener("click", () => { fx(sound.beep); startGame(true); });
    card.appendChild(practice);
    const lbMount = el("div", "ang-board-lb"); card.appendChild(lbMount);
    renderPuzzleBoard(lbMount, { game: "angle", day: dayNumber(), preview: true });
    panel.appendChild(card);
  }

  // Count today's puzzle once: the guess chart, solved and the day streak.
  function countDaily() {
    if (state.practice || state.counted) return;
    const d = cfg();
    state.counted = true;
    d.dist[state.won ? state.guesses.length - 1 : MAX_GUESSES] += 1;
    if (state.won) d.solved += 1;
    const today = dateSeed(); const y = new Date(); y.setUTCDate(y.getUTCDate() - 1); const yday = y.getUTCFullYear() * 10000 + (y.getUTCMonth() + 1) * 100 + y.getUTCDate();
    d.streak = d.lastWin === yday ? (d.streak || 0) + 1 : (d.lastWin === today ? d.streak : 1);
    d.lastWin = today;
    persist(); save();
  }
  // Round 1 is a whole game in under a minute, so it goes on the board straight
  // away; playing on posts again with the higher score (boards keep the best).
  function bankRound1() {
    if (state.practice || state.over || state.seed !== dateSeed()) return;
    countDaily();
    const day = dayNumber(), key = `spindeck.lb.angle.${day}`;
    markDailyDone("angle", state.p1 || 0, `${state.p1 || 0}/1000`);
    try { if (!supaEnabled || localStorage.getItem(key) || localStorage.getItem(key + ".r1")) return; localStorage.setItem(key + ".r1", "1"); } catch { return; }
    submitPuzzleScore({ game: "angle", name: displayName(), score: state.p1 || 0, secs: Math.round((Date.now() - (state.startedAt || Date.now())) / 1000), moves: state.won ? state.guesses.length : MAX_GUESSES + 1, day })
      .catch(() => { try { localStorage.removeItem(key + ".r1"); } catch {} });
  }

  /* ---------- four-round game (gen 2) ---------- */
  function renderGame2() {
    renderAngle2({
      panel, state, persist, fx,
      helpers: { anglePuzzle, angleSvg, bandFor, angleType },
      title: state.practice ? "Daily Angle · practice" : "Daily Angle #" + dayNumber(),
      onBack: () => renderLobby(),
      // Under round 1's result: it's on the board, how everyone did, and the next daily.
      onRound1: (after, more) => {
        bankRound1();
        after.appendChild(el("p", "a2-banked", supaEnabled ? "✓ Today's Angle is done and on the board. The other rounds add up to 600 more points." : "✓ Today's Angle is done. The other rounds add up to 600 more points."));
        const strip = el("div", "dl-strip-mount"); after.appendChild(strip);
        const ev = el("div", "ang-everyone"); more.appendChild(ev);
        renderEveryone(ev, { gen: 2, myBucket: state.won ? state.guesses.length - 1 : MAX_GUESSES, personal: cfg().dist }); renderDailyStrip(strip, "angle");
      },
      onFinish: (body, share) => {
        const d = cfg();
        countDaily();
        const res = el("div", "ang-results");
        res.appendChild(el("p", "conn-res-ttl", state.practice ? "Practice done!" : "Today's angles done!"));
        res.appendChild(el("p", "conn-res-score", `${state.score} / 1000 points`));
        const names = share.names || ["📐 Guess", "✏️ Draw", "⚖️ Bigger?", "🧮 Find x"], maxes = [400, 300, 150, 150];
        const tbl = el("div", "a2-sum");
        tbl.innerHTML = share.rounds.map((p, i) => `<span class="a2-sum-k">${names[i]}</span><span class="a2-sum-bar"><span style="width:${Math.round(p / maxes[i] * 100)}%"></span></span><span class="a2-sum-v">${p}<small>/${maxes[i]}</small></span>`).join("");
        res.appendChild(tbl);
        const title = state.practice ? "Daily Angle (practice)" : "Daily Angle #" + dayNumber();
        const shareText = `${title} · ${state.score}/1000\n${share.line1}\n${share.line2}\n${shareLink("daily-angle")}`;
        const btns = el("div", "conn-res-btns");
        if (!state.practice) {
          const sh = el("button", "btn primary", "Share result");
          sh.addEventListener("click", async () => {
            track("share", { game: "angle" }); try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return; }
            try { await navigator.clipboard.writeText(shareText); sh.textContent = "Copied ✓"; setTimeout(() => (sh.textContent = "Share result"), 1600); } catch { sh.textContent = "Copy failed"; }
          });
          btns.appendChild(sh);
        }
        const pr = el("button", state.practice ? "btn primary" : "btn ghost", "Practice rounds");
        pr.addEventListener("click", () => startGame(true));
        btns.appendChild(pr);
        res.appendChild(btns);
        res.appendChild(el("pre", "conn-sharegrid", `${share.line1}\n${share.line2}`));
        if (!state.practice) {
          const ev = el("div", "ang-everyone"); res.appendChild(ev);
          renderEveryone(ev, { gen: 2, myBucket: state.won ? state.guesses.length - 1 : MAX_GUESSES, personal: d.dist });
          markDailyDone("angle", state.score || 0, `${state.score}/1000`);
          const strip = el("div", "dl-strip-mount"); res.appendChild(strip); renderDailyStrip(strip, "angle");
        }
        const lb = el("div", "ang-board-lb"); res.appendChild(lb);
        renderPuzzleBoard(lb, { game: "angle", day: dayNumber(), score: state.score || 0, secs: state.secs || 0, moves: state.won ? state.guesses.length : MAX_GUESSES + 1, practice: state.practice });
        body.appendChild(res);
      },
    });
  }

  /* ---------- game ---------- */
  function renderGame() {
    if (state.gen === 2) { renderGame2(); return; }
    panel.innerHTML = "";
    const wrap = el("div", "ang-game");
    const top = el("div", "pips-top");
    top.innerHTML = `<span class="pips-ttl">${state.practice ? "Practice angle" : "Daily Angle #" + dayNumber()}</span>`;
    const back = el("button", "btn ghost", "Back"); back.addEventListener("click", () => renderLobby());
    top.appendChild(back); wrap.appendChild(top);

    const fig = el("div", "ang-fig"); wrap.appendChild(fig);
    const tools = el("div", "ang-tools");
    if (state.practice) {
      const pro = el("button", "btn ghost ang-protbtn", "📐 Protractor");
      pro.addEventListener("click", () => { protractor = !protractor; pro.classList.toggle("on", protractor); drawFig(); });
      tools.appendChild(pro);
    }
    wrap.appendChild(tools);

    const form = el("form", "ang-form");
    form.innerHTML = `<label class="ang-lbl" for="angIn">Your guess</label>
      <div class="ang-inrow">
        <button type="button" class="btn ghost ang-nudge" data-d="-10" aria-label="Minus 10">−10</button>
        <button type="button" class="btn ghost ang-nudge" data-d="-1" aria-label="Minus 1">−1</button>
        <span class="ang-inwrap"><input id="angIn" class="ang-input" type="number" inputmode="numeric" min="1" max="359" step="1" placeholder="?" autocomplete="off" /><span class="ang-deg">°</span></span>
        <button type="button" class="btn ghost ang-nudge" data-d="1" aria-label="Plus 1">+1</button>
        <button type="button" class="btn ghost ang-nudge" data-d="10" aria-label="Plus 10">+10</button>
      </div>
      <button type="submit" class="btn primary ang-go">Guess</button>
      <p class="ang-msg" aria-live="polite"></p>`;
    wrap.appendChild(form);
    const list = el("ol", "ang-guesses"); wrap.appendChild(list);
    const resWrap = el("div", "ang-reswrap"); wrap.appendChild(resWrap);
    panel.appendChild(wrap);

    const input = form.querySelector("#angIn");
    const msg = form.querySelector(".ang-msg");
    const flash = (t, cls) => { msg.className = "ang-msg" + (cls ? " " + cls : ""); msg.textContent = t; };

    function drawFig() {
      const ghosts = state.over ? state.guesses.map((g) => ({ deg: g, band: bandFor(g, puzzle.deg).key })) : [];
      fig.innerHTML = angleSvg(puzzle, { ghosts, protractor: state.practice && protractor });
    }
    function drawList() {
      list.innerHTML = "";
      for (let i = 0; i < MAX_GUESSES; i++) {
        const g = state.guesses[i];
        const li = el("li", "ang-row" + (g == null ? " empty" : ""));
        if (g == null) { li.innerHTML = `<span class="ang-n">${i + 1}</span><span class="ang-g muted">—</span>`; }
        else {
          const b = bandFor(g, puzzle.deg);
          const dir = g === puzzle.deg ? "" : g < puzzle.deg ? `<span class="ang-dir up" title="The angle is bigger">⬆ bigger</span>` : `<span class="ang-dir down" title="The angle is smaller">⬇ smaller</span>`;
          li.className = "ang-row ang-" + b.key;
          li.innerHTML = `<span class="ang-n">${i + 1}</span><span class="ang-g">${g}°</span><span class="ang-band">${b.emo} ${b.label}</span>${dir}`;
        }
        list.appendChild(li);
      }
    }
    function lockForm() { form.querySelectorAll("input,button").forEach((x) => { x.disabled = true; }); }

    form.querySelectorAll(".ang-nudge").forEach((b) => b.addEventListener("click", () => {
      const cur = parseInt(input.value, 10);
      const base = Number.isFinite(cur) ? cur : 180;
      input.value = String(Math.min(359, Math.max(1, base + (+b.dataset.d))));
      input.focus();
    }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (state.over) return;
      const v = parseInt(input.value, 10);
      if (!Number.isFinite(v) || v < 1 || v > 359 || String(v) !== String(input.value).trim().replace(/^0+/, "")) { flash("Enter a whole number of degrees from 1 to 359.", "bad"); input.focus(); return; }
      if (state.guesses.includes(v)) { flash(`You've already tried ${v}°.`, "warn"); input.select(); return; }
      state.guesses.push(v);
      const b = bandFor(v, puzzle.deg);
      if (v === puzzle.deg) { state.won = true; state.over = true; fx(sound.fanfare); }
      else if (state.guesses.length >= MAX_GUESSES) { state.over = true; fx(sound.buzz); }
      else { fx(b.key === "scorch" || b.key === "hot" ? sound.beep : sound.tick); flash(`${b.emo} ${b.label} — it's ${v < puzzle.deg ? "bigger" : "smaller"} than ${v}°.`, b.key); }
      input.value = "";
      persist();
      drawList();
      if (state.over) finish(); else input.focus();
    });

    function finish() {
      state.secs = Math.round((Date.now() - (state.startedAt || Date.now())) / 1000);
      state.score = scoreAngle(state.won, state.guesses, puzzle.deg, state.secs);
      if (!state.practice) {
        const d = cfg();
        d.dist[state.won ? state.guesses.length - 1 : MAX_GUESSES] += 1;
        if (state.won) {
          d.solved += 1;
          const today = dateSeed(); const y = new Date(); y.setUTCDate(y.getUTCDate() - 1); const yday = y.getUTCFullYear() * 10000 + (y.getUTCMonth() + 1) * 100 + y.getUTCDate();
          d.streak = d.lastWin === yday ? (d.streak || 0) + 1 : (d.lastWin === today ? d.streak : 1);
          d.lastWin = today;
        } else d.streak = 0;
        persist(); save();
      }
      renderResults();
    }

    function renderResults() {
      lockForm(); drawFig();
      resWrap.innerHTML = "";
      const res = el("div", "ang-results");
      const t = angleType(puzzle.deg);
      res.appendChild(el("p", "conn-res-ttl", state.won ? `Got it in ${state.guesses.length}!` : `It was ${puzzle.deg}°`));
      res.appendChild(el("p", "conn-res-sub muted", (state.won ? `${puzzle.deg}° · ` : "") + t.note));
      if (typeof state.score === "number") res.appendChild(el("p", "conn-res-score", `${state.score} points`));
      res.appendChild(el("p", "ang-legend muted", "Your guesses are drawn on the diagram as coloured lines."));

      const line = state.guesses.map((g) => g === puzzle.deg ? "🎯" : bandFor(g, puzzle.deg).emo + (g < puzzle.deg ? "⬆️" : "⬇️")).join(" ");
      const title = state.practice ? "Daily Angle (practice)" : "Daily Angle #" + dayNumber();
      const shareText = `${title} ${state.won ? state.guesses.length : "X"}/${MAX_GUESSES}\n${line}\n${shareLink("daily-angle")}`;
      const btns = el("div", "conn-res-btns");
      const share = el("button", "btn primary", "Share result");
      share.addEventListener("click", async () => {
        track("share", { game: "angle" }); try { if (navigator.share) { await navigator.share({ text: shareText }); return; } } catch { return; }
        try { await navigator.clipboard.writeText(shareText); share.textContent = "Copied ✓"; setTimeout(() => (share.textContent = "Share result"), 1600); } catch { share.textContent = "Copy failed"; }
      });
      const practice = el("button", "btn ghost", "Practice angle");
      practice.addEventListener("click", () => startGame(true));
      btns.append(share, practice);
      res.appendChild(btns);
      res.appendChild(el("pre", "conn-sharegrid", line || "—"));

      if (!state.practice) {
        // How everyone did today (1–6 guesses and X), from today's posted scores.
        const ev = el("div", "ang-everyone"); res.appendChild(ev);
        renderEveryone(ev, { gen: 1, myBucket: state.won ? state.guesses.length - 1 : MAX_GUESSES, personal: cfg().dist });
        markDailyDone("angle", state.score || 0, `${state.won ? state.guesses.length : "X"}/${MAX_GUESSES}`);
        const strip = el("div", "dl-strip-mount"); res.appendChild(strip); renderDailyStrip(strip, "angle");
      }
      const lb = el("div", "ang-board-lb"); res.appendChild(lb);
      renderPuzzleBoard(lb, { game: "angle", day: dayNumber(), score: state.score || 0, secs: state.secs || 0, moves: state.guesses.length, practice: state.practice });
      resWrap.appendChild(res);
    }

    drawFig(); drawList();
    if (state.over) renderResults();
    else setTimeout(() => { try { input.focus({ preventScroll: true }); } catch {} }, 50);
  }

  // "Guess it" on another daily's results (/daily-angle/?go=1) opens on the puzzle itself.
  let go = false;
  try { const q = new URLSearchParams(location.search); if (q.has("go")) { go = true; q.delete("go"); history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash); } } catch {}
  const today = cfg().game;
  if (go && !(today && today.seed === dateSeed() && !today.practice)) startGame(false); else resumeOrLobby();
}
