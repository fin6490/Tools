// account.js — optional SpinDecks accounts. Signed out, everything stays in this
// browser. Signed in (free, an email code, no password) your scores, streaks,
// pals, name and leagues follow you to any device (playersync.js). Premium adds
// the wheels and quiz sets on every device, branding, export and no limits.
import { el } from "./quizkit.js?v=20261227a";
import { exportAll, importAll, getState } from "./storage.js?v=20261227a";
import { GAMES } from "./playermerge.js?v=20261227a";
import { startSync, sync, syncInfo, answerAsk, beforeSignOut, afterSignOut } from "./playersync.js?v=20261227a";
import { track } from "./track.js?v=20261227a";
import * as supa from "./supa.js?v=20261227a";
import { PAYMENTS_ENABLED, PRICE_LABELS, GOOGLE_ENABLED, promoActive } from "./supa-config.js?v=20261227a";

const AUTOSYNC_KEY = "spindeck.supa.autosync";
const BRAND_KEY = "spindeck.brand";
const PENDING_KEY = "spindeck.pendingUpgrade";
const PERSON = `<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor"><circle cx="10" cy="6" r="4"/><path d="M2 19a8 8 0 0 1 16 0z"/></svg>`;
let toast = () => {};
let profile = null;      // { plan, premium_since, branding }
let user = null;         // auth user
let modal = null;
let pushTimer = null;
let premiumFirst = false; // opened from something premium: lead with that
let touched = false;      // has the player done anything on this page yet?

// The published premium signal: the <html data-plan> attribute. Other modules
// read it (directly or via isPremium) to gate perks — no import of internals.
// During the holiday promo, any signed-in account counts as premium (the games
// unlock, wheel sync and branding included) until PROMO_END — no payment. It
// reverts automatically when the window closes.
const planNow = () => (profile && profile.plan === "premium") ? "premium" : ((user && promoActive()) ? "premium" : (user ? "free" : "guest"));
export const isPremium = () => document.documentElement.dataset.plan === "premium";
export const openAccount = ({ premium = false } = {}) => { premiumFirst = premium; openModal(); };
// Prompt an upgrade: a toast plus the account modal (used by gated features).
export function upsell(msg) { try { toast(msg); } catch {} openAccount({ premium: true }); }
// A one-line offer to keep what's been earned, for places that show it. Null when
// signed in (or with no server to save to).
export function saveOffer(text) {
  if (!supa.enabled || supa.isSignedIn()) return null;
  const b = el("button", "save-offer", `<span>${escapeHtml(text)}</span><b>Sign in free</b>`);
  b.type = "button";
  b.addEventListener("click", () => openAccount());
  return b;
}
const autoSyncOn = () => { try { return localStorage.getItem(AUTOSYNC_KEY) !== "off"; } catch { return true; } };
const setAutoSync = (on) => { try { localStorage.setItem(AUTOSYNC_KEY, on ? "on" : "off"); } catch {} };

function setPlanAttr() { document.documentElement.dataset.plan = planNow(); }

