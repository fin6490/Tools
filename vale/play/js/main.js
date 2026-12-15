// main.js — VALE on the screen: the street, the machine, the pawnshop, the
// workbench, and the story between them. The rules live in engine.js.
import * as E from "./engine.js?v=va1";
import { MARKS, MARK, KINDS, KIND_ORDER, CARDS, ABILITY, STAMPS, TRIGS, EFFS, RIGS, TOKENS, STREET, RULES, DEMAND } from "./data.js?v=va1";
import { GLYPH } from "./glyphs.js?v=va1";
import { S, start as startAudio, setMuted, isMuted } from "./sfx.js?v=va1";
import { prologue, HOWTO, OPS, ARREARS_INTRO, ending, LOST } from "./story.js?v=va1";
import { runEvent } from "./puzzles.js?v=va1";
import { checkAccess } from "./access.js?v=va1";

const $ = (s) => document.querySelector(s);
const RUN_KEY = "vale.run.v1", MEM_KEY = "vale.v1";
let run = null, busy = false, fast = false;
let mem = (() => { try { return JSON.parse(localStorage.getItem(MEM_KEY) || "null") || {}; } catch { return {}; } })();
const saveMem = () => { try { localStorage.setItem(MEM_KEY, JSON.stringify(mem)); } catch {} };
const save = () => { try { if (run && run.phase !== "over" && run.phase !== "won") localStorage.setItem(RUN_KEY, JSON.stringify(run)); else localStorage.removeItem(RUN_KEY); } catch {} };
const loadRun = () => { try { const r = JSON.parse(localStorage.getItem(RUN_KEY) || "null"); return r && r.v === 1 ? r : null; } catch { return null; } };
const wait = (ms) => new Promise((r) => setTimeout(r, fast ? Math.min(ms, 30) : ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + "M" : n >= 1e4 ? Math.round(n / 1000) + "k" : String(Math.round(n)));
const h = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; };

// ---- the operator's voice ----
let typing = 0;
function say(text, who) {
  if (who) setOp(who);
  const el = $("#opText"), id = ++typing;
  el.textContent = "";
  let i = 0;
  const step = () => { if (id !== typing) return; el.textContent = text.slice(0, ++i); if (i < text.length) setTimeout(step, 18); };
  step();
}
function setOp(name) {
  const o = OPS[name];
  $("#opName").textContent = name;
  $("#opSub").textContent = o ? `· ${o.sub}` : "· Meridian Road";
}
const opLine = (kind) => { const a = run && E.accountOf(run); const o = a && OPS[a.op]; if (o && o[kind]) say(pick(o[kind]), a.op); };

// ---- toast, story, sheet ----
let toastT = 0;
function toast(t, ms = 1800) { const el = $("#toast"); el.innerHTML = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), ms); }
function story(pages) {
  return new Promise((res) => {
    let i = 0;
    const ov = $("#story");
    clearTimeout(toastT); $("#toast").hidden = true;
    const show = () => {
      const p = pages[i];
      $("#storyK").textContent = p.k || "";
      $("#storyText").innerHTML = p.t.map((x) => `<p>${x}</p>`).join("");
      $("#storyBtn").textContent = i < pages.length - 1 ? "Go on" : "Right";
    };
    $("#storyBtn").onclick = () => { S.click(); i++; if (i >= pages.length) { ov.hidden = true; res(); } else show(); };
    ov.hidden = false; show();
  });
}
function sheet(html, bind) {
  $("#sheetBody").innerHTML = html;
  $("#sheet").hidden = false;
  bind && bind($("#sheetBody"));
}
const closeSheet = () => { $("#sheet").hidden = true; };
$("#sheetX").onclick = closeSheet;
$("#sheet").addEventListener("click", (e) => { if (e.target.id === "sheet") closeSheet(); });

// ---- cards ----
function cardHTML(c, { small = false, back = false, extra = "" } = {}) {
  if (back) return `<div class="card back ${small ? "small" : ""} ${extra}"></div>`;
  const lv = E.levelOf(c), next = E.nextLevelAt(c), prev = E.LEVELS[lv - 1];
  const pct = next ? Math.round(((c.xp - prev) / (next - prev)) * 100) : 100;
  const wild = c.stamp === "wild" || c.abs.includes("key");
  return `<div class="card ${c.mark} ${small ? "small" : ""} ${wild ? "wild" : ""} ${extra}" data-uid="${c.uid}">
    <div class="xp"><i style="width:${pct}%"></i></div>
    <span class="v">${c.abs.includes("copy") ? "=" : c.val}</span>
    <div class="g">${GLYPH[c.mark]}</div>
    ${c.stamp ? `<i class="st" style="background:${STAMPS[c.stamp].col}" title="${STAMPS[c.stamp].name}"></i>` : ""}
    ${c.abs.length ? `<span class="ab">${"★".repeat(c.abs.length)}</span>` : ""}
    ${lv > 1 ? `<span class="lv">${"<i></i>".repeat(lv - 1)}</span>` : ""}
    <span class="n">${esc(c.name)}</span></div>`;
}
function cardInfo(c) {
  const lv = E.levelOf(c), next = E.nextLevelAt(c);
  const bits = [];
  bits.push(`<b>${MARK[c.mark].name}</b>, value <b>${c.abs.includes("copy") ? "copies" : c.val}</b>.`);
  bits.push(`Level ${lv}${lv > 1 ? ` (+${E.chargeOf(c)} Current when it scores)` : ""}. Charge ${c.xp}${next ? ` / ${next} for the next level` : " (full)"}.`);
  for (const ab of c.abs) bits.push(`★ ${ABILITY[ab]}`);
  if (c.stamp) bits.push(`<span style="color:${STAMPS[c.stamp].col}">●</span> <b>${STAMPS[c.stamp].name}</b>: ${STAMPS[c.stamp].text}`);
  if (c.abs.includes("fusebox")) bits.push(`Scores left: ${3 - c.uses}.`);
  return bits.map((b) => `<div>${b}</div>`).join("");
}
function showCard(c, buttons = "", bind) {
  sheet(`<div style="display:flex;gap:12px;align-items:flex-start">${cardHTML(c, { small: true })}<div><h2>${esc(c.name)}</h2>${cardInfo(c)}</div></div><div class="row-btns">${buttons}</div>`, bind);
}
function deckPicker(title, sub, onPick, filter = () => true, selected = []) {
  const cards = [...run.deck].sort((a, b) => MARKS.indexOf(a.mark) - MARKS.indexOf(b.mark) || a.val - b.val);
  sheet(`<h2>${title}</h2><p class="sub">${sub}</p><div class="deck-grid">${cards.map((c) => cardHTML(c, { small: true, extra: (filter(c) ? "" : "off ") + (selected.includes(c.uid) ? "sel" : "") })).join("")}</div>`, (el) => {
    el.querySelectorAll(".card").forEach((n) => n.addEventListener("click", () => { const c = E.findCard(run, +n.dataset.uid); if (c && filter(c)) onPick(c); }));
  });
}

