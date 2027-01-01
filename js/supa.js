// supa.js — a tiny, dependency-free Supabase client for SpinDecks.
// Just fetch() against the Auth (GoTrue), REST (PostgREST) and RPC endpoints —
// no SDK, in keeping with the project's zero-deps rule. Only what we need:
// email magic-link sign-in, session persistence/refresh, and a few table calls.
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_ENABLED } from "./supa-config.js?v=20270102a";

const SESSION_KEY = "spindeck.supa.session";
let session = load();

function load() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
}
function store(s) {
  session = s;
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {}
}

export const enabled = SUPABASE_ENABLED;
export const getSession = () => session;
export const isSignedIn = () => !!(session && session.access_token);

// Keep the session shape small: access_token, refresh_token, and an absolute
// expiry (ms) so we can refresh proactively.
function saveTokens(t) {
  if (!t || !t.access_token) return null;
  const expires_at = Date.now() + (Number(t.expires_in || 3600) - 60) * 1000;
  const s = { access_token: t.access_token, refresh_token: t.refresh_token, expires_at, user: t.user || null };
  store(s);
  return s;
}

// One refresh at a time: a refresh token only works once. Another tab may have
// done it already, so look at what's stored first. Only a clear "no" signs the
// player out; a server hiccup leaves them signed in to try again.
let refreshing = null;
const refresh = () => refreshing || (refreshing = doRefresh().finally(() => { refreshing = null; }));
async function doRefresh() {
  if (!session || !session.refresh_token) return null;
  const kept = load();
  if (kept && kept.refresh_token !== session.refresh_token && kept.expires_at > Date.now()) { session = kept; return kept; }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  if (!res.ok) { if ([400, 401, 403].includes(res.status)) store(null); return null; }
  return saveTokens(await res.json());
}

async function accessToken() {
  if (!session) return null;
  if (session.expires_at && Date.now() > session.expires_at) await refresh();
  return session ? session.access_token : null;
}

// A fresh access token for calling our own Edge Functions (refreshes if expired).
export const getAccessToken = accessToken;

// Is the signed-in user the site owner? Decided server-side by the
// highroller-chat Edge Function (its HIGHROLLER_OWNER_EMAILS secret), so no
// owner email ever ships in the browser. Returns false when signed out or on
// any error; the answer is cached for the page once resolved.
let ownerResolved; // undefined until a definitive answer, then boolean
export async function isSiteOwner() {
  const token = await accessToken();
  if (!token) return false;
  if (ownerResolved !== undefined) return ownerResolved;
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/highroller-chat`, {
      method: "POST",
      headers: { Authorization: "Bearer " + token, apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "status" }),
    });
    if (!res.ok) return false;
    const s = await res.json();
    ownerResolved = !!s.owner;
    return ownerResolved;
  } catch { return false; }
}

function authHeaders(token) {
  const h = { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

// A REST/RPC call as the signed-in user, retrying once after a token refresh.
async function apiFetch(path, { method = "GET", body, headers = {}, retry = true } = {}) {
  const token = await accessToken();
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers: { ...authHeaders(token), ...headers },
    body: body != null ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && retry && session) { await refresh(); return apiFetch(path, { method, body, headers, retry: false }); }
  return res;
}

/* ---------- auth ---------- */

// Send a one-time sign-in email. With the email template carrying {{ .Token }}
// it contains a 6-digit code (verify it with verifyEmailCode); it also carries
// the magic link back to `redirectTo`, which handleRedirect() picks up — so
// either the code or the link signs the user in.
export async function signInWithEmail(email, redirectTo) {
  const q = redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : "";
  const res = await fetch(`${SUPABASE_URL}/auth/v1/otp${q}`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, create_user: true }),
  });
  if (!res.ok) {
    let data = {}; try { data = await res.json(); } catch {}
    const raw = data.msg || data.error_description || data.error || "";
    if (res.status === 429 || /rate limit/i.test(raw)) {
      throw new Error("Too many sign-in emails just now — please wait a few minutes and try again.");
    }
    throw new Error(raw || "Couldn't send the sign-in email.");
  }
  return true;
}

// Verify the 6-digit code from the sign-in email and start a session.
export async function verifyEmailCode(email, token) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "email", email, token }),
  });
  if (!res.ok) {
    let data = {}; try { data = await res.json(); } catch {}
    const raw = data.msg || data.error_description || data.error || "";
    if (/expired/i.test(raw)) throw new Error("That code has expired — tap Resend code for a new one.");
    throw new Error(raw || "That code didn't work — check it and try again.");
  }
  const s = saveTokens(await res.json());
  if (!s) throw new Error("Sign-in didn't complete — please try again.");
  return s;
}

// Redirect to Google's OAuth consent; Supabase handles the handshake and sends
// the browser back to redirectTo with tokens in the hash (handleRedirect reads them).
export function signInWithGoogle(redirectTo) {
  const u = new URL(`${SUPABASE_URL}/auth/v1/authorize`);
  u.searchParams.set("provider", "google");
  if (redirectTo) u.searchParams.set("redirect_to", redirectTo);
  location.href = u.toString();
}

// If we've just come back from a magic link, capture the tokens from the hash.
export function handleRedirect() {
  const h = location.hash || "";
  if (!/access_token=/.test(h)) return false;
  const p = new URLSearchParams(h.replace(/^#/, ""));
  const access_token = p.get("access_token");
  if (!access_token) return false;
  saveTokens({
    access_token,
    refresh_token: p.get("refresh_token"),
    expires_in: p.get("expires_in"),
  });
  // Clean the tokens out of the URL.
  try { history.replaceState(null, "", location.pathname + location.search); } catch {}
  return true;
}

export async function fetchUser() {
  const token = await accessToken();
  if (!token) return null;
  const res = await apiFetch("/auth/v1/user");
  if (!res.ok) return null;
  const u = await res.json();
  if (session) { session.user = u; store(session); }
  return u;
}

export async function signOut() {
  try { await apiFetch("/auth/v1/logout", { method: "POST" }); } catch {}
  store(null);
}

/* ---------- profile / plan ---------- */

export async function getProfile() {
  const res = await apiFetch("/rest/v1/profiles?select=plan,premium_since,branding&limit=1");
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] || null;
}

export async function saveBranding(branding) {
  const uid = session && session.user && session.user.id;
  if (!uid) throw new Error("Not signed in");
  const res = await apiFetch(`/rest/v1/profiles?id=eq.${uid}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: { branding, updated_at: new Date().toISOString() },
  });
  return res.ok;
}

