// partydive.js — Pass the phone: Deep Dive for 2 to 6 players round one phone.
// Everyone hears the same question, then each player types a secret answer and
// passes the phone on. All the answers come up together, commonest first, and
// each player's pal sinks by what theirs was worth. Two players with the same
// answer share its depth, so it pays to think of something nobody else will.
// It's just for fun: nothing goes on a leaderboard, touches a streak or feeds
// the daily's rarity, and it never uses a question from the coming dailies.
// Loaded by js/deepdive.js when someone opens it (or by /deep-dive/?party=1).
// The live rooms (js/diveroom.js), where everyone has their own phone, share its
// questions, scoring and screens.
import { US } from "./locale.js?v=20261228d";
import { el, escapeHtml, shuffle } from "./quizkit.js?v=20261228d";
import { DIVE_CORE } from "./deepdive.js?v=20261228d";
import { PARTY_BANK, PARTY_XMAS } from "./partybank.js?v=20261228d";
import { gradeDiveAnswer, logDiveStep, diveStats } from "./supa.js?v=20261228d";
import { SUPABASE_ENABLED } from "./supa-config.js?v=20261228d";
import { dayNumber } from "./dailies.js?v=20261228d";
import { PALS, palUrl } from "./pals.js?v=20261228d";
import { ico, medal } from "./art.js?v=20261228d";
import { track } from "./track.js?v=20261228d";

const { whenLists, TIERS, GK, POP, gkFactory, crowdTier, canonAnswer, judgedScore, pkOf, diveDayPlan } = DIVE_CORE;
const MIN = 2, MAX = 6, KEY = "spindeck.party", KEEP_MS = 6 * 3600e3;
const FIRST_PALS = ["penguin", "octopus", "turtle", "lobster", "seal", "whale"];
const PAL_IDS = PALS.map((p) => p.id);
const LENGTHS = [5, 7, 10];
const SHARE_URL = `spindecks.app/${US ? "math-krillion" : "deep-dive"}/?party=1&s=1`;
const fmtM = (n) => (n | 0).toLocaleString("en-GB") + " m";
const reduced = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };

/* ---------- the questions ---------- */
// F = numbers in films, music, sport and history (Deep Dive's), X = Christmas,
// N = Deep Dive's easy number prompts.
const MIX = {
  plain: { 5: "FNFNF", 7: "FNFNFNF", 10: "FNFFNFNFNF" },
  xmas: { 5: "XFNXF", 7: "FXNXFNX", 10: "XFNXFNXFNX" },
};
// December's Christmas questions, on by default until the day after Boxing Day.
const xmasSeason = (d = new Date()) => d.getMonth() === 11 && d.getDate() <= 27;
// "A/B" in partybank.js is one answer said two ways: the matcher takes both, and
// `same` maps each to the first so matching answers are spotted.
const altsOf = (tier) => tier.split(",").map((w) => w.split("/").map((x) => x.trim()).filter(Boolean)).filter((a) => a.length);
const bankQ = (e, kind) => ({ kind, text: e.text, fam: e.fam || "", make: () => {
  const p = gkFactory({ ...e, lvl: 1, fam: "party", g: e.g.map((t) => altsOf(t).map((a) => a.join(", ")).join(", ")) }).make();
  p.same = new Map();
  e.g.forEach((t) => altsOf(t).forEach((a) => a.forEach((w) => p.same.set(p.norm(w), p.norm(a[0])))));
  return p;
} });
const POOLS = {
  F: GK.filter((f) => f.lvl === 2 && POP.has(f.fam) && !f.until && !f.gen).map((f) => ({ kind: "N", text: f.text, fam: f.fam, f, make: f.make })),
  X: PARTY_XMAS.map((e) => bankQ(e, "X")),
  N: GK.filter((f) => f.lvl === 1 && !f.until && !f.gen).map((f) => ({ kind: "N", text: f.text, fam: f.fam, f, make: f.make })),
};
// (partybank.js was the everyday ones: only a game saved before they went still needs them.)
const ALL_Q = new Map([...PARTY_BANK.map((e) => bankQ(e, "F")), ...POOLS.F, ...POOLS.X, ...POOLS.N].map((q) => [q.text, q]));
// The general-knowledge prompts in yesterday's to next week's Deep Dives, so a
// family game never gives away a daily. (Shoal has questions of its own.)
async function comingUp() {
  const out = new Set(), day = dayNumber();
  for (let d = day - 1; d <= day + 6; d++) for (const f of diveDayPlan(d)) out.add(f);
  return out;
}
// Least recently played first, at random among the ones this phone hasn't had.
function chooseQ(kind, used, seen, skip, freshOnly) {
  const fams = new Set(used.map((q) => q.fam).filter(Boolean));
  const free = POOLS[kind].filter((q) => !used.includes(q) && !(q.f && skip.has(q.f)));
  const ok = free.filter((q) => !fams.has(q.fam));
  const best = shuffle(ok.length ? ok : free).sort((a, b) => seen.lastIndexOf(a.text) - seen.lastIndexOf(b.text))[0] || null;
  return freshOnly && best && seen.includes(best.text) ? null : best;
}
// A fresh question of the kind asked for, else a fresh one of another kind, else an old one.
const nextQ = (k, used, seen, skip) => chooseQ(k, used, seen, skip, true) || chooseQ("F", used, seen, skip, true)
  || chooseQ("N", used, seen, skip, true) || chooseQ(k, used, seen, skip) || chooseQ("N", used, seen, skip);