// ---- rigs, tokens, parts ----
function rigHTML(r, i) {
  if (!r) return `<div class="rig empty"><b>—</b><small>empty</small></div>`;
  const d = E.rigDef(r);
  return `<div class="rig ${r.custom ? "custom" : ""}" data-i="${i}"><b>${esc(d.name)}</b><small>${esc(shortRig(r))}</small></div>`;
}
function shortRig(r) {
  const d = E.rigDef(r);
  if (r.id === "compound") return `×${r.m || 1} V`;
  if (d.fx) return d.fx.map(([t, e, a]) => `${e === "mult" ? "×" + a : e === "cash" ? "£" + a : "+" + a}${e === "cur" ? "C" : e === "volt" ? "V" : e === "xp" ? "⚡" : e === "mult" ? "V" : ""} ${t}`).join(", ");
  return (d.text || "").split(".")[0];
}
function renderRigs(el, shop) {
  el.innerHTML = Array.from({ length: E.MAX_RIGS }, (_, i) => rigHTML(run.rigs[i], i)).join("");
  el.querySelectorAll(".rig[data-i]").forEach((n) => n.addEventListener("click", () => rigSheet(+n.dataset.i, shop)));
}
function rigSheet(i, shop) {
  const r = run.rigs[i], d = E.rigDef(r);
  sheet(`<h2>${esc(d.name)}</h2><p class="sub">${r.custom ? "Built by you at the workbench." : "Rig"} · slot ${i + 1} of ${E.MAX_RIGS}. Rigs work left to right, so order matters for × Voltage.</p><p>${E.rigText(r)}</p>
    <div class="row-btns"><button class="btn" id="mL" ${i ? "" : "disabled"}>◀ Move left</button><button class="btn" id="mR" ${i < run.rigs.length - 1 ? "" : "disabled"}>Move right ▶</button></div>
    ${shop ? `<div class="row-btns">${r.custom ? '<button class="btn" id="ren">Rename</button>' : ""}<button class="btn" id="sell">Pawn it for £${E.sellPrice(run, "rig", r)}</button></div>` : ""}`, (el) => {
    el.querySelector("#mL").onclick = () => { E.moveRig(run, i, -1); S.click(); save(); render(); rigSheet(i - 1, shop); };
    el.querySelector("#mR").onclick = () => { E.moveRig(run, i, 1); S.click(); save(); render(); rigSheet(i + 1, shop); };
    el.querySelector("#sell")?.addEventListener("click", () => { E.sell(run, "rig", i); S.coin(); save(); closeSheet(); render(); });
    el.querySelector("#ren")?.addEventListener("click", () => { const n = prompt("Name your rig", r.name); if (n && n.trim()) { r.name = n.trim().slice(0, 24); save(); render(); rigSheet(i, shop); } });
  });
}
function renderTokens(el, shop) {
  el.innerHTML = run.tokens.map((t, i) => `<span class="tok ${E.tokenUsable(run, i) ? "" : "off"}" data-i="${i}">${esc(TOKENS[t].name)}</span>`).join("") || `<span style="font-size:11px;color:var(--muted)">No tokens</span>`;
  el.querySelectorAll(".tok").forEach((n) => n.addEventListener("click", () => tokenSheet(+n.dataset.i, shop)));
}
function tokenSheet(i, shop) {
  const id = run.tokens[i], t = TOKENS[id], ok = E.tokenUsable(run, i);
  const where = t.when === "round" ? "Use it during an account." : t.when === "shop" ? "Use it in the pawnshop." : "Use it any time.";
  sheet(`<h2>${t.name}</h2><p class="sub">Token · ${where}</p><p>${t.text}${t.tune ? ` Now: ${KINDS[t.tune].name}s pay +${KINDS[t.tune].up[0]} Current and +${KINDS[t.tune].up[1]} Voltage more.` : ""}</p>
    <div class="row-btns"><button class="btn primary" id="use" ${ok ? "" : "disabled"}>Use it</button>${shop ? `<button class="btn" id="sell">Pawn for £1</button>` : ""}</div>`, (el) => {
    el.querySelector("#use").onclick = () => useToken(i);
    el.querySelector("#sell")?.addEventListener("click", () => { E.sell(run, "token", i); S.coin(); save(); closeSheet(); render(); });
  });
}
function useToken(i) {
  const id = run.tokens[i], t = TOKENS[id];
  const done = (ok, msg) => { if (ok) { S.buy(); toast(msg || `${t.name} used.`); save(); closeSheet(); render(); } else { S.bad(); toast("That won't work."); } };
  if (t.stamp) return deckPicker(t.name, "Choose a card to stamp.", (c) => done(E.useToken(run, i, c.uid), `${c.name} is now ${STAMPS[t.stamp].name}.`));
  if (id === "copier") return deckPicker("Copier", "Choose a card to copy.", (c) => done(E.useToken(run, i, c.uid), `Two ${c.name}s now.`));
  if (id === "solvent") return deckPicker("Solvent", `Choose a card to dissolve. (Your reel can't go under ${E.MIN_REEL}.)`, (c) => done(E.useToken(run, i, c.uid), `${c.name} dissolved.`));
  if (id === "spray") return deckPicker("Spray Can", "Choose a card to repaint.", (c) => {
    sheet(`<h2>Repaint ${esc(c.name)}</h2><div class="marks-pick">${MARKS.filter((m) => m !== c.mark).map((m) => `<button style="--mc:${MARK[m].col}" data-m="${m}">${GLYPH[m]}</button>`).join("")}</div>`, (el) => {
      el.querySelectorAll("button[data-m]").forEach((b) => (b.onclick = () => done(E.useToken(run, i, c.uid, b.dataset.m), `${c.name} is ${MARK[b.dataset.m].name} now.`)));
    });
  });
  done(E.useToken(run, i), t.tune ? `${KINDS[t.tune].name}s tuned to level ${run.tune[t.tune] + 1}.` : null);
}
const EFF_WORDS = { cur: "add Current", volt: "add Voltage", mult: "multiply Voltage", cash: "pay out cash", xp: "charge up the cards that scored" };
const partText = (p) => (p.kind === "trig" ? `When: ${TRIGS[p.id].text}` : `Do: ${EFF_WORDS[p.id]}`);

