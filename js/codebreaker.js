// codebreaker.js — Maths Codebreaker. Students solve maths (or any-topic) questions,
// use the code to turn each answer into a letter, then reassemble the letters to
// reveal a hidden message — a kind note, a lesson keyword, or a maths joke.
//
// Built to stop guessing: the message is NEVER shown to the solver (no "clue"),
// jokes are hidden whole (setup AND punchline are in the code), letters come only
// from solving (a number→letter key), and the clues are shuffled — you must solve
// each one and drop its letter into its numbered box to unjumble the message.
//
// Two ways to use it:
//   • Teacher worksheet — printable A4, with a one-click answer key.
//   • Play online — a quiz where the player never sees the message up front; it
//     assembles itself as they crack each clue. Shareable by link.
//
// Questions are either generated locally (guaranteed-correct maths) or written by
// AI for ANY topic (via the codebreaker-gen Edge Function, answers validated as
// whole numbers). Zero deps.
import { el, escapeHtml, shuffle, mathHtml } from "./quizkit.js?v=20261211o";
import { getState, save } from "./storage.js?v=20261211o";
import * as sound from "./sound.js?v=20261211o";
import { codebreakerQuestions } from "./supa.js?v=20261211o";

const rint = (n) => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % Math.max(1, n); };
const rnd = (lo, hi) => lo + rint(hi - lo + 1);
const pick = (arr) => arr[rint(arr.length)];

// Maths jokes — [setup, punchline]. The WHOLE joke (setup + punchline) is hidden
// in the code, so a student who knows the gag still has to do every question.
const JOKES = [
  ["Why was six afraid of seven?", "Because seven eight nine"],
  ["Why did the maths book look sad?", "It had too many problems"],
  ["What did the zero say to the eight?", "Nice belt"],
  ["How do you make seven even?", "Remove the s"],
  ["What do you call a crushed angle?", "A rectangle"],
  ["Why not argue with a right angle?", "They are always right"],
  ["What is a birds favourite maths?", "Owl gebra"],
  ["Why was the lesson so long?", "The teacher went on a tangent"],
  ["What do you call an adorable angle?", "An acute angle"],
  ["What do geometry teachers lay down?", "Area rugs"],
  ["What tool is best at maths?", "Multi pliers"],
  ["What snake is best at maths?", "An adder"],
  ["Why did the student sit on the floor?", "The teacher said no tables"],
  ["Which king loved fractions?", "Henry the eighth"],
  ["What do you call a number that moves?", "A roman numeral"],
  ["Why was the equals sign so humble?", "It was neither greater nor less"],
];

// Local maths generators — each gen(difficulty) returns { q, a } with a correct int.
const baseGens = {
  times: (d) => { const hi = d === "easy" ? 10 : 12; const a = rnd(2, hi), b = rnd(2, hi); return { q: `${a} × ${b}`, a: a * b }; },
  add: (d) => { const hi = d === "easy" ? 20 : d === "hard" ? 99 : 50; const a = rnd(2, hi), b = rnd(2, hi); return { q: `${a} + ${b}`, a: a + b }; },
  sub: (d) => { const hi = d === "easy" ? 20 : d === "hard" ? 99 : 50; const a = rnd(10, hi), b = rnd(1, a - 1); return { q: `${a} − ${b}`, a: a - b }; },
  mult: (d) => { const hi = d === "easy" ? 9 : d === "hard" ? 20 : 12; const a = rnd(2, hi), b = rnd(2, hi); return { q: `${a} × ${b}`, a: a * b }; },
  div: (d) => { const hi = d === "easy" ? 10 : 12; const b = rnd(2, hi), q = rnd(2, d === "hard" ? 20 : 12); return { q: `${b * q} ÷ ${b}`, a: q }; },
  squares: (d) => { const hi = d === "easy" ? 10 : d === "hard" ? 20 : 15; const n = rnd(2, hi); return { q: `${n}²`, a: n * n }; },
};
const TOPICS = {
  times: { label: "Times tables", gen: baseGens.times },
  add: { label: "Addition", gen: baseGens.add },
  sub: { label: "Subtraction", gen: baseGens.sub },
  mult: { label: "Multiplication", gen: baseGens.mult },
  div: { label: "Division", gen: baseGens.div },
  squares: { label: "Square numbers", gen: baseGens.squares },
  mixed: { label: "Mixed", gen: (d) => pick([baseGens.times, baseGens.add, baseGens.sub, baseGens.div])(d) },
};