// Start a Stripe Checkout session via the Edge Function; returns { url }.
export async function createCheckout(plan) {
  const res = await apiFetch("/functions/v1/create-checkout", { method: "POST", body: { plan, origin: location.origin } });
  let data = {}; try { data = await res.json(); } catch {}
  if (!res.ok || !data.url) throw new Error(data.error || "Couldn't start checkout.");
  return data;
}

// Open the Stripe customer portal (manage/cancel subscription, update card).
export async function createPortal() {
  const res = await apiFetch("/functions/v1/customer-portal", { method: "POST", body: { origin: location.origin } });
  let data = {}; try { data = await res.json(); } catch {}
  if (!res.ok || !data.url) throw new Error(data.error || "Couldn't open billing.");
  return data;
}

export async function redeemCode(code) {
  const res = await apiFetch("/rest/v1/rpc/redeem_premium_code", { method: "POST", body: { p_code: code } });
  if (!res.ok) { try { return await res.json(); } catch { return { ok: false, message: "Redeem failed." }; } }
  return await res.json();
}

/* ---------- cloud state (whole SpinDecks blob) ---------- */

export async function getCloudState() {
  const res = await apiFetch("/rest/v1/user_state?select=data,updated_at&limit=1");
  if (!res.ok) return null;
  const rows = await res.json();
  return rows[0] || null; // { data, updated_at } or null
}

export async function putCloudState(data) {
  const uid = session && session.user && session.user.id;
  if (!uid) throw new Error("Not signed in");
  const res = await apiFetch("/rest/v1/user_state", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: { user_id: uid, data, updated_at: new Date().toISOString() },
  });
  return res.ok;
}

/* ---------- Quiz Dash global leaderboard (no sign-in needed) ----------
   A public high-score board: anyone can read the top runs and post their own.
   Row-Level Security keeps posts within sane bounds (see the dash_scores
   migration). These calls use the anon key directly — no account required. */

// A stable-ish per-browser id, just so a board can de-dupe a device's spam.
function deviceId() {
  try {
    let id = localStorage.getItem("spindeck.device");
    if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : "d" + Math.random().toString(36).slice(2)); localStorage.setItem("spindeck.device", id); }
    return id;
  } catch { return ""; }
}

// Top runs, highest first. Pass a difficulty ("chill"/"normal"/"hard") to get that
// board only. Returns [] on any error so the UI can shrug it off.
const DASH_DIFFS = ["chill", "normal", "hard"];
export async function topDashScores({ limit = 12, difficulty } = {}) {
  try {
    const n = Math.max(1, Math.min(50, limit | 0));
    let q = `select=name,score,topic,level,difficulty,created_at&order=score.desc,created_at.desc&limit=${n}`;
    if (DASH_DIFFS.includes(difficulty)) q += `&difficulty=eq.${difficulty}`;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/dash_scores?${q}`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!res.ok) return [];
    return await res.json();
  } catch { return []; }
}

// Post a run to the board. Clamps/sanitises so a bad value can't 400 the user.
export async function submitDashScore({ name, score, topic, level, difficulty }) {
  const row = {
    name: String(name || "Anon").trim().slice(0, 24) || "Anon",
    topic: String(topic || "").trim().slice(0, 60),
    score: Math.max(0, Math.min(100000, Math.round(+score || 0))),
    level: Math.max(1, Math.min(999, Math.round(+level || 1))),
    difficulty: DASH_DIFFS.includes(difficulty) ? difficulty : "normal",
    device_id: deviceId(),
  };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/dash_scores`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(row),
  });
  if (!res.ok) { let d = {}; try { d = await res.json(); } catch {} throw new Error(d.message || "Couldn't post your score."); }
  return true;
}