// ---- the street ----
function renderMap() {
  const b = E.blockOf(run);
  $("#street").innerHTML = `<p class="tower"><i>▲</i>VALE TOWER</p>` + STREET.map((bl, bi) => `<div class="block ${bi === b ? "now" : ""}"><h4>${bl.name}</h4><div class="stops">${bl.accounts.map((a, ai) => {
    const r = bi * 3 + ai, cls = r < run.round ? "done" : r === run.round ? "next" : "";
    return `<div class="stop ${cls} ${a.boss ? "boss" : ""}"><b>${esc(a.name)}</b>${r < run.round ? "blown" : DEMAND[bi][ai].toLocaleString("en-GB")}</div>`;
  }).join("")}</div></div>`).reverse().join("") + `<p class="tower" style="margin-top:4px">YOUR FRONT DOOR</p>`;
  const a = E.accountOf(run), target = Math.round(DEMAND[b][run.round % 3] * (1 + (run.loan || 0)));
  $("#mapInfo").innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><div><small style="color:var(--muted);letter-spacing:.12em">NEXT · ${esc(STREET[b].name.toUpperCase())}</small><div><b>${esc(a.name)}</b></div></div><div class="demand">${target.toLocaleString("en-GB")}</div></div>
    <div style="color:var(--muted);font-size:12px">Push ${target.toLocaleString("en-GB")} power through its fuse in ${4 + E.flag(run, "pulls")} pulls.${run.loan ? ` <span style="color:var(--red)">(+${Math.round(run.loan * 100)}%: you borrowed.)</span>` : ""}</div>
    ${a.rule ? `<div class="rule-line" style="margin-top:6px"><b>${esc(a.op)}:</b> ${RULES[a.rule]}</div>` : ""}
    <div style="margin-top:6px;font-size:12px;color:var(--muted)">Cash <b style="color:var(--gold)">£${run.cash}</b> · Reel ${run.deck.length} cards · Rigs ${run.rigs.length}/${E.MAX_RIGS}</div>`;
  setOp("VALE"); $("#opSub").textContent = "· Meridian Road";
}
$("#goBtn").onclick = async () => {
  if (busy || run.phase !== "map") return;
  S.click();
  const a = E.accountOf(run);
  if (a.rule === "arrears" && !run.flags.arrearsIntro) { run.flags.arrearsIntro = 1; await story(ARREARS_INTRO); }
  E.startAccount(run); save(); render();
  opLine("hello");
};
$("#deckBtn").onclick = () => deckView(false);
function deckView(shop) {
  deckPicker("Your reel", `${run.deck.length} cards. Every account, they're shuffled onto three reels.${shop ? " Tap a card to look at it or pawn it." : ""}`, (c) => {
    showCard(c, shop ? `<button class="btn" id="sell" ${run.deck.length > E.MIN_REEL ? "" : "disabled"}>Pawn it for £${E.sellPrice(run, "card", c)}</button>` : "", (el) => {
      el.querySelector("#sell")?.addEventListener("click", () => { if (E.sell(run, "card", c.uid)) { S.coin(); save(); render(); deckView(shop); } });
    });
  });
}

