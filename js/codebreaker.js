// codebreaker.js — Maths Codebreaker: a teacher worksheet generator. Students
// solve maths questions, use the code to turn each answer into a letter, and the
// letters spell out a hidden message — their own text, or a maths joke. Printable
// to A4, or played online (type the answers and the message cracks itself). The
// teacher gets a one-click answer key. Questions are generated locally so the
// answers are always correct. Zero deps.
import { el, escapeHtml, shuffle } from "./quizkit.js?v=20261204d";
import { getState, save } from "./storage.js?v=20261204d";
import * as sound from "./sound.js?v=20261204d";

const rint = (n) => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % Math.max(1, n); };
const rnd = (lo, hi) => lo + rint(hi - lo + 1);
const pick = (arr) => arr[rint(arr.length)];

// Maths jokes — [setup, PUNCHLINE]. Punchlines are the hidden message, so they're
// letters and spaces only; the setup can be shown as the worksheet's clue.
const JOKES = [
  ["Why was six afraid of seven?", "BECAUSE SEVEN EIGHT NINE"],
  ["Why did seven eat nine?", "YOU NEED THREE SQUARE MEALS A DAY"],
  ["Why did the maths book look so sad?", "IT HAD TOO MANY PROBLEMS"],
  ["What did the zero say to the eight?", "NICE BELT"],
  ["How do you make seven an even number?", "REMOVE THE S"],
  ["What do you call a crushed angle?", "A RECTANGLE"],
  ["Why should you never argue with a right angle?", "THEY ARE ALWAYS RIGHT"],
  ["What is a bird's favourite kind of maths?", "OWL GEBRA"],
  ["Why was the maths lesson so long?", "THE TEACHER WENT ON A TANGENT"],
  ["What do you call an adorable angle?", "AN ACUTE ANGLE"],
  ["What do geometry teachers put on the floor?", "AREA RUGS"],
  ["What tool is best at maths?", "MULTI PLIERS"],
  ["What do you call a number that cannot keep still?", "A ROMAN NUMERAL"],
  ["What snake is the best at maths?", "AN ADDER"],
  ["Why did the student do their sums on the floor?", "THE TEACHER SAID NO TABLES"],
  ["What is a maths teacher's favourite kind of tree?", "A GEOME TREE"],
];

// Topics: each gen(difficulty) returns { q, a } with a guaranteed-correct answer.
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

// Build a codebreaker: assign each distinct letter a unique answer (its code),
// then generate a question for every letter of the message. Returns null if the
// topic can't produce enough distinct answers for the message.
function build(message, topicKey, diff) {
  const topic = TOPICS[topicKey] || TOPICS.times;
  const msg = String(message || "").toUpperCase();
  const letters = [...new Set(msg.split("").filter((ch) => /[A-Z]/.test(ch)))];
  if (!letters.length) return null;
  const pool = new Map(); // answer -> [question strings]
  let guard = 0;
  while (pool.size < Math.max(letters.length + 4, 14) && guard++ < 6000) {
    const { q, a } = topic.gen(diff);
    if (!Number.isInteger(a) || a < 0) continue;
    if (!pool.has(a)) pool.set(a, []);
    const arr = pool.get(a); if (arr.length < 6 && !arr.includes(q)) arr.push(q);
  }
  const answers = shuffle([...pool.keys()]);
  if (answers.length < letters.length) return null;
  const code = {}; // letter -> number
  letters.forEach((L, i) => { code[L] = answers[i]; });
  const picks = {}; // round-robin index per answer, for variety on repeats
  const tokens = msg.split("").map((ch) => {
    if (/[A-Z]/.test(ch)) { const a = code[ch]; const qs = pool.get(a); picks[a] = (picks[a] || 0); const q = qs[picks[a] % qs.length]; picks[a]++; return { type: "letter", letter: ch, a, q }; }
    if (ch === " ") return { type: "space" };
    return { type: "lit", ch };
  });
  return { message: msg, topicLabel: topic.label, code, tokens, letters };
}