/* ---------- custom branding (premium) ---------- */
const readBrand = () => { try { return JSON.parse(localStorage.getItem(BRAND_KEY) || "null"); } catch { return null; } };
const writeBrand = (b) => { try { b ? localStorage.setItem(BRAND_KEY, JSON.stringify(b)) : localStorage.removeItem(BRAND_KEY); } catch {} };
function hexParts(hex) { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "")); if (!m) return null; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function shade(hex, amt) { const p = hexParts(hex); if (!p) return hex; const f = (c) => Math.max(0, Math.min(255, Math.round(c + 255 * amt))); return "#" + p.map((c) => f(c).toString(16).padStart(2, "0")).join(""); }
function contrast(hex) { const p = hexParts(hex); if (!p) return "#fff"; const lum = (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255; return lum > 0.6 ? "#231015" : "#fff"; }
export function applyBranding(b) {
  const root = document.documentElement;
  if (b && b.accent && hexParts(b.accent)) {
    root.style.setProperty("--accent", b.accent);
    root.style.setProperty("--accent-press", shade(b.accent, -0.28));
    root.style.setProperty("--accent-ink", contrast(b.accent));
  } else {
    ["--accent", "--accent-press", "--accent-ink"].forEach((v) => root.style.removeProperty(v));
  }
  const name = b && b.name ? String(b.name).trim() : "";
  const logo = b && typeof b.logo === "string" && b.logo.startsWith("data:image/") ? b.logo : "";
  let stamp = document.getElementById("brandStamp");
  if (name || logo) {
    if (!stamp) { stamp = el("div", "brand-stamp"); stamp.id = "brandStamp"; (document.querySelector("#app") || document.body).appendChild(stamp); }
    stamp.innerHTML = (logo ? `<img class="brand-stamp-logo" alt="" src="${logo}">` : "") + (name ? `<span class="brand-stamp-name">${escapeHtml(name)}</span>` : "");
  } else if (stamp) { stamp.remove(); }
}

// Shrink an uploaded image to a small square-ish logo and return a data URL.
function resizeImage(file, maxDim = 160) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      let out = c.toDataURL("image/png");
      if (out.length > 60000) out = c.toDataURL("image/jpeg", 0.82); // keep it small for the profile row
      resolve(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

export async function initAccount(doc, opts = {}) {
  toast = opts.toast || (() => {});
  if (!supa.enabled) return; // no backend configured → stay purely local

  // 0. Apply any cached branding instantly (before the network round-trip).
  applyBranding(readBrand());

  // 1. Returning from a magic link? Capture the session.
  const justSignedIn = supa.handleRedirect();

  // 2. Add the header button (topbar only).
  const actions = doc.querySelector(".topbar-actions");
  let btn = doc.querySelector("#accountBtn");
  if (!btn && actions) {
    btn = el("button", "acct-cta", "");
    btn.id = "accountBtn";
    btn.innerHTML = `<span class="acct-ico" aria-hidden="true">${PERSON}</span><span class="acct-label">Sign in</span>`;
    actions.insertBefore(btn, actions.firstChild);
  }
  if (btn) btn.addEventListener("click", () => openAccount());

  // Any element flagged data-open-account (e.g. the Pro modal's upgrade button)
  // opens the account modal.
  doc.querySelectorAll("[data-open-account]").forEach((elx) => elx.addEventListener("click", () => {
    const sm = doc.querySelector("#supportModal"); if (sm) sm.hidden = true;
    openAccount({ premium: true });
  }));

  // 3. Restore any existing session (never let a network hiccup break the app).
  if (supa.isSignedIn()) {
    try {
      user = supa.getSession().user || (await supa.fetchUser());
      if (user) profile = await supa.getProfile();
      // Sync branding from the account onto this device.
      if (profile && profile.branding && Object.keys(profile.branding).length) {
        writeBrand(profile.branding); applyBranding(profile.branding);
      }
    } catch { /* offline or transient — stay in local mode */ }
  }
  setPlanAttr();
  updateBtn();
  if (justSignedIn) { toast("Signed in ✓"); track("signed_in", {}); openModal(); }
  // The Lobster Pots game sends people here to sign in.
  else if (location.hash === "#sign-in") { history.replaceState(null, "", location.pathname + location.search); openAccount(); }

  // If they picked a plan before signing in, carry on to checkout now.
  maybeResumeUpgrade();

  // Free score saving: join this device's record with the account's.
  ["pointerdown", "keydown"].forEach((t) => window.addEventListener(t, () => { touched = true; }, { capture: true, once: true, passive: true }));
  startSync({ fresh: justSignedIn, onResult: (r) => onSync(r, justSignedIn) });

  // Returned from Stripe Checkout? The webhook grants premium server-side; poll
  // the profile briefly so the UI catches up.
  const sp = new URLSearchParams(location.search);
  if (sp.get("upgrade")) {
    try { history.replaceState(null, "", location.pathname); } catch {}
    if (sp.get("upgrade") === "success") {
      toast("Payment received — activating premium…");
      const refresh = async () => { try { profile = await supa.getProfile(); setPlanAttr(); updateBtn(); if (isPremium()) toast("Premium active ✓"); } catch {} };
      setTimeout(refresh, 3000); setTimeout(refresh, 9000);
    }
  }

  // 4. Auto-sync local changes to the cloud (premium only).
  window.addEventListener("spindeck:saved", () => {
    if (!isPremium() || !autoSyncOn()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushToCloud, 4000);
  });
  window.addEventListener("pagehide", () => { if (isPremium() && autoSyncOn()) pushToCloud(); });
}

// After a sync. New scores from another device are already in this browser, but the
// page was drawn before they came: draw it again, unless someone's using it.
function onSync(r, signingIn = false) {
  updateBtn();
  if (r.ask) { if (signingIn) openModal(); return; }
  drawSaved();
  if (!r.changed || (touched && !signingIn) || leavingToPay) return;
  let last = 0; try { last = +sessionStorage.getItem("spindeck.syncDrawn") || 0; sessionStorage.setItem("spindeck.syncDrawn", String(Date.now())); } catch { return; }
  if (!signingIn && Date.now() - last < 10000) return;
  if (signingIn) { toast("Your scores are here ✓"); setTimeout(() => location.reload(), 900); } else location.reload();
}
let leavingToPay = false;

// Resume a pre-sign-in plan choice: send the now-signed-in free user to checkout.
async function maybeResumeUpgrade() {
  let plan = null; try { plan = localStorage.getItem(PENDING_KEY); } catch {}
  if (!plan) return;
  if (!PAYMENTS_ENABLED || !user || isPremium()) { try { localStorage.removeItem(PENDING_KEY); } catch {} return; }
  try { localStorage.removeItem(PENDING_KEY); } catch {}
  leavingToPay = true;
  try { toast("Taking you to checkout…"); const { url } = await supa.createCheckout(plan); location.href = url; }
  catch (e) { leavingToPay = false; toast(e.message || "Couldn't start checkout"); }
}

function updateBtn() {
  const btn = document.querySelector("#accountBtn");
  if (!btn) return;
  const premium = isPremium();
  btn.classList.toggle("is-premium", premium);
  btn.classList.toggle("is-in", !!user);
  const label = btn.querySelector(".acct-label"), icon = btn.querySelector(".acct-ico");
  if (icon) icon.innerHTML = premium ? "✦" : PERSON;
  if (label) label.textContent = premium ? "Premium" : user ? "Account" : "Sign in";
  btn.title = user ? "Your account" : "Sign in free to save your scores";
  btn.setAttribute("aria-label", btn.title);
}

/* ---------- cloud sync ---------- */

async function pushToCloud() {
  if (!isPremium()) return false;
  try {
    const data = JSON.parse(exportAll());
    const ok = await supa.putCloudState(data);
    return ok;
  } catch { return false; }
}

async function restoreFromCloud() {
  const row = await supa.getCloudState();
  if (!row || !row.data) { toast("Nothing saved yet"); return; }
  if (!confirm("Replace the wheels, quiz sets and settings on this device with your saved copy? This can't be undone.")) return;
  try {
    const scores = {}; Object.keys(GAMES).forEach((g) => { if (getState()[g]) scores[g] = getState()[g]; });   // scores are saved separately
    importAll(JSON.stringify({ ...row.data, ...scores }));
    toast("Restored. Reloading…");
    setTimeout(() => location.reload(), 700);
  } catch { toast("Couldn't read your saved copy"); }
}

/* ---------- modal UI ---------- */

function ensureModal() {
  if (modal) return modal;
  modal = el("div", "modal");
  modal.id = "accountModal";
  modal.hidden = true;
  modal.innerHTML = `<div class="modal-card account-card" role="dialog" aria-modal="true" aria-labelledby="accTitle">
      <div class="images-head">
        <h2 id="accTitle">Account</h2>
        <button class="icon-btn" data-acc="close" aria-label="Close">✕</button>
      </div>
      <div class="account-body"></div>
    </div>`;
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.dataset.acc === "close") modal.hidden = true; });
  (document.querySelector("#app") || document.body).appendChild(modal);
  return modal;
}

