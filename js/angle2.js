// angle2.js — Daily Angle in four rounds (from 20 Dec 2026, local day 354).
//   1. Guess it   — name the angle in six tries (hot/cold + bigger/smaller hints).
//   2. Draw it    — drag a ray to make three target angles; points for accuracy.
//   3. Bigger?    — five pairs of angles, each pair closer than the last.
//   4. Spot it    — four close angles, tilted every which way: tap the one that's
//                   the number shown. Three goes, each set closer than the last.
//                   (From 22 Dec 2026, local day 356, and in practice. Before
//                   that, and for any game already started, round 4 is "Find x":
//                   three angle-fact questions, still in the code below.)
// Max 400 + 300 + 150 + 150 = 1000 points. Everything comes from the day's seed,
// so it's the same for everyone. State is saved after every action, so a
// refresh resumes mid-round. Helpers from angle.js are passed in (no import
// cycle): { anglePuzzle, angleSvg, bandFor, angleType }.
import { el, escapeHtml } from "./quizkit.js?v=20261226b";
import * as sound from "./sound.js?v=20261226b";

export const ANGLE2_DAY = 354;
export const ANGLE_SPOT_DAY = 356;
const MAX_GUESSES = 6;
const GAPS = [24, 15, 10, 6, 3];
const SPOT_GAPS = [16, 10, 7];
const SPOT_PTS = 50;
// Local-calendar day number (1 = 1 Jan 2026) of a yyyymmdd daily seed; 0 otherwise.
const seedDay = (seed) => {
  const y = Math.floor(seed / 10000), m = Math.floor(seed / 100) % 100, d = seed % 100;
  return y >= 2026 && y < 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 0, 1)) / 86400000) + 1 : 0;
};

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- the day's rounds ---------- */
export function anglePlan(seed) {
  const rng = mulberry32((seed >>> 0) ^ 0xa17e2);
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
  const plain = (d) => d % 45 !== 0;               // no free 45/90/135/180...
  const pick = (a, b) => { let d = ri(a, b); for (let i = 0; i < 30 && !plain(d); i++) d = ri(a, b); return d; };
  const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };

  const draws = shuffle([pick(20, 85), pick(95, 170), pick(190, 340)]).map((deg) => ({ deg, tilt: ri(0, 359), start: ri(30, 330) }));
  const pairs = GAPS.map((g) => {
    const lo = pick(20, 330 - g), hi = lo + g, leftBig = rng() < 0.5;
    return { a: leftBig ? hi : lo, b: leftBig ? lo : hi, ta: ri(0, 359), tb: ri(0, 359) };
  });
  // Parts that sum to `total`, each at least `min`, whole numbers, not all equal.
  const parts = (k, total, min) => {
    for (let t = 0; t < 50; t++) {
      const cuts = Array.from({ length: k - 1 }, () => ri(min, total - min)).sort((x, y) => x - y);
      const p = [cuts[0], ...cuts.slice(1).map((c, i) => c - cuts[i]), total - cuts[cuts.length - 1]];
      if (p.every((x) => x >= min) && new Set(p).size > 1) return p;
    }
    return k === 2 ? [total - 70, 70] : k === 3 ? [total - 150, 70, 80] : [total - 230, 70, 80, 80];
  };
  const line = parts(ri(2, 3), 180, 25);
  const point = parts(ri(3, 4), 360, 45);
  let tri;
  if (rng() < 0.4) {
    const apex = 2 * ri(15, 60);                   // even, so the base angles are whole
    tri = { kind: "iso", angles: [(180 - apex) / 2, (180 - apex) / 2, apex], missing: 0 };
  } else {
    tri = { kind: "tri", angles: parts(3, 180, 28), missing: ri(0, 2) };
  }
  const facts = [
    { kind: "line", angles: line, missing: ri(0, line.length - 1), rot: 0 },
    { kind: "point", angles: point, missing: ri(0, point.length - 1), rot: ri(0, 359) },
    tri,
  ];
  facts.forEach((f) => { f.answer = f.angles[f.missing]; });
  return { draws, pairs, facts, spots: spotPlan(seed) };
}