// Message → letters & spaces only (punctuation dropped so the reveal stays clean).
const normMsg = (s) => String(s || "").toUpperCase().replace(/[^A-Z ]+/g, " ").replace(/\s+/g, " ").trim();
const fullJoke = (i) => `${JOKES[i][0]} ${JOKES[i][1]}`;

// A question pool from the chosen local maths topic: answer → [question strings].
function poolFromTopic(topicKey, diff, need) {
  const topic = TOPICS[topicKey] || TOPICS.times;
  const pool = new Map(); let guard = 0;
  const target = Math.max((need || 0) + 4, 16);
  while (pool.size < target && guard++ < 9000) {
    const { q, a } = topic.gen(diff);
    if (!Number.isInteger(a) || a < 0) continue;
    if (!pool.has(a)) pool.set(a, []);
    const arr = pool.get(a); if (arr.length < 8 && !arr.includes(q)) arr.push(q);
  }
  return pool;
}
// A pool from AI-written { q, a } pairs (answers already validated as whole numbers).
function poolFromAI(questions) {
  const pool = new Map();
  (questions || []).forEach(({ q, a }) => {
    if (!Number.isInteger(a) || a < 0) return;
    if (!pool.has(a)) pool.set(a, []);
    const arr = pool.get(a); if (arr.length < 8 && !arr.includes(q)) arr.push(q);
  });
  return pool;
}

// Build the puzzle: give each DISTINCT letter a distinct code number, then make a
// question for every letter of the message (repeats reuse the number but vary the
// question). Returns null if the pool can't supply enough distinct answers.
function build(message, pool, label) {
  const msg = normMsg(message);
  const letters = [...new Set(msg.split("").filter((ch) => /[A-Z]/.test(ch)))];
  if (!letters.length) return null;
  const answers = shuffle([...pool.keys()]);
  if (answers.length < letters.length) return null;
  const code = {}; // letter -> number
  letters.forEach((L, i) => { code[L] = answers[i]; });
  const picks = {}; let pos = 0;
  const tokens = msg.split("").map((ch) => {
    if (/[A-Z]/.test(ch)) {
      const a = code[ch]; const qs = pool.get(a); picks[a] = picks[a] || 0;
      const q = qs[picks[a] % qs.length]; picks[a]++; pos++;
      return { type: "letter", letter: ch, a, q, pos };
    }
    return { type: "space" };
  });
  return { message: msg, label: label || "", code, tokens, letters };
}

/* ---------- share: a no-spoiler play link (lightly encoded) ---------- */
function encodePuzzle(p) {
  try { return btoa(unescape(encodeURIComponent(JSON.stringify(p)))).replace(/=+$/, ""); } catch { return ""; }
}
function decodePuzzle(str) {
  try { return JSON.parse(decodeURIComponent(escape(atob(str)))); } catch { return null; }
}