function openModal() {
  ensureModal();
  renderBody();
  modal.hidden = false;
}

function renderBody() {
  const body = modal.querySelector(".account-body");
  body.innerHTML = "";
  modal.querySelector("#accTitle").textContent = user ? "Your account" : premiumFirst ? "Go Premium" : "Save your scores";
  if (!user) return renderSignedOut(body);
  return renderSignedIn(body);
}

// The free part of a signed-in account: are the scores saved, and whose are they?
function drawSaved(box = modal && modal.querySelector(".account-saved")) {
  if (!box || !user) return;
  const s = syncInfo();
  box.innerHTML = "";
  if (s.ask) {
    box.appendChild(el("p", "account-saved-ttl", `This device has scores from ${s.ask.days === 1 ? "one day" : `${s.ask.days} days`} of playing. Are they yours?`));
    const row = el("div", "account-actions");
    const yes = el("button", "btn primary", "Yes, add them"), no = el("button", "btn", "No, just load mine");
    [[yes, true], [no, false]].forEach(([b, v]) => b.addEventListener("click", async () => {
      yes.disabled = no.disabled = true; b.textContent = "One moment…";
      const r = await answerAsk(v);
      if (!r.ok && !r.changed) toast("Couldn't reach your account. Try again in a moment.");
      onSync(r, true);
    }));
    row.append(yes, no);
    box.append(row, el("p", "muted account-note", "If they're someone else's, they'll be kept safe for them."));
    return;
  }
  const when = s.at ? new Date(s.at) : null, today = when && when.toDateString() === new Date().toDateString();
  box.appendChild(el("p", "account-saved-ttl", when ? "✓ Your scores, streaks, pals and leagues are saved" : "Saving your scores…"));
  box.appendChild(el("p", "muted account-note", when
    ? `Last saved ${today ? "at " + when.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : when.toLocaleDateString()}. Sign in with this email on any other device to carry on there.`
    : "Sign in with this email on any other device to carry on there."));
}

