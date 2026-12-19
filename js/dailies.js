// dailies.js — ties the SpinDecks daily puzzles together.
//  • DAILIES: today's line-up (one list, used everywhere).
//  • markDailyDone / dailyDone: a per-device "done today" record, so every daily
//    can show what's left and nudge you on to the next one.
//  • renderDailyStrip: the compact cross-link strip shown in each daily's lobby
//    and results ("Today's dailies 3/7 · Next: Pips →").
//  • renderComboBoard: the combined "Daily Champion" leaderboard. Each daily is
//    worth up to 100 points — 10 for playing, plus up to 90 for how close you came
//    to that day's top score — so playing ALL the dailies is how you win.
// Safe offline: the strip works from local state; the board just hides.
import { el, escapeHtml } from "./quizkit.js?v=20261215a";
import { enabled as supaEnabled, dailyComboRows, myDeviceId } from "./supa.js?v=20261215a";

export const DAILIES = [
  { id: "angle", name: "Daily Angle", short: "Angle", href: "/daily-angle/", icon: "📐", blurb: "Guess the angle in six tries." },
  { id: "connections", name: "Maths Connections", short: "Connections", href: "/maths-connections/", icon: "🟪", blurb: "Sort 16 tiles into 4 hidden groups." },
  { id: "pips", name: "Maths Pips", short: "Pips", href: "/maths-pips/", icon: "🎲", blurb: "Place the dominoes so every region's rule holds." },
  { id: "chess-puzzle", name: "Daily Chess Puzzle", short: "Chess", href: "/chess-puzzle/", icon: "♞", blurb: "Find the forced checkmate." },
  { id: "lexicon", name: "Lexicon", short: "Lexicon", href: "/lexicon/", icon: "🔤", blurb: "Guess the five-letter word." },
  { id: "deep-dive", name: "Deep Dive", short: "Deep Dive", href: "/deep-dive/", icon: "🤿", blurb: "Rarer maths answers dive deeper." },
  { id: "lobster-pots", name: "Lobster Pots — Daily Catch", short: "Lobster Pots", href: "/lobster-pots/play/", icon: "🦞", blurb: "One fishing trip a day, same weather for all." },
];
const BY_ID = Object.fromEntries(DAILIES.map((d) => [d.id, d]));

// Puzzle number: days since 2026-01-01 (UTC) — the same `day` the boards use.
export const dayNumber = () => Math.max(1, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1);

const DONE_KEY = "spindeck.dailies";
function readDone() {
  try {
    const raw = JSON.parse(localStorage.getItem(DONE_KEY) || "null");
    if (raw && raw.day === dayNumber() && raw.done && typeof raw.done === "object") return raw;
  } catch {}
  return { day: dayNumber(), done: {} };
}
function writeDone(rec) { try { localStorage.setItem(DONE_KEY, JSON.stringify(rec)); } catch {} }

// Record that today's daily `id` is finished (score optional). Idempotent.
export function markDailyDone(id, score) {
  if (!BY_ID[id]) return;
  const rec = readDone();
  const prev = rec.done[id];
  rec.done[id] = { score: Math.max(+score || 0, (prev && prev.score) || 0) };
  writeDone(rec);
  document.dispatchEvent(new CustomEvent("spindeck:daily-done", { detail: { id } }));
}
// { id: { score } } for the dailies finished today on this device.
export const dailyDone = () => readDone().done;

/* ---------- cross-link strip ---------- */

// Render the strip into `mount`. currentId = the daily this page is showing.
// Re-renders itself when another daily is marked done (e.g. on the results screen).
export function renderDailyStrip(mount, currentId) {
  if (!mount) return;
  const draw = () => {
    const done = dailyDone();
    const n = DAILIES.filter((d) => done[d.id]).length;
    const next = DAILIES.find((d) => d.id !== currentId && !done[d.id]);
    mount.innerHTML = "";
    const strip = el("nav", "dl-strip");
    strip.setAttribute("aria-label", "Today's daily puzzles");
    const head = el("div", "dl-strip-head");
    head.appendChild(el("span", "dl-strip-ttl", `Today's dailies <b>${n}/${DAILIES.length}</b>`));
    const board = el("a", "dl-strip-board", "🏆 Champion board");
    board.href = "/daily/";
    head.appendChild(board);
    strip.appendChild(head);
    const chips = el("div", "dl-chips");
    DAILIES.forEach((d) => {
      const isDone = !!done[d.id];
      const a = el("a", "dl-chip" + (isDone ? " done" : "") + (d.id === currentId ? " current" : ""));
      a.href = d.href;
      a.title = d.name + (isDone ? " — done today" : "");
      a.innerHTML = `<span class="dl-chip-ico" aria-hidden="true">${d.icon}</span><span class="dl-chip-name">${escapeHtml(d.short)}</span>${isDone ? '<span class="dl-chip-tick" aria-label="done">✓</span>' : ""}`;
      if (d.id === currentId) a.setAttribute("aria-current", "page");
      chips.appendChild(a);
    });
    strip.appendChild(chips);
    if (done[currentId] && next) {
      const go = el("a", "btn primary dl-next", `Next daily: ${next.icon} ${escapeHtml(next.short)} →`);
      go.href = next.href;
      strip.appendChild(go);
    } else if (done[currentId] && !next) {
      strip.appendChild(el("p", "dl-alldone", "🎉 All of today's dailies done — see where you rank on the champion board."));
    }
    mount.appendChild(strip);
  };
  draw();
  if (!mount._dlListen) {
    mount._dlListen = true;
    document.addEventListener("spindeck:daily-done", () => { if (mount.isConnected) draw(); });
  }
}

/* ---------- combined "Daily Champion" board ---------- */