// ---- the machine ----
const reelsEl = $("#reels");
function cellCard(c, col, row, rd) {
  const hideCol = rd.blind === col && row >= 0 && row <= 2;
  const blur = rd.blur && rd.blur[0] === col && rd.blur[1] === row;
  return cardHTML(c, { back: hideCol || blur });
}
function reelEl(c) {
  const rd = run.rd, peek = E.peekRows(run);
  const reel = h(`<div class="reel ${rd.held[c] ? "held" : ""}" data-c="${c}"><div class="strip"></div></div>`);
  const strip = reel.querySelector(".strip");
  for (let r = -peek; r <= 2 + peek; r++) {
    const uid = E.cellUid(rd, c, r), card = E.findCard(run, uid);
    const cls = r < 0 ? "peek top" : r > 2 ? "peek bot" : "";
    const cell = h(`<div class="cell ${cls}" data-r="${r}">${card ? cellCard(card, c, r, rd) : ""}</div>`);
    if (peek > 1 && (r === -1 || r === 3)) cell.classList.remove("top", "bot");
    strip.append(cell);
  }
  reel.querySelectorAll(".cell .card[data-uid]").forEach((n) => n.addEventListener("click", () => { if (!busy) showCard(E.findCard(run, +n.dataset.uid)); }));
  return reel;
}
function renderReels() {
  const rd = run.rd;
  reelsEl.innerHTML = "";
  for (let c = 0; c < 3; c++) reelsEl.append(reelEl(c));
  // hold and nudge
  let btns = $(".reelbtns");
  if (!btns) { btns = h(`<div class="reelbtns"></div>`); $(".machine-wrap").append(btns); }
  const canTouch = rd.st === "spun" && !busy;
  btns.innerHTML = [0, 1, 2].map((c) => `<div><button data-n="-1" data-c="${c}" ${canTouch && rd.nudges > 0 && !rd.held[c] ? "" : "disabled"} aria-label="Nudge up">▲</button><button class="hold ${rd.held[c] ? "on" : ""}" data-h="${c}" ${canTouch && rd.respins > 0 ? "" : "disabled"}>HOLD</button><button data-n="1" data-c="${c}" ${canTouch && rd.nudges > 0 && !rd.held[c] ? "" : "disabled"} aria-label="Nudge down">▼</button></div>`).join("");
  btns.querySelectorAll("button[data-n]").forEach((b) => (b.onclick = () => doNudge(+b.dataset.c, +b.dataset.n)));
  btns.querySelectorAll("button[data-h]").forEach((b) => (b.onclick = () => { if (E.toggleHold(run, +b.dataset.h)) { S.hold(); save(); renderRound(); } }));
  // payline markers
  const rows = [...reelsEl.querySelectorAll('.reel[data-c="0"] .cell')].filter((x) => +x.dataset.r >= 0 && +x.dataset.r <= 2);
  const top = reelsEl.getBoundingClientRect().top;
  const lines = E.flag(run, "vlines") ? ["top", "mid", "bot", "dn", "up", "v", "a"] : ["top", "mid", "bot", "dn", "up"];
  const ys = {};
  rows.forEach((x) => { const b = x.getBoundingClientRect(); ys[x.dataset.r] = b.top - top + b.height / 2; });
  const pos = { top: ys[0], mid: ys[1], bot: ys[2], dn: (ys[0] || 0) - 16, up: (ys[2] || 0) + 16, v: (ys[0] || 0) + 16, a: (ys[2] || 0) - 16 };
  const lab = { top: "1", mid: "2", bot: "3", dn: "↘", up: "↗", v: "V", a: "Λ" };
  for (const side of ["#linesL", "#linesR"]) $(side).innerHTML = lines.map((l) => `<i data-l="${l}" style="top:${pos[l] + 8}px">${lab[l]}</i>`).join("");
}
function renderFuse() {
  const rd = run.rd;
  $("#accName").textContent = E.accountOf(run).name;
  $("#fuseN").textContent = fmt(rd.fuse);
  $("#targetN").textContent = rd.target.toLocaleString("en-GB");
  $("#fuseBar").style.width = Math.min(100, (rd.fuse / rd.target) * 100) + "%";
  $("#fuseGhost").style.width = Math.min(100, ((rd.fuse + rd.pend) / rd.target) * 100) + "%";
  const rule = rd.rule ? RULES[rd.rule] : null;
  $("#ruleLine").hidden = !rule; if (rule) $("#ruleLine").innerHTML = `<b>${esc(E.accountOf(run).op)}:</b> ${rule}`;
}
function renderCounters() {
  const rd = run.rd;
  $("#pullsN").textContent = rd.pulls; $("#respinsN").textContent = rd.respins; $("#nudgesN").textContent = rd.nudges;
  $("#cashN").textContent = "£" + run.cash;
  const out = E.dazeAt(run, "out"), peek = E.dazeAt(run, "peek"), blur = E.dazeAt(run, "blur");
  $("#dazePips").innerHTML = Array.from({ length: out }, (_, i) => `<i class="${i < rd.daze ? "on" : ""} ${i + 1 === peek || i + 1 === blur || i + 1 === out ? "mark" : ""}"></i>`).join("");
  document.documentElement.style.setProperty("--daze", Math.min(10, rd.daze));
}
function preview() {
  const rd = run.rd;
  if (rd.st !== "spun") return;
  if (rd.blind >= 0 || rd.blur) { setReadout("?", "?", "?"); return; }
  const s = E.scorePull(run);
  setReadout(fmt(s.CUR), fmtV(s.VOLT), fmt(s.power));
  $("#powN").style.opacity = ".7";
}
const fmtV = (v) => (v >= 1000 ? fmt(v) : Number.isInteger(v) ? String(v) : v.toFixed(1));
function setReadout(c, v, p) { $("#curN").textContent = c; $("#voltN").textContent = v; $("#powN").textContent = p; $("#powN").style.opacity = "1"; }
function renderControls() {
  const rd = run.rd, el = $("#controls");
  const B = (id, label, cls = "", dis = false) => `<button class="btn ${cls}" id="${id}" ${dis || busy ? "disabled" : ""}>${label}</button>`;
  let html = "";
  if (rd.st === "ready") {
    if (E.blackedOut(run)) html = `<p class="note">You're too dazed to pull again.</p>` + B("giveBtn", "Let them take you");
    else html += B("pullBtn", `PULL <small style="opacity:.75">(${rd.pullNo + 1} of ${rd.pullNo + rd.pulls})</small>`, "primary big", E.blackedOut(run));
  } else if (rd.st === "spun") {
    const nh = rd.held.filter(Boolean).length;
    html = B("respinBtn", `Respin${nh ? ` (${nh} held)` : ""}`, "", !E.canRespin(run)) + B("collectBtn", "COLLECT", "primary");
    if (rd.respins > 0 && !nh) html = `<p class="note">Hold the reels you like, then respin the rest. Or nudge.</p>` + html;
  } else if (rd.st === "scored") {
    if (rd.ga) {
      const a = E.findCard(run, rd.ga.a);
      html = `<div class="gamble">${cardHTML(a, { small: true })}<span class="vs">The next card from your reel will be…</span></div>` + B("loBtn", "LOWER") + B("hiBtn", "HIGHER");
      html = `<p class="note">Let it ride: <b>${fmt(rd.pend)}</b> becomes <b>${fmt(rd.pend * 2)}</b>, or nothing.${E.flag(run, "ties") ? " Ties win." : " A tie loses."}</p>` + html;
    } else {
      const canRide = rd.pend > 0 && rd.gx < 3;
      html = (canRide ? B("rideBtn", `Let it ride ×2`, "gold") : "") + B("bankBtn", `BANK ${fmt(rd.pend)}`, "primary");
    }
  } else if (rd.st === "out") {
    html = `<p class="note">Out of pulls, ${fmt(rd.target - rd.fuse)} short.</p>` + (rd.loaned ? "" : B("borrowBtn", "Borrow a pull (next demand +30%)", "gold")) + B("giveBtn", "Let them take you");
  } else if (rd.st === "won") {
    html = B("settleBtn", "FUSE BLOWN · collect", "primary big");
  }
  el.innerHTML = html;
  const on = (id, f) => { const b = el.querySelector("#" + id); if (b) b.onclick = f; };
  on("pullBtn", doPull); on("respinBtn", doRespin); on("collectBtn", doCollect); on("rideBtn", doRide); on("bankBtn", doBank);
  on("hiBtn", () => doGuess(true)); on("loBtn", () => doGuess(false)); on("borrowBtn", doBorrow); on("giveBtn", doGiveUp); on("settleBtn", doSettle);
}
function renderRound() {
  renderFuse(); renderCounters(); renderRigs($("#rigRow"), false); renderReels(); renderControls(); renderTokens($("#tokRow"), false);
  if (run.rd.st === "spun") preview(); else if (run.rd.st === "ready") setReadout(0, 0, 0);
}

