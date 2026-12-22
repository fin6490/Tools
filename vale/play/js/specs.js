// specs.js — a specimen drawn as a little card: HADAL's sprite (two halves of
// two sprites for a chimera), its family colours, Pulse, Bite/Hide, sigils.
import { sprite } from "../../../hadal/play/js/sprites.js";
import { SIG, RES, resOf, FAM_HUE } from "./data.js?v=vd2";

const urls = new Map();
export function spriteURL(id) {
  if (!urls.has(id)) { let u = ""; try { const c = sprite(id); u = c ? c.toDataURL() : ""; } catch {} urls.set(id, u); }
  return urls.get(id);
}
export const spriteCanvas = (id) => { try { return sprite(id); } catch { return null; } };
export const famHue = (f) => FAM_HUE[f] || "#888";
export const pulseOf = (s) => Math.max(0, s.pulse - (s.tumour || 0) * 3);

export function specHTML(s, o = {}) {
  if (!s) return `<div class="sp empty"></div>`;
  const h1 = famHue(s.fams[0]), h2 = famHue(s.fams[1] || s.fams[0]);
  const img = `<img src="${spriteURL(s.sp)}" alt="">${s.sp2 ? `<img class="b" src="${spriteURL(s.sp2)}" alt="">` : ""}`;
  const sig = s.sigils.map((k) => SIG[k]?.glyph || "").join("");
  const cls = [o.cls || "", resOf(s.sigils).length ? "res" : "", s.tumour ? "tum" : "", s.clone ? "cl" : ""].join(" ");
  return `<div class="sp ${cls}" data-uid="${s.uid}" style="--f1:${h1};--f2:${h2}"><div class="im">${img}</div><b class="pv">${o.pulse ?? pulseOf(s)}</b>${o.mini ? "" : `<span class="bh">${s.bite}<i>/</i>${s.hide}</span>`}<span class="sg">${sig}</span></div>`;
}
export function specInfo(s, extra = "") {
  const res = resOf(s.sigils);
  return `<h4>${s.name}</h4>
    <p class="fams">${s.fams.map((f) => `<span style="--c:${famHue(f)}">${f}</span>`).join("")}${s.gen > 1 ? `<span class="gen">generation ${s.gen}</span>` : ""}${s.clone ? `<span class="gen">clone</span>` : ""}${s.sp2 ? `<span class="gen">chimera</span>` : ""}</p>
    <p class="stats"><b>Pulse ${pulseOf(s)}</b> · Hide ${s.hide} <small>(blocks)</small> · Bite ${s.bite} <small>(bites back ×15)</small>${s.tumour ? ` · <span class="bad">tumour ×${s.tumour}</span>` : ""}</p>
    ${s.sigils.map((k) => `<p class="sig"><b>${SIG[k].glyph} ${SIG[k].name}</b> ${SIG[k].text}</p>`).join("") || `<p class="muted">No sigils.</p>`}
    ${res.map((k) => `<p class="sig resn"><b>✶ ${RES[k].name}</b> ${RES[k].text}</p>`).join("")}${extra}`;
}
