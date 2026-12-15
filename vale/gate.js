// gate.js — VALE's public page. VALE is a SpinDecks Premium game: premium
// subscribers (and the site owner) get the Play button; everyone else is invited
// to sign in or go Premium, so the page doubles as the upsell. Owner status is
// decided server-side, so no owner email ships in the browser.
import { isSiteOwner } from "/js/supa.js?v=20261214u";
import { promoActive, PROMO_LABEL } from "/js/supa-config.js?v=20261214u";
import { mountPromo } from "/js/promo.js?v=20261215v";

const cta = document.querySelector("#hdCta");
const note = document.querySelector("#hdNote");
let owner = false;
mountPromo({ game: "vale" });

// Age gate: VALE is horror, so it's 13+.
const AGE_KEY = "spindeck.age.vale";
const ageOk = () => { try { return localStorage.getItem(AGE_KEY) === "1"; } catch { return false; } };
function renderAgeGate() {
  note.textContent = "";
  cta.innerHTML = "";
  const wrap = document.createElement("div"); wrap.className = "age-gate";
  const msg = document.createElement("p"); msg.className = "age-gate-msg";
  msg.textContent = "VALE is a horror card game — unsettling themes, gambling machines and dread. It's meant for ages 13 and over.";
  const yes = document.createElement("button"); yes.type = "button"; yes.className = "btn primary hr-cta-btn"; yes.textContent = "I'm 13 or over — enter";
  yes.addEventListener("click", () => { try { localStorage.setItem(AGE_KEY, "1"); } catch {} render(); });
  const no = document.createElement("a"); no.className = "btn ghost age-gate-back"; no.href = "/"; no.textContent = "Take me back";
  wrap.append(msg, yes, no);
  cta.appendChild(wrap);
}

const render = () => {
  if (!ageOk()) return renderAgeGate();
  const plan = document.documentElement.dataset.plan || "guest";
  const canPlay = plan === "premium" || owner;
  cta.innerHTML = "";
  const btn = document.createElement(canPlay ? "a" : "button");
  btn.className = "btn primary hr-cta-btn";
  if (canPlay) {
    btn.href = "/vale/play/";
    btn.textContent = "Out onto Meridian Road";
    note.textContent = (owner && plan !== "premium") ? "Owner access. Early access: Meridian Road is open." : "Premium is active. Early access: Meridian Road is open.";
  } else {
    btn.type = "button";
    const promo = promoActive();
    btn.textContent = promo ? "Sign in to play free" : (plan === "free" ? "Go Premium to play" : "Sign in to play");
    note.textContent = promo
      ? `Free for the holidays until ${PROMO_LABEL} — sign in with your email (it's free) and play VALE, no payment needed.`
      : (plan === "free"
        ? "VALE is included with SpinDecks Premium, along with HADAL, The Meridian, cloud sync and custom branding."
        : "Sign in with your email, then go Premium to unlock VALE.");
    btn.addEventListener("click", () => document.querySelector("#accountBtn")?.click());
  }
  cta.appendChild(btn);
  if (new URLSearchParams(location.search).get("from") === "play" && !canPlay) {
    note.textContent = "VALE needs a SpinDecks Premium account. " + note.textContent;
  }
};

render();
new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["data-plan"] });
isSiteOwner().then((o) => { owner = o; render(); }).catch(() => {});