// ---- pulling ----
async function spinAnim(cols) {
  // the reels blur, then stop one at a time, left to right
  const reels = [...reelsEl.querySelectorAll(".reel")];
  cols.forEach((c) => { const r = reels[c]; r.classList.add("spin"); r.querySelectorAll(".card").forEach((x) => x.outerHTML = cardHTML(E.findCard(run, run.deck[Math.floor(Math.random() * run.deck.length)].uid))); });
  const tick = setInterval(() => S.tick(), 60);
  await wait(420);
  for (const [i, c] of cols.entries()) {
    await wait(i ? 230 : 0);
    S.stop(i);
    const fresh = reelEl(c); reels[c].replaceWith(fresh); reels[c] = fresh;
    fresh.classList.add("land");
  }
  clearInterval(tick);
}
async function doPull() {
  if (busy) return;
  busy = true; startAudio(); S.lever();
  const ok = E.spin(run);
  if (!ok) { busy = false; return; }
  save();
  renderCounters(); renderControls();
  await spinAnim([0, 1, 2]);
  busy = false;
  if (run.rd.daze >= E.dazeAt(run, "blur")) S.gas();
  if (Math.random() < 0.35) opLine("spin");
  renderRound();
}
async function doRespin() {
  if (busy || !E.canRespin(run)) return;
  const cols = [0, 1, 2].filter((c) => !run.rd.held[c]);
  busy = true; S.lever();
  E.respin(run); save();
  renderCounters(); renderControls();
  await spinAnim(cols);
  busy = false;
  if (run.rd.daze >= E.dazeAt(run, "blur")) S.gas();
  renderRound();
}
function doNudge(c, d) {
  if (busy || !E.nudge(run, c, d)) return;
  S.nudge(); save();
  renderRound();
  const reel = reelsEl.querySelectorAll(".reel")[c];
  reel.classList.add(d > 0 ? "nudge-up" : "nudge-dn");
}

// The score, played back a line at a time.
function cellEl(c, r) { return reelsEl.querySelector(`.reel[data-c="${c}"] .cell[data-r="${r}"]`); }
function popAt(el, text, cls) { if (!el) return; const p = h(`<span class="pop ${cls}">${text}</span>`); el.append(p); setTimeout(() => p.remove(), 900); }
function drawLine(cells) {
  const base = reelsEl.getBoundingClientRect();
  const pts = cells.map(([c, r]) => { const b = cellEl(c, r).getBoundingClientRect(); return `${b.left - base.left + b.width / 2},${b.top - base.top + b.height / 2}`; }).join(" ");
  const svg = h(`<svg class="winsvg" style="top:0;height:${base.height}px;width:${base.width}px" viewBox="0 0 ${base.width} ${base.height}"><polyline points="${pts}"/></svg>`);
  reelsEl.append(svg);
  return svg;
}
async function doCollect() {
  if (busy) return;
  busy = true; fast = false; startAudio();
  const rd = run.rd;
  rd.blind = -1; rd.blur = null; renderReels(); // the face-down cards turn over
  const s = E.collect(run);
  save();
  renderControls();
  let cur = 0, volt = 1;
  setReadout(0, 1, 0);
  if (s.repo) { const n = cellEl(s.repo[0], s.repo[1])?.querySelector(".card"); n?.classList.add("repo"); S.bad(); await wait(500); }
  const bump = (id) => { const b = $(id); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); };
  for (const [li, st] of s.steps.entries()) {
    const svg = drawLine(st.cells);
    document.querySelectorAll(`[data-l="${st.line}"]`).forEach((x) => x.classList.add("lit"));
    st.cells.forEach(([c, r]) => cellEl(c, r)?.querySelector(".card")?.classList.add("lit"));
    const tag = h(`<span class="line-tag" style="top:${li % 2 ? 62 : 4}%">${KINDS[st.kind].name}${st.mark ? " · " + MARK[st.mark].name : ""}</span>`);
    reelsEl.append(tag);
    S.line(li);
    const k = E.kindPay(run, st.kind);
    cur += k.cur; volt += k.volt; $("#curN").textContent = fmt(cur); $("#voltN").textContent = fmtV(volt); bump("#curN"); bump("#voltN");
    await wait(320);
    for (const [bi, bit] of st.bits.entries()) {
      const el = cellEl(bit.cell[0], bit.cell[1]);
      popAt(el, `+${bit.cur}`, "c"); cur += bit.cur;
      if (bit.volt) { setTimeout(() => popAt(el, `+${bit.volt}V`, "v"), 120); volt += bit.volt; }
      if (bit.mult !== 1) setTimeout(() => popAt(el, `×${bit.mult}`, "m"), 220);
      if (bit.cash) { setTimeout(() => popAt(el, `£${bit.cash}`, "g"), 300); S.coin(); }
      $("#curN").textContent = fmt(cur); $("#voltN").textContent = fmtV(volt); bump("#curN");
      S.bit(bi + li * 3);
      await wait(170);
    }
    await wait(140);
    svg.remove(); tag.remove();
    st.cells.forEach(([c, r]) => cellEl(c, r)?.querySelector(".card")?.classList.remove("lit"));
  }
  for (const m of s.mults) { volt *= m; $("#voltN").textContent = fmtV(volt); bump("#voltN"); S.mult(); await wait(220); }
  for (const rs of s.rigSteps) {
    const chip = $("#rigRow").querySelectorAll(".rig")[rs.ri];
    chip?.classList.remove("fire"); void chip?.offsetWidth; chip?.classList.add("fire");
    cur += rs.cur; volt += rs.volt; volt *= rs.mult;
    if (rs.cur) popAt(chip, `+${rs.cur}C`, "c");
    if (rs.volt) popAt(chip, `+${rs.volt}V`, "v");
    if (rs.mult !== 1) { popAt(chip, `×${Math.round(rs.mult * 100) / 100}`, "m"); S.mult(); }
    if (rs.cash > 0) { popAt(chip, `£${rs.cash}`, "g"); S.coin(); }
    if (rs.cash < 0) popAt(chip, `−£${-rs.cash}`, "g");
    $("#curN").textContent = fmt(cur); $("#voltN").textContent = fmtV(volt); bump("#curN"); bump("#voltN");
    await wait(300);
  }
  $("#curN").textContent = fmt(s.CUR); $("#voltN").textContent = fmtV(s.VOLT);
  const pw = $("#powN");
  if (s.power > 0) {
    // count up
    const steps = 14;
    for (let i = 1; i <= steps; i++) { pw.textContent = fmt((s.power * i) / steps); S.tick(); await wait(28); }
    const big = s.power >= run.rd.target * 0.5;
    pw.classList.remove("huge"); void pw.offsetWidth; if (big) pw.classList.add("huge");
    S.power(big);
    if (big) opLine("big");
  } else { pw.textContent = "0"; S.zero(); opLine("zero"); }
  for (const u of s.levelled) { const el = reelsEl.querySelector(`.card[data-uid="${u}"]`)?.parentElement; popAt(el, "LEVEL UP", "l"); S.level(); await wait(200); }
  if (s.gone.length) toast(s.gone.map((u) => "A card burnt out.").join(" "));
  document.querySelectorAll("[data-l].lit").forEach((x) => x.classList.remove("lit"));
  busy = false;
  renderFuse(); renderCounters(); renderControls(); renderReels(); renderTokens($("#tokRow"), false);
  // nothing to ride: bank it straight away
  if (run.rd.pend <= 0) await doBank();
}
async function doRide() { if (busy) return; E.gambleStart(run); S.click(); save(); renderControls(); }
async function doGuess(hi) {
  if (busy) return;
  busy = true;
  hi ? S.hi() : S.lo();
  const r = E.gambleGuess(run, hi);
  save();
  const b = E.findCard(run, r.b) || run.deck[0];
  const box = $("#controls .gamble");
  box?.append(h(cardHTML(b, { small: true })));
  await wait(700);
  if (r.win) { S.power(true); toast(`${b.val} — ${r.tie ? "a tie, and ties win" : "right"}. Doubled: ${fmt(run.rd.pend)}`); }
  else { S.lose(); toast(`${b.val} — ${r.tie ? "a tie. The house takes ties" : "wrong"}. It's gone.`); }
  await wait(500);
  busy = false;
  renderFuse(); renderControls();
  if (run.rd.pend <= 0 || run.rd.gx >= 3) await doBank();
}
async function doBank() {
  const before = run.rd.fuse;
  const st = E.bank(run);
  save();
  renderFuse(); renderCounters();
  if (run.rd.fuse > before) S.coin();
  if (st === "won") { $(".fuse").classList.add("blown"); S.blow(); opLine("won"); await wait(900); $(".fuse").classList.remove("blown"); }
  if (st === "out") S.bad();
  renderControls(); renderReels();
  if (st === "ready") setReadout(0, 0, 0);
}
function doBorrow() { if (E.borrow(run)) { S.coin(); save(); toast("One more pull. The next account will want 30% more."); renderRound(); } }
async function doGiveUp() {
  opLine("lost"); S.lose();
  E.lose(run);
  mem.runs = (mem.runs || 0) + 1; saveMem(); save();
  await wait(1200);
  render();
}
async function doSettle() {
  if (busy) return;
  busy = true;
  const acc = E.accountOf(run);
  const pay = E.settleAccount(run);
  S.coin();
  toast(`£${pay.total}: £${pay.base} for the fuse${pay.pulls ? `, £${pay.pulls} for pulls to spare` : ""}${pay.over ? `, £${pay.over} for overloading it` : ""}.${pay.vat ? " The Clone Vat made a copy." : ""}`, 2600);
  save();
  busy = false;
  if (run.phase === "won") return wonRun();
  if (acc.boss && run.phase === "salvage") say(`${acc.op} is down. Its kit is all over the pavement.`, "VALE");
  render();
}

