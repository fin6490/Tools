// diveroom.js — live rooms: Deep Dive for 2 to 8 players, each on their own
// phone. One person makes a room and the rest join with its four-letter code, a
// link or a QR code. Everyone gets the same question at the same time and the
// answers come up together: the scoring, the questions and most of the screens
// are Pass the phone's (js/partydive.js).
// The room lives in the database (supabase/dive_rooms.sql): each phone asks how
// it's doing every second or two and draws what comes back, so a phone that
// drops out can come straight back in. The host is whoever joined first and is
// still there. The names and answers are deleted within a day.
//
// The host picks the questions. Party ones are just for fun. Or everyone plays
// today's daily dive together: it's scored as it is alone (a chain bonus, nothing
// shared), and each player's dive counts as their own daily, on the leaderboard
// and all, if they haven't had today's and were there from the first question.
import { US } from "./locale.js?v=20261226n";
import { el, escapeHtml } from "./quizkit.js?v=20261226n";
import { DIVE_CORE } from "./deepdive.js?v=20261226n";
import { PARTY, startParty } from "./partydive.js?v=20261226n";
import { diveRoom, diveStats, logDiveStep } from "./supa.js?v=20261226n";
import { SUPABASE_ENABLED } from "./supa-config.js?v=20261226n";
import { dayNumber } from "./dailies.js?v=20261226n";
import { qrSvg } from "./qr.js?v=20261226n";
import { siteName, isAutoName } from "./myname.js?v=20261226n";
import { ico } from "./art.js?v=20261226n";
import { track } from "./track.js?v=20261226n";

const { whenLists, listsFor, pkOf, TIERS, canonAnswer, chainMult, N_PROMPTS } = DIVE_CORE;
const { load, store, LENGTHS, FIRST_PALS, PAL_IDS, ALL_Q, reduced, xmasSeason, comingUp, pickQuestions, gainsOf, keyOf, fmtM,
  makeBtn: btn, palImg: pal, makeScreen, makeSea, judgeAnswer, answerRow, rarerOnes, winnersOf, podium, modeTabs } = PARTY;
