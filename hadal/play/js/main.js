// main.js — HADAL: the 3D pod, the card table, and MOTHER.
// You sit at the table to play. Stand up to look around the cabin.
import * as E from "./engine.js?v=n0v";
import { CARDS, SIGILS, COMBOS, combosOf, ITEMS, MAX_ITEMS, TERRAIN, STARTER_DECK } from "./cards.js?v=n0v";
import { fontReady, drawIcon } from "./font.js?v=n0v";
import { LINES as MOTHER_LINES, ADA, SPOT_TEXT, PORT_TEXT, RUN_LINES as MOTHER_RUN, PUZZLE_LINES, ADA_PUZZLE, greeting, loadMemory, saveMemory, pick } from "./mother.js?v=n0v";
import { keeperOf, setFoe, foeify } from "./keepers.js?v=n0v";
// Inside a pod its own caretaker does the talking; any line it hasn't got is MOTHER's.
let keeper = null;
const LINES = new Proxy(MOTHER_LINES, { get: (t, k) => keeper?.lines?.[k] ?? t[k] });
const RUN_LINES = new Proxy(MOTHER_RUN, { get: (t, k) => keeper?.lines?.[k] ?? t[k] });
function setKeeper(podKey) {
  const k = podKey ? keeperOf(podKey) : null;
  keeper = k;
  setFoe(k); TB.setFoeLabel(k ? k.name : "MOTHER");
  const who = document.querySelector(".who"), lab = document.querySelector(".side.her .lab");
  who.dataset.base ||= who.innerHTML;
  who.innerHTML = k ? `<b style="color:${k.col}">${k.name}</b> <span>· ${k.title}</span>` : who.dataset.base;
  if (lab) lab.textContent = k ? k.name : "MOTHER";
  TB.setLensColour(k && k.name !== "MOTHER" ? k.col : null);
  A.setVoice(k?.voice || null);
}
import * as PZ from "./puzzles.js?v=n0v";
import * as R from "./run.js?v=n0v";
import * as CH from "./chart.js?v=n0v";
import * as A from "./audio.js?v=n0v";
import { checkAccess } from "./access.js?v=n0v";
import { initWorld, loadPod, W, ROOM, buildProps, SPOTS, FACINGS, moveCamera, snapCamera, seatedPose, spotPose, tween, headingNow } from "./world.js?v=n0v";
import * as TB from "./table.js?v=n0v";
import { setMood } from "./mood.js?v=n0v";
import { PODS, SECRETS, ENDINGS, PACK, BRING_BACK, podByKey, POD_BOSSES } from "./pods.js?v=n0v";
import { buildRoom17 } from "./room17.js?v=n0v";
import * as CO from "./corridor.js?v=n0v";
import * as PR from "./podrooms.js?v=n0v";
import * as PP from "./podpuzzles.js?v=n0v";

const $ = (s) => document.querySelector(s);
const body = document.body;
const ui = {
  reel: $("#reelBtn"), sonar: $("#sonarBtn"), bubble: $("#bubbleBtn"), end: $("#endBtn"), omen: $("#omen"), torch: $("#torchBtn"), wrench: $("#wrenchBtn"), cardInfo: $("#cardInfo"), motherText: $("#motherText"), adaText: $("#adaText"), hint: $("#hint"), detail: $("#detail"),
  breath: $("#breath"), air: $("#airPct"), deck: $("#deckN"), bubbles: $("#bubbleN"),
  stand: $("#standBtn"), sit: $("#sitBtn"), left: $("#leftBtn"), right: $("#rightBtn"), back: $("#backBtn"),
  hud: $("#hud"), nav: $("#nav"), flip: $("#flipBtn"), put: $("#putBtn"),
  choices: $("#choices"), depth: $("#depthN"), depthL: $("#depthL"), tanks: $("#tankN"), deckSize: $("#deckSizeN"), items: $("#itemBar"), itemN: $("#itemN"), runAir: $("#runAirN"),
};

// In a pod, the battle and map text names the keeper across the table, not MOTHER.
{
  const fix = (root) => {
    if (scene !== "battle" && scene !== "map") return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) { const t = foeify(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
  };
  const mo = new MutationObserver((ms) => { for (const m of ms) fix(m.target.nodeType === 3 ? m.target.parentNode : m.target); });
  for (const el of [ui.detail, ui.hint, ui.omen, ui.cardInfo, ui.choices]) if (el) mo.observe(el, { childList: true, subtree: true, characterData: true });
}

let S = null;
let sel = null;          // selected hand index
let hoverIdx = null;
let pingMode = false;
let busy = false;
let said = new Set();
let mode = "intro";      // intro | seated | standing | spot
let scene = "map";       // what's on the table: map | event | battle
let run = null;          // the run in progress (run.js)
let runToken = 0;        // bumped when a different run takes over the table, so an old loop stops
let curNode = null;
let battleDone = null;   // resolves when the current exercise is over
let facing = 0;
let curSpot = null, curClose = null;
let exploring = null;    // a pod you've walked into just to look round (no exercise)
const mem = loadMemory();

/* ---------- MOTHER's voice ---------- */
const queue = [];
let talking = false;
// MOTHER talks less: a passing remark is dropped if she's mid-sentence or
// spoke only a moment ago. Story beats, first-time lessons and puzzle lines
// (force) and anything urgent always come through.
let lastSpoke = 0;
const QUIET_MS = 9000;
function speak(lines, { urgent = false, force = false, still = null } = {}) {
  const arr = (Array.isArray(lines) ? lines : [lines]).map((text) => ({ text: keeper && /\b4111\b/.test(text) ? text.replace(/\b4111\b/g, copyNumber()) : text, still }));   // a caretaker reads your own number off your wrist   // still: say it only if it's true when its turn comes
  if (!urgent && !force && (talking || Date.now() - lastSpoke < QUIET_MS)) return;
  // something urgent cuts off whatever was being said
  if (urgent) { queue.length = 0; A.hush(); if (talking) { speakTok++; talking = false; } }
  for (const l of arr) queue.push(l);
  while (queue.length > 4) queue.shift();
  if (!talking) nextLine();
}
let speakTok = 0;
async function nextLine() {
  let l; do l = queue.shift(); while (l && l.still && !l.still());
  if (!l) { talking = false; return; }
  const line = l.text;
  talking = true;
  const tok = speakTok;
  A.say(line);
  ui.motherText.textContent = "";
  for (let i = 0; i <= line.length; i++) {
    if (tok !== speakTok) return;
    ui.motherText.textContent = line.slice(0, i);
    await wait(line[i - 1] === "." ? 90 : 24);
  }
  await wait(Math.max(1100, line.length * 38));
  if (tok !== speakTok) return;
  lastSpoke = Date.now();
  nextLine();
}
function once(key, still) { if (said.has(key)) return; said.add(key); speak(LINES[key], { force: true, still }); }
let adaTimer;
function ada(lines) {
  ui.adaText.textContent = pick(lines);
  ui.adaText.hidden = false;
  clearTimeout(adaTimer);
  adaTimer = setTimeout(() => { ui.adaText.hidden = true; }, 7000);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- describing things ---------- */
function findCard(uid) {
  for (const side of ["player", "mother", "deep"]) for (let l = 0; l < 4; l++) { const c = S.board[side][l]; if (c && c.uid === uid) return { card: c, side, lane: l }; }
  const i = S.hand.findIndex((c) => c.uid === uid);
  return i >= 0 ? { card: S.hand[i], side: "hand", lane: i } : null;
}
/* ---------- waiting for the player to choose something on the table ---------- */
// A stack of waiters: the newest one gets the picks. Each can accept cards
// (spread on the table), chart nodes, and the buttons it lists.
const waiters = [];
function waitFor({ card = null, node = false, door = false, explore = false, buttons = [], hint = "" } = {}) {
  return new Promise((resolve) => {
    const w = { card, node, door, explore, buttons, hint, resolve: (v) => { const i = waiters.indexOf(w); if (i >= 0) waiters.splice(i, 1); renderChoices(); resolve(v); } };
    waiters.push(w);
    renderChoices();
  });
}
const topWaiter = () => waiters[waiters.length - 1];
function renderChoices() {
  const w = topWaiter();
  ui.choices.innerHTML = "";
  if (w && !TB.inspecting() && (mode === "seated" || mode === "corridor")) for (const b of w.buttons) {
    const el = document.createElement("button");
    el.type = "button"; el.className = "btn" + (b.primary ? " primary" : "");
    el.textContent = b.label;
    el.addEventListener("click", () => { A.sfx.slide(); w.resolve({ type: "button", id: b.id }); });
    ui.choices.appendChild(el);
  }
  if (scene !== "battle") ui.hint.textContent = w && (mode === "seated" || mode === "corridor") ? w.hint : hintNow();
}

/* ---------- picking a card up to look at it ---------- */
// What a held card does, in words: its cost and stats, each special power
// with its icon, and anything the run has done to it.
function sigilIcon(name) {
  const c = document.createElement("canvas"); c.width = c.height = 72;
  drawIcon(c.getContext("2d"), name, 0, 0, "#1b1a16", 8);
  return c;
}
function showCardInfo(card, foe) {
  const el = ui.cardInfo; el.innerHTML = "";
  const add = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; n.innerHTML = html; el.appendChild(n); return n; };
  const esc = (t) => String(t).replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]);
  add("h3", "", esc(card.name));
  const cost = card.cost ? `Costs <b>${card.cost}</b> Breath` : "Costs nothing";
  add("div", "stats", `${foe ? "MOTHER's. " : ""}${cost} · Attack <b>${card.power}</b> · Health <b>${card.hp}</b>${card.maxHp && card.hp < card.maxHp ? ` of ${card.maxHp}` : ""}`);
  if (card.id === "bubble") add("div", "sig", `<span><b>${card.puff > 1 ? "Double Bubble" : "Bubble"}.</b> Tap it on the board to pop it for ${card.puff || 1} Breath. It can block an attack, and if something kills it, it bursts: ${card.puff || 1} Breath next turn.</span>`);
  if (card.talks) add("div", "sig", `<span><b>Drowned.</b> She talks to you while she is on the table.</span>`);
  if (card.id === "dredger") add("div", "sig", `<span><b>Dredge.</b> Every few turns it drags your strongest creature over to MOTHER's side. Kill the claw and it stops.</span>`);
  if (card.id === "lamplighter") add("div", "sig", `<span><b>Swallow.</b> Every few turns its lamp takes the costliest card in your hand, while it lives. In the second round, the lights go out.</span>`);
  if (card.id === "matron") add("div", "sig", `<span><b>Tuck in.</b> Every few turns, while she lives, she puts your strongest creature back in your hand, mended. You pay for it again to play it.</span>`);
  if (card.id === "deacon") add("div", "sig", `<span><b>Convert.</b> Every few turns, while he lives, your weakest creature crosses the aisle to fight for MOTHER. If there's no room on her side, he lays hands on it for 2.</span>`);
  if (card.id === "bookie") add("div", "sig", `<span><b>Stakes.</b> Every few turns, while he lives, he takes the costliest card in your hand as a stake, and gets +1 attack.</span>`);
  if (card.id === "first") add("div", "sig", `<span><b>Copy.</b> Every few turns, while it lives, it makes a copy of your strongest creature in MOTHER's Deep.</span>`);
  if (card.id === "motherscore") add("div", "sig", `<span><b>Everything she learned.</b> Every couple of turns, while it lives, she uses one of her keepers' tricks in turn: tuck, convert, the pot, copy. In the second round she vents the air too.</span>`);
  if (card.id === "cook") add("div", "sig", `<span><b>The pot.</b> Every few turns, while she lives, she takes the costliest card in your hand for the pot, and eats it herself: +1 attack, and she heals 2.</span>`);
  if (card.converted) add("div", "mods", "One of yours, until the Deacon called it across.");
  if (card.id === "smoker") add("div", "sig", `<span><b>Erupt.</b> Every few turns, while it lives, a vent bursts open under your strongest creature: 2 damage, and the lane stays hot.</span>`);
  if (card.id === "foreman") add("div", "sig", `<span><b>Weld.</b> Every few turns, while it lives, it welds one of your empty lanes shut for two turns. If none is empty, it hammers your weakest creature for 2.</span>`);
  if (card.id === "mothershand") add("div", "sig", `<span>While her Hand is on the table: <b>Vent.</b> Every turn she lets some of the cabin's air out. <b>Copy.</b> Every few turns she copies your strongest creature into her Deep${PZ.has("console") ? " (she can't while she's blind)" : ""}.</span>`);
  if (card.copied) add("div", "mods", "A copy MOTHER made of one of yours.");
  for (const id of card.sigils || []) {
    const sg = SIGILS[id]; if (!sg) continue;
    const row = add("div", "sig", `<span><b>${esc(sg.name)}.</b> ${esc(sg.text)}</span>`);
    row.prepend(sigilIcon(id));
  }
  for (const k of combosOf(card.sigils || [])) add("div", "sig combo", `<span><b>✧ ${esc(COMBOS[k].name)}.</b> ${esc(COMBOS[k].text)} <i>(${esc(SIGILS[COMBOS[k].a].name)} + ${esc(SIGILS[COMBOS[k].b].name)})</i></span>`);
  if (!(card.sigils || []).length && card.id !== "bubble" && !card.talks && !["dredger", "lamplighter", "smoker", "foreman", "mothershand", "matron", "deacon", "cook", "first", "motherscore", "bookie"].includes(card.id)) add("div", "none", "No special powers.");
  const mods = [];
  if (card.fused) mods.push(`fused from ${card.fused}`);
  if (card.pressed) mods.push(`pressed ${card.pressed}×`);
  if (card.grafted) mods.push(`grafted ${card.grafted}×`);
  if (card.fed) mods.push(`fed ${card.fed}×`);
  if (card.mutated) mods.push(`mutated ${card.mutated}×`);
  if (card.moulted) mods.push(`moulted ${card.moulted}×`);
  if (card.cloned) mods.push("copied in the spawning pool");
  if (card.mutant) mods.push("a mutant from the net");
  if (card.rage) mods.push(`in a frenzy (+${card.rage} attack)`);
  if (card.molted) mods.push("already molted once this exercise");
  if (mods.length) add("div", "mods", "This one has been " + mods.join(", ") + ".");
  if (card.flavour && card.id !== "bubble") add("div", "flav", esc(card.flavour));
  el.classList.add("show");
}
function hideCardInfo() { ui.cardInfo.classList.remove("show"); document.body.classList.remove("inspecting"); }

async function inspectCard(card, side) {
  if (!card) return;
  sel = null; pingMode = false; hoverIdx = null;
  ui.detail.innerHTML = "";
  document.body.classList.add("inspecting");
  showCardInfo(card, side === "mother" || side === "deep");
  A.sfx.slide();
  setNav(true);
  await TB.inspect(card, { foe: side === "mother" || side === "deep" });
  ui.hint.textContent = "Tap the card to turn it over. Tap anywhere else to put it down.";
  if (!said.has("inspect")) { said.add("inspect"); if (!CARDS[card.id]?.talks) speak("Every card has a registry entry on the back. I filed them myself."); }
  ui.hint.textContent = "Tap the card to turn it over. Tap anywhere else to put it down.";
  if (S) refresh({ cards: false });
  renderChoices();
}
async function putDown() {
  if (!TB.inspecting()) return;
  A.sfx.slide();
  hideCardInfo();
  await TB.closeInspect();
  setNav();
  if (S && scene === "battle") refresh({ cards: false });
  renderChoices();
}
function inspectable(f) {
  if (!f) return null;
  if (f.side === "deep" && viewFor(S.board)(f.lane) !== "card") return null;
  return f;
}
const viewFor = (board) => (l) => {
  const c = board.deep[l];
  const lit = S.pinged[l] || (board.player[l] && board.player[l].sigils.includes("biolum"));
  if (lit) return c ? "card" : "empty";
  if (S.air <= 40 || E.isDark(S)) return "static";
  return c ? "blip" : "empty";
};

/* ---------- syncing the table to the state ---------- */
function hintNow() {
  if (mode === "standing") return exploring ? "Drag to look around. Tap something to go and look closer. The door goes back to the corridor." : "Drag to look around. Tap something to go and look closer. Tap the table to sit.";
  if (scene !== "battle") return topWaiter()?.hint || "";
  if (!S || S.result) return "";
  if (mode === "standing") return "Drag to look around. Tap something to go and look closer. Tap the table to sit.";
  if (mode === "spot") return "";
  if (busy) return S.phase === "resolve" ? "…" : "";
  if (S.phase === "draw") return W.aspect < 1 ? (S.deck.length ? "Draw a card, or take a free Bubble." : "Your deck's empty. Take a Bubble.") : "Draw: tap your deck, or the Bubble jar.";
  if (pingMode) return "Sonar: tap a lane in the Deep (the far row). 1 Breath.";
  if (sel !== null) return "Tap one of your empty slots to play it. Tap the card again to read it.";
  const over = W.aspect < 1 ? "end your turn" : "pull the lever to end your turn";
  return E.canReel(S) ? `Play a card, pop a Bubble, reel in a card (${E.reelCost(S)} Breath), or ${over}. Hold any card to read it.` : `Play a card, pop a Bubble, or ${over}. Hold any card to read it.`;
}

