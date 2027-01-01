// consent.js — asks once before loading Google Analytics 4, and only loads it
// after the visitor taps Allow. Plain script (not a module) so it works on
// every page, whatever else the page loads. The choice is kept in
// localStorage ("spindeck.consent": "yes" | "no"); the privacy page has a
// button (#consentReset) to change it.
(function () {
  "use strict";
  var GA_ID = "G-M654FHMPRG";
  var KEY = "spindeck.consent";
  var live = /(^|\.)spindecks\.app$/.test(location.hostname);

  // Where this visit came from, read before the page tidies its URL: "?s=1" on
  // a shared result link, "?c=" on a Deep Dive challenge link. Sent to GA as a
  // campaign (source share/challenge) so shares show up in Traffic acquisition.
  var ARRIVAL = (function () {
    try {
      var q = new URLSearchParams(location.search);
      if (q.has("utm_source")) return "";
      var r = q.get("r");
      var src = q.has("c") && /^\/(deep-dive|math-krillion)\//.test(location.pathname) ? "challenge" : q.get("s") === "1" ? "share" : r === "1" ? "reminder" : r === "2" ? "calendar" : "";
      if (!src) return "";
      var medium = src === "reminder" ? "push" : src === "calendar" ? "calendar" : "share";
      var camp = location.pathname.split("/")[1] || "home";
      return location.origin + location.pathname + "?utm_source=" + src + "&utm_medium=" + medium + "&utm_campaign=" + encodeURIComponent(camp);
    } catch (e) { return ""; }
  })();

  function read() {
    try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; }
  }
  function write(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
  }

  function loadGA() {
    if (!live || window.__sdGA) return;
    window.__sdGA = true;
    window["ga-disable-" + GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    // Counting visits only: nothing for ads, no Google signals.
    window.gtag("consent", "default", {
      analytics_storage: "granted", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied",
    });
    window.gtag("js", new Date());
    var cfg = { allow_google_signals: false, allow_ad_personalization_signals: false };
    if (ARRIVAL) cfg.page_location = ARRIVAL;
    window.gtag("config", GA_ID, cfg);
    // Game events (js/track.js) queued while GA was loading.
    var q = window.__sdQ || [];
    window.__sdQ = [];
    q.forEach(function (e) { window.gtag("event", e[0], e[1]); });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
  }

  // Turning it off later: stop sending and remove the _ga cookies.
  function stopGA() {
    window["ga-disable-" + GA_ID] = true;
    var names = ["_ga", "_ga_" + GA_ID.replace(/^G-/, "")];
    var host = location.hostname;
    names.forEach(function (n) {
      document.cookie = n + "=; Max-Age=0; path=/";
      document.cookie = n + "=; Max-Age=0; path=/; domain=." + host.replace(/^www\./, "");
    });
  }

  function closeBanner() {
    var b = document.getElementById("consentBanner");
    if (b) b.remove();
    document.body.classList.remove("consent-open");
  }

  // Out of the way once someone starts playing: on a phone it covered a quarter of the
  // game, "Next" button and all. Nothing is counted meanwhile, and it asks again on the
  // next page. (The body class stays, so nothing else floats up in its place.)
  function stepAside(e) {
    var t = e.target;
    if (!t || !t.closest || !t.closest("#app") || t.closest(".topbar") || !t.closest("button,input,select,textarea,canvas,[role=button]")) return;
    var b = document.getElementById("consentBanner");
    if (b) b.remove();
  }

  function choose(v) {
    write(v);
    closeBanner();
    if (v === "yes") loadGA(); else stopGA();
  }

  // Self-contained styles, so the banner looks right on pages that don't
  // load the site stylesheet (falls back to the dark theme's colours).
  var CSS =
    ".consent-banner{position:fixed;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(640px,calc(100vw - 24px));box-sizing:border-box;z-index:80;background:var(--panel,#221c2c);color:var(--ink,#f4ecde);border:2px solid var(--line,#3a3149);border-radius:14px;box-shadow:0 16px 40px rgba(0,0,0,.45);padding:10px 12px;display:flex;align-items:center;gap:8px 14px;font:14px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
    ".consent-banner .consent-text{margin:0;flex:1 1 0;min-width:0}" +
    ".consent-banner .consent-text a{color:var(--accent-2,#33d6c0)}" +
    ".consent-banner .consent-btns{display:flex;gap:8px;flex:0 0 auto}" +
    ".consent-banner button{min-width:64px;min-height:44px;padding:8px 12px;border-radius:10px;border:2px solid var(--line,#3a3149);background:var(--panel-2,#2c2438);color:var(--ink,#f4ecde);font-family:inherit;font-size:15px;font-weight:600;line-height:1.2;cursor:pointer}" +
    ".consent-banner button:focus-visible{outline:3px solid var(--accent-2,#33d6c0);outline-offset:2px}" +
    "body.consent-open #grow-me-root,body.consent-open .pal-dock{display:none!important}" +
    "body:has(#app[data-present=\"true\"]) .consent-banner{display:none}" +
    "@media(max-width:480px){.consent-banner{font-size:13px}}" +
    "@media print{.consent-banner{display:none}}";

  function showBanner() {
    if (document.getElementById("consentBanner")) return;
    if (!document.getElementById("consentCss")) {
      var st = document.createElement("style");
      st.id = "consentCss";
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    var b = document.createElement("div");
    b.id = "consentBanner";
    b.className = "consent-banner";
    b.setAttribute("role", "dialog");
    b.setAttribute("aria-label", "Cookies");
    b.innerHTML =
      '<p class="consent-text">Can we count your visit? It uses Google Analytics cookies, never for ads. <a href="/privacy/">Privacy</a></p>' +
      '<div class="consent-btns">' +
      '<button type="button" class="consent-no">No</button>' +
      '<button type="button" class="consent-yes">Allow</button>' +
      "</div>";
    b.querySelector(".consent-yes").addEventListener("click", function () { choose("yes"); });
    b.querySelector(".consent-no").addEventListener("click", function () { choose("no"); });
    document.body.appendChild(b);
    document.body.classList.add("consent-open");
    document.addEventListener("click", stepAside, true);
    document.addEventListener("focusin", stepAside, true);
  }

  function wireReset() {
    var r = document.getElementById("consentReset");
    var status = document.getElementById("consentStatus");
    var say = function () {
      if (!status) return;
      var c = read();
      status.textContent = c === "yes" ? "You've allowed visit counting." : c === "no" ? "You've said no to visit counting." : "You haven't chosen yet.";
    };
    say();
    if (r) r.addEventListener("click", function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      stopGA();
      say();
      showBanner();
    });
  }

  function start() {
    var c = read();
    if (c === "yes") loadGA();
    else if (c !== "no") showBanner();
    wireReset();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
