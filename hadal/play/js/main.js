// main.js — HADAL: the 3D pod, the card table, and MOTHER.
// You sit at the table to play. Stand up to look around the cabin.
import * as E from "./engine.js?v=m2c";
import { CARDS, SIGILS } from "./cards.js?v=m2c";
import { LINES, ADA, SPOT_TEXT, greeting, loadMemory, saveMemory, pick } from "./mother.js?v=m2c";
import * as A from "./audio.js?v=m2c";
import { checkAccess } from "./access.js?v=m2c";
import { initWorld, W, buildProps, SPOTS, FACINGS, moveCamera, snapCamera, seatedPose, tween, headingNow } from "./world.js?v=m2c";
import * as TB from "./table.js?v=m2c";

const $ = (s) => document.querySelector(s);
const body = document.body;
const ui = {
  motherText: $("#motherText"), adaText: $("#adaText"), hint: $("#hint"), detail: $("#detail"),
  breath: $("#breath"), air: $("#airPct"), deck: $("#deckN"), bubbles: $("#bubbleN"),
  stand: $("#standBtn"), sit: $("#sitBtn"), left: $("#leftBtn"), right: $("#rightBtn"), back: $("#backBtn"),
  hud: $("#hud"), nav: $("#nav"),
};

let S = null;
let sel = null;          // selected hand index
let hoverIdx = null;
let pingMode = false;
let busy = false;
let said = new Set();
let mode = "intro";      // intro | seated | standing | spot
let facing = 0;
const mem = loadMemory();

