// main.js — HADAL Milestone 1: one battle against MOTHER in Pod 7-Hadal.
// Renders the cabin and table, takes input, and plays back engine events.
import * as E from "./engine.js?v=m1a";
import { CARDS, SIGILS, ZONES } from "./cards.js?v=m1a";
import { LINES, ADA, greeting, loadMemory, saveMemory, pick } from "./mother.js?v=m1a";
import * as A from "./audio.js?v=m1a";
import { checkAccess } from "./access.js?v=m1a";

const $ = (s) => document.querySelector(s);
const body = document.body;
const els = {
  rowDeep: $("#rowDeep"), rowMother: $("#rowMother"), rowPlayer: $("#rowPlayer"),
  hand: $("#hand"), detail: $("#detail"), breath: $("#breath"), airFill: $("#airFill"), airPct: $("#airPct"),
  deckN: $("#deckN"), bubbleN: $("#bubbleN"), drawDeck: $("#drawDeck"), drawBubble: $("#drawBubble"),
  hold: $("#holdBtn"), ping: $("#pingBtn"), end: $("#endBtn"),
  motherText: $("#motherText"), adaText: $("#adaText"), lens: $("#lens"),
  bM: $("#ballastMother"), bP: $("#ballastPlayer"),
};

let S = null;          // battle state
let sel = null;        // selected hand index
let pingMode = false;
let busy = false;
let said = new Set();
const mem = loadMemory();

/* ---------- pixel sprites, drawn in code ---------- */
const spriteCache = new Map();
function sprite(id, zone) {
  const key = id + zone;
  if (spriteCache.has(key)) return spriteCache.get(key);
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r = E.rng(h >>> 0);
  const W = 4, H = 7, hue = ZONES[zone]?.hue || "#777";
  let rects = "";
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const centre = (x / (W - 1)) * 0.5 + (1 - Math.abs(y - 3) / 3.5) * 0.45;
      if (r() < centre) {
        rects += `<rect x="${3 - x}" y="${y}" width="1" height="1"/><rect x="${4 + x}" y="${y}" width="1" height="1"/>`;
      }
    }
  }
  const eyeY = 2 + Math.floor(r() * 2);
  const svg = `<svg viewBox="-1 -1 10 9" width="70%" shape-rendering="crispEdges" aria-hidden="true"><g fill="${hue}">${rects}</g><rect x="2" y="${eyeY}" width="1" height="1" fill="#f3c25a"/><rect x="5" y="${eyeY}" width="1" height="1" fill="#f3c25a"/></svg>`;
  spriteCache.set(key, svg);
  return svg;
}
const bubbleArt = `<svg viewBox="0 0 10 10" width="55%" aria-hidden="true"><circle cx="5" cy="5" r="4" fill="none" stroke="#fff" stroke-width=".7" opacity=".8"/><circle cx="3.6" cy="3.4" r="1" fill="#fff" opacity=".9"/></svg>`;

/* ---------- MOTHER's voice ---------- */
const queue = [];
let talking = false;
function speak(lines, { urgent = false } = {}) {
  const arr = Array.isArray(lines) ? lines : [lines];
  if (urgent) queue.length = 0;
  for (const l of arr) queue.push(l);
  while (queue.length > 4) queue.shift();
  if (!talking) nextLine();
}
async function nextLine() {
  const line = queue.shift();
  if (!line) { talking = false; els.lens.classList.remove("talking"); return; }
  talking = true;
  els.lens.classList.add("talking");
  A.say(line);
  els.motherText.textContent = "";
  for (let i = 0; i <= line.length; i++) {
    els.motherText.textContent = line.slice(0, i);
    await wait(line[i - 1] === "." ? 90 : 26);
  }
  await wait(Math.max(1100, line.length * 38));
  nextLine();
}
function once(key) { if (said.has(key)) return; said.add(key); speak(LINES[key]); }