// ---- the pawnshop ----
function slotHTML(sl, i) {
  const can = E.canBuy(run, i);
  let body = "";
  if (sl.type === "rig") { const d = RIGS[sl.id]; body = `<div class="info"><em>Rig</em><b>${esc(d.name)}</b>${E.rigText({ id: sl.id, m: 1 })}</div>`; }
  if (sl.type === "card") { const c = { ...CARDS[sl.id], uid: -1, id: sl.id, abs: CARDS[sl.id].ab ? [CARDS[sl.id].ab] : [], stamp: CARDS[sl.id].stamp || null, xp: 0, uses: 0 }; body = `${cardHTML(c, { small: true })}<div class="info"><em>Card</em><b>${esc(c.name)}</b>${MARK[c.mark].name} ${c.val}${c.abs.length ? ". " + ABILITY[c.abs[0]] : ""}</div>`; }
  if (sl.type === "token") { const t = TOKENS[sl.id]; body = `<div class="info"><em>Token</em><b>${esc(t.name)}</b>${t.text}</div>`; }
  if (sl.type === "part") body = `<div class="info"><em>Part · ${sl.kind === "trig" ? "trigger" : "effect"}</em><b>${sl.kind === "trig" ? "When…" : "Do…"}</b>${partText(sl)}</div>`;
  return `<div class="slot slot-${sl.type} ${sl.sold ? "sold" : ""} ${can ? "" : "cant"}" data-i="${i}">${body}<span class="price">£${sl.cost}</span></div>`;
}
function renderShop() {
  const s = run.shop;
  $("#shopCash").textContent = "£" + run.cash;
  $("#shopSlots").innerHTML = s.slots.map(slotHTML).join("");
  $("#shopSlots").querySelectorAll(".slot").forEach((n) => n.addEventListener("click", () => {
    const i = +n.dataset.i, sl = s.slots[i];
    if (E.buy(run, i)) { S.buy(); save(); render(); toast(`Bought.`); return; }
    S.bad();
    toast(run.cash < sl.cost ? "Not enough cash." : sl.type === "rig" ? "No room for another rig. Pawn one first." : sl.type === "token" ? "You can only carry 3 tokens." : "You can only carry 4 parts.");
  }));
  $("#rerollBtn").textContent = `Restock (£${s.rr})`;
  $("#rerollBtn").disabled = run.cash < s.rr;
  renderRigs($("#shopRigs"), true);
  renderTokens($("#shopToks"), true);
  $("#shopParts").innerHTML = run.parts.map((p, i) => `<span class="part ${p.kind}" data-i="${i}">${p.kind === "trig" ? "When: " + TRIGS[p.id].text : "Do: " + EFF_WORDS[p.id]}</span>`).join("");
  $("#shopParts").querySelectorAll(".part").forEach((n) => n.addEventListener("click", () => {
    const i = +n.dataset.i;
    sheet(`<h2>Part</h2><p>${partText(run.parts[i])}</p><p class="sub">Put a trigger and an effect together at the workbench to build your own rig.</p><div class="row-btns"><button class="btn" id="sell">Scrap it for £1</button></div>`, (el) => { el.querySelector("#sell").onclick = () => { E.sell(run, "part", i); S.coin(); save(); closeSheet(); render(); }; });
  }));
  // the workbench
  const trigs = run.parts.filter((p) => p.kind === "trig").length, effs = run.parts.filter((p) => p.kind === "eff").length;
  $("#bench").innerHTML = `<div class="tool"><b>Splice</b> · ${s.bench} left this visit<br>Pick a card to keep, then one to feed it. The keeper takes the other's abilities (two at most), its stamp and its charge. Same mark and value: it comes out levelled up.<button class="btn" id="spliceBtn" ${s.bench > 0 && run.deck.length > E.MIN_REEL ? "" : "disabled"}>Splice two cards</button></div>
    <div class="tool"><b>Build a rig</b> · ${trigs} trigger${trigs === 1 ? "" : "s"}, ${effs} effect${effs === 1 ? "" : "s"}<br>A trigger part and an effect part make a rig of your own design. Rarer triggers make stronger effects. Name it whatever you like.<button class="btn" id="craftBtn" ${trigs && effs && run.rigs.length < E.MAX_RIGS ? "" : "disabled"}>Build a rig</button></div>`;
  $("#spliceBtn").onclick = spliceFlow;
  $("#craftBtn").onclick = craftFlow;
}
function spliceFlow() {
  deckPicker("Splice: the keeper", "Choose the card that stays. It keeps its mark and value.", (a) => {
    deckPicker(`Splice into ${esc(a.name)}`, "Choose the card that goes in. It's gone after.", (b) => {
      const twins = a.mark === b.mark && a.val === b.val;
      const abs = [...a.abs]; for (const x of b.abs) if (!abs.includes(x) && abs.length < 2) abs.push(x);
      sheet(`<h2>Splice</h2><div style="display:flex;gap:8px;align-items:center;justify-content:center">${cardHTML(a, { small: true })}<b>+</b>${cardHTML(b, { small: true })}</div>
        <p>${esc(a.name)} keeps ${MARK[a.mark].name} ${a.val}${abs.length ? `, with ${abs.map((x) => "★ " + ABILITY[x]).join(" ")}` : ""}${!a.stamp && b.stamp ? `, stamped ${STAMPS[b.stamp].name}` : ""}, and ${a.xp + b.xp} charge.${twins ? " <b>Twins:</b> it comes out levelled up." : ""}</p>
        <div class="row-btns"><button class="btn" id="no">Not those</button><button class="btn primary" id="yes">Splice them</button></div>`, (el) => {
        el.querySelector("#no").onclick = closeSheet;
        el.querySelector("#yes").onclick = () => { const r = E.splice(run, a.uid, b.uid); if (r) { S.level(); save(); closeSheet(); render(); toast(r.twins ? `${r.card.name}: twins, levelled up.` : `${r.card.name} is done.`); } };
      });
    }, (c) => c.uid !== a.uid, [a.uid]);
  });
}
function craftFlow() {
  let ti = run.parts.findIndex((p) => p.kind === "trig"), ei = run.parts.findIndex((p) => p.kind === "eff");
  const draw = () => {
    const t = run.parts[ti], e = run.parts[ei], prev = E.craftPreview(t.id, e.id), nm = E.autoName(t.id, e.id);
    sheet(`<h2>Build a rig</h2><p class="sub">Pick one trigger and one effect.</p>
      <div class="part-row">${run.parts.map((p, i) => p.kind === "trig" ? `<span class="part trig ${i === ti ? "sel" : ""}" data-t="${i}">When: ${TRIGS[p.id].text}</span>` : "").join("")}</div>
      <div class="part-row">${run.parts.map((p, i) => p.kind === "eff" ? `<span class="part eff ${i === ei ? "sel" : ""}" data-e="${i}">Do: ${EFF_WORDS[p.id]}</span>` : "").join("")}</div>
      <p style="text-align:center;font-size:15px"><b>${E.rigText(prev)}</b></p>
      <p><input id="rigName" maxlength="24" value="${esc(nm)}" style="width:100%;padding:10px;border-radius:8px;border:1px solid var(--line);background:#0d0a10;color:var(--ink);font:inherit" aria-label="Rig name"></p>
      <div class="row-btns"><button class="btn primary" id="build">Build it</button></div>`, (el) => {
      el.querySelectorAll("[data-t]").forEach((n) => (n.onclick = () => { ti = +n.dataset.t; draw(); }));
      el.querySelectorAll("[data-e]").forEach((n) => (n.onclick = () => { ei = +n.dataset.e; draw(); }));
      el.querySelector("#build").onclick = () => { const r = E.craft(run, ti, ei, el.querySelector("#rigName").value.trim()); if (r) { S.level(); save(); closeSheet(); render(); toast(`${esc(r.name)} is bolted on.`); } };
    });
  };
  draw();
}
$("#rerollBtn").onclick = () => { if (E.reroll(run)) { S.buy(); save(); render(); } };
$("#reelBtn").onclick = () => deckView(true);
$("#leaveBtn").onclick = () => { S.click(); E.leaveShop(run); save(); render(); };

