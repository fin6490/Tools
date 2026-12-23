// gate.js — VALE is hidden while it's being built. Only the site owner (decided
// server-side, so no owner email ships in the browser) sees a way in; everyone
// else sees an empty page. Sign in from the site header first.
import { isSiteOwner } from "/js/supa.js?v=20261217p";

const cta = document.querySelector("#hdCta");
isSiteOwner().then((owner) => {
  if (!owner) return;
  const btn = document.createElement("a");
  btn.className = "btn primary hr-cta-btn";
  btn.href = "/vale/play/";
  btn.textContent = "Open VALE";
  cta.appendChild(btn);
  document.querySelector("#hdNote").textContent = "Owner access only. Nobody else can open this yet.";
}).catch(() => {});
