// site.js — lightweight bootstrap for the hub and legal pages (which don't load
// the full app.js). Wires the theme toggle and mounts the optional Account UI so
// people can sign in and go premium from the landing page.
import { getState, save } from "./storage.js?v=20261215x";
import { initAccount } from "./account.js?v=20261215x";
import { isSiteOwner } from "./supa.js?v=20261215x";
import { promoActive, PROMO_LABEL } from "./supa-config.js?v=20261215x";

const state = getState();
const applyTheme = () => { document.documentElement.dataset.theme = state.theme || "dark"; };
applyTheme();

const toggle = document.querySelector("#themeToggle");
if (toggle) toggle.addEventListener("click", () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  applyTheme(); save();
});

// A minimal toast (the hub has no #toast element of its own).
let toastTimer;
function toast(msg) {
  let t = document.querySelector("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

initAccount(document, { toast });

// Premium games (The Meridian = casino/18+, HADAL = horror/13+) carry mature
// themes and open AI chat, so they are NOT advertised to the classroom/child
// audience. Their hub cards ship hidden and are revealed ONLY for premium
// subscribers and the site owner — even during the holiday promo. (The games stay
// reachable by direct URL, free during the promo, behind an age gate on the page.)
const premiumCards = [...document.querySelectorAll("[data-premium-card]")];
const premiumSections = [...document.querySelectorAll("[data-premium-section]")];
if (premiumCards.length) {
  const promo = promoActive();
  const addRibbon = (c) => { if (!promo || c.querySelector(".promo-ribbon")) return; const r = document.createElement("span"); r.className = "promo-ribbon"; r.textContent = "Free"; c.style.position = c.style.position || "relative"; c.appendChild(r); };
  const show = () => { premiumSections.forEach((sec) => { sec.hidden = false; }); premiumCards.forEach((c) => { c.hidden = false; addRibbon(c); }); };
  const reveal = () => { if (document.documentElement.dataset.plan === "premium") show(); };
  reveal();
  new MutationObserver(reveal).observe(document.documentElement, { attributes: true, attributeFilter: ["data-plan"] });
  isSiteOwner().then((owner) => { if (owner) show(); }).catch(() => {});
}