// ---- salvage, events, the end ----
function renderSalvage() {
  $("#salvage").innerHTML = run.salvage.map((s, i) => {
    if (s.type === "rig") return `<div class="slot slot-rig" data-i="${i}"><div class="info"><em>Rig</em><b>${esc(RIGS[s.id].name)}</b>${E.rigText({ id: s.id, m: 1 })}</div></div>`;
    if (s.type === "parts") return `<div class="slot slot-part" data-i="${i}"><div class="info"><em>Two parts</em><b>Build your own rig</b>${s.parts.map(partText).join("<br>")}</div></div>`;
    return `<div class="slot" data-i="${i}"><div class="info"><em>Token</em><b>${esc(TOKENS[s.id].name)}</b>${TOKENS[s.id].text}</div></div>`;
  }).join("");
  $("#salvage").querySelectorAll(".slot").forEach((n) => n.addEventListener("click", () => { E.takeSalvage(run, +n.dataset.i); S.buy(); save(); render(); }));
}
function renderEvent() {
  say(run.event === "gasmain" ? "Somewhere under the arcade, something is hissing." : "Between the bookmaker's and the arcade, the launderette is lit up and full.", "VALE");
  runEvent(run.event, $("#event"), (reward) => {
    E.endEvent(run, reward);
    run.flags["ev_" + (reward ? "won" : "skip")] = 1;
    if (reward?.text) toast(reward.text, 2600);
    save(); render();
  });
}
function renderEnd() {
  const won = run.phase === "won";
  $("#end").innerHTML = won
    ? `<p class="story-k">VALE · Meridian Road</p><h2>LIGHTS OUT</h2><p>Every fuse on Meridian Road is blown. The tower is still lit.</p><p><b>FLOOR 1 · THE TRADING FLOOR</b><br><span style="color:var(--muted)">To be continued.</span></p><p class="stats">Best pull ${fmt(run.stats.best)} · ${run.stats.pulls} pulls · ${run.stats.jackpots} jackpots</p>
       <div class="row-btns"><button class="btn primary" id="again">Walk Meridian Road again</button></div><div class="row-btns"><a class="btn ghost" href="/the-meridian/play/">↩ Back up to the bedsit</a><a class="btn ghost" href="/hadal/play/">🌊 Down to HADAL</a></div>`
    : `<p class="story-k">Collected</p><h2>BACK TO SLEEP</h2>${LOST.map((t) => `<p>${t}</p>`).join("")}<p class="stats">Reached ${esc(E.accountOf(run).name)} · best pull ${fmt(run.stats.best)}</p><div class="row-btns"><button class="btn primary" id="again">Wake up again</button></div>`;
  $("#again").onclick = () => newGame(false);
}
async function wonRun() {
  mem.wins = (mem.wins || 0) + 1; mem.runs = (mem.runs || 0) + 1; saveMem();
  try { const t = JSON.parse(localStorage.getItem("spindecks.trilogy") || "{}") || {}; t.vale = { ...(t.vale || {}), street: t.vale?.street || Date.now() }; localStorage.setItem("spindecks.trilogy", JSON.stringify(t)); } catch {}
  save();
  await story(ending());
  render();
}