/* ---------- MOTHER's voice ---------- */
const queue = [];
let talking = false;
function speak(lines, { urgent = false } = {}) {
  const arr = Array.isArray(lines) ? lines : [lines];
  if (urgent) { queue.length = 0; A.hush(); }
  for (const l of arr) queue.push(l);
  while (queue.length > 4) queue.shift();
  if (!talking) nextLine();
}
async function nextLine() {
  const line = queue.shift();
  if (!line) { talking = false; return; }
  talking = true;
  A.say(line);
  ui.motherText.textContent = "";
  for (let i = 0; i <= line.length; i++) {
    ui.motherText.textContent = line.slice(0, i);
    await wait(line[i - 1] === "." ? 90 : 24);
  }
  await wait(Math.max(1100, line.length * 38));
  nextLine();
}
function once(key) { if (said.has(key)) return; said.add(key); speak(LINES[key]); }
let adaTimer;
function ada(lines) {
  ui.adaText.textContent = pick(lines);
  ui.adaText.hidden = false;
  clearTimeout(adaTimer);
  adaTimer = setTimeout(() => { ui.adaText.hidden = true; }, 7000);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- describing things ---------- */
function describe(c) {
  if (!c) return "";
  const sig = c.sigils.map((s) => `<b>${SIGILS[s].name}</b>: ${SIGILS[s].text}`).join(" ");
  const flav = c.phantom ? "It flickers when you look at it." : CARDS[c.id]?.flavour || "";
  return `<b>${c.name}</b> · ${c.cost} Breath · ${c.power} attack / ${c.hp} health · ${c.zone}${sig ? "<br>" + sig : ""}${flav ? `<br><i>${flav}</i>` : ""}`;
}
function findCard(uid) {
  for (const side of ["player", "mother", "deep"]) for (let l = 0; l < 4; l++) { const c = S.board[side][l]; if (c && c.uid === uid) return { card: c, side, lane: l }; }
  const i = S.hand.findIndex((c) => c.uid === uid);
  return i >= 0 ? { card: S.hand[i], side: "hand", lane: i } : null;
}
const viewFor = (board) => (l) => {
  const c = board.deep[l];
  const lit = S.pinged[l] || (board.player[l] && board.player[l].sigils.includes("biolum"));
  if (lit) return c ? "card" : "empty";
  if (S.air <= 40) return "static";
  return c ? "blip" : "empty";
};

/* ---------- syncing the table to the state ---------- */
function hintNow() {
  if (!S || S.result) return "";
  if (mode === "standing") return "Drag to look around. Tap something to go and look closer. Tap the table to sit.";
  if (mode === "spot") return "";
  if (busy) return S.phase === "resolve" ? "…" : "";
  if (S.phase === "draw") return "Draw: tap your deck, or the Bubble jar.";
  if (pingMode) return "Sonar: tap a lane in the Deep (the far row). 1 Breath.";
  if (sel !== null) return "Tap one of your empty slots to play it.";
  return "Play a card, pop a Bubble, or pull the lever to end your turn.";
}

function refresh({ cards = true } = {}) {
  if (!S) return;
  if (cards) TB.syncBoard(S.board, viewFor(S.board));
  TB.layoutHand(S.hand, { sel, hover: hoverIdx, poor: (c) => S.phase === "main" && c.cost > S.breath, show: mode === "seated" });
  TB.setCounts(S.deck.length, S.bubbles);
  TB.setAir(S.air);
  TB.setBallast("mother", S.ballast.mother);
  TB.setBallast("player", S.ballast.player);
  const targets = sel !== null && mode === "seated" ? [0, 1, 2, 3].filter((l) => E.canPlay(S, sel, l)) : [];
  const pingable = pingMode ? [0, 1, 2, 3].filter((l) => !S.pinged[l]) : [];
  TB.highlight({ targets, pingable, active: { end: S.phase === "main" && !busy && mode === "seated", draw: S.phase === "draw" && !busy } });
  // HUD
  const base = Math.min(S.turn, E.BREATH_MAX);
  ui.breath.innerHTML = S.breath ? Array.from({ length: S.breath }, (_, i) => `<i class="${i >= base ? "bonus" : ""}"></i>`).join("") : `<span class="none">none</span>`;
  ui.air.textContent = S.air + "%";
  ui.deck.textContent = S.deck.length;
  ui.bubbles.textContent = S.bubbles;
  ui.hint.textContent = hintNow();
  body.classList.toggle("air-60", S.air <= 60);
  body.classList.toggle("air-40", S.air <= 40);
  body.classList.toggle("air-20", S.air <= 20);
  W.lampDim = S.air <= 20 ? 0.45 : S.air <= 40 ? 0.65 : S.air <= 60 ? 0.85 : 1;
  W.fog = S.air <= 40 ? 0.35 : S.air <= 60 ? 0.15 : 0;
  A.setAir(S.air);
  setNav();
}

function setNav() {
  body.dataset.mode = mode;
  W.lookMode = mode === "standing" ? "free" : mode === "seated" ? "seated" : "spot";
  ui.stand.hidden = mode !== "seated";
  ui.sit.hidden = mode !== "standing";
  ui.left.hidden = ui.right.hidden = mode !== "standing";
  ui.back.hidden = mode !== "spot";
  ui.hud.hidden = mode === "intro";
}

/* ---------- input ---------- */
async function act(events) { if (events.length) await playback(events); else refresh(); }

async function onPick(d) {
  if (!S || busy || S.result) return;
  if (mode === "standing") {
    if (d?.kind === "spot") return goSpot(d.spot);
    if (d && ["slot", "card", "deck", "bubble", "hold", "end", "sonar", "ballast", "air", "mother"].includes(d.kind)) return sitDown();
    return;
  }
  if (mode === "spot") return;
  if (!d) { if (sel !== null || pingMode) { sel = null; pingMode = false; refresh({ cards: false }); } return; }
  switch (d.kind) {
    case "card": {
      const f = findCard(d.uid);
      if (!f) return;
      if (f.side === "hand") return selectHand(f.lane);
      if (f.side === "deep") return pingMode ? doPing(f.lane) : showDeep(f.lane);
      if (f.side === "player" && f.card.id === "bubble" && S.phase === "main") { sel = null; return act(E.pop(S, f.lane)); }
      ui.detail.innerHTML = describe(f.card);
      return;
    }
    case "slot":
      if (d.side === "player" && sel !== null && E.canPlay(S, sel, d.lane)) { const ev = E.play(S, sel, d.lane); sel = null; return act(ev); }
      if (d.side === "deep") return pingMode ? doPing(d.lane) : showDeep(d.lane);
      return;
    case "deck": return act(E.draw(S, "deck"));
    case "bubble": return act(E.draw(S, "bubble"));
    case "hold": return holdBreath();
    case "end": return endTurn();
    case "sonar":
      if (S.phase !== "main" || S.breath < E.PING_COST) { ui.detail.innerHTML = "Sonar costs 1 Breath."; return; }
      pingMode = !pingMode; sel = null; refresh({ cards: false }); return;
    case "ballast": ui.detail.innerHTML = d.label + ` (${S.ballast[d.side]}/8)`; return;
    case "air": ui.detail.innerHTML = `Cabin air: ${S.air}%. Holding your breath spends it. It does not come back.`; return;
    case "mother": ui.detail.innerHTML = "<b>MOTHER</b>, the pod's caretaker. She runs the exercise. She is always watching."; once("touchLens"); return;
    case "spot": ui.detail.innerHTML = `${d.label}. Stand up to take a closer look.`; return;
  }
}

function onHover(d) {
  if (!S || mode !== "seated") return;
  let idx = null;
  if (d?.kind === "card") {
    const f = findCard(d.uid);
    if (f) {
      if (f.side === "hand") idx = f.lane;
      if (f.side !== "deep" || viewFor(S.board)(f.lane) === "card") ui.detail.innerHTML = describe(f.card);
    }
  } else if (d?.label) ui.detail.innerHTML = d.label;
  if (idx !== hoverIdx) { hoverIdx = idx; TB.layoutHand(S.hand, { sel, hover: hoverIdx, poor: (c) => S.phase === "main" && c.cost > S.breath, show: true }); }
}

function selectHand(i) {
  const c = S.hand[i];
  pingMode = false;
  ui.detail.innerHTML = describe(c);
  if (S.phase === "draw") { speak("Draw first, Occupant.", { urgent: true }); return; }
  if (c.cost > S.breath) {
    ui.detail.innerHTML = describe(c) + `<br>Not enough Breath. Pop a Bubble or turn the O2 valve.`;
    sel = null; A.sfx.miss(); refresh({ cards: false }); return;
  }
  sel = sel === i ? null : i;
  A.sfx.slide();
  refresh({ cards: false });
}

function showDeep(lane) {
  const v = viewFor(S.board)(lane);
  if (v === "card") ui.detail.innerHTML = describe(S.board.deep[lane]);
  else if (v === "blip") ui.detail.innerHTML = "Something is rising in this lane. Use the <b>sonar</b> set to see what.";
  else if (v === "static") ui.detail.innerHTML = "Your sonar can't make it out. The air is too thin.";
  else ui.detail.innerHTML = "Nothing in the Deep here. For now.";
}
async function doPing(lane) { pingMode = false; await act(E.ping(S, lane)); }
async function holdBreath() {
  if (S.phase !== "main") return;
  if (S.air <= E.HOLD_COST && !confirm("That's the last of the air. Turn the valve anyway?")) return;
  TB.turnValve(); A.sfx.valve();
  await act(E.holdBreath(S));
}
async function endTurn() {
  if (S.phase !== "main") { if (S.phase === "draw") speak("Draw first, Occupant.", { urgent: true }); return; }
  sel = null; pingMode = false;
  A.sfx.lever();
  await TB.pullLever();
  await act(E.endTurn(S));
}

/* ---------- getting up ---------- */
async function standUp() {
  if (busy || mode !== "seated" || !S || S.result) return;
  mode = "standing"; sel = null; pingMode = false; facing = 0;
  ui.detail.innerHTML = "";
  refresh({ cards: false });
  A.sfx.creak(); A.sfx.step();
  speak(pick(LINES.stand));
  busy = true; await moveCamera(SPOTS.stand.pos, FACINGS[0].at, 900); busy = false;
  refresh({ cards: false });
}
async function sitDown() {
  if (busy) return;
  mode = "seated"; setNav();
  A.sfx.step();
  busy = true;
  const p = seatedPose();
  await moveCamera(p.pos, p.at, 900);
  busy = false;
  speak(pick(LINES.sit));
  refresh();
}
async function turn(dir) {
  if (busy || mode !== "standing") return;
  facing = (nearestFacing() + dir + FACINGS.length) % FACINGS.length;
  busy = true; await moveCamera(SPOTS.stand.pos, FACINGS[facing].at, 600); busy = false;
  ui.hint.textContent = hintNow();
}
// the facing closest to where the camera is pointing now
function nearestFacing() {
  const h = headingNow(), [x0, , z0] = SPOTS.stand.pos;
  let best = 0, bd = 9;
  FACINGS.forEach((f, i) => {
    const fh = Math.atan2(f.at[0] - x0, -(f.at[2] - z0));
    let d = Math.abs(h - fh) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d;
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}
async function goSpot(spot) {
  if (busy) return;
  const s = SPOTS[spot];
  if (!s) return;
  mode = "spot";
  facing = Math.max(0, FACINGS.findIndex((f) => f.name === spot));
  setNav();
  A.sfx.step();
  busy = true; await moveCamera(s.pos, s.at, 1000); busy = false;
  ui.detail.innerHTML = SPOT_TEXT[spot] || "";
  ui.hint.textContent = "";
  if (spot === "porthole") W.port.pass();
  if (LINES[spot] && !said.has("spot:" + spot)) { said.add("spot:" + spot); speak(pick(LINES[spot])); }
}
async function backFromSpot() {
  if (busy || mode !== "spot") return;
  mode = "standing"; setNav();
  A.sfx.step();
  busy = true; await moveCamera(SPOTS.stand.pos, FACINGS[facing].at, 800); busy = false;
  ui.detail.innerHTML = "";
  refresh({ cards: false });
}

ui.stand.addEventListener("click", standUp);
ui.sit.addEventListener("click", sitDown);
ui.left.addEventListener("click", () => turn(-1));
ui.right.addEventListener("click", () => turn(1));
ui.back.addEventListener("click", backFromSpot);

window.addEventListener("keydown", (e) => {
  if (!S || mode === "intro" || e.target.closest("button, a") && (e.key === " " || e.key === "Enter")) return;
  const k = e.key.toLowerCase();
  if (mode === "seated") {
    if (k === "d") onPick({ kind: "deck" });
    else if (k === "b") onPick({ kind: "bubble" });
    else if (k === "h") onPick({ kind: "hold" });
    else if (k === "s") onPick({ kind: "sonar" });
    else if (k === "e" || k === "enter") onPick({ kind: "end" });
    else if (k === "escape" || k === "arrowdown") standUp();
    else if (/^[1-9]$/.test(k) && S.hand[+k - 1]) selectHand(+k - 1);
    else if (sel !== null && ["q", "w", "r", "t"].includes(k)) onPick({ kind: "slot", side: "player", lane: "qwrt".indexOf(k) });
  } else if (mode === "standing") {
    if (k === "arrowleft" || k === "a") turn(-1);
    else if (k === "arrowright") turn(1);
    else if (k === "arrowup" || k === "enter") { facing = nearestFacing(); const f = FACINGS[facing].name; f === "table" ? sitDown() : goSpot(f); }
    else if (k === "escape" || k === "arrowdown") sitDown();
  } else if (mode === "spot") {
    if (k === "escape" || k === "arrowdown" || k === "backspace") backFromSpot();
  }
});

/* ---------- event playback ---------- */
async function playback(events) {
  busy = true; body.classList.add("busy");
  ui.hint.textContent = hintNow();
  for (const ev of events) {
    const view = viewFor(ev.snap.board);
    switch (ev.type) {
      case "draw":
        A.sfx.slide();
        if (ev.source === "bubble") A.sfx.bubble();
        if (ev.card.talks) ada(ADA.hand);
        once("firstDraw");
        TB.layoutHand(S.hand, { sel: null, poor: () => false, show: true });
        break;
      case "phantom": once("phantom"); break;
      case "vanish": TB.vanishFromHand(ev.card.uid); A.sfx.miss(); once("vanish"); break;
      case "play":
        TB.layoutHand(S.hand, { sel: null, poor: () => false, show: true });
        await TB.syncBoard(ev.snap.board, view);
        if (ev.card.id === "bubble") once("firstBubble"); else once("firstPlay");
        if (ev.card.talks) ada(ADA.play);
        break;
      case "pop": A.sfx.bubble(); await TB.syncBoard(ev.snap.board, view, { ms: 200 }); break;
      case "hold":
        A.sfx.breath(); once("firstHold");
        TB.setAir(ev.air);
        if (ev.air <= 60) once("air60");
        if (ev.air <= 40) { once("air40"); ada(ADA.lowAir); }
        if (ev.air <= 20) once("air20");
        break;
      case "ping":
        A.sfx.ping(); once("firstPing");
        await TB.syncBoard(ev.snap.board, view);
        if (ev.card && ev.card.id === "occupant") once("occupant");
        break;
      case "phase":
        W.watching = ev.who === "mother";
        if (ev.who === "mother") await wait(250);
        break;
      case "attack": A.sfx.slide(); await TB.lunge(ev.side, ev.lane); break;
      case "lured": once("lured"); break;
      case "hit":
        A.sfx.hit();
        await TB.hitFx(ev.side, ev.lane);
        TB.syncBoard(ev.snap.board, view);
        if (ev.side === "player" && ev.snap.board.player[ev.lane]?.talks) ada(ADA.hit);
        break;
      case "miss": A.sfx.miss(); ui.detail.innerHTML = "The attack misses in the ink."; await wait(200); break;
      case "ink": once("ink"); break;
      case "die":
        A.sfx.die();
        await TB.syncBoard(ev.snap.board, view);
        if (ev.side === "mother") once("firstKill"); else once("firstLoss");
        if (ev.card.talks) ada(ADA.die);
        break;
      case "spawn": case "grow": await TB.syncBoard(ev.snap.board, view, { ms: 200 }); break;
      case "implode": once("implode"); W.shake = 0.02; break;
      case "siphon": break;
      case "ballast":
        A.sfx.ballast();
        TB.setBallast(ev.side, ev.snap.ballast[ev.side]);
        TB.ballastFx(ev.side);
        once("firstBallast");
        if (ev.side === "mother" && ev.snap.ballast.mother >= 6) once("motherLow");
        if (ev.side === "player" && ev.snap.ballast.player >= 6) once("playerLow");
        await wait(380);
        break;
      case "surface": A.sfx.echo(); await TB.syncBoard(ev.snap.board, view); break;
      case "queue":
        await TB.armTo(ev.lane, 1, 360);
        A.sfx.slam();
        await TB.syncBoard(ev.snap.board, view, { ms: 300 });
        break;
    }
  }
  await TB.armTo(null, 0, 420);
  W.watching = false;
  busy = false; body.classList.remove("busy");
  refresh();
  if (S.result) finish();
}

/* ---------- battle flow ---------- */
function newGame(first) {
  TB.resetCards();
  S = E.newBattle();
  said = new Set();
  sel = null; pingMode = false; hoverIdx = null;
  body.classList.remove("air-60", "air-40", "air-20");
  $("#endScreen").hidden = true;
  mode = "seated";
  const p = seatedPose(); snapCamera(p.pos, p.at);
  refresh();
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
  if (r !== "win") { W.lampDim = 0.2; W.shake = 0.03; }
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
  }, 2800);
}
$("#againBtn").addEventListener("click", () => newGame(false));

$("#voiceBtn").setAttribute("aria-pressed", String(A.isVoiceOn()));
$("#muteBtn").setAttribute("aria-pressed", String(!A.isMuted()));
$("#voiceBtn").addEventListener("click", (e) => e.currentTarget.setAttribute("aria-pressed", String(A.toggleVoice())));
$("#muteBtn").addEventListener("click", (e) => e.currentTarget.setAttribute("aria-pressed", String(!A.toggleMute())));

/* ---------- the room breathes ---------- */
function porthole() {
  setTimeout(() => { W.port.pass(); porthole(); }, ((S && S.air <= 40) ? 9000 : 18000) + Math.random() * 22000);
}
let lastInput = Date.now(), lastIdle = 0;
window.addEventListener("pointerdown", () => { lastInput = Date.now(); });
setInterval(() => {
  if (!S || S.result || busy || document.hidden || mode !== "seated") return;
  const now = Date.now();
  if (now - lastInput > 45000 && now - lastIdle > 60000) { lastIdle = now; speak(pick(LINES.idle)); }
}, 5000);
const realTitle = document.title;
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { hiddenAt = Date.now(); document.title = "come back…"; A.hush(); }
  else { document.title = realTitle; if (S && !S.result && Date.now() - hiddenAt > 10000) speak(pick(LINES.back)); }
});
window.addEventListener("pagehide", () => { if (S && !S.result && S.turn > 1) { mem.last = "quit"; mem.lastAt = Date.now(); saveMemory(mem); } });

