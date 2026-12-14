// dash.js — Quiz Dash: a geometry-dash-style auto-runner with quiz gates.
// Type a topic; maths topics (times tables, +, −, ÷, squares…) are generated
// locally so the answers are always correct, and everything else is written by
// the Dojo generator (Claude via the Worker). Run and jump the spikes; at each
// glowing gate answer a multiple-choice question — a right answer builds your
// streak and earns powerups, a wrong one (or a spike) costs a heart. The further
// you go the faster, busier AND harder it gets: speed keeps climbing, hazards pack
// in and cluster, and the maths questions scale up level by level. Global board.
// Zero deps, canvas 2D.
import { el, shuffle, escapeHtml, mathHtml, generateSet, allSets } from "./quizkit.js?v=20261214i";
import { SUPPORT } from "./support.js?v=20261214i";
import { getState, save } from "./storage.js?v=20261214i";
import { SUPABASE_ENABLED, promoActive } from "./supa-config.js?v=20261214i";
import { topDashScores, submitDashScore } from "./supa.js?v=20261214i";
import * as sound from "./sound.js?v=20261214i";

const rint = (n) => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n; };

// Difficulty presets. Obstacle spacing and the run between gates scale with the
// player's SPEED (in units of a single jump's horizontal reach), so a faster level
// is a LONGER run with more obstacles you must land between — never a wall you clear
// in one jump. obTight = base group spacing (× reach, floored so you always land);
// gateReach = how many jump-reaches of running (and obstacles) between questions.
// Speed still accelerates each level and clusters still grow (double/triple/quad).
const DIFF = {
  chill:  { label: "Chill",  speed: 205, maxSpeed: 560, lvlGain: 20, gateGain: 11, obTight: 1.34, gateReach: 5.5, doubleFrom: 6, tripleFrom: 13, quadFrom: 99 },
  normal: { label: "Normal", speed: 250, maxSpeed: 740, lvlGain: 27, gateGain: 15, obTight: 1.18, gateReach: 6.5, doubleFrom: 3, tripleFrom: 8,  quadFrom: 15 },
  hard:   { label: "Hard",   speed: 315, maxSpeed: 920, lvlGain: 35, gateGain: 19, obTight: 1.06, gateReach: 7.5, doubleFrom: 2, tripleFrom: 5,  quadFrom: 10 },
};
// Single-jump horizontal reach ≈ speed × (2·|JUMP|/GRAV). Used to size spacing so
// obstacles always sit at least one landing apart.
const REACH_K = 0.72;
const reachAt = (speed) => speed * REACH_K;
const LEVEL_M = 240;   // metres per level (a touch longer, so the ramp is less abrupt)
const MAX_HEARTS = 5;

