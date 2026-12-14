// site.js — lightweight bootstrap for the hub and legal pages (which don't load
// the full app.js). Wires the theme toggle and mounts the optional Account UI so
// people can sign in and go premium from the landing page.
import { getState, save } from "./storage.js?v=20261214b";
import { initAccount } from "./account.js?v=20261214b";
import { isSiteOwner } from "./supa.js?v=20261214b";
import { promoActive, PROMO_LABEL } from "./supa-config.js?v=20261214b";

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

// Premium games (High Roller / The Meridian, HADAL) are Premium features: their
// hub cards ship hidden and are revealed for premium subscribers (via the
// published data-plan signal) and for the site owner (confirmed server-side).
// They stay hidden for the free/guest classroom audience.
const premiumCards = [...document.querySelectorAll("[data-premium-card]")];
if (premiumCards.length) {
  const promo = promoActive();
  const addRibbon = (c) => { if (!promo || c.querySelector(".promo-ribbon")) return; const r = document.createElement("span"); r.className = "promo-ribbon"; r.textContent = "🎄 Free"; c.style.position = c.style.position || "relative"; c.appendChild(r); };
  const show = () => premiumCards.forEach((c) => { c.hidden = false; addRibbon(c); });
  const reveal = () => { if (document.documentElement.dataset.plan === "premium") show(); };
  // During the holiday promo the premium games are free, so surface them to
  // everyone (signed in or not); otherwise only premium subscribers/owner see them.
  if (promo) show();
  reveal();
  new MutationObserver(reveal).observe(document.documentElement, { attributes: true, attributeFilter: ["data-plan"] });
  isSiteOwner().then((owner) => { if (owner) show(); }).catch(() => {});
}