export function initCodebreaker(root) {
  const panel = root.querySelector(".codebreaker-panel");
  if (!panel) return;
  const cfg = () => {
    const s = getState(); if (!s.codebreaker) s.codebreaker = {};
    const d = s.codebreaker;
    if (typeof d.message !== "string") d.message = "";
    if (typeof d.setup !== "string") d.setup = "";
    if (typeof d.title !== "string") d.title = "Maths Codebreaker";
    if (!TOPICS[d.topic]) d.topic = "times";
    if (!["easy", "medium", "hard"].includes(d.diff)) d.diff = "medium";
    return d;
  };
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };

  /* ================= CONFIG ================= */
  function renderLobby(flash) {
    panel.innerHTML = "";
    const c = cfg();
    const card = el("div", "cb-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Teacher tool"));
    card.appendChild(el("h2", "dojo-title", "Maths Codebreaker"));
    card.appendChild(el("p", "dojo-lede", "Make a codebreaker worksheet in seconds. Students solve maths questions, use the code to turn each answer into a letter, and the letters reveal a hidden message — type your own, or pick a maths joke. Print it to A4, or play it online. A teacher answer key is one click away."));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));

    // Message
    const msgField = el("div", "dojo-field");
    msgField.appendChild(el("label", "dojo-lbl", "Hidden message"));
    const msg = el("textarea", "dojo-input cb-msg"); msg.rows = 2; msg.maxLength = 120; msg.placeholder = "Type what the code should spell — e.g. WELL DONE YEAR 7"; msg.value = c.message || "";
    msg.addEventListener("input", () => { c.message = msg.value; c.setup = ""; save(); });
    msgField.appendChild(msg);
    card.appendChild(msgField);

    // Joke picker
    const jokeRow = el("div", "cb-jokerow");
    jokeRow.appendChild(el("span", "muted", "…or use a maths joke:"));
    const jokeSel = el("select", "dojo-select dojo-select-sm");
    const o0 = el("option"); o0.value = ""; o0.textContent = "Choose a joke…"; jokeSel.appendChild(o0);
    JOKES.forEach(([setup], i) => { const o = el("option"); o.value = String(i); o.textContent = setup; jokeSel.appendChild(o); });
    jokeSel.addEventListener("change", () => { const i = +jokeSel.value; if (JOKES[i]) { c.message = JOKES[i][1]; c.setup = JOKES[i][0]; msg.value = c.message; save(); } });
    const rand = el("button", "btn ghost cb-rand", "🎲 Random joke");
    rand.addEventListener("click", () => { const i = rint(JOKES.length); c.message = JOKES[i][1]; c.setup = JOKES[i][0]; msg.value = c.message; jokeSel.value = String(i); save(); });
    jokeRow.append(jokeSel, rand);
    card.appendChild(jokeRow);

    // Topic + difficulty
    const opts = el("div", "cb-optsrow");
    const topicWrap = el("div", "dojo-field dojo-field-inline");
    topicWrap.appendChild(el("label", "dojo-lbl", "Questions"));
    const topic = el("select", "dojo-select");
    Object.keys(TOPICS).forEach((k) => { const o = el("option"); o.value = k; o.textContent = TOPICS[k].label; if (k === c.topic) o.selected = true; topic.appendChild(o); });
    topic.addEventListener("change", () => { c.topic = topic.value; save(); });
    topicWrap.appendChild(topic);
    const diffWrap = el("div", "dojo-field dojo-field-inline");
    diffWrap.appendChild(el("label", "dojo-lbl", "Difficulty"));
    const diff = el("select", "dojo-select dojo-select-sm");
    [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]].forEach(([v, t]) => { const o = el("option"); o.value = v; o.textContent = t; if (v === c.diff) o.selected = true; diff.appendChild(o); });
    diff.addEventListener("change", () => { c.diff = diff.value; save(); });
    diffWrap.appendChild(diff);
    opts.append(topicWrap, diffWrap);
    card.appendChild(opts);

    // Title
    const titleField = el("div", "dojo-field");
    titleField.appendChild(el("label", "dojo-lbl", "Worksheet title"));
    const title = el("input", "dojo-input"); title.maxLength = 60; title.value = c.title || "Maths Codebreaker";
    title.addEventListener("input", () => { c.title = title.value; save(); });
    titleField.appendChild(title);
    card.appendChild(titleField);

    const go = el("button", "btn primary cb-make", "Make codebreaker");
    const note = el("p", "muted cb-note"); note.hidden = true;
    go.addEventListener("click", () => {
      const text = (msg.value || "").trim();
      if (!text) { note.hidden = false; note.textContent = "Type a message, or pick a joke, first."; msg.focus(); return; }
      const data = build(text, c.topic, c.diff);
      if (!data) { note.hidden = false; note.textContent = "That topic can't make enough different answers for this message — try a shorter message, or a topic like Addition or Times tables."; return; }
      fx(sound.beep); renderSheet(data, false);
    });
    card.append(go, note);
    card.appendChild(el("p", "dojo-hint", "Tip: the message can be anything — a well-done note, a lesson keyword, a starter instruction, or a joke. Questions are generated with guaranteed-correct answers."));
    panel.appendChild(card);
  }

  /* ================= WORKSHEET ================= */
  function renderSheet(data, interactive) {
    const c = cfg();
    panel.innerHTML = "";
    const wrap = el("div", "cb-wrap");

    // Controls (not printed).
    const bar = el("div", "cb-controls cb-noprint");
    const edit = el("button", "btn ghost", "‹ Edit");
    edit.addEventListener("click", () => renderLobby());
    const regen = el("button", "btn ghost", "↻ New questions");
    regen.addEventListener("click", () => { const d = build(data.message, c.topic, c.diff); if (d) { fx(sound.tick); renderSheet(d, interactive); } });
    const modeBtn = el("button", "btn ghost", interactive ? "📄 Worksheet" : "💻 Play online");
    modeBtn.addEventListener("click", () => renderSheet(data, !interactive));
    const keyBtn = el("button", "btn ghost", "Show answers");
    const printBtn = el("button", "btn primary", "🖨 Print A4");
    printBtn.addEventListener("click", () => window.print());
    bar.append(edit, regen, modeBtn, keyBtn, printBtn);
    wrap.appendChild(bar);

    // The printable sheet.
    const sheet = el("div", "cb-sheet cb-print");
    sheet.appendChild(el("h1", "cb-title", escapeHtml(c.title || "Maths Codebreaker")));
    sheet.appendChild(el("p", "cb-name", "Name: ___________________________    Date: _______________"));
    if (c.setup) sheet.appendChild(el("p", "cb-clue", `Crack the code to answer: ${escapeHtml(c.setup)}`));
    sheet.appendChild(el("p", "cb-instructions", "Work out each answer. Use the code to turn every answer into a letter, then read the letters to reveal the message."));

    // Code key — answer → letter, sorted by number for quick lookup.
    const keyWrap = el("div", "cb-key");
    keyWrap.appendChild(el("p", "cb-key-ttl", "The code"));
    const keyGrid = el("div", "cb-key-grid");
    Object.entries(data.code).map(([L, n]) => [n, L]).sort((a, b) => a[0] - b[0]).forEach(([n, L]) => {
      const cell = el("div", "cb-key-cell"); cell.innerHTML = `<span class="cb-key-num">${n}</span><span class="cb-key-eq">=</span><span class="cb-key-let">${L}</span>`; keyGrid.appendChild(cell);
    });
    keyWrap.appendChild(keyGrid);
    sheet.appendChild(keyWrap);

    // Questions, grouped into words.
    const words = el("div", "cb-words");
    let word = el("div", "cb-word");
    const letterCells = [];
    const finishWord = () => { if (word.childElementCount) words.appendChild(word); word = el("div", "cb-word"); };
    data.tokens.forEach((t) => {
      if (t.type === "space") { finishWord(); return; }
      if (t.type === "lit") { const lit = el("div", "cb-lit", t.ch); word.appendChild(lit); return; }
      const cell = el("div", "cb-cell");
      cell.appendChild(el("div", "cb-q", escapeHtml(t.q) + " ="));
      if (interactive) {
        const inp = el("input", "cb-in"); inp.type = "text"; inp.inputMode = "numeric"; inp.autocomplete = "off"; inp.setAttribute("aria-label", "answer");
        const letterBox = el("div", "cb-letter");
        const checkCell = () => {
          const v = inp.value.trim();
          if (v === "") { inp.classList.remove("ok", "no"); letterBox.textContent = ""; cell.classList.remove("done"); return; }
          if (Number(v) === t.a) { inp.classList.add("ok"); inp.classList.remove("no"); letterBox.textContent = t.letter; cell.classList.add("done"); checkWin(); }
          else { inp.classList.add("no"); inp.classList.remove("ok"); letterBox.textContent = ""; cell.classList.remove("done"); }
        };
        inp.addEventListener("input", checkCell);
        cell.append(inp, letterBox);
        letterCells.push({ inp, letterBox, t, cell, checkCell });
      } else {
        cell.appendChild(el("div", "cb-ansbox"));
        cell.appendChild(el("div", "cb-letterbox"));
      }
      word.appendChild(cell);
    });
    finishWord();
    sheet.appendChild(words);

    // Reveal strip (the blanks that spell the message) — print worksheet only.
    if (!interactive) {
      const reveal = el("p", "cb-revealline muted", "Message: " + data.tokens.map((t) => t.type === "space" ? "   " : t.type === "lit" ? t.ch : "_").join(""));
      sheet.appendChild(reveal);
    }

    // Interactive win banner.
    let banner = null;
    if (interactive) { banner = el("p", "cb-win"); banner.hidden = true; sheet.appendChild(banner); }
    function checkWin() {
      if (!interactive) return;
      if (letterCells.every((x) => Number(x.inp.value.trim()) === x.t.a)) {
        banner.hidden = false; banner.textContent = "🎉 Cracked it! " + data.message; fx(sound.fanfare);
      }
    }

    // Teacher answer key (toggle; always printed if shown).
    const key = el("div", "cb-answerkey"); key.hidden = true;
    key.appendChild(el("p", "cb-ak-ttl", "Answer key (teacher)"));
    key.appendChild(el("p", "cb-ak-msg", "Message: " + escapeHtml(data.message)));
    const akGrid = el("div", "cb-ak-grid");
    data.tokens.filter((t) => t.type === "letter").forEach((t) => { const d = el("div", "cb-ak-cell"); d.innerHTML = `<span>${escapeHtml(t.q)}</span> = <b>${t.a}</b> → ${t.letter}`; akGrid.appendChild(d); });
    key.appendChild(akGrid);
    sheet.appendChild(key);
    keyBtn.addEventListener("click", () => { key.hidden = !key.hidden; keyBtn.textContent = key.hidden ? "Show answers" : "Hide answers"; });

    wrap.appendChild(sheet);
    panel.appendChild(wrap);
    if (interactive) setTimeout(() => { const first = panel.querySelector(".cb-in"); if (first) first.focus(); }, 30);
  }

  renderLobby();
}