export function initDash(root) {
  const panel = root.querySelector(".dash-panel");
  if (!panel) return;

  const cfg = () => {
    const s = getState(); if (!s.dash) s.dash = {};
    const d = s.dash;
    if (typeof d.topic !== "string") d.topic = "";
    if (typeof d.best !== "number") d.best = 0;
    if (!DIFF[d.difficulty]) d.difficulty = "normal";
    if (typeof d.name !== "string") d.name = "";
    // Personal best score at each in-game level, bucketed by difficulty and by the
    // level a run peaked at: { chill:{3:620,...}, normal:{...}, hard:{...} }.
    if (!d.levelBests || typeof d.levelBests !== "object") d.levelBests = {};
    Object.keys(DIFF).forEach((k) => { if (!d.levelBests[k] || typeof d.levelBests[k] !== "object") d.levelBests[k] = {}; });
    return d;
  };
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };
  const answersOf = (q) => (Array.isArray(q.answers) && q.answers.length) ? q.answers : [q.a];

  let raf = null, keyHandler = null;
  const stopLoop = () => { if (raf) { cancelAnimationFrame(raf); raf = null; } };
  const disarmKeys = () => { if (keyHandler) { document.removeEventListener("keydown", keyHandler); keyHandler = null; } };

  /* ================= LOCAL MATHS GENERATOR =================
     The AI writer hallucinates on arithmetic, so recognisable maths topics are
     built here with guaranteed-correct answers and near-miss distractors. These
     are *scalable*: gen(level) hands back a question pitched to the current level,
     so the maths gets harder the deeper you run (bigger numbers, then two-step). */
  function localMathSet(topic) {
    const t = String(topic || "").toLowerCase();
    const rnd = (lo, hi) => lo + rint(Math.max(1, hi - lo + 1));
    const mk = (q, a, distractors) => ({ q, a: String(a), distractors: distractors.map(String) });
    const numDistract = (ans, extra = []) => {
      const cand = [...extra, ans + 1, ans - 1, ans + 2, ans - 2, ans + 10, ans - 10, ans + 5, ans - 5];
      const out = [], seen = new Set([ans]);
      for (const c of cand) { if (Number.isFinite(c) && c >= 0 && !seen.has(c)) { seen.add(c); out.push(c); } if (out.length >= 3) break; }
      let k = ans + 3; while (out.length < 3) { if (k >= 0 && !seen.has(k)) { seen.add(k); out.push(k); } k++; }
      return out.slice(0, 3);
    };
    const has = (re) => re.test(t);
    const L = (lvl) => Math.max(1, lvl | 0);
    let name = null, gen = null;

    const tbl = t.match(/(\d{1,2})\s*(?:times?\s*table|x\b|×)/) || t.match(/times?\s*table[s]?\s*(?:of|for)\s*(\d{1,2})/);
    if (has(/times?\s*table/) || has(/multiplicat/) || has(/\btimes\b/)) {
      const n = tbl ? Math.max(1, Math.min(20, +tbl[1])) : null;
      if (n) {
        name = `${n} times table`;
        gen = (lvl) => { const l = L(lvl), hi = Math.min(20, 10 + l * 2), a = rnd(2, hi);
          if (l >= 7) { const c = rnd(2, 9), ans = a * n + c; return mk(`${a} \\times ${n} + ${c}`, ans, numDistract(ans, [a * n, a * n + c + 1, a * (n + 1) + c, a * n - c])); }
          const ans = a * n; return mk(`${a} \\times ${n}`, ans, numDistract(ans, [a * (n + 1), (a + 1) * n, a + n])); };
      } else {
        name = "Times tables";
        gen = (lvl) => { const l = L(lvl), hi = Math.min(20, 9 + l * 2), a = rnd(2, hi), b = rnd(2, hi);
          if (l >= 7) { const c = rnd(2, 12), ans = a * b + c; return mk(`${a} \\times ${b} + ${c}`, ans, numDistract(ans, [a * b, (a + 1) * b + c, a * b + c + 2])); }
          const ans = a * b; return mk(`${a} \\times ${b}`, ans, numDistract(ans, [a * (b + 1), (a + 1) * b, a + b, ans + a])); };
      }
    } else if (has(/divi|÷/)) {
      name = "Division";
      gen = (lvl) => { const l = L(lvl), hi = Math.min(20, 7 + l), b = rnd(2, hi), q = rnd(2, hi), a = b * q;
        if (l >= 8) { const c = rnd(2, 9), ans = q + c; return mk(`${a} \\div ${b} + ${c}`, ans, numDistract(ans, [q, ans + 1, ans - 2, b + c])); }
        return mk(`${a} \\div ${b}`, q, numDistract(q, [q + 1, q - 1, b, a - b])); };
    } else if (has(/add|plus|\bsum|bond/)) {
      name = "Addition";
      gen = (lvl) => { const l = L(lvl), hi = 15 + l * 22, a = rnd(2, hi), b = rnd(2, hi);
        if (l >= 6) { const c = rnd(2, hi), ans = a + b + c; return mk(`${a} + ${b} + ${c}`, ans, numDistract(ans, [ans + 10, ans - 10, ans + 1])); }
        const ans = a + b; return mk(`${a} + ${b}`, ans, numDistract(ans, [ans + 10, ans - 10, Math.abs(a - b)])); };
    } else if (has(/subtr|minus|take\s*away|difference/)) {
      name = "Subtraction";
      gen = (lvl) => { const l = L(lvl), hi = 12 + l * 20, a = rnd(Math.floor(hi / 2), hi), b = rnd(1, a), ans = a - b;
        return mk(`${a} − ${b}`, ans, numDistract(ans, [a + b, ans + 10, Math.abs(ans - 2), b])); };
    } else if (has(/square/)) {
      name = "Square numbers";
      gen = (lvl) => { const l = L(lvl), hi = Math.min(30, 6 + l * 2), n = rnd(2, hi), ans = n * n;
        return mk(`${n}^2`, ans, numDistract(ans, [n * 2, (n + 1) * (n + 1), (n - 1) * (n - 1), ans + n])); };
    } else if (has(/double|doubling/)) {
      name = "Doubling";
      gen = (lvl) => { const l = L(lvl), hi = 20 + l * 25, n = rnd(2, hi), ans = n * 2;
        return mk(`double ${n}`, ans, numDistract(ans, [n, ans + 2, Math.round(n / 2)])); };
    } else if (has(/halv|half/)) {
      name = "Halving";
      gen = (lvl) => { const l = L(lvl), hi = 15 + l * 18, n = rnd(1, hi) * 2, ans = n / 2;
        return mk(`half of ${n}`, ans, numDistract(ans, [n, ans + 1, ans - 1, ans + 10])); };
    }
    if (!gen) return null;
    // A small level-1 sample, just so distractor-fill and any count display have
    // something; the live questions come from gen(level) during play.
    const sample = []; const seenQ = new Set(); let guard = 0;
    while (sample.length < 10 && guard++ < 160) { const q = gen(1); if (seenQ.has(q.q)) continue; seenQ.add(q.q); sample.push(q); }
    return { id: "math-local", name, scalable: true, gen, questions: sample };
  }

  /* ================= LOBBY ================= */
  function renderLobby(flash) {
    stopLoop(); disarmKeys();
    panel.innerHTML = "";
    const card = el("div", "dash-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Solo quiz runner"));
    card.appendChild(el("h2", "dojo-title", "Quiz Dash"));
    card.appendChild(el("p", "dojo-lede", "Pick a topic and we'll generate the questions. Run and jump the hazards — double-jump in the air, land on floating platforms, hop crates and dodge overhead bars. At each gate, answer to keep going. It ramps up fast: speed keeps climbing and the course stretches out so every obstacle needs its own well-timed jump, clusters and overhead bars get nastier, and on maths topics the questions get harder level by level. How far can you get?"));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));

    const aiOn = !!SUPPORT.dojoGenerateEndpoint;
    const form = el("div", "dash-form");
    const topic = el("input", "dojo-input"); topic.placeholder = "Topic — e.g. 7 times table, Year 8 fractions, WW2"; topic.maxLength = 80; topic.value = cfg().topic || "";
    const go = el("button", "btn primary", "Generate & play");
    const note = el("p", "muted dash-note"); note.hidden = true;
    const play = async () => {
      const t = topic.value.trim();
      if (!t) { topic.focus(); return; }
      cfg().topic = t; save();
      const local = localMathSet(t);
      if (local) { startGame(local); return; }
      if (!aiOn) { note.hidden = false; note.textContent = "AI generation isn't switched on for this site — try a maths topic (e.g. “8 times table”) or pick a saved set below."; return; }
      go.disabled = true; go.textContent = "Writing questions…"; note.hidden = true;
      try { const set = await generateSet(t, 16); startGame({ name: t, questions: set.questions }); }
      catch { note.hidden = false; note.textContent = "Couldn't generate that one — try a maths topic, or pick a saved set below."; go.disabled = false; go.textContent = "Generate & play"; }
    };
    go.addEventListener("click", play);
    topic.addEventListener("keydown", (e) => { if (e.key === "Enter") play(); });
    form.append(topic, go);
    card.append(form, note);

    // Instant, always-correct maths quick-picks.
    const quick = el("div", "dash-quick");
    quick.appendChild(el("span", "muted dash-quicklbl", "Quick maths:"));
    [["Times tables", "times tables"], ["Addition", "addition"], ["Subtraction", "subtraction"], ["Division", "division"], ["Squares", "square numbers"], ["Doubling", "doubling"]]
      .forEach(([label, t]) => { const b = el("button", "chip dash-chip", label); b.addEventListener("click", () => { const s = localMathSet(t); if (s) { cfg().topic = t; save(); startGame(s); } }); quick.appendChild(b); });
    card.appendChild(quick);

    // Difficulty.
    const diffRow = el("div", "dash-diffrow");
    diffRow.appendChild(el("span", "muted", "Difficulty:"));
    const seg = el("div", "seg-toggle dash-diff");
    Object.keys(DIFF).forEach((k) => { const b = el("button", "seg" + (cfg().difficulty === k ? " is-active" : ""), DIFF[k].label); b.addEventListener("click", () => { cfg().difficulty = k; save(); [...seg.children].forEach((c) => c.classList.remove("is-active")); b.classList.add("is-active"); syncDiff(); }); seg.appendChild(b); });
    diffRow.appendChild(seg);
    card.appendChild(diffRow);

    // Fallback / offline: play from a saved quiz set.
    const sets = allSets();
    if (sets.length) {
      const or = el("div", "dash-orrow");
      or.appendChild(el("span", "muted", "or play a saved set:"));
      const sel = el("select", "dojo-select dojo-select-sm");
      sets.forEach((s) => { const o = el("option"); o.value = s.id; o.textContent = `${s.name} (${s.questions.length})`; sel.appendChild(o); });
      const b = el("button", "btn ghost", "Play set");
      b.addEventListener("click", () => { const s = sets.find((x) => x.id === sel.value) || sets[0]; if (s && s.questions.length) startGame({ name: s.name, questions: s.questions }); });
      or.append(sel, b);
      card.appendChild(or);
    }

    card.appendChild(el("p", "dojo-hint", `Controls: Space, tap or click to jump — again in mid-air to double-jump. Best run: ${cfg().best || 0} m.`));

    // Personal best at each level you've reached, for the chosen difficulty.
    const bests = el("div", "dash-levelbests");
    card.appendChild(bests);

    // Global leaderboard — a separate board per difficulty (Chill / Normal / Hard).
    let board = null;
    if (SUPABASE_ENABLED) { board = makeBoard(cfg().difficulty); card.appendChild(board); }

    // Keep the ladder and the board in step with the chosen difficulty.
    function renderBests() {
      const diff = cfg().difficulty, lb = cfg().levelBests[diff] || {};
      const levels = Object.keys(lb).map(Number).filter((n) => lb[n] > 0).sort((a, b) => a - b);
      bests.innerHTML = `<p class="dash-lbttl">Your best by level · <b>${DIFF[diff].label}</b></p>`;
      if (!levels.length) { bests.appendChild(el("p", "muted dash-lbempty", "No runs yet on this difficulty — your best at each level will show here.")); return; }
      const grid = el("div", "dash-lbgrid");
      levels.forEach((n) => { const cell = el("div", "dash-lbcell"); cell.innerHTML = `<span class="dash-lblvl">Lv ${n}</span><span class="dash-lbscore">${lb[n]} m</span>`; grid.appendChild(cell); });
      bests.appendChild(grid);
    }
    function syncDiff() { renderBests(); if (board) board.setDifficulty(cfg().difficulty); }
    renderBests();

    panel.appendChild(card);
  }

  // A difficulty-tabbed high-score board (Chill / Normal / Hard).
  function makeBoard(initialDiff) {
    const wrap = el("div", "dash-board");
    let diff = DIFF[initialDiff] ? initialDiff : "normal";
    const head = el("div", "dash-boardhead");
    head.innerHTML = `<p class="dash-boardttl">🏆 High scores</p>`;
    const tabs = el("div", "dash-boardtabs");
    const mk = (k) => { const b = el("button", "dash-boardtab" + (k === diff ? " is-active" : ""), DIFF[k].label); b.addEventListener("click", () => { if (diff === k) return; diff = k; [...tabs.children].forEach((c) => c.classList.remove("is-active")); b.classList.add("is-active"); load(); }); return b; };
    Object.keys(DIFF).forEach((k) => tabs.appendChild(mk(k)));
    head.appendChild(tabs); wrap.appendChild(head);
    const body = el("div", "dash-boardbody"); body.innerHTML = `<p class="muted dash-boardload">Loading…</p>`; wrap.appendChild(body);
    let hl = null;
    const load = () => { body.innerHTML = `<p class="muted dash-boardload">Loading…</p>`; fillBoard(body, diff, hl); };
    wrap.refresh = (highlight) => { hl = highlight || hl; load(); };
    wrap.setDifficulty = (k) => { if (!DIFF[k] || k === diff) return; diff = k; [...tabs.children].forEach((c, i) => c.classList.toggle("is-active", Object.keys(DIFF)[i] === k)); load(); };
    load();
    return wrap;
  }

  // Render the top runs for one difficulty into a container (lobby + game over).
  async function fillBoard(container, difficulty, highlight) {
    const rows = await topDashScores({ limit: 12, difficulty });
    container.querySelector(".dash-boardload")?.remove();
    const old = container.querySelector(".dash-boardlist"); if (old) old.remove();
    const list = el("ol", "dash-boardlist");
    if (!rows.length) { list.appendChild(el("li", "muted dash-boardempty", "No scores yet — be the first!")); }
    rows.forEach((r) => {
      const li = el("li", "dash-boardrow");
      const hit = highlight && r.name === highlight.name && r.score === highlight.score;
      if (hit) li.classList.add("you");
      li.innerHTML = `<span class="dash-brank"></span><span class="dash-bname">${escapeHtml(r.name)}</span><span class="dash-btopic muted">${escapeHtml(r.topic || "")}</span><span class="dash-blvl muted">Lv ${r.level || 1}</span><span class="dash-bscore">${r.score} m</span>`;
      list.appendChild(li);
    });
    container.appendChild(list);
  }

  /* ================= GAME ================= */
  function optionsFor(q, pool) {
    const correct = answersOf(q)[0];
    const norm = (s) => String(s).trim().toLowerCase();
    const seen = new Set([norm(correct)]);
    const opts = [correct];
    (q.distractors || []).forEach((d) => { if (d != null && !seen.has(norm(d))) { seen.add(norm(d)); opts.push(d); } });
    for (const other of shuffle(pool)) { if (opts.length >= 4) break; const v = answersOf(other)[0]; if (v != null && !seen.has(norm(v))) { seen.add(norm(v)); opts.push(v); } }
    return shuffle(opts).slice(0, 4);
  }

  function startGame(source) {
    stopLoop(); disarmKeys();
    const topicName = source.name || "Quiz";
    const scalable = !!(source.scalable && typeof source.gen === "function");
    const qs = (source.questions || []).filter((q) => q && q.q && answersOf(q)[0] != null);
    if (!scalable && !qs.length) return renderLobby("That set had no usable questions.");
    const diff = DIFF[cfg().difficulty] || DIFF.normal;

    panel.innerHTML = "";
    const wrap = el("div", "dash-game");
    wrap.innerHTML = `
      <div class="dojo-toprow">
        <span class="dojo-set">${escapeHtml(topicName).slice(0, 40)}</span>
        <span class="dojo-topbtns">
          <span class="dash-hud" id="dashHud"></span>
          <button class="icon-btn dojo-icobtn" id="dashMute" title="Toggle sound" aria-label="Toggle sound">${soundOn ? "♪" : "✕"}</button>
          <button class="btn ghost" id="dashQuit">Quit</button>
        </span>
      </div>
      <div class="dash-stage">
        <canvas id="dashCanvas" class="dash-canvas"></canvas>
        <div class="dash-overlay" id="dashOverlay" hidden></div>
      </div>
      <p class="dojo-hint dash-foot">Space / tap / click to jump — press again in the air to double-jump. Land on platforms, hop crates, duck under bars.</p>`;
    panel.appendChild(wrap);
    panel.querySelector("#dashMute").addEventListener("click", () => { soundOn = !soundOn; panel.querySelector("#dashMute").textContent = soundOn ? "♪" : "✕"; });
    panel.querySelector("#dashQuit").addEventListener("click", () => renderLobby());

    const canvas = panel.querySelector("#dashCanvas");
    const ctx = canvas.getContext("2d");
    const overlay = panel.querySelector("#dashOverlay");
    const hudEl = panel.querySelector("#dashHud");
    const stageEl = panel.querySelector(".dash-stage");

    const W = 800, H = 320, GROUND = H - 54;
    function fit() {
      const rect = canvas.parentElement.getBoundingClientRect();
      const cw = Math.max(280, rect.width), ch = Math.round(cw * (H / W));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.style.width = cw + "px"; canvas.style.height = ch + "px";
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      ctx.setTransform((cw * dpr) / W, 0, 0, (ch * dpr) / H, 0, 0);
    }
    fit();
    const onResize = () => fit();
    window.addEventListener("resize", onResize);

    const state = {
      x: 120, y: GROUND, vy: 0, onGround: true, jumps: 2,
      speed: diff.speed, dist: 0, hearts: 3, shield: false, over: false, paused: false,
      obs: [], gate: null, nextObs: Math.round(reachAt(diff.speed) * 1.4 + 140), nextGate: Math.round(reachAt(diff.speed) * diff.gateReach),
      qi: 0, streak: 0, bestStreak: 0, level: 1, t: 0, invuln: 0, submitted: false,
    };
    const GRAV = 1750, JUMP = -620, MAX_JUMPS = 2, PW = 30, PH = 30;
    let qIndex = qs.length ? shuffle(qs.map((_, i) => i)) : [];
    // Pull the next question. Scalable topics generate to the current level; we keep
    // a short memory of recent prompts and reroll to avoid near-back-to-back repeats.
    // Fixed sets cycle through a shuffled order and reshuffle each time they wrap, so
    // the sequence isn't identical every lap.
    const recentQ = [];
    const remember = (q) => { recentQ.push(q); if (recentQ.length > 12) recentQ.shift(); return q; };
    const nextQuestion = () => {
      if (scalable) {
        let q = source.gen(state.level);
        for (let g = 0; g < 30 && recentQ.includes(q.q); g++) q = source.gen(state.level);
        return remember(q);
      }
      if (qIndex.length && state.qi > 0 && state.qi % qIndex.length === 0) qIndex = shuffle(qs.map((_, i) => i));
      return qs[qIndex[state.qi % qIndex.length]];
    };

    function renderHud() {
      const hearts = "♥".repeat(Math.max(0, state.hearts)).split("").map(() => '<span class="dash-heart">♥</span>').join("");
      const shield = state.shield ? '<span class="dash-shield" title="Shield — absorbs one hit">🛡</span>' : "";
      const streak = state.streak >= 2 ? `<span class="dash-streak" title="Answer streak">🔥${state.streak}</span>` : "";
      hudEl.innerHTML = `<span class="dash-lvl">Lv ${state.level}</span>${streak}${shield}<span class="dash-hearts">${hearts}</span><span class="dash-score" id="dashScore">${Math.floor(state.dist / 10)} m</span>`;
    }
    renderHud();
    const setScore = () => { const s = panel.querySelector("#dashScore"); if (s) s.textContent = Math.floor(state.dist / 10) + " m"; };

    function flash(msg, cls) {
      const f = el("div", "dash-flash " + (cls || "")); f.textContent = msg; stageEl.appendChild(f);
      setTimeout(() => f.remove(), 850);
    }

    // Jump — and press again in the air for a (slightly weaker) double jump.
    function jump() {
      if (state.over || state.paused) return;
      if (state.jumps <= 0) return;
      const fromGround = state.onGround;
      state.vy = fromGround ? JUMP : JUMP * 0.85;
      state.onGround = false;
      state.jumps--;
      fx(fromGround ? sound.tick : sound.swoosh);
    }
    canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); jump(); });
    keyHandler = (e) => {
      if (e.key !== " " && e.code !== "Space" && e.key !== "ArrowUp") return;
      const tag = (e.target && e.target.tagName) || "";
      if (/INPUT|TEXTAREA|SELECT|BUTTON/.test(tag)) return;
      e.preventDefault(); jump();
    };
    document.addEventListener("keydown", keyHandler);

    // One unit of damage: a shield soaks it, otherwise a heart.
    function damage() {
      if (state.invuln > 0) return;
      if (state.shield) { state.shield = false; state.invuln = 1.1; renderHud(); flash("🛡 Shield used!", "warn"); fx(sound.buzz); return; }
      state.hearts--; state.invuln = 1.1; renderHud(); fx(sound.buzz);
      if (state.hearts <= 0) gameOver();
    }

    // Reward the current streak with shields / hearts.
    function rewardStreak() {
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      if (state.streak % 5 === 0 && state.hearts < MAX_HEARTS) { state.hearts++; flash("+1 heart!", "good"); fx(sound.fanfare); }
      else if (state.streak % 3 === 0 && !state.shield) { state.shield = true; flash("🛡 Shield earned!", "good"); fx(sound.fanfare); }
      renderHud();
    }

    function askQuestion() {
      state.paused = true;
      const q = nextQuestion(); state.qi++;
      overlay.hidden = false; overlay.innerHTML = "";
      const box = el("div", "dash-qbox");
      box.appendChild(el("p", "dash-qlabel", "Question gate — answer to pass"));
      box.appendChild(el("div", "dash-q", mathHtml(q.q)));
      const opts = el("div", "dash-opts");
      optionsFor(q, qs).forEach((opt) => {
        const b = el("button", "btn dash-opt", mathHtml(String(opt)));
        b.addEventListener("click", () => {
          const ok = answersOf(q).map((a) => String(a).trim().toLowerCase()).includes(String(opt).trim().toLowerCase());
          [...opts.children].forEach((c) => (c.disabled = true));
          b.classList.add(ok ? "right" : "wrong");
          if (ok) { state.streak++; state.dist += 50 + 15 * Math.min(state.streak, 8); rewardStreak(); fx(sound.fanfare); }
          else { state.streak = 0; renderHud(); damage(); }
          setTimeout(() => {
            overlay.hidden = true; overlay.innerHTML = "";
            if (!state.over) { state.paused = false; state.gate = null; state.speed = Math.min(diff.maxSpeed, state.speed + diff.gateGain); const reach = reachAt(state.speed); state.nextGate = state.dist + reach * diff.gateReach + Math.random() * reach * 1.5; }
          }, ok ? 420 : 820);
        });
        opts.appendChild(b);
      });
      box.appendChild(opts);
      overlay.appendChild(box);
    }

    function gameOver() {
      state.over = true; stopLoop(); disarmKeys(); window.removeEventListener("resize", onResize);
      const m = Math.floor(state.dist / 10);
      const isBest = m > (cfg().best || 0);
      if (isBest) cfg().best = m;
      // Personal best for this difficulty, bucketed by the level the run reached.
      const diffKey = cfg().difficulty, lb = cfg().levelBests[diffKey];
      const lvlBest = m > (lb[state.level] || 0);
      if (lvlBest) lb[state.level] = m;
      save();
      overlay.hidden = false;
      overlay.innerHTML = `<div class="dash-qbox dash-gameover">
        <p class="dash-qlabel">Run over${isBest ? " · new best!" : ""}</p>
        <p class="dash-finalscore">${m} m</p>
        <p class="muted">Best ${cfg().best} m · ${DIFF[diffKey].label} · Level ${state.level}${lvlBest ? " · new Lv " + state.level + " best!" : ""} · Longest streak ${state.bestStreak}</p>
        <div class="dash-submit" id="dashSubmit"></div>
        <div class="dojo-editbtns"></div></div>`;
      const row = overlay.querySelector(".dojo-editbtns");
      const again = el("button", "btn primary", "Run again"); again.addEventListener("click", () => startGame(source));
      const back = el("button", "btn ghost", "New topic"); back.addEventListener("click", () => renderLobby());
      row.append(again, back);

      // Leaderboard submit + board.
      if (SUPABASE_ENABLED && m > 0) {
        const sub = overlay.querySelector("#dashSubmit");
        const nameIn = el("input", "dojo-input dash-nameinput"); nameIn.placeholder = "Your name"; nameIn.maxLength = 24; nameIn.value = cfg().name || "";
        const send = el("button", "btn", "Add to leaderboard");
        const board = makeBoard(diffKey);
        const doSubmit = async () => {
          const nm = nameIn.value.trim(); if (!nm) { nameIn.focus(); return; }
          cfg().name = nm; save();
          send.disabled = true; nameIn.disabled = true; send.textContent = "Posting…";
          try {
            await submitDashScore({ name: nm, score: m, topic: topicName, level: state.level, difficulty: diffKey });
            if (!state.submitted) state.submitted = true;
            send.textContent = "Posted ✓";
            board.setDifficulty(diffKey);
            board.refresh({ name: nm, score: m });
          } catch (e) { send.disabled = false; nameIn.disabled = false; send.textContent = "Add to leaderboard"; flash("Couldn't post — try again", "warn"); }
        };
        send.addEventListener("click", doSubmit);
        nameIn.addEventListener("keydown", (e) => { if (e.key === "Enter") doSubmit(); });
        const r = el("div", "dash-submitrow"); r.append(nameIn, send);
        sub.append(r, board);
      }

      // Discovery: a few more games to try after a run.
      const gameover = overlay.querySelector(".dash-gameover");
      const more = el("div", "dash-more");
      more.appendChild(el("p", "dash-more-ttl", "More games to play"));
      const mgrid = el("div", "dash-more-grid");
      const moreGames = [
        ["deep-dive", "Deep Dive", "A maths rarity game — how deep can you get?", "/deep-dive/"],
        ["lobster-pots", "Lobster Pots", "Our mascot's own fishing game.", "/lobster-pots/play/"],
        ["lexicon", "Lexicon", "A new word puzzle every day.", "/lexicon/"],
        ["numberwang", "Numberwang", "A daft, fast maths game show.", "/numberwang/"],
      ];
      // During the holiday promo the premium games are free, so suggest them too.
      if (promoActive()) moreGames.push(
        ["high-roller", "The Meridian", "A casino story game — free this fortnight.", "/the-meridian/"],
        ["hadal", "HADAL", "A horror card game under the sea — free this fortnight.", "/hadal/"],
      );
      moreGames.forEach(([shot, name, desc, href]) => {
        const a = el("a", "dash-more-card"); a.href = href;
        a.innerHTML = `<span class="dash-more-shot" style="background-image:url(/assets/shots/${shot}.jpg?v=20261214i)" aria-hidden="true"></span><span class="dash-more-body"><span class="dash-more-name">${escapeHtml(name)}</span><span class="dash-more-desc">${escapeHtml(desc)}</span></span>`;
        mgrid.appendChild(a);
      });
      more.appendChild(mgrid);
      gameover.appendChild(more);
    }

    let last = performance.now();
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (!canvas.isConnected) { stopLoop(); return; }
      let dt = (now - last) / 1000; last = now; if (dt > 0.05) dt = 0.05;
      if (!state.paused && !state.over) step(dt);
      draw();
    }
    function step(dt) {
      state.t += dt;
      state.dist += state.speed * dt;
      setScore();
      if (state.invuln > 0) state.invuln -= dt;

      // Level up on distance — speed accelerates: each level adds lvlGain plus a
      // growing bonus, so the deep end keeps getting faster rather than plateauing.
      const lvl = 1 + Math.floor(Math.floor(state.dist / 10) / LEVEL_M);
      if (lvl > state.level) {
        state.level = lvl;
        const gain = diff.lvlGain + Math.floor((lvl - 1) / 3) * 6;
        state.speed = Math.min(diff.maxSpeed, state.speed + gain);
        renderHud(); flash("Level " + lvl + "!", "good"); fx(sound.sunny);
      }

      // player physics (gravity + vertical move)
      state.vy += GRAV * dt;
      const prevFeet = state.y;
      state.y += state.vy * dt;

      // scroll + cull obstacles
      state.obs.forEach((o) => { o.x -= state.speed * dt; });
      state.obs = state.obs.filter((o) => o.x + (o.w || 24) > -60);

      // land on the highest platform/block top the feet cross while falling
      let support = null, supTop = Infinity;
      if (state.vy >= 0) {
        for (const o of state.obs) {
          if (o.type !== "platform" && o.type !== "block") continue;
          const top = o.type === "block" ? GROUND - o.h : o.y;
          if (prevFeet <= top + 2 && state.y >= top && state.x + PW > o.x && state.x < o.x + o.w && top < supTop) { support = o; supTop = top; }
        }
      }
      if (support) {
        state.y = supTop; state.vy = 0; state.onGround = true; state.jumps = MAX_JUMPS;
        if (support.type === "platform" && !support.touched) { support.touched = true; state.dist += 60; flash("+6 m", "good"); fx(sound.tick); }
      } else if (state.y >= GROUND) { state.y = GROUND; state.vy = 0; state.onGround = true; state.jumps = MAX_JUMPS; }
      else state.onGround = false;

      // Spawn the next obstacle (never during a gate). Spacing scales with the
      // current speed so each obstacle/cluster sits at least one jump-landing apart:
      // you must land and jump again for every one, and faster never means a wall you
      // clear in a single leap. It tightens a little with level (quicker rhythm) but
      // never below one reach, so it always stays fair.
      if (state.dist > state.nextObs && !state.gate) {
        spawnObstacle();
        const reach = reachAt(state.speed);
        const tight = Math.max(1.0, diff.obTight - state.level * 0.012);
        state.nextObs = state.dist + reach * (tight + Math.random() * 0.4);
      }

      // gate
      if (!state.gate && state.dist > state.nextGate) state.gate = { x: W + 20 };
      if (state.gate) { state.gate.x -= state.speed * dt; if (state.gate.x <= state.x) askQuestion(); }

      // hazard collisions
      if (state.invuln <= 0) {
        const top = state.y - PH, bot = state.y, left = state.x, right = state.x + PW;
        for (const o of state.obs) {
          const ox2 = o.x + (o.w || 24);
          if (o.x >= right || ox2 <= left) continue; // no horizontal overlap
          if (o.type === "spike") { if (bot > GROUND - 26) { damage(); break; } }
          else if (o.type === "block") { if (bot > GROUND - o.h + 6) { damage(); break; } } // hit the side, not resting on top
          else if (o.type === "bar") { if (top < o.y + o.h && bot > o.y) { damage(); break; } }
        }
      }
    }

    // Spawn a spike, crate (jump over or land on), floating platform, or an
    // overhead bar (don't jump into it). Variety and density scale with the level:
    // clusters grow (double → triple → quad) and the harder types get commoner.
    function spawnObstacle() {
      const lvl = state.level, r = Math.random(), baseX = W + 24;
      let type = "spike";
      const barP = lvl >= 3 ? 0.14 + Math.min(0.14, lvl * 0.012) : 0;
      const platP = lvl >= 2 ? 0.24 : 0;
      const blockP = lvl >= 2 ? 0.22 : 0;
      if (r < barP) type = "bar";
      else if (r < barP + platP) type = "platform";
      else if (r < barP + platP + blockP) type = "block";
      if (type === "spike") {
        let cluster = 1;
        if (lvl >= diff.doubleFrom && Math.random() < 0.30 + Math.min(0.28, lvl * 0.02)) cluster = 2;
        if (lvl >= diff.tripleFrom && Math.random() < 0.18 + Math.min(0.24, (lvl - diff.tripleFrom) * 0.02)) cluster = 3;
        if (lvl >= diff.quadFrom && Math.random() < 0.12 + Math.min(0.18, (lvl - diff.quadFrom) * 0.02)) cluster = 4;
        const step = Math.max(26, 32 - lvl); // spikes sit closer together deeper in
        for (let k = 0; k < cluster; k++) state.obs.push({ type: "spike", x: baseX + k * step, w: 24 + Math.random() * 12 });
      } else if (type === "block") {
        state.obs.push({ type: "block", x: baseX, w: 34 + Math.random() * 16, h: 30 + Math.random() * (26 + lvl * 3) });
      } else if (type === "platform") {
        const high = lvl >= 4 && Math.random() < 0.3 + Math.min(0.3, lvl * 0.02);
        state.obs.push({ type: "platform", x: baseX, w: Math.max(72, 96 + Math.random() * 54 - lvl * 3), y: GROUND - (high ? 134 + Math.random() * 20 : 72 + Math.random() * 28) });
      } else if (type === "bar") {
        state.obs.push({ type: "bar", x: baseX, w: 58 + Math.random() * (28 + lvl * 2), y: GROUND - (58 + Math.random() * 20) - 18, h: 18 });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      // Sky tints a touch warmer as levels climb.
      const warm = Math.min(5, state.level - 1);
      g.addColorStop(0, `rgb(${27 + warm * 6},${18 + warm * 2},${48})`); g.addColorStop(1, `rgb(${42 + warm * 8},${27 + warm * 3},${74})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#120b22"; ctx.fillRect(0, GROUND + 26, W, H - GROUND - 26);
      ctx.strokeStyle = "#7c5cff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GROUND + 26); ctx.lineTo(W, GROUND + 26); ctx.stroke();
      if (state.gate) {
        ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = "#ffcf4d";
        ctx.fillRect(state.gate.x, 40, 8, GROUND - 14); ctx.restore();
        ctx.fillStyle = "rgba(255,207,77,.18)"; ctx.fillRect(state.gate.x - 6, 40, 20, GROUND - 14);
      }
      // obstacles
      state.obs.forEach((o) => {
        if (o.type === "spike") {
          ctx.fillStyle = "#ff5b52";
          ctx.beginPath(); ctx.moveTo(o.x, GROUND + 26); ctx.lineTo(o.x + o.w / 2, GROUND - 2); ctx.lineTo(o.x + o.w, GROUND + 26); ctx.closePath(); ctx.fill();
        } else if (o.type === "block") {
          const bTop = GROUND - o.h;
          ctx.fillStyle = "#b5792f"; roundRect(ctx, o.x, bTop, o.w, o.h + 26, 5); ctx.fill();
          ctx.strokeStyle = "#7a4e18"; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = "#d79a4e"; ctx.fillRect(o.x + 3, bTop + 3, o.w - 6, 4);
        } else if (o.type === "platform") {
          ctx.fillStyle = "#4a3b78"; roundRect(ctx, o.x, o.y, o.w, 14, 6); ctx.fill();
          ctx.fillStyle = o.touched ? "#b7a6f5" : "#8f78e0"; ctx.fillRect(o.x + 4, o.y + 2, o.w - 8, 4);
        } else if (o.type === "bar") {
          ctx.strokeStyle = "#4b4660"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(o.x + 7, 0); ctx.lineTo(o.x + 7, o.y); ctx.moveTo(o.x + o.w - 7, 0); ctx.lineTo(o.x + o.w - 7, o.y); ctx.stroke();
          ctx.fillStyle = "#ff9f43"; ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.fillStyle = "#7a3f0a"; for (let sx = o.x; sx < o.x + o.w - 6; sx += 14) { ctx.beginPath(); ctx.moveTo(sx, o.y); ctx.lineTo(sx + 7, o.y); ctx.lineTo(sx, o.y + o.h); ctx.closePath(); ctx.fill(); }
        }
      });
      // player (with shield ring)
      const blink = state.invuln > 0 && Math.floor(state.t * 12) % 2 === 0;
      const px = state.x, py = state.y;
      if (state.shield) { ctx.save(); ctx.strokeStyle = "#3fd0c9"; ctx.globalAlpha = 0.8; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px + 15, py - 15, 26, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = blink ? "#6b4bd8" : "#3fd0c9";
      roundRect(ctx, px, py - 30, 30, 30, 7); ctx.fill();
      ctx.fillStyle = "#06231f"; ctx.fillRect(px + 19, py - 22, 5, 5);
    }
    function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

    raf = requestAnimationFrame(loop);
  }

  renderLobby();
}