// Round 4 "Spot it": three sets of four angles. One acute, one obtuse and one
// reflex set (in a shuffled order), each set closer together than the last.
// Every option stays the same type as the target, so you can't rule one out
// just by spotting it's obtuse; none is a giveaway multiple of 45°. Its own
// random stream, so the other rounds' angles don't change.
function spotPlan(seed) {
  const rng = mulberry32((seed >>> 0) ^ 0x5b075);
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
  const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  const BANDS = [[8, 88], [92, 178], [182, 352]];   // acute, obtuse, reflex
  const RANGES = [[24, 76], [104, 166], [200, 334]];
  const order = shuffle([0, 1, 2]);
  return SPOT_GAPS.map((gap, k) => {
    const [lo, hi] = BANDS[order[k]];
    let deg = ri(...RANGES[order[k]]);
    for (let i = 0; i < 30 && deg % 45 === 0; i++) deg = ri(...RANGES[order[k]]);
    const ok = (v) => v >= lo && v <= hi && v % 45 !== 0;
    const near = shuffle([-1, 1].map((m) => deg + m * gap).filter(ok));
    const mid = shuffle([-3, -2, 2, 3].map((m) => deg + m * gap).filter(ok));
    const far = [-4, 4, -5, 5].map((m) => deg + m * gap).filter(ok);
    const others = [near[0], ...shuffle([...near.slice(1), ...mid]), ...far].filter((v) => v != null).slice(0, 3);
    const opts = shuffle([deg, ...others]);
    return { deg, gap, opts, tilts: opts.map(() => ri(0, 359)) };
  });
}

/* ---------- scoring ---------- */
export const r1Points = (won, guesses, answer) => won ? Math.max(150, 400 - (guesses.length - 1) * 50) : Math.max(0, 100 - 3 * guesses.reduce((m, g) => Math.min(m, Math.abs(g - answer)), 360));
export const drawPoints = (err) => Math.max(0, 100 - 4 * err);
const drawEmo = (err) => (err <= 2 ? "🎯" : err <= 5 ? "🟢" : err <= 10 ? "🟡" : err <= 20 ? "🟠" : "🔴");
const angDiff = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
export const ANGLE2_TEST = { anglePlan, r1Points, drawPoints, seedDay };

