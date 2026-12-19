// promo.js — the holiday promo banner for the premium game pages (The Meridian,
// HADAL). A slim, dismissible bar that says the games are free for the holidays
// and, if the player opts in, expands into a light tease about the trilogy and a
// box to tell us what they'd want in the third and final game. Deliberately
// quiet: collapsed by default, remembers when dismissed, never blocks the page.
// Self-contained styles so it works on the standalone game pages. Auto-hides
// once the promo window closes.
import { promoActive, PROMO_LABEL } from "./supa-config.js?v=20261215j";
import { submitPromoFeedback } from "./supa.js?v=20261215j";

const DISMISS_KEY = "spindeck.promo.dismissed";
const SENT_KEY = "spindeck.promo.sent";
const NAMES = { vale: "VALE", meridian: "The Meridian", hadal: "HADAL" };

function injectStyles() {
  if (document.getElementById("promo-css")) return;
  const s = document.createElement("style");
  s.id = "promo-css";
  s.textContent = `
  .promo-wrap{max-width:720px;margin:0 auto 14px;font-family:inherit}
  .promo-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:linear-gradient(90deg,rgba(63,208,201,.14),rgba(255,207,77,.14));border:1px solid var(--line,#3a2e49);border-radius:12px;padding:10px 12px}
  .promo-bar-txt{flex:1 1 220px;min-width:180px;font-size:.92rem;font-weight:600}
  .promo-bar-txt b{font-weight:800}
  .promo-btn{border:1px solid var(--line,#3a2e49);background:var(--panel-2,rgba(255,255,255,.06));color:inherit;border-radius:8px;padding:6px 12px;font:inherit;font-size:.85rem;font-weight:700;cursor:pointer}
  .promo-btn:hover{border-color:var(--accent,#c9a6ff)}
  .promo-x{background:none;border:0;color:inherit;opacity:.6;font-size:1.2rem;line-height:1;cursor:pointer;padding:2px 6px}
  .promo-x:hover{opacity:1}
  .promo-panel{margin-top:8px;background:var(--card-2,rgba(255,255,255,.04));border:1px solid var(--line,#3a2e49);border-radius:12px;padding:14px 16px}
  .promo-panel p{margin:0 0 10px;font-size:.92rem;line-height:1.5}
  .promo-panel .muted{opacity:.8;font-size:.85rem}
  .promo-react{display:flex;gap:8px;margin:0 0 10px}
  .promo-react button{font:inherit;font-size:.85rem;font-weight:700;color:inherit;background:none;border:1px solid var(--line,#3a2e49);border-radius:10px;padding:6px 12px;cursor:pointer}
  .promo-react button.on{border-color:var(--accent,#c9a6ff);background:var(--accent-soft,rgba(201,166,255,.18))}
  .promo-ta{width:100%;box-sizing:border-box;min-height:66px;resize:vertical;border:1px solid var(--line,#3a2e49);border-radius:10px;background:var(--panel,#1c1526);color:inherit;padding:9px 11px;font:inherit;font-size:.92rem}
  .promo-send{margin-top:10px}
  .promo-done{font-weight:800}
  @media(prefers-color-scheme:light){.promo-ta{background:#fff}}
  `;
  document.head.appendChild(s);
}

export function mountPromo({ game } = {}) {
  try {
    if (!promoActive()) return;
    if (localStorage.getItem(DISMISS_KEY) === "1") return;
    const main = document.querySelector("main") || document.body;
    if (!main || document.querySelector(".promo-wrap")) return;
    injectStyles();
    const name = NAMES[game] || "the premium games";

    const wrap = document.createElement("div");
    wrap.className = "promo-wrap";
    wrap.innerHTML = `
      <div class="promo-bar">
        <span class="promo-bar-txt"><b>Free for the holidays</b> — ${name} ${game ? "is" : "are"} unlocked until ${PROMO_LABEL}.</span>
        <button class="promo-btn" type="button" data-more>What's the plan? ▸</button>
        <button class="promo-x" type="button" aria-label="Dismiss" title="Dismiss">×</button>
      </div>`;
    const bar = wrap.querySelector(".promo-bar");
    const moreBtn = wrap.querySelector("[data-more]");
    wrap.querySelector(".promo-x").addEventListener("click", () => { try { localStorage.setItem(DISMISS_KEY, "1"); } catch {} wrap.remove(); });

    let panel = null;
    moreBtn.addEventListener("click", () => {
      if (panel) { panel.remove(); panel = null; moreBtn.textContent = "What's the plan? ▸"; return; }
      moreBtn.textContent = "Hide ▾";
      panel = document.createElement("div");
      panel.className = "promo-panel";
      if (localStorage.getItem(SENT_KEY) === "1") {
        panel.innerHTML = `<p class="promo-done">Thanks — we've got your note.</p><p class="muted">Enjoy the games. More coming in the new year.</p>`;
        wrap.appendChild(panel);
        return;
      }
      panel.innerHTML = `
        <p><b>There's more here than two games.</b> The Meridian and HADAL are two parts of something larger — a thread runs between them, and a third and final chapter will complete the trilogy. We're building it now.</p>
        <p class="muted">Spot how they connect? And what would make the finale great?</p>
        <div class="promo-react" role="group" aria-label="How are you finding it">
          <button type="button" data-r="5">Love it</button>
          <button type="button" data-r="3">It's good</button>
          <button type="button" data-r="1">Not for me</button>
        </div>
        <textarea class="promo-ta" maxlength="2000" placeholder="What would you want in the third game? Any thoughts on ${name} so far?"></textarea>
        <button class="btn primary promo-send" type="button">Send</button>`;
      let rating = null;
      panel.querySelectorAll(".promo-react button").forEach((b) => b.addEventListener("click", () => {
        rating = +b.dataset.r; panel.querySelectorAll(".promo-react button").forEach((x) => x.classList.toggle("on", x === b));
      }));
      const send = panel.querySelector(".promo-send");
      send.addEventListener("click", async () => {
        const wants = panel.querySelector(".promo-ta").value.trim();
        if (!wants && rating == null) { panel.querySelector(".promo-ta").focus(); return; }
        send.disabled = true; send.textContent = "Sending…";
        try {
          await submitPromoFeedback({ game: game || "trilogy", wants, rating, message: "" });
          try { localStorage.setItem(SENT_KEY, "1"); } catch {}
          panel.innerHTML = `<p class="promo-done">Thanks — that really helps shape the finale.</p>`;
        } catch (e) {
          send.disabled = false; send.textContent = "Send";
          const err = document.createElement("p"); err.className = "muted"; err.textContent = "Couldn't send just now — please try again."; panel.appendChild(err);
        }
      });
      wrap.appendChild(panel);
    });

    main.insertBefore(wrap, main.firstChild);
  } catch { /* never let the promo break a page */ }
}