export function initCodebreaker(root) {
  const panel = root.querySelector(".codebreaker-panel");
  if (!panel) return;
  let toastTimer;
  const toast = (m) => {
    try {
      let t = document.querySelector("#toast");
      if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
      t.textContent = m; t.hidden = false;
      clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
    } catch {}
  };
  const cfg = () => {
    const s = getState(); if (!s.codebreaker) s.codebreaker = {};
    const d = s.codebreaker;
    if (typeof d.message !== "string") d.message = "";
    if (typeof d.title !== "string") d.title = "Maths Codebreaker";
    if (typeof d.aiTopic !== "string") d.aiTopic = "";
    if (!["topic", "ai"].includes(d.source)) d.source = "topic";
    if (!TOPICS[d.topic]) d.topic = "times";
    if (!["easy", "medium", "hard"].includes(d.diff)) d.diff = "medium";
    return d;
  };
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };

  // Shared play link? Launch straight into play, with the message hidden.
  const hash = (location.hash || "").match(/[#&]cb=([A-Za-z0-9+/=_-]+)/);
  if (hash) {
    const p = decodePuzzle(hash[1]);
    if (p && p.m) {
      const c = cfg();
      c.source = p.src === "ai" ? "ai" : "topic";
      if (p.t && TOPICS[p.t]) c.topic = p.t;
      if (["easy", "medium", "hard"].includes(p.d)) c.diff = p.d;
      if (typeof p.ai === "string") c.aiTopic = p.ai;
      if (typeof p.ti === "string") c.title = p.ti;
      save();
      launch(p.m, "play", { fromShare: true });
      return;
    }
  }

  /* ======================= pool orchestration ======================= */
  async function makePool(c, need) {
    if (c.source === "ai" && c.aiTopic.trim()) {
      const qs = await codebreakerQuestions(c.aiTopic.trim(), c.diff, 26);
      if (!qs) return null;
      return { pool: poolFromAI(qs), label: `AI · ${c.aiTopic.trim()}` };
    }
    return { pool: poolFromTopic(c.topic, c.diff, need), label: (TOPICS[c.topic] || TOPICS.times).label };
  }

  async function launch(rawMessage, mode, opts = {}) {
    const c = cfg();
    const message = normMsg(rawMessage);
    if (!message) { renderLobby("Type a message, or pick a joke, first."); return; }
    const need = new Set(message.split("").filter((ch) => /[A-Z]/.test(ch))).size;

    // Spinner while we build (AI can take a moment).
    panel.innerHTML = "";
    const load = el("div", "cb-loading");
    load.appendChild(el("div", "cb-spin"));
    load.appendChild(el("p", "muted", c.source === "ai" ? "Writing questions with AI…" : "Building your codebreaker…"));
    panel.appendChild(load);

    let pr = null;
    try { pr = await makePool(c, need); } catch { pr = null; }
    if (!pr) { renderLobby(c.source === "ai" ? "Couldn't get AI questions for that topic right now — try a clearer topic, or switch to a built-in maths topic." : "Couldn't build that — try again."); return; }
    const data = build(message, pr.pool, pr.label);
    if (!data) {
      renderLobby(c.source === "ai"
        ? "That topic didn't give enough different number answers — try a broader topic or a shorter message."
        : "That topic can't make enough different answers for this message — try a shorter message, or Addition / Times tables.");
      return;
    }
    fx(sound.beep);
    if (mode === "play") renderPuzzle(data, true, opts);
    else renderPuzzle(data, false, opts);
  }

  /* ============================= LOBBY ============================= */
  function renderLobby(flash) {
    panel.innerHTML = "";
    const c = cfg();
    const card = el("div", "cb-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Teacher tool · Quiz game"));
    card.appendChild(el("h2", "dojo-title", "Maths Codebreaker"));
    card.appendChild(el("p", "dojo-lede", "Students crack a hidden message by solving questions and decoding each answer into a letter. The message is never shown up front — no peeking, no guessing the joke — so they have to do the maths. Print it as an A4 worksheet, or play it online."));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));

    // --- 1. What should the code spell? ---
    card.appendChild(el("p", "cb-step", "1 · What should the code spell?"));
    const msgField = el("div", "dojo-field");
    const msg = el("textarea", "dojo-input cb-msg"); msg.rows = 2; msg.maxLength = 160;
    msg.placeholder = "Type your own — e.g. WELL DONE YEAR 7 — or pick a joke below";
    msg.value = c.message || "";
    msg.addEventListener("input", () => { c.message = msg.value; save(); });
    msgField.appendChild(msg);
    card.appendChild(msgField);

    const jokeRow = el("div", "cb-jokerow");
    jokeRow.appendChild(el("span", "muted", "…or a maths joke (hidden whole):"));
    const jokeSel = el("select", "dojo-select dojo-select-sm");
    const o0 = el("option"); o0.value = ""; o0.textContent = "Choose a joke…"; jokeSel.appendChild(o0);
    JOKES.forEach(([setup], i) => { const o = el("option"); o.value = String(i); o.textContent = setup; jokeSel.appendChild(o); });
    jokeSel.addEventListener("change", () => { const i = +jokeSel.value; if (JOKES[i]) { c.message = fullJoke(i); msg.value = c.message; save(); } });
    jokeRow.appendChild(jokeSel);
    card.appendChild(jokeRow);

    // --- 2. What should they solve? ---
    card.appendChild(el("p", "cb-step", "2 · What should they solve?"));
    const srcTabs = el("div", "cb-srctabs");
    const tabTopic = el("button", "cb-srctab" + (c.source === "topic" ? " on" : ""), "Built-in maths");
    const tabAI = el("button", "cb-srctab" + (c.source === "ai" ? " on" : ""), "✨ AI topic (any subject)");
    srcTabs.append(tabTopic, tabAI);
    card.appendChild(srcTabs);

    // Topic panel
    const topicPane = el("div", "cb-srcpane");
    const topicWrap = el("div", "dojo-field dojo-field-inline");
    topicWrap.appendChild(el("label", "dojo-lbl", "Questions"));
    const topic = el("select", "dojo-select");
    Object.keys(TOPICS).forEach((k) => { const o = el("option"); o.value = k; o.textContent = TOPICS[k].label; if (k === c.topic) o.selected = true; topic.appendChild(o); });
    topic.addEventListener("change", () => { c.topic = topic.value; save(); });
    topicWrap.appendChild(topic);
    topicPane.appendChild(topicWrap);

    // AI panel
    const aiPane = el("div", "cb-srcpane");
    const aiWrap = el("div", "dojo-field");
    aiWrap.appendChild(el("label", "dojo-lbl", "Any topic — AI writes the questions"));
    const aiInput = el("input", "dojo-input"); aiInput.maxLength = 80;
    aiInput.placeholder = "e.g. the solar system · Roman numerals · World Cup facts · fractions of 100";
    aiInput.value = c.aiTopic || "";
    aiInput.addEventListener("input", () => { c.aiTopic = aiInput.value; save(); });
    aiWrap.appendChild(aiInput);
    aiWrap.appendChild(el("p", "dojo-hint", "The AI only writes questions with whole-number answers, and every maths topic still works offline."));
    aiPane.appendChild(aiWrap);

    const paneHost = el("div");
    const showPane = () => { paneHost.innerHTML = ""; paneHost.appendChild(c.source === "ai" ? aiPane : topicPane); tabTopic.classList.toggle("on", c.source === "topic"); tabAI.classList.toggle("on", c.source === "ai"); };
    tabTopic.addEventListener("click", () => { c.source = "topic"; save(); showPane(); });
    tabAI.addEventListener("click", () => { c.source = "ai"; save(); showPane(); });
    showPane();
    card.appendChild(paneHost);

    // Difficulty + title (shared)
    const opts = el("div", "cb-optsrow");
    const diffWrap = el("div", "dojo-field dojo-field-inline");
    diffWrap.appendChild(el("label", "dojo-lbl", "Difficulty"));
    const diff = el("select", "dojo-select dojo-select-sm");
    [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]].forEach(([v, t]) => { const o = el("option"); o.value = v; o.textContent = t; if (v === c.diff) o.selected = true; diff.appendChild(o); });
    diff.addEventListener("change", () => { c.diff = diff.value; save(); });
    diffWrap.appendChild(diff);
    const titleWrap = el("div", "dojo-field dojo-field-inline cb-titlewrap");
    titleWrap.appendChild(el("label", "dojo-lbl", "Title"));
    const title = el("input", "dojo-input"); title.maxLength = 60; title.value = c.title || "Maths Codebreaker";
    title.addEventListener("input", () => { c.title = title.value; save(); });
    titleWrap.appendChild(title);
    opts.append(diffWrap, titleWrap);
    card.appendChild(opts);

    // --- 3. Make it ---
    card.appendChild(el("p", "cb-step", "3 · Make it"));
    const actions = el("div", "cb-actions");
    const sheetBtn = el("button", "btn primary cb-make", "📄 Teacher worksheet");
    const playBtn = el("button", "btn cb-make", "💻 Play online");
    sheetBtn.addEventListener("click", () => launch(msg.value, "sheet"));
    playBtn.addEventListener("click", () => launch(msg.value, "play"));
    actions.append(sheetBtn, playBtn);
    card.appendChild(actions);

    const surprise = el("button", "btn ghost cb-surprise", "🎲 Surprise me — play a hidden joke");
    surprise.addEventListener("click", () => { const i = rint(JOKES.length); c.message = fullJoke(i); save(); launch(fullJoke(i), "play", { surprise: true }); });
    card.appendChild(surprise);

    card.appendChild(el("p", "dojo-hint", "Anti-guess by design: the message stays hidden, jokes are encoded whole, and the clues are shuffled — the only way through is the maths."));
    panel.appendChild(card);
  }

  /* ===================== PUZZLE (worksheet / play) ===================== */
  // interactive=false → printable worksheet (blank boxes; teacher answer key).
  // interactive=true  → online play (type answers; message assembles; hidden until cracked).
  function renderPuzzle(data, interactive, opts = {}) {
    const c = cfg();
    panel.innerHTML = "";
    const wrap = el("div", "cb-wrap");

    // Controls (never printed).
    const bar = el("div", "cb-controls cb-noprint");
    const edit = el("button", "btn ghost", "‹ Edit");
    edit.addEventListener("click", () => renderLobby());
    const regen = el("button", "btn ghost", "↻ New questions");
    regen.addEventListener("click", () => launch(data.message, interactive ? "play" : "sheet"));
    const modeBtn = el("button", "btn ghost", interactive ? "📄 Worksheet" : "💻 Play online");
    modeBtn.addEventListener("click", () => renderPuzzleSwitch(data, !interactive));
    const shareBtn = el("button", "btn ghost", "🔗 Copy play link");
    shareBtn.addEventListener("click", () => {
      const payload = encodePuzzle({ m: data.message, src: c.source, t: c.topic, d: c.diff, ti: c.title, ai: c.aiTopic });
      const url = `${location.origin}${location.pathname}#cb=${payload}`;
      try { navigator.clipboard.writeText(url); toast("Play link copied — the player won't see the message."); } catch { toast(url); }
    });
    const keyBtn = el("button", "btn ghost", "Show answers");
    const printBtn = el("button", "btn primary", "🖨 Print A4");
    printBtn.addEventListener("click", () => window.print());
    bar.append(edit, regen, modeBtn, shareBtn);
    if (!interactive) bar.append(keyBtn, printBtn);
    wrap.appendChild(bar);

    // The sheet / board.
    const sheet = el("div", "cb-sheet cb-print");
    sheet.appendChild(el("h1", "cb-title", escapeHtml(c.title || "Maths Codebreaker")));
    if (!interactive) sheet.appendChild(el("p", "cb-name", "Name: ___________________________    Date: _______________"));
    sheet.appendChild(el("p", "cb-instructions", interactive
      ? "Crack every clue to reveal the hidden message. Type each answer — get it right and its letter drops into place."
      : "Work out each answer, use the code to turn it into a letter, then write each letter in its numbered box below to reveal the hidden message."));

    // Code key — number → letter, sorted by number (compact; gives nothing away).
    const keyWrap = el("div", "cb-key");
    keyWrap.appendChild(el("p", "cb-key-ttl", "The code"));
    const keyGrid = el("div", "cb-key-grid");
    Object.entries(data.code).map(([L, n]) => [n, L]).sort((a, b) => a[0] - b[0]).forEach(([n, L]) => {
      const cell = el("div", "cb-key-cell"); cell.innerHTML = `<span class="cb-key-num">${n}</span><span class="cb-key-eq">=</span><span class="cb-key-let">${L}</span>`; keyGrid.appendChild(cell);
    });
    keyWrap.appendChild(keyGrid);
    sheet.appendChild(keyWrap);

    // The hidden message grid — numbered boxes grouped into words. This is where
    // the message appears; it starts empty and is filled by reassembling the clues.
    sheet.appendChild(el("p", "cb-grid-ttl", interactive ? "The message" : "The message — write each letter in its numbered box"));
    const grid = el("div", "cb-grid");
    const gridBoxes = {}; // pos -> box element
    let gword = el("div", "cb-gword");
    const finishGW = () => { if (gword.childElementCount) grid.appendChild(gword); gword = el("div", "cb-gword"); };
    data.tokens.forEach((t) => {
      if (t.type === "space") { finishGW(); return; }
      const box = el("div", "cb-gbox");
      const slot = el("div", "cb-gslot"); // the letter lands here
      const num = el("div", "cb-gnum", String(t.pos));
      box.append(slot, num);
      gridBoxes[t.pos] = slot;
      gword.appendChild(box);
    });
    finishGW();
    sheet.appendChild(grid);

    // The clues — one per letter, SHUFFLED, each tagged with its box number.
    sheet.appendChild(el("p", "cb-clues-ttl", "The clues"));
    const clues = el("div", "cb-clues");
    const order = shuffle(data.tokens.filter((t) => t.type === "letter"));
    const cells = [];
    order.forEach((t) => {
      const cell = el("div", "cb-clue");
      cell.appendChild(el("span", "cb-clue-no", String(t.pos)));
      cell.appendChild(el("span", "cb-clue-q", mathHtml(t.q) + " ="));
      if (interactive) {
        const inp = el("input", "cb-in"); inp.type = "text"; inp.inputMode = "numeric"; inp.autocomplete = "off"; inp.setAttribute("aria-label", "answer for clue " + t.pos);
        const letEl = el("span", "cb-clue-let");
        const check = () => {
          const v = inp.value.trim();
          if (v === "") { inp.classList.remove("ok", "no"); letEl.textContent = ""; if (gridBoxes[t.pos]) { gridBoxes[t.pos].textContent = ""; gridBoxes[t.pos].classList.remove("lit"); } updateProgress(); return; }
          if (Number(v) === t.a) {
            inp.classList.add("ok"); inp.classList.remove("no"); letEl.textContent = t.letter;
            if (gridBoxes[t.pos]) { gridBoxes[t.pos].textContent = t.letter; gridBoxes[t.pos].classList.add("lit"); }
            cell.classList.add("done"); fx(sound.tick); checkWin();
          } else {
            inp.classList.add("no"); inp.classList.remove("ok"); letEl.textContent = "";
            if (gridBoxes[t.pos]) { gridBoxes[t.pos].textContent = ""; gridBoxes[t.pos].classList.remove("lit"); }
            cell.classList.remove("done");
          }
          updateProgress();
        };
        inp.addEventListener("input", check);
        cell.append(inp, letEl);
        cells.push({ inp, t });
      } else {
        cell.appendChild(el("span", "cb-clue-ans"));   // write the answer
        cell.appendChild(el("span", "cb-clue-letbox")); // write the letter
      }
      clues.appendChild(cell);
    });
    sheet.appendChild(clues);

    // Progress + win (play only).
    let prog = null, banner = null;
    if (interactive) {
      prog = el("p", "cb-progress muted"); sheet.appendChild(prog);
      banner = el("div", "cb-win"); banner.hidden = true; sheet.appendChild(banner);
    }
    function updateProgress() {
      if (!prog) return;
      const done = cells.filter((x) => Number(x.inp.value.trim()) === x.t.a).length;
      prog.textContent = `${done} / ${cells.length} clues cracked`;
    }
    function checkWin() {
      if (!interactive) return;
      if (cells.every((x) => Number(x.inp.value.trim()) === x.t.a)) {
        banner.hidden = false; banner.innerHTML = "";
        banner.appendChild(el("p", "cb-win-ttl", "🎉 Cracked it!"));
        banner.appendChild(el("p", "cb-win-msg", data.message));
        const again = el("button", "btn ghost", "🎲 New puzzle");
        again.addEventListener("click", () => launch(data.message, "play"));
        const lobby = el("button", "btn ghost", "Make your own");
        lobby.addEventListener("click", () => renderLobby());
        const row = el("div", "cb-win-actions"); row.append(again, lobby); banner.appendChild(row);
        fx(sound.fanfare);
        try { banner.scrollIntoView({ behavior: "smooth", block: "center" }); } catch {}
      }
    }
    if (interactive) updateProgress();

    // Teacher answer key (worksheet only; toggled, and printed when shown).
    if (!interactive) {
      const key = el("div", "cb-answerkey"); key.hidden = true;
      key.appendChild(el("p", "cb-ak-ttl", "Answer key (teacher)"));
      key.appendChild(el("p", "cb-ak-msg", "Message: " + escapeHtml(data.message)));
      const akGrid = el("div", "cb-ak-grid");
      data.tokens.filter((t) => t.type === "letter").forEach((t) => { const d = el("div", "cb-ak-cell"); d.innerHTML = `<b>${t.pos}.</b> ${mathHtml(t.q)} = <b>${t.a}</b> → ${t.letter}`; akGrid.appendChild(d); });
      key.appendChild(akGrid);
      sheet.appendChild(key);
      keyBtn.addEventListener("click", () => { key.hidden = !key.hidden; keyBtn.textContent = key.hidden ? "Show answers" : "Hide answers"; });
    }

    wrap.appendChild(sheet);
    panel.appendChild(wrap);
    if (interactive) setTimeout(() => { const first = panel.querySelector(".cb-in"); if (first) first.focus(); }, 30);
  }

  // Switch worksheet <-> play on the SAME message (fresh questions each way is fine).
  function renderPuzzleSwitch(data, toInteractive) { launch(data.message, toInteractive ? "play" : "sheet"); }

  renderLobby();
}
