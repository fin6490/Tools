// gate.js — The Meridian's teaser page. The Meridian is a SpinDecks Premium
// feature: premium subscribers (and the site owner) get the Play CTA; everyone
// else sees a "Go Premium" invitation rather than being turned away, so the page
// doubles as the upsell. Owner status is decided server-side (highroller-chat
// Edge Function), so no owner email ships in the browser.
import { isSiteOwner } from "/js/supa.js?v=20261214p";
import { promoActive, PROMO_LABEL } from "/js/supa-config.js?v=20261214p";
import { mountPromo } from "/js/promo.js?v=20261214p";

const cta = document.querySelector("#hrCta");
const note = document.querySelector("#hrNote");
let owner = false;
mountPromo({ game: "meridian" });

// Age gate: The Meridian has gambling-style play and open AI chat, so it's 18+.
const AGE_KEY = "spindeck.age.meridian";
const ageOk = () => { try { return localStorage.getItem(AGE_KEY) === "1"; } catch { return false; } };
function renderAgeGate() {
  note.textContent = "";
  cta.innerHTML = "";
  const wrap = document.createElement("div"); wrap.className = "age-gate";
  const msg = document.createElement("p"); msg.className = "age-gate-msg";
  msg.textContent = "The Meridian is a casino-themed story game — gambling-style play (play-money only, nothing can be cashed out) and open AI chat. It's meant for ages 18 and over.";
  const yes = document.createElement("button"); yes.type = "button"; yes.className = "btn primary hr-cta-btn"; yes.textContent = "I'm 18 or over — enter";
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
    btn.href = "/the-meridian/play/";
    btn.textContent = "Play The Meridian";
    note.textContent = (owner && plan !== "premium") ? "Owner access. Your saves stay on this device." : "Premium is active. Your saves stay on this device.";
  } else {
    btn.type = "button";
    const promo = promoActive();
    btn.textContent = promo ? "Sign in to play free" : (plan === "free" ? "Go Premium to play" : "Sign in to play");
    note.textContent = promo
      ? `Free for the holidays until ${PROMO_LABEL} — sign in with your email (it's free) and play The Meridian, no payment needed.`
      : (plan === "free"
        ? "The Meridian is included with SpinDecks Premium, along with cloud sync and custom branding."
        : "Sign in with your email, then go Premium to unlock The Meridian.");
    btn.addEventListener("click", () => document.querySelector("#accountBtn")?.click());
  }
  cta.appendChild(btn);
  if (new URLSearchParams(location.search).get("from") === "play" && !canPlay) {
    note.textContent = "The Meridian needs a SpinDecks Premium account. " + note.textContent;
  }
};

// Render immediately from the published plan, then refine once owner status resolves.
render();
new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["data-plan"] });
isSiteOwner().then((o) => { owner = o; render(); }).catch(() => {});