/* ---------- Deep Dive global leaderboard (no sign-in needed) ---------- */

// Deepest dives, deepest first. scope "all" = all-time (since diveBoardSince); "today" = today's daily
// dives only (UTC), for the daily board. Returns [] on any error so the UI shrugs.
// Each board's dive_scores modes: Deep Dive, and the KS3, GCSE, A-level and New Year dives
// (practice only, so their "today" boards are all of today's dives).
const DIVE_BOARDS = {
  ks3: { daily: "daily", random: "random", all: ["daily", "random"] },
  endless: { daily: null, random: "endless", all: ["endless"] },
  alevel: { daily: null, random: "alevel-random", all: ["alevel-random"] },
  gcse: { daily: null, random: "gcse-random", all: ["gcse-random"] },
  ks3prac: { daily: null, random: "ks3-random", all: ["ks3-random"] },
  newyear: { daily: null, random: "newyear-random", all: ["newyear-random"] },
};
const boardOf = (b) => DIVE_BOARDS[b] || DIVE_BOARDS.ks3;
// The all-time boards (Deep Dive, Endless, KS3, GCSE and A-level) start again on
// 1 January 2027: from then on they only count dives made since. (Nothing is
// deleted.) The New Year dive's own board carries on.
const DIVE_RESET = "2027-01-01T00:00:00.000Z";
export const diveBoardSince = (board) => (boardOf(board) !== DIVE_BOARDS.newyear && Date.now() >= Date.parse(DIVE_RESET) ? DIVE_RESET : "");
export async function topDiveScores({ limit = 12, scope = "all", board = "ks3" } = {}) {
  try {
    const n = Math.max(1, Math.min(50, limit | 0));
    const bm = boardOf(board), allModes = bm.all;
    let q = `select=name,depth,mode,created_at,device_id&order=depth.desc,created_at.desc&limit=${n}`;
    if (scope === "today") {
      const d = new Date(); const midnight = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString();
      q += `${bm.daily ? `&mode=eq.${bm.daily}` : `&mode=in.(${allModes.join(",")})`}&created_at=gte.${midnight}`;
    } else if (scope === "week") {
      const since = new Date(Date.now() - 7 * 86400000).toISOString();
      q += `&mode=in.(${allModes.join(",")})&created_at=gte.${since}`;
    } else {
      const since = diveBoardSince(board);
      q += `&mode=in.(${allModes.join(",")})${since ? `&created_at=gte.${since}` : ""}`;
    }
    const res = await fetch(`${SUPABASE_URL}/rest/v1/dive_scores?${q}`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!res.ok) return [];
    return await res.json();
  } catch { return []; }
}

// Everyone's daily dive on a past puzzle day (UTC), deepest first, one row per
// device (a rename re-posts, so keep each device's deepest), with this browser's
// own row marked `me`. For the archive's "where you'd have ranked" and the next
// day's final placing. [] offline or on error.
export async function diveDayBoard(day) {
  try {
    const t0 = new Date(Date.UTC(2026, 0, 1) + ((day | 0) - 1) * 86400000).toISOString();
    const t1 = new Date(Date.UTC(2026, 0, 1) + (day | 0) * 86400000).toISOString();
    const q = `select=name,depth,device_id&mode=eq.daily&created_at=gte.${t0}&created_at=lt.${t1}&order=depth.desc&limit=3000`;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/dive_scores?${q}`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!res.ok) return [];
    const rows = await res.json(), seen = new Set(), out = [], mine = deviceId();
    for (const r of Array.isArray(rows) ? rows : []) {
      const k = r.device_id || "n:" + r.name;
      if (seen.has(k)) continue;
      seen.add(k); out.push({ name: r.name, depth: r.depth | 0, me: !!r.device_id && r.device_id === mine });
    }
    return out;
  } catch { return []; }
}

// Where a depth ranks among a window of dives: returns { pct, total } where pct
// is the share of dives strictly shallower than `depth` (so a deeper dive beats
// more). Used for a "deeper than X% of this week's divers" line. Fetches just
// the depth column (volume is small); returns null offline or with too few dives.
export async function diveRankPct({ depth, board = "ks3", scope = "week" } = {}) {
  try {
    const allModes = boardOf(board).all;
    let q = `select=depth&limit=2000&mode=in.(${allModes.join(",")})`;
    if (scope === "today") { const d = new Date(); q += `&created_at=gte.${new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString()}`; }
    else if (scope === "week") { q += `&created_at=gte.${new Date(Date.now() - 7 * 86400000).toISOString()}`; }
    const res = await fetch(`${SUPABASE_URL}/rest/v1/dive_scores?${q}`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows) || rows.length < 3) return null;
    const depths = rows.map((r) => Math.max(0, +r.depth || 0));
    const below = depths.filter((v) => v < depth).length;
    return { pct: Math.round((below / depths.length) * 100), total: depths.length, depths };
  } catch { return null; }
}

// How early this device was to today's DAILY dive: its 1-based arrival position
// among today's distinct players (earliest first) and the total so far. Call
// after the player's own daily run has posted. Returns null offline / on error /
// if this device isn't found yet. Only meaningful for daily dives.
export async function divePlayPlace({ board = "ks3" } = {}) {
  try {
    const dailyMode = boardOf(board).daily;
    if (!dailyMode) return null;
    const d = new Date();
    const midnight = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString();
    const q = `select=device_id,created_at&mode=eq.${dailyMode}&created_at=gte.${midnight}&order=created_at.asc&limit=5000`;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/dive_scores?${q}`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows) || !rows.length) return null;
    const me = deviceId();
    const seen = new Set(); let mine = 0;
    for (const r of rows) {
      const id = String(r.device_id || "");
      if (seen.has(id)) continue;
      seen.add(id);
      if (id === me && !mine) mine = seen.size;
    }
    return { place: mine, total: seen.size };
  } catch { return null; }
}

