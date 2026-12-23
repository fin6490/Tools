// specs.js — a specimen drawn as a little card: the creature (two halves of
// two creatures for a chimera), its family colours, Pulse, Bite/Hide, sigils.
import { sprite } from "../../../hadal/play/js/sprites.js";
import { SIG, RES, resOf, FAM_HUE } from "./data.js?v=ve2";

// The modelled creature; the old pixel sprite only if its picture won't load.
export const artURL = (id) => `/art/creatures/${id}.webp?v=c1`;
globalThis.valeArtMiss = (im, id) => { im.onerror = null; try { im.src = sprite(id).toDataURL(); im.style.imageRendering = "pixelated"; } catch {} };
const imgOf = (id, cls = "") => `<img ${cls} src="${artURL(id)}" alt="" onerror="valeArtMiss(this,'${id}')">`;
export const famHue = (f) => FAM_HUE[f] || "#888";
const FAM2 = { Sunlit: "SU", Twilight: "TW", Midnight: "MI", Abyssal: "AB", Drowned: "DR", Machine: "MA" }; // the two letters in a card's corner
export const pulseOf = (s) => Math.max(0, s.pulse - (s.tumour || 0) * 3);

export function specHTML(s, o = {}) {
  if (!s) return `<div class="sp empty"></div>`;
  const h1 = famHue(s.fams[0]), h2 = famHue(s.fams[1] || s.fams[0]);
  const img = imgOf(s.sp) + (s.sp2 ? imgOf(s.sp2, 'class="b"') : "");
  const sig = s.sigils.map((k) => SIG[k]?.glyph || "").join("");
  const cls = [o.cls || "", resOf(s.sigils).length ? "res" : "", s.tumour ? "tum" : "", s.clone ? "cl" : ""].join(" ");
  return `<div class="sp ${cls}" data-uid="${s.uid}" style="--f1:${h1};--f2:${h2}"><div class="im">${img}</div><b class="pv">${o.pulse ?? pulseOf(s)}</b>${o.mini ? "" : `<span class="bh">${s.bite}<i>/</i>${s.hide}</span>`}<span class="sg">${sig}</span><span class="fm">${s.fams.map((f) => FAM2[f] || "").join(" ")}</span></div>`;
}
export function specInfo(s, extra = "") {
  const res = resOf(s.sigils);
  return `<h4>${s.name}</h4>
    <p class="fams">${s.fams.map((f) => `<span style="--c:${famHue(f)}">${f}</span>`).join("")}${s.gen > 1 ? `<span class="gen">generation ${s.gen}</span>` : ""}${s.clone ? `<span class="gen">clone</span>` : ""}${s.sp2 ? `<span class="gen">chimera</span>` : ""}</p>
    <p class="stats"><b>Pulse ${pulseOf(s)}</b> · Hide ${s.hide} <small>(blocks)</small> · Bite ${s.bite} <small>(what its biter gets back)</small>${s.tumour ? ` · <span class="bad">tumour ×${s.tumour}</span>` : ""}</p>
    ${s.sigils.map((k) => `<p class="sig"><b>${SIG[k].glyph} ${SIG[k].name}</b> ${SIG[k].text}</p>`).join("") || `<p class="muted">No sigils.</p>`}
    ${res.map((k) => `<p class="sig resn"><b>✶ ${RES[k].name}</b> ${RES[k].text}</p>`).join("")}${extra}`;
}