// Collapse raw rows into one best score per player per game, then normalise each
// game so its top scorer gets 100 and anyone who played gets at least 10.
export function computeCombo({ puzzles = [], dives = [], lobster = [] } = {}) {
  const per = {};   // game -> Map(key -> { score, name, at })
  const names = {}; // key -> { name, at } (most recent name wins)
  const add = (game, devId, name, score, at, rawKey) => {
    const key = rawKey || (devId ? "d:" + devId : "n:" + String(name || "").trim().toLowerCase());
    if (!per[game]) per[game] = new Map();
    const m = per[game];
    const cur = m.get(key);
    const s = Math.max(0, +score || 0);
    if (!cur || s > cur.score) m.set(key, { score: s });
    const t = Date.parse(at || "") || 0;
    if (!names[key] || t >= names[key].at) names[key] = { name: String(name || "Anon"), at: t };
  };
  puzzles.forEach((r) => { if (BY_ID[r.game]) add(r.game, r.device_id, r.name, r.score, r.created_at); });
  dives.forEach((r) => add("deep-dive", r.device_id, r.name, r.depth, r.created_at));
  // Lobster Pots rows carry a public `player` tag (md5 of the game's own device id).
  lobster.forEach((r) => add("lobster-pots", null, r.name, r.score, r.created_at, r.player ? "p:" + r.player : ""));

  // Lobster Pots runs in its own app, which may carry a different device id: fold a
  // Lobster-only player into a web player with exactly the same name.
  const lob = per["lobster-pots"];
  if (lob) {
    const webKeys = new Set();
    Object.entries(per).forEach(([g, m]) => { if (g !== "lobster-pots") m.forEach((_, k) => webKeys.add(k)); });
    const byName = {};
    webKeys.forEach((k) => { const nm = (names[k] && names[k].name || "").trim().toLowerCase(); if (nm) byName[nm] = byName[nm] || k; });
    [...lob.entries()].forEach(([k, v]) => {
      if (webKeys.has(k)) return;
      const nm = (names[k] && names[k].name || "").trim().toLowerCase();
      const target = nm && byName[nm];
      if (target && target !== k) {
        lob.delete(k);
        const cur = lob.get(target);
        if (!cur || v.score > cur.score) lob.set(target, v);
      }
    });
  }

  const players = new Map();
  Object.entries(per).forEach(([game, m]) => {
    let top = 0; m.forEach((v) => { if (v.score > top) top = v.score; });
    m.forEach((v, key) => {
      const pts = Math.round(10 + 90 * (top > 0 ? v.score / top : 0));
      if (!players.has(key)) players.set(key, { key, name: (names[key] && names[key].name) || "Anon", total: 0, games: {}, played: 0 });
      const p = players.get(key);
      p.games[game] = pts; p.total += pts; p.played += 1;
    });
  });
  return [...players.values()].sort((a, b) => b.total - a.total || b.played - a.played || a.name.localeCompare(b.name));
}

// Render the combined board into `mount`. Resolves with { rows, me } (me = this
// device's entry or null) so pages can sync "done" ticks from the server too.
export async function renderComboBoard(mount, { limit = 50, title = "🏆 Daily Champion — today" } = {}) {
  if (!mount) return { rows: [], me: null };
  if (!supaEnabled) { mount.hidden = true; return { rows: [], me: null }; }
  mount.hidden = false;
  mount.innerHTML = "";
  const box = el("div", "lb dl-combo");
  box.appendChild(el("p", "lb-ttl", title));
  box.appendChild(el("p", "muted dl-combo-sub", `Every daily is worth up to 100 points: 10 for playing, plus up to 90 for how close you got to the day's best. Play all ${DAILIES.length} to win.`));
  const summary = el("p", "dl-combo-me"); summary.hidden = true;
  const list = el("div", "lb-list dl-combo-list");
  list.appendChild(el("p", "muted lb-empty", "Loading…"));
  box.append(summary, list);
  mount.appendChild(box);

  const rows = computeCombo(await dailyComboRows(dayNumber()));
  const meKey = "d:" + myDeviceId();
  const meIdx = rows.findIndex((r) => r.key === meKey);
  const me = meIdx >= 0 ? rows[meIdx] : null;
  list.innerHTML = "";
  if (!rows.length) { list.appendChild(el("p", "muted lb-empty", "No daily scores yet today — be the first on the board!")); return { rows, me }; }
  if (me) {
    summary.hidden = false;
    const left = DAILIES.length - me.played;
    summary.innerHTML = `You're <b>#${meIdx + 1}</b> of ${rows.length} with <b>${me.total}</b> pts from ${me.played} daily${me.played === 1 ? "" : "s"}${left > 0 ? ` — ${left} more to play today.` : " — all done!"}`;
  }
  rows.slice(0, limit).forEach((r, i) => {
    const row = el("div", "lb-row dl-combo-row" + (r.key === meKey ? " me" : ""));
    const dots = DAILIES.map((d) => {
      const pts = r.games[d.id];
      return `<span class="dl-dot${pts != null ? " on" : ""}" title="${escapeHtml(d.short)}${pts != null ? ": " + pts + " pts" : ": not played"}">${d.icon}</span>`;
    }).join("");
    row.innerHTML = `<span class="lb-rank">${i + 1}.</span><span class="lb-name">${escapeHtml(r.name)}</span><span class="dl-dots">${dots}</span><span class="lb-score">${r.total}</span>`;
    list.appendChild(row);
  });
  return { rows, me };
}

// Ask the server which of today's dailies this device has played and fold them
// into the local "done" record (catches Lobster Pots, which posts from its own app).
export function syncDoneFromBoard(me) {
  if (!me) return;
  Object.keys(me.games || {}).forEach((id) => { if (!dailyDone()[id]) markDailyDone(id, 0); });
}