const MAX = 8, SECS = 30, SPARE = 2000; // the room allows 32 seconds a question, so a slow phone still makes it
const BACK_MS = 3 * 3600e3, IDLE_MS = 20 * 60e3;
const PAGE = US ? "math-krillion" : "deep-dive";
const linkTo = (code) => `https://spindecks.app/${PAGE}/?room=${code}`;
const cleanCode = (s) => String(s || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
const newToken = () => { const b = new Uint8Array(16); crypto.getRandomValues(b); return [...b].map((x) => x.toString(16).padStart(2, "0")).join(""); };
const list = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
const SORRY = {
  none: "No room with that code. Check the letters and try again.",
  full: `That room is full: ${MAX} players is the most it holds.`,
  gone: "You're not in that room any more.",
  busy: "Too many rooms are being made right now. Try again in a minute.",
  name: "Add your name first.",
};

export function startRoom(panel, { fx, sound, from = "", onExit, daily = null, code = "", together = null }) {
  const S = load(), me = S.room = { token: "", name: "", pal: "", code: "", at: 0, ...(S.room || {}) };
  if (!/^[a-f0-9]{32}$/.test(me.token)) me.token = newToken();
  if (!me.name.trim() && !isAutoName(siteName())) me.name = siteName().slice(0, 16);
  if (!PAL_IDS.includes(me.pal)) me.pal = FIRST_PALS[Math.floor(Math.random() * FIRST_PALS.length)];
  store(S);
  let room = "", st = null, ui = null, key = "", sent = null, timers = [], pollT = null, fails = 0, changed = 0, alive = true, lock = null, logged = "", D = null;
  const prompts = new Map(), stats = {};
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const screen = (cls) => { clear(); return makeScreen(panel, "pr " + cls); };
  // The page's address carries the code, so a refresh comes straight back in.
  const address = (c) => { try { history.replaceState(null, "", location.pathname + (c ? `?room=${c}` : "")); } catch {} };
  track("room_open", { from, link: code ? 1 : 0 });

  /* ---------- talking to the room ---------- */
  async function call(what, p = {}) {
    const at = room, s = await diveRoom(what, at, me.token, p);
    if (alive && s && at === room) take(s); // unless they've left it since
    return s;
  }
  function take(s) {
    fails = 0; banner("");
    if (s.err) {
      if (room && (s.err === "none" || s.err === "gone")) { const was = st; quit(); home(was ? (s.err === "gone" ? "You've been taken out of that room." : "That room has closed.") : SORRY[s.err], s.err === "none" ? "" : code); }
      return;
    }
    if (s.left === true || (st && s.v < st.v)) return;
    const at = performance.now();
    if (s.same) { if (st) { const moved = st.host !== s.host; Object.assign(st, { left: s.left, host: s.host, at }); if (moved && ui && ui.update) ui.update(); } return; }
    const n = st ? st.players.length : 0;
    st = { ...s, at }; changed = Date.now();
    if (st.phase === "lobby" && n && st.players.length > n) fx(sound.tick);
    if (st.day && st.phase !== "lobby" && (!D || D.id !== gameId())) openDay(); else render();
  }
  function poll(now) {
    clearTimeout(pollT);
    if (!alive || !room) return;
    const gap = !st || st.phase === "lobby" ? 1500 : st.phase === "ask" ? (answered() ? 900 : 1700) : st.phase === "show" ? 1300 : 2500;
    pollT = setTimeout(async () => {
      if (!alive || !room) return;
      if (document.hidden) { poll(); return; } // not looking: the others needn't wait
      if (Date.now() - changed > IDLE_MS && st && (st.phase === "lobby" || st.phase === "over")) { banner("Still there?", "I'm here", () => { changed = Date.now(); poll(true); }); return; }
      const v = st ? { v: st.v } : {};
      try { await call("poll", v); } catch { if (++fails >= 3) banner("Lost the connection. Trying again…"); }
      poll();
    }, now ? 0 : gap);
  }
  const onShow = () => { if (alive && room && !document.hidden) { poll(true); wake(); } };
  document.addEventListener("visibilitychange", onShow);
  // Keep the screen on while everyone's thinking.
  async function wake() { try { if (navigator.wakeLock && room && !document.hidden) lock = await navigator.wakeLock.request("screen"); } catch {} }
  function enter(s) {
    me.code = s.code; me.at = Date.now(); store(S); address(s.code);
    changed = Date.now(); poll(); wake();
  }
  function quit() {
    room = ""; st = null; ui = null; key = ""; sent = null; clearTimeout(pollT); clear();
    me.code = ""; store(S); address("");
    try { if (lock) lock.release(); } catch {} lock = null;
  }
  function stop() { alive = false; clear(); clearTimeout(pollT); document.removeEventListener("visibilitychange", onShow); try { if (lock) lock.release(); } catch {} }
  const out = () => { stop(); address(""); onExit(); };
  function leave() {
    if (st && (st.phase === "ask" || st.phase === "show") && !confirm("Leave this game?")) return;
    diveRoom("leave", room, me.token).catch(() => {});
    fx(sound.beep); quit(); home();
  }
  function banner(text, label, go) {
    let b = panel.querySelector(".pr-banner");
    if (!text) { if (b) b.remove(); return; }
    if (b) b.remove();
    b = el("p", "pr-banner", escapeHtml(text)); b.setAttribute("role", "status");
    if (label) b.appendChild(btn("ghost", label, () => { b.remove(); go(); }));
    panel.prepend(b);
  }

  /* ---------- reading the room ---------- */
  const answered = () => !!(st && (st.mine || (sent && sent.game === st.game && sent.qi === st.qi)));
  const isHost = () => st.host === st.me;
  const person = (n) => st.players.find((p) => p.n === n);
  const nameNow = (n) => { const p = person(n); return p ? p.name : "the host"; };
  const roster = (all) => st.players.filter((p) => all || !p.gone).map((p) => ({ id: p.n, n: p.name, pal: PAL_IDS.includes(p.pal) ? p.pal : FIRST_PALS[0] }));
  const mark = (s, ps) => { ps.forEach((p, i) => { if (p.id === st.me) s.box.children[i].classList.add("is-me"); }); return s; };
  const you = (p) => (p.id === st.me ? { ...p, n: p.n + " (you)" } : p);
  // Each finished question's answers, one per player in `ps`.
  function rounds(ps) {
    const by = {};
    st.hist.forEach(([q, n, raw, tier, k, s, ov]) => { (by[q] = by[q] || {})[n] = { raw, tier, key: k, st: s, ov }; });
    const done = st.phase === "show" || st.phase === "over" ? st.qi + 1 : st.qi;
    return Array.from({ length: done }, (_, q) => {
      const r = ps.map((p) => ({ raw: "", tier: -1, key: "", st: "pass", ov: false, ...((by[q] || {})[p.id] || {}) })), low = {};
      // Two phones can rate one answer differently while its crowd score loads: use the lower.
      r.forEach((a) => { if (a.tier >= 0) low[a.key] = Math.min(low[a.key] ?? 9, a.tier); });
      r.forEach((a) => { if (a.tier >= 0) a.tier = low[a.key]; });
      return r;
    });
  }
  function promptOf(text) {
    const own = st.day && D.g ? D.g.prompts.find((p) => p.text === text) : null;
    if (own) { own.kind = own.noCrowd ? "D" : "N"; return own; }
    if (!prompts.has(text)) {
      const q = ALL_Q.get(text);
      // A question this phone's copy of the site doesn't have yet goes to the answer checker.
      const p = q ? q.make() : { text, tiers: ["", "", "", "", "", ""], top: [], score: () => -1, match: () => ({ tier: -1, word: "" }) };
      p.pk = pkOf(text); p.kind = q ? q.kind : ""; prompts.set(text, p); listsFor([p]);
      if (p.kind === "N" && SUPABASE_ENABLED) diveStats([p.pk]).then((s) => { if (s) Object.assign(stats, s); }).catch(() => {});
      S.seen = S.seen.filter((t) => t !== text).concat(text).slice(-160); store(S);
    }
    return prompts.get(text);
  }
  const statsNow = () => (st.day && D.g ? D.g.stats : stats);
  // Metres for each finished question, player by player.
  function wonIn(rs) {
    if (!st.day) return rs.map(gainsOf);
    const chain = [];
    return rs.map((r) => r.map((a, i) => {
      if (a.tier < 0) { chain[i] = 0; return { t: -1, m: 0, k: 0 }; }
      const mult = chainMult(chain[i] = (chain[i] || 0) + 1);
      return { t: a.tier, m: Math.round(TIERS[a.tier].pts * 10 * mult), k: 1, mult, same: r.some((b, j) => j !== i && b.tier >= 0 && b.key === a.key) };
    }));
  }
  const deepest = () => st.nq * (st.day ? 1.4 : 1); // thousands of metres; a full chain goes further
  const sum = (won, np) => Array.from({ length: np }, (_, i) => won.reduce((t, r) => t + r[i].m, 0));

  /* ---------- today's dive, together ---------- */
  // D is this phone's side of it: `counts` when it's going to be this player's own
  // daily, else `why` not. me.day remembers that through a refresh.
  const gameId = () => `${st.code}.${st.game}.${st.day}`;
  async function openDay() {
    const d = D = { id: gameId(), g: null, counts: false, why: "", as: {}, logged: 0, base: 0, ready: false, first: st.phase === "ask" && st.qi === 0, over: false }, back = me.day === d.id;
    try { d.g = together ? await together.open(back) : null; } catch {}
    if (!alive || !st || D !== d) return;
    d.ready = true;
    if (!d.g || together.day() !== st.day || !st.qs.every((t, i) => d.g.prompts[i] && d.g.prompts[i].text === t)) { d.g = null; d.why = "other"; }
    else if (together.done()) d.why = back ? "posted" : "done";
    else if (!d.first && !back) d.why = "late";
    else { d.counts = true; d.base = d.g.had.length; d.logged = back ? Math.max(d.base, st.phase === "ask" ? st.qi : st.qi + 1) : d.base; me.day = d.id; store(S); if (!back && !d.base) together.start(d.g); }
    render();
  }
  // Bring this player's own dive up to date with the room's finished questions.
  function syncDay(openAt = 0) {
    if (!D || !D.counts || D.over) return;
    const ps = roster(true), i = ps.findIndex((p) => p.id === st.me), rs = rounds(ps), won = wonIn(rs), g = D.g;
    let chain = 0; g.chain = g.bestChain = 0;
    g.results = rs.map((r, q) => {
      const a = r[i], w = won[q][i], p = g.prompts[q];
      chain = a.tier >= 0 ? chain + 1 : 0; g.chain = chain; g.bestChain = Math.max(g.bestChain, chain);
      return a.tier >= 0 ? { answer: a.raw, tier: a.tier, gain: w.m, mult: w.mult, prompt: p.text, reveal: p.reveal, canon: canonAnswer(p, D.as[q] || a.raw) }
        : { answer: a.raw || null, tier: -1, gain: 0, prompt: p.text, why: a.raw ? "wrong" : "pass" };
    });
    g.i = g.results.length; g.depth = g.results.reduce((t, r) => t + r.gain, 0);
    if (g.i >= D.base) together.keep(g, openAt);
    for (; D.logged < g.i; D.logged++) {
      if (st.phase === "show" && D.logged === st.qi && rs[D.logged][i].st === "wait") break; // still being checked
      together.step(g, D.logged);
    }
  }
  // The dive's over: up on the board, and in the streak, there and then.
  function finishDay() {
    if (!D || !D.counts || D.over) return;
    syncDay(); D.over = true;
    if (together.day() !== st.day || D.g.results.length !== N_PROMPTS || !st.qs.every((t, i) => t === D.g.prompts[i].text)) { D.counts = false; D.why = "other"; return; }
    together.finish(D.g, me.name.trim());
  }
  const WHY = { done: "You'd already had today's dive, so this one's just for fun.", late: "You joined part-way, so this one's just for fun.", other: "This one's just for fun: it won't go on the leaderboard." };

  function render() {
    if (st.day && st.phase !== "lobby" && !(D && D.ready)) return; // openDay() draws it
    // Answered this one already, in a dive they'd started alone: that answer stands.
    if (st.phase === "ask" && D && st.day && D.counts && !answered() && D.g.had[st.qi]) {
      const h = D.g.had[st.qi], p = D.g.prompts[st.qi], raw = String(h.answer || "").slice(0, 60);
      sent = { game: st.game, qi: st.qi, raw, early: true };
      if (h.canon) D.as[st.qi] = h.canon.disp;
      send(sent, { raw, tier: h.tier, key: raw ? keyOf(p, raw) : "", st: h.tier >= 0 ? "ok" : raw ? "no" : "pass" });
    }
    const k = st.phase === "ask" ? `ask${st.game}.${st.qi}.${answered() ? 1 : 0}` : st.phase === "show" ? `show${st.game}.${st.qi}` : st.phase + st.game;
    if (k === key && ui) { if (ui.update) ui.update(); return; }
    key = k; ui = null;
    ui = st.phase === "lobby" ? lobby() : st.phase === "ask" ? (answered() ? waiting() : asking()) : st.phase === "show" ? reveal() : final();
  }

  /* ---------- make a room or join one ---------- */
  function onePhone() { stop(); address(""); startParty(panel, { fx, sound, from, onExit, daily, together }); }
  function home(msg = "", want = "", joining = false) {
    want = cleanCode(want);
    const w = screen("pr-home");
    const seaAt = el("div", "pp-seamount"); w.appendChild(seaAt);
    const drawSea = () => { seaAt.innerHTML = ""; const s = makeSea([{ n: me.name.trim(), pal: me.pal }], 0, "is-top"); s.set(0, 0); seaAt.appendChild(s.box); };
    w.appendChild(el("h2", "dojo-title pp-ttl", want || joining ? "Join your friends" : "Play with friends"));
    if (!want && !joining) w.appendChild(modeTabs("room", () => { fx(sound.tick); onePhone(); }));
    w.appendChild(el("p", "dojo-lede pp-lede", "Everyone answers at once. The rarer your answer, the deeper you sink."));
    const note = el("p", "dojo-warn pr-msg", escapeHtml(msg)); note.setAttribute("role", "status"); note.hidden = !msg; w.appendChild(note);
    const say = (t) => { note.textContent = t; note.hidden = !t; };
    const row = el("div", "pp-row pr-me");
    const pb = btn("ghost pp-palbtn", pal(me), () => { me.pal = PAL_IDS[(PAL_IDS.indexOf(me.pal) + 1) % PAL_IDS.length]; me.own = 1; store(S); pb.innerHTML = pal(me); drawSea(); });
    pb.setAttribute("aria-label", "Change your sea creature"); pb.title = "Tap to change";
    const inp = el("input", "dojo-input pp-name"); inp.maxLength = 16; inp.value = me.name; inp.placeholder = "Your name"; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("aria-label", "Your name"); inp.setAttribute("autocapitalize", "words"); inp.enterKeyHint = "go";
    inp.addEventListener("input", () => { me.name = inp.value; }); inp.addEventListener("change", () => { store(S); drawSea(); });
    row.append(pb, inp); w.appendChild(row);

    let busy = false;
    async function go(what, c, b) {
      if (busy) return;
      if (!me.name.trim()) { say(SORRY.name); inp.focus(); return; }
      if (what === "join" && c.length < 4) { say("The code is four letters."); return; }
      busy = true; b.disabled = true; say(""); fx(sound.beep); store(S);
      let s = null;
      try { s = await diveRoom(what, c, me.token, { name: me.name.trim(), pal: me.pal }); } catch {}
      if (!alive) return;
      busy = false; b.disabled = false;
      if (!s || s.err) { say(s ? SORRY[s.err] || "That didn't work. Try again." : "Couldn't connect. Check your connection and try again."); return; }
      // Somebody's already that creature, and you didn't pick it: be another one.
      if (!me.own && s.players.some((x) => x.n !== s.me && !x.gone && x.pal === me.pal)) {
        me.pal = [...FIRST_PALS, ...PAL_IDS].find((id) => !s.players.some((x) => !x.gone && x.pal === id)) || me.pal; store(S);
        try { const t = await diveRoom("join", s.code, me.token, { name: me.name.trim(), pal: me.pal }); if (!t.err) s = t; } catch {}
        if (!alive) return;
      }
      track(what === "create" ? "room_make" : "room_join", { from });
      room = s.code; take(s); enter(s);
    }
    if (want) {
      const jb = btn("primary pp-big", `Join room ${want} ▸`, () => go("join", want, jb)); w.appendChild(jb);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); go("join", want, jb); } });
      w.appendChild(btn("ghost pp-out", "Use a different code", () => { address(""); home("", "", true); }));
    } else {
      const mb = btn((joining ? "ghost pp-out" : "primary pp-big"), joining ? "Make a room instead" : "Make a room ▸", () => go("create", "", mb));
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); if (joining) f.querySelector("input").focus(); else inp.blur(); } });
      const f = el("form", "pr-join"), ci = el("input", "dojo-input pr-codein"), jb = el("button", "btn " + (joining ? "primary" : "ghost"), joining ? "Join ▸" : "Join"); jb.type = "submit";
      ci.maxLength = 4; ci.placeholder = "Code"; ci.autocomplete = "off"; ci.spellcheck = false; ci.setAttribute("autocapitalize", "characters"); ci.setAttribute("aria-label", "Room code"); ci.enterKeyHint = "go";
      ci.addEventListener("input", () => { const c = cleanCode(ci.value); if (c !== ci.value) ci.value = c; });
      f.append(el("span", "dojo-lbl", joining ? "The code" : "Got a code?"), ci, jb); f.addEventListener("submit", (e) => { e.preventDefault(); go("join", cleanCode(ci.value), jb); });
      if (joining) w.append(f, mb); else w.append(mb, f);
      // Still in a room from earlier? Offer the way back.
      if (me.code && Date.now() - me.at < BACK_MS) {
        const c = me.code;
        diveRoom("poll", c, me.token).then((s) => {
          if (!alive || room || !w.isConnected || !s || s.err) return;
          const b = btn("primary pp-resume", `Back to room ${c} ▸`, () => { fx(sound.beep); room = c; take(s); enter(s); });
          row.before(b); mb.classList.replace("primary", "ghost");
        }).catch(() => {});
      }
    }
    w.appendChild(btn("ghost pp-out pr-back", "Back", out));
    drawSea();
    if (want && !me.name) inp.focus({ preventScroll: true });
  }

  /* ---------- waiting to start ---------- */
  const canDay = () => !!together && !together.done();
  async function start(b, today = canDay() && S.pick !== "party") {
    if (b.disabled) return; b.disabled = true; fx(sound.beep);
    const xmas = xmasSeason() && S.noXmas !== true;
    try {
      const g = today ? await together.open() : null;
      const s = await call("start", g ? { qs: g.prompts.map((p) => p.text), day: together.day() } : { qs: pickQuestions(S.len, xmas, S.seen, await comingUp()).map((q) => q.text) });
      if (s && s.err === "few") banner("You need at least two players.");
    } catch { banner("Couldn't start. Check your connection and try again."); }
    b.disabled = false;
  }
  // The host's choices: today's dive or party questions; how many of those, and
  // Christmas ones in December.
  function options(w) {
    const box = el("div", "pr-opts"), seg = el("div", "seg-toggle pp-len");
    if (canDay()) {
      const two = el("div", "seg-toggle pr-pick"), say = el("p", "pr-pickline", "Seven questions. Everyone's dive goes on today's leaderboard.");
      const show = () => { const day = S.pick !== "party"; [...two.children].forEach((c, i) => { c.classList.toggle("is-active", (i === 0) === day); c.setAttribute("aria-pressed", String((i === 0) === day)); }); box.classList.toggle("is-day", day); say.hidden = !day; };
      [["day", "Today's dive"], ["party", "Party questions"]].forEach(([id, label]) => { const b = el("button", "seg", label); b.type = "button"; b.addEventListener("click", () => { S.pick = id; store(S); fx(sound.tick); show(); }); two.appendChild(b); });
      box.append(two, say); show();
    }
    LENGTHS.forEach((n) => { const b = el("button", "seg" + (S.len === n ? " is-active" : ""), `${n}`); b.type = "button"; b.setAttribute("aria-label", `${n} questions`); b.addEventListener("click", () => { S.len = n; store(S); [...seg.children].forEach((c) => c.classList.toggle("is-active", c === b)); fx(sound.tick); }); seg.appendChild(b); });
    const a = el("div", "pp-opt"); a.append(el("span", "dojo-lbl", "Questions"), seg); box.appendChild(a);
    if (xmasSeason()) {
      const lab = el("label", "pp-opt pp-xmas", `<span class="dojo-lbl">Christmas questions</span>`), cb = el("input"); cb.type = "checkbox"; cb.checked = S.noXmas !== true;
      cb.addEventListener("change", () => { S.noXmas = !cb.checked; store(S); }); lab.appendChild(cb); box.appendChild(lab);
    }
    w.appendChild(box); return box;
  }
  function lobby() {
    const w = screen("pr-lobby"), c = st.code;
    const seaAt = el("div", "pp-seamount"); w.appendChild(seaAt);
    const card = el("div", "pr-card", `<div class="pr-cardtext"><p class="pr-kick">Room code</p><p class="pr-code" aria-label="${c.split("").join(" ")}">${c}</p><p class="pr-how">Friends type it in at <b>spindecks.app/join</b>, or scan this.</p></div>${qrSvg(linkTo(c), `QR code to join room ${c}`)}`);
    w.appendChild(card);
    const share = btn("primary pr-share", "Send the link", async () => {
      const text = `Play Deep Dive with me 🤿 Everyone answers the same question at once, and the rarest answer wins. Room ${c}:`, url = linkTo(c);
      track("share", { game: "deep-dive", kind: "room" });
      try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(`${text} ${url}`); share.textContent = "Link copied ✓"; setTimeout(() => { share.textContent = "Send the link"; }, 1800); } catch { share.textContent = url; }
    });
    w.appendChild(share);
    const chips = el("div", "pr-chips"); w.appendChild(chips);
    const opts = options(w);
    const go = btn("primary pp-big pr-start", "Start ▸", () => start(go)); w.appendChild(go);
    const wait = el("p", "pp-kick pr-wait"); wait.setAttribute("role", "status"); w.appendChild(wait);
    w.appendChild(btn("ghost pp-out", "Leave the room", leave));
    let shown = "";
    const update = () => {
      const ps = roster(), host = isHost(), few = ps.length < 2;
      const now = JSON.stringify([ps, host]);
      if (now === shown) return; shown = now;
      seaAt.innerHTML = ""; const s = mark(makeSea(ps, 0, "is-top"), ps); ps.forEach((_, i) => s.set(i, 0)); seaAt.appendChild(s.box);
      chips.innerHTML = ""; chips.hidden = !host || few;
      if (host) ps.forEach((p) => {
        if (p.id === st.me) return;
        const b = btn("ghost pr-chip", `${escapeHtml(p.n)} <span aria-hidden="true">✕</span>`, () => { if (confirm(`Take ${p.n} out of the room?`)) call("remove", { n: p.id }).catch(() => {}); });
        b.setAttribute("aria-label", `Take ${p.n} out of the room`); chips.appendChild(b);
      });
      opts.hidden = !host; go.hidden = !host || few;
      share.classList.toggle("primary", few); share.classList.toggle("ghost", !few);
      wait.textContent = few ? "Waiting for someone to join…" : host ? "" : `${ps.length} in the room. Waiting for ${nameNow(st.host)} to start…`;
      wait.hidden = !wait.textContent;
    };
    update();
    return { update };
  }

  /* ---------- a question ---------- */
  function topRow(w) {
    const r = el("div", "pp-top", `<span class="pp-count">${st.day ? "Today's dive · " : "Question "}${st.qi + 1} of ${st.nq}</span>`);
    r.appendChild(btn("ghost pp-end", "Leave", leave)); w.appendChild(r);
  }
  const leftMs = () => Math.max(0, st.left - SPARE - (performance.now() - st.at));
  function clock(w, done) {
    const bar = el("div", "pr-time", `<span class="pr-bar"><i></i></span><b></b>`); bar.setAttribute("role", "timer"); w.appendChild(bar);
    const i = bar.querySelector("i"), b = bar.querySelector("b"); let was = 99;
    const tick = () => {
      const ms = leftMs(), s = Math.ceil(ms / 1000);
      i.style.width = Math.min(100, ms / SECS / 10) + "%"; b.textContent = s;
      bar.classList.toggle("is-low", s <= 5);
      if (done && s <= 5 && s < was && s > 0) fx(sound.tick);
      was = s;
      if (ms <= 0) { if (done) done(); return; }
      later(tick, 200);
    };
    tick();
  }
  const inNow = () => new Set(st.inn);
  function asking() {
    const text = st.qs[st.qi], w = screen("pr-ask"), p = promptOf(text);
    logGame("start"); syncDay(Math.round(Date.now() - Math.max(0, SECS * 1000 - leftMs())));
    topRow(w);
    if (st.day && WHY[D.why] && !D.told) { D.told = 1; w.appendChild(el("p", "pr-fun", WHY[D.why])); }
    const at = el("div", "pr-clock"); w.appendChild(at);
    w.appendChild(el("div", "dd-prompt pp-q", escapeHtml(text)));
    const form = el("form", "pp-form"), inp = el("input", "dojo-input dd-input pp-in"), ok = el("button", "btn primary", "Lock it in"); ok.type = "submit";
    inp.maxLength = 60; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "off"); inp.enterKeyHint = "done"; inp.placeholder = "Your answer"; inp.setAttribute("aria-label", "Your answer");
    if (p.numeric || (p.score && p.score.numeric)) inp.inputMode = "numeric";
    form.append(inp, ok); w.appendChild(form);
    const said = el("p", "dd-feedback pr-said"); said.setAttribute("role", "status"); w.appendChild(said);
    w.appendChild(btn("ghost pp-none", "I've got nothing", () => submit("")));
    const dots = el("p", "pr-in muted"); w.appendChild(dots);
    form.addEventListener("submit", (e) => { e.preventDefault(); const raw = inp.value.trim(); if (!raw) inp.focus(); else if (st.day) tryIt(raw); else submit(raw); });
    // Today's dive, like diving alone: an answer that doesn't count can be tried
    // again while there's time. One our lists don't have is checked first.
    const tried = new Set(), qi = st.qi, game = st.game; let checking = null;
    const nope = (t) => { said.className = "dd-feedback pr-said bad"; said.textContent = t; inp.classList.remove("shake"); void inp.offsetWidth; inp.classList.add("shake"); inp.select(); fx(sound.buzz); };
    function tryIt(raw) {
      if (checking || answered()) return;
      whenLists([p], () => {
        if (checking || answered() || !w.isConnected) return;
        let t = -1; try { t = p.score(raw); } catch {}
        const k = keyOf(p, raw);
        if (t < 0 && (t === -2 || tried.has(k) || tried.size >= 3)) { nope("That one doesn't count. Try another."); return; }
        const a = judgeAnswer(p, raw, statsNow());
        if (a.st === "ok") { lockIn(a); return; }
        tried.add(k);
        if (!a.wait) { nope("That one doesn't count. Try another."); return; }
        checking = a; ok.disabled = inp.disabled = true; said.className = "dd-feedback pr-said dd-checking"; said.textContent = "Not in our list. Checking it…";
        a.wait.then(() => {
          if (checking !== a) return; checking = null;
          if (!alive || !st || st.game !== game || st.qi !== qi || answered() || !w.isConnected) return;
          ok.disabled = inp.disabled = false;
          if (a.st === "ok") lockIn(a); else { nope(a.st === "unsure" ? "Couldn't check that one. Try another." : "Checked: that one doesn't count. Try another."); inp.focus({ preventScroll: true }); }
        });
      });
    }
    clock(at, () => {
      const raw = inp.value.trim(), a = checking; checking = null;
      if (a) lockIn(a); // time's up mid-check: it goes in, and settles when the checker's back
      else if (st.day && raw && tried.has(keyOf(p, raw))) lockIn({ raw: raw.slice(0, 60), tier: -1, key: keyOf(p, raw), st: "no" });
      else submit(raw);
    });
    if (st.qi === 0) fx(sound.beep);
    inp.focus({ preventScroll: true });
    const update = () => { const n = inNow().size, all = roster().length; dots.textContent = n ? `${n} of ${all} ${n === 1 ? "is" : "are"} in` : ""; };
    update();
    return { update };
  }
  async function submit(raw) {
    if (answered()) return;
    const p = promptOf(st.qs[st.qi]), at = sent = { game: st.game, qi: st.qi, raw }, known = statsNow();
    fx(sound.tick); render();
    send(at, raw ? await new Promise((r) => whenLists([p], () => r(judgeAnswer(p, raw, known)))) : { raw: "", tier: -1, key: "", st: "pass" });
  }
  function lockIn(a) {
    if (answered()) return;
    const at = sent = { game: st.game, qi: st.qi, raw: a.raw };
    fx(sound.tick); render(); send(at, a);
  }
  async function send({ game, qi }, a) {
    const d = D, go = async () => {
      if (d && a.as) d.as[qi] = a.as;
      for (let i = 0; i < 5 && alive && room; i++) {
        try { await call("answer", { game, qi, raw: a.raw, tier: a.tier, k: a.key, st: a.st }); poll(); return; } catch { await new Promise((r) => setTimeout(r, 900)); }
      }
    };
    const checked = a.wait; // an unlisted answer goes in now and is settled when the checker's back
    await go();
    if (checked) { await checked; await go(); }
  }
  function waiting() {
    const w = screen("pr-waiting"); topRow(w);
    const at = el("div", "pr-clock"); w.appendChild(at); clock(at);
    w.appendChild(el("div", "pp-q pp-qsmall", escapeHtml(st.qs[st.qi])));
    const raw = st.mine ? st.mine.raw : sent.raw;
    w.appendChild(el("p", "pr-locked", raw ? `${sent && sent.early ? "Your answer from earlier" : "Locked in"}: <b>“${escapeHtml(raw)}”</b>` : sent && sent.early ? "You missed this one earlier." : "You've passed on this one."));
    const crew = el("div", "pr-crew"); w.appendChild(crew);
    const say = el("p", "pp-kick pr-wait"); say.setAttribute("role", "status"); w.appendChild(say);
    const update = () => {
      const got = inNow().add(st.me), ps = roster(), out2 = ps.filter((p) => !got.has(p.id));
      crew.innerHTML = ps.map((p) => `<span class="pr-mate${got.has(p.id) ? " in" : ""}">${pal(p)}<i>${got.has(p.id) ? "✓" : "…"}</i></span>`).join("");
      say.textContent = out2.length ? (out2.length > 3 ? `Waiting for ${out2.length} more…` : `Waiting for ${list(out2.map((p) => p.n))}…`) : "Everyone's in. Here they come…";
    };
    update();
    return { update };
  }

  /* ---------- everyone's answers ---------- */
  function reveal() {
    const ps = roster(true), qi = st.qi, p = promptOf(st.qs[qi]), before = sum(wonIn(rounds(ps)).slice(0, qi), ps.length), last = qi + 1 >= st.nq;
    const w = screen("pp-reveal pr-reveal"); topRow(w); syncDay();
    w.appendChild(el("div", "pp-q pp-qsmall", escapeHtml(p.text)));
    const s = mark(makeSea(ps, deepest()), ps); before.forEach((m, i) => s.set(i, m)); w.appendChild(s.box);
    const ol = el("ol", "pp-list"); ol.setAttribute("aria-live", "polite"); w.appendChild(ol);
    const foot = el("div", "pp-foot"); foot.hidden = true; w.appendChild(foot);
    const hint = el("div"), nx = btn("primary pp-big", last ? "See who won ▸" : "Next question ▸", () => { fx(sound.beep); nx.disabled = true; call("next", { game: st.game, qi }).catch(() => {}).then(() => { nx.disabled = false; poll(); }); });
    const wait = el("p", "pp-kick pr-wait"); foot.append(hint, nx, wait);
    let round = rounds(ps)[qi], gains = wonIn(rounds(ps))[qi], over = false, shown = "";
    const ordered = () => round.map((_, i) => i).sort((a, b) => gains[a].m - gains[b].m);
    const best = (i) => over && gains[i].k === 1 && gains.every((x, j) => j === i || x.m < gains[i].m);
    const addRow = (i) => { const li = el("li", "pp-li" + (ps[i].id === st.me ? " is-me" : ""), answerRow(you(ps[i]), round[i], gains[i], best(i), true)); ol.appendChild(li); return li; };
    const settle = () => {
      round = rounds(ps)[qi]; gains = wonIn(rounds(ps))[qi];
      const now = JSON.stringify([round, st.host]); if (now === shown) return; shown = now;
      ol.innerHTML = "";
      ordered().forEach((i) => {
        const li = addRow(i), a = round[i]; li.classList.add("still"); s.set(i, before[i] + gains[i].m);
        if (isHost() && !st.day && a.tier < 0 && a.raw && a.st !== "wait") li.querySelector(".pp-li-body").appendChild(btn("ghost pp-allow", a.ov ? "Don't allow it" : "Allow it", () => call("allow", { n: ps[i].id, on: !a.ov }).catch(() => {})));
      });
      const tot = before.map((m, i) => m + gains[i].m), top = Math.max(...tot); s.lead(top > 0 ? tot.map((m, i) => (m === top ? i : -1)).filter((i) => i >= 0) : []);
      whenLists([p], () => { hint.innerHTML = rarerOnes(p, round); });
    };
    const footer = () => {
      nx.hidden = !isHost();
      const s2 = Math.ceil(Math.max(0, st.left - (performance.now() - st.at)) / 1000);
      wait.textContent = isHost() ? (s2 <= 10 ? `Moving on in ${s2}…` : "") : s2 <= 10 ? `${last ? "Results" : "Next question"} in ${s2}…` : `Waiting for ${nameNow(st.host)} to move on…`;
      wait.hidden = !wait.textContent;
    };
    const finish = () => {
      if (over) return; over = true; clear();
      settle(); foot.hidden = false; footer();
      const tock = () => { footer(); later(tock, 500); }; later(tock, 500);
      fx(Math.max(...gains.map((g) => g.t)) >= 3 ? sound.fanfare : sound.beep);
      requestAnimationFrame(() => { try { foot.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" }); } catch {} });
    };
    if (reduced()) finish();
    else {
      ordered().forEach((i, k) => later(() => { const li = addRow(i); s.set(i, before[i] + gains[i].m, gains[i].m); try { li.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch {} if (k + 1 < ps.length) fx(gains[i].m ? sound.tick : sound.buzz); }, 400 + k * 1050));
      later(finish, 400 + ps.length * 1050);
      ol.addEventListener("click", finish); s.box.addEventListener("click", finish);
    }
    return { update: () => { syncDay(); if (over) { settle(); footer(); } } };
  }

  /* ---------- the winner ---------- */
  function final() {
    const ps = roster(true), rs = rounds(ps), W = winnersOf(ps, rs, st.qs, wonIn(rs)), w = screen("pp-final pr-final");
    logGame("finish"); finishDay();
    const show = podium(w, ps, W, deepest(), st.day ? `Today's dive · Room ${st.code}` : `Room ${st.code}`, later);
    if (st.day) show.after(mine());
    const wait = el("p", "pp-kick pr-wait"); wait.setAttribute("role", "status"); w.appendChild(wait);
    const acts = el("div", "dojo-editbtns pp-acts");
    const again = btn(st.day ? "ghost" : "primary", "Play again ▸", () => start(again, false));
    const share = btn("ghost", "Share", async () => {
      const text = `Deep Dive with friends 🤿\n${st.day ? W.lines.replace(/^Best answer:.*\n/m, "") : W.lines}Play with yours: spindecks.app/${PAGE}/?room=1&s=1`;
      track("share", { game: "deep-dive", kind: "room_result" });
      try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(text); share.textContent = "Copied ✓"; setTimeout(() => { share.textContent = "Share"; }, 1600); } catch { share.textContent = "Copy failed"; }
    });
    acts.append(again, share, btn("ghost", "Leave", leave)); w.appendChild(acts);
    if (daily && canDay() && !st.day) {
      const own = el("section", "pp-own", `<div><p class="pp-own-ttl">Now take today's daily dive</p><p>Seven new questions, the same for everyone. Who goes deepest?</p></div>`);
      const go = btn("ghost pp-daily", "", () => { if (isHost() && roster().length > 1) start(go, true); else off(daily); });
      go.innerHTML = isHost() ? "Play it together ▸" : "Play today's dive ▸";
      own.querySelector("div").appendChild(go);
      w.appendChild(own);
    }
    fx(sound.fanfare);
    if (W.topM && !reduced() && document.getElementById("confetti")) import("./confetti.js?v=20261226n").then((m) => m.burst(150)).catch(() => {});
    const update = () => {
      const here = roster(), few = here.length < 2;
      again.hidden = !isHost() || few;
      wait.textContent = few ? "Everyone else has left." : isHost() ? "" : `Waiting for ${nameNow(st.host)} to start another…`;
      wait.hidden = !wait.textContent;
    };
    update();
    return { update };
  }
  const off = (go) => { diveRoom("leave", room, me.token).catch(() => {}); quit(); stop(); go(); };
  // Under the podium after today's dive: what became of your own.
  function mine() {
    const up = D.counts || D.why === "posted", m = D.counts ? D.g.depth : 0, box = el("section", "pp-own pr-mine", "<div></div>"), at = box.firstChild;
    at.appendChild(el("p", "pp-own-ttl", D.counts ? (m ? `Your ${fmtM(m)} is on today's board` : "That's today's dive done") : up ? "Your dive is on today's board" : WHY[D.why] || WHY.other));
    if (up) { const d = D; at.appendChild(btn("primary", "See where you came ▸", () => off(d.counts ? () => together.show(d.g) : onExit))); }
    else if (daily && canDay()) at.appendChild(btn("ghost", "Take today's dive yourself ▸", () => off(daily)));
    return box;
  }
  // One start and one finish a game in the step log, from the host's phone.
  function logGame(outcome) {
    const k = outcome + st.code + st.game;
    if (logged === k || !isHost() || (outcome === "start" && st.qi)) return; logged = k;
    track(outcome === "start" ? "room_start" : "room_finish", { players: roster().length, questions: st.nq });
    logDiveStep({ day: dayNumber(), mode: "room", step: roster().length, outcome });
  }

  /* ---------- in ---------- */
  const want = cleanCode(code);
  if (want.length === 4) {
    // A refresh, or the same link again: straight back to your seat.
    screen("pr-home").appendChild(el("p", "muted dd-boardload", "Finding the room…"));
    diveRoom("poll", want, me.token).then((s) => {
      if (!alive) return;
      if (s && !s.err) { room = want; take(s); enter(s); } else if (s && s.err === "none") { address(""); home("That room has closed. Make a new one, or ask for a fresh link."); } else home("", want);
    }).catch(() => { if (alive) home("Couldn't connect. Check your connection and try again.", want); });
  } else if (from === "lobby" && S.tab === "one") onePhone(); // how this phone played last
  else home("", "", code === "0"); // spindecks.app/join
}