/* ---------- the detail panel fades in when it changes, out after a while ---------- */
let detailTimer;
new MutationObserver(() => {
  const has = ui.detail.textContent.trim().length > 0;
  ui.detail.classList.toggle("show", has);
  clearTimeout(detailTimer);
  if (has) detailTimer = setTimeout(() => ui.detail.classList.remove("show"), mode === "spot" ? 20000 : 6000);
}).observe(ui.detail, { childList: true, characterData: true, subtree: true });

/* ---------- boot ---------- */
initWorld($("#stage"));
buildProps();
TB.buildTable();
TB.T.onSlam = () => A.sfx.slam();
W.onPick = onPick;
W.onHover = onHover;
W.canLook = () => mode !== "intro" && !busy;
W.onResize = () => { if (mode === "seated") { const p = seatedPose(); snapCamera(p.pos, p.at); } if (S) TB.layoutHand(S.hand, { sel, hover: hoverIdx, poor: (c) => S.phase === "main" && c.cost > S.breath, show: mode === "seated" }); };
W.frame = (dt, now) => TB.frame(dt, now, { talking, watching: W.watching, airLow: S && S.air <= 40 });
// the intro shot: the dark table from the doorway
snapCamera([0.3, 1.7, 2.3], [0, 0.9, -0.6]);
W.lampDim = 0.35;

(async () => {
  const ok = await checkAccess();
  if (!ok) return;
  const btn = $("#startBtn");
  btn.disabled = false;
  btn.textContent = "Press to breathe";
  btn.addEventListener("click", async () => {
    A.start();
    $("#intro").hidden = true;
    mode = "sitting";
    W.lampDim = 1;
    A.sfx.step();
    const p = seatedPose();
    await moveCamera(p.pos, p.at, 2200);
    newGame(true);
    porthole();
  }, { once: true });
})();
