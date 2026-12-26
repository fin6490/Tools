// lobstersave.js — free score saving for Lobster Pots, on the page around the game.
//
// The game has its own save. Each time it changes, the game hands over the part that
// should follow a player (its scripts/core/shared_save.gd) and this joins it into the
// site's copy, "spindeck.lobster" = { tag, cleared, save }. From there it goes to the
// account like everything else: here while you play, or with the next page you open
// (playersync.js). Opening the game, or its menu, takes the copy back in.
//
// `tag` says whose copy it is. Signing in as somebody else on a shared computer gives
// it a new one with `cleared` set, and then the game swaps saves instead of joining.
import { getSession, isSignedIn, playerSync, playerSyncNow } from "./supa.js?v=20261227a";
import { SUPABASE_ENABLED } from "./supa-config.js?v=20261227a";
import { mergeLobster, stable } from "./playermerge.js?v=20261227a";

const KEY = "spindeck.lobster", ASIDE = "spindeck.lobster.aside", META = "spindeck.sync";
const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" ? v : null; } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const newTag = () => Math.random().toString(36).slice(2, 10);
// Signed in, and this browser already holds that account's record. (The first sync
// after signing in belongs to the page you signed in on: it may have a question.)
const me = () => { const s = getSession(), id = isSignedIn() && s.user ? String(s.user.id || "") : "", m = read(META); return id && m && m.user === id ? id : ""; };

function join(ours, answer) {
  let o; try { o = JSON.parse(ours); } catch { return ""; }
  if (!o || !o.save) return "";
  const l = read(KEY) || {};
  if (l.cleared && l.tag !== o.tag) {
    if (!answer) return "";                                   // not theirs to add to
    if (!o.tag && !read(ASIDE)) put(ASIDE, o.save);           // from before there were copies
    return JSON.stringify({ tag: l.tag, save: l.save || { v: 1 }, fresh: true });
  }
  if (!answer && !o.tag) return "";
  const save = mergeLobster(o.save, l.save), tag = l.tag || o.tag || newTag();
  if (stable(save) !== stable(l.save) || tag !== l.tag) { put(KEY, { ...l, tag, save }); soon(); }
  return answer ? JSON.stringify({ tag, save }) : "";
}

let doc = null, rev = 0, running = false, timer = 0, at = 0;
const local = () => (read(KEY) || {}).save;
const dirty = () => { const l = local(); return !!l && (!doc || stable(mergeLobster(l, doc.lobster)) !== stable(doc.lobster)); };
const soon = () => { if (!timer) timer = setTimeout(() => { timer = 0; if (dirty()) sync(); }, 8000); };
const tellGame = () => { try { const w = document.querySelector("iframe").contentWindow; if (w.lpNews) w.lpNews(); } catch {} };
// If nobody else has saved since this browser was last up to date, it still is.
const moved = (from, to) => { const m = read(META); if (m && m.rev === from) put(META, { ...m, rev: to }); };

async function sync() {
  const who = me();
  if (!who || running) return;
  running = true;
  try {
    for (let i = 0; i < 4; i++) {
      const r = await playerSync();
      if (!r || !r.data || me() !== who) return;
      doc = r.data; rev = r.rev; at = Date.now();
      const l = read(KEY) || {}, out = mergeLobster(l.save, doc.lobster);
      if (out && stable(out) !== stable(l.save)) { put(KEY, { ...l, tag: l.tag || newTag(), save: out }); tellGame(); }
      if (!out || stable(out) === stable(doc.lobster)) return;
      const next = { ...doc, lobster: out }, w = await playerSync(next, rev);
      if (!w) return;
      if (w.ok) { moved(rev, w.rev); doc = next; rev = w.rev; return; }
    }
  } finally { running = false; if (dirty() && doc) soon(); }
}
// On the way out, straight away. If another device saved first this is refused, and
// the next page to open here joins the two.
function leaving() {
  if (running || !doc || !me() || !dirty()) return;
  const next = { ...doc, lobster: mergeLobster(local(), doc.lobster) }, from = rev;
  playerSyncNow(next, from).then((w) => { if (w && w.ok) { moved(from, w.rev); if (rev === from) { doc = next; rev = w.rev; } } });
}

window.lobsterSave = {
  take: (s) => join(s, true),
  keep: (s) => { join(s, false); },
  canSignIn: () => SUPABASE_ENABLED && !isSignedIn(),
};
tellGame();                                                   // if the game got here first
window.addEventListener("pagehide", leaving);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") leaving();
  else if (Date.now() - at > 60000) sync();                   // back after playing elsewhere
});
sync();