// Post a dive to the board. Clamps/sanitises so a bad value can't 400 the user.
// The cap matches the dive_scores RLS check (raised to 15000 for chain bonuses).
export async function submitDiveScore({ name, depth, mode, board = "ks3" }) {
  const bm = boardOf(board);
  const row = {
    name: String(name || "Anon").trim().slice(0, 24) || "Anon",
    depth: Math.max(0, Math.min(board === "endless" ? 99999 : 15000, Math.round(+depth || 0))),
    mode: (mode === "daily" && bm.daily) || bm.random,
    device_id: deviceId(),
  };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/dive_scores`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
    keepalive: true, body: JSON.stringify(row),
  });
  if (!res.ok) { let d = {}; try { d = await res.json(); } catch {} throw new Error(d.message || "Couldn't post your dive."); }
  return true;
}

// AI "dive briefing" for today's daily dive — one short, fact-filled preview,
// generated once per day by the dive-report Edge Function and cached server-side
// so it's shared by everyone. Returns the text, or null (AI off / not ready /
// offline) so the UI can simply hide the card.
export async function diveBriefing(seed, prompts) {
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/dive-report`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "briefing", seed, prompts: (prompts || []).slice(0, 7) }),
    });
    if (!res.ok) return null;
    const d = await res.json();
    return d && typeof d.text === "string" && d.text ? d.text : null;
  } catch { return null; }
}

// AI question sets for the Maths Codebreaker: give a topic + difficulty, get back
// short questions whose answers are whole numbers (so each distinct answer can map
// to a letter). Generated once per topic and cached server-side. Returns an array
// of { q, a } (a is a non-negative integer), or null (AI off / offline / refused)
// so the UI can fall back to the built-in maths topics.
export async function codebreakerQuestions(topic, difficulty, count) {
  const t = String(topic || "").trim();
  if (!t) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/codebreaker-gen`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ topic: t.slice(0, 80), difficulty: difficulty || "medium", count: count || 24 }),
    });
    if (!res.ok) return null;
    const d = await res.json();
    if (!d || !Array.isArray(d.questions)) return null;
    const out = [];
    for (const it of d.questions) {
      if (!it) continue;
      const q = String(it.q == null ? "" : it.q).trim();
      const a = Number(it.a);
      if (q && q.length <= 120 && Number.isInteger(a) && a >= 0 && a <= 999) out.push({ q, a });
    }
    return out.length >= 12 ? out : null;
  } catch { return null; }
}

// AI theme pack for Deep Dive: give a theme, get back "name one of these" prompts,
// each with six rarity tiers of accepted answers (common → obscure). Generated once
// per theme and cached server-side. Returns an array of { text, example, tiers[6],
// reveal? }, or null (AI off / offline / refused) so the lobby can hide the option.
export async function divePack(theme) {
  const t = String(theme || "").trim();
  if (!t) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/dive-pack`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ theme: t.slice(0, 60) }),
    });
    if (!res.ok) return null;
    const d = await res.json();
    if (!d || !Array.isArray(d.prompts)) return null;
    const out = [];
    for (const p of d.prompts) {
      if (!p) continue;
      const text = String(p.text == null ? "" : p.text).trim();
      const tiers = Array.isArray(p.tiers) ? p.tiers.slice(0, 6).map((x) => String(x == null ? "" : x)) : null;
      if (!text || text.length > 110 || !tiers || tiers.length < 6) continue;
      out.push({ text, example: String(p.example || "name one — rarer answers score more").slice(0, 90), tiers, reveal: p.reveal ? String(p.reveal).slice(0, 160) : "" });
    }
    return out.length >= 5 ? out : null;
  } catch { return null; }
}