function pickQuestions(n, xmas, seen, skip) {
  const out = [];
  for (const k of MIX[xmas ? "xmas" : "plain"][n]) { const q = nextQ(k, out, seen, skip); if (q) out.push(q); }
  return out;
}

/* ---------- scoring ---------- */
// What makes two answers "the same": the matched bank entry, ignoring "the" and a plural.
function keyOf(p, raw) {
  const cn = canonAnswer(p, raw), base = cn ? cn.ans : String(raw).trim().toLowerCase();
  const k = (p.same && p.same.get(base)) || base;
  return k.replace(/^(?:the|a|an) /, "").replace(/([^s])s$/, "$1");
}
const tierOf = (a) => (a.tier >= 0 ? a.tier : a.ov ? 2 : -1); // a table-approved answer is a Good catch
// Each player's metres for one question: the tier's depth, shared between matching answers.
function gainsOf(round) {
  const n = {};
  round.forEach((a) => { if (tierOf(a) >= 0) n[a.key] = (n[a.key] || 0) + 1; });
  return round.map((a) => { const t = tierOf(a); if (t < 0) return { t, m: 0, k: 0 }; const k = n[a.key]; return { t, k, m: Math.round(TIERS[t].pts / k) * 10 }; });
}
const totalsOf = (hist, np) => hist.reduce((tot, r) => { gainsOf(r).forEach((g, i) => { tot[i] += g.m; }); return tot; }, Array(np).fill(0));
export const PARTY_TEST = { POOLS, MIX, pickQuestions, comingUp, keyOf, gainsOf, totalsOf, xmasSeason, altsOf };

/* ---------- shared with the live rooms ---------- */
const makeBtn = (cls, html, go) => { const b = el("button", "btn " + cls, html); b.type = "button"; b.addEventListener("click", go); return b; };
const palImg = (p, cls = "") => `<img class="pp-pal ${cls}" src="${palUrl(p.pal)}" width="96" height="96" alt="" draggable="false">`;
const nameOf = (p) => escapeHtml(p.n);
// Every screen starts here: a clean panel, scrolled back to its top.
function makeScreen(panel, cls) {
  panel.innerHTML = "";
  const w = el("div", "pp " + cls);
  panel.appendChild(w);
  // Clear of the site header, which stays put at the top of the page.
  const hd = document.querySelector("header"), top = panel.getBoundingClientRect().top - (hd ? hd.offsetHeight : 0) - 8;
  if (top < 0 || top > innerHeight * 0.3) window.scrollBy({ top, behavior: "instant" });
  return w;
}
// The sea everyone sinks through, one lane each. The scale is square-rooted,
// so the early questions show and nobody ever runs out of sea.
function makeSea(players, nq, cls = "") {
  const box = el("div", "pp-sea " + cls + (players.length > 4 ? " is-many" : "") + (players.length > 6 ? " is-full" : ""));
  box.setAttribute("aria-hidden", "true");
  box.style.setProperty("--n", players.length);
  const lanes = players.map((p) => {
    const d = el("div", "pp-diver", `${palImg(p)}<span class="pp-tag"><b>${nameOf(p)}</b><i></i></span>`);
    const lane = el("div", "pp-lane"); lane.appendChild(d); box.appendChild(lane);
    return d;
  });
  const set = (i, m, gain) => {
    lanes[i].style.setProperty("--y", (5 + 56 * Math.sqrt(Math.min(1, m / (nq * 1000)))).toFixed(1));
    lanes[i].querySelector("i").textContent = !nq ? "" : players.length > 6 || (players.length > 4 && m >= 1000) ? m.toLocaleString("en-GB") : fmtM(m);
    if (gain) { const pop = el("span", "pp-pop", "+" + fmtM(gain)); lanes[i].appendChild(pop); setTimeout(() => pop.remove(), 1500); }
  };
  return { box, set, lead: (ids) => lanes.forEach((l, i) => l.classList.toggle("is-lead", ids.includes(i))) };
}