let adaTimer;
function ada(lines) {
  els.adaText.textContent = pick(lines);
  els.adaText.hidden = false;
  clearTimeout(adaTimer);
  adaTimer = setTimeout(() => { els.adaText.hidden = true; }, 7000);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- rendering ---------- */
function boost(board, side, card) {
  if (!card || card.zone !== "Abyssal") return 0;
  return board[side].filter((c) => c && c.zone === "Abyssal").length >= 3 ? 1 : 0;
}

function cardEl(c, { side = "player", board = null } = {}) {
  const d = document.createElement("div");
  const def = CARDS[c.id] || {};
  d.className = "card" + (side === "mother" ? " foe" : "") + (c.id === "bubble" ? " bubble" : "") + (c.zone === "Drowned" ? " drowned" : "") + (c.phantom ? " phantom" : "");
  const pw = c.power + (board ? boost(board, side, c) : 0);
  const sig = c.sigils.map((s) => `<span title="${SIGILS[s].name}">${SIGILS[s].glyph}</span>`).join("");
  d.innerHTML =
    `<span class="band" style="background:${ZONES[c.zone]?.hue || "#777"}"></span>` +
    `<span class="name">${c.name}</span>` +
    `<span class="cost">${"<i></i>".repeat(c.cost)}</span>` +
    `<span class="art">${c.id === "bubble" ? bubbleArt : c.phantom ? "?" : sprite(c.id, c.zone)}</span>` +
    `<span class="sig">${sig}</span>` +
    `<span class="stats"><span class="pw${pw > (def.power ?? pw) ? " boost" : ""}">${pw}</span><span class="hp${c.hp < c.maxHp ? " hurt" : ""}">${c.hp}</span></span>`;
  d.setAttribute("aria-label", `${c.name}, cost ${c.cost}, power ${pw}, health ${c.hp}${c.sigils.length ? ", " + c.sigils.map((s) => SIGILS[s].name).join(", ") : ""}`);
  return d;
}

function describe(c) {
  if (!c) return "";
  const sig = c.sigils.map((s) => `<b>${SIGILS[s].name}</b>: ${SIGILS[s].text}`).join(" ");
  const flav = c.phantom ? "It flickers when you look at it." : CARDS[c.id]?.flavour || "";
  return `<b>${c.name}</b> · ${c.cost} Breath · ${c.power}/${c.hp} · ${c.zone}${sig ? "<br>" + sig : ""}${flav ? `<br><i>${flav}</i>` : ""}`;
}

function renderBoard(snap = null) {
  const board = snap ? snap.board : S.board;
  const ballast = snap ? snap.ballast : S.ballast;
  // Deep row
  els.rowDeep.innerHTML = "";
  for (let l = 0; l < E.LANES; l++) {
    const slot = document.createElement("div");
    slot.className = "slot";
    const view = deepViewFor(board, l);
    const c = board.deep[l];
    if (view === "card" && c) slot.appendChild(cardEl(c, { side: "mother" }));
    else if (view === "blip") slot.innerHTML = `<span class="blip" title="Something is coming"></span>`;
    else if (view === "static") slot.innerHTML = `<span class="static" title="Your sonar is too weak to tell"></span>`;
    if (pingMode && !S.pinged[l]) slot.classList.add("pingable");
    slot.addEventListener("click", () => onDeep(l));
    els.rowDeep.appendChild(slot);
  }
  for (const [side, row] of [["mother", els.rowMother], ["player", els.rowPlayer]]) {
    row.innerHTML = "";
    for (let l = 0; l < E.LANES; l++) {
      const slot = document.createElement("div");
      slot.className = "slot";
      slot.dataset.lane = l;
      const c = board[side][l];
      if (c) slot.appendChild(cardEl(c, { side, board }));
      if (S.ink[side][l]) slot.classList.add("inked");
      if (side === "player" && sel !== null && E.canPlay(S, sel, l)) slot.classList.add("target");
      slot.addEventListener("click", () => onSlot(side, l));
      row.appendChild(slot);
    }
  }
  renderBallast(els.bM, ballast.mother);
  renderBallast(els.bP, ballast.player);
}

function deepViewFor(board, l) {
  const c = board.deep[l];
  const lit = S.pinged[l] || (board.player[l] && board.player[l].sigils.includes("biolum"));
  if (lit) return c ? "card" : "empty";
  if (S.air <= 40) return "static";
  return c ? "blip" : "empty";
}

function renderBallast(el, n) {
  const cells = el.querySelector(".cells");
  cells.innerHTML = "";
  for (let i = 0; i < E.BALLAST_MAX; i++) {
    const c = document.createElement("span");
    c.className = "cell" + (i < n ? " on" : "");
    cells.appendChild(c);
  }
  el.classList.toggle("danger", n >= E.BALLAST_MAX - 2);
}

function renderControls() {
  const bonus = Math.max(0, S.breath - Math.min(S.turn, E.BREATH_MAX));
  els.breath.innerHTML = S.breath ? Array.from({ length: S.breath }, (_, i) => `<i class="${i >= S.breath - bonus ? "bonus" : ""}"></i>`).join("") : `<span class="none">none</span>`;
  els.airFill.style.width = S.air + "%";
  els.airPct.textContent = S.air + "%";
  els.deckN.textContent = S.deck.length;
  els.bubbleN.textContent = S.bubbles;
  const drawing = S.phase === "draw";
  els.drawDeck.disabled = !drawing || !S.deck.length;
  els.drawBubble.disabled = !drawing || !S.bubbles;
  els.drawDeck.classList.toggle("callout", drawing && !!S.deck.length);
  els.drawBubble.classList.toggle("callout", drawing && !!S.bubbles);
  els.hold.disabled = S.phase !== "main";
  els.ping.disabled = S.phase !== "main" || S.breath < E.PING_COST;
  els.ping.classList.toggle("active", pingMode);
  els.end.disabled = S.phase !== "main";
  els.end.textContent = drawing ? "Draw first" : "End turn";
}

function renderHand() {
  els.hand.innerHTML = "";
  S.hand.forEach((c, i) => {
    const d = cardEl(c);
    if (i === sel) d.classList.add("sel");
    if (S.phase === "main" && c.cost > S.breath) d.classList.add("poor");
    d.addEventListener("click", () => onHand(i, d));
    els.hand.appendChild(d);
  });
}

function renderAll() {
  renderBoard();
  renderControls();
  renderHand();
  applyAir();
}

function applyAir() {
  body.classList.toggle("air-60", S.air <= 60);
  body.classList.toggle("air-40", S.air <= 40);
  body.classList.toggle("air-20", S.air <= 20);
  A.setAir(S.air);
}

function slotEl(side, lane) {
  const row = side === "mother" ? els.rowMother : side === "player" ? els.rowPlayer : els.rowDeep;
  return row.children[lane];
}
function floatText(el, text, good = false) {
  if (!el) return;
  const f = document.createElement("span");
  f.className = "float" + (good ? " good" : "");
  f.textContent = text;
  el.appendChild(f);
  setTimeout(() => f.remove(), 950);
}

/* ---------- input ---------- */
function onHand(i, el) {
  if (busy || S.result) return;
  pingMode = false;
  const c = S.hand[i];
  els.detail.innerHTML = describe(c);
  if (S.phase === "draw") { speak("Draw first, Occupant.", { urgent: true }); return; }
  if (c.cost > S.breath) {
    el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
    els.detail.innerHTML = describe(c) + `<br>Not enough Breath. Pop a Bubble or hold your breath.`;
    sel = null; renderBoard(); return;
  }
  sel = sel === i ? null : i;
  renderBoard(); renderHand();
}

async function onSlot(side, lane) {
  if (busy || S.result) return;
  const c = S.board[side][lane];
  if (side === "player" && sel !== null) {
    if (!E.canPlay(S, sel, lane)) return;
    const ev = E.play(S, sel, lane);
    sel = null;
    await playback(ev);
    return;
  }
  if (side === "player" && c && c.id === "bubble" && S.phase === "main") {
    await playback(E.pop(S, lane));
    return;
  }
  els.detail.innerHTML = describe(c);
}

async function onDeep(lane) {
  if (busy || S.result) return;
  if (pingMode) {
    pingMode = false;
    await playback(E.ping(S, lane));
    return;
  }
  const view = deepViewFor(S.board, lane);
  if (view === "card") els.detail.innerHTML = describe(S.board.deep[lane]);
  else if (view === "blip") els.detail.innerHTML = "Something is coming up this lane. Use <b>Sonar</b> to see what.";
  else if (view === "static") els.detail.innerHTML = "Your sonar can't make it out. The air is too thin.";
  else els.detail.innerHTML = "Nothing in the Deep here. For now.";
}

els.drawDeck.addEventListener("click", () => !busy && playback(E.draw(S, "deck")));
els.drawBubble.addEventListener("click", () => !busy && playback(E.draw(S, "bubble")));
els.hold.addEventListener("click", async () => {
  if (busy) return;
  if (S.air <= E.HOLD_COST && !confirm("That's the last of the air. Hold your breath anyway?")) return;
  await playback(E.holdBreath(S));
});
els.ping.addEventListener("click", () => {
  if (busy) return;
  pingMode = !pingMode; sel = null;
  els.detail.innerHTML = pingMode ? "Sonar ready: tap a lane in the Deep (the top row) to reveal it. Costs 1 Breath." : "";
  renderAll();
});
els.end.addEventListener("click", async () => {
  if (busy) return;
  sel = null; pingMode = false;
  await playback(E.endTurn(S));
});

/* ---------- event playback ---------- */
const DELAY = { attack: 260, hit: 340, ballast: 520, die: 320, miss: 360, surface: 280, queue: 160, spawn: 180, grow: 160, implode: 380, lured: 300, phase: 420 };

async function playback(events) {
  if (!events.length) { renderAll(); return; }
  busy = true; body.classList.add("busy");
  const animated = events.some((e) => e.type === "attack" || e.type === "surface");
  for (const ev of events) {
    if (animated) renderBoard(ev.snap);
    react(ev);
    if (animated && DELAY[ev.type]) await wait(DELAY[ev.type]);
  }
  els.lens.classList.remove("watch");
  busy = false; body.classList.remove("busy");
  renderAll();
  if (S.result) finish();
}

function react(ev) {
  switch (ev.type) {
    case "draw":
      if (ev.source === "bubble") A.sfx.bubble();
      if (ev.card.talks) ada(ADA.hand);
      once("firstDraw");
      break;
    case "phantom": once("phantom"); break;
    case "vanish": A.sfx.miss(); once("vanish"); break;
    case "play":
      A.sfx.play();
      if (ev.card.id === "bubble") once("firstBubble"); else once("firstPlay");
      if (ev.card.talks) ada(ADA.play);
      break;
    case "pop": A.sfx.bubble(); floatText(slotEl("player", ev.lane), "+1 Breath", true); break;
    case "hold":
      A.sfx.breath(); once("firstHold");
      if (ev.air <= 60) once("air60");
      if (ev.air <= 40) { once("air40"); ada(ADA.lowAir); }
      if (ev.air <= 20) once("air20");
      break;
    case "ping":
      A.sfx.ping(); once("firstPing");
      if (ev.card && ev.card.id === "occupant") once("occupant");
      break;
    case "phase":
      if (ev.who === "mother") els.lens.classList.add("watch");
      break;
    case "attack": {
      const card = slotEl(ev.side, ev.lane)?.querySelector(".card");
      if (card) card.classList.add(ev.side === "player" ? "attacking-up" : "attacking-down");
      break;
    }
    case "lured": once("lured"); break;
    case "hit": {
      const slot = slotEl(ev.side, ev.lane);
      slot?.classList.add("flash"); setTimeout(() => slot?.classList.remove("flash"), 300);
      slot?.querySelector(".card")?.classList.add("hit");
      floatText(slot, ev.amount ? "-" + ev.amount : "0");
      A.sfx.hit();
      if (ev.side === "player" && ev.snap.board.player[ev.lane]?.talks) ada(ADA.hit);
      break;
    }
    case "miss": A.sfx.miss(); floatText(slotEl(ev.side, ev.lane), "miss", true); break;
    case "ink": once("ink"); break;
    case "die":
      A.sfx.die();
      if (ev.side === "mother") once("firstKill"); else once("firstLoss");
      if (ev.card.talks) ada(ADA.die);
      break;
    case "grow": floatText(slotEl(ev.side, ev.lane), "+1/+1", true); break;
    case "implode": once("implode"); break;
    case "siphon": floatText(slotEl("player", ev.lane), "+1 next turn", true); break;
    case "carry": break;
    case "ballast": {
      A.sfx.ballast();
      once("firstBallast");
      const el = ev.side === "mother" ? els.bM : els.bP;
      floatText(el, "+" + ev.amount);
      if (ev.side === "mother" && ev.snap.ballast.mother >= 6) once("motherLow");
      if (ev.side === "player" && ev.snap.ballast.player >= 6) once("playerLow");
      break;
    }
    case "surface": A.sfx.echo(); break;
  }
}

/* ---------- battle flow ---------- */
function newGame(first) {
  S = E.newBattle();
  said = new Set();
  sel = null; pingMode = false;
  body.classList.remove("air-60", "air-40", "air-20");
  $("#endScreen").hidden = true;
  renderAll();
  speak(first ? greeting(mem) : ["The table is reset. Breathe in. Breathe out. Draw."], { urgent: true });
}

function finish() {
  const r = S.result, blackout = S.cause === "blackout";
  mem.battles++;
  if (r === "win") mem.wins++; else mem.losses++;
  if (blackout) mem.blackouts++;
  mem.last = blackout ? "blackout" : r;
  mem.lastAt = Date.now();
  saveMemory(mem);
  if (r === "win") A.sfx.win(); else A.sfx.lose();
  speak(LINES[blackout ? "blackout" : r], { urgent: true });
  setTimeout(() => {
    $("#endKicker").textContent = `Exercise ${mem.battles} · turn ${S.turn}`;
    $("#endTitle").textContent = r === "win" ? "MOTHER SINKS" : blackout ? "BLACKOUT" : "YOU SINK";
    $("#endText").textContent = r === "win"
      ? "Her ballast is full. The lens dims, just for a moment. Somewhere below the floor, something turns over in its sleep."
      : blackout
        ? "The air runs out. The last thing you see is the amber lens, very close, watching."
        : "Water fills your ballast. The pod tilts. MOTHER is already shuffling.";
    $("#endStats").textContent = `Air left ${S.air}% · creatures lost ${S.stats.lost} · MOTHER's lost ${S.stats.kills} · record ${mem.wins}–${mem.losses}`;
    $("#endScreen").hidden = false;
    $("#againBtn").focus();
  }, 2600);
}

$("#againBtn").addEventListener("click", () => newGame(false));

$("#voiceBtn").setAttribute("aria-pressed", String(A.isVoiceOn()));
$("#muteBtn").setAttribute("aria-pressed", String(!A.isMuted()));
$("#voiceBtn").addEventListener("click", (e) => e.currentTarget.setAttribute("aria-pressed", String(A.toggleVoice())));
$("#muteBtn").addEventListener("click", (e) => e.currentTarget.setAttribute("aria-pressed", String(!A.toggleMute())));

/* ---------- the room: porthole, idling, leaving ---------- */
function porthole() {
  const air = S ? S.air : 100;
  setTimeout(() => {
    const p = document.querySelector(".porthole");
    p.classList.remove("passing"); void p.offsetWidth; p.classList.add("passing");
    porthole();
  }, (air <= 40 ? 9000 : 20000) + Math.random() * 25000);
}

let lastInput = Date.now(), lastIdle = 0;
window.addEventListener("pointerdown", () => { lastInput = Date.now(); });
setInterval(() => {
  if (!S || S.result || busy || document.hidden) return;
  const now = Date.now();
  if (now - lastInput > 45000 && now - lastIdle > 60000) { lastIdle = now; speak(pick(LINES.idle)); }
}, 5000);

const realTitle = document.title;
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { hiddenAt = Date.now(); document.title = "come back…"; A.hush(); }
  else {
    document.title = realTitle;
    if (S && !S.result && Date.now() - hiddenAt > 10000) speak(pick(LINES.back));
  }
});
window.addEventListener("pagehide", () => {
  if (S && !S.result && S.turn > 1) { mem.last = "quit"; mem.lastAt = Date.now(); saveMemory(mem); }
});

/* ---------- boot ---------- */
(async () => {
  const ok = await checkAccess();
  if (!ok) return;
  const btn = $("#startBtn");
  btn.disabled = false;
  btn.textContent = "Press to breathe";
  btn.addEventListener("click", () => {
    A.start();
    $("#intro").hidden = true;
    newGame(true);
    porthole();
  }, { once: true });
})();