// Check a free-typed Deep Dive answer that the local matcher didn't recognise:
// is it a genuinely correct answer, and how rare? It can only accept an answer
// the lists missed, never change one they already score.
// Returns { tier, as }: the tier 0..5, -1 if the answer isn't valid, or -3 if the
// Dive-Master couldn't be reached; and `as`, what the player meant ("issocles" is
// "isosceles"), when that's not just what they typed. `pk`/`ans` (prompt key + normalised answer) let the server
// reuse an earlier verdict on the same answer instead of asking again.
// The checker has a daily limit. Once it's reached there's no use asking for a while.
let judgeBack = 0;
export async function gradeDiveAnswer({ theme, prompt, tiers, answer, pk, ans }) {
  const a = String(answer || "").trim();
  if (!a || !prompt) return { tier: -1, as: "" };
  if (Date.now() < judgeBack) return { tier: -3, as: "" };
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/dive-grade`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ theme: String(theme || "").slice(0, 80), prompt: String(prompt).slice(0, 160), tiers: Array.isArray(tiers) ? tiers.slice(0, 6).map((t) => (typeof t === "string" ? t.slice(0, 700) : t)) : [], answer: a.slice(0, 60), pk: String(pk || "").slice(0, 16), ans: String(ans || "").slice(0, 60) }),
      // The player's clock is paused while this runs, so don't wait forever.
      // (Usually a second or two; a title the judge has to look up takes longer.)
      signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(14000) : undefined,
    });
    if (!res.ok) return { tier: -3, as: "" };
    const d = await res.json();
    const t = Number(d && d.tier);
    if (d && d.rest) judgeBack = Date.now() + 10 * 60000;
    if (d && d.error) return { tier: -3, as: "" };
    return Number.isFinite(t) && t >= 0 && t <= 5 ? { tier: Math.round(t), as: String(d.as || "").trim().slice(0, 60) } : { tier: -1, as: "" };
  } catch { return { tier: -3, as: "" }; }
}

/* One row per prompt outcome (and start / resume / finish), anonymous (device
   id only), so we can see where divers stop and why. Insert-only. */
const STEP_OUTCOMES = new Set(["start", "hit", "miss", "pass", "time", "resume", "finish", "next", "show", "try", "hint"]);
export function logDiveStep({ day, mode, step, outcome, first = false }) {
  if (!SUPABASE_ENABLED || !STEP_OUTCOMES.has(outcome)) return;
  const row = { day: day | 0, mode: mode === "daily" || mode === "party" || mode === "endless" || mode === "room" || mode === "shoal" || mode === "angle" ? mode : "random", device_id: deviceId(), step: Math.max(0, Math.min(20, step | 0)), outcome, first_dive: !!first };
  if (row.device_id.length < 8 || row.day < 1) return;
  try {
    fetch(`${SUPABASE_URL}/rest/v1/dive_steps`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row), keepalive: true,
    }).catch(() => {});
  } catch {}
}

/* Lobster Pots: how far a visit got (js/potsteps.js, supabase/pots_steps.sql). */
export function logPotStep({ day, visit, step, n = 0, newcomer = false }) {
  const row = { day, visit, device_id: deviceId(), step, n: Math.max(0, Math.min(100000, n | 0)), newcomer: !!newcomer };
  if (!SUPABASE_ENABLED || row.device_id.length < 8) return;
  try {
    fetch(`${SUPABASE_URL}/rest/v1/pots_steps`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row), keepalive: true,
    }).catch(() => {});
  } catch {}
}

/* ---------- Deep Dive: live rooms ----------
   Everything a room does goes through one database function, dive_room()
   (supabase/dive_rooms.sql). `token` is this browser's private key to its seat. */
export async function diveRoom(what, code, token, p = {}) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/dive_room`, {
      method: "POST", signal: stop.signal,
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_do: what, p_code: code || "", p_token: token, p }),
    });
    if (!res.ok) throw new Error("room " + res.status);
    return await res.json();
  } finally { clearTimeout(t); }
}

/* ---------- Deep Dive: what everyone said ----------
   Each accepted answer is saved anonymously (device id, no name), one per
   device per prompt per day, so rarity can come from real answers. Reading is
   aggregate-only, through the dive_prompt_stats() function. */
export async function logDiveAnswer({ day, mode, pk, ans, disp, tier }) {
  if (!SUPABASE_ENABLED) return false;
  const row = {
    day: day | 0, mode: mode === "daily" || mode === "endless" ? mode : "random",
    pk: String(pk || "").slice(0, 16), ans: String(ans || "").trim().slice(0, 60),
    disp: String(disp || ans || "").trim().slice(0, 60), tier: Math.max(0, Math.min(5, tier | 0)),
    device_id: deviceId(),
  };
  if (!row.pk || !row.ans || !row.disp || row.device_id.length < 8) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/dive_answers`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row), keepalive: true,
    });
    return res.ok;
  } catch { return false; }
}
// { [pk]: { total, top: [[ans, disp, n], …] } } for up to 10 prompts; {} offline.
export async function diveStats(pks) {
  if (!SUPABASE_ENABLED || !Array.isArray(pks) || !pks.length) return {};
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/dive_prompt_stats`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ pks: pks.slice(0, 10).map((k) => String(k).slice(0, 16)) }),
    });
    if (!res.ok) return {};
    const d = await res.json();
    return d && typeof d === "object" ? d : {};
  } catch { return {}; }
}