// Judge an answer. An unlisted one goes to the answer checker in the background
// while the phone goes round, so nobody waits and nobody learns a thing early.
function judgeAnswer(p, raw, stats) {
  const a = { raw: raw.slice(0, 60), tier: -1, key: keyOf(p, raw), st: "no" };
  let t = -1; try { t = p.score(raw); } catch {}
  if (t >= 0) { const cn = canonAnswer(p, raw), ct = p.kind === "N" && cn ? crowdTier(stats[p.pk], cn.ans) : null; a.tier = ct != null ? ct : t; a.st = "ok"; return a; }
  if (!p.tiers || !p.tiers.length) return a; // a sum with its own rule: nothing to look up
  a.st = "wait";
  a.wait = (SUPABASE_ENABLED ? gradeDiveAnswer({ theme: "", prompt: p.text, tiers: p.tiers, answer: a.raw, pk: p.pk, ans: a.key }) : Promise.resolve({ tier: -3 }))
    .then((v) => {
      if (v.tier < 0) { a.st = v.tier === -3 ? "unsure" : "no"; return; }
      const j = judgedScore(p, raw, v, p.kind === "N" ? stats[p.pk] : null);
      // Two spellings of one answer count as the same answer.
      a.tier = j.tier; a.st = "ok"; if (v.as) { a.as = v.as; a.key = keyOf(p, v.as); }
    }).catch(() => { a.st = "unsure"; })
    .then(() => { delete a.wait; });
  return a;
}