/* ---------- diagrams for round 4 ---------- */
const P = (cx, cy, deg, r) => { const a = deg * Math.PI / 180; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
const f1 = (n) => n.toFixed(1);
function sectorLabel(cx, cy, from, size, r, text, isX) {
  const [x, y] = P(cx, cy, from + size / 2, r);
  return `<text class="a2-lbl${isX ? " x" : ""}" x="${f1(x)}" y="${f1(y)}">${text}</text>`;
}
function arcPath(cx, cy, from, size, r) {
  const [x1, y1] = P(cx, cy, from, r), [x2, y2] = P(cx, cy, from + size, r);
  return `<path class="a2-arc" d="M${f1(x1)} ${f1(y1)} A${r} ${r} 0 ${size > 180 ? 1 : 0} 0 ${f1(x2)} ${f1(y2)}"/>`;
}
function factSvg(f) {
  if (f.kind === "line" || f.kind === "point") {
    const cx = 150, cy = f.kind === "line" ? 175 : 150;
    let out = "", at = f.rot;
    if (f.kind === "line") { const [ax, ay] = P(cx, cy, 0, 140), [bx, by] = P(cx, cy, 180, 140); out += `<line class="a2-ray" x1="${f1(bx)}" y1="${f1(by)}" x2="${f1(ax)}" y2="${f1(ay)}"/>`; }
    f.angles.forEach((a, i) => {
      if (f.kind === "point" || i > 0) { const [x, y] = P(cx, cy, at, 130); out += `<line class="a2-ray" x1="${cx}" y1="${cy}" x2="${f1(x)}" y2="${f1(y)}"/>`; }
      out += arcPath(cx, cy, at, a, i === f.missing ? 30 : 26);
      out += sectorLabel(cx, cy, at, a, a < 50 ? 78 : 60, i === f.missing ? "x" : a + "°", i === f.missing);
      at += a;
    });
    out += `<circle class="a2-dot" cx="${cx}" cy="${cy}" r="4"/>`;
    return `<svg class="a2-svg" viewBox="0 0 300 ${f.kind === "line" ? 200 : 300}" role="img" aria-label="Angle diagram">${out}</svg>`;
  }
  // triangle: angles at A (left), B (right), C (top)
  const [A, B, C] = f.angles, rad = Math.PI / 180;
  const base = 1, L = base * Math.sin(B * rad) / Math.sin(C * rad);
  let pts = [[0, 0], [base, 0], [L * Math.cos(A * rad), L * Math.sin(A * rad)]];
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  const s = Math.min(240 / w, 200 / h);
  const ox = 150 - (Math.min(...xs) + w / 2) * s, oy = 230;
  pts = pts.map(([x, y]) => [ox + x * s, oy - y * s]);
  const cen = [(pts[0][0] + pts[1][0] + pts[2][0]) / 3, (pts[0][1] + pts[1][1] + pts[2][1]) / 3];
  let out = `<polygon class="a2-tri" points="${pts.map((p) => p.map(f1).join(",")).join(" ")}"/>`;
  pts.forEach((p, i) => {
    const dx = cen[0] - p[0], dy = cen[1] - p[1], d = Math.hypot(dx, dy) || 1;
    const r = Math.min(40, d * 0.55);
    out += `<text class="a2-lbl${i === f.missing ? " x" : ""}" x="${f1(p[0] + dx / d * r)}" y="${f1(p[1] + dy / d * r)}">${i === f.missing ? "x" : f.angles[i] + "°"}</text>`;
  });
  if (f.kind === "iso") {
    // tick marks on the two equal sides (C–A and C–B)
    [[2, 0], [2, 1]].forEach(([i, j]) => {
      const mx = (pts[i][0] + pts[j][0]) / 2, my = (pts[i][1] + pts[j][1]) / 2;
      const dx = pts[j][0] - pts[i][0], dy = pts[j][1] - pts[i][1], d = Math.hypot(dx, dy);
      const nx = -dy / d * 7, ny = dx / d * 7;
      out += `<line class="a2-tick" x1="${f1(mx - nx)}" y1="${f1(my - ny)}" x2="${f1(mx + nx)}" y2="${f1(my + ny)}"/>`;
    });
    // with an isosceles, only the apex is labelled: hide the other base angle
    out = out.replace(new RegExp(`>${f.angles[1]}°</text>`), "></text>");
  }
  return `<svg class="a2-svg" viewBox="0 0 300 250" role="img" aria-label="Triangle">${out}</svg>`;
}
const FACT_TITLE = { line: "Angles on a straight line", point: "Angles around a point", tri: "Angles in a triangle", iso: "An isosceles triangle" };
function factWorking(f) {
  const others = f.angles.filter((_, i) => i !== f.missing);
  if (f.kind === "line") return `Angles on a straight line add up to 180°, so x = 180 − ${others.join(" − ")} = ${f.answer}°.`;
  if (f.kind === "point") return `Angles around a point add up to 360°, so x = 360 − ${others.join(" − ")} = ${f.answer}°.`;
  if (f.kind === "iso") return `Angles in a triangle add up to 180°, and the two base angles of an isosceles triangle are equal, so x = (180 − ${f.angles[2]}) ÷ 2 = ${f.answer}°.`;
  return `Angles in a triangle add up to 180°, so x = 180 − ${others.join(" − ")} = ${f.answer}°.`;
}

/* ---------- the game ---------- */
// ctx: { panel, state, persist, fx, helpers:{anglePuzzle, angleSvg, bandFor, angleType}, title, onBack, onRound1(result, more), onFinish(body, share, fresh) }
export function renderAngle2(ctx) {
  const { panel, state, persist, fx, helpers } = ctx;
  const { anglePuzzle, angleSvg, bandFor, angleType } = helpers;
  const puzzle = anglePuzzle(state.seed);
  const plan = anglePlan(state.seed);
  // r4: which round 4 this game plays. Games saved before "Spot it" have no r4
  // and keep "Find x", so a refresh mid-game never changes the rules.
  if (!state.r) state.r = { round: 1, draws: [], picks: [], facts: [], tries: [0, 0, 0], spots: [], r4: state.practice || seedDay(state.seed) >= ANGLE_SPOT_DAY ? "spot" : "x" };
  const R = state.r;
  const SPOT = R.r4 === "spot";
  if (SPOT && !R.spots) R.spots = [];

  panel.innerHTML = "";
  const wrap = el("div", "ang-game a2");
  const top = el("div", "pips-top");
  top.innerHTML = `<span class="pips-ttl">${escapeHtml(ctx.title)}</span>`;
  const back = el("button", "btn ghost", "Back"); back.addEventListener("click", ctx.onBack);
  top.appendChild(back); wrap.appendChild(top);
  const steps = el("div", "a2-steps"); wrap.appendChild(steps);
  const body = el("div", "a2-body"); wrap.appendChild(body);
  panel.appendChild(wrap);

  const ROUNDS = [["📐", "Guess"], ["✏️", "Draw"], ["⚖️", "Bigger?"], SPOT ? ["🔍", "Spot it"] : ["🧮", "Find x"]];
  const r4pts = () => SPOT ? (R.spots || []).filter((x) => x.ok).length * SPOT_PTS : (R.facts || []).reduce((s, f) => s + (f.ok === 1 ? 50 : f.ok === 2 ? 25 : 0), 0);
  const pts = () => [state.p1 || 0, (R.draws || []).reduce((s, d) => s + drawPoints(d.err), 0), (R.picks || []).filter((p) => p.ok).length * 30, r4pts()];
  function drawSteps() {
    const p = pts();
    steps.hidden = false;
    steps.innerHTML = ROUNDS.map(([ico, name], i) => {
      const n = i + 1, done = R.round > n || state.over, cur = R.round === n && !state.over;
      return `<span class="a2-step${done ? " done" : ""}${cur ? " cur" : ""}"><span class="a2-step-n">${done ? "✓" : n}</span>${ico} ${name}${done ? ` <b>${p[i]}</b>` : ""}</span>`;
    }).join("");
  }
  const save = () => { persist(); drawSteps(); };
  const nextBtn = (label, go) => { const b = el("button", "btn primary a2-next", label); b.addEventListener("click", () => { fx(sound.beep); go(); }); return b; };
  const advance = () => { R.round += 1; save(); show(); };
  // Each new screen starts in view (round 1's guess list can leave you scrolled down).
  const toTop = () => { try { const at = steps.hidden ? body : steps, r = at.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * 0.5) at.scrollIntoView({ behavior: "smooth", block: "start" }); } catch {} };

  /* ----- round 1: guess it ----- */
  function round1() {
    body.innerHTML = "";
    body.appendChild(el("p", "a2-ttl", "Round 1 · Guess the angle"));
    body.appendChild(el("p", "a2-sub muted", "Six tries. Each guess says how close you are and whether it's bigger or smaller."));
    const fig = el("div", "ang-fig"); body.appendChild(fig);
    const form = el("form", "ang-form");
    form.innerHTML = `<div class="ang-inrow">
        <button type="button" class="btn ghost ang-nudge" data-d="-10" aria-label="Minus 10">−10</button>
        <button type="button" class="btn ghost ang-nudge" data-d="-1" aria-label="Minus 1">−1</button>
        <span class="ang-inwrap"><input id="angIn" class="ang-input" type="number" inputmode="numeric" min="1" max="359" step="1" placeholder="?" autocomplete="off" aria-label="Your guess in degrees" /><span class="ang-deg">°</span></span>
        <button type="button" class="btn ghost ang-nudge" data-d="1" aria-label="Plus 1">+1</button>
        <button type="button" class="btn ghost ang-nudge" data-d="10" aria-label="Plus 10">+10</button>
      </div>
      <button type="submit" class="btn primary ang-go">Guess</button>
      <p class="ang-msg" aria-live="polite"></p>`;
    body.appendChild(form);
    const list = el("ol", "ang-guesses"); body.appendChild(list);
    const after = el("div", "a2-after"); body.appendChild(after);
    const input = form.querySelector("#angIn"), msg = form.querySelector(".ang-msg");
    const flash = (t, cls) => { msg.className = "ang-msg" + (cls ? " " + cls : ""); msg.textContent = t; };
    const drawFig = () => { fig.innerHTML = angleSvg(puzzle, { ghosts: state.r1Over ? state.guesses.map((g) => ({ deg: g, band: bandFor(g, puzzle.deg).key })) : [] }); };
    function drawList() {
      list.innerHTML = "";
      for (let i = 0; i < MAX_GUESSES; i++) {
        const g = state.guesses[i];
        const li = el("li", "ang-row" + (g == null ? " empty" : ""));
        if (g == null) li.innerHTML = `<span class="ang-n">${i + 1}</span><span class="ang-g muted">—</span>`;
        else {
          const b = bandFor(g, puzzle.deg);
          const dir = g === puzzle.deg ? "" : g < puzzle.deg ? `<span class="ang-dir up">⬆ bigger</span>` : `<span class="ang-dir down">⬇ smaller</span>`;
          li.className = "ang-row ang-" + b.key;
          li.innerHTML = `<span class="ang-n">${i + 1}</span><span class="ang-g">${g}°</span><span class="ang-band">${b.emo} ${b.label}</span>${dir}`;
        }
        list.appendChild(li);
      }
    }
    function done() {
      form.querySelectorAll("input,button").forEach((x) => { x.disabled = true; });
      drawFig();
      // The result goes right under the drawing, where the guess box was.
      form.hidden = true; fig.after(after);
      body.querySelector(".a2-sub").hidden = true; body.querySelector(".a2-ttl").hidden = true;
      fig.classList.add("done"); // smaller, so the result and what's next fit on a phone
      if (!state.practice) steps.hidden = true;
      const t = angleType(puzzle.deg);
      after.innerHTML = "";
      after.appendChild(el("p", "conn-res-ttl", state.won ? `Got it in ${state.guesses.length}!` : `It was ${puzzle.deg}°`));
      after.appendChild(el("p", "conn-res-sub muted", (state.won ? `${puzzle.deg}° · ` : "") + t.note));
      after.appendChild(el("p", "a2-pts", `+${state.p1} points${state.practice ? "" : " · done ✓"}`));
      // The daily counts from here: the other rounds only add to the score. So the
      // next puzzle comes first and the rest of this one sits under it.
      if (!state.practice && ctx.onRound1) { const more = el("div", "a2-more"); list.after(more); ctx.onRound1(after, more); }
      { const b = nextBtn(state.practice ? "Next: Draw it →" : "Go for 1000: three more rounds →", advance); if (!state.practice) b.classList.replace("primary", "ghost"); after.appendChild(b); }
      toTop();
    }
    form.querySelectorAll(".ang-nudge").forEach((b) => b.addEventListener("click", () => {
      const cur = parseInt(input.value, 10);
      input.value = String(Math.min(359, Math.max(1, (Number.isFinite(cur) ? cur : 180) + (+b.dataset.d))));
      input.focus();
    }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (state.r1Over) return;
      const v = parseInt(input.value, 10);
      if (!Number.isFinite(v) || v < 1 || v > 359 || String(v) !== String(input.value).trim().replace(/^0+/, "")) { flash("Enter a whole number of degrees from 1 to 359.", "bad"); input.focus(); return; }
      if (state.guesses.includes(v)) { flash(`You've already tried ${v}°.`, "warn"); input.select(); return; }
      state.guesses.push(v);
      const b = bandFor(v, puzzle.deg);
      if (v === puzzle.deg) { state.won = true; state.r1Over = true; fx(sound.fanfare); }
      else if (state.guesses.length >= MAX_GUESSES) { state.r1Over = true; fx(sound.buzz); }
      else { fx(b.key === "scorch" || b.key === "hot" ? sound.beep : sound.tick); flash(`${b.emo} ${b.label} — it's ${v < puzzle.deg ? "bigger" : "smaller"} than ${v}°.`, b.key); }
      input.value = "";
      if (state.r1Over) { state.p1 = r1Points(state.won, state.guesses, puzzle.deg); flash(""); }
      save(); drawList();
      if (state.r1Over) done(); else input.focus();
    });
    drawFig(); drawList();
    if (state.r1Over) done(); else setTimeout(() => { try { input.focus({ preventScroll: true }); } catch {} }, 50);
  }

  /* ----- round 2: draw it ----- */
  function round2() {
    toTop();
    const k = R.draws.length;
    if (k >= plan.draws.length) { roundDone(2, "Next: Bigger? →"); return; }
    const t = plan.draws[k];
    let theta = t.start, locked = false;
    body.innerHTML = "";
    body.appendChild(el("p", "a2-ttl", `Round 2 · Draw it (${k + 1} of ${plan.draws.length})`));
    body.appendChild(el("p", "a2-target", `Make <b>${t.deg}°</b>`));
    body.appendChild(el("p", "a2-sub muted", "Drag the dot to turn the ray anticlockwise from the fixed line. No numbers and no counting: judge it by eye!"));
    // Dragging only: step buttons or a slider would let you count your way to
    // the answer. The arrow keys turn it a little (by an uneven amount, so
    // counting presses doesn't work either).
    const fig = el("div", "ang-fig a2-drawfig"); body.appendChild(fig);
    fig.tabIndex = 0;
    fig.setAttribute("role", "img");
    fig.setAttribute("aria-label", "Drag the dot to turn the ray. The arrow keys turn it a little.");
    const lock = el("button", "btn primary a2-next", "Lock it in");
    body.appendChild(lock);
    const after = el("div", "a2-after"); body.appendChild(after);
    function drawFig(ghost) {
      let svg = angleSvg({ deg: theta, tilt: t.tilt }, { ghosts: ghost != null ? [{ deg: ghost, band: "hit" }] : [] });
      const [hx, hy] = [150 + 122 * Math.cos((t.tilt + theta) * Math.PI / 180), 150 - 122 * Math.sin((t.tilt + theta) * Math.PI / 180)];
      if (!locked) svg = svg.replace("</svg>", `<circle class="a2-handle" cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="13"/></svg>`);
      fig.innerHTML = svg;
    }
    const set = (v) => { theta = Math.min(359, Math.max(1, Math.round(v))); drawFig(); };
    const fromPointer = (e) => {
      const svg = fig.querySelector("svg"); if (!svg) return;
      const r = svg.getBoundingClientRect(), sc = 300 / r.width;
      const x = (e.clientX - r.left) * sc - 150, y = (e.clientY - r.top) * sc - 150;
      if (Math.hypot(x, y) < 12) return;
      const a = Math.atan2(-y, x) * 180 / Math.PI;
      set((((a - t.tilt) % 360) + 360) % 360 || 360);
    };
    let dragging = false;
    fig.addEventListener("pointerdown", (e) => { if (locked) return; dragging = true; try { fig.setPointerCapture(e.pointerId); } catch {} fromPointer(e); e.preventDefault(); });
    fig.addEventListener("pointermove", (e) => { if (dragging && !locked) fromPointer(e); });
    const stop = () => { dragging = false; };
    fig.addEventListener("pointerup", stop); fig.addEventListener("pointercancel", stop);
    fig.addEventListener("keydown", (e) => {
      if (locked) return;
      const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      set(theta + dir * (1 + Math.floor(Math.random() * 3)) * (e.shiftKey ? 3 : 1));
    });
    lock.addEventListener("click", () => {
      if (locked) return;
      locked = true;
      const err = angDiff(theta, t.deg);
      R.draws.push({ deg: t.deg, drawn: theta, err });
      save();
      fx(err <= 5 ? sound.fanfare : err <= 15 ? sound.beep : sound.buzz);
      fig.removeAttribute("tabindex");
      lock.remove();
      drawFig(t.deg);
      after.appendChild(el("p", "a2-res " + (err <= 5 ? "good" : err <= 15 ? "ok" : "bad"), `${drawEmo(err)} You made ${theta}° — target ${t.deg}°, ${err === 0 ? "spot on!" : `off by ${err}°`}`));
      after.appendChild(el("p", "a2-pts", `+${drawPoints(err)} points`));
      after.appendChild(nextBtn(k + 1 < plan.draws.length ? "Next angle →" : "Finish round →", round2));
    });
    drawFig();
  }

  /* ----- round 3: bigger? ----- */
  function round3() {
    toTop();
    const k = R.picks.length;
    if (k >= plan.pairs.length) { roundDone(3, SPOT ? "Next: Spot it →" : "Next: Find x →"); return; }
    const pr = plan.pairs[k];
    body.innerHTML = "";
    body.appendChild(el("p", "a2-ttl", `Round 3 · Which is bigger? (${k + 1} of ${plan.pairs.length})`));
    body.appendChild(el("p", "a2-sub muted", `Tap the bigger angle. They're ${GAPS[k]}° apart${k ? " — getting closer!" : "."}`));
    const row = el("div", "a2-pair"); body.appendChild(row);
    const after = el("div", "a2-after"); body.appendChild(after);
    let picked = false;
    [["a", pr.a, pr.ta], ["b", pr.b, pr.tb]].forEach(([side, deg, tilt]) => {
      const card = el("button", "a2-card");
      card.type = "button";
      card.setAttribute("aria-label", side === "a" ? "Left angle" : "Right angle");
      card.innerHTML = `<span class="a2-card-fig">${angleSvg({ deg, tilt })}</span><span class="a2-card-lbl">?</span>`;
      card.addEventListener("click", () => {
        if (picked) return;
        picked = true;
        const big = pr.a > pr.b ? "a" : "b", ok = side === big;
        R.picks.push({ side, ok }); save();
        fx(ok ? sound.beep : sound.buzz);
        row.querySelectorAll(".a2-card").forEach((c, i) => {
          const d = i === 0 ? pr.a : pr.b;
          c.querySelector(".a2-card-lbl").textContent = d + "°";
          c.classList.add((i === 0 ? "a" : "b") === big ? "big" : "small");
          c.disabled = true;
        });
        card.classList.add(ok ? "right" : "wrong");
        after.appendChild(el("p", "a2-res " + (ok ? "good" : "bad"), ok ? `✅ Yes — ${Math.max(pr.a, pr.b)}° beats ${Math.min(pr.a, pr.b)}°. +30` : `❌ Not this one — ${Math.max(pr.a, pr.b)}° is bigger than ${Math.min(pr.a, pr.b)}°.`));
        setTimeout(() => { if (body.isConnected && R.picks.length === k + 1) round3(); }, 1300);
      });
      row.appendChild(card);
    });
  }

  /* ----- round 4: spot it ----- */
  function round4spot() {
    toTop();
    const k = R.spots.length;
    if (k >= plan.spots.length) { finishAll(); return; }
    const q = plan.spots[k];
    const LET = "ABCD";
    body.innerHTML = "";
    body.appendChild(el("p", "a2-ttl", `Round 4 · Spot it (${k + 1} of ${plan.spots.length})`));
    body.appendChild(el("p", "a2-target", `Which one is <b>${q.deg}°</b>?`));
    body.appendChild(el("p", "a2-sub muted", k === 0 ? "Four angles, all the same type and all close. Tap the one that's exactly right." : k === 1 ? "Closer this time. Turn your head if it helps!" : "The closest set yet. Last one!"));
    const grid = el("div", "a2-quad"); body.appendChild(grid);
    const after = el("div", "a2-after"); body.appendChild(after);
    let picked = false;
    q.opts.forEach((deg, i) => {
      const card = el("button", "a2-card a2-qcard");
      card.type = "button";
      card.setAttribute("aria-label", `Angle ${LET[i]}`);
      card.innerHTML = `<span class="a2-card-fig">${angleSvg({ deg, tilt: q.tilts[i] })}</span><span class="a2-card-lbl">${LET[i]}</span>`;
      card.addEventListener("click", () => {
        if (picked) return;
        picked = true;
        const ok = deg === q.deg;
        R.spots.push({ pick: deg, ok }); save();
        fx(ok ? sound.fanfare : sound.buzz);
        grid.querySelectorAll(".a2-qcard").forEach((c, j) => {
          const d = q.opts[j];
          c.querySelector(".a2-card-lbl").innerHTML = `${LET[j]} · ${d}°`;
          if (d === q.deg) c.classList.add("right", "big");
          c.disabled = true;
        });
        if (!ok) card.classList.add("wrong");
        const off = Math.abs(deg - q.deg);
        after.appendChild(el("p", "a2-res " + (ok ? "good" : "bad"), ok ? `🎯 Spot on: ${LET[i]} is ${q.deg}°. +${SPOT_PTS}` : `❌ ${LET[i]} is ${deg}°, ${off}° ${deg > q.deg ? "too big" : "too small"}. ${q.deg}° was ${LET[q.opts.indexOf(q.deg)]}.`));
        after.appendChild(nextBtn(k + 1 < plan.spots.length ? "Next set →" : "See my score →", round4spot));
      });
      grid.appendChild(card);
    });
  }

  /* ----- round 4 (games started before Spot it): find x ----- */
  function round4() {
    toTop();
    const k = R.facts.length;
    if (k >= plan.facts.length) { finishAll(); return; }
    const f = plan.facts[k];
    body.innerHTML = "";
    body.appendChild(el("p", "a2-ttl", `Round 4 · Find x (${k + 1} of ${plan.facts.length})`));
    body.appendChild(el("p", "a2-target", escapeHtml(FACT_TITLE[f.kind])));
    body.appendChild(el("p", "a2-sub muted", "Not drawn to scale — use the angle facts!"));
    const fig = el("div", "a2-factfig"); fig.innerHTML = factSvg(f); body.appendChild(fig);
    const form = el("form", "ang-form");
    form.innerHTML = `<div class="ang-inrow"><span class="a2-xeq">x =</span><span class="ang-inwrap"><input class="ang-input" type="number" inputmode="numeric" min="1" max="359" step="1" placeholder="?" autocomplete="off" aria-label="x in degrees"/><span class="ang-deg">°</span></span></div><button type="submit" class="btn primary ang-go">Check</button><p class="ang-msg" aria-live="polite"></p>`;
    body.appendChild(form);
    const after = el("div", "a2-after"); body.appendChild(after);
    const input = form.querySelector("input"), msg = form.querySelector(".ang-msg");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = parseInt(input.value, 10);
      if (!Number.isFinite(v)) { input.focus(); return; }
      R.tries[k] = (R.tries[k] || 0) + 1;
      const ok = v === f.answer;
      if (ok || R.tries[k] >= 2) {
        R.facts.push({ ok: ok ? R.tries[k] : 0, given: v });
        save();
        fx(ok ? sound.fanfare : sound.buzz);
        form.querySelectorAll("input,button").forEach((x) => { x.disabled = true; });
        msg.textContent = "";
        after.appendChild(el("p", "a2-res " + (ok ? "good" : "bad"), ok ? `✅ x = ${f.answer}°${R.tries[k] === 1 ? " — first try! +50" : " — got it on the second try. +25"}` : `❌ x = ${f.answer}°`));
        after.appendChild(el("p", "a2-working", factWorking(f)));
        after.appendChild(nextBtn(k + 1 < plan.facts.length ? "Next question →" : "See my score →", round4));
      } else {
        save(); fx(sound.buzz);
        msg.className = "ang-msg warn";
        msg.textContent = `Not quite — one more try. Hint: ${f.kind === "line" ? "a straight line is 180°" : f.kind === "point" ? "a full turn is 360°" : "a triangle's angles add to 180°"}.`;
        input.select();
      }
    });
    setTimeout(() => { try { input.focus({ preventScroll: true }); } catch {} }, 50);
  }

  function roundDone(n, label) {
    toTop();
    const p = pts()[n - 1];
    body.innerHTML = "";
    body.appendChild(el("p", "a2-ttl", `Round ${n} done`));
    if (n === 2) body.appendChild(el("p", "a2-sub", R.draws.map((d) => `${drawEmo(d.err)} ${d.deg}° (you: ${d.drawn}°)`).join(" · ")));
    if (n === 3) body.appendChild(el("p", "a2-sub", R.picks.map((x) => (x.ok ? "✅" : "❌")).join(" ")));
    body.appendChild(el("p", "a2-pts", `+${p} points`));
    body.appendChild(nextBtn(label, advance));
  }

  function finishAll() {
    const fresh = !state.over; // false when it's today's result being looked at again
    if (fresh) {
      state.over = true;
      state.secs = Math.round((Date.now() - (state.startedAt || Date.now())) / 1000);
      state.score = pts().reduce((a, b) => a + b, 0);
      state.rounds = pts();
      save();
      fx(sound.fanfare);
    }
    drawSteps();
    body.innerHTML = "";
    ctx.onFinish(body, shareLines(), fresh);
  }

  function shareLines() {
    const r1 = `📐 ${state.won ? state.guesses.length : "X"}/${MAX_GUESSES}`;
    const r2 = "✏️ " + R.draws.map((d) => drawEmo(d.err)).join("");
    const r3 = "⚖️ " + R.picks.map((x) => (x.ok ? "🟩" : "🟥")).join("");
    const r4 = SPOT ? "🔍 " + R.spots.map((x) => (x.ok ? "🎯" : "❌")).join("") : "🧮 " + R.facts.map((f) => (f.ok === 1 ? "✅" : f.ok === 2 ? "☑️" : "❌")).join("");
    return { line1: `${r1} · ${r2}`, line2: `${r3} · ${r4}`, rounds: pts(), names: ROUNDS.map(([ico, name]) => `${ico} ${name}`) };
  }

  function show() {
    drawSteps();
    if (state.over) { finishAll(); return; }
    if (R.round === 1) round1();
    else if (R.round === 2) round2();
    else if (R.round === 3) round3();
    else if (SPOT) round4spot();
    else round4();
  }
  show();
}