// Fresh quiz round for the Christmas Quiz: give a topic + year, get back short
// question/answer pairs. Generated once per (year, topic) and cached server-side,
// so the topical rounds (pop culture, news) can be updated each year. Returns an
// array of { q, a }, or null (AI off / offline / refused) so the UI keeps its seed.
export async function quizRound(topic, year, count) {
  const t = String(topic || "").trim();
  if (!t) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/quiz-round`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ topic: t.slice(0, 60), year: year || new Date().getFullYear(), count: count || 8 }),
    });
    if (!res.ok) return null;
    const d = await res.json();
    if (!d || !Array.isArray(d.questions)) return null;
    const out = [];
    for (const it of d.questions) {
      if (!it) continue;
      const q = String(it.q == null ? "" : it.q).trim();
      const a = String(it.a == null ? "" : it.a).trim();
      if (q && a && q.length <= 180 && a.length <= 120) out.push({ q, a });
    }
    return out.length >= 5 ? out : null;
  } catch { return null; }
}

/* ---------- Puzzle leaderboards (Connections / Pips / Chess puzzle) ----------
   One public board table keyed by `game`. No sign-in: anyone can read the top
   runs and post their own, clamped by RLS. Ranked by score desc, then time asc
   (a faster solve wins ties). Returns [] on any error so the UI can shrug it off. */

const PUZZLE_GAMES = ["connections", "pips", "chess-puzzle", "lexicon", "angle", "maths-grid", "shoal", "percentile", "axiom-daily", "emoji-algebra", "locker"];

// Top runs for a game's daily board. scope "today" = just today's puzzle (pass
// `day`); "all" = all daily runs, highest first.
export async function topPuzzleScores({ game, limit = 12, scope = "today", day } = {}) {
  if (!PUZZLE_GAMES.includes(game)) return [];
  try {
    const n = Math.max(1, Math.min(50, limit | 0));
    // Fetch a wide window (already best-first) and keep only ONE best entry per
    // player, so re-posting can never flood the board or push other players off.
    let q = `select=name,score,secs,moves,day,created_at,device_id&game=eq.${game}&mode=eq.daily&order=score.desc,secs.asc,created_at.desc&limit=500`;
    if (scope === "today" && Number.isFinite(+day)) q += `&day=eq.${+day}`;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/puzzle_scores?${q}`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!res.ok) return [];
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];
    const seen = new Set(); const out = [];
    for (const r of rows) {
      const id = String(r.device_id || ("n:" + (r.name || "")));
      if (seen.has(id)) continue;
      seen.add(id); out.push(r);
      if (out.length >= n) break;
    }
    return out;
  } catch { return []; }
}

// Where a score ranks among today's solvers: { pct, total } where pct is the
// share of runs strictly below `score` (so a higher score beats more). Returns
// null offline or with too few runs.
export async function puzzleRankPct({ game, score, day } = {}) {
  if (!PUZZLE_GAMES.includes(game)) return null;
  try {
    const q = `select=score,device_id&game=eq.${game}&mode=eq.daily&day=eq.${+day}&limit=5000`;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/puzzle_scores?${q}`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows)) return null;
    // One best score per player: a game can post again when its score goes up.
    const best = new Map();
    rows.forEach((r, i) => { const k = r.device_id || "row" + i, s = +r.score || 0; if (!best.has(k) || s > best.get(k)) best.set(k, s); });
    const all = [...best.values()];
    if (all.length < 3) return null;
    const below = all.filter((s) => s < score).length;
    return { pct: Math.round((below / all.length) * 100), total: all.length };
  } catch { return null; }
}

// Today's daily rows for one game (moves + score, one per device) — used for
// "how everyone did" charts. [] offline.
export async function puzzleDayRows({ game, day } = {}) {
  if (!PUZZLE_GAMES.includes(game)) return [];
  try {
    const q = `select=moves,score,device_id&game=eq.${game}&mode=eq.daily&day=eq.${+day}&order=created_at.asc&limit=5000`;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/puzzle_scores?${q}`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!res.ok) return [];
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];
    const seen = new Set();
    return rows.filter((r) => { const k = String(r.device_id || ""); if (k && seen.has(k)) return false; seen.add(k); return true; });
  } catch { return []; }
}

