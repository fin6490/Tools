// mathkeyboard.js — a small, reusable on-screen maths keyboard for any game or
// quiz where players type a maths answer. It complements the device keyboard by
// giving one-tap access to digits, operators and the symbols that are awkward to
// type (π, √, ², ³, ×, ÷, fractions, brackets). Keys insert at the caret and
// fire a normal `input` event, so a game's existing listeners (and Enter-to-
// submit) keep working untouched.
//
//   mathKeyboard(input, { layout, anchor })      — bind a pad to one input
//     (tucked: true starts it folded away, for answers that are mostly words)
//   mathKeyboardFor(scope, { selector, layout })  — one pad that follows focus
//
// Zero deps beyond the shared `el` helper; themed with the site's CSS variables.
import { el } from "./quizkit.js?v=20261225c";

const read = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const coarse = () => { try { return window.matchMedia && window.matchMedia("(pointer: coarse)").matches; } catch { return false; } };

// Key specs. ins = text to insert; act = a special action; span = grid columns.
const K = (label, o = {}) => ({ label, ...o });
const LAYOUTS = {
  full: [
    K("π", { ins: "π" }), K("√", { ins: "√" }), K("x²", { ins: "²" }), K("x³", { ins: "³" }), K("^", { ins: "^" }), K("(", { ins: "(" }), K(")", { ins: ")" }),
    K("7", { ins: "7" }), K("8", { ins: "8" }), K("9", { ins: "9" }), K("+", { ins: "+" }), K("−", { ins: "-" }), K("×", { ins: "×" }), K("÷", { ins: "÷" }),
    K("4", { ins: "4" }), K("5", { ins: "5" }), K("6", { ins: "6" }), K(".", { ins: "." }), K(",", { ins: "," }), K("/", { ins: "/" }), K("=", { ins: "=" }),
    K("1", { ins: "1" }), K("2", { ins: "2" }), K("3", { ins: "3" }), K("0", { ins: "0" }), K("⌫", { act: "back", cls: "mk-util" }), K("↵", { act: "enter", cls: "mk-enter", span: 2 }),
  ],
  numeric: [
    K("7", { ins: "7" }), K("8", { ins: "8" }), K("9", { ins: "9" }),
    K("4", { ins: "4" }), K("5", { ins: "5" }), K("6", { ins: "6" }),
    K("1", { ins: "1" }), K("2", { ins: "2" }), K("3", { ins: "3" }),
    K("⌫", { act: "back", cls: "mk-util" }), K("0", { ins: "0" }), K("↵", { act: "enter", cls: "mk-enter" }),
  ],
};
const COLS = { full: 7, numeric: 3 };

function insertAtCaret(input, text) {
  if (!input) return;
  const v = input.value;
  let s = input.selectionStart, e = input.selectionEnd;
  if (s == null || e == null) { s = e = v.length; }
  input.value = v.slice(0, s) + text + v.slice(e);
  const pos = s + text.length;
  try { input.setSelectionRange(pos, pos); } catch { /* number inputs can throw */ }
  input.dispatchEvent(new Event("input", { bubbles: true }));
}
function backspace(input) {
  if (!input) return;
  const v = input.value;
  let s = input.selectionStart, e = input.selectionEnd;
  if (s == null || e == null) { s = e = v.length; }
  if (s === e) { if (s === 0) return; s -= 1; }
  input.value = v.slice(0, s) + v.slice(e);
  try { input.setSelectionRange(s, s); } catch { /* ignore */ }
  input.dispatchEvent(new Event("input", { bubbles: true }));
}
function pressEnter(input) {
  if (!input) return;
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true }));
}

// Build the pad element. getInput() returns the input keys should act on.
function buildPad(layout, getInput, tucked = false) {
  const keys = LAYOUTS[layout] || LAYOUTS.full;
  const wrap = el("div", "mk");
  const openKey = "spindeck.mkOpen";
  const toggle = el("button", "mk-toggle"); toggle.type = "button";
  const pad = el("div", "mk-pad mk-" + (LAYOUTS[layout] ? layout : "full"));
  pad.style.gridTemplateColumns = `repeat(${COLS[layout] || 7}, 1fr)`;
  pad.setAttribute("role", "group"); pad.setAttribute("aria-label", "Maths keyboard");

  const setOpen = (open) => {
    wrap.classList.toggle("is-open", open);
    toggle.textContent = open ? "⌨ Hide maths keys" : "⌨ Maths keys";
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    pad.hidden = !open;
  };
  toggle.addEventListener("click", () => { const open = !wrap.classList.contains("is-open"); setOpen(open); if (!tucked) write(openKey, open ? "1" : "0"); });

  for (const k of keys) {
    const b = el("button", "mk-key" + (k.cls ? " " + k.cls : ""), k.label);
    b.type = "button";
    if (k.span) b.style.gridColumn = `span ${k.span}`;
    b.setAttribute("aria-label", k.act === "back" ? "Backspace" : k.act === "enter" ? "Enter" : k.ins || k.label);
    // Keep focus/selection in the input: block the button from stealing it.
    b.addEventListener("pointerdown", (e) => e.preventDefault());
    b.addEventListener("mousedown", (e) => e.preventDefault());
    b.addEventListener("click", () => {
      const input = getInput(); if (!input) return;
      if (k.act === "back") backspace(input);
      else if (k.act === "enter") pressEnter(input);
      else if (k.ins != null) insertAtCaret(input, k.ins);
    });
    pad.appendChild(b);
  }
  wrap.append(toggle, pad);
  setOpen(!tucked && read(openKey, coarse() ? "1" : "0") === "1");
  return wrap;
}

// Bind a pad to a single input, inserted right after `anchor` (or the input).
export function mathKeyboard(input, { layout = "full", anchor = null, tucked = false } = {}) {
  if (!input) return null;
  const pad = buildPad(layout, () => input, tucked);
  const after = anchor || input;
  if (after.parentNode) after.insertAdjacentElement("afterend", pad);
  return pad;
}

// One shared pad for a group of inputs: it acts on whichever matching input was
// focused last. Good for grids of answer cells (e.g. the codebreaker).
export function mathKeyboardFor(scope, { selector, layout = "numeric", mount = null } = {}) {
  if (!scope) return null;
  let current = scope.querySelector(selector) || null;
  scope.addEventListener("focusin", (e) => { if (e.target && e.target.matches && e.target.matches(selector)) current = e.target; });
  const pad = buildPad(layout, () => (current && current.isConnected ? current : (current = scope.querySelector(selector))));
  (mount || scope).appendChild(pad);
  return pad;
}
