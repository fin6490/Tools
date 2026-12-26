// numbers.js — a random number generator (range, count, no-repeats, presets),
// plus the Thermostat class game (a secret number the class guides a guesser to).
import { getState, save } from "./storage.js?v=20261226a";
import { track } from "./track.js?v=20261226a";

const PRESETS = {
  dice:    { min: 1, max: 6,  count: 1, unique: false },
  d20:     { min: 1, max: 20, count: 1, unique: false },
  coin:    { min: 1, max: 2,  count: 1, unique: false }, // shown as Heads/Tails
  h100:    { min: 1, max: 100, count: 1, unique: false },
  lottery: { min: 1, max: 49, count: 6, unique: true },
};

// A fair whole number in [min, max] from the browser's cryptographic source
// (rejection sampling, so no value is more likely than another).
function randInt(min, max) {
  const span = max - min + 1;
  if (!(span > 0)) return min;
  const c = globalThis.crypto;
  if (!c?.getRandomValues || span > 2 ** 32) return min + Math.floor(Math.random() * span);
  const limit = Math.floor(2 ** 32 / span) * span, buf = new Uint32Array(1);
  do { c.getRandomValues(buf); } while (buf[0] >= limit);
  return min + (buf[0] % span);
}

export function initNumbers(root) {
  const minEl = root.querySelector("#numMin");
  const maxEl = root.querySelector("#numMax");
  const countEl = root.querySelector("#numCount");
  const uniqueEl = root.querySelector("#numUnique");
  const resultEl = root.querySelector("#numResult");
  const metaEl = root.querySelector("#numMeta");
  const copyBtn = root.querySelector("#numCopy");
  const genBtn = root.querySelector("#numGenerate");

  const cfg = () => {
    const s = getState();
    if (!s.numbers) s.numbers = { min: 1, max: 100, count: 1, unique: false };
    return s.numbers;
  };

  // restore
  const c = cfg();
  minEl.value = c.min; maxEl.value = c.max; countEl.value = c.count; uniqueEl.checked = c.unique;

  // Persist raw values as typed — do NOT reorder here (that fights typing).
  function persist() {
    Object.assign(cfg(), {
      min: Math.round(Number(minEl.value) || 0),
      max: Math.round(Number(maxEl.value) || 0),
      count: Math.max(1, Math.round(Number(countEl.value) || 1)),
      unique: uniqueEl.checked,
    });
    save();
  }
  [minEl, maxEl, countEl, uniqueEl].forEach((el) => el.addEventListener("input", persist));

  function generate() {
    // Normalise only now: swap if min > max, then reflect it in the fields.
    let min = Math.round(Number(minEl.value) || 0);
    let max = Math.round(Number(maxEl.value) || 0);
    if (min > max) { [min, max] = [max, min]; }
    minEl.value = min; maxEl.value = max;
    const count = Math.max(1, Math.round(Number(countEl.value) || 1));
    const unique = uniqueEl.checked;
    Object.assign(cfg(), { min, max, count, unique });
    save();
    const rangeSize = max - min + 1;
    let n = count;
    let note = "";
    let nums = [];

    if (unique) {
      if (n > rangeSize) { n = rangeSize; note = `only ${rangeSize} unique values in range`; }
      // partial Fisher–Yates over the range
      const pool = Array.from({ length: rangeSize }, (_, i) => min + i);
      for (let i = 0; i < n; i++) {
        const j = randInt(i, rangeSize - 1);
        [pool[i], pool[j]] = [pool[j], pool[i]];
        nums.push(pool[i]);
      }
    } else {
      for (let i = 0; i < n; i++) nums.push(randInt(min, max));
    }

    renderResult(nums, note);
  }

  function renderResult(nums, note) {
    resultEl.innerHTML = "";
    const coin = cfg().min === 1 && cfg().max === 2; // friendly coin labels
    nums.forEach((v) => {
      const chip = document.createElement("span");
      chip.className = "num-chip" + (nums.length === 1 ? " solo" : "");
      chip.textContent = coin ? (v === 1 ? "Heads" : "Tails") : String(v);
      resultEl.appendChild(chip);
    });
    let meta = "";
    if (nums.length > 1) {
      const sum = nums.reduce((a, b) => a + b, 0);
      meta = `${nums.length} numbers · sum ${sum} · mean ${(sum / nums.length).toFixed(1)}`;
    }
    if (note) meta = meta ? `${meta} · ${note}` : note;
    metaEl.textContent = meta;
    copyBtn.hidden = !nums.length;
    copyBtn._value = nums.join(", ");
  }

  genBtn.addEventListener("click", generate);
  root.querySelectorAll("[data-preset]").forEach((b) =>
    b.addEventListener("click", () => {
      const preset = PRESETS[b.dataset.preset];
      if (!preset) return;
      minEl.value = preset.min; maxEl.value = preset.max;
      countEl.value = preset.count; uniqueEl.checked = preset.unique;
      generate();
    })
  );

  initModes(root);

  copyBtn.addEventListener("click", () => {
    navigator.clipboard?.writeText(copyBtn._value || "");
    const orig = copyBtn.textContent;
    copyBtn.textContent = "Copied";
    setTimeout(() => { copyBtn.textContent = orig; }, 1400);
  });
}