// Today's posted answers for a crowd game (Maths Grid / Shoal): one row per
// device (its first post), { picks: "13,49,,7…", device_id }. [] offline.
export async function puzzleDayPicks({ game, day } = {}) {
  if (!PUZZLE_GAMES.includes(game)) return [];
  try {
    const q = `select=picks,device_id&game=eq.${game}&mode=eq.daily&day=eq.${+day}&picks=not.is.null&order=created_at.asc&limit=5000`;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/puzzle_scores?${q}`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!res.ok) return [];
    const rows = await res.json();
    if (!Array.isArray(rows)) return [];
    const seen = new Set();
    return rows.filter((r) => { const k = String(r.device_id || ""); if (!k || seen.has(k)) return false; seen.add(k); return true; });
  } catch { return []; }
}

// How early this device was to today's daily puzzle: its 1-based arrival position
// among today's distinct players (earliest first) and the total so far. Call after
// the player's own run has posted. Returns null offline / on error / if not found.
export async function puzzlePlayPlace({ game, day } = {}) {
  if (!PUZZLE_GAMES.includes(game)) return null;
  try {
    const q = `select=device_id,created_at&game=eq.${game}&mode=eq.daily&day=eq.${+day}&order=created_at.asc&limit=5000`;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/puzzle_scores?${q}`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!Array.isArray(rows) || !rows.length) return null;
    const me = deviceId();
    const seen = new Set(); let mine = 0;
    for (const r of rows) {
      const id = String(r.device_id || "");
      if (seen.has(id)) continue;
      seen.add(id);
      if (id === me && !mine) mine = seen.size;
    }
    return { place: mine, total: seen.size };
  } catch { return null; }
}

// This browser's anonymous device id (the same one every board row carries), so
// shared UIs like the combined daily board can highlight "you".
export const myDeviceId = () => deviceId();

// Everything the combined "Daily Champion" board needs for one puzzle day: that
// day's daily puzzle runs (every puzzle game), today's Deep Dive daily dives and
// today's Lobster Pots Daily Catch. Each list falls back to [] on error, so the
// board always draws with whatever loaded. `day` is the puzzle number (UTC).
export async function dailyComboRows(day) {
  const d = new Date();
  const midnight = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString();
  const get = async (path) => {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: SUPABASE_ANON_KEY } });
      if (!r.ok) return [];
      const j = await r.json();
      return Array.isArray(j) ? j : [];
    } catch { return []; }
  };
  const dk = String(d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate());
  const [puzzles, dives, lobster] = await Promise.all([
    get(`puzzle_scores?select=game,name,score,secs,device_id,created_at&mode=eq.daily&day=eq.${+day}&game=in.(${PUZZLE_GAMES.join(",")})&order=created_at.asc&limit=5000`),
    get(`dive_scores?select=name,depth,device_id,created_at&mode=eq.daily&created_at=gte.${midnight}&order=created_at.asc&limit=5000`),
    // Lobster Pots (the bonus): site_id is this site's device id; older scores only have `player` (an md5 of the game's own private id).
    get(`daily_scores?select=name,score,player,site_id,created_at&date_key=eq.${dk}&order=created_at.asc&limit=5000`),
  ]);
  return { puzzles, dives, lobster };
}

// A run of puzzle days (UTC day numbers, inclusive) for the weekly league, split
// by day: { [day]: { puzzles, dives, lobster } }. Pages through each table so a
// busy week isn't cut off at the server's row cap.
export async function dailyComboRowsRange(fromDay, toDay) {
  const dayStart = (n) => new Date(Date.UTC(2026, 0, 1) + (n - 1) * 86400000);
  const ymd = (dt) => dt.getUTCFullYear() * 10000 + (dt.getUTCMonth() + 1) * 100 + dt.getUTCDate();
  const dayOfIso = (iso) => { const t = Date.parse(iso || ""); return Number.isFinite(t) ? Math.floor((t - Date.UTC(2026, 0, 1)) / 86400000) + 1 : 0; };
  const dayOfKey = (k) => { const n = +k; return n ? Math.round((Date.UTC(Math.floor(n / 10000), Math.floor(n / 100) % 100 - 1, n % 100) - Date.UTC(2026, 0, 1)) / 86400000) + 1 : 0; };
  const getAll = async (path) => {
    const out = [];
    for (let off = 0; off < 20000; off += 1000) {
      let page = [];
      try {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}&limit=1000&offset=${off}`, { headers: { apikey: SUPABASE_ANON_KEY } });
        if (r.ok) { const j = await r.json(); if (Array.isArray(j)) page = j; }
      } catch { /* offline: use what we have */ }
      out.push(...page);
      if (page.length < 1000) break;
    }
    return out;
  };
  const from = dayStart(fromDay).toISOString(), to = dayStart(toDay + 1).toISOString();
  const [puzzles, dives, lobster] = await Promise.all([
    getAll(`puzzle_scores?select=game,name,score,secs,device_id,created_at,day&mode=eq.daily&day=gte.${+fromDay}&day=lte.${+toDay}&game=in.(${PUZZLE_GAMES.join(",")})&order=created_at.asc,id.asc`),
    getAll(`dive_scores?select=name,depth,device_id,created_at&mode=eq.daily&created_at=gte.${from}&created_at=lt.${to}&order=created_at.asc,id.asc`),
    getAll(`daily_scores?select=name,score,player,site_id,created_at,date_key&date_key=gte.${ymd(dayStart(fromDay))}&date_key=lte.${ymd(dayStart(toDay))}&order=created_at.asc`),
  ]);
  const byDay = {};
  for (let n = fromDay; n <= toDay; n++) byDay[n] = { puzzles: [], dives: [], lobster: [] };
  puzzles.forEach((r) => { if (byDay[r.day]) byDay[r.day].puzzles.push(r); });
  dives.forEach((r) => { const n = dayOfIso(r.created_at); if (byDay[n]) byDay[n].dives.push(r); });
  lobster.forEach((r) => { const n = dayOfKey(r.date_key); if (byDay[n]) byDay[n].lobster.push(r); });
  return byDay;
}

// Post a run. Clamps/sanitises so a bad value can't 400 the user. mode "practice"
// is stored but never shown on the (daily-only) boards.
export async function submitPuzzleScore({ game, name, score, secs, moves, day, mode = "daily", picks }) {
  if (!PUZZLE_GAMES.includes(game)) throw new Error("Unknown game.");
  const row = {
    game,
    name: String(name || "Anon").trim().slice(0, 24) || "Anon",
    score: Math.max(0, Math.min(100000, Math.round(+score || 0))),
    secs: Math.max(0, Math.min(86400, Math.round(+secs || 0))),
    moves: Math.max(0, Math.min(100000, Math.round(+moves || 0))),
    day: Math.max(0, Math.min(1000000, Math.round(+day || 0))),
    mode: mode === "practice" ? "practice" : "daily",
    device_id: deviceId(),
  };
  // Crowd games also store the answers given (digits and commas only).
  if (typeof picks === "string" && /^[0-9,]{0,60}$/.test(picks)) row.picks = picks;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/puzzle_scores`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
    keepalive: true, body: JSON.stringify(row),
  });
  if (!res.ok) { let d = {}; try { d = await res.json(); } catch {} throw new Error(d.message || "Couldn't post your score."); }
  return true;
}

