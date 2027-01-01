// lobby.js — the start screen every daily shares. One picture, one line, one big
// button. Under it: what's next today, a row of small links, the top five, and a
// single "More" that holds everything else. Nothing here explains itself at length;
// if a start screen needs a paragraph, it belongs in "How to play".
import { el, escapeHtml, playTop } from "./quizkit.js?v=20270101b";
import { ico, gameIcon } from "./art.js?v=20270101b";
import { DAILIES, BONUS, DAILY_SET, dailyDone, nextDaily, dayGoal, goalText, tagNext } from "./dailies.js?v=20270101b";
import { howToPlay } from "./howto.js?v=20270101b";

const FLAME = ico("flame", "ico-flame");

// "✓ Done today · 🔥 6-day streak", or just the streak, or nothing at all.
export function lobbyStatus({ done = "", streak = 0 } = {}) {
  const bits = [done ? `<b class="lob-ok">✓ ${done}</b>` : "", streak >= 2 ? `<span class="lob-streak">${FLAME} ${streak}-day streak</span>` : ""].filter(Boolean);
  const p = el("p", "lob-status", bits.join(" "));
  p.hidden = !bits.length;
  return p;
}

// Play pressed: if a phone can't show the whole game, the site's header makes way for
// it. (On the way down, as the card and its panel part when the game is drawn.)
const makeRoom = (go) => go.addEventListener("click", () => {
  const card = go.closest(".lob-play").parentElement, panel = card.parentElement;
  requestAnimationFrame(() => {
    const game = panel && panel.firstElementChild;
    if (game && game !== card && game.getBoundingClientRect().bottom > window.innerHeight) playTop(game);
  });
}, true);

// The next daily. Once this one's done it's the big button and the page's own
// button steps back to a quiet one; `keep` leaves the page's button in charge
// once the day's three are in (Deep Dive, where there's always another dive).
export function lobbyNext(go, currentId, { keep = false } = {}) {
  const done = dailyDone(), next = nextDaily(currentId, done), goal = dayGoal(done);
  const box = el("div", "lob-play");
  // Three puzzles, then the fishing trip, the same as after a game.
  const fish = !!(done[currentId] && goal.met && !done[BONUS.id]);
  const big = !fish && !!(done[currentId] && next && !(keep && goal.met));
  if (fish) {
    const a = el("a", "btn primary lob-next", "Now go fishing →");
    a.href = BONUS.href; tagNext(a, BONUS.id, currentId, "lobby");
    box.appendChild(a);
    go.classList.remove("primary"); go.classList.add("ghost");
  }
  if (big) {
    const a = el("a", "btn primary lob-next", `Next: ${gameIcon(next.id)} ${escapeHtml(next.short)} →`);
    a.href = next.href; tagNext(a, next.id, currentId, "next");
    box.appendChild(a);
    go.classList.remove("primary"); go.classList.add("ghost");
  }
  box.appendChild(go);
  if (!done[currentId]) makeRoom(go);
  const n = DAILIES.filter((d) => done[d.id]).length;
  if (n) {
    const line = el("p", "lob-today");
    line.innerHTML = `<a href="/daily/" class="lob-count"><span class="dl-set-pips" aria-hidden="true">${Array.from({ length: DAILY_SET }, (_, i) => `<span class="dl-set-pip${i < n ? " on" : ""}"></span>`).join("")}</span> ${goalText(goal)}</a>`;
    if (next && !big && done[currentId]) {
      const a = el("a", "lob-then", `Next: ${escapeHtml(next.short)} →`);
      a.href = next.href; tagNext(a, next.id, currentId, "strip");
      line.appendChild(a);
    }
    box.appendChild(line);
  }
  return box;
}

// Small icon links in a row. { icon, label, href | go | panel, cls }: `panel` is a
// node the link shows and hides, placed under the row.
export function lobbyLinks(items) {
  const box = el("div", "lob-linkbox"), row = el("div", "lob-links");
  box.appendChild(row);
  items.filter(Boolean).forEach(({ icon, label, href, go, panel, cls = "" }) => {
    const t = el(href ? "a" : "button", "lob-link " + cls, `<span class="lob-link-ico" aria-hidden="true">${icon === "?" ? "?" : ico(icon)}</span><span>${escapeHtml(label)}</span>`);
    if (href) t.href = href; else t.type = "button";
    if (go) t.addEventListener("click", go);
    if (panel) {
      const isDet = panel.tagName === "DETAILS", on = () => (isDet ? panel.open : !panel.hidden);
      const sync = () => { t.setAttribute("aria-expanded", on() ? "true" : "false"); t.classList.toggle("is-on", on()); };
      if (isDet) panel.classList.add("by-link"); else panel.hidden = true;
      t.addEventListener("click", () => { if (isDet) panel.open = !panel.open; else panel.hidden = !panel.hidden; sync(); if (on()) panel.scrollIntoView({ behavior: "smooth", block: "nearest" }); });
      box.appendChild(panel); sync();
    }
    row.appendChild(t);
  });
  return box;
}

// The rules, opened from the row above.
export const howLink = (lines, extra) => ({ icon: "?", label: "How to play", cls: "lob-how", panel: howToPlay(lines, extra) });

// "4 played · 3 solved", quietly, at the foot of the card.
export function lobbyStats(...parts) {
  const p = el("p", "lob-stats", parts.filter(Boolean).join(" · "));
  p.hidden = !p.textContent;
  return p;
}

// Everything that isn't needed to start playing.
export function lobbyMore(...nodes) {
  const d = el("details", "lob-more");
  d.innerHTML = `<summary>More</summary>`;
  const body = el("div", "lob-more-body"); d.appendChild(body);
  nodes.filter(Boolean).forEach((n) => body.appendChild(n));
  return d;
}
