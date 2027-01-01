// quizkit.js — shared helpers for the Play-tab quiz games (Reveal cards, Bingo,
// Pairs, Class quiz, Grid claim…). They all reuse the question sets that the
// BT Dojo editor + AI generator produce, plus a tiny maths renderer so fractions
// and powers show properly. The Dojo keeps its own copies; new games use these.
import { STARTER_PACKS } from "./dojo-packs.js?v=20270101b";
import { getState, save } from "./storage.js?v=20270101b";
import { SUPPORT } from "./support.js?v=20270101b";

export function rint(n) { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n; }
export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export const norm = (s) => String(s).trim().toLowerCase();
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "s" + Math.random().toString(36).slice(2));
export const escapeHtml = (s) => String(s).replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m]));

// A question may accept more than one correct answer; `a` is the primary/display.
export const answersOf = (q) => (Array.isArray(q.answers) && q.answers.length) ? q.answers : [q.a];
export const isCorrect = (q, v) => new Set(answersOf(q).map(norm)).has(norm(v));

// Question sets shared with the Dojo: built-in starter packs + the teacher's saved sets.
export function allSets() {
  const d = getState().dojo;
  const saved = d && Array.isArray(d.sets) ? d.sets : [];
  return [...STARTER_PACKS, ...saved];
}
// The roster names from a saved wheel (for team/whole-class games).
export function rosterFromWheel(wheelId, parseEntries) {
  const w = (getState().wheels || []).find((x) => x.id === wheelId);
  return w ? parseEntries(w.text).map((s) => s.label).filter(Boolean) : [];
}