/* ---------- Holiday promo: private telemetry + feedback ----------
   INSERT-only tables (no public SELECT), so "who plays" and suggestions are
   readable only by the owner via the Supabase dashboard. All best-effort and
   fire-and-forget: a failure never affects gameplay. */

// Record that someone opened a premium game during the promo. game: "meridian"|"hadal".
export async function logPlay(game) {
  try {
    const uid = session && session.user && session.user.id;
    await fetch(`${SUPABASE_URL}/rest/v1/promo_events`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ game, kind: "open", user_id: uid || null, device_id: deviceId() }),
    });
  } catch {}
  return true;
}

// Submit holiday feedback / a suggestion for the third game. Returns true on
// success, throws with a friendly message otherwise.
export async function submitPromoFeedback({ game, message, wants, rating }) {
  const uid = session && session.user && session.user.id;
  const row = {
    game: ["meridian", "hadal", "trilogy"].includes(game) ? game : "trilogy",
    message: String(message || "").slice(0, 2000),
    wants: String(wants || "").slice(0, 2000),
    rating: rating == null ? null : Math.max(0, Math.min(5, Math.round(+rating))),
    user_id: uid || null,
    device_id: deviceId(),
  };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/promo_feedback`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(row),
  });
  if (!res.ok) { let d = {}; try { d = await res.json(); } catch {} throw new Error(d.message || "Couldn't send — please try again."); }
  return true;
}

/* ---------- free score saving (playersync.js) ----------
   player_sync(): read the account's record, or save a new one on top of `rev`.
   Returns { ok, rev, data }, or null when offline or signed out. */
export async function playerSync(data, rev) {
  if (!isSignedIn()) return null;
  try {
    const res = await apiFetch("/rest/v1/rpc/player_sync", { method: "POST", body: data ? { p_data: data, p_rev: rev | 0 } : {} });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}
// The same save on the way out of a page, sent straight away.
export function playerSyncNow(data, rev) {
  if (!isSignedIn() || (session.expires_at && Date.now() > session.expires_at)) return Promise.resolve(null);
  const body = JSON.stringify({ p_data: data, p_rev: rev | 0 });
  return fetch(`${SUPABASE_URL}/rest/v1/rpc/player_sync`, { method: "POST", headers: authHeaders(session.access_token), keepalive: body.length < 60000, body }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
}

/* ---------- daily reminders (Web Push) ----------
   push_subscribe() checks the endpoint is a real push service and keeps one
   subscription per device; push_unsubscribe() deletes it. Neither can read. */
export async function pushSubscribe({ endpoint, p256dh, auth, hour, tz, device }) {
  if (!SUPABASE_ENABLED || !endpoint || !p256dh || !auth) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/push_subscribe`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth, p_hour: hour | 0, p_tz: String(tz || "").slice(0, 64), p_device: String(device || "").slice(0, 64) }),
    });
    return res.ok && (await res.json()) === true;
  } catch { return false; }
}
export async function pushUnsubscribe(endpoint) {
  if (!SUPABASE_ENABLED || !endpoint) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/push_unsubscribe`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_endpoint: endpoint }), keepalive: true,
    });
    return res.ok;
  } catch { return false; }
}
