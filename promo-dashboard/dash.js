// dash.js — the private owner dashboard for the holiday promo. Calls the
// owner-gated promo-stats Edge Function with the signed-in owner's token and
// renders play counts and feedback. Non-owners (and signed-out visitors) see a
// prompt, never the data — the tables have no public read and the function
// returns 403 to anyone but the owner.
import * as supa from "/js/supa.js?v=20261216u";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "/js/supa-config.js?v=20261216u";

const mount = document.querySelector("#dash");
const GAME = { meridian: "The Meridian", hadal: "HADAL", trilogy: "Trilogy" };
const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const fmtDate = (s) => { try { return new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric" }); } catch { return String(s).slice(0, 10); } };
const stars = (r) => (r == null ? "—" : "★".repeat(r) + "☆".repeat(5 - r));

function signInView(msg) {
  mount.innerHTML = `<div class="dash-card dash-signin"><p>${esc(msg)}</p><button class="btn primary" id="dashSignin">Sign in</button></div>`;
  document.querySelector("#dashSignin").addEventListener("click", () => document.querySelector("#accountBtn")?.click());
}

function render(d) {
  const totals = d.totals || [];
  const totalPlays = totals.reduce((a, t) => a + (t.plays || 0), 0);
  const totalPeople = totals.reduce((a, t) => a + (t.people || 0), 0);
  const cards = totals.length
    ? totals.map((t) => `<div class="dash-stat"><span class="dash-stat-game">${esc(GAME[t.game] || t.game)}</span><span class="dash-stat-v">${t.plays}</span><span class="dash-stat-l">opens · ${t.people} ${t.people === 1 ? "player" : "players"}${t.devices ? ` · ${t.devices} devices` : ""}</span></div>`).join("")
    : `<p class="muted">No plays recorded yet.</p>`;

  const byDay = d.byDay || [];
  const dayRows = byDay.length
    ? byDay.map((r) => `<div class="dash-row"><span>${esc(fmtDate(r.day))}</span><span>${esc(GAME[r.game] || r.game)}</span><span class="dash-num">${r.plays}</span></div>`).join("")
    : `<p class="muted">—</p>`;

  const fb = d.feedback || [];
  const fbRows = fb.length
    ? fb.map((f) => `<div class="dash-fb"><div class="dash-fb-top"><span class="dash-fb-game">${esc(GAME[f.game] || f.game)}</span><span class="dash-fb-rate" title="rating">${stars(f.rating)}</span><span class="dash-fb-date muted">${esc(fmtDate(f.created_at))}</span></div>${f.wants ? `<p class="dash-fb-wants">${esc(f.wants)}</p>` : `<p class="muted dash-fb-wants">(no suggestion text)</p>`}</div>`).join("")
    : `<p class="muted">No feedback yet.</p>`;

  mount.innerHTML = `
    <div class="dash-head">
      <div class="dash-head-stats"><b>${totalPlays}</b> total opens · <b>${totalPeople}</b> players${d.avgRating != null ? ` · avg rating <b>${d.avgRating}</b>/5` : ""}</div>
      <button class="btn ghost" id="dashRefresh">↻ Refresh</button>
    </div>
    <div class="dash-stats">${cards}</div>
    <h2 class="dash-h2">Plays by day</h2>
    <div class="dash-list">${dayRows}</div>
    <h2 class="dash-h2">Suggestions &amp; feedback ${d.feedbackCount ? `(${d.feedbackCount})` : ""}</h2>
    <div class="dash-fblist">${fbRows}</div>`;
  document.querySelector("#dashRefresh").addEventListener("click", load);
}

async function load() {
  mount.innerHTML = `<p class="muted dash-loading">Loading…</p>`;
  if (!supa.isSignedIn()) { signInView("Sign in as the site owner to view the promo dashboard."); return; }
  let token;
  try { token = await supa.getAccessToken(); } catch { token = null; }
  if (!token) { signInView("Your session has expired — sign in again."); return; }
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/promo-stats`, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: "{}",
    });
    if (res.status === 401) { signInView("Sign in as the site owner to view the promo dashboard."); return; }
    if (res.status === 403) { mount.innerHTML = `<div class="dash-card"><p>This dashboard is for the site owner only.</p></div>`; return; }
    if (!res.ok) { mount.innerHTML = `<div class="dash-card"><p class="muted">Couldn't load stats (error ${res.status}). Try Refresh.</p><button class="btn ghost" id="dashRefresh">↻ Refresh</button></div>`; document.querySelector("#dashRefresh").addEventListener("click", load); return; }
    render(await res.json());
  } catch (e) {
    mount.innerHTML = `<div class="dash-card"><p class="muted">Network error — try Refresh.</p><button class="btn ghost" id="dashRefresh">↻ Refresh</button></div>`;
    document.querySelector("#dashRefresh").addEventListener("click", load);
  }
}

load();
// Re-load when the published plan flips (i.e. once sign-in resolves).
new MutationObserver(() => { if (supa.isSignedIn() && /Sign in|expired/.test(mount.textContent || "")) load(); })
  .observe(document.documentElement, { attributes: true, attributeFilter: ["data-plan"] });