const PREMIUM_LINE = "Your wheels and quiz sets on every device, unlimited saves, your own branding and leaderboard export.";
function renderSignedOut(body) {
  // Buying needs an account to tie it to, so a plan click remembers the choice and
  // starts sign-in; maybeResumeUpgrade() carries on to checkout from there.
  const offer = () => {
    if (!PAYMENTS_ENABLED) return;
    const up = el("div", "account-upgrade" + (premiumFirst ? "" : " account-more"));
    if (!premiumFirst) up.appendChild(el("p", "account-subhead", "Premium"));
    up.appendChild(el("p", "muted account-note", PREMIUM_LINE));
    const row = el("div", "account-actions");
    const m = el("button", premiumFirst ? "btn primary" : "btn", PRICE_LABELS.monthly);
    const l = el("button", "btn", PRICE_LABELS.lifetime);
    const hint = el("p", "muted account-note"); hint.hidden = true;
    const startBuy = (plan) => {
      try { localStorage.setItem(PENDING_KEY, plan); } catch {}
      hint.hidden = false; hint.textContent = "First, sign in with your email. Checkout opens straight after.";
      const em = modal.querySelector(".account-form input[type=email]"); if (em) em.focus();
    };
    m.addEventListener("click", () => startBuy("monthly"));
    l.addEventListener("click", () => startBuy("lifetime"));
    row.append(m, l); up.append(row, hint);
    body.appendChild(up);
  };
  if (premiumFirst) offer();
  body.appendChild(el("p", premiumFirst ? "muted account-note" : "account-lead", premiumFirst ? "Sign in to start:" : "Sign in free and your streaks, scores, pals, leagues and Lobster Pots village follow you to any device. No password."));
  if (GOOGLE_ENABLED) {
    const g = el("button", "btn account-google", "Continue with Google");
    g.addEventListener("click", () => supa.signInWithGoogle(location.origin + location.pathname));
    body.appendChild(g);
    body.appendChild(el("p", "account-or muted", "— or with email —"));
  }
  const form = el("div", "account-form");
  const email = el("input", "dojo-input"); email.type = "email"; email.placeholder = "you@example.com"; email.setAttribute("aria-label", "Your email"); email.autocomplete = "email";
  // When Google sign-in is on it's the primary option, so email demotes to a
  // secondary button; with Google off, email stays the prominent primary.
  const send = el("button", GOOGLE_ENABLED ? "btn" : "btn primary", "Email me a code");
  const note = el("p", "muted account-note"); note.hidden = true;
  // Step 2: enter the 6-digit code, revealed once the email is on its way.
  const codeWrap = el("div", "account-code"); codeWrap.hidden = true;
  const code = el("input", "dojo-input"); code.type = "text"; code.inputMode = "numeric"; code.autocomplete = "one-time-code"; code.maxLength = 6; code.placeholder = "6-digit code"; code.setAttribute("aria-label", "6-digit code");
  const verify = el("button", "btn primary", "Verify & sign in");
  codeWrap.append(code, verify);

  const doSend = async () => {
    const v = email.value.trim();
    if (!/.+@.+\..+/.test(v)) { email.focus(); return; }
    send.disabled = true; send.textContent = "Sending…";
    try {
      await supa.signInWithEmail(v, location.origin + location.pathname);
      note.hidden = false; note.textContent = "We've emailed you a 6-digit code. It can take a minute, and might be in your spam folder.";
      codeWrap.hidden = false; send.textContent = "Resend code"; send.classList.remove("primary"); code.focus();
    } catch (e) {
      note.hidden = false; note.textContent = e.message || "Couldn't send the code.";
      send.textContent = "Email me a code";
    }
    send.disabled = false;
  };
  const doVerify = async () => {
    const c = code.value.replace(/\D/g, "");
    if (c.length < 6) { code.focus(); return; }
    verify.disabled = true; verify.textContent = "Checking…";
    try {
      await supa.verifyEmailCode(email.value.trim(), c);
      try {
        user = supa.getSession().user || (await supa.fetchUser());
        if (user) profile = await supa.getProfile();
        if (profile && profile.branding && Object.keys(profile.branding).length) { writeBrand(profile.branding); applyBranding(profile.branding); }
      } catch { /* offline/transient — still signed in locally */ }
      setPlanAttr(); updateBtn();
      toast("Signed in ✓"); track("signed_in", {});
      renderBody();
      maybeResumeUpgrade();
      onSync(await sync({ fresh: true }), true);
    } catch (e) {
      note.hidden = false; note.textContent = e.message || "That code didn't work — check it and try again.";
      verify.disabled = false; verify.textContent = "Verify & sign in";
    }
  };
  send.addEventListener("click", doSend);
  email.addEventListener("keydown", (e) => { if (e.key === "Enter") doSend(); });
  code.addEventListener("keydown", (e) => { if (e.key === "Enter") doVerify(); });
  verify.addEventListener("click", doVerify);
  form.append(email, send);
  body.append(form, codeWrap, note);
  if (!premiumFirst) offer();
}