// One player's row at the reveal: their answer, what it was and what it was worth.
function answerRow(player, a, g, best, own = false) {
  const t = g.t >= 0 ? TIERS[g.t] : null;
  const note = t ? (a.ov ? (own ? "Allowed by the host" : "Allowed by the table") : t.name) : a.st === "pass" ? "No answer" : a.st === "wait" ? "Checking…"
    : a.st === "unsure" ? (own ? "Couldn't check this one" : "Couldn't check this one. Does the table allow it?") : "Doesn't count";
  return `${palImg(player)}<span class="pp-li-body"><span class="pp-li-n">${nameOf(player)}${best ? ` <em>Deepest</em>` : ""}</span><b class="pp-li-a">${a.raw ? `“${escapeHtml(a.raw)}”` : "…"}</b><span class="pp-li-ts"><span class="pp-li-t ${t ? "dd-" + t.cls : ""}">${note}</span>${g.k > 1 ? `<span class="pp-snap">Snap! Shared ${g.k === 2 ? "by two" : `${g.k} ways`}</span>` : g.mult > 1 ? `<span class="pp-snap">Chain ×${g.mult.toFixed(1)}</span>` : ""}</span></span><span class="pp-li-m">${g.m ? "+" + fmtM(g.m) : "0 m"}</span>`;
}
function rarerOnes(p, round) {
  const said = round.map((a) => a.key);
  const more = (p.top || []).map((x) => x.replace(/\s*\([^)]*\)\s*$/, "")).filter((x) => !said.includes(keyOf(p, x))).slice(0, 2);
  return more.length ? `<p class="qf-hint pp-hint">${ico("bulb", "ico-bulb")} Rarer ones: ${more.map((x) => `<b>${escapeHtml(x)}</b>`).join(" · ")}</p>` : "";
}
// Who won, and the answer of the game: the biggest single drop nobody else shared.
// `won` is each question's metres (js/diveroom.js scores today's dive its own way).
function winnersOf(players, hist, qs, won = hist.map(gainsOf)) {
  const tot = players.map((_, i) => won.reduce((t, r) => t + r[i].m, 0)), rank = tot.map((_, i) => i).sort((a, b) => tot[b] - tot[a]), topM = tot[rank[0]], wins = rank.filter((i) => tot[i] === topM);
  const names = wins.map((i) => players[i].n), placeOf = (i) => tot.filter((m) => m > tot[i]).length + 1;
  const ttl = wins.length === players.length ? "It's a tie!" : names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} tie!` : `${names[0]} wins!`;
  let best = null;
  hist.forEach((r, qi) => won[qi].forEach((g, i) => { if (g.k === 1 && !g.same && !r[i].ov && (!best || g.m > best.m)) best = { m: g.m, i, raw: r[i].raw, q: qs[qi] }; }));
  if (best && best.m < 300) best = null;
  const lines = `${rank.slice(0, 8).map((i) => `${["🥇", "🥈", "🥉"][placeOf(i) - 1] || "▫️"} ${players[i].n}: ${fmtM(tot[i])}`).join("\n")}\n${best ? `Best answer: “${best.raw}” (${best.q.replace(/^Name /, "")})\n` : ""}`;
  return { tot, rank, topM, wins, ttl, best, placeOf, lines };
}
function podium(w, players, W, nq, kicker, later) {
  w.appendChild(el("p", "dojo-eyebrow", kicker));
  w.appendChild(el("h2", "dojo-title pp-ttl", escapeHtml(W.ttl)));
  const s = makeSea(players, Math.max(1, nq)); W.tot.forEach((_, i) => s.set(i, 0)); w.appendChild(s.box);
  later(() => { W.tot.forEach((m, i) => s.set(i, m)); s.lead(W.topM ? W.wins : []); }, 60);
  const ol = el("ol", "pp-table");
  W.rank.forEach((i) => { const place = W.placeOf(i); ol.appendChild(el("li", place === 1 ? "is-first" : "", `<span class="pp-place">${place <= 3 ? medal(place) : place}</span>${palImg(players[i])}<b>${nameOf(players[i])}</b><span class="pp-li-m">${fmtM(W.tot[i])}</span>`)); });
  w.appendChild(ol);
  if (W.best) w.appendChild(el("p", "pp-best", `${ico("gem")} Answer of the game: <b>“${escapeHtml(W.best.raw)}”</b> from ${nameOf(players[W.best.i])}, ${fmtM(W.best.m)} for “${escapeHtml(W.best.q)}”.`));
  return s.box;
}
// The two ways to play, at the top of either setup screen.
function modeTabs(on, go) {
  const seg = el("div", "seg-toggle pp-tabs");
  [["room", "A phone each"], ["one", "One phone"]].forEach(([id, label]) => { const b = el("button", "seg" + (id === on ? " is-active" : ""), label); b.type = "button"; b.setAttribute("aria-pressed", String(id === on)); if (id !== on) b.addEventListener("click", go); seg.appendChild(b); });
  return seg;
}
export const PARTY = { load: () => load(), store: (s) => store(s), LENGTHS, FIRST_PALS, PAL_IDS, ALL_Q, fmtM, reduced, xmasSeason, comingUp, pickQuestions, gainsOf, totalsOf, makeBtn, palImg, makeScreen, makeSea, keyOf, judgeAnswer, answerRow, rarerOnes, winnersOf, podium, modeTabs };

/* ---------- kept on this phone ---------- */
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {}
  s = s && typeof s === "object" ? s : {};
  if (!Array.isArray(s.players)) s.players = [];
  s.players = s.players.filter((p) => p && typeof p.n === "string").slice(0, MAX).map((p) => ({ n: p.n.slice(0, 16), pal: PAL_IDS.includes(p.pal) ? p.pal : FIRST_PALS[0] }));
  if (!LENGTHS.includes(s.len)) s.len = 5;
  if (!Array.isArray(s.seen)) s.seen = [];
  const g = s.game;
  if (!g || !Array.isArray(g.q) || !Array.isArray(g.hist) || !Array.isArray(g.players) || !g.q.every((t) => ALL_Q.has(t)) || Date.now() - (g.at || 0) > KEEP_MS || g.hist.length >= g.q.length) s.game = null;
  return s;
}
const store = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };

export function startParty(panel, { fx, sound, from = "", onExit, daily = null, together = null }) {
  const S = load();
  let G = null, prompts = [], stats = {}, skip = new Set(), timers = [];
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  track("party_open", { from });

  const screen = (cls) => { clear(); return makeScreen(panel, cls); };
  const btn = makeBtn, pal = palImg, name = nameOf, sea = makeSea;

  async function toRoom() {
    clear(); fx(sound.tick); S.tab = "room"; store(S);
    try { (await import("./diveroom.js?v=20261228d")).startRoom(panel, { fx, sound, from, onExit, daily, together }); } catch { setup(); }
  }

  /* ---------- who's playing ---------- */
  function setup() {
    const w = screen("pp-setup");
    const rows = S.players.length >= MIN ? S.players.map((p) => ({ ...p })) : [0, 1].map((i) => ({ n: "", pal: FIRST_PALS[i] }));
    const seaAt = el("div", "pp-seamount"); w.appendChild(seaAt);
    w.appendChild(el("h2", "dojo-title pp-ttl", "Play with friends"));
    w.appendChild(modeTabs("one", toRoom));
    w.appendChild(el("p", "dojo-lede pp-lede", "Pass one phone round and answer in secret. Rarest answer wins."));
    if (S.game) {
      const g = S.game;
      const c = btn("primary pp-resume", `Carry on your game: question ${g.hist.length + 1} of ${g.q.length} ▸`, () => { fx(sound.beep); resume(); });
      w.appendChild(c);
    }
    const list = el("div", "pp-rows"); w.appendChild(list);
    const drawSea = () => { seaAt.innerHTML = ""; const s = sea(rows.map((r) => ({ ...r, n: r.n || "" })), 0, "is-top"); rows.forEach((r, i) => s.set(i, 0)); seaAt.appendChild(s.box); };
    const nextPal = (cur = -1) => { for (let k = 1; k <= PAL_IDS.length; k++) { const id = PAL_IDS[(cur + k + PAL_IDS.length) % PAL_IDS.length]; if (!rows.some((r) => r.pal === id)) return id; } return PAL_IDS[0]; };
    const add = btn("ghost pp-add", "+ Add a player", () => {
      if (rows.length >= MAX) return;
      rows.push({ n: "", pal: FIRST_PALS.find((id) => !rows.some((r) => r.pal === id)) || nextPal() });
      draw(); list.lastElementChild.querySelector("input").focus();
    });
    function draw() {
      list.innerHTML = "";
      rows.forEach((r, i) => {
        const row = el("div", "pp-row");
        const pb = btn("ghost pp-palbtn", pal(r), () => { r.pal = nextPal(PAL_IDS.indexOf(r.pal)); pb.innerHTML = pal(r); drawSea(); });
        pb.setAttribute("aria-label", `Change player ${i + 1}'s sea creature`); pb.title = "Tap to change";
        const inp = el("input", "dojo-input pp-name"); inp.maxLength = 16; inp.value = r.n; inp.placeholder = `Player ${i + 1}'s name`; inp.autocomplete = "off"; inp.spellcheck = false;
        inp.setAttribute("aria-label", `Player ${i + 1}'s name`); inp.setAttribute("autocapitalize", "words"); inp.enterKeyHint = "next";
        inp.addEventListener("input", () => { r.n = inp.value; });
        inp.addEventListener("change", drawSea);
        // Enter moves down the list, adding a row after the last name.
        inp.addEventListener("keydown", (e) => {
          if (e.key !== "Enter") return; e.preventDefault();
          const nx = list.children[i + 1];
          if (nx) nx.querySelector("input").focus(); else if (inp.value.trim() && rows.length < MAX) add.click(); else inp.blur();
        });
        row.append(pb, inp);
        if (rows.length > MIN) { const x = btn("ghost pp-x", "✕", () => { rows.splice(i, 1); draw(); }); x.setAttribute("aria-label", `Remove player ${i + 1}`); row.appendChild(x); }
        list.appendChild(row);
      });
      add.hidden = rows.length >= MAX;
      drawSea();
    }
    w.appendChild(add);
    const seg = el("div", "seg-toggle pp-len");
    LENGTHS.forEach((n) => { const b = el("button", "seg" + (S.len === n ? " is-active" : ""), `${n}`); b.type = "button"; b.setAttribute("aria-label", `${n} questions`); b.addEventListener("click", () => { S.len = n; store(S); [...seg.children].forEach((c) => c.classList.toggle("is-active", c === b)); }); seg.appendChild(b); });
    const lenRow = el("div", "pp-opt"); lenRow.append(el("span", "dojo-lbl", "Questions"), seg); w.appendChild(lenRow);
    const season = xmasSeason();
    let xmas = season && S.noXmas !== true;
    if (season) {
      const lab = el("label", "pp-opt pp-xmas", `<span class="dojo-lbl">Christmas questions</span>`);
      const cb = el("input"); cb.type = "checkbox"; cb.checked = xmas;
      cb.addEventListener("change", () => { xmas = cb.checked; S.noXmas = !xmas; store(S); });
      lab.appendChild(cb); w.appendChild(lab);
    }
    const go = btn((S.game ? "ghost" : "primary") + " pp-go", S.game ? "Start a new game" : "Start ▸", async () => {
      if (go.disabled) return; go.disabled = true;
      // Rows left empty are dropped once two people have given a name.
      const named = rows.filter((r) => r.n.trim());
      const players = (named.length >= MIN ? named : rows).map((r, i) => ({ n: r.n.trim() || `Player ${i + 1}`, pal: r.pal }));
      S.players = players.map((p) => ({ ...p, n: /^Player \d$/.test(p.n) ? "" : p.n }));
      fx(sound.beep);
      skip = await comingUp();
      begin(players, S.len, xmas);
    });
    const acts = el("div", "dojo-editbtns pp-acts"); acts.append(go, btn("ghost", "Back", () => { clear(); onExit(); })); w.appendChild(acts);
    draw();
  }

  /* ---------- a game ---------- */
  function readyPrompts(qs) {
    prompts = qs.map((q) => { const p = q.make(); p.pk = pkOf(p.text); p.kind = q.kind; return p; });
    // The number prompts are Deep Dive's own, so real divers set their rarity.
    const pks = prompts.filter((p) => p.kind === "N").map((p) => p.pk);
    if (SUPABASE_ENABLED && pks.length) diveStats(pks).then((st) => { if (st) stats = st; }).catch(() => {});
  }
  function begin(players, n, xmas) {
    const qs = pickQuestions(n, xmas, S.seen, skip);
    readyPrompts(qs);
    G = { players, q: qs.map((q) => q.text), hist: [], xmas, at: Date.now() };
    S.game = G; S.tab = "one"; store(S);
    track("party_start", { players: players.length, questions: qs.length, xmas: xmas ? 1 : 0, from });
    logDiveStep({ day: dayNumber(), mode: "party", step: players.length, outcome: "start" });
    whenLists(prompts, readout);
  }
  async function resume() {
    G = S.game; readyPrompts(G.q.map((t) => ALL_Q.get(t)));
    logDiveStep({ day: dayNumber(), mode: "party", step: G.players.length, outcome: "resume" });
    whenLists(prompts, readout);
    skip = await comingUp();
  }
  const turnOrder = () => G.players.map((_, k) => (k + G.hist.length) % G.players.length);
  function topRow(w) {
    const r = el("div", "pp-top", `<span class="pp-count">Question ${G.hist.length + 1} of ${G.q.length}</span>`);
    r.appendChild(btn("ghost pp-end", "End game", () => { if (confirm("End the game here?")) { if (G.hist.length) final(); else { S.game = null; store(S); setup(); } } }));
    w.appendChild(r);
  }

  // The question, for reading out: everyone gets the same time to think.
  function readout() {
    const i = G.hist.length, p = prompts[i], w = screen("pp-read"), first = G.players[turnOrder()[0]];
    S.seen = S.seen.filter((t) => t !== p.text).concat(p.text).slice(-160); store(S);
    topRow(w);
    { const s = sea(G.players, G.q.length, i ? "" : "is-top"), tot = totalsOf(G.hist, G.players.length); tot.forEach((m, k) => s.set(k, m)); w.appendChild(s.box); }
    w.appendChild(el("p", "pp-kick", "Read it out loud. No shouting answers!"));
    w.appendChild(el("div", "dd-prompt pp-q", escapeHtml(p.text)));
    w.appendChild(btn("primary pp-big", `${name(first)} answers first ▸`, () => { fx(sound.beep); ask([], 0); }));
    w.appendChild(btn("ghost pp-swap", "Swap this question", () => {
      const others = G.q.map((t) => ALL_Q.get(t)), q = nextQ(p.kind, others, S.seen, skip);
      if (!q) return;
      G.q[i] = q.text; const np = q.make(); np.pk = pkOf(np.text); np.kind = q.kind; prompts[i] = np;
      store(S); track("party_swap", {}); whenLists([np], readout);
    }));
  }

  // One player's secret answer.
  function ask(round, k) {
    const p = prompts[G.hist.length], order = turnOrder(), who = G.players[order[k]], w = screen("pp-ask");
    topRow(w);
    w.appendChild(el("div", "pp-who", `${pal(who, "big")}<p class="pp-pass">${k ? "Pass the phone to" : "First up"}</p><p class="pp-whon">${name(who)}</p>`));
    w.appendChild(el("div", "dd-prompt pp-q", escapeHtml(p.text)));
    const form = el("form", "pp-form");
    const inp = el("input", "dojo-input dd-input pp-in"); inp.maxLength = 60; inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "off"); inp.enterKeyHint = "done";
    inp.placeholder = "Secret answer"; inp.setAttribute("aria-label", `${who.n}'s secret answer`);
    const ok = el("button", "btn primary", "Lock it in"); ok.type = "submit";
    form.append(inp, ok); w.appendChild(form);
    const none = btn("ghost pp-none", "I've got nothing", () => done({ raw: "", tier: -1, key: "", st: "pass" })); w.appendChild(none);
    w.appendChild(el("p", "pp-dots", order.map((_, j) => `<span class="${j < k ? "in" : j === k ? "now" : ""}"></span>`).join("")));
    // Ready after a beat, so a double tap can't answer for the next player.
    let ready = false; later(() => { ready = true; }, 450);
    const done = (a) => {
      if (!ready) return; ready = false;
      round[order[k]] = a; fx(sound.tick);
      if (k + 1 < order.length) ask(round, k + 1); else allIn(round);
    };
    form.addEventListener("submit", (e) => { e.preventDefault(); const raw = inp.value.trim(); if (!raw) { inp.focus(); return; } if (ready) done(judgeAnswer(p, raw, stats)); });
    inp.focus({ preventScroll: true });
  }

  function allIn(round) {
    const w = screen("pp-in-all"); topRow(w);
    w.appendChild(el("div", "pp-huddle", G.players.map((p) => pal(p)).join("")));
    w.appendChild(el("p", "pp-whon", "That's everyone!"));
    w.appendChild(el("p", "pp-kick", "Put the phone where you can all see it."));
    const b = btn("primary pp-big", "Reveal the answers ▸", async () => {
      if (b.disabled) return; b.disabled = true;
      if (round.some((a) => a.wait)) { b.textContent = "Checking the unusual ones…"; await Promise.all(round.map((a) => a.wait)); if (!b.isConnected) return; }
      reveal(round);
    });
    w.appendChild(b); b.focus({ preventScroll: true });
  }

  // Everyone's answers, commonest first, each pal sinking as theirs comes up.
  function reveal(round) {
    const np = G.players.length, qi = G.hist.length, p = prompts[qi], before = totalsOf(G.hist, np);
    const w = screen("pp-reveal"); topRow(w);
    w.appendChild(el("div", "pp-q pp-qsmall", escapeHtml(p.text)));
    const s = sea(G.players, G.q.length); before.forEach((m, i) => s.set(i, m)); w.appendChild(s.box);
    const list = el("ol", "pp-list"); list.setAttribute("aria-live", "polite"); w.appendChild(list);
    const foot = el("div", "pp-foot"); foot.hidden = true; w.appendChild(foot);
    let gains = gainsOf(round), over = false;
    const ordered = () => round.map((_, i) => i).sort((a, b) => gains[a].m - gains[b].m);
    const rowHtml = (i) => answerRow(G.players[i], round[i], gains[i], over && gains[i].k === 1 && gains.every((x, j) => j === i || x.m < gains[i].m));
    const addRow = (i) => {
      const li = el("li", "pp-li", rowHtml(i));
      list.appendChild(li);
      return li;
    };
    const drop = (i, noisy) => { s.set(i, before[i] + gains[i].m, noisy ? gains[i].m : 0); };
    const lead = () => { const tot = before.map((m, i) => m + gains[i].m), top = Math.max(...tot); s.lead(top > 0 ? tot.map((m, i) => (m === top ? i : -1)).filter((i) => i >= 0) : []); };
    // All out: settle the order, offer the table a say on rejected ones, move on.
    const finish = () => {
      if (over) return; over = true; clear();
      settle();
      const top = Math.max(...gains.map((g) => g.t));
      fx(top >= 3 ? sound.fanfare : sound.beep);
      foot.innerHTML = rarerOnes(p, round);
      const last = qi + 1 >= G.q.length;
      const nx = btn("primary pp-big", last ? "See who won ▸" : "Next question ▸", () => {
        G.hist.push(round.map((a) => ({ raw: a.raw, tier: a.tier, key: a.key, ov: a.ov ? 1 : 0, st: a.st })));
        G.at = Date.now(); store(S); fx(sound.beep);
        if (last) final(); else readout();
      });
      foot.appendChild(nx); foot.hidden = false;
      nx.focus({ preventScroll: true });
      requestAnimationFrame(() => { try { nx.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" }); } catch {} });
    };
    const settle = () => {
      gains = gainsOf(round); list.innerHTML = "";
      ordered().forEach((i) => {
        const li = addRow(i), a = round[i]; li.classList.add("still"); drop(i);
        if (a.tier < 0 && a.raw) li.querySelector(".pp-li-body").appendChild(btn("ghost pp-allow", a.ov ? "Don't allow it" : "Allow it", () => { a.ov = !a.ov; settle(); }));
      });
      lead();
    };
    if (reduced()) { finish(); return; }
    ordered().forEach((i, k) => later(() => { const li = addRow(i); drop(i, true); try { li.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch {} if (k + 1 < np) fx(gains[i].m ? sound.tick : sound.buzz); }, 500 + k * 1150));
    later(finish, 500 + np * 1150);
    list.addEventListener("click", finish); s.box.addEventListener("click", finish);
  }

  /* ---------- the winner ---------- */
  function final() {
    const np = G.players.length, nq = G.hist.length, W = winnersOf(G.players, G.hist, G.q), w = screen("pp-final");
    S.game = null; store(S);
    track("party_finish", { players: np, questions: nq });
    logDiveStep({ day: dayNumber(), mode: "party", step: np, outcome: "finish" });
    podium(w, G.players, W, nq, "Pass the phone", later);
    const acts = el("div", "dojo-editbtns pp-acts");
    acts.appendChild(btn("primary", "Play again ▸", async () => { fx(sound.beep); skip = await comingUp(); begin(G.players, S.len, G.xmas); }));
    const share = btn("ghost", "Share", async () => {
      const text = `Pass the phone on Deep Dive 🤿\n${W.lines}One phone, 2 to 6 players: ${SHARE_URL}`;
      track("share", { game: "deep-dive", kind: "party" });
      try { if (navigator.share) { await navigator.share({ text }); return; } } catch { return; }
      try { await navigator.clipboard.writeText(text); share.textContent = "Copied ✓"; setTimeout(() => { share.textContent = "Share"; }, 1600); } catch { share.textContent = "Copy failed"; }
    });
    acts.append(share, btn("ghost", "Change players", () => setup())); w.appendChild(acts);
    // Everyone round the table can take today's daily on their own phone.
    const own = el("section", "pp-own", `<img src="/assets/art/qr-dive.svg?v=1" width="116" height="116" alt="QR code for spindecks.app/deep-dive"><div><p class="pp-own-ttl">Now on your own phones</p><p>Scan this to take today's daily dive: seven new questions, the same for everyone. Who goes deepest?</p></div>`);
    if (daily) own.querySelector("div").appendChild(btn("ghost pp-daily", "Play it here ▸", () => { clear(); daily(); }));
    w.appendChild(own);
    w.appendChild(btn("ghost pp-out", "Back to Deep Dive", () => { clear(); onExit(); }));
    fx(sound.fanfare);
    if (W.topM && !reduced() && document.getElementById("confetti")) import("./confetti.js?v=20261228d").then((m) => m.burst(150)).catch(() => {});
  }

  setup();
}