function refresh({ cards = true } = {}) {
  if (!S) return;
  if (cards) { TB.setTerrain(floorOf(S), TERRAIN_LABELS); TB.syncBoard(S.board, viewFor(S.board)); }   // the floor first: a hot lane shows on the cards
  TB.layoutHand(S.hand, { sel, hover: hoverIdx, poor: (c) => S.phase === "main" && c.cost > S.breath, show: mode === "seated" });
  TB.setCounts(S.deck.length, S.bubbles);
  TB.setAir(S.air);
  TB.setBallast("mother", S.ballast.mother);
  TB.setBallast("player", S.ballast.player);
  renderScore(S.ballast);
  for (const t of ["torch", "wrench"]) {
    const b = ui[t];
    b.hidden = !S.tools[t] || mode !== "seated" || TB.inspecting();
    b.disabled = !E.canUse(S, t) || busy;
    b.classList.toggle("used", !!S.used[t]);
  }
  // Reel in: more cards, for Breath
  const tall = W.aspect < 1;
  ui.reel.hidden = mode !== "seated" || TB.inspecting() || !!S.result || (tall && S.phase === "draw");
  ui.reel.disabled = busy || !E.canReel(S);
  ui.reel.innerHTML = `Reel<span class="long">&nbsp;in (${E.reelCost(S)} Breath)</span><span class="short">&nbsp;(${E.reelCost(S)})</span>`;
  // the lever's off the edge of a phone: the same thing, by your thumb. Gold when it's all that's left to do.
  const drawing = S.phase === "draw", stuck = !drawing && !S.hand.some((c, i) => [0, 1, 2, 3].some((l) => E.canPlay(S, i, l)));
  // the sonar set is half off the side of a phone, too
  ui.sonar.hidden = mode !== "seated" || TB.inspecting() || !!S.result || !tall || drawing;
  // and so is the bubble jar: when you draw, it's one or the other
  ui.bubble.hidden = mode !== "seated" || TB.inspecting() || !!S.result || !tall || !drawing || !S.deck.length;
  ui.bubble.disabled = busy || S.bubbles < 1;
  ui.sonar.disabled = busy || S.phase !== "main" || S.breath < E.PING_COST;
  ui.sonar.classList.toggle("primary", pingMode);
  body.classList.toggle("teach", (mem.battles || 0) < 2);
  ui.end.hidden = mode !== "seated" || TB.inspecting() || !!S.result;
  ui.end.disabled = busy || !(drawing || S.phase === "main");
  ui.end.textContent = drawing ? (S.deck.length ? "Draw" : "Take a Bubble") : "End turn";
  ui.end.classList.toggle("primary", drawing || stuck);
  renderOmens();
  renderItems();
  const targets = sel !== null && mode === "seated" ? [0, 1, 2, 3].filter((l) => E.canPlay(S, sel, l)) : [];
  const pingable = pingMode ? [0, 1, 2, 3].filter((l) => !S.pinged[l]) : [];
  TB.highlight({ targets, pingable, active: { end: S.phase === "main" && !busy && mode === "seated", draw: S.phase === "draw" && !busy } });
  // HUD
  const base = Math.min(S.turn + 1, E.BREATH_MAX);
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

// Battles are seen from the chair; the chart and stations from leaning over the table.
function tableView() {
  const want = scene === "battle" ? "table" : scene === "event" ? "deck" : "chart";
  if (W.tableView === want) return;
  W.tableView = want;
  if (mode === "seated") { const p = seatedPose(); moveCamera(p.pos, p.at, 700); }
}
function setNav(insp = TB.inspecting()) {
  tableView();
  body.dataset.mode = mode;
  body.dataset.scene = scene;
  if (scene === "corridor") { const c = corridor(); ui.depthL.textContent = "Pods"; ui.depth.textContent = `${Object.keys(c.cleared).length} of ${PODS.length}`; ui.deckSize.textContent = c.deck.length; }
  else if (run) { ui.depthL.textContent = "Depth"; ui.depth.textContent = `${R.depthOf(run)}m`; ui.tanks.textContent = Math.max(0, run.lives); ui.deckSize.textContent = run.deck.length; ui.itemN.textContent = `${run.items.length}/${MAX_ITEMS}`; ui.runAir.textContent = R.airOf(run) + "%"; }
  ui.choices.hidden = insp || (mode !== "seated" && mode !== "corridor");
  ui.flip.hidden = ui.put.hidden = !insp;
  if (insp) { ui.stand.hidden = ui.sit.hidden = ui.left.hidden = ui.right.hidden = ui.back.hidden = true; return; }
  W.lookMode = mode === "standing" || mode === "corridor" ? "free" : mode === "seated" ? "seated" : "spot";
  ui.stand.hidden = mode !== "seated" || scene === "event";
  ui.sit.hidden = mode !== "standing" || !!exploring;
  ui.left.hidden = ui.right.hidden = mode !== "standing";
  ui.back.hidden = mode !== "spot";
  ui.hud.hidden = mode === "intro";
  // the torch, the wrench and the reel are for the battle table only
  if (scene !== "battle") ui.torch.hidden = ui.wrench.hidden = ui.reel.hidden = ui.end.hidden = true;
}

/* ---------- input ---------- */
// saved before it's shown, so closing the page can't take a turn back
async function act(events) { keepFight(); if (events.length) await playback(events); else refresh(); }

async function onPick(d) {
  if (TB.inspecting()) { if (d?.kind === "inspect") { A.sfx.slide(); TB.flipInspect(); } else putDown(); return; }
  if (mode === "standing") {
    if (d?.kind === "spot" || d?.kind === "puzzle" || d?.kind === "pp") return goSpot(d.spot);
    if (exploring) return;
    if (d && ["slot", "card", "deck", "bubble", "hold", "end", "sonar", "ballast", "air", "mother", "node", "spread", "tanks", "terrain"].includes(d.kind)) return sitDown();
    return;
  }
  if (mode === "corridor") {
    const w = topWaiter();
    if (busy || !w?.door) return;
    if (d?.kind === "pod") return w.resolve({ type: "door", key: d.key });
    if (d?.kind === "keypad" || d?.kind === "wheel") return w.resolve({ type: d.kind, key: d.key, i: d.i });
    if (d?.kind === "backHatch" || (d?.kind === "spot" && d.spot === "hatch")) return w.resolve({ type: "button", id: "dive" });
    return;
  }
  if (mode === "spot") {
    if (d?.kind === "puzzle" && d.spot === curSpot) { const c = PZ.closeOf(d); return c && c !== curClose ? goClose(c) : PZ.pickPuzzle(d); }
    if ((d?.kind === "puzzle" || d?.kind === "spot") && d.spot !== curSpot) return goSpot(d.spot);
    if (d?.kind === "pp" && d.spot === curSpot) { const t = PP.pick(d); if (t) ui.detail.innerHTML = t; return; }
    if (d?.kind === "pp") return goSpot(d.spot);
    if (d?.kind === "spot" && d.pod && d.spot === curSpot) { if (d.spot === "hatch") return podDoor(); ui.detail.innerHTML = PP.spotText(d.pod, d.spot) || PR.SPOT_TEXT[d.pod][d.spot]; return; }
    if (d?.kind === "spot" && d.spot === "hatch" && PZ.escaped() && !PR.roomNow()) return goThrough();
    return;
  }
  if (mode !== "seated") return;
  if (scene !== "battle") return onTablePick(d);
  if (!S || busy || S.result) return;
  if (!d) { if (sel !== null || pingMode) { sel = null; pingMode = false; refresh({ cards: false }); } return; }
  switch (d.kind) {
    case "card": {
      const f = findCard(d.uid);
      if (!f) return;
      if (f.side === "hand") return sel === f.lane ? inspectCard(f.card, "hand") : selectHand(f.lane);
      if (f.side === "deep") return pingMode ? doPing(f.lane) : showDeep(f.lane);
      if (f.side === "player" && f.card.id === "bubble" && S.phase === "main") { sel = null; return act(E.pop(S, f.lane)); }
      return inspectCard(f.card, f.side);
    }
    case "slot":
      if (d.side === "player" && sel !== null && E.canPlay(S, sel, d.lane)) { const ev = E.play(S, sel, d.lane); sel = null; return act(ev); }
      if (d.side === "player" && sel !== null && S.welded?.[d.lane]) { ui.detail.innerHTML = TERRAIN_LABELS.weld; return; }
      if (d.side === "deep") return pingMode ? doPing(d.lane) : showDeep(d.lane);
      return;
    case "deck": if (S.phase === "main") return reelIn(true); return act(E.draw(S, "deck"));
    case "bubble": return act(E.draw(S, "bubble"));
    case "hold": return holdBreath();
    case "end": return endTurn();
    case "sonar":
      if (S.phase !== "main" || S.breath < E.PING_COST) { ui.detail.innerHTML = "Sonar costs 1 Breath."; return; }
      pingMode = !pingMode; sel = null;
      ui.detail.innerHTML = pingMode ? "<b>Sonar.</b> Tap a lane in the far row to see what's rising in it. <b>1 Breath.</b>" : "";
      refresh({ cards: false }); return;
    case "ballast": ui.detail.innerHTML = d.label + ` (${S.ballast[d.side]}/8)`; return;
    case "terrain": ui.detail.innerHTML = d.label + (S.welded?.[d.lane] ? ` ${S.welded[d.lane]} more turn${S.welded[d.lane] > 1 ? "s" : ""}.` : S.terrain[d.lane]?.id === "rock" ? ` It has ${S.terrain[d.lane].hp} left.` : ""); return;
    case "tanks": ui.detail.innerHTML = `Spare air tanks: ${Math.max(0, run.lives)} left. Lose an exercise and one is spent.`; return;
    case "air": ui.detail.innerHTML = `Cabin air: ${S.air}%. Holding your breath spends it, and it carries over to the next exercise. A win gives back only ${R.AIR_AFTER_WIN}%.`; return;
    case "mother": ui.detail.innerHTML = keeper && keeper.name !== "MOTHER" ? `<b>${keeper.name}</b>, ${keeper.title}. It runs the exercises in here. It reports everything to MOTHER.` : "<b>MOTHER</b>, the pod's caretaker. She runs the exercise. She is always watching."; once("touchLens"); return;
    case "spot": ui.detail.innerHTML = `${d.label}. Stand up to take a closer look.`; return;
  }
}

function onHover(d) {
  if (mode === "seated" && scene !== "battle" && d?.kind === "node") { const i = R.nodeInfo(run, d.node); ui.detail.innerHTML = `<b>${i.name}</b>. ${i.blurb}`; ui.detail.dataset.hover = "1"; return; }
  if (!S || mode !== "seated" || TB.inspecting() || scene !== "battle") return;
  let idx = null;
  if (d?.kind === "card") {
    const f = findCard(d.uid);
    if (f) {
      if (f.side === "hand") idx = f.lane;
    }
  } else if (d?.label) { ui.detail.innerHTML = d.label; ui.detail.dataset.hover = "1"; }
  if (idx !== hoverIdx) { hoverIdx = idx; TB.layoutHand(S.hand, { sel, hover: hoverIdx, poor: (c) => S.phase === "main" && c.cost > S.breath, show: true }); }
}

function selectHand(i) {
  const c = S.hand[i];
  pingMode = false;
  if (S.phase === "draw") { speak("Draw first, Occupant.", { urgent: true }); return; }
  if (c.cost > S.breath) {
    ui.detail.innerHTML = `<b>${c.name}</b> needs ${c.cost} Breath. You have ${S.breath}. Pop a Bubble or turn the O2 valve.`;
    sel = null; A.sfx.miss(); refresh({ cards: false }); return;
  }
  sel = sel === i ? null : i;
  A.sfx.slide();
  refresh({ cards: false });
}

function showDeep(lane) {
  const v = viewFor(S.board)(lane);
  if (v === "card") return inspectCard(S.board.deep[lane], "deep");
  else if (v === "blip") ui.detail.innerHTML = "Something is rising in this lane. Use the <b>sonar</b> set to see what.";
  else if (v === "static") ui.detail.innerHTML = "Your sonar can't make it out. The air is too thin.";
  else ui.detail.innerHTML = "Nothing in the Deep here. For now.";
}
async function doPing(lane) { pingMode = false; await act(E.ping(S, lane)); }
async function holdBreath() {
  if (S.phase !== "main") return;
  if (S.air <= E.HOLD_COST && !confirm("That's the last of the air. Turn the valve anyway?")) return;
  TB.turnValve(); A.sfx.valve();
  const air0 = S.air, b0 = S.breath, evs = E.holdBreath(S);
  ui.detail.innerHTML = `<b>You hold your breath.</b> +${S.breath - b0} Breath now, for ${air0 - S.air}% of the cabin's air.`;
  await act(evs);
}
async function endTurn() {
  if (S.phase !== "main") { if (S.phase === "draw") speak("Draw first, Occupant.", { urgent: true }); return; }
  if (busy) return;
  sel = null; pingMode = false;
  // locked from the first pull: the lever's swing takes a moment, and every tap in it used to end another turn
  busy = true; body.classList.add("busy");
  A.sfx.lever();
  try { await TB.pullLever(); } finally { busy = false; body.classList.remove("busy"); }
  if (!S || S.phase !== "main" || S.result) return refresh();
  await act(E.endTurn(S));
}

// What's under each lane: a welded plate shows over whatever floor is there.
const floorOf = (x) => x.terrain.map((t, l) => (x.iced?.[l] ? { id: "ice", hp: x.iced[l], dir: 1 } : x.welded?.[l] ? { id: "weld", hp: x.welded[l], dir: 1 } : t));
const TERRAIN_LABELS = Object.fromEntries(Object.entries(TERRAIN).map(([k, v]) => [k, `<b>${v.name}.</b> ${v.text}`]));

/* ---------- salvaged items, used up at the table ---------- */
function renderItems() {
  const bar = ui.items; bar.innerHTML = "";
  if (!S || scene !== "battle" || mode !== "seated" || TB.inspecting()) return;
  S.items.forEach((id, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "btn tool item"; b.textContent = ITEMS[id].name;
    b.title = ITEMS[id].text + " (used up)";
    b.disabled = busy || !E.canItem(S, i);
    b.addEventListener("click", () => { if (S && !busy && E.canItem(S, i)) { ui.detail.innerHTML = `<b>${ITEMS[id].name}.</b> ${ITEMS[id].text}`; act(E.useItem(S, i)); } });
    bar.appendChild(b);
  });
}

/* ---------- the scoreboard: who is nearer to sinking ---------- */
// From the button it reels at once; a tap on the deck asks first (a stray tap shouldn't cost Breath).
let reelArmed = -1;
function reelIn(fromDeck = false) {
  if (!S || busy) return;
  if (fromDeck && E.canReel(S) && reelArmed !== S.turn) { reelArmed = S.turn; ui.detail.innerHTML = `<b>Reel in.</b> Tap your deck again to pull one more card for <b>${E.reelCost(S)} Breath</b>. Each one after costs 1 more this turn.`; return; }
  if (!S.deck.length) { ui.detail.innerHTML = "Your deck is empty. Nothing left to reel in."; return; }
  if (!E.canReel(S)) { ui.detail.innerHTML = `<b>Reel in.</b> Pull one more card from your deck for <b>${E.reelCost(S)} Breath</b> (it costs 1 more each time in a turn). You haven't the Breath.`; return; }
  sel = null; pingMode = false; reelArmed = -1;
  if (!said.has("reel")) { said.add("reel"); speak("Greedy. Good. Breath for cards: that's the whole economy down here, Occupant."); }
  const evs = E.reel(S);
  ui.detail.innerHTML = `You reel in a card.` + (S.deck.length ? ` The next costs <b>${E.reelCost(S)} Breath</b> this turn.` : " Your deck is empty now.");
  act(evs);
}
function renderOmens() {
  const list = S && scene === "battle" ? E.omens(S) : [];
  const w = S && scene === "battle" && run?.wager?.state === "on" && run.wager.turns ? run.wager.turns : 0;
  ui.omen.hidden = !list.length && !w;
  if (ui.omen.hidden) return;
  const when = (n) => (n === 0 ? "<b>when you end this turn</b>" : n === 1 ? "after next turn" : `in ${n + 1} turns`);
  ui.omen.innerHTML = list.map((o) => `⚠ <b>${o.who}</b> ${o.what}${o.id === "vent" ? "" : ": " + when(o.in)}.`).concat(w ? [S.turn > w ? "MOTHER's wager: <b>too slow</b>. The prize is gone, but the fight isn't." : `MOTHER's wager: win by turn ${w}. <b>${S.turn === w ? "This is the last turn" : `This is turn ${S.turn}`}.</b>`] : []).join("<br>");
  ui.omen.classList.toggle("now", list.some((o) => o.in === 0 && o.id !== "vent"));
}
ui.reel.addEventListener("click", () => reelIn());
ui.sonar.addEventListener("click", () => onPick({ kind: "sonar" }));
// where a note can sit on a phone without covering a warning, or Ada
function plates() {
  const b = Math.max(...[$("#score"), ui.omen, ui.adaText].map((e) => e.getBoundingClientRect().bottom));
  if (b > 0) document.documentElement.style.setProperty("--plates", `${Math.round(b + 6)}px`);
}
if (window.ResizeObserver) { const ro = new ResizeObserver(plates); for (const e of [$("#score"), ui.omen, ui.adaText, ui.motherText]) ro.observe(e); }
ui.bubble.addEventListener("click", () => onPick({ kind: "bubble" }));
ui.end.addEventListener("click", () => onPick({ kind: S?.phase === "draw" ? (S.deck.length ? "deck" : "bubble") : "end" }));
function renderScore(b, hit) {
  const maxYou = S ? E.hullOf(S, "player") : E.BALLAST_MAX, maxHer = S ? E.hullOf(S, "mother") : E.BALLAST_MAX;
  const pips = (el, n, max) => { el.innerHTML = ""; for (let i = 0; i < max; i++) { const p = document.createElement("i"); if (i < n) p.className = "on"; el.appendChild(p); } };
  pips($("#pipsYou"), b.player, maxYou); pips($("#pipsHer"), b.mother, maxHer);
  const you = maxYou - b.player, her = maxHer - b.mother;
  $("#leftYou").innerHTML = you > 0 ? `<b>${you}</b> more sinks you` : "<b>Sunk</b>";
  $("#leftHer").innerHTML = her > 0 ? foeify(`<b>${her}</b> more sinks her`) : "<b>Sunk</b>";
  $(".score .you").classList.toggle("danger", you <= 3);
  const lead = $("#lead");
  lead.className = "lead" + (her < you ? " ahead" : her > you ? " behind" : "");
  lead.textContent = her < you ? "You're ahead" : her > you ? foeify("She's ahead") : "Even";
  const w = S?.watch || 0;
  $("#watch").innerHTML = w ? "Watching " + "●".repeat(w) + "○".repeat(3 - w) : "";
  if (hit) { const el = $(hit === "player" ? ".score .you" : ".score .her"); el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit"); }
}

/* ---------- the cabin's secrets (puzzles.js) ---------- */
// A new run starts with the starter deck, and the Bilge Pump once you've found it.
function freshRun() {
  const r = R.newRun(undefined, { unlocked: PZ.unlockedCards() });
  if (PZ.hasPump()) r.deck.push(R.spec(r, "bilgepump"));
  r.lives += PZ.extraTanks();
  return r;
}
function puzzleEvent(k) {
  if (PUZZLE_LINES[k]) speak(PUZZLE_LINES[k], { force: true });
  if (ADA_PUZZLE[k]) setTimeout(() => ada(ADA_PUZZLE[k]), 2500);
  if (k === "torch") ui.detail.innerHTML = "You take the <b>torch</b>. It still works. At the table, once in each exercise, it lights the whole Deep for a turn. It might help you see other things in here, too.";
  if (k === "wrench") ui.detail.innerHTML = "You take the <b>wrench</b>. Heavy. At the table, once in each exercise, it cracks MOTHER's strongest creature for 2. Some things in here are seized solid without it.";
  if (k === "console" && run && !run.done) { run.lives = Math.max(run.lives, Math.min(run.lives + 1, R.tanksHeld(run))); R.saveRun(run); TB.setLives?.(Math.max(0, run.lives)); setNav(); }
  if (k === "console") ui.detail.innerHTML = "MOTHER is <b>blind</b>. She can't watch you any more, and every run from now on starts with one more spare air tank.";
  if (["torch", "wrench", "pump"].includes(k) && PZ.watchLevel() > 0) setTimeout(() => speak(PUZZLE_LINES.watch[Math.min(PZ.watchLevel(), 3) - 1]), 4200);
  if (k === "photo" || k === "signal") {
    const id = k === "photo" ? "diver" : "visitor";
    if (run && !run.done) { if (!run.unlocked.includes(id)) run.unlocked.push(id); run.deck.push(R.spec(run, id)); R.saveRun(run); setNav(); }
    setTimeout(() => { ui.detail.innerHTML += `<br><b>${CARDS[id].name}</b> joins your deck, and from now on the trawl can bring it up.`; }, 200);
  }
  if (k === "reel") {
    if (S && !S.result) { S.reelOff = PZ.reelDiscount(); refresh({ cards: false }); }
    ui.detail.innerHTML = "You take Ada's <b>reel</b>. From now on, reeling in a card at the table costs 1 less Breath.";
  }
  if (k === "hatch") setTimeout(hatchEnding, 2500);
  if (k === "pump") {
    if (run && !run.done) { run.deck.push(R.spec(run, "bilgepump")); R.saveRun(run); setNav(); }
    ui.detail.innerHTML = "<b>Bilge Pump</b> added to your deck. At the start of your turn it gives you +1 Breath. It will be in every deck you start from now on.";
  }
}
// The true ending: the hatch opens.
function hatchEnding() {
  mem.escaped = (mem.escaped || 0) + 1; saveMemory(mem);
  A.sfx.lose(); W.shake = 0.05; W.lampDim = 0.15;
  $("#endKicker").textContent = "Pod 7-Hadal · the hatch";
  $("#endTitle").textContent = "THE HATCH OPENS";
  $("#endText").textContent = "There is no water behind it. There is a corridor, dry and lit, and a long row of round doors, each one stencilled POD, and a number. Behind every one of them you can hear someone shuffling cards. Somewhere behind you, very quietly, MOTHER says: \"Occupant. Come and sit down.\"";
  $("#endStats").textContent = `You found every one of Ada's secrets. Runs ${mem.runs || 0} · beaten ${mem.runWins || 0}.`;
  const midGame = S && !S.result;
  $("#endStats").textContent += midGame
    ? " Finish this exercise first; after it, choose Through the hatch on the chart. Behind it: other pods, other games, other locks."
    : " Behind it: other pods, each with its own game and its own locks. The hatch stays open now: you can go through from the chart any time.";
  $("#againBtn").textContent = midGame ? "Sit back down" : "Go through";
  $("#endScreen").hidden = false;
  $("#endScreen").dataset.kind = "hatch";
}
let logAt = 0, logDoc = null, grilleOn = false;
const docOf = () => (typeof logDoc === "string" ? PZ.DOCS[logDoc] : logDoc);
const docPages = () => (logDoc ? docOf().pages : PZ.logPages());
// Page text as written: plain, with only its italics and bold kept as such.
const richText = (t) => String(t).replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]).replace(/&lt;(\/?)([ib])&gt;/g, "<$1$2>");
function showLogPage() {
  const pg = docPages()[logAt];
  $("#logKicker").textContent = logDoc ? docOf().kicker : "LOGBOOK · POD 7-HADAL";
  $("#logDay").textContent = pg.day;
  const pic = $("#logPic"); pic.hidden = !pg.img; if (pg.img && pic.dataset.id !== pg.img) { pic.dataset.id = pg.img; pic.style.backgroundImage = `url(/hadal/play/assets/end_${pg.img}.webp?v=n0v)`; }
  const grille = !logDoc && PZ.has("grille");
  $("#logGrille").hidden = !grille;
  $("#logGrille").textContent = grilleOn ? "Lift the grille" : "Lay the grille over";
  $("#logText").classList.toggle("grilled", grille && grilleOn);
  if (grille && grilleOn) $("#logText").innerHTML = PZ.grilleView(logAt); else $("#logText").innerHTML = richText(pg.text);
  $("#logPage").textContent = `${logAt + 1} / ${docPages().length}`;
  $("#logPrev").disabled = logAt === 0;
  $("#logNext").disabled = logAt === docPages().length - 1;
}
function openLog(first, doc = null) {
  logDoc = doc; logAt = 0; grilleOn = false; showLogPage();
  $("#logbook").hidden = false;
  A.sfx.slide();
  if (first) puzzleEvent("log");
}
$("#logPrev").addEventListener("click", () => { if (logAt > 0) { logAt--; showLogPage(); A.sfx.slide(); } });
$("#logNext").addEventListener("click", () => { if (logAt < docPages().length - 1) { logAt++; showLogPage(); A.sfx.slide(); } });
$("#logGrille").addEventListener("click", () => { grilleOn = !grilleOn; showLogPage(); A.sfx.slide(); if (grilleOn && !said.has("grille")) { said.add("grille"); speak(PUZZLE_LINES.grilleOn); } });
$("#logClose").addEventListener("click", () => { $("#logbook").hidden = true; A.sfx.slide(); });
// Away from the table in the middle of an exercise, the cabin's air runs down.
let awayTicks = 0;
setInterval(() => {
  if (scene !== "battle" || !S || S.result || mode === "seated" || mode === "intro") { awayTicks = 0; return; }
  if (++awayTicks % 4 !== 0 || S.air <= 30) return;
  S.air = Math.max(30, S.air - 1);
  ui.air.textContent = S.air + "%";
  if (!said.has("away")) { said.add("away"); speak(PUZZLE_LINES.away); }
}, 1000);