// ---- the paytable ----
$("#payBtn").onclick = () => {
  if (!run) return;
  const rows = KIND_ORDER.slice().reverse().map((k) => { const p = E.kindPay(run, k); return `<tr><td><b>${KINDS[k].name}</b>${run.tune[k] ? ` <small style="color:var(--gold)">lv ${run.tune[k] + 1}</small>` : ""}<br><small style="color:var(--muted)">${KINDS[k].short}</small></td><td class="n c">+${p.cur}</td><td class="n vv">+${p.volt}</td></tr>`; }).join("");
  sheet(`<h2>Paytable</h2><p class="sub">A line pays if its three cards make one of these. Rows and both diagonals count. A card on two paying lines scores twice.</p>
    <table class="pt"><tr><td></td><td class="n c">Current</td><td class="n vv">Voltage</td></tr>${rows}</table>
    <p>Each card on a paying line adds its value to Current, +2 per level above 1. Voltage starts at 1. <b>Current × Voltage = Power.</b></p>
    <p><b>Daze.</b> +1 for every spin, +1 more for a respin. At ${E.dazeAt(run, "peek")} you can't see past the window. At ${E.dazeAt(run, "blur")} one card lands face down. At ${E.dazeAt(run, "out")} you can't pull again this account.</p>
    <p><b>Let it ride.</b> After a pull, call whether the next card from your reel is higher or lower than the one shown. Right: double. Wrong: nothing. Three times at most. Your reel's values are your odds.</p>
    <p><b>Stamps.</b> ${Object.values(STAMPS).map((s) => `<span style="color:${s.col}">●</span> ${s.name}: ${s.text}`).join(" ")}</p>`);
};
$("#muteBtn").onclick = () => { setMuted(!isMuted()); $("#muteBtn").setAttribute("aria-pressed", isMuted() ? "true" : "false"); };
$("#muteBtn").setAttribute("aria-pressed", isMuted() ? "true" : "false");
// a tap while the score is playing hurries it along
$("#roundView").addEventListener("pointerdown", () => { if (busy) fast = true; });

function render() {
  document.body.dataset.phase = run.phase;
  if (run.phase !== "round") document.documentElement.style.setProperty("--daze", 0);
  if (run.phase === "map") renderMap();
  if (run.phase === "round") renderRound();
  if (run.phase === "shop") renderShop();
  if (run.phase === "salvage") renderSalvage();
  if (run.phase === "event") renderEvent();
  if (run.phase === "over" || run.phase === "won") renderEnd();
}
window.addEventListener("resize", () => { if (run?.phase === "round" && !busy) renderReels(); });

async function newGame(first) {
  run = E.newRun();
  save();
  if (first || !mem.seenIntro) { await story(prologue()); await story(HOWTO); mem.seenIntro = 1; saveMem(); }
  render();
  say("Every fuse on Meridian Road, then the tower. Start with the bookmaker's.", "VALE");
}

// test hook
window.__vale = { run: () => run, E, busy: () => busy, render, setRun: (r) => { run = r; save(); render(); } };

(async () => {
  const ok = await checkAccess();
  if (!ok) return;
  const btn = $("#startBtn");
  const saved = loadRun();
  btn.disabled = false;
  btn.textContent = saved ? "Back to Meridian Road" : "Open the front door";
  btn.onclick = async () => {
    startAudio();
    $("#intro").hidden = true;
    if (saved) { run = saved; render(); if (run.phase === "round") opLine("hello"); else say("You're back. The tower noticed.", "VALE"); }
    else await newGame(!mem.seenIntro);
  };
})();