function renderSignedIn(body) {
  const head = el("div", "account-status");
  head.innerHTML = `<span class="account-email">${escapeHtml(user.email || "Signed in")}</span>
    <span class="plan-badge ${isPremium() ? "is-premium" : ""}">${isPremium() ? "Premium" : "Free"}</span>`;
  body.appendChild(head);
  const saved = el("div", "account-saved");
  body.appendChild(saved);
  drawSaved(saved);

  if (syncInfo().ask) { /* one question at a time */ } else if (isPremium()) {
    const since = profile && profile.premium_since ? new Date(profile.premium_since) : null;
    const thanks = el("p", "account-thanks");
    thanks.innerHTML = `<b>★ Premium</b> — thank you for supporting SpinDecks${since && !isNaN(since.getTime()) ? `, a member since ${since.toLocaleDateString()}` : ""}.`;
    body.appendChild(thanks);
    body.appendChild(el("p", "muted account-note", "Your wheels, quiz sets and settings are saved too."));
    const row = el("div", "account-actions");
    const saveBtn = el("button", "btn", "Save wheels & sets now");
    saveBtn.addEventListener("click", async () => { saveBtn.disabled = true; saveBtn.textContent = "Saving…"; const ok = await pushToCloud(); toast(ok ? "Saved to your account ✓" : "Save failed"); saveBtn.disabled = false; saveBtn.textContent = "Save wheels & sets now"; });
    const restoreBtn = el("button", "btn", "Load my saved copy");
    restoreBtn.addEventListener("click", restoreFromCloud);
    row.append(saveBtn, restoreBtn);
    body.appendChild(row);

    const auto = el("label", "opt account-auto");
    const cb = el("input"); cb.type = "checkbox"; cb.checked = autoSyncOn();
    cb.addEventListener("change", () => { setAutoSync(cb.checked); toast(cb.checked ? "Auto-sync on" : "Auto-sync off"); });
    auto.append(cb, document.createTextNode(" Save wheels and sets automatically"));
    body.appendChild(auto);
    showCloudInfo(body);
    if (PAYMENTS_ENABLED) {
      const billing = el("button", "btn ghost account-billing", "Manage billing");
      billing.title = "Update your card or cancel";
      billing.addEventListener("click", async () => {
        billing.disabled = true; const t = billing.textContent; billing.textContent = "Opening…";
        try { const { url } = await supa.createPortal(); location.href = url; }
        catch (e) { toast(e.message || "Couldn't open billing"); billing.disabled = false; billing.textContent = t; }
      });
      body.appendChild(billing);
    }
    renderBranding(body);
  } else {
    if (PAYMENTS_ENABLED) renderUpgrade(body);
    renderRedeem(body);
  }

  const foot = el("div", "account-foot");
  const out = el("button", "btn ghost", "Sign out");
  out.addEventListener("click", async () => {
    out.disabled = true; out.textContent = "Saving first…";
    await beforeSignOut(); await supa.signOut();
    user = null; profile = null; premiumFirst = false; setPlanAttr(); updateBtn(); renderBody(); toast("Signed out");
    if (afterSignOut()) setTimeout(() => location.reload(), 700);   // the scores that were here before are back
  });
  foot.appendChild(out);
  body.appendChild(foot);
}

