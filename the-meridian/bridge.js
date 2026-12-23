// bridge.js — connects The Meridian (/the-meridian/play/) to SpinDecks accounts.
// The game defines window.HR_HOST before its own scripts run; this fills it in:
// who's signed in, whether they're premium (and the site owner), and how many AI
// chats they have left today. AI chat goes through the highroller-chat Edge Function,
// which holds the Anthropic key. The Meridian is a Premium feature: anyone who isn't
<<<<<<< HEAD
// a premium subscriber (or the site owner) is sent to the home page.
import * as supa from "/js/supa.js?v=20261217m";
=======
// a premium subscriber (or the site owner) is sent to The Meridian's own page, which says so.
import * as supa from "/js/supa.js?v=20261217l";
>>>>>>> origin/main

const H = window.HR_HOST;
const OK_KEY = "spindeck.hr.ok"; // last confirmed premium check, for playing offline
const home = () => location.replace("/the-meridian/?from=play"); // its page says what you need to get in

H.token = () => supa.getAccessToken();
H.ready = (async () => {
  const tok = await supa.getAccessToken().catch(() => null);
  if (!tok) return home();
  let s = null;
  try {
    const res = await fetch(H.chatUrl, { method: "POST", headers: { Authorization: "Bearer " + tok, apikey: H.anon, "Content-Type": "application/json" }, body: JSON.stringify({ kind: "status" }) });
    if (res.ok) s = await res.json();
    else if (res.status === 401) return home();
  } catch {
    // offline: let a recently confirmed premium player (or owner) keep playing (without AI chat)
    try { const c = JSON.parse(localStorage.getItem(OK_KEY) || "null"); if (c && (c.premium || c.owner) && Date.now() - c.at < 7 * 864e5) s = { premium: !!c.premium, owner: !!c.owner, left: 0, cap: c.cap, chat: false, offline: true }; } catch {}
  }
  if (!s || !(s.premium || s.owner)) return home();
  try { supa.logPlay && supa.logPlay("meridian"); } catch {}
  Object.assign(H, { pending: false, premium: (s.premium || s.owner) && s.chat !== false && !s.offline, owner: !!s.owner, left: s.left, cap: s.cap });
  // the owner's account may load a draft of what comes after the last door; it's kept on the server, and nobody else is handed it
  if (H.owner) H.doorReady = (async () => {
    const K = "spindeck.hr.door";
    try {
      const r = await fetch(H.chatUrl.replace("highroller-chat", "owner-notes"), { method: "POST", headers: { Authorization: "Bearer " + tok, apikey: H.anon, "Content-Type": "application/json" }, body: JSON.stringify({ key: "door" }) });
      if (r.ok) { H.door = (await r.json()).body; localStorage.setItem(K, JSON.stringify(H.door)); return; }
    } catch {}
    try { H.door = JSON.parse(localStorage.getItem(K) || "null"); } catch {}
  })();
  if (!s.offline) try { localStorage.setItem(OK_KEY, JSON.stringify({ at: Date.now(), premium: !!s.premium, owner: !!s.owner, cap: s.cap })); } catch {}
  // the owner's personal story layer switches on once we know it's them
  if (H.owner && typeof Me !== "undefined" && Me.apply) Me.apply();
})();
