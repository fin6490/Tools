// hatch.js — the egg from yesterday's Deep Dive opens (pal.js loads this on the day).
// It wobbles, cracks, and there's your new pal. One window, once a day, and one
// button: today's dive, with them at the porthole.
import { readT, writeT, eggReady, hatchEgg, palUrl, PAL_BY_ID, dayNum } from "./pals.js?v=20270101b";
import { logDiveStep } from "./supa.js?v=20270101b";
import { lastLine } from "./diveresult.js?v=20270101b";
import { track } from "./track.js?v=20270101b";

const WOBBLE = 1500;
const log = (step) => logDiveStep({ day: dayNum(), mode: "daily", step, outcome: "next" });   // 12: it hatched, 13: they dived with it
const saved = () => { try { return JSON.parse(localStorage.getItem("spindeck.v1")).deepdive; } catch { return null; } };
const dived = () => { try { const r = JSON.parse(localStorage.getItem("spindeck.dailies")); return r.day === dayNum() && !!r.done["deep-dive"]; } catch { return false; } };

export function hatch(changed) {
  const d = document.createElement("dialog");
  // Already under way, or another window's open? It'll keep: the next visit, or the next dive.
  if (!d.showModal || document.querySelector(".dd-intro, .dd-dive, .dd-dare, dialog[open]")) return;
  const t = readT();
  if (!eggReady(t)) return;
  const id = hatchEgg(t);
  if (id) t.seen.push(id);
  writeT(t);
  if (!id) { changed(t); return; }
  const p = PAL_BY_ID[id], first = p.name.split(" ")[0], done = dived();
  // How yesterday's rarest answer turned out, if that's here by the time the egg opens.
  let last = "";
  if (!done) lastLine(saved()).then((l) => { last = l; });
  d.className = "hatch"; d.setAttribute("aria-labelledby", "hatchName");
  d.innerHTML = `<p class="hatch-kick">Your egg is hatching…</p>`
    + `<div class="hatch-pic" aria-hidden="true"><img class="hatch-pal" src="${palUrl(id)}" alt="" width="180" height="180"><img class="hatch-top" src="${palUrl("egg")}" alt="" width="180" height="180"><img class="hatch-btm" src="${palUrl("egg")}" alt="" width="180" height="180"></div>`
    + `<div class="hatch-end" aria-live="polite"></div>`;
  const end = () => {
    if (d.classList.contains("is-open")) return;
    d.classList.add("is-open"); changed(readT());   // not before: the pal in the corner would give it away
    d.querySelector(".hatch-kick").textContent = "It's a pal!";
    d.querySelector(".hatch-end").innerHTML = `<h2 id="hatchName">${p.name}</h2>${last ? `<p class="hatch-last">${last}</p>` : ""}<button type="button" class="btn primary hatch-go">${done ? `Hello, ${first}!` : `Dive with ${first}`}</button><button type="button" class="dd-textbtn hatch-no">Not now</button>`;
    d.querySelector(".hatch-no").hidden = done;
    d.querySelector(".hatch-go").focus({ preventScroll: true });
  };
  d.addEventListener("click", (e) => {
    if (e.target.closest(".hatch-go")) {
      const n = readT(); n.pal = id; writeT(n);
      d.close();
      if (done) return;
      track("egg_dive", { pal: id }); log(13);
      const go = document.querySelector(".deepdive-panel .dojo-begin");
      if (go) go.click(); else if (!document.querySelector(".deepdive-panel")) location.href = "/deep-dive/";
    } else if (e.target.closest(".hatch-no") || (e.target === d && d.classList.contains("is-open"))) d.close();
    else end();   // can't wait? tap it
  });
  d.addEventListener("close", () => { d.remove(); changed(readT()); });
  document.body.appendChild(d);
  d.showModal();
  track("egg_hatch", { pal: id }); log(12);
  setTimeout(end, matchMedia("(prefers-reduced-motion: reduce)").matches ? 300 : WOBBLE);
}
