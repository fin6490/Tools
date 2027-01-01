// howto.js — one "How to play" per page. A start screen's rules fold also takes
// in the page's own text (the .tool-more fold that generate.mjs writes under the
// game: what it is, who it's for, questions), so there's a single link to open.
// Without a rules fold on the start screen, the page's own fold stays where it is.
let pageText = null, wasOpen = false;

function takePageText() {
  // Only for the game this page was written for: tabs switch games without a reload.
  const copy = document.querySelector(".tool-copy"), app = document.getElementById("app");
  if (!copy || !app || copy.dataset.for !== app.dataset.view || copy.dataset.own) return null; // data-own: this page shows it itself
  if (!pageText) {
    const fold = copy.querySelector(".tool-more");
    if (!fold) return null;
    pageText = fold.querySelector(".tool-more-body"); wasOpen = fold.open;
    fold.remove();
  }
  return pageText;
}

// lines: the rules, as short HTML list items. extra: nodes to show under them.
export function howToPlay(lines = [], extra = []) {
  const d = document.createElement("details"); d.className = "lobby-how";
  d.innerHTML = `<summary>How to play</summary><div class="lobby-how-body">${lines.length ? `<ul class="lobby-how-list">${lines.map((l) => `<li>${l}</li>`).join("")}</ul>` : ""}</div>`;
  const body = d.lastChild;
  extra.forEach((n) => body.appendChild(n));
  const more = takePageText();
  if (more) { body.appendChild(more); if (wasOpen) { d.open = true; wasOpen = false; } }
  return d;
}