// Tiny maths markup renderer — the shared one for every game (no KaTeX, so it stays
// zero-dependency, offline and instant). Understands: fractions \frac{a}{b}; powers
// x^2 / x^{10}; subscripts a_1; square roots \sqrt{9}, \sqrt(9) or sqrt(9); the
// symbols \times \div \pm \mp \cdot \pi \theta \Delta \infty \approx \le \ge \ne
// \degree; and the ASCII shorthands >=, <=, != and ->. Plain text passes straight
// through, so it's safe to run on any question, answer or prose.
const GREEK = { alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", rho: "ρ", varrho: "ρ", sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω", Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω", Upsilon: "Υ" };
const OPS = "sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|coth|log|ln|lg|exp|lim|limsup|liminf|det|gcd|lcm|min|max|sup|inf|dim|ker|arg|bmod|mod";

export function mathHtml(str) {
  let s = String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // unwrap text/roman wrappers, keeping their contents
  s = s.replace(/\\(?:operatorname|mathrm|mathbb|mathcal|mathbf|mathsf|text|textrm|textbf)\s*\{([^{}]*)\}/g, "$1");
  // \pmod{n} -> (mod n); drop \left \right sizing before brackets
  s = s.replace(/\\pmod\s*\{([^{}]*)\}/g, "(mod $1)").replace(/\\(?:left|right|big|bigg|Big|Bigg)\b\s*/g, "");
  // fractions: \frac{a}{b} (and \dfrac / \tfrac)
  s = s.replace(/\\[dt]?frac\s*\{([^{}]*)\}\{([^{}]*)\}/g, '<span class="mfrac"><span class="mnum">$1</span><span class="mden">$2</span></span>');
  // square roots: \sqrt{..}, \sqrt(..), sqrt(..), or \sqrt 9. Render as √6 for a
  // simple number/variable, √(…) otherwise — no overline, which read ambiguously.
  const sqrtWrap = (inner) => {
    const t = String(inner).trim();
    const simple = /^[0-9]+(\.[0-9]+)?$/.test(t) || /^[a-zA-Z]$/.test(t);
    return '<span class="msqrt">' + (simple ? t : "(" + t + ")") + "</span>";
  };
  s = s.replace(/\\?sqrt\s*\{([^{}]*)\}/g, (_m, g) => sqrtWrap(g));
  s = s.replace(/\\?sqrt\s*\(([^()]*)\)/g, (_m, g) => sqrtWrap(g));
  s = s.replace(/\\sqrt\s*(\d+(?:\.\d+)?)/g, (_m, g) => sqrtWrap(g));
  // super / subscripts (braced group, then a single token)
  s = s.replace(/\^\{([^{}]*)\}/g, "<sup>$1</sup>").replace(/_\{([^{}]*)\}/g, "<sub>$1</sub>");
  s = s.replace(/\^(-?[0-9A-Za-z])/g, "<sup>$1</sup>").replace(/_(-?[0-9A-Za-z])/g, "<sub>$1</sub>");
  // big operators + calculus
  s = s.replace(/\\iint\b/g, "∬").replace(/\\oint\b/g, "∮").replace(/\\int\b/g, "∫")
       .replace(/\\sum\b/g, "∑").replace(/\\prod\b/g, "∏")
       .replace(/\\partial\b/g, "∂").replace(/\\nabla\b/g, "∇");
  // named symbols
  s = s.replace(/\\times/g, "×").replace(/\\div/g, "÷").replace(/\\pm/g, "±").replace(/\\mp/g, "∓")
       .replace(/\\leq?\b/g, "≤").replace(/\\geq?\b/g, "≥").replace(/\\neq?\b/g, "≠").replace(/\\approx\b/g, "≈")
       .replace(/\\equiv\b/g, "≡").replace(/\\propto\b/g, "∝").replace(/\\sim\b/g, "∼").replace(/\\cong\b/g, "≅")
       .replace(/\\cdot/g, "·").replace(/\\pi\b/g, "π").replace(/\\theta\b/g, "θ")
       .replace(/\\infty\b/g, "∞").replace(/\\degree\b/g, "°").replace(/\\deg\b/g, "°")
       .replace(/\\pm\b/g, "±").replace(/\\in\b/g, "∈").replace(/\\notin\b/g, "∉")
       .replace(/\\forall\b/g, "∀").replace(/\\exists\b/g, "∃")
       .replace(/\\(?:ldots|dots)\b/g, "…").replace(/\\cdots\b/g, "⋯")
       .replace(/\\Rightarrow\b/g, "⇒").replace(/\\Leftarrow\b/g, "⇐").replace(/\\Leftrightarrow\b/g, "⇔").replace(/\\implies\b/g, "⇒")
       .replace(/\\(?:to|rightarrow)\b/g, "→").replace(/\\leftarrow\b/g, "←").replace(/\\%/g, "%");
  // trig / log / limit operators -> upright words (no backslash)
  s = s.replace(new RegExp("\\\\(" + OPS + ")\\b", "g"), "$1");
  // Greek letters
  for (const k in GREEK) s = s.replace(new RegExp("\\\\" + k + "\\b", "g"), GREEK[k]);
  // spacing commands (\, \; \: \! \ ) and \quad -> plain spaces
  s = s.replace(/\\[,;:! ]/g, " ").replace(/\\q?quad\b/g, "  ");
  // ASCII shorthands (note < > are already entity-escaped above)
  s = s.replace(/&lt;=/g, "≤").replace(/&gt;=/g, "≥").replace(/!=/g, "≠").replace(/-&gt;/g, "→");
  return s;
}

// A question is on screen. On a phone topbar.js puts it at the very top and slides
// the site's header away, so the question and its box still show with the keyboard
// open. False on bigger screens, where nothing moves.
export const playTop = (node) => !window.dispatchEvent(new CustomEvent("sd:play", { detail: node, cancelable: true }));
export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

// Shrink `face`'s font-size until it fits inside `box` (a fixed-size tile), so a
// wordy answer wraps and scales down instead of being clipped. Runs after the
// next layout pass so the box has real dimensions.
export function fitText(box, face, max = 26, min = 9) {
  if (!box || !face) return;
  requestAnimationFrame(() => {
    if (!box.clientHeight) return;
    let size = max;
    face.style.fontSize = size + "px";
    while (size > min && (box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1)) {
      size -= 1; face.style.fontSize = size + "px";
    }
  });
}

// Big on-board display text (Reveal / Bingo caller / Class quiz): keep the large
// readable size for normal answers, but scale a very long one down so it doesn't
// overrun the board. maxVh caps the block's height as a fraction of the viewport.
export function fitBlock(face, maxVh = 0.4, max = 60, min = 22) {
  if (!face) return;
  requestAnimationFrame(() => {
    const cap = Math.max(140, Math.round((window.innerHeight || 800) * maxVh));
    let size = max, guard = 0;
    face.style.fontSize = size + "px";
    while (size > min && face.scrollHeight > cap && guard++ < 200) { size -= 2; face.style.fontSize = size + "px"; }
  });
}

/* ---------- AI set generation (shared with the Dojo's hosted generator) ---------- */
// Calls the Cloudflare Worker, saves the new set into the shared dojo.sets store
// (so it shows up in every game), and returns it. Throws on failure.
export async function generateSet(topic, count = 12, tries = 3) {
  // The model occasionally returns output the Worker can't parse, so retry a few
  // times before giving up — most failures clear on the next attempt.
  let lastErr;
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      const headers = { "Content-Type": "application/json" };
      if (SUPPORT.dojoGenerateToken) headers["x-dojo-token"] = SUPPORT.dojoGenerateToken;
      const res = await fetch(SUPPORT.dojoGenerateEndpoint, { method: "POST", headers, body: JSON.stringify({ topic, count }) });
      if (!res.ok) throw new Error("status " + res.status);
      const data = await res.json();
      const qs = Array.isArray(data.questions) ? data.questions.filter((q) => q && q.q && q.a).map((q) => {
        const out = { q: String(q.q), a: String(q.a), distractors: Array.isArray(q.distractors) ? q.distractors.map(String) : [] };
        if (Array.isArray(q.answers) && q.answers.length > 1) out.answers = q.answers.map(String);
        return out;
      }) : [];
      if (qs.length < 2) throw new Error("empty");
      const s = getState();
      if (!s.dojo) s.dojo = {};
      if (!Array.isArray(s.dojo.sets)) s.dojo.sets = [];
      const set = { id: uid(), name: (data.name || topic).slice(0, 60), questions: qs };
      s.dojo.sets.push(set); save();
      return set;
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

// A ready-made "type a topic → Generate" row. onGenerated(newSet, flashMsg) fires
// on success (after the set is saved). Degrades gracefully when AI isn't set up.
// How many questions the generator can be asked for. The Worker clamps to this
// same ceiling, so keep the two in step.
export const GEN_COUNTS = [8, 10, 12, 16, 20, 25, 30];

export function makeGenerateRow(onGenerated) {
  const wrap = el("div", "dojo-field");
  wrap.appendChild(el("label", "dojo-lbl", "Generate a set with AI — type a topic"));
  const row = el("div", "dojo-genrow");
  const input = el("input", "dojo-input"); input.placeholder = "e.g. Year 8 equations, KS2 homophones…"; input.maxLength = 120;
  const count = el("select", "dojo-select dojo-select-sm dojo-gencount"); count.title = "How many questions";
  GEN_COUNTS.forEach((n) => { const o = el("option"); o.value = n; o.textContent = n + " Qs"; if (n === 12) o.selected = true; count.appendChild(o); });
  const btn = el("button", "btn primary", "Generate");
  row.append(input, count, btn); wrap.appendChild(row);
  const note = el("p", "dojo-hint dojo-gennote"); note.hidden = true; wrap.appendChild(note);
  const doGen = async () => {
    const t = input.value.trim(); if (!t) return;
    if (!SUPPORT.dojoGenerateEndpoint) { note.hidden = false; note.textContent = "AI generation isn't switched on for this site yet — pick or make a set below."; return; }
    btn.disabled = true; const orig = btn.textContent; btn.textContent = "Generating…"; note.hidden = true;
    try {
      const set = await generateSet(t, +count.value);
      onGenerated(set, `Generated ${set.questions.length} questions on “${t}” — ready to play.`);
    } catch {
      btn.disabled = false; btn.textContent = orig;
      note.hidden = false; note.textContent = "Couldn't generate that just now — try again, or pick a set below.";
    }
  };
  btn.addEventListener("click", doGen);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") doGen(); });
  return wrap;
}

// Long boards open on their first ten rows (and yours), with a button for the rest.
const SHORT_ROWS = 10;
export function shortList(box, list, n, rows = SHORT_ROWS) {
  if (n <= rows) return;
  list.classList.add("is-short"); list.style.setProperty("--short", rows);
  [...list.children].forEach((r, i) => { if (i >= rows && !r.classList.contains("me")) r.classList.add("lb-extra"); });
  const b = el("button", "lb-all", `See all ${n}`); b.type = "button";
  b.addEventListener("click", () => { list.classList.remove("is-short"); b.remove(); });
  list.after(b);
}