function renderBranding(body) {
  const b = readBrand() || {};
  const wrap = el("div", "account-brand");
  wrap.appendChild(el("p", "account-subhead", "Custom branding"));
  wrap.appendChild(el("p", "muted account-note", "Set an accent colour and a name that shows on screen in fullscreen — great for classes and streams."));
  wrap.appendChild(el("p", "muted account-note", "Add a logo too — it shows with your name on screen in fullscreen."));
  const row = el("div", "account-form");
  const colour = el("input", "account-colour"); colour.type = "color"; colour.value = /^#[0-9a-f]{6}$/i.test(b.accent || "") ? b.accent : "#ff5b52";
  const name = el("input", "dojo-input"); name.placeholder = "Brand / class name (optional)"; name.maxLength = 40; name.value = b.name || "";
  row.append(colour, name);

  // Logo upload (resized client-side, stored in the profile).
  let currentLogo = typeof b.logo === "string" ? b.logo : "";
  const logoRow = el("div", "account-logo-row");
  const preview = el("img", "account-logo-preview"); if (currentLogo) preview.src = currentLogo; else preview.style.display = "none";
  const pick = el("label", "btn ghost account-logo-btn", "Add logo");
  const file = el("input"); file.type = "file"; file.accept = "image/*"; file.className = "account-logo-file";
  pick.appendChild(file);
  const rmLogo = el("button", "btn ghost", "Remove logo"); if (!currentLogo) rmLogo.style.display = "none";
  file.addEventListener("change", async () => {
    const f = file.files && file.files[0]; if (!f) return;
    try { currentLogo = await resizeImage(f); preview.src = currentLogo; preview.style.display = ""; rmLogo.style.display = ""; toast("Logo ready — tap Apply & save"); }
    catch { toast("Couldn't read that image"); }
    file.value = "";
  });
  rmLogo.addEventListener("click", () => { currentLogo = ""; preview.removeAttribute("src"); preview.style.display = "none"; rmLogo.style.display = "none"; });
  logoRow.append(pick, preview, rmLogo);

  const btns = el("div", "account-actions");
  const apply = el("button", "btn primary", "Apply & save");
  apply.addEventListener("click", async () => {
    const nb = { accent: colour.value, name: name.value.trim() };
    if (currentLogo) nb.logo = currentLogo;
    writeBrand(nb); applyBranding(nb);
    apply.disabled = true; try { await supa.saveBranding(nb); } catch {} apply.disabled = false;
    toast("Branding applied ✓");
  });
  const reset = el("button", "btn ghost", "Reset");
  reset.addEventListener("click", async () => {
    currentLogo = ""; writeBrand(null); applyBranding(null); colour.value = "#ff5b52"; name.value = "";
    preview.removeAttribute("src"); preview.style.display = "none"; rmLogo.style.display = "none";
    try { await supa.saveBranding({}); } catch {}
    toast("Branding reset");
  });
  btns.append(apply, reset);
  wrap.append(row, logoRow, btns);
  body.appendChild(wrap);
}