// ---------- mode switch: Random numbers | Thermostat game ----------
function initModes(root) {
  const gen = root.querySelector("#numGen"), box = root.querySelector("#numThermo");
  const tabs = [...root.querySelectorAll("[data-num-mode]")];
  if (!gen || !box || !tabs.length) return;
  let game = null;
  const show = (mode, remember = true) => {
    const thermo = mode === "thermo";
    tabs.forEach((t) => { const on = t.dataset.numMode === mode; t.classList.toggle("is-active", on); t.setAttribute("aria-selected", on ? "true" : "false"); });
    gen.hidden = thermo; box.hidden = !thermo;
    if (thermo && !game) game = initThermo(box);
    if (!thermo && game) game.pause();
    if (remember) { const s = getState(); s.numbers = s.numbers || {}; s.numbers.mode = mode; save(); }
  };
  tabs.forEach((t) => t.addEventListener("click", () => show(t.dataset.numMode)));
  // /random-number-generator/?game=thermostat (or #thermostat) opens the game.
  const want = /thermostat/i.test(location.search + location.hash) ? "thermo" : getState().numbers?.mode;
  if (want === "thermo") show("thermo", false);
}

// ---------- Thermostat: a class guiding game ----------
// One pupil (the guesser) turns their back to the board. The board shows a
// secret number and a rule; the class guides the guesser to it using only the
// clues the rule allows, against the clock.
const RANGES = [[1, 20], [1, 50], [1, 100], [1, 1000]];
const TIMES = [30, 60, 90, 0];
const RULES = {
  hotcold: { name: "Hotter or colder", text: "The guesser calls out numbers. The class may only say “hotter”, “colder” or “boiling!”." },
  highlow: { name: "Higher or lower", text: "The guesser calls out numbers. The class may only say “higher” or “lower”." },
  factors: { name: "Factors and multiples", text: "The class may only call out factors or multiples of the number. The guesser works out what links them." },
  calcs: { name: "Calculations only", text: "The class may only call out calculations that equal the number, like 6 × 7 for 42. Never the number itself." },
  props: { name: "Properties only", text: "The class may only describe the number: odd or even, prime, square, how many digits, what it's a multiple of. No saying it or anything close." },
};
const RULE_KEYS = Object.keys(RULES);