/* ---------- getting up ---------- */
async function standUp() {
  if (busy || mode !== "seated" || scene === "event" || (scene === "battle" && (!S || S.result))) return;
  mode = "standing"; sel = null; pingMode = false; facing = 0;
  renderChoices(); setNav();
  ui.detail.innerHTML = "";
  refresh({ cards: false });
  A.sfx.creak(); A.sfx.step();
  speak(pick(LINES.stand));
  busy = true; await moveCamera(SPOTS.stand.pos, FACINGS[0].at, 900); busy = false;
  refresh({ cards: false });
  setNav(); ui.hint.textContent = hintNow();
}
async function sitDown() {
  if (busy || exploring) return;
  mode = "seated"; setNav();
  A.sfx.step();
  busy = true;
  const p = seatedPose();
  await moveCamera(p.pos, p.at, 900);
  busy = false;
  speak(pick(LINES.sit));
  if (scene === "battle") refresh(); else { setNav(); renderChoices(); }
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
// inside a pod some furniture sits lower than the cabin's, so a few spots look from further back
function podPose(spot) { return (PR.roomNow() && PR.podSpot(PR.roomNow(), spot)) || spotPose(spot); }
async function goSpot(spot) {
  if (busy) return;
  const s = podPose(spot);
  if (!s) return;
  mode = "spot"; curSpot = spot; curClose = null;
  facing = Math.max(0, FACINGS.findIndex((f) => f.name === spot));
  setNav();
  A.sfx.step();
  busy = true; await moveCamera(s.pos, s.at, 1000); busy = false;
  const inPod = PR.roomNow(), podText = inPod && (PP.spotText(inPod, spot) || PR.SPOT_TEXT[inPod][spot]);
  ui.detail.innerHTML = podText || (!inPod && PZ.atSpot(spot)) || (spot === "porthole" && PORT_TEXT[W.port.view]) || SPOT_TEXT[spot] || "";
  ui.hint.textContent = "";
  if (spot === "porthole") W.port.pass();
  if (inPod) return;
  const lk = spot === "hatch" && PZ.escaped() ? "hatchOpen" : spot;
  if (LINES[lk] && !said.has("spot:" + lk)) { said.add("spot:" + lk); speak(pick(LINES[lk])); }
}
// A pod's own door, from inside: back out to the corridor (not in the middle of an exercise).
function podDoor() {
  const w = topWaiter();
  if (exploring && w?.explore) { mode = "standing"; curSpot = null; return w.resolve({ type: "button", id: "leavePod" }); }
  if (w?.buttons.some((b) => b.id === "leavePod")) { mode = "seated"; curSpot = null; setNav(); return w.resolve({ type: "button", id: "leavePod" }); }
  ui.detail.innerHTML = "Not in the middle of an exercise. Finish the one on the table first.";
}
// Through the open hatch, to the corridor, keeping the dive where it was.
function goThrough() {
  if (busy) return;
  if (S && !S.result) { ui.detail.innerHTML = "Not mid-exercise. Finish the one on the table first, then come back to the hatch."; return; }
  if (run && !run.done) R.saveRun(run);
  return enterCorridor();
}
// Up close to one small puzzle, square on, so its parts are big enough to tap.
async function goClose(name) {
  if (busy || mode !== "spot") return;
  const p = PZ.closePose(name, W.aspect || 1.5, W.camera.fov);
  curClose = name; A.sfx.step();
  busy = true; await moveCamera(p.pos, p.at, 650); busy = false;
  const t = PZ.closeText(name); if (t) ui.detail.innerHTML = t;
}
async function leaveClose() {
  if (busy || !curClose) return;
  curClose = null;
  const s = podPose(curSpot);
  busy = true; await moveCamera(s.pos, s.at, 650); busy = false;
}
async function backFromSpot() {
  if (busy || mode !== "spot") return;
  if (curClose) return leaveClose();
  mode = "standing"; curSpot = null; PZ.atSpot(null); setNav();
  A.sfx.step();
  busy = true; await moveCamera(SPOTS.stand.pos, FACINGS[facing].at, 800); busy = false;
  ui.detail.innerHTML = "";
  refresh({ cards: false });
}

ui.stand.addEventListener("click", standUp);
ui.torch.addEventListener("click", () => { if (S && !busy && E.canUse(S, "torch")) act(E.useTorch(S)); });
ui.wrench.addEventListener("click", () => { if (S && !busy && E.canUse(S, "wrench")) act(E.useWrench(S)); });
ui.sit.addEventListener("click", sitDown);
ui.left.addEventListener("click", () => turn(-1));
ui.right.addEventListener("click", () => turn(1));
ui.back.addEventListener("click", backFromSpot);
ui.flip.addEventListener("click", () => { A.sfx.slide(); TB.flipInspect(); });
ui.put.addEventListener("click", putDown);

window.addEventListener("keydown", (e) => {
  if (mode === "intro" || e.target.closest("button, a") && (e.key === " " || e.key === "Enter")) return;
  const k = e.key.toLowerCase();
  if (TB.inspecting()) { if (k === " " || k === "f" || k === "enter") { e.preventDefault(); TB.flipInspect(); } else if (k === "escape" || k === "i" || k === "arrowdown") putDown(); return; }
  if (mode === "seated" && scene !== "battle") {
    if (k === "escape") standUp();
    else if (k === "d") onTablePick({ kind: "deck" });
    else if (k === "enter") { const b = ui.choices.querySelector(".btn.primary"); if (b) b.click(); }
    return;
  }
  if (!S && mode === "seated") return;
  if (k === "i" && mode === "seated" && !busy) { const c = sel !== null ? S.hand[sel] : hoverIdx !== null ? S.hand[hoverIdx] : null; if (c) inspectCard(c, "hand"); return; }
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

// Killing a boss's own card stops its power (until it resurfaces for round two).
const BOSS_DOWN = {
  dredger: "The <b>Dredger Claw</b> is down. It can't drag any more of your creatures away, unless it comes back down.",
  lamplighter: "The <b>Lamplighter</b> is down. Its lamp can't take any more of your cards, unless it rises again.",
  matron: "The <b>Matron</b> is down. Nothing will be put back to bed, unless she gets up again.",
  deacon: "The <b>Deacon</b> is down. Nobody else will be called across the aisle, unless he gets up again.",
  bookie: "<b>The Bookie</b> is down. No more stakes from your hand, unless he gets up again.",
  first: "<b>The First</b> is down. No more copies, unless it gets up again.",
  motherscore: "<b>MOTHER's core</b> is down. Her tricks stop, unless she comes back.",
  cook: "The <b>Cook</b> is down. Nothing more goes in the pot, unless she gets up again.",
  smoker: "The <b>Smoker</b> is down. The floor has stopped opening under you, unless it rises again.",
  foreman: "The <b>Foreman</b> is down. Nothing more will be welded shut, unless it comes back.",
  mothershand: "<b>MOTHER's Hand</b> is down. She can't vent the air or copy your creatures while it's gone.",
};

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
        if ((mem.battles || 0) < 1 && !said.has("rule")) { said.add("rule"); ui.detail.innerHTML = "<b>How it works.</b> At the end of a turn, every creature hits whatever is <b>straight across</b> from it. Nobody there? It hits the hull instead. Eight hits to a hull sinks it: hers, or yours."; }
        once("firstDraw", () => scene === "battle" && S?.turn <= 1);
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
      case "burst":
        A.sfx.bubble(); once("burst");
        ui.detail.innerHTML = `Your ${ev.amount > 1 ? "Double Bubble" : "Bubble"} bursts: <b>+${ev.amount} Breath</b> ${ev.now ? "now" : "next turn"}.`;
        break;
      case "hold":
        A.sfx.breath(); once("firstHold");
        TB.setAir(ev.air);
        if (ev.air <= 60) once("air60");
        if (ev.air <= 40) { once("air40"); ada(ADA.lowAir); }
        if (ev.air <= 20) once("air20");
        break;
      case "torch":
        A.sfx.ping(); W.shake = 0.004;
        await TB.syncBoard(ev.snap.board, view);
        if (!ev.item) speak(pick(PUZZLE_LINES.usedTorch));
        break;
      case "wrench":
        A.sfx.slam(); W.shake = 0.02;
        if (!ev.item) speak(pick(PUZZLE_LINES.usedWrench));
        break;
      case "item": A.sfx.take?.(); break;
      case "air": A.sfx.hiss?.(); TB.setAir(ev.air); break;
      case "pumped": A.sfx.pump?.(); TB.setBallast("player", ev.snap.ballast.player); renderScore(ev.snap.ballast); await wait(300); break;
      case "harpoon": A.sfx.slam(); W.shake = 0.015; await TB.syncBoard(ev.snap.board, view, { ms: 300 }); break;
      case "heal": case "venom": await TB.syncBoard(ev.snap.board, view, { ms: 150 }); break;
      case "rock":
        A.sfx.hit(); W.shake = ev.broke ? 0.02 : 0.006;
        TB.setTerrain(floorOf(ev.snap), TERRAIN_LABELS);
        if (ev.broke) ui.detail.innerHTML = "The rock in that lane cracks apart.";
        await wait(200);
        break;
      case "drift":
        A.sfx.slide();
        await TB.syncBoard(ev.snap.board, view, { ms: 380 });
        if (!said.has("drift")) { said.add("drift"); ui.detail.innerHTML = "The current carries your creature one lane along."; }
        break;
      case "erupt":
        A.sfx.slam(); W.shake = 0.035;
        TB.setTerrain(floorOf(ev.snap), TERRAIN_LABELS);
        if (!said.has("erupt")) { said.add("erupt"); speak(pick(RUN_LINES.erupt)); }
        ui.detail.innerHTML = ev.card ? `A vent bursts open under your <b>${ev.card.name}</b>. That lane is hot now: +1 attack, for both sides.` : "A vent bursts open in an empty lane. It's hot now: +1 attack, for both sides.";
        await wait(450);
        break;
      case "weld":
        A.sfx.creak(); W.shake = 0.02;
        TB.setTerrain(floorOf(ev.snap), TERRAIN_LABELS);
        if (ev.lane >= 0) { if (!said.has("weld")) { said.add("weld"); speak(pick(RUN_LINES.weld)); } ui.detail.innerHTML = "The Foreman welds a plate over one of your lanes. Nothing can be played there for two turns."; }
        else { A.sfx.slam(); speak(pick(RUN_LINES.hammer)); ui.detail.innerHTML = "Nowhere left to weld. The Foreman's hammer comes down instead."; }
        await wait(450);
        break;
      case "cool": case "thaw": TB.setTerrain(floorOf(ev.snap), TERRAIN_LABELS); break;
      // the pods' twists
      case "lullaby":
        if (ev.lane < 0) break;
        A.sfx.breath(); await TB.armTo(ev.lane, 1, 360);
        if (!said.has("lullaby")) { said.add("lullaby"); speak(pick(RUN_LINES.lullaby)); }
        ui.detail.innerHTML = `<b>Lullaby.</b> Your <b>${ev.card.name}</b> nods off. It'll miss its next attack.`;
        await wait(350); break;
      case "snore": A.sfx.miss(); await TB.hitFx(ev.side, ev.lane); ui.detail.innerHTML = "<b>Asleep.</b> It sleeps through its attack."; await wait(250); break;
      case "tithe":
        if (!ev.card) break;
        A.sfx.slide();
        if (!said.has("tithe")) { said.add("tithe"); speak(pick(RUN_LINES.tithe)); }
        ui.detail.innerHTML = `<b>The collection.</b> Your <b>${ev.card.name}</b> costs 1 more now, for good (${ev.card.cost} Breath).`;
        TB.layoutHand(S.hand, { sel: null, poor: (c) => c.cost > S.breath, show: true });
        await wait(400); break;
      case "ice":
        A.sfx.hiss?.(); W.shake = 0.012;
        TB.setTerrain(floorOf(ev.snap), TERRAIN_LABELS);
        if (!said.has("iced")) { said.add("iced"); speak(pick(RUN_LINES.iced)); }
        ui.detail.innerHTML = "<b>The freezer.</b> A lane ices over. Nothing in it attacks, on either side, for two turns.";
        await wait(400); break;
      case "frozen": break;
      case "reflect":
        A.sfx.echo(); W.shake = 0.01;
        await TB.syncBoard(ev.snap.board, view, { ms: 600 });
        if (!said.has("reflect")) { said.add("reflect"); speak(pick(RUN_LINES.reflect)); }
        ui.detail.innerHTML = "<b>The mirror turns.</b> Your row is reversed, end to end.";
        await wait(350); break;
      case "tuck":
        if (ev.from < 0) break;
        A.sfx.breath();
        await TB.armTo(ev.from, 1, 420);
        await TB.syncBoard(ev.snap.board, view, { ms: 400 });
        if (!said.has("tuck")) { said.add("tuck"); speak(pick(RUN_LINES.tuck)); }
        ui.detail.innerHTML = `${S.enc.key === "core" ? "MOTHER" : "The Matron"} tucks your <b>${ev.card.name}</b> back into your hand. Hush now. You'll have to pay to play it again.`;
        break;
      case "shock": A.sfx.hit(); W.shake = 0.008; await wait(120); break;
      case "convert":
        if (ev.from < 0) break;
        A.sfx.echo();
        await TB.armTo(ev.from, 1, 420);
        await TB.syncBoard(ev.snap.board, view, { ms: 600 });
        if (!said.has("convert")) { said.add("convert"); speak(pick(RUN_LINES.convert)); }
        const dc = S.enc.key === "core" ? "MOTHER" : "The Deacon";
        ui.detail.innerHTML = ev.to ? `${dc} calls your <b>${ev.card.name}</b> across the aisle. It sits down on MOTHER's side.` : `${dc} lays ${S.enc.key === "core" ? "her" : "his"} hands on your <b>${ev.card.name}</b>.`;
        break;
      case "pot":
        A.sfx.die(); W.shake = 0.015;
        if (ev.card) { TB.vanishFromHand(ev.card.uid); ui.detail.innerHTML = S.enc.key === "bookie" ? `The Bookie takes your <b>${ev.card.name}</b> as a stake. <b>+1 attack</b> for the house.` : S.enc.key === "core" ? `MOTHER takes your <b>${ev.card.name}</b> for the pot. Her core glows: <b>+1 attack</b>.` : `The Cook takes your <b>${ev.card.name}</b> for the pot. She eats well: <b>+1 attack</b> for the Cook.`; if (!said.has("pot")) { said.add("pot"); speak(pick(RUN_LINES.pot)); } }
        await TB.syncBoard(ev.snap.board, view, { ms: 300 });
        await wait(400);
        break;
      case "hymn":
        A.sfx.breath();
        await TB.syncBoard(ev.snap.board, view, { ms: 300 });
        ui.detail.innerHTML = "The congregation sings. Every creature on the table is mended, hers and yours.";
        if (!said.has("hymn")) { said.add("hymn"); speak(pick(RUN_LINES.hymn)); }
        await wait(500);
        break;
      case "swallow":
        A.sfx.die(); W.shake = 0.02;
        W.port.flash?.();
        if (ev.card) { TB.vanishFromHand(ev.card.uid); speak(pick(RUN_LINES.swallow)); ui.detail.innerHTML = `The Lamplighter swallowed your <b>${ev.card.name}</b>.`; }
        else speak(pick(RUN_LINES.swallowMiss));
        await wait(500);
        break;
      case "mirror":
        A.sfx.echo();
        await TB.syncBoard(ev.snap.board, view, { ms: 300 });
        if (!said.has("mirror")) { said.add("mirror"); speak(pick(RUN_LINES.mirror)); ui.detail.innerHTML = `A copy of your <b>${ev.card.name}</b> appears in MOTHER's Deep. A weaker one. For now.`; }
        break;
      case "mimic":
        A.sfx.echo();
        await TB.armTo(ev.lane, 1, 360);
        await TB.syncBoard(ev.snap.board, view, { ms: 300 });
        if (!said.has("mimic")) { said.add("mimic"); speak(pick(RUN_LINES.mimic)); }
        ui.detail.innerHTML = S.enc.key === "first" ? `The First copied your <b>${ev.card.name}</b> into MOTHER's Deep.` : `MOTHER copied your <b>${ev.card.name}</b> into her Deep.`;
        break;
      case "vent":
        A.sfx.hiss?.(); TB.setAir(ev.air);
        ui.air.textContent = ev.air + "%";
        if (!said.has("vent")) { said.add("vent"); speak(pick(RUN_LINES.vent)); }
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
        if (ev.side === "mother" && BOSS_DOWN[ev.card.id]) ui.detail.innerHTML = BOSS_DOWN[ev.card.id];
        if (ev.card.talks) ada(ADA.die);
        break;
      case "spawn": case "grow": if (ev.fry) ui.detail.innerHTML = "<b>Spawning.</b> A Fry hatches beside it."; if (ev.frenzy) ui.detail.innerHTML = "<b>Frenzy.</b> Hurting it only makes it angrier."; await TB.syncBoard(ev.snap.board, view, { ms: 200 }); break;
      case "implode": once("implode"); W.shake = 0.02; break;
      // the newer sigils: a word in the panel, so you can see what fired
      case "shell": A.sfx.miss(); await TB.hitFx(ev.side, ev.lane); ui.detail.innerHTML = "<b>Carapace.</b> The blow glances off its shell."; await wait(200); break;
      case "molt": A.sfx.bubble(); await TB.syncBoard(ev.snap.board, view, { ms: 260 }); ui.detail.innerHTML = "<b>Molt.</b> It splits its skin and crawls out, alive."; W.shake = 0.01; await wait(300); break;
      case "barb": ui.detail.innerHTML = "<b>Barbed.</b> It bleeds for touching it."; break;
      case "bloom": A.sfx.bubble(); ui.detail.innerHTML = "<b>Bloom.</b> It opens as it dies, and the creatures beside it feed."; await wait(200); break;
      case "siphon": break;
      case "ballast":
        A.sfx.ballast();
        TB.setBallast(ev.side, ev.snap.ballast[ev.side]);
        TB.ballastFx(ev.side);
        renderScore(ev.snap.ballast, ev.side);
        once("firstBallast");
        if (ev.side === "mother" && ev.snap.ballast.mother >= 6) once("motherLow");
        if (ev.side === "player" && ev.snap.ballast.player >= 6) once("playerLow");
        await wait(380);
        break;
      case "surface": A.sfx.echo(); await TB.syncBoard(ev.snap.board, view); break;
      case "dredge":
        if (ev.from < 0) { speak(pick(RUN_LINES.dredgeMiss)); W.shake = 0.03; await wait(500); break; }
        A.sfx.creak();
        await TB.armTo(ev.from, 1.25, 520);
        W.shake = 0.03; A.sfx.slam();
        await TB.syncBoard(ev.snap.board, view, { ms: 700 });
        speak(pick(RUN_LINES.dredge));
        break;
      case "stage":
        A.sfx.lose(); W.shake = 0.05; W.lampDim = 0.4;
        setMood(R.actOf(run).key, S.enc.key, ev.stage);
        if (ev.stage >= 3) speak(RUN_LINES[{ first: "stage3First", core: "stage3Core", cook: "stage3Cook" }[S.enc.key] || "stage3"], { urgent: true });
        else speak(RUN_LINES[{ bookie: "stage2Bookie", first: "stage2First", core: "stage2Core", matron: "stage2Matron", deacon: "stage2Deacon", cook: "stage2Cook", lamplighter: "stage2Lamplighter", smoker: "stage2Smoker", foreman: "stage2Foreman", mother: "stage2Mother" }[S.enc.key] || "stage2"], { urgent: true });
        TB.setHull("mother", E.hullOf(S, "mother"));
        TB.setBallast("mother", 0);
        renderScore(ev.snap.ballast);
        if (E.stagesOf(S.enc) > 1) ui.detail.innerHTML = `<b>She's back up.</b> Round ${ev.stage} of ${E.stagesOf(S.enc)}. ${E.hullOf(S, "mother")} more ballast sinks her.`;
        await TB.syncBoard(ev.snap.board, view, { ms: 500 });
        await wait(900); W.lampDim = 1;
        break;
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
let fightKey = null; // set while the fight on the table is one to keep if the page closes
function keepFight() { if (fightKey && S && scene === "battle") R.saveFight(fightKey, E.freeze(S)); }
function startBattle(enc, lines, key = null) {
  const was = key && R.loadFight(key);
  if (was === "win" || was === "lose") return Promise.resolve(was);
  TB.resetCards();
  fightKey = key;
  let mid = null; try { mid = was ? E.thaw(was) : null; } catch { mid = null; }
  if (mid) { mid.enc = enc; mid.reelOff = PZ.reelDiscount(); lines = ["The board is as you left it, Occupant. So am I."]; }
  S = mid || E.newBattle({ deck: run.deck, enc, seed: (Math.random() * 2147483646 | 0) + 1, tools: PZ.tools(), watch: PZ.watchLevel(), items: run.items, blind: PZ.has("console"), reel: PZ.reelDiscount(), ballast: run.nextBallast || 0, air: R.airOf(run) });
  if (!mid && run.nextBallast) { run.nextBallast = 0; R.saveRun(run); }
  sel = null; pingMode = false; hoverIdx = null;
  body.classList.remove("air-60", "air-40", "air-20");
  TB.setHull("mother", E.hullOf(S, "mother")); TB.setHull("player", E.hullOf(S, "player"));
  TB.setBallast("mother", S.ballast.mother); TB.setBallast("player", S.ballast.player);
  setMood(R.actOf(run).key, enc.boss ? enc.key : null);
  if (enc.boss) { A.groan(true); W.shake = 0.03; }
  scene = "battle";
  CH.hideChart(); TB.setBattleVisible(true);
  refresh(); keepFight();
  if (lines) speak(lines, { urgent: true });
  const feats = S.terrain.filter(Boolean);
  if (feats.length) ui.detail.innerHTML = "On the floor: " + feats.map((t) => `<b>${TERRAIN[t.id].name}</b> (${TERRAIN[t.id].text})`).join(" ") + " Tap one to read it again.";
  // what this pod does differently, found out at its first exercise; the rest you find out the hard way
  const podNow = run?.pod && podByKey(run.pod);
  if (podNow?.ruleShort && !run.flags.ruled) { run.flags.ruled = true; ui.detail.innerHTML = `<b>${podNow.short}.</b> ${podNow.ruleShort}` + (feats.length ? `<br>${ui.detail.innerHTML}` : ""); }
  return new Promise((res) => { battleDone = res; if (S.result) finish(); });   // closed on the last blow: it still landed
}

let airNote = "";
function finish() {
  const r = S.result, blackout = S.cause === "blackout";
  if (fightKey) R.saveFight(fightKey, r); fightKey = null;   // the result counts from this moment, even if the page closes
  if (run && S.spent.length) R.spendItems(run, S.spent);
  if (run?.wager?.state === "on") run.wager.state = r !== "win" ? "lost" : run.wager.turns && S.turn > run.wager.turns ? "missed" : "won";
  if (run) { const before = S.air; R.afterBattle(run, r, S.air); R.saveRun(run); airNote = r === "win" ? (before < 100 ? `The scrubbers catch up a little: cabin air <b>${run.air}%</b>. Air you spend stays spent between exercises.` : "") : (run.lives > 0 ? `A spare tank hisses open: cabin air back to <b>${run.air}%</b>.` : ""); }
  mem.battles++;
  if (r === "win") mem.wins++; else mem.losses++;
  if (blackout) mem.blackouts++;
  mem.last = blackout ? "blackout" : r;
  mem.lastAt = Date.now();
  saveMemory(mem);
  if (r === "win") A.sfx.win(); else A.sfx.lose();
  speak(LINES[blackout ? "blackout" : r], { urgent: true });
  if (r !== "win") { W.lampDim = 0.2; W.shake = 0.03; }
  setTimeout(() => { W.lampDim = 1; const done = battleDone; battleDone = null; done?.(r); }, 2600);
}

function endScreen(won) {
  const deck = run.deck.length;
  $("#endScreen").dataset.kind = "run";
  $("#endKicker").textContent = won ? "The bottom of the chart" : `${R.ACTS[run.act].name} · ${R.depthOf(run)}m · ${run.won} exercise${run.won === 1 ? "" : "s"} won`;
  $("#endTitle").textContent = won ? "MOTHER IS QUIET" : "THE TANKS ARE EMPTY";
  $("#endText").textContent = won
    ? "Her hand drops onto the table and stays there. The lens over the console clicks, and clicks, and goes dark. For a long time there is only the pump, and your own breathing. Then the lamp comes back on, and there is a fresh chart on the felt."
      + (PZ.escaped() ? "" : " By the hatch, the HAND seal clicks over to green. Her hand is off the door." + (PZ.hatchLeft().length ? " Still between you and the open hatch: " + PZ.hatchLeft().join(" ") : " Nothing else holds it now. The keypad by the hatch is waiting for its code."))
    : "The last spare tank hisses out. The pod is very quiet. MOTHER gathers the cards, and the bathysphere goes back to the top of the chart.";
  $("#endStats").textContent = `Deck of ${deck} · exercises won ${run.won} · runs ${mem.runs || 0}, beaten ${mem.runWins || 0}`;
  $("#againBtn").textContent = "New run";
  $("#endScreen").hidden = false;
  $("#againBtn").focus();
}
$("#againBtn").addEventListener("click", () => {
  $("#endScreen").hidden = true;
  if ($("#endScreen").dataset.kind === "hatch") {
    W.lampDim = 1;
    if (S && !S.result) return;
    return goThrough();
  }
  if ($("#endScreen").dataset.kind === "ending") { W.lampDim = 1; return enterCorridor("core"); }
  beginRun(freshRun());
});

/* ---------- the run ---------- */
const TOPY = 0.74;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function showMap() {
  scene = "map";
  if (airNote) { ui.detail.innerHTML = airNote; airNote = ""; }
  TB.resetCards(); TB.setBattleVisible(false);
  TB.setLives(Math.max(0, run.lives));
  TB.setCounts(run.deck.length, 10);
  TB.setAir(R.airOf(run)); ui.air.textContent = R.airOf(run) + "%";
  body.classList.remove("air-60", "air-40", "air-20");
  CH.showChart(run, R.nextNodes(run));
  setMood(R.actOf(run).key);
  setNav();
}

async function beginRun(r, resumed = false) {
  run = r;
  const tok = ++runToken; waiters.length = 0; renderChoices();
  said = new Set();
  if (!run.pod) { mem.runs = (mem.runs || 0) + (resumed ? 0 : 1); saveMemory(mem); }
  R.saveRun(run);
  showMap();
  setKeeper(run.pod || null); PR.showRoom(run.pod || null);
  if (run.pod && !resumed) speak(keeper?.lines.intro || podByKey(run.pod).intro, { urgent: true });
  else if (resumed) speak(RUN_LINES.mapResume);
  else if (mem.runs > 1 && !mem.bosses?.dredger) speak(pick(RUN_LINES.map));

  mapLoop(tok);
}

async function mapLoop(tok) {
  if (run.pending) { const n = R.nodeAt(run, run.row, run.lane); await runNode(n); if (run.done || tok !== runToken) return; }
  for (;;) {
    showMap();
    if (!said.has("map")) { said.add("map"); if (run.row === 0) speak(RUN_LINES.mapFirst, { force: true, still: () => scene === "map" }); }
    let chosen = null;
    for (;;) {
      const hint = chosen ? `Tap it again, or press Go, to head for the ${R.nodeInfo(run, chosen).name.toLowerCase()}.` : "Choose where to go next on the chart. Tap your deck to look through it. Hold a card to read it.";
      const extra = run.pod ? [{ id: "leavePod", label: "Leave the pod" }] : PZ.escaped() ? [{ id: "corridor", label: "Through the hatch" }] : [];
      const res = await waitFor({ node: true, buttons: chosen ? [{ id: "go", label: `Go: ${R.nodeInfo(run, chosen).name}`, primary: true }, ...extra] : extra, hint });
      if (tok !== runToken) return;
      if (res.id === "corridor") { R.saveRun(run); return enterCorridor(); }
      if (res.id === "leavePod") { R.saveRun(run); speak(pick(RUN_LINES.podLeft)); return enterCorridor(run.pod); }
      if (res.type === "node") {
        if (chosen && res.node.lane === chosen.lane) break;
        chosen = res.node; A.sfx.slide();
        ui.detail.innerHTML = `<b>${R.nodeInfo(run, chosen).name}</b>. ${R.nodeInfo(run, chosen).blurb}`;
        continue;
      }
      if (res.id === "go") break;
    }
    ui.detail.innerHTML = "";
    const from = run.lane;
    const node = R.moveTo(run, chosen.lane);
    run.pending = true; R.saveRun(run);
    A.sfx.step();
    setNav();
    await CH.advance(run, from, null);
    await runNode(node);
    if (run.done || tok !== runToken) return;
  }
}

async function runNode(node) {
  curNode = node;
  switch (node.type) {
    case "battle": case "boss": case "elite": case "gate": await runBattle(node); break;
    case "wreck": await stationWreck(node); break;
    case "air": await stationAir(node); break;
    case "echo": await stationEcho(node); break;
    case "trawl": await stationTrawl(node); break;
    case "pressure": await stationPressure(node); break;
    case "graft": await stationGraft(node); break;
    case "brood": await stationBrood(node); break;
    case "chute": await stationChute(node); break;
    case "splice": await stationSplice(node); break;
    case "furnace": await stationFurnace(node); break;
    case "mutate": await stationMutate(node); break;
    case "moult": await stationMoult(node); break;
    case "clone": await stationClone(node); break;
    case "bench": await stationBench(node); break;
    case "secret": await stationSecret(node); break;
  }
  if (run.done) return;
  noteCombos();
  run.pending = false;
  R.saveRun(run);
}

const BOSS_LINES = { first: "bossFirst", core: "bossCore", matron: "bossMatron", deacon: "bossDeacon", cook: "bossCook", dredger: "boss", lamplighter: "bossLamplighter", smoker: "bossSmoker", foreman: "bossForeman", mother: "bossMother" };
// MOTHER's wager: two bets, their prizes, and no. What you chose is kept with the
// run, so closing the page can't change it (or pay it twice).
async function offerWager(node, here) {
  if (run.wager?.at === here) return null;
  const bets = R.wagerOffer(run, node);
  if (!bets) return null;
  enterStation([pick(RUN_LINES.wager)]);
  ui.detail.innerHTML = `<b>A wager, if you want one.</b>` + bets.map((b) => `<br><b class="bet">${b.name}</b> ${b.bet}<br><span class="prize">Prize: ${b.prize.text}</span>`).join("");
  ui.detail.classList.add("keep");   // the bets stay up until you've chosen
  const res = await waitFor({ buttons: [...bets.map((b) => ({ id: b.key, label: b.name })), { id: "no", label: "No bet", primary: true }], hint: "Take one of her bets, or play the exercise as it is." });
  ui.detail.classList.remove("keep");
  const b = bets.find((x) => x.key === res.id);
  run.wager = b ? { at: here, key: b.key, turns: b.turns || 0, prize: b.prize, state: "on" } : { at: here, state: "no" };
  if (b?.ballast) run.nextBallast = Math.max(run.nextBallast || 0, b.ballast);
  R.saveRun(run);
  ui.detail.innerHTML = ""; scene = "map";
  return b;
}
async function settleWager(node, here) {
  const w = run.wager;
  if (w?.at !== here || (w.state !== "won" && w.state !== "missed")) return;
  if (w.state === "missed") { w.state = "done"; R.saveRun(run); speak(pick(RUN_LINES.wagerMissed)); return wait(1500); }
  const p = w.prize;
  if (p.kind === "net") { await stationTrawl(node, { rich: true, lines: [pick(RUN_LINES.wagerWon)] }); w.state = "done"; return R.saveRun(run); }
  enterStation([pick(RUN_LINES.wagerWon)]);
  w.state = "done";
  if (p.kind === "feed") { const id = R.feed(run, p.uid) ? p.uid : null; if (id != null) { const c = R.asCard(run.deck.find((x) => x.uid === id)); await CH.spreadCards([c], [{ x: 0, z: 0.04, scale: 1.1 }], { from: V3(0, TOPY + 0.4, -0.7) }); A.sfx.slam(); } }
  if (p.kind === "item") { R.addItem(run, p.id); }
  if (p.kind === "air") { R.addAir(run, p.n); }
  R.saveRun(run);
  ui.detail.innerHTML = `<b>You won the wager.</b> ${p.text}`;
  await waitFor({ buttons: [{ id: "ok", label: "Take it", primary: true }], hint: "" });
  await leaveStation();
}

async function runBattle(node) {
  const enc = R.encounterFor(run, node);
  const here = [run.act, R.levelOf(run), run.row, run.lane].join(":");
  const afterWin = async (again) => {
    await settleWager(node, here);
    if (node.type === "elite") { speak(RUN_LINES.eliteWon); return stationTrawl(node, { rich: true }); }
    if (node.type === "boss") return bossBeaten(enc.key, again);
    if (node.type === "gate") { await stationTrawl(node, { rich: true }); return levelDown(enc.name); }
  };
  if (run.wonAt === here) return afterWin(true);   // you'd won it, and left before taking the prize
  let lines = run.pod && enc.edge >= 2 && node.type !== "boss" ? [pick(RUN_LINES.matched)] : node.type === "boss" ? RUN_LINES[BOSS_LINES[enc.key]] : node.type === "elite" || node.type === "gate" ? [pick(RUN_LINES.elite)] : run.won === 0 && !mem.battles ? ["Breathe in. Breathe out. Now: draw."] : [pick(RUN_LINES.battle)];
  const bet = await offerWager(node, here);
  if (bet) lines = [pick(RUN_LINES.wagerOn)];
  for (;;) {
    const on = run.wager?.at === here && run.wager.state === "on" ? run.wager.key : null;
    const r = await startBattle(on ? R.wagerEnc(enc, on) : enc, lines, `${run.seed}:${here}:${run.won}:${run.lives}`);
    if (r === "win") {
      run.won++;
      // in a pod, an easy win is noticed: the next exercises come to meet you
      if (run.pod && S) run.ease = Math.max(0, Math.min(3, (run.ease || 0) + (S.ballast.player <= 2 ? 1 : S.ballast.player >= 5 ? -1 : 0)));
      run.wonAt = here; R.saveRun(run);
      return afterWin(false);
    }
    run.lives--;
    run.ease = 0;
    TB.setLives(Math.max(0, run.lives));
    setNav();
    if (run.lives < 0) return run.pod ? podFailed() : finishRun(false);
    R.saveRun(run);
    lines = run.lives === 0 ? [...RUN_LINES.lifeLost, ...RUN_LINES.lastLife] : RUN_LINES.lifeLost;
    await wait(600);
  }
}

// An act's boss is down: tell the cabin, then go deeper (or end the run).
async function bossBeaten(key, again = false) {
  mem.bosses ||= {};
  if (run.pod) { if (!again) { mem.bosses[key] = (mem.bosses[key] || 0) + 1; saveMemory(mem); } PP.refresh(); return run.pod === "core" ? coreBeaten() : podCleared(key); }
  const first = !mem.bosses[key];
  if (!again) { mem.bosses[key] = (mem.bosses[key] || 0) + 1; saveMemory(mem); }
  if (!run.beat.includes(key)) run.beat.push(key);
  if (key === "mother") return finishRun(true);
  speak(RUN_LINES[key + "Down"], { urgent: true });
  const hint = { dredger: ["shaken", "Something in the cabin has changed. Stand up and look around."], lamplighter: ["lightsOutside", "Something has changed outside the porthole."], smoker: ["pipes", "The pipe over the valve wall has started knocking."], foreman: ["welded", "Something has been welded to the wall beside the hatch."] }[key];
  if (first && hint) setTimeout(() => speak(PUZZLE_LINES[hint[0]]), 6000);
  if (first && hint) setTimeout(() => { ui.detail.innerHTML = hint[1]; }, 7000);
  await wait(3200);
  const had = run.lives; R.nextAct(run);
  R.saveRun(run);
  TB.setLives(Math.max(0, run.lives));
  speak(RUN_LINES.actDone);
  ui.detail.innerHTML = `<b>${R.ACTS[run.act].name}.</b> A new chart, ` + (run.lives > had ? "and a fresh spare tank." : had > run.lives ? `and a weight of water that crushes spare tanks. <b>Only ${R.TRENCH_TANKS} hold</b> down here.` : `and no room for more tanks: only ${R.TRENCH_TANKS} hold at this depth.`);
  airNote = ui.detail.innerHTML;
}

// A pod level's guardian is down: the next level's chart, a little deeper and a little harder.
async function levelDown(name) {
  speak(RUN_LINES.levelDown);
  await wait(600);
  R.nextLevel(run);
  R.saveRun(run);
  TB.setLives(Math.max(0, run.lives));
  const n = R.levelOf(run) + 1, m = R.levelsOf(run);
  ui.detail.innerHTML = `<b>${name}</b> is down. <b>Level ${n} of ${m}</b>${n === m ? ", the last" : ""}: a new chart, deeper in. Fresh air${run.lives > 0 ? ", and your spare tank" : ""}.`;
  airNote = ui.detail.innerHTML;
}

function finishRun(won) {
  run.done = won ? "won" : "lost";
  if (won) mem.runWins = (mem.runWins || 0) + 1;
  saveMemory(mem);
  R.clearRun();
  // The first time you beat her, MOTHER tells you what you are.
  const reveal = won && (mem.runWins || 0) === 1;
  if (reveal) { mem.copy = 4111 + (mem.runs || 1); saveMemory(mem); }
  speak(won ? (reveal ? RUN_LINES.reveal.map((l) => l.replace("{N}", mem.copy.toLocaleString("en-GB"))) : RUN_LINES.runWin) : RUN_LINES.runLose, { urgent: true });
  if (!reveal) return void setTimeout(() => endScreen(won), 3500);
  // she takes her time over this one; you needn't
  const tok = runToken, b = document.createElement("button");
  b.type = "button"; b.className = "btn"; b.textContent = "Go on"; b.id = "goOn";
  const on = () => { clearTimeout(t); b.remove(); if (tok === runToken) endScreen(won); }, t = setTimeout(on, 26000);
  b.addEventListener("click", on); setTimeout(() => { if (tok === runToken) ui.choices.appendChild(b); }, 3000);
}

/* ---------- the Corridor: the pods behind the hatch ---------- */
// mem.corridor: { deck: [specs], nextUid, cleared: { podKey: true } }
// The first time you go through a pod's door, it gets its name in the corridor.
function sawPod(key) { const c = corridor(); c.seen ||= {}; if (!c.seen[key]) { c.seen[key] = true; saveMemory(mem); } }
function corridor() {
  if (!mem.corridor) {
    const c = { deck: [], nextUid: 1, cleared: {} };
    const ids = [...STARTER_DECK, ...PZ.unlockedCards(), ...(PZ.hasPump() ? ["bilgepump"] : [])];
    c.deck = ids.map((id) => ({ uid: c.nextUid++, id, power: CARDS[id].power, hp: CARDS[id].hp, sigils: [...CARDS[id].sigils] }));
    mem.corridor = c; saveMemory(mem);
  }
  return mem.corridor;
}
// The first door is open. Every door after it has a keypad, and its four numbers
// are hidden in the pod before it (podpuzzles.js).
function doorStates() {
  const c = corridor();
  if (!c.unlocked) {
    // a save from before the keypads: every door you could already open stays open
    c.unlocked = {}; let open = false;
    for (const p of PODS) { if (c.cleared[p.key]) c.unlocked[p.key] = true; else if (!open) { c.unlocked[p.key] = true; open = true; } }
    saveMemory(mem);
  }
  return PODS.map((p, i) => {
    let state = "locked";
    if (c.cleared[p.key]) state = p.again ? "again" : "cleared";
    else if (i === 0 || c.unlocked[p.key]) state = "open";
    return { num: p.num, short: p.short, key: p.key, state };
  });
}
// The corridor behind the hatch: a real place. You walk through the hatch into
// it, up to a door, and in. Coming out of a pod, you come out of its door.
function fade(to, ms = 380) {
  let f = $("#fadeVeil");
  if (!f) { f = document.createElement("div"); f.id = "fadeVeil"; f.style.cssText = "position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:40;transition:opacity .38s"; document.body.appendChild(f); }
  f.style.transitionDuration = ms + "ms";
  f.style.opacity = String(to);
  return wait(ms);
}
async function walk(pose, ms) { busy = true; await moveCamera(pose.pos, pose.at, ms); busy = false; }
async function walkIn() {
  A.sfx.step();
  if (mode === "seated") await walk({ pos: SPOTS.stand.pos, at: [CO.CX, 1.1, 4.0] }, 800);
  await walk(CO.THROUGH.near, 900);
  A.sfx.step();
  await walk(CO.THROUGH.past, 800);
  await walk(CO.ENTRY, 600);
}
async function walkOut() {
  A.sfx.step();
  await walk(CO.THROUGH.back, 900);
  A.sfx.step();
  await walk(CO.THROUGH.inside, 800);
  mode = "seated"; setNav();
  const p = seatedPose(); await walk(p, 900);
}
async function enterCorridor(from = null) {
  const tok = ++runToken; waiters.length = 0; renderChoices();
  const fromPod = from && podByKey(from) ? from : null;
  const already = scene === "corridor" && mode === "corridor";
  scene = "corridor"; S = null; ui.detail.innerHTML = "";
  TB.resetCards(); TB.setBattleVisible(false); CH.clearMarks?.(); await CH.clearSpread(); CH.hideChart();
  if (tok !== runToken) return;
  curSpot = null; curClose = null; PZ.atSpot(null);
  setMood("corridor"); W.port && (W.port.view = "dark");
  setKeeper(null);
  await Promise.race([CO.dress(), wait(6000)]);   // its furniture, if it isn't here yet
  let doors = doorStates();
  CO.setDoors(doors); CO.shutAll();
  for (const d of doors) if (d.state !== "locked" && CO.hasKeypad(d.key)) { CO.setWheels(d.key, PP.codeFor(d.key)); CO.keypadLit(d.key, true); }
  let at = null, atPad = false, note = "";
  if (fromPod) {
    // out through the pod's own door
    await fade(1);
    mode = "corridor"; setNav(); PR.showRoom(null);
    CO.swing(fromPod, 1, 0);
    const p = CO.doorPose(fromPod, W.aspect); snapCamera(p.pos, p.at);
    await fade(0);
    A.sfx.creak(); CO.swing(fromPod, 0, 600);
    at = fromPod;
  } else if (!already) {
    await fade(0, 1);
    await walkIn();
    mode = "corridor"; setNav();
  } else { mode = "corridor"; setNav(); }
  if (tok !== runToken) return;
  if (!said.has("corridor")) { said.add("corridor"); speak(mem.corridorSeen ? pick(RUN_LINES.corridorBack) : RUN_LINES.corridorFirst, { urgent: true }); mem.corridorSeen = true; saveMemory(mem); }
  let saved = R.loadPodRun();
  // A door says little until you've been through it: its number, what you can
  // hear or smell from out here, and the lamp. Its name and the rest wait inside.
  const doorText = (d, pod) => {
    const prev = podByKey(PP.chainOf(pod.key));
    const known = !!(corridor().seen?.[pod.key] || corridor().cleared[pod.key] || saved?.pod === pod.key);
    const outside = d.state === "locked" ? pod.sealed || "" : known ? pod.door : pod.unknown || pod.door;
    const state = { open: `The lamp over it is <b>green</b>: it's open.`, again: "The lamp is <b>amber</b>: you can go in again.", cleared: "The lamp is <b>blue</b>. You've been in. It's quiet in there now, and you can still go in and look round.", locked: `The lamp is <b>red</b>: locked. A keypad beside it wants four numbers.${prev ? ` They're somewhere in ${prev.special ? prev.short : `Pod ${prev.num}`}.` : ""}` }[d.state];
    return `<b>Pod ${pod.num}${pod.special || !known ? "" : ` · ${pod.short}`}.</b> ${outside} ${state}` + (saved?.pod === pod.key ? " You left it part way through." : "");
  };
  for (;;) {
    const d = at && doors.find((x) => x.key === at), pod = at && podByKey(at);
    const btns = [];
    let hint = "The corridor. Tap a door to walk up to it. Drag to look around.";
    if (d && atPad) {
      hint = "Tap a wheel to turn it.";
      btns.push({ id: "step", label: "Step back" });
    } else if (d) {
      ui.detail.innerHTML = note + doorText(d, pod); note = "";
      if (d.state === "open" || d.state === "again") {
        if (saved?.pod === at) btns.push({ id: "on", label: "Carry on inside", primary: true }, { id: "over", label: "Start it again" });
        else btns.push({ id: "in", label: pod.special ? "Open the door" : `Go into Pod ${pod.num}`, primary: true });
        if (d.state === "again" && !pod.special) btns.push({ id: "look", label: "Just look round" });
        if (at === "core" && corridor().cleared.core) btns.push({ id: "endings", label: "Choose another ending" });
        hint = "Tap the door again, or press the button, to go in.";
      } else if (d.state === "cleared" && !pod.special) {
        btns.push({ id: "look", label: "Go in and look round", primary: true });
        hint = "Tap the door again to go in and look round.";
      } else if (d.state === "locked") {
        btns.push({ id: "pad", label: "Use the keypad", primary: true });
        hint = "Tap the keypad beside the door.";
      } else hint = "Tap another door, or step back.";
      btns.push({ id: "step", label: "Step back" });
    }
    btns.push({ id: "dive", label: "Back through the hatch" });
    const res = await waitFor({ buttons: btns, door: true, hint });
    if (tok !== runToken) return;
    if (res.id === "dive") {
      ui.detail.innerHTML = "";
      await walkOut();
      if (tok !== runToken) return;
      return beginRun(R.loadRun() || freshRun(), !!R.loadRun());
    }
    if (res.id === "step" && atPad) { atPad = false; A.sfx.step(); await walk(CO.doorPose(at, W.aspect), 700); continue; }
    if (res.id === "step") { at = null; ui.detail.innerHTML = ""; A.sfx.step(); await walk(CO.ENTRY, 900); continue; }
    // the keypad: walk up to it, then turn its wheels
    if (res.id === "pad" || res.type === "keypad" || res.type === "wheel") {
      const key = res.key || at, dd = doors.find((x) => x.key === key);
      if (dd.state !== "locked") { if (key !== at) { at = key; A.sfx.step(); ui.detail.innerHTML = ""; await walk(CO.doorPose(at, W.aspect), 1000); } continue; }
      if (!atPad || key !== at) {
        at = key; atPad = true; A.sfx.step();
        const prev = podByKey(PP.chainOf(key));
        ui.detail.innerHTML = `A keypad: four number wheels, and a little red light.${prev ? ` The numbers are somewhere in ${prev.short}.` : ""}`;
        await walk(CO.keypadPose(key, W.aspect), 800);
        continue;
      }
      if (res.type !== "wheel") continue;
      const code = CO.turnWheel(key, res.i); A.sfx.click();
      if (code === PP.codeFor(key)) {
        const c = corridor(); c.unlocked[key] = true; saveMemory(mem);
        CO.keypadLit(key, true); A.sfx.unlock();
        doors = doorStates(); CO.setDoors(doors);
        await wait(400);
        atPad = false; await walk(CO.doorPose(key, W.aspect), 700);
        if (!podByKey(key).special) { A.sfx.creak(); await CO.swing(key, 1, 1200); }
        const p = podByKey(key);
        note = `The wheels click home. The keypad's light goes green, and so does the lamp over ${p.special ? "the door" : `Pod ${p.num}`}. `;
        continue;
      }
      continue;
    }
    let go = res.id;
    if (res.type === "door") {
      if (res.key !== at || atPad) {
        at = res.key; atPad = false; A.sfx.step(); ui.detail.innerHTML = "";
        const p = CO.doorPose(at, W.aspect); await walk(p, 1000);
        const dd = doors.find((x) => x.key === at);
        if (dd.state === "locked" || dd.state === "cleared") A.sfx.creak();
        continue;
      }
      if (d?.state === "cleared" && !pod.special) go = "look";
      else if (!(d && (d.state === "open" || d.state === "again"))) { A.sfx.creak(); continue; }
      else go = saved?.pod === at ? "on" : "in";
    }
    if (go === "look") return explorePod(pod, tok);
    if (go === "endings") { ui.detail.innerHTML = "The core is still quiet. The doors still answer to you."; return chooseEnding(true); }
    // through the door
    if (go === "over") { R.clearRun(true); saved = null; }
    ui.detail.innerHTML = "";
    A.sfx.unlock(); A.sfx.creak();
    await CO.swing(at, 1, 1100);
    await wait(250);
    A.sfx.step();
    await walk(CO.intoPose(at), 900);
    await fade(1);
    if (tok !== runToken) return;
    CO.swing(at, 0, 0);
    if (pod.special === "room17") { const r = enterRoom17(); await wait(300); fade(0, 1); return r; }
    // every pod is built the same as yours: the same table, someone else's light.
    // You come in through its door and cross the room to the table.
    W.tableView = "chart";
    setMood(pod.key); setKeeper(pod.key); await Promise.race([PR.showRoom(pod.key), wait(6000)]); sawPod(pod.key);
    await arriveInPod();
    if (tok !== runToken) return;
    mode = "seated"; setNav();
    await walk(seatedPose(), 900);
    if (go === "on") return beginRun(saved, true);
    const packed = await packFor(pod);
    if (tok !== runToken) return;
    if (!packed) return enterCorridor(pod.key);
    A.sfx.unlock();
    return beginRun(R.newPodRun(pod.key, packed));
  }
}
// Just inside a pod's door, then a few steps into the room.
async function arriveInPod() {
  mode = "standing"; setNav();
  snapCamera([CO.CX, 1.45, ROOM.z1 - 0.25], [0, 1.0, 0.4]);
  await fade(0);
  A.sfx.step();
  await walk({ pos: SPOTS.stand.pos, at: FACINGS[0].at }, 1100);
}
// Into a pod just to look round: no exercise, only the room and whatever's in it.
async function explorePod(pod, tok) {
  ui.detail.innerHTML = "";
  A.sfx.unlock();
  A.sfx.creak();
  await CO.swing(pod.key, 1, 1100);
  A.sfx.step();
  await walk(CO.intoPose(pod.key), 800);
  await fade(1);
  if (tok !== runToken) return;
  CO.swing(pod.key, 0, 0);
  exploring = pod.key; curSpot = null;
  setMood(pod.key); setKeeper(pod.key); await Promise.race([PR.showRoom(pod.key), wait(6000)]); sawPod(pod.key);
  await arriveInPod();
  mode = "standing"; facing = 0; setNav();
  ui.hint.textContent = hintNow();
  await waitFor({ explore: true });
  exploring = null;
  if (tok !== runToken) return;
  return enterCorridor(pod.key);
}
// Choose what to carry in. Everything else waits in the corridor.
async function packFor(pod) {
  const c = corridor();
  CH.hideChart();
  const cards = c.deck.map((sp) => R.asCard(sp));
  await CH.spreadCards(cards, CH.gridLayout(cards.length, { zTop: -0.52, zBottom: 0.47 }));
  const picked = new Set();
  for (;;) {
    const res = await waitFor({ card: (uid) => uid > 0 && !!CH.spreadRec(uid), buttons: [{ id: "go", label: `Take ${picked.size} in`, primary: picked.size > 0 }, { id: "back", label: "Not yet" }], hint: `Choose up to ${PACK} cards to carry into ${pod.short}. The rest wait in the corridor. (${picked.size}/${PACK})` });
    if (res.type === "card") {
      if (picked.has(res.uid)) { picked.delete(res.uid); CH.lift(res.uid, false); }
      else if (picked.size < PACK) { picked.add(res.uid); CH.lift(res.uid, true); }
      A.sfx.slide(); continue;
    }
    await CH.clearSpread();
    if (res.id === "back" || !picked.size) return null;
    return c.deck.filter((sp) => picked.has(sp.uid));
  }
}
// The workbench: make one of the pod's things, out of cards you carry.
async function stationBench(node) {
  const pod = podByKey(run.pod);
  enterStation(pick(RUN_LINES.bench));
  const offer = pod.recipes.map((rc, i) => R.asCard({ uid: -(i + 1), id: rc.out, power: CARDS[rc.out].power, hp: CARDS[rc.out].hp, sigils: [...CARDS[rc.out].sigils] }));
  await CH.spreadCards(offer, offer.map((c, i) => ({ x: (i - 1) * 0.26, z: 0.04, scale: 1 })), { from: V3(0, TOPY + 0.4, -0.7), stagger: 140 });
  let chosen = null;
  for (;;) {
    const rc = chosen && pod.recipes[-chosen - 1];
    if (rc) ui.detail.innerHTML = `<b>${CARDS[rc.out].name}.</b> ${rc.text} It's made out of them: it takes all their Power and Health, and their sigils.`;
    const res = await waitFor({ card: (uid) => uid < 0, buttons: chosen ? [{ id: "make", label: "Make it", primary: true }, { id: "leave", label: "Make nothing" }] : [{ id: "leave", label: "Make nothing" }], hint: chosen ? "Tap it again, or Make it." : "Choose something to make. Hold a card to read it." });
    if (res.type === "card") { if (chosen === res.uid) break; if (chosen) CH.lift(chosen, false); chosen = res.uid; CH.lift(chosen, true); A.sfx.slide(); continue; }
    if (res.id === "make") break;
    return leaveStation(RUN_LINES.left);
  }
  const rc = pod.recipes[-chosen - 1];
  const fits = (sp) => !rc.need || rc.need.some((n) => sp.sigils.includes(n));
  if (run.deck.filter(fits).length < rc.cost || run.deck.length - rc.cost < 1) { ui.detail.innerHTML = "You don't have the right things to give up for that."; await wait(1400); return leaveStation(); }
  await CH.clearSpread();
  const cards = deckCards();
  await CH.spreadCards(cards, CH.gridLayout(cards.length, { zTop: -0.52, zBottom: 0.47 }));
  const give = new Set();
  for (;;) {
    const pv = R.benchPreview(run, rc.out, [...give]), nm = CARDS[rc.out].name;
    const sofar = give.size ? ` So far: a ${pv.power}/${pv.hp} ${nm} costing ${pv.cost}${pv.sigils.length ? ` with ${pv.sigils.map((k) => SIGILS[k]?.name || k).join(", ")}` : ""}.` : "";
    const res = await pickFromDeck({ hint: `Choose ${rc.cost} to give up (${give.size}/${rc.cost}). ${rc.text}${sofar}`, ok: (sp) => fits(sp), buttons: [...(give.size === rc.cost ? [{ id: "ok", label: `Make the ${CARDS[rc.out].name}`, primary: true }] : []), { id: "leave", label: "Make nothing" }] });
    if (res.type === "card") { if (give.has(res.uid)) { give.delete(res.uid); CH.lift(res.uid, false); } else if (give.size < rc.cost) { give.add(res.uid); CH.lift(res.uid, true); } A.sfx.slide(); continue; }
    if (res.id === "leave") return leaveStation(RUN_LINES.left);
    break;
  }
  const uids = [...give];
  for (const uid of uids) { A.sfx.creak(); await CH.destroy(uid, "crush"); }
  const sp = R.make(run, rc.out, uids);
  A.sfx.take();
  ui.detail.innerHTML = `You made a <b>${sp.power}/${sp.hp} ${CARDS[rc.out].name}</b>${sp.sigils.length ? ` with ${sp.sigils.map((k) => SIGILS[k]?.name || k).join(", ")}` : ""}. It's in your deck.`;
  await wait(700);
  return leaveStation(RUN_LINES.made);
}
// The room nobody was meant to find: read it, then decide.
async function stationSecret(node) {
  const pod = podByKey(run.pod), sec = SECRETS[pod.secret];
  enterStation([pick(RUN_LINES.secretRoom)]);
  openLog(false, { kicker: sec.doc.kicker, pages: sec.doc.pages });
  await new Promise((res) => { const t = setInterval(() => { if ($("#logbook").hidden) { clearInterval(t); res(); } }, 200); });
  const res = await waitFor({ buttons: sec.choices.map((c, i) => ({ id: c.id, label: c.label, primary: i === 0 })), hint: sec.title });
  const ch = sec.choices.find((c) => c.id === res.id);
  run.flags[pod.secret] = ch.id;
  mem.discovered ||= {}; mem.discovered[pod.secret] = ch.id; saveMemory(mem);
  if (ch.flag) { mem.flags ||= {}; mem.flags[ch.flag] = true; saveMemory(mem); }
  const fx = ch.effect || {};
  if (fx.card) { const sp = R.takeCard(run, fx.card); sp.made = true; A.sfx.take(); }
  if (fx.watch) run.watch = Math.max(0, (run.watch || 0) + fx.watch);
  if (fx.hp) for (const sp of run.deck) sp.hp += fx.hp;
  if (fx.air) { R.addAir(run, fx.air); A.sfx.breath(); }
  ui.detail.innerHTML = ch.text;
  speak(pick(RUN_LINES["secret_" + ch.id] || RUN_LINES.left));
  await wait(900);
  return leaveStation();
}
// A pod's keeper is down: choose what comes out with you, and the next door opens.
async function podCleared(key) {
  const pod = podByKey(run.pod), c = corridor();
  speak(RUN_LINES[key + "Down"] || RUN_LINES.podDone, { urgent: true });
  await wait(1600);
  const found = run.deck.filter((sp) => !sp.packed);
  enterStation(RUN_LINES.bringBack);
  if (found.length) {
    const cards = found.map(R.asCard);
    await CH.spreadCards(cards, CH.gridLayout(cards.length, { zTop: -0.3, zBottom: 0.3 }));
    const keep = new Set();
    for (;;) {
      const res = await waitFor({ card: (uid) => uid > 0 && found.some((sp) => sp.uid === uid), buttons: [{ id: "ok", label: keep.size ? `Carry ${keep.size} out` : "Carry nothing out", primary: true }], hint: `You can carry ${BRING_BACK} of the things you made or found in ${pod.short} back into the corridor. (${keep.size}/${BRING_BACK})` });
      if (res.type === "card") { if (keep.has(res.uid)) { keep.delete(res.uid); CH.lift(res.uid, false); } else if (keep.size < BRING_BACK) { keep.add(res.uid); CH.lift(res.uid, true); } A.sfx.slide(); continue; }
      break;
    }
    for (const sp of found.filter((x) => keep.has(x.uid))) { const { packed, made, from, ...rest } = sp; c.deck.push({ ...rest, uid: c.nextUid++ }); }
    await CH.clearSpread();
  }
  // what you packed comes back as it is now: grafts, pressure and all
  for (const sp of run.deck.filter((x) => x.packed)) { const i = c.deck.findIndex((d) => d.uid === sp.from); if (i >= 0) { const { packed, from, ...rest } = sp; c.deck[i] = { ...rest, uid: c.deck[i].uid }; } }
  c.cleared[pod.key] = true;
  run.done = "won"; R.clearRun(true); saveMemory(mem);
  await wait(400);
  return enterCorridor(pod.key);
}
// MOTHER's core is down: the corridor is yours. Choose how it ends.
async function coreBeaten() {
  speak(RUN_LINES.coreDown, { urgent: true });
  await wait(2400);
  enterStation(RUN_LINES.endingAsk);
  return chooseEnding();
}
// again: you've beaten her before, and only want to see how else it could have gone
async function chooseEnding(again = false) {
  const c = corridor();
  const seen = mem.endings || {};
  const res = await waitFor({ buttons: ENDINGS.map((e, i) => ({ id: e.id, label: e.label + (seen[e.id] ? " (seen)" : ""), primary: i === 0 })), hint: "MOTHER's core is quiet. Every door in the city answers to you now." });
  const end = ENDINGS.find((e) => e.id === res.id);
  if (!end) return;
  mem.endings = { ...seen, [end.id]: Date.now() };
  c.cleared.core = true; mem.hadalDone = true;
  if (!again) { run.done = "won"; R.clearRun(true); }
  saveMemory(mem);
  markTrilogy();
  for (const im of new Set(end.pages.map((p) => p.img).filter(Boolean))) new Image().src = `/hadal/play/assets/end_${im}.webp?v=n0v`;
  openLog(false, { kicker: "AN ENDING · " + end.title, pages: [...end.pages, ...endingEchoes(end.id)].map((p) => ({ ...p, text: p.text.replace("{N}", copyNumber()) })) });
  await new Promise((r) => { const t = setInterval(() => { if ($("#logbook").hidden) { clearInterval(t); r(); } }, 200); });
  const n = Object.keys(mem.endings).length;
  $("#endScreen").dataset.kind = "ending";
  $("#endKicker").textContent = `An ending · ${n} of ${ENDINGS.length} found`;
  $("#endTitle").textContent = end.title;
  $("#endText").textContent = n < ENDINGS.length ? "MOTHER's door stays open. You can go back to the core and choose again." : "You've found every ending MOTHER's core can give you. There's still one door in the corridor that isn't hers.";
  $("#endStats").textContent = corridor().unlocked?.room ? "Down the corridor, the door marked 17 stands open. It isn't a pod door. It smells of beer and wet carpet." : "Down the corridor, the door marked 17 has a keypad. It isn't a pod door. It smells of beer and wet carpet. Its numbers are in MOTHER's own room.";
  $("#againBtn").textContent = "Back to the corridor";
  $("#endScreen").hidden = false;
}
// Pod 17: the bedsit over the bookmaker's, eleven kilometres down. First person,
// in its own canvas over the cabin (room17.js). The counter downstairs is a fight.
let R17 = null;
function copyNumber() { if (!mem.copy) { mem.copy = 4111 + (mem.runs || 1); saveMemory(mem); } return mem.copy; }
async function enterRoom17() {
  const tok = ++runToken; waiters.length = 0; renderChoices();
  scene = "event"; S = null; ui.detail.innerHTML = "";
  TB.resetCards(); TB.setBattleVisible(false); CH.hideChart();
  setMood("room"); setKeeper(null); PR.showRoom(null);
  R17 ||= buildRoom17({ copyNo: copyNumber(), sfx: { slide: () => A.sfx.slide(), unlock: () => A.sfx.unlock(), creak: () => A.sfx.creak(), take: () => A.sfx.take(), click: () => A.sfx.click(), splash: () => A.sfx.bubble() } });
  speak(RUN_LINES.room17In, { urgent: true });
  await R17.open({ saved: mem.room17 || null, onSave: (st) => { mem.room17 = st; saveMemory(mem); }, fight: room17Fight, gate: thirdDoor });
  if (tok !== runToken) return;
  return enterCorridor("room");
}
async function room17Fight() {
  const c = corridor();
  run = R.newPodRun("room", c.deck);
  const r = await startBattle(POD_BOSSES.bookie, RUN_LINES.bossBookie);
  run.done = r === "win" ? "won" : "lost"; R.clearRun(true);
  if (r === "win") { c.cleared.room = true; saveMemory(mem); }
  TB.resetCards(); TB.setBattleVisible(false); scene = "event"; S = null; ui.detail.innerHTML = "";
  setMood("room");
  return r;
}
// The door at the end of the street has two keyholes: this game, and the Meridian's room.
function trilogy() {
  let t = {};
  try { t = JSON.parse(localStorage.getItem("spindecks.trilogy") || "{}") || {}; } catch (e) { }
  if (!t.meridian?.bedsit) {
    // saves from before the Meridian kept this flag: look for a room it has already woken up in
    for (let i = 0; i < 12; i++) {
      try { const sv = JSON.parse(localStorage.getItem("highroller.slot." + i) || "null"); if (sv && sv.l3 && !sv.demo && sv.stats?.counters?.l2_mirror > 0) { t.meridian = { bedsit: Date.now(), from: "save" }; break; } } catch (e) { }
    }
  }
  return t;
}
function thirdDoor() {
  const t = trilogy();
  const h = !!(t.hadal?.done || mem.hadalDone), m = !!t.meridian?.bedsit;
  if (h && m) {
    const first = !t.third; t.third ||= { unlocked: Date.now() };
    try { localStorage.setItem("spindecks.trilogy", JSON.stringify(t)); } catch (e) { }
    mem.thirdUnlocked = true; saveMemory(mem);
    return { open: true, text: `${first ? "Both keys turn. " : ""}<b>The third door is open.</b> Behind it there isn't water. There's light, and air, and somewhere a long way off, the sound of something being built. It smells of stale cans and a two-bar fire. <i>You know that room. You've never left it.</i> <b>Go through: it opens into the bedsit, the real one.</b>` };
  }
  return { open: false, text: `<b>A door with two keyholes.</b> One is the shape of this street: ${h ? "it turns" : "it won't turn yet"}. The other is the shape of a room above a bookmaker's, somewhere that isn't underwater, and it won't turn. <i>Somebody has to wake up in that room first.</i>${m ? "" : " <b>(Play The Meridian until you wake in the bedsit.)</b>"}` };
}
// What you chose in the pods comes with you into the endings.
function endingEchoes(id) {
  const d = mem.discovered || {}, f = mem.flags || {}, out = [];
  const deck = corridor().deck.map((sp) => sp.id);
  if (id === "surface") {
    if (deck.includes("child")) out.push({ day: "The Child", text: "The Child from cot twelve is in the boat beside you, wrapped in the same blanket. The man with the clipboard counts you both, twice, and writes something down very carefully." });
    if (deck.includes("thawed")) out.push({ day: "4110", text: "Copy 4110 came up in the lift with you. It stands at the rail and looks for the sun for a long time, and can't find one. It still doesn't speak. Its eyebrows thaw." });
    if (d.lots === "eat") out.push({ day: "Breakfast", text: "They offer you breakfast on the boat. A tin, with a lot number on the bottom. You're so hungry." });
  }
  if (id === "stay") {
    if (f.note) out.push({ day: "The note", text: "On the back of the last page of the logs, in pencil, in your hand: <i>It's not your fault. Don't eat the tins. Find the hatch.</i> Now you know who it was for." });
    if (d.font === "font") out.push({ day: "The font", text: "The water in the font is warm and grey and moves on its own. You know what it's for now. You know exactly how much to use." });
    if (d.chairs === "sit") out.push({ day: "Your chair", text: "In Pod 15 your chair is empty. You could sit in it any time you liked. You don't need to now." });
  }
  if (id === "open") {
    if (f.unplugged) out.push({ day: "The empty chair", text: "In the long line walking out into the dark there's one gap, where the copy you unplugged would have been. They leave it, all the way, out of politeness." });
    if (d.font === "bell" || deck.includes("bell")) out.push({ day: "The bell", text: "Somebody rings the cracked bell from the chapel as they go. Everyone turns round, once, to look back at the city. Then they keep walking." });
    if (d.cots === "sing") out.push({ day: "The lullaby", text: "Someone near the front starts singing the lullaby. Everyone knows the words. Everyone always did." });
  }
  return out;
}
// The trilogy: what each game knows about the others (same site, same browser).
function markTrilogy() {
  try {
    const t = JSON.parse(localStorage.getItem("spindecks.trilogy") || "{}") || {};
    t.hadal = { done: t.hadal?.done || Date.now(), endings: Object.keys(mem.endings || {}) };
    localStorage.setItem("spindecks.trilogy", JSON.stringify(t));
  } catch (e) { }
}
async function podFailed() {
  run.done = "lost"; R.clearRun(true);
  speak(pick(RUN_LINES.podLost), { urgent: true });
  await wait(2600);
  return enterCorridor(run.pod);
}

// --- stations ---
function enterStation(lines) {
  scene = "event"; ui.detail.innerHTML = "";
  CH.hideChart(); TB.resetCards(); TB.setBattleVisible(false);
  setNav();
  speak(lines, { urgent: true });
}
const deckCards = () => run.deck.map(R.asCard);
async function leaveStation(line) {
  CH.clearMarks();
  await CH.clearSpread();
  if (line) speak(pick(line));
  scene = "map";
  setNav();
}

async function stationTrawl(node, { rich = false, lines = null } = {}) {
  enterStation(lines || (rich ? (run.pod ? [pick(RUN_LINES.eliteWon)] : ["The net's come up heavy. These are rare, Occupant. Keep one."]) : pick(RUN_LINES.trawl)));
  const ids = R.trawlOffer(run, node, { rich }), mut = R.trawlMutant(run, node, ids, { rich });
  const offer = ids.map((id, i) => R.asCard({ uid: -(i + 1), id, power: CARDS[id].power, hp: CARDS[id].hp, sigils: [...CARDS[id].sigils, ...(mut && mut.i === i ? [mut.sig] : [])], mutant: mut && mut.i === i ? 1 : 0 }));
  if (mut) ui.detail.innerHTML = `<b>A mutant.</b> The ${CARDS[ids[mut.i]].name} came up wrong: it has grown ${sigLine(mut.sig)}`;
  await CH.spreadCards(offer, offer.map((c, i) => ({ x: (i - 1) * 0.26, z: 0.04, scale: 1 })), { from: V3(0, TOPY + 0.4, -0.7), stagger: 140 });
  let chosen = null;
  for (;;) {
    const name = chosen && offer.find((c) => c.uid === chosen).name;
    const res = await waitFor({ card: (uid) => uid < 0, buttons: [...(chosen ? [{ id: "take", label: `Keep the ${name}`, primary: true }] : []), { id: "none", label: "Throw them back" }], hint: chosen ? "Tap it again to keep it, or choose another. Hold a card to read it." : "Choose one creature to keep. Hold a card to read it." });
    if (res.type === "card") {
      if (chosen === res.uid) break;
      if (chosen) CH.lift(chosen, false);
      chosen = res.uid; CH.lift(chosen, true); A.sfx.slide();
      continue;
    }
    if (res.id === "none") { speak("Straight back over the side. As you like."); return leaveStation(); }
    if (res.id === "take") break;
  }
  const id = offer.find((c) => c.uid === chosen).id;
  R.takeCard(run, id, mut && offer[mut.i].uid === chosen ? mut.sig : null);
  A.sfx.slam();
  await CH.stow(chosen);
  await CH.clearSpread(V3(0, TOPY + 0.3, -0.9));
  speak(pick(RUN_LINES.took));
  scene = "map";
}

async function pickFromDeck({ hint, ok = () => true, buttons = [] }) {
  const res = await waitFor({ card: (uid) => uid > 0 && !!CH.spreadRec(uid) && !!R.findSpec(run, uid) && ok(R.findSpec(run, uid)), buttons, hint });
  return res;
}

async function stationPressure(node) {
  const stat = R.pressureStat(node);
  const gain = stat === "power" ? "+1 attack" : "+2 health";
  enterStation([...RUN_LINES.pressure, stat === "power" ? "This chamber sharpens teeth. Each push adds 1 attack." : "This chamber hardens shells. Each push adds 2 health."]);
  const cham = CH.mark("PRESSURE", 0, -0.36);
  const cards = deckCards();
  await CH.spreadCards(cards, deckGrid(cards.length));
  const res = await pickFromDeck({ hint: `Choose a creature to put in the chamber (${gain} per push).`, buttons: [{ id: "leave", label: "Leave it" }] });
  if (res.type === "button") return leaveStation(RUN_LINES.left);
  const uid = res.uid;
  A.sfx.slide();
  for (const c of cards) if (c.uid !== uid) CH.stow(c.uid);
  await CH.moveTo(uid, cham.x, cham.z, 1);
  CH.clearMarks();
  await CH.moveTo(uid, 0, -0.06, 1.5);
  let pushes = 0;
  for (;;) {
    const r2 = await waitFor({ buttons: [{ id: "push", label: `Push (${gain})`, primary: true }, { id: "out", label: "Take it out" }], hint: pushes ? "Push again, or take it out while you can. Listen to the hull." : "Push the lever on the chamber. Push too far and it is crushed." });
    if (r2.id === "out") break;
    A.sfx.valve(); W.shake = 0.01;
    await CH.shake(uid, 0.01, 650);
    const out = R.pressurise(run, uid, stat, pushes, Math.random());
    if (out.crushed) { A.sfx.die(); W.shake = 0.03; await CH.destroy(uid, "crush"); speak(pick(RUN_LINES.crushed)); await wait(900); return leaveStation(); }
    pushes++;
    CH.repaint(uid, R.asCard(out.spec)); A.sfx.win();
    await CH.glow(uid);
    speak(pick(RUN_LINES.pushed));
  }
  await leaveStation();
}

async function stationGraft() {
  enterStation(RUN_LINES.graft);
  const give = CH.mark("GIVES", -0.2, -0.36), take = CH.mark("TAKES", 0.2, -0.36);
  const cards = deckCards();
  await CH.spreadCards(cards, deckGrid(cards.length));
  for (;;) {
    CH.dim((c) => !R.canDonate(R.findSpec(run, c.uid)));
    const a = await pickFromDeck({ hint: "Choose a creature to give up. Its sigils go to another. Hold a card to read it.", ok: R.canDonate, buttons: [{ id: "leave", label: "Leave it" }] });
    if (a.type === "button") return leaveStation(RUN_LINES.left);
    const donor = R.findSpec(run, a.uid);
    const back = CH.spreadRec(a.uid).home.clone();
    A.sfx.slide(); await CH.moveTo(a.uid, give.x, give.z, 1);
    CH.dim((c) => c.uid !== donor.uid && !R.canHost(donor, R.findSpec(run, c.uid)));
    const b = await pickFromDeck({ hint: "Choose the creature that takes its sigils.", ok: (h) => R.canHost(donor, h), buttons: [{ id: "back", label: "Choose another" }, { id: "leave", label: "Leave it" }] });
    if (b.type === "button") {
      await CH.moveTo(a.uid, back.x, back.z, CH.spreadRec(cards.find((c) => c.uid !== a.uid)?.uid)?.scale || 0.5);
      if (b.id === "leave") return leaveStation(RUN_LINES.left);
      continue;
    }
    A.sfx.slide(); await CH.moveTo(b.uid, take.x, take.z, 1);
    CH.dim(() => false);
    for (const c of cards) if (c.uid !== a.uid && c.uid !== b.uid && CH.spreadRec(c.uid)) CH.stow(c.uid);
    await Promise.all([CH.moveTo(a.uid, -0.18, -0.08, 1.25), CH.moveTo(b.uid, 0.18, -0.08, 1.25)]);
    const c = await waitFor({ buttons: [{ id: "graft", label: "Graft", primary: true }, { id: "back", label: "Choose again" }, { id: "leave", label: "Leave it" }], hint: "Graft them? The one on the left is gone for good." });
    if (c.id === "leave") return leaveStation(RUN_LINES.left);
    if (c.id === "back") { ui.detail.innerHTML = ""; CH.dim(() => false); await CH.spreadCards(cards, deckGrid(cards.length)); continue; }
    const host = R.graft(run, a.uid, b.uid);
    A.sfx.bubble(); W.shake = 0.01;
    await CH.destroy(a.uid, "burn");
    CH.repaint(b.uid, R.asCard(host)); A.sfx.win();
    await CH.glow(b.uid, [0.8, 1.6, 1.4]);
    speak(pick(RUN_LINES.grafted));
    await wait(700);
    return leaveStation();
  }
}

async function stationBrood() {
  const pairs = R.broodPairs(run);
  if (!pairs.length) { enterStation([...RUN_LINES.brood, ...RUN_LINES.broodEmpty]); await waitFor({ buttons: [{ id: "ok", label: "Back to the chart", primary: true }], hint: "You have no two creatures of the same kind." }); return leaveStation(); }
  enterStation(RUN_LINES.brood);
  const tank = CH.mark("BROOD", 0, -0.36);
  const cards = pairs.flat().map(R.asCard);
  await CH.spreadCards(cards, deckGrid(cards.length));
  for (;;) {
    const res = await pickFromDeck({ hint: "Choose a creature. It and its twin become one.", buttons: [{ id: "leave", label: "Leave it" }] });
    if (res.type === "button") return leaveStation(RUN_LINES.left);
    const a = R.findSpec(run, res.uid);
    const twin = run.deck.find((s) => s.id === a.id && s.uid !== a.uid);
    if (!twin) return leaveStation();
    A.sfx.slide();
    for (const c of cards) if (c.uid !== a.uid && c.uid !== twin.uid) CH.stow(c.uid);
    await Promise.all([CH.moveTo(a.uid, tank.x, tank.z, 1), CH.moveTo(twin.uid, tank.x + 0.02, tank.z + 0.01, 1)]);
    await Promise.all([CH.moveTo(a.uid, -0.13, -0.06, 1.3), CH.moveTo(twin.uid, 0.13, -0.06, 1.3)]);
    const ok = await waitFor({ buttons: [{ id: "fuse", label: "Put them in the tank", primary: true }, { id: "back", label: "Choose another" }, { id: "leave", label: "Leave it" }], hint: "Both go in. One comes out, with both their strength." });
    if (ok.id === "leave") return leaveStation(RUN_LINES.left);
    if (ok.id === "back") { await CH.spreadCards(cards, deckGrid(cards.length)); continue; }
    CH.clearMarks();
    A.sfx.bubble();
    await CH.moveTo(twin.uid, -0.11, -0.05, 1.3);
    await CH.shake(twin.uid, 0.008, 400);
    await CH.destroy(twin.uid, "burn");
    const fused = R.fuse(run, a.uid);
    CH.repaint(a.uid, R.asCard(fused)); A.sfx.win();
    await CH.moveTo(a.uid, 0, -0.06, 1.5);
    await CH.glow(a.uid, [1.6, 0.9, 1.4]);
    speak(pick(RUN_LINES.fused));
    await wait(700);
    return leaveStation();
  }
}

async function stationChute() {
  if (run.deck.length <= R.MIN_DECK) { enterStation([...RUN_LINES.chute, ...RUN_LINES.chuteMin]); await waitFor({ buttons: [{ id: "ok", label: "Back to the chart", primary: true }], hint: "" }); return leaveStation(); }
  enterStation(RUN_LINES.chute);
  const cards = deckCards();
  await CH.spreadCards(cards, CH.gridLayout(cards.length, { zTop: -0.52, zBottom: 0.47 }));
  let chosen = null;
  for (;;) {
    const res = await pickFromDeck({ hint: chosen ? "Tap it again to throw it away, or choose another." : "Choose a creature to throw away, or keep everything.", buttons: chosen ? [{ id: "toss", label: "Throw it away", primary: true }, { id: "leave", label: "Keep everything" }] : [{ id: "leave", label: "Keep everything" }] });
    if (res.type === "button" && res.id === "leave") return leaveStation(RUN_LINES.left);
    if (res.type === "card" && res.uid !== chosen) { if (chosen) CH.lift(chosen, false); chosen = res.uid; CH.lift(chosen, true); A.sfx.slide(); continue; }
    break;
  }
  R.removeCard(run, chosen);
  A.sfx.creak();
  await CH.destroy(chosen, "drop");
  speak(pick(RUN_LINES.tossed));
  await wait(500);
  return leaveStation();
}

// The splicing table: any two creatures become one.
async function stationSplice() {
  if (run.deck.length <= R.MIN_DECK) { enterStation([...RUN_LINES.splice, ...RUN_LINES.chuteMin]); await waitFor({ buttons: [{ id: "ok", label: "Back to the chart", primary: true }], hint: "" }); return leaveStation(); }
  enterStation(RUN_LINES.splice);
  const keep = CH.mark("KEEPS", -0.2, -0.36), give = CH.mark("GIVES", 0.2, -0.36);
  const cards = deckCards();
  await CH.spreadCards(cards, deckGrid(cards.length));
  for (;;) {
    CH.dim(() => false);
    const a = await pickFromDeck({ hint: "Choose the creature that stays. Hold a card to read it.", buttons: [{ id: "leave", label: "Leave it" }] });
    if (a.type === "button") return leaveStation(RUN_LINES.left);
    const back = CH.spreadRec(a.uid).home.clone();
    A.sfx.slide(); await CH.moveTo(a.uid, keep.x, keep.z, 1);
    CH.dim((c) => c.uid === a.uid);
    const b = await pickFromDeck({ hint: "Choose the creature it takes in. That one is gone for good.", ok: (sp) => sp.uid !== a.uid, buttons: [{ id: "back", label: "Choose another" }, { id: "leave", label: "Leave it" }] });
    if (b.type === "button") {
      await CH.moveTo(a.uid, back.x, back.z, CH.spreadRec(cards.find((c) => c.uid !== a.uid)?.uid)?.scale || 0.5);
      if (b.id === "leave") return leaveStation(RUN_LINES.left);
      continue;
    }
    A.sfx.slide(); await CH.moveTo(b.uid, give.x, give.z, 1);
    CH.dim(() => false);
    for (const c of cards) if (c.uid !== a.uid && c.uid !== b.uid && CH.spreadRec(c.uid)) CH.stow(c.uid);
    await Promise.all([CH.moveTo(a.uid, -0.18, -0.08, 1.25), CH.moveTo(b.uid, 0.18, -0.08, 1.25)]);
    const pa = R.findSpec(run, a.uid), pb = R.findSpec(run, b.uid), pv = R.splicePreview(pa, pb);
    const lost = pb.sigils.filter((x) => !pv.sigils.includes(x));
    ui.detail.innerHTML = `<b>${CARDS[pa.id].name}</b> becomes <b>${pv.power}/${pv.hp}</b>` + (pv.sigils.length ? `, with ${pv.sigils.map((k) => SIGILS[k].glyph + " " + SIGILS[k].name).join(", ")}` : "") + "." + (lost.length ? ` No room for ${lost.map((k) => SIGILS[k].name).join(", ")}.` : "") + ` <b>${CARDS[pb.id].name}</b> is gone.`;
    const c = await waitFor({ buttons: [{ id: "splice", label: "Splice them", primary: true }, { id: "back", label: "Choose again" }, { id: "leave", label: "Leave it" }], hint: "Splice them? The one on the right is gone for good." });
    if (c.id === "leave") return leaveStation(RUN_LINES.left);
    if (c.id === "back") { ui.detail.innerHTML = ""; CH.dim(() => false); await CH.spreadCards(cards, deckGrid(cards.length)); continue; }
    const host = R.splice(run, a.uid, b.uid);
    if (!host) return leaveStation();
    A.sfx.bubble(); W.shake = 0.01;
    await CH.moveTo(b.uid, -0.15, -0.07, 1.25);
    await CH.destroy(b.uid, "burn");
    CH.repaint(a.uid, R.asCard(host)); A.sfx.win();
    await CH.glow(a.uid, [1.4, 1.2, 0.8]);
    speak(pick(RUN_LINES.spliced));
    await wait(700);
    return leaveStation();
  }
}
// The furnace: burn up to three creatures; each one is a little more air.
async function stationFurnace() {
  const room = R.furnaceRoom(run);
  if (!room) { enterStation([...RUN_LINES.furnace, ...RUN_LINES.chuteMin]); await waitFor({ buttons: [{ id: "ok", label: "Back to the chart", primary: true }], hint: "" }); return leaveStation(); }
  enterStation(RUN_LINES.furnace);
  const cards = deckCards();
  await CH.spreadCards(cards, CH.gridLayout(cards.length, { zTop: -0.52, zBottom: (W.aspect || 1.5) < 1 ? 0.74 : 0.47 }));
  const chosen = [];
  for (;;) {
    const n = chosen.length;
    const hint = n ? `${n} chosen: +${n * R.FURNACE_AIR}% air.` + (n < room ? ` Choose up to ${room - n} more, or burn them.` : " Burn them?") : `Choose up to ${room} creature${room > 1 ? "s" : ""} to burn. Each gives +${R.FURNACE_AIR}% cabin air.`;
    const buttons = n ? [{ id: "burn", label: `Burn ${n}`, primary: true }, { id: "leave", label: "Keep them all" }] : [{ id: "leave", label: "Keep them all" }];
    const res = await pickFromDeck({ hint, buttons });
    if (res.type === "button" && res.id === "leave") { chosen.forEach((u) => CH.lift(u, false)); return leaveStation(RUN_LINES.left); }
    if (res.type === "button" && res.id === "burn") break;
    if (res.type !== "card") continue;
    const at = chosen.indexOf(res.uid);
    if (at >= 0) { chosen.splice(at, 1); CH.lift(res.uid, false); A.sfx.slide(); continue; }
    if (chosen.length >= room) { ui.detail.innerHTML = `The furnace takes ${room} at most. Tap a chosen one to put it back.`; continue; }
    chosen.push(res.uid); CH.lift(res.uid, true); A.sfx.slide();
  }
  const was = R.airOf(run);
  const n = R.burn(run, chosen);
  A.sfx.creak(); W.shake = 0.012;
  for (const u of chosen.slice(0, n)) { A.sfx.bubble(); await CH.destroy(u, "burn"); }
  TB.setAir?.(run.air); setNav();
  ui.detail.innerHTML = `${n} burnt. The scrubbers roar: cabin air <b>${was}%</b> → <b>${run.air}%</b>. Your deck is ${run.deck.length} now.`;
  speak(pick(RUN_LINES.burnt));
  await wait(900);
  return leaveStation();
}

// A station's spread of your deck: on a tall screen it runs on past the felt, so the cards can be bigger.
const deckGrid = (n, zTop = -0.2) => CH.gridLayout(n, { zTop, zBottom: (W.aspect || 1.5) < 1 ? 0.74 : 0.47 });
// ---------- shaping your deck: the vat, the tank, the pool ----------
const sigLine = (k) => `<b>${SIGILS[k].glyph} ${SIGILS[k].name}.</b> ${SIGILS[k].text}`;
const comboLine = (k) => `<span class="combo"><b>✧ ${COMBOS[k].name}</b> (${SIGILS[COMBOS[k].a].name} + ${SIGILS[COMBOS[k].b].name}). ${COMBOS[k].text}</span>`;
const STATION_LINES = {
  mutate: ["A vat of something green and warm. It smells like the inside of a shell. Put a creature in and it grows what the water tells it to.", "My mutagen. I'd rather you didn't ask where I keep it, Occupant."],
  moult: ["A moulting tank. A creature goes in, and comes out of its own skin, larger, and without whatever it chose to leave behind.", "Shed something, Occupant. Everything down here does."],
  clone: ["A spawning pool. Warm, still, full of eggs nobody laid. Put a creature in and something like it comes out.", "Copies, Occupant. I'm very fond of copies."],
};
async function stationMutate(node) {
  enterStation([pick(STATION_LINES.mutate)]);
  const vat = CH.mark("VAT", 0, -0.36);
  const cards = deckCards();
  await CH.spreadCards(cards, deckGrid(cards.length));
  ui.detail.innerHTML = "Choose a creature for the vat. It will be offered three sigils, and keeps the one you choose. <i>A sigil that makes a resonance with one it already has is marked ✧.</i>";
  for (;;) {
    const res = await pickFromDeck({ hint: "Choose a creature to put in the vat. Hold a card to read it.", buttons: [{ id: "leave", label: "Leave it" }] });
    if (res.type === "button") return leaveStation(RUN_LINES.left);
    const uid = res.uid, sp = R.findSpec(run, uid);
    A.sfx.slide();
    for (const c of cards) if (c.uid !== uid) CH.stow(c.uid);
    await CH.moveTo(uid, vat.x, vat.z, 1);
    await CH.moveTo(uid, 0, -0.06, 1.5);
    A.sfx.bubble(); await CH.shake(uid, 0.006, 700);
    const offer = R.mutateOffer(run, node, uid);
    const desc = (k) => { const mk = R.wouldMake(sp.sigils, k); return sigLine(k) + (mk.length ? "<br>" + mk.map(comboLine).join("<br>") : ""); };
    ui.detail.innerHTML = offer.map(desc).join("<br>");
    const full = sp.sigils.length >= R.MAX_SIGILS;
    const r2 = await waitFor({ buttons: [...offer.map((k) => ({ id: k, label: `${R.wouldMake(sp.sigils, k).length ? "✧ " : ""}${SIGILS[k].glyph} ${SIGILS[k].name}`, primary: R.wouldMake(sp.sigils, k).length > 0 })), { id: "back", label: "Choose another" }, { id: "leave", label: "Take it out" }], hint: full ? `It already carries ${R.MAX_SIGILS} sigils: to grow a new one it will have to lose one.` : "Choose the sigil it grows." });
    if (r2.id === "leave") return leaveStation(RUN_LINES.left);
    if (r2.id === "back") { ui.detail.innerHTML = "Choose a creature for the vat. It will be offered three sigils, and keeps the one you choose. <i>A sigil that makes a resonance with one it already has is marked ✧.</i>"; await CH.spreadCards(cards, deckGrid(cards.length)); continue; }
    let drop = null;
    if (full) {
      ui.detail.innerHTML = `To grow <b>${SIGILS[r2.id].name}</b>, it has to lose one of these:<br>` + sp.sigils.map(sigLine).join("<br>");
      const r3 = await waitFor({ buttons: [...sp.sigils.map((k) => ({ id: k, label: `Lose ${SIGILS[k].name}` })), { id: "leave", label: "Take it out" }], hint: "Choose the sigil it loses." });
      if (r3.id === "leave") return leaveStation(RUN_LINES.left);
      drop = r3.id;
    }
    CH.clearMarks();
    const out = R.mutate(run, uid, r2.id, drop);
    A.sfx.bubble(); W.shake = 0.01;
    CH.repaint(uid, R.asCard(out)); A.sfx.win();
    await CH.glow(uid, [0.7, 1.7, 0.9]);
    const made = R.wouldMake(out.sigils.filter((k) => k !== r2.id), r2.id);
    ui.detail.innerHTML = sigLine(r2.id) + (made.length ? "<br>" + made.map(comboLine).join("<br>") : "");
    speak(made.length ? `${COMBOS[made[0]].name}. Two sigils, singing to each other. I didn't teach it that, Occupant.` : "It grew something. It's still deciding whether it likes it.");
    await wait(900);
    return leaveStation();
  }
}
async function stationMoult() {
  enterStation([pick(STATION_LINES.moult)]);
  const tank = CH.mark("TANK", 0, -0.36);
  const cards = deckCards();
  await CH.spreadCards(cards, deckGrid(cards.length));
  CH.dim((c) => !R.findSpec(run, c.uid)?.sigils.length);
  ui.detail.innerHTML = "Choose a creature with a sigil you don't want. It sheds that sigil and comes out <b>+1 attack, +1 health</b>.";
  for (;;) {
    const res = await pickFromDeck({ hint: "Choose a creature to moult.", ok: (sp) => sp.sigils.length > 0, buttons: [{ id: "leave", label: "Leave it" }] });
    if (res.type === "button") return leaveStation(RUN_LINES.left);
    const uid = res.uid, sp = R.findSpec(run, uid);
    CH.dim(() => false); A.sfx.slide();
    for (const c of cards) if (c.uid !== uid) CH.stow(c.uid);
    await CH.moveTo(uid, tank.x, tank.z, 1);
    await CH.moveTo(uid, 0, -0.06, 1.5);
    ui.detail.innerHTML = sp.sigils.map(sigLine).join("<br>");
    const r2 = await waitFor({ buttons: [...sp.sigils.map((k) => ({ id: k, label: `Shed ${SIGILS[k].name}` })), { id: "back", label: "Choose another" }, { id: "leave", label: "Take it out" }], hint: "Choose the sigil it leaves behind." });
    if (r2.id === "leave") return leaveStation(RUN_LINES.left);
    if (r2.id === "back") { CH.dim((c) => !R.findSpec(run, c.uid)?.sigils.length); ui.detail.innerHTML = "Choose a creature with a sigil you don't want. It sheds that sigil and comes out <b>+1 attack, +1 health</b>."; await CH.spreadCards(cards, deckGrid(cards.length)); continue; }
    CH.clearMarks();
    const out = R.moult(run, uid, r2.id);
    A.sfx.creak(); await CH.shake(uid, 0.01, 600);
    CH.repaint(uid, R.asCard(out)); A.sfx.win();
    await CH.glow(uid, [1.6, 1.4, 0.8]);
    speak("It climbs out of its old skin. Bigger. Lighter. It doesn't look back at what it left.");
    await wait(800);
    return leaveStation();
  }
}
async function stationClone() {
  enterStation([pick(STATION_LINES.clone)]);
  const pool = CH.mark("POOL", 0, -0.36);
  const cards = deckCards();
  await CH.spreadCards(cards, deckGrid(cards.length));
  CH.dim((c) => !R.canClone(R.findSpec(run, c.uid)));
  ui.detail.innerHTML = "Choose a creature to copy. The copy keeps every sigil, but comes out <b>1 attack and 1 health smaller</b>. (It needs at least 2 health to spare.)";
  for (;;) {
    const res = await pickFromDeck({ hint: "Choose a creature to copy.", ok: R.canClone, buttons: [{ id: "leave", label: "Leave it" }] });
    if (res.type === "button") return leaveStation(RUN_LINES.left);
    const uid = res.uid;
    CH.dim(() => false); A.sfx.slide();
    for (const c of cards) if (c.uid !== uid) CH.stow(c.uid);
    await CH.moveTo(uid, pool.x, pool.z, 1);
    const r2 = await waitFor({ buttons: [{ id: "copy", label: "Copy it", primary: true }, { id: "back", label: "Choose another" }, { id: "leave", label: "Take it out" }], hint: "Make the copy?" });
    if (r2.id === "leave") return leaveStation(RUN_LINES.left);
    if (r2.id === "back") { CH.dim((c) => !R.canClone(R.findSpec(run, c.uid))); ui.detail.innerHTML = "Choose a creature to copy. The copy keeps every sigil, but comes out <b>1 attack and 1 health smaller</b>. (It needs at least 2 health to spare.)"; await CH.spreadCards(cards, deckGrid(cards.length)); continue; }
    CH.clearMarks();
    const copy = R.clone(run, uid);
    A.sfx.bubble(); await CH.shake(uid, 0.008, 600);
    await CH.clearSpread();
    const pair = [R.asCard(R.findSpec(run, uid)), R.asCard(copy)];
    await CH.spreadCards(pair, [{ x: -0.16, z: -0.04, scale: 1.2 }, { x: 0.16, z: -0.04, scale: 1.2 }], { stagger: 200 });
    A.sfx.win(); await CH.glow(copy.uid, [0.8, 1.3, 1.8]);
    speak("Two of them now. You won't always be able to tell which one came first. Neither will they.");
    await wait(900);
    return leaveStation();
  }
}

// A wreck: salvage one item, to be used up in some later exercise.
async function stationWreck(node) {
  enterStation([pick(RUN_LINES.wreck)]);
  const offer = R.wreckOffer(run, node);
  const full = run.items.length >= MAX_ITEMS;
  ui.detail.innerHTML = offer.map((id) => `<b>${ITEMS[id].name}.</b> ${ITEMS[id].text}`).join("<br>");
  const res = await waitFor({
    buttons: [...(full ? [] : offer.map((id) => ({ id, label: `Take the ${ITEMS[id].name.toLowerCase()}` }))), { id: "leave", label: full ? "Your pockets are full" : "Leave it all", primary: full }],
    hint: full ? `You can carry ${MAX_ITEMS} things. Use some in an exercise first.` : "Take one thing. Each is used up once, at the table, in an exercise.",
  });
  ui.detail.innerHTML = "";
  if (res.id !== "leave") { R.addItem(run, res.id); A.sfx.take?.(); speak(`The ${ITEMS[res.id].name.toLowerCase()}. I'll let you keep it. For now.`); }
  else if (full) speak(pick(RUN_LINES.wreckFull));
  scene = "map"; setNav();
}

// An air pocket: fill a spare tank, or feed a creature (+1 attack, +1 health).
async function stationAir() {
  enterStation([pick(RUN_LINES.airPocket)]);
  const here = [run.act, R.levelOf(run), run.row, run.lane].join(":"), room = run.lives < R.tanksHeld(run);
  if (run.airAt !== here) {
    const was = R.airOf(run); R.addAir(run, R.AIR_POCKET); run.airAt = here; R.saveRun(run);
    ui.detail.innerHTML = `You breathe the pocket's air. Cabin air <b>${was}%</b> → <b>${run.air}%</b>.`;
  }
  setNav(); TB.setAir(run.air);
  const res = await waitFor({ buttons: [...(room ? [{ id: "tank", label: "Fill a spare tank", primary: true }] : []), { id: "feed", label: "Feed a creature (+1/+1)", primary: !room }], hint: room ? `Rest. You have ${Math.max(0, run.lives)} spare tank${run.lives === 1 ? "" : "s"}.` : `Rest. You have ${run.lives} spare tanks, and no more will hold at this depth.` });
  if (res.id === "tank") { run.lives++; A.sfx.hiss?.(); TB.setLives(run.lives); speak("There. Breathe."); scene = "map"; setNav(); return; }
  return feedOne("Choose a creature to feed. It gets +1 attack and +1 health.");
}
async function feedOne(hint) {
  const cards = deckCards();
  await CH.spreadCards(cards, CH.gridLayout(cards.length, { zTop: -0.52, zBottom: 0.47 }));
  const res = await pickFromDeck({ hint });
  const sp = R.feed(run, res.uid);
  CH.repaint(res.uid, R.asCard(sp)); A.sfx.win();
  await CH.glow(res.uid, [1.4, 1.5, 0.8]);
  await wait(400);
  return leaveStation();
}
async function showGained(ids, line) {
  const cards = ids.map((id, i) => R.asCard({ uid: -(i + 1), id, power: CARDS[id].power, hp: CARDS[id].hp, sigils: [...CARDS[id].sigils] }));
  await CH.spreadCards(cards, cards.map((c, i) => ({ x: (i - (cards.length - 1) / 2) * 0.26, z: 0.04, scale: 1 })), { from: V3(0, TOPY + 0.4, -0.7), stagger: 140 });
  if (line) speak(line);
  await waitFor({ card: () => false, buttons: [{ id: "ok", label: "Back to the chart", primary: true }], hint: "Hold a card to read it." });
  await CH.clearSpread();
}

// An echo: something in the dark, and a choice.
async function stationEcho(node) {
  const ev = R.echoFor(node);
  enterStation([pick(RUN_LINES.echo)]);
  ui.detail.innerHTML = ev.text;
  const r = E.rng(node.seed ^ 0x99);
  const res = await waitFor({ buttons: [{ id: "yes", label: ev.yes, primary: true }, { id: "no", label: ev.no }], hint: "" });
  ui.detail.innerHTML = "";
  const yes = res.id === "yes";
  if (ev.key === "sack" && yes) {
    if (r() < 0.55) { const id = R.randomCard(r, "rare", run); R.takeCard(run, id); await showGained([id], "Something alive in the sack. It's yours."); }
    else if (run.lives > 0) { run.lives--; TB.setLives(run.lives); A.sfx.die(); W.shake = 0.03; speak("Something in the sack bit through your air line. One spare tank gone."); }
    else { const w = R.weakest(run); R.removeCard(run, w.uid); speak(`Something in the sack took your ${CARDS[w.id].name}.`); }
  } else if (ev.key === "trade" && yes && run.lives >= R.tanksHeld(run)) {
    speak("Hm. You've nowhere to put another tank, down here. Keep your creature, Occupant.");
  } else if (ev.key === "trade" && yes && run.deck.length <= R.MIN_DECK) {
    speak("You've so few left. No. Keep it. I'm not a monster, Occupant.");
  } else if (ev.key === "trade" && yes) {
    const cards = deckCards();
    await CH.spreadCards(cards, CH.gridLayout(cards.length, { zTop: -0.52, zBottom: 0.47 }));
    const p = await pickFromDeck({ hint: "Choose a creature to give her.", buttons: [{ id: "keep", label: "Keep them all" }] });
    if (p.type === "button") speak("Oh. Never mind, then. I'll ask again.");
    else {
      R.removeCard(run, p.uid); A.sfx.creak();
      await CH.destroy(p.uid, "drop");
      run.lives++; TB.setLives(run.lives);
      speak("Thank you. I'll take good care of it. Here's your tank.");
    }
    await CH.clearSpread();
  } else if (ev.key === "krill" && yes) {
    R.takeCard(run, "krill"); R.takeCard(run, "krill");
    await showGained(["krill", "krill"], "Two more mouths. Two more swarms.");
  } else if (ev.key === "hull") {
    if (yes) { const w = R.weakest(run); if (run.deck.length > R.MIN_DECK) { R.removeCard(run, w.uid); speak(`You patched it with your ${CARDS[w.id].name}. It holds.`); } else { run.nextBallast = 2; speak("Nothing thin enough to spare. The water's in."); } }
    else { run.nextBallast = 2; speak("The water's in. You'll start the next exercise heavier."); }
  } else if (ev.key === "blood" && yes && run.deck.length > R.MIN_DECK) {
    const cards = deckCards();
    await CH.spreadCards(cards, CH.gridLayout(cards.length, { zTop: -0.52, zBottom: 0.47 }));
    const p = await pickFromDeck({ hint: "Choose a creature to feed to it. Another of yours grows stronger." });
    R.removeCard(run, p.uid); await CH.destroy(p.uid, "burn");
    const others = run.deck.filter((x) => x.id !== "bilgepump");
    const lucky = others[Math.floor(r() * others.length)];
    if (lucky) { lucky.power += 2; lucky.fed = (lucky.fed || 0) + 1; const rec = CH.spreadRec(lucky.uid); if (rec) { CH.repaint(lucky.uid, R.asCard(lucky)); await CH.glow(lucky.uid, [1.6, 0.8, 0.8]); } speak(`It's gone past. Your ${CARDS[lucky.id].name} ate well.`); }
    await wait(500); await CH.clearSpread();
  } else if (ev.key === "ada" && yes) {
    const ids = Object.keys(ITEMS), id = ids[Math.floor(r() * ids.length)];
    if (R.addItem(run, id)) { A.sfx.take?.(); ada([`A ${ITEMS[id].name.toLowerCase()}. I hid it from her.`]); ui.detail.innerHTML = `You found a <b>${ITEMS[id].name}</b>. ${ITEMS[id].text}`; }
    else ada(["Your hands are full. Never mind."]);
    await wait(800);
  } else speak(pick(RUN_LINES.left));
  scene = "map"; setNav();
}

// Looking through your deck from the chart.
async function viewDeck() {
  if (scene !== "map" || CH.spreadOpen()) return;
  CH.hideChart();
  speak(pick(RUN_LINES.deck));
  const cards = deckCards();
  await CH.spreadCards(cards, CH.gridLayout(cards.length, { zTop: -0.52, zBottom: 0.32, maxScale: 0.8 }));
  await waitFor({ card: () => false, buttons: [{ id: "done", label: "Put the deck away", primary: true }], hint: `Your deck: ${cards.length} creatures. Hold one to read it. Ada and the Bubbles join you in every exercise.` });
  await CH.clearSpread();
  showMap();
  renderChoices();
}

// Picks while the chart or a station is on the table.
function onTablePick(d) {
  const w = topWaiter();
  if (!d) return;
  if (d.kind === "node" && w?.node) return w.resolve({ type: "node", node: d.node });
  if (d.kind === "spread") {
    if (w?.card && w.card(d.uid)) return w.resolve({ type: "card", uid: d.uid });
    const rec = CH.spreadRec(d.uid); if (rec) return inspectCard(rec.card, "hand");
    return;
  }
  if (d.kind === "deck" && scene === "map" && w?.node) return viewDeck();
  if (d.kind === "mother") { once("touchLens"); return; }
  if (d.kind === "tanks") { ui.detail.innerHTML = `Spare air tanks: ${Math.max(0, run.lives)} left. Lose an exercise and one is spent.`; return; }
  if (d.kind === "air") { ui.detail.innerHTML = `Cabin air: <b>${R.airOf(run)}%</b>. It carries over from one exercise to the next. A win gives back ${R.AIR_AFTER_WIN}%, an air pocket ${R.AIR_POCKET}%, a spare tank fills it to at least ${R.AIR_AFTER_TANK}%, and a new act fills it.`; return; }
  if (d.label) ui.detail.innerHTML = d.label;
}

$("#voiceBtn").setAttribute("aria-pressed", String(A.isVoiceOn()));
$("#muteBtn").setAttribute("aria-pressed", String(!A.isMuted()));
const escH = (t) => String(t).replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]);
// The codex: every sigil, and every resonance (✓ once you've had one in a deck)
function openCodex() {
  let o = document.getElementById("codex");
  if (!o) { o = document.createElement("div"); o.id = "codex"; o.className = "codex"; document.body.append(o); o.addEventListener("click", (e) => { if (e.target === o || e.target.closest(".codex-close")) o.hidden = true; }); }
  const found = new Set(mem.combos || []);
  o.innerHTML = `<div class="codex-box" role="dialog" aria-label="Sigils"><h2>Sigils</h2><p class="muted">What your creatures can carry (up to ${R.MAX_SIGILS} each). Grow them in the mutagen vat, move them in the grafting tank, shed them in the moulting tank.</p><div class="codex-grid" id="cxSig"></div><h3>✧ Resonances</h3><p class="muted">Two sigils on the same creature that make something more of each other. Their icons go gold on the card.</p><div class="codex-grid" id="cxCombo"></div><button type="button" class="btn primary codex-close">Close</button></div>`;
  const sg = o.querySelector("#cxSig"), cb = o.querySelector("#cxCombo");
  for (const [k, v] of Object.entries(SIGILS)) { const r = document.createElement("div"); r.className = "codex-row"; r.innerHTML = `<span><b>${escH(v.name)}.</b> ${escH(v.text)}</span>`; r.prepend(sigilIcon(k)); sg.append(r); }
  for (const [k, v] of Object.entries(COMBOS)) {
    const r = document.createElement("div"); r.className = "codex-row combo" + (found.has(k) ? " found" : "");
    r.innerHTML = `<span><b>${escH(v.name)}</b> <i>(${escH(SIGILS[v.a].name)} + ${escH(SIGILS[v.b].name)})</i>. ${escH(v.text)}</span>`;
    const pair = document.createElement("span"); pair.className = "pair"; pair.append(sigilIcon(v.a), sigilIcon(v.b)); r.prepend(pair); cb.append(r);
  }
  o.hidden = false;
}
// remember every resonance that has been in your deck
function noteCombos() {
  if (!run) return; const had = new Set(mem.combos || []); let n = had.size;
  for (const sp of run.deck) for (const k of combosOf(sp.sigils)) had.add(k);
  if (had.size !== n) { mem.combos = [...had]; saveMemory(mem); }
}
$("#codexBtn").addEventListener("click", openCodex);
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

/* ---------- the detail panel: fades on its own once you've had time to read it ---------- */
// Hover labels go quickly; longer notes stay a little longer. Tapping it, or
// tapping anywhere else, puts it away sooner.
let detailTimer;
new MutationObserver(() => {
  const n = ui.detail.textContent.trim().length;
  ui.detail.classList.toggle("show", n > 0);
  clearTimeout(detailTimer);
  if (n) detailTimer = setTimeout(() => ui.detail.classList.remove("show"), ui.detail.dataset.hover ? 4000 : Math.min(15000, Math.max(5000, n * 60)));
  delete ui.detail.dataset.hover;
}).observe(ui.detail, { childList: true, characterData: true, subtree: true });
ui.detail.addEventListener("click", () => { if (ui.detail.classList.contains("keep")) return; ui.detail.classList.remove("show"); A.sfx.slide(); });
document.addEventListener("pointerdown", (e) => { if (e.target === W.cv) ui.detail.classList.remove("show"); });

// A small hook for automated playtests.
window.__hadal = { W, run: () => run, scene: () => scene, pick: (d) => onPick(d), busy: () => busy, waiting: () => !!topWaiter(), S: () => S, room17: () => R17 };

/* ---------- boot ---------- */
await Promise.race([fontReady, new Promise((r) => setTimeout(r, 3000))]);   // labels are drawn once, so the lettering must be here first
initWorld($("#stage"));
const cabinFrom = W.scene.children.length;
buildProps();
PZ.initPuzzles(mem, {
  save: () => saveMemory(mem),
  detail: (t) => { ui.detail.innerHTML = t; },
  sfx: (k) => A.sfx[k]?.(),
  event: puzzleEvent,
  openLog,
  openDoc: (k) => openLog(false, k),
  unzoom: () => setTimeout(leaveClose, 300),
});
// everything your cabin has that a pod hasn't: put away when you go into a pod
PR.buildRooms(W.scene.children.slice(cabinFrom));
PP.initPodPuzzles(mem, { save: () => saveMemory(mem), sfx: (k) => A.sfx[k]?.(), note: (i) => A.organNote(i) });
TB.buildTable();
CH.buildChart();
TB.T.onSlam = () => A.sfx.slam();
W.onPick = onPick;
W.onHover = onHover;
W.canLook = () => mode !== "intro" && !busy && !TB.inspecting();
W.onLongPress = (d) => {
  if (mode !== "seated" || TB.inspecting()) return false;
  if (d?.kind === "spread") { const rec = CH.spreadRec(d.uid); if (rec) { inspectCard(rec.card, "hand"); return true; } return false; }
  if (!S || busy || d?.kind !== "card") return false;
  const f = inspectable(findCard(d.uid));
  if (!f) return false;
  inspectCard(f.card, f.side);
  return true;
};
W.onResize = () => { TB.refitInspect(); if (mode === "seated") { const p = seatedPose(); snapCamera(p.pos, p.at); } if (S) TB.layoutHand(S.hand, { sel, hover: hoverIdx, poor: (c) => S.phase === "main" && c.cost > S.breath, show: mode === "seated" }); };
W.frame = (dt, now) => { TB.frame(dt, now, { talking, watching: W.watching, airLow: S && S.air <= 40 }); CH.frame(now); };
CO.buildCorridor(PODS);
// the intro shot: the dark table from the doorway
snapCamera([0.3, 1.7, 2.3], [0, 0.9, -0.6]);
W.lampDim = 0.35;

(async () => {
  const ok = await checkAccess();
  if (!ok) return;
  // the modelled pod; if it can't be fetched, the plain shapes stay and it still plays
  $("#startBtn").textContent = "Filling the ballast…";
  await Promise.all([fontReady, loadPod((k) => { $("#startBtn").textContent = `Filling the ballast… ${Math.round(k * 100)}%`; }).catch((e) => console.warn("pod:", e.message))]);
  // A pod left part way through: wake up in that pod, with its keeper, not in MOTHER's cabin.
  let podSaved = R.loadPodRun();
  if (podSaved?.pod === "room") { R.clearRun(true); podSaved = null; }
  if (podSaved) { setMood(podSaved.pod); setKeeper(podSaved.pod); await PR.showRoom(podSaved.pod); }
  if (podSaved || PZ.escaped()) CO.dress();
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
    mode = "seated";
    const saved = R.loadRun();
    if (podSaved) return beginRun(podSaved, true), porthole();
    speak(greeting(mem), { urgent: true });
    if (PZ.tidied()) speak(PUZZLE_LINES.tidied);
    beginRun(saved || freshRun(), !!saved);
    porthole();
  }, { once: true });
})();