function renderUpgrade(body) {
  const wrap = el("div", "account-upgrade account-more");
  wrap.append(el("p", "account-subhead", "Premium"), el("p", "muted account-note", PREMIUM_LINE));
  const row = el("div", "account-actions");
  const monthly = el("button", "btn primary", PRICE_LABELS.monthly);
  const lifetime = el("button", "btn", PRICE_LABELS.lifetime);
  const note = el("p", "muted account-note"); note.hidden = true;
  const buy = async (plan, b) => {
    const label = b.textContent; b.disabled = true; b.textContent = "Starting checkout…";
    try { const { url } = await supa.createCheckout(plan); location.href = url; }
    catch (e) { note.hidden = false; note.textContent = e.message || "Couldn't start checkout."; b.disabled = false; b.textContent = label; }
  };
  monthly.addEventListener("click", () => buy("monthly", monthly));
  lifetime.addEventListener("click", () => buy("lifetime", lifetime));
  row.append(monthly, lifetime);
  wrap.append(row, note, el("p", "muted account-note", "Secure checkout by Stripe. Cancel anytime."));
  body.appendChild(wrap);
}

function renderRedeem(body) {
  const form = el("div", "account-form");
  const code = el("input", "dojo-input"); code.placeholder = "Unlock code"; code.autocomplete = "off";
  const go = el("button", "btn primary", "Unlock premium");
  const note = el("p", "muted account-note"); note.hidden = true;
  const doRedeem = async () => {
    const v = code.value.trim();
    if (!v) { code.focus(); return; }
    go.disabled = true; go.textContent = "Checking…";
    try {
      const r = await supa.redeemCode(v);
      note.hidden = false; note.textContent = r.message || (r.ok ? "Premium unlocked!" : "That code didn't work.");
      if (r.ok) { profile = await supa.getProfile(); setPlanAttr(); updateBtn(); toast("Premium unlocked ✓"); setTimeout(renderBody, 900); }
    } catch { note.hidden = false; note.textContent = "Something went wrong — try again."; }
    go.disabled = false; go.textContent = "Unlock premium";
  };
  go.addEventListener("click", doRedeem);
  code.addEventListener("keydown", (e) => { if (e.key === "Enter") doRedeem(); });
  form.append(code, go);
  const fold = el("details", "account-redeem", "<summary>I have an unlock code</summary>");
  fold.append(form, note);
  body.appendChild(fold);
}

async function showCloudInfo(body) {
  const info = el("p", "muted account-cloudinfo"); info.textContent = "Checking…";
  body.appendChild(info);
  try {
    const row = await supa.getCloudState();
    if (row && row.updated_at) info.textContent = "Wheels and sets last saved: " + new Date(row.updated_at).toLocaleString();
    else info.textContent = "Wheels and sets not saved yet.";
  } catch { info.textContent = ""; }
}

function escapeHtml(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