const factorsOf = (n) => { const out = []; for (let d = 1; d * d <= n; d++) if (n % d === 0) { out.push(d); if (d * d !== n) out.push(n / d); } return out.sort((a, b) => a - b); };
const isSquare = (n) => n > 0 && Number.isInteger(Math.sqrt(n));
const isCube = (n) => n > 0 && Math.round(Math.cbrt(n)) ** 3 === n;
const isTri = (n) => n > 0 && isSquare(8 * n + 1);
function factsOf(n) {
  const f = factorsOf(n), tags = [n % 2 ? "odd" : "even"];
  if (f.length === 2) tags.push("prime");
  if (isSquare(n)) tags.push("square");
  if (isCube(n)) tags.push("cube");
  if (isTri(n)) tags.push("triangular");
  const digits = String(n).split("").reduce((a, d) => a + +d, 0);
  return [
    ["Factors", f.join(", ")],
    ["Multiples", [2, 3, 4, 5].map((k) => k * n).join(", ") + "…"],
    ["It is", tags.join(", ") + ` · ${String(n).length} digit${String(n).length > 1 ? "s" : ""} · digit sum ${digits}`],
  ];
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

function initThermo(box) {
  const st = () => { const s = getState(); s.numbers = s.numbers || {}; if (!s.numbers.thermo) s.numbers.thermo = { range: 2, rule: "hotcold", time: 60 }; return s.numbers.thermo; };
  let round = null, timer = 0, tally = { played: 0, won: 0, best: null };
  const stop = () => { if (timer) { clearInterval(timer); timer = 0; } };

  function pickTarget(min, max, rule) {
    // Factors and multiples needs a number with something to say about it.
    for (let i = 0; i < 40; i++) { const n = randInt(min, max); if (rule !== "factors" || factorsOf(n).length >= 4 || max < 12) return n; }
    return randInt(min, max);
  }

  function chips(list, cur, attr, label) {
    return `<div class="th-field"><span class="th-label">${label}</span><div class="th-chips">${list.map(([v, t]) => `<button class="chip${String(v) === String(cur) ? " is-on" : ""}" data-${attr}="${v}">${t}</button>`).join("")}</div></div>`;
  }

  function setup() {
    stop(); round = null;
    const c = st();
    box.innerHTML = `
      <div class="th-head"><h2>Thermostat</h2><p class="muted">The class guiding game. One pupil, the guesser, stands with their back to the board. The board shows a secret number, and the class guides the guesser to it using only the clues the rule allows.</p></div>
      ${chips(RANGES.map((r, i) => [i, `${r[0]}–${r[1]}`]), c.range, "range", "Numbers")}
      ${chips([...RULE_KEYS.map((k) => [k, RULES[k].name]), ["mix", "Surprise me"]], c.rule, "rule", "Rule")}
      ${chips(TIMES.map((t) => [t, t ? `${t} s` : "No limit"]), c.time, "time", "Time")}
      <p class="th-ruletext">${esc(c.rule === "mix" ? "A different rule each round." : RULES[c.rule].text)}</p>
      <button class="btn primary th-go">Start a round</button>
      ${tally.played ? `<p class="th-tally">${tallyText()}</p>` : ""}`;
    box.querySelectorAll("[data-range]").forEach((b) => b.addEventListener("click", () => { st().range = +b.dataset.range; save(); setup(); }));
    box.querySelectorAll("[data-rule]").forEach((b) => b.addEventListener("click", () => { st().rule = b.dataset.rule; save(); setup(); }));
    box.querySelectorAll("[data-time]").forEach((b) => b.addEventListener("click", () => { st().time = +b.dataset.time; save(); setup(); }));
    box.querySelector(".th-go").addEventListener("click", ready);
  }

  function tallyText() {
    return `Rounds: ${tally.played} · guessed: ${tally.won}${tally.best != null ? ` · fastest: ${clock(tally.best)}` : ""}`;
  }

  function ready() {
    stop();
    const c = st(), [min, max] = RANGES[c.range] || RANGES[2];
    const rule = c.rule === "mix" ? RULE_KEYS[randInt(0, RULE_KEYS.length - 1)] : c.rule;
    round = { min, max, rule, n: pickTarget(min, max, rule), limit: c.time, left: c.time, t0: 0, used: 0 };
    box.innerHTML = `
      <div class="th-ready">
        <p class="th-kick">Round ${tally.played + 1} · ${esc(RULES[rule].name)}</p>
        <p class="th-big-msg">Guesser: turn your back to the board</p>
        <p class="muted">${esc(RULES[rule].text)}</p>
        <div class="th-row"><button class="btn primary th-show">Show the number</button><button class="btn ghost th-back">Settings</button></div>
      </div>`;
    box.querySelector(".th-show").addEventListener("click", live);
    box.querySelector(".th-back").addEventListener("click", setup);
  }

  function live() {
    const r = round; if (!r) return;
    r.t0 = performance.now();
    track("thermo_round", { rule: r.rule, range: `${r.min}-${r.max}`, time: r.limit || "none" });
    const pct = r.max > r.min ? (r.n - r.min) / (r.max - r.min) : 1;
    box.innerHTML = `
      <div class="th-live">
        <div class="th-top"><span class="th-rule">${esc(RULES[r.rule].name)}</span><span class="th-clock" aria-live="off">${r.limit ? clock(r.limit) : "0:00"}</span></div>
        <div class="th-stage">
          <div class="th-therm" aria-hidden="true"><span class="th-tmax">${r.max}</span><div class="th-tube"><div class="th-fill" style="height:${Math.round(8 + pct * 88)}%"></div></div><div class="th-bulb"></div><span class="th-tmin">${r.min}</span></div>
          <div class="th-num" aria-label="The secret number">${r.n}</div>
        </div>
        <p class="th-ruletext">${esc(RULES[r.rule].text)}</p>
        <div class="th-row">
          <button class="btn primary th-got">Guessed it!</button>
          <button class="btn ghost th-hide">Hide number</button>
          <button class="btn ghost th-skip">Give up</button>
        </div>
        <details class="th-help"><summary>Help for the class</summary><dl>${factsOf(r.n).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl></details>
      </div>`;
    const clockEl = box.querySelector(".th-clock"), numEl = box.querySelector(".th-num"), hideBtn = box.querySelector(".th-hide");
    box.querySelector(".th-got").addEventListener("click", () => finish(true));
    box.querySelector(".th-skip").addEventListener("click", () => finish(false));
    hideBtn.addEventListener("click", () => { const h = numEl.classList.toggle("is-hidden"); hideBtn.textContent = h ? "Show number" : "Hide number"; });
    timer = setInterval(() => {
      r.used = (performance.now() - r.t0) / 1000;
      if (r.limit) {
        r.left = Math.max(0, r.limit - r.used);
        clockEl.textContent = clock(Math.ceil(r.left));
        clockEl.classList.toggle("is-low", r.left <= 10);
        if (r.left <= 0) finish(false, true);
      } else clockEl.textContent = clock(r.used);
    }, 200);
  }

  function finish(won, timeUp = false) {
    const r = round; if (!r) return;
    stop();
    r.used = Math.min(r.limit || Infinity, (performance.now() - r.t0) / 1000);
    tally.played += 1;
    if (won) { tally.won += 1; if (tally.best == null || r.used < tally.best) tally.best = r.used; }
    track("thermo_end", { rule: r.rule, won: won ? 1 : 0, secs: Math.round(r.used) });
    box.innerHTML = `
      <div class="th-done ${won ? "is-won" : "is-lost"}">
        <p class="th-kick">${won ? "Guessed it!" : timeUp ? "Time's up!" : "Round over"}</p>
        <p class="th-big-msg">${won ? `Found ${r.n} in ${clock(r.used)}` : `The number was ${r.n}`}</p>
        <p class="th-tally">${tallyText()}</p>
        <div class="th-row"><button class="btn primary th-next">Next round</button><button class="btn ghost th-back">Settings</button></div>
      </div>`;
    box.querySelector(".th-next").addEventListener("click", ready);
    box.querySelector(".th-back").addEventListener("click", setup);
    round = null;
  }

  setup();
  return { pause: () => { if (round && timer) { stop(); ready(); } } };
}
