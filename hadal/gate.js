// gate.js — HADAL's public page. HADAL is a SpinDecks Premium game: premium
// subscribers (and the site owner) get the Play button; everyone else is invited
// to sign in or go Premium, so the page doubles as the upsell. Owner status is
// decided server-side, so no owner email ships in the browser.
import { isSiteOwner } from "/js/supa.js?v=20261214a";
import { promoActive, PROMO_LABEL } from "/js/supa-config.js?v=20261214a";
import { mountPromo } from "/js/promo.js?v=20261214a";

const cta = document.querySelector("#hdCta");
const note = document.querySelector("#hdNote");
let owner = false;
mountPromo({ game: "hadal" });

const render = () => {
  const plan = document.documentElement.dataset.plan || "guest";
  const canPlay = plan === "premium" || owner;
  cta.innerHTML = "";
  const btn = document.createElement(canPlay ? "a" : "button");
  btn.className = "btn primary hr-cta-btn";
  if (canPlay) {
    btn.href = "/hadal/play/";
    btn.textContent = "Enter the pod";
    note.textContent = (owner && plan !== "premium") ? "Owner access. Early access: one battle against MOTHER so far." : "Premium is active. Early access: one battle against MOTHER so far.";
  } else {
    btn.type = "button";
    const promo = promoActive();
    btn.textContent = promo ? "Sign in to play free" : (plan === "free" ? "Go Premium to play" : "Sign in to play");
    note.textContent = promo
      ? `🎄 Free for the holidays until ${PROMO_LABEL} — sign in with your email (it's free) and dive into HADAL, no payment needed.`
      : (plan === "free"
        ? "HADAL is included with SpinDecks Premium, along with High Roller, cloud sync and custom branding."
        : "Sign in with your email, then go Premium to unlock HADAL.");
    btn.addEventListener("click", () => document.querySelector("#accountBtn")?.click());
  }
  cta.appendChild(btn);
  if (new URLSearchParams(location.search).get("from") === "play" && !canPlay) {
    note.textContent = "HADAL needs a SpinDecks Premium account. " + note.textContent;
  }
};

render();
new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["data-plan"] });
isSiteOwner().then((o) => { owner = o; render(); }).catch(() => {});
