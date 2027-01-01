// playmat.js — the sea each daily is played in, so the game looks like its start picture:
// coloured water, a strip of reef and the picture's own creature by the title. The creature
// hops when an answer's right and shakes its head when it's wrong. Colours and tiles are in
// css/styles.css under "Play mats". Deep Dive and Shoal have a sea of their own (seascene.js).
import * as sound from "./sound.js?v=20270102a";
import { el } from "./quizkit.js?v=20270102a";
import { artUrl } from "./deepsea-art.js?v=20270102a";
import { palSvg } from "./pals.js?v=20270102a";

// Each game's creature, and how far along the reef picture its strip is cut.
const SEA = {
  connections: ["lobster", 12], angle: ["turtle", 70], ladder: ["crab", 38], axiom: ["octopus", 88],
  mathsgrid: ["penguin", 24], pips: ["starfish", 55], emojialgebra: ["seal", 5], locker: ["anglerfish", 46],
};

export const creature = (id, cls = "") => `<span class="pm-who${cls ? " " + cls : ""}" aria-hidden="true">${palSvg(SEA[id][0])}</span>`;

// Put a game on its mat: everything in `wrap` before the first child matching `until`
// (its results) moves in, and the creature goes in front of the title in the first row.
export function seaMat(wrap, id, { until = "", who = true } = {}) {
  const mat = el("div", `pm pm-${id}`);
  mat.innerHTML = `<div class="pm-sea" aria-hidden="true">${"<i></i>".repeat(6)}<img src="${artUrl("reefstrip")}" alt="" width="1400" height="259" decoding="async" style="object-position:${SEA[id][1]}% 100%"></div>`;
  while (wrap.firstChild && !(until && wrap.firstElementChild && wrap.firstElementChild.matches(until))) mat.appendChild(wrap.firstChild);
  wrap.prepend(mat);
  const top = mat.children[1];
  if (top) { top.classList.add("pm-top"); if (who) top.insertAdjacentHTML("afterbegin", creature(id)); }
  return mat;
}

// Every game plays a sound at the moments that matter, so the creature listens for those
// (sound on or off). A beat later, as some games redraw the whole screen first.
export function mood(panel, played) {
  const cls = played === sound.fanfare ? "yes" : played === sound.buzz ? "no" : played === sound.beep ? "hop" : "";
  if (!cls) return;
  setTimeout(() => {
    const w = panel.querySelector(".pm-who"); if (!w) return;
    w.classList.remove("yes", "no", "hop"); void w.offsetWidth; w.classList.add(cls);
    const mat = w.closest(".pm");
    if (cls === "yes" && mat) { mat.classList.remove("won"); void mat.offsetWidth; mat.classList.add("won"); }
  }, 40);
}
