// main.js — VALE: the intake floor. You come out of the bedsit's front door into
// the complex. Everything laid over the 3D: the HUD, what's said, the fitting
// bay, the labs (breed, splice, mutate, clone, graft), the tanks, the units and
// their fights, the panels, death and the next copy, the lift.
import * as E from "./engine.js?v=ve2";
import { UNITS, ORGANS, SERUMS, MUTATE, COST, MAX_TANK, MAX_STRAND, MIN_STRAND, MAX_SERUMS, FLOOR_UNITS, FLOORS, MAX_SLOTS, BONDS, BOND_ORDER, PERKS, KNOWN_CUT, SIG, KITS } from "./data.js?v=ve2";
import { initWorld, W, POIS, setArm, raiseArm, focusOn, unfocus, glance, setUnit, setUnitChest, setLift, openLift, setPower, setCradle, setTank, shake, posNow, refreshPrompt, use } from "./world.js?v=ve2";
import { runDuel, itemPic } from "./duel.js?v=ve2";
import * as ST from "./stage.js?v=ve2";
import { specHTML, specInfo, artURL } from "./specs.js?v=ve2";
import { runEvent } from "./puzzles.js?v=ve2";
import { S, start as startAudio, setMuted, isMuted } from "./sfx.js?v=ve2";
import * as T from "./story.js?v=ve2";
import { checkAccess } from "./access.js?v=ve2";

const $ = (s, r = document) => r.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const KEY = "vale.v3.run";
const TANKS1 = { tankF: "common", tankC1: "common", tankC2: "uncommon", tankG: "rare" };
const TANKS2 = { tank2A: "uncommon", tank2B: "uncommon", tank2C: "rare" };
const TANKS40 = { tank40A: "rare", tank40B: "uncommon", tank40C: "rare" };
let TANKS = TANKS1;
const floorNo = () => run?.floor || 1;
const bossOf = () => FLOORS[floorNo()].boss;
let run = null;

// ---- saving ----
function save() { try { if (run) { if (W.cv && !W.focus) run.pos = posNow(); localStorage.setItem(KEY, JSON.stringify(run)); } } catch {} }
function load() { try { const r = JSON.parse(localStorage.getItem(KEY) || "null"); if (!r || (r.v !== 3 && r.v !== 4)) return null; if (r.v === 3) { r.v = 4; if (r.fight && !r.fight.intent) r.fight = null; } if (!r.meta) r.meta = { residue: 2 * ((r.copy || 1) - 1), earned: 2 * ((r.copy || 1) - 1), perks: {}, heir: null, known: { ...r.dead } }; return r; } catch { return null; } }
const copyShown = () => T.copyNo() + (run.copy - 1);
const ghost = (sp) => E.makeSpec({ next: 0 }, sp); // a specimen to look at, not one you own

// ---- overlays ----
let toastT = 0;
function toast(t, ms = 2200) { const el = $("#toast"); el.innerHTML = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), ms); }
let opT = 0;
function op(t) { const el = $("#op"); el.innerHTML = t; el.hidden = false; clearTimeout(opT); opT = setTimeout(() => (el.hidden = true), 4200); }
function story(pages) {
  return new Promise((res) => {
    let i = 0; const ov = $("#story"); W.busy++;
    clearTimeout(toastT); $("#toast").hidden = true;
    const show = () => { const p = pages[i]; $("#storyK").textContent = p.k || ""; $("#storyText").innerHTML = p.t.map((x) => `<p>${x}</p>`).join(""); $("#storyBtn").textContent = i < pages.length - 1 ? "Go on" : "Right"; };
    ov.hidden = false; show();
    $("#storyBtn").onclick = () => { S.click(); i++; if (i < pages.length) show(); else { ov.hidden = true; W.busy--; refreshPrompt(); res(); } };
  });
}
function say(lines) {
  return new Promise((res) => {
    const arr = (Array.isArray(lines) ? lines : [lines]).map((l) => (typeof l === "string" ? { who: "", t: l } : l));
    let i = 0; const el = $("#say"); W.busy++;
    const show = () => { const l = arr[i]; el.innerHTML = `${l.who ? `<b>${l.who}</b>` : ""}<p>${l.t}</p><small>${i < arr.length - 1 ? "tap" : "tap to close"}</small>`; };
    el.hidden = false; show();
    el.onclick = () => { S.click(); i++; if (i < arr.length) show(); else { el.hidden = true; el.onclick = null; W.busy--; refreshPrompt(); res(); } };
  });
}
// one sheet at a time; it sits over a fight too
let sheetOpen = 0;
function sheet(html, cls = "") {
  const el = $("#sheet"); el.className = `sheet ${cls}`; el.innerHTML = `<div class="sheet-in">${html}</div>`; el.hidden = false;
  if (!sheetOpen) W.busy++; sheetOpen = 1; el.scrollTop = 0; return el;
}
function closeSheet() { const el = $("#sheet"); if (el.hidden) return; el.hidden = true; el.innerHTML = ""; el.onclick = null; if (sheetOpen) { sheetOpen = 0; W.busy = Math.max(0, W.busy - 1); } refreshPrompt(); hud(); }
function confirm(text, yes = "Yes", no = "No") {
  return new Promise((res) => {
    const el = sheet(`<div class="cf">${text}</div><div class="row-btns"><button class="btn ghost" id="cNo">${no}</button><button class="btn primary" id="cYes">${yes}</button></div>`, "small");
    el.querySelector("#cYes").onclick = () => { closeSheet(); res(true); };
    el.querySelector("#cNo").onclick = () => { closeSheet(); res(false); };
  });
}
// a specimen (or anything) with some buttons under it
function info(html, actions = [], card = null) {
  return new Promise((res) => {
    const el = sheet(`<div class="si">${card ? `<div class="si-card">${card}</div>` : ""}<div class="si-txt">${html}</div></div><div class="row-btns">${actions.map((a) => `<button class="btn ${a.ghost ? "ghost" : "primary"}" data-a="${a.id}" ${a.off ? "disabled" : ""}>${a.label}</button>`).join("")}<button class="btn ghost" data-a="">Close</button></div>`, "small");
    el.onclick = (e) => { const b = e.target.closest("[data-a]"); if (!b) { if (e.target === el) { closeSheet(); res(null); } return; } if (b.disabled) return; closeSheet(); res(b.dataset.a || null); };
  });
}
const specCard = (s) => specHTML(s, { cls: "big" });

// the Symbiont's strands and the tank, as columns of specimens you can tap
function strandsHTML(sel = null, dim = null) {
  const m = run.machine;
  const cell = (u) => specHTML(run.specs[u], { cls: `${u === sel ? "sel" : ""} ${dim && !dim(u) ? "dim" : ""}` });
  return `<div class="strands" style="--n:${m.strands.length}">${m.strands.map((r, ri) => `<div class="strand"><small>Strand ${ri + 1} · ${r.length}</small>${r.map(cell).join("")}</div>`).join("")}</div>
    <div class="tankrow"><small>Holding tank · ${run.tank.length}/${MAX_TANK}</small><div class="tk">${run.tank.map(cell).join("") || `<span class="muted">Empty.</span>`}</div></div>`;
}
function pickSpec(title, filter = () => true, note = "") {
  return new Promise((res) => {
    const el = sheet(`<h3>${title}</h3>${note ? `<p class="muted">${note}</p>` : ""}${strandsHTML(null, filter)}<div class="row-btns"><button class="btn ghost" id="pkX">Cancel</button></div>`, "wide");
    el.onclick = (e) => {
      if (e.target.id === "pkX" || e.target === el) { closeSheet(); return res(null); }
      const c = e.target.closest(".sp"); if (!c || c.classList.contains("dim")) return;
      closeSheet(); res(+c.dataset.uid);
    };
  });
}

// ---- the HUD ----
function objective() {
  if (!run.machine) return "The port's pulling you left: the Fitting Bay.";
  const F = FLOORS[floorNo()], left = F.units.filter((k) => !run.dead[k]), boss = UNITS[F.boss];
  if (left.length) { const k = left[0], side = ["orderly", "warden", "accountant"].includes(k) ? "right" : "left"; return `${F.name} · units down ${4 - left.length}/4 · next: ${UNITS[k].name}, ${UNITS[k].room} (on the ${side})`; }
  if (!run.dead[F.boss]) return floorNo() === 40 ? "Only THE ORIGINAL is left: the chair, end of the corridor." : `Only ${boss.name} holds the lift now: the lobby, end of the corridor.`;
  return floorNo() === 40 ? "The chair. Choose." : floorNo() === 2 ? "The lift's open. Floor 40." : "The lift's open. Floor 2.";
}
function hud() {
  if (!run) return;
  $("#hBody").style.width = `${Math.max(0, run.body) / run.bodyMax * 100}%`;
  $("#hBody").classList.toggle("low", run.body * 3 < run.bodyMax);
  $("#hBodyT").textContent = `${Math.max(0, run.body)}/${run.bodyMax}`;
  $("#hBio").textContent = `\uE001${run.bio}`;
  $("#hCells").textContent = `\uE002${run.cells}`;
  $("#hObj").textContent = objective();
  $("#machBtn").hidden = !run.machine;
  setArm(!!run.machine, run.machine ? run.machine.strands.length : 3);
}

// ---- what the prompt says, and what using it does ----
function label(id) {
  if (UNITS[id]) return run.dead[id] ? `${UNITS[id].name} (dead)` : run.machine ? `Plug into ${UNITS[id].name}` : UNITS[id].name;
  if (TANKS[id]) return run.taken[id]?.done ? null : "A specimen tank";
  switch (id) {
    case "set17": return "Door 17";
    case "door15": case "door16": case "door18": case "door19": return `Look through door ${id.slice(4)}`;
    case "cradle": { const M = E.metaOf(run); return run.machine ? (run.copy > 1 || M.residue ? `The cradle remembers · ${M.residue} residue` : "The cradle (empty)") : "The cradle"; }
    case "note": return "The woman by the cradle";
    case "logo": return "The VALE mark";
    case "gas": return run.solved.gas ? "The gas valves (done)" : "The gas valves";
    case "fuse": return run.solved.fuse ? "The fuse panel (on)" : "The fuse panel";
    case "incubator": return "Brood tanks · breed";
    case "vat": return "Cloning vat · clone";
    case "splicer": return "The splicer · splice";
    case "bath": return "Mutagen bath · mutate";
    case "graft": return "The graft table · organs";
    case "med": return "Med bay · heal";
    case "terminal": return "Records terminal";
    case "bodyRoom": return "The gurney";
    case "lift": return run.dead[bossOf()] ? "Take the lift" : "The lift";
    case "liftDown": return "The lift you came up in";
    case "liftDown40": return "The lift";
    case "city": return "The city";
    case "ledger": return "The ledger";
    case "meter": return "The grid meter";
    case "monitors": return "The screens";
    case "table": return "The table";
    case "window40": return "The window";
    case "window": return "The observation window";
    case "board": return "The whiteboard";
    case "terminal2": return "Archive terminal";
    case "beds": return "The beds";
    case "hatch": return "Brood rack · breed";
    case "sequencer": return "The Sequencer · write a sigil";
    case "vat2": return "Cloning vat · clone";
    case "splicer2": return "The splicer · splice";
    case "graft2": return "The graft table · organs";
    case "med2": return "Med bay · heal";
  }
  return null;
}
async function onUse(id) {
  if (W.busy) return;
  S.click();
  if (UNITS[id]) return unitUse(id);
  if (TANKS[id]) return tank(id);
  const L = T.LOOK;
  switch (id) {
    case "set17": return say(L.set17(copyShown()));
    case "door15": case "door16": case "door18": case "door19": return say(L[id]);
    case "note": return say(L.note);
    case "logo": return say(L.logo);
    case "terminal": return say(L.terminal(copyShown()));
    case "bodyRoom": return say(L.bodyRoom);
    case "cradle": return cradle();
    case "fuse": return puzzle("fuse");
    case "gas": return puzzle("gas");
    case "lift": return lift();
    case "liftDown": return say(L.liftDown);
    case "window": return say(L.window);
    case "board": return say(L.board);
    case "beds": return say(L.beds);
    case "terminal2": return say(L.terminal2(copyShown()));
    case "liftDown40": case "city": case "ledger": case "meter": case "monitors": case "table": case "window40": return say(L[id]);
  }
  if (!run.machine) return say("The station hums, waiting for a Symbiont to work on. You haven't got one.");
  glance(id);
  switch (id) {
    case "incubator": return run.solved.fuse ? incubator() : say(L.noPower);
    case "vat": return run.solved.fuse ? vat() : say(L.noPower);
    case "splicer": return splicer();
    case "bath": return bath();
    case "graft": return graftTable();
    case "med": return medBay();
    case "hatch": return incubator();
    case "sequencer": return sequencer();
    case "vat2": return vat();
    case "splicer2": return splicer();
    case "graft2": return graftTable();
    case "med2": return medBay();
  }
}

// ---- what outlives a copy ----
function heirHTML(h) {
  if (h.type === "organ") return `<b>${ORGANS[h.id].name}</b> <span class="lv">${"●".repeat(h.l)}${"○".repeat(3 - h.l)}</span><p>${ORGANS[h.id].text(h.l, { n: 0 })}</p>`;
  const s = { ...h.s, uid: 0, clone: false, tumour: 0 };
  return `<div class="sv-sp">${specHTML(s)}<div><b>${s.name}</b><p>Pulse ${s.pulse} · Hide ${s.hide} · Bite ${s.bite}${s.sigils.length ? `<br>${s.sigils.length} sigil${s.sigils.length > 1 ? "s" : ""}` : ""}</p></div></div>`;
}
// dying: push one thing down the cable for the next copy
function chooseHeir() {
  return new Promise((res) => {
    const opts = E.heirOptions(run), M = E.metaOf(run);
    if (!opts.length) return res();
    const el = sheet(`<h3>Leave one thing</h3><p class="muted">The Symbiont is going cold. Before the grid takes it, you can push one thing down the cable. It'll be waiting in the cradle when the next copy wakes.</p><div class="slots">${opts.map((h, i) => `<button class="slot slot-${h.type === "organ" ? "organ" : "spec"}" data-h="${i}"><small>${h.type === "organ" ? "Organ" : "Specimen"}</small>${heirHTML(h)}</button>`).join("")}</div>${M.heir ? `<div class="row-btns"><button class="btn ghost" id="hKeep">Keep the old heirloom</button></div>` : ""}`, "wide");
    el.onclick = (e) => {
      if (e.target.id === "hKeep") { closeSheet(); return res(); }
      const b = e.target.closest("[data-h]"); if (!b) return;
      E.setHeir(run, opts[+b.dataset.h]); S.level(); save(); closeSheet(); res();
    };
  });
}
// from the second copy on: three of them in the bay, and one arm
function chooseKit() {
  return new Promise((res) => {
    const T0 = { ...run, bag: [], tank: [] };
    const card = ([k, K]) => { const t = { ...T0, specs: {}, machine: null, next: 1, meta: { ...E.metaOf(run), heir: null }, stats: run.stats, dead: {} }; E.fitMachine(t, k); const o = E.oddsOf(t, 400, true);
      const show = [...new Map(t.machine.strands.flat().map((u) => [t.specs[u].sp, u])).values()].slice(0, 6);
      return `<button class="slot kit" data-k="${k}"><small>SYMBIONT ${K.mk}</small><b>${K.name}</b><div class="kit-sp">${show.map((u) => specHTML(t.specs[u], { mini: true })).join("")}</div><p>${K.text}</p><div class="dl"><span>Ordinary pull</span> <b>${fmt(o.mid)}</b></div><div class="dl"><span>Gets through to you</span> <b>${o.hurt}</b> Body a pull</div></button>`; };
    const el = sheet(`<h3>Three in the cradle</h3><p class="muted">Each one was grown differently. They all turn towards your arm. You only have the one port.</p><div class="slots">${Object.entries(KITS).map(card).join("")}</div>`, "wide");
    el.onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b) return; closeSheet(); res(b.dataset.k); };
  });
}
// the cradle: what every copy before you left, and what to spend it on
function remembers() {
  const M = E.metaOf(run);
  const heir = M.heir ? `<div class="slot slot-${M.heir.type === "organ" ? "organ" : "spec"} heir">${heirHTML(M.heir)}<p class="muted small">Every new copy wakes with it${E.perk(run, "heir") ? `, ${E.perk(run, "heir") === 1 ? "a little" : "much"} stronger` : ""}. A dying copy can swap it.</p></div>` : `<p class="muted">Nothing yet. When a copy dies, it can leave one thing for the next.</p>`;
  const rows = Object.entries(PERKS).map(([k, p]) => {
    const l = E.perk(run, k), c = E.perkCost(run, k), ok = E.canBuyPerk(run, k);
    return `<div class="perk"><div><b>${p.name}</b> <span class="lv">${"●".repeat(l)}${"○".repeat(p.cost.length - l)}</span><p>${p.text(Math.max(1, l))}</p>${l && c != null ? `<p class="muted small">Next: ${p.text(l + 1)}</p>` : ""}</div><button class="btn ${ok ? "primary" : "ghost"} small" data-perk="${k}" ${ok ? "" : "disabled"}>${c == null ? "Full" : `<i class="rs"></i> ${c}`}</button></div>`;
  }).join("");
  const known = Object.keys(M.known).filter((k) => UNITS[k]).map((k) => UNITS[k].name).join(", ");
  const el = sheet(`<h3>The cradle remembers</h3><p class="muted">Under the glass, a list of every copy before you, each with a date and a time and the word FLATLINE. What they left is still in the grid.</p><p class="have"><i class="rs"></i> <b>${M.residue} residue</b> to spend · ${M.earned} left by every copy so far</p>
    <h4>Heirloom</h4>${heir}<h4>Spend it</h4><div class="perks">${rows}</div>
    ${known ? `<p class="muted small">Known units start with ${Math.round(KNOWN_CUT * 100)}% less Core: ${known}.</p>` : ""}<div class="row-btns"><button class="btn primary" id="rX">Done</button></div>`, "wide");
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) { if (e.target === el) closeSheet(); return; }
    if (b.id === "rX") return closeSheet();
    if (b.dataset.perk && E.buyPerk(run, b.dataset.perk)) { S.level(); save(); hud(); closeSheet(); remembers(); }
  };
}

// ---- the fitting bay ----
async function cradle() {
  if (run.machine) return run.copy > 1 || E.metaOf(run).residue ? remembers() : say("The cradle's empty, and still warm. The screen says BONDED.");
  W.busy++;
  await focusOn("cradle", 1.7);
  W.busy--;
  let kit = "shoal";
  if (run.copy > 1) kit = await chooseKit(); else await story(T.FIT_FIRST(copyShown()));
  E.fitMachine(run, kit); run.story.fitted = 1;
  setCradle(true); hud(); save();
  S.level(); shake(0.06, 400);
  W.busy++; await unfocus(); await raiseArm(true, 600); await wait(700); await raiseArm(false, 500); W.busy--;
  const M = E.metaOf(run);
  if (M.heir) toast(M.heir.type === "spec" ? `The last copy's <b>${M.heir.s.name}</b> is on strand 1.` : `The last copy's <b>${ORGANS[M.heir.id].name}</b> is grafted in.`, 3600);
  else toast(run.copy > 1 ? "The Symbiont's on your arm. \uE003 to look at it." : "It's on your arm, and it's hungry. <b>ORDERLY</b> is in Reception, on the right.", 4200);
  if (run.copy > 1 || M.residue) { await wait(600); remembers(); }
}

// ---- tanks: take what's in one, or render it ----
async function tank(key) {
  const t = E.tankOffer(run, key, TANKS[key]);
  const s = ghost(t.sp);
  const why = !run.machine ? `<p class="muted">You've got nothing to put it on yet. You could still drain the tank and take the biomass.</p>` : "";
  const a = await info(`<p class="muted">A glass tank of green water, humming. Something asleep inside it.</p>${specInfo(s)}${why}`, [
    { id: "take", label: "Take it", off: !run.machine },
    { id: "render", label: `Render it · +${COST.render + 1}\uE001`, ghost: 1 },
  ], specCard(s));
  if (a === "take") {
    const got = E.takeTank(run, key);
    if (!got) { S.bad(); toast("Nowhere to put it: the tank and every strand are full."); return; }
    S.buy(); setTank(key, null, true); save(); hud();
    toast(got.at.tank ? `${s.name}: into your holding tank. Move it onto a strand from \uE003.` : `${s.name}: onto strand ${got.at.strand + 1}.`, 3000);
  } else if (a === "render") {
    const v = E.renderTank(run, key); S.coin(); setTank(key, null, true); save(); hud();
    toast(`You drain it. +${v} Biomass.`);
  }
  refreshPrompt();
}

// ---- units ----
async function unitUse(id) {
  if (run.dead[id] && id === "original") return ending();
  if (run.dead[id]) return say(`${UNITS[id].name} is slumped where it stood, its visor dark, the jars in its chest gone grey. The cable out of its back hangs slack.`);
  if (!run.machine) return say(T.NO_MACHINE[id]);
  if (UNITS[id].boss && !E.floorClear(run)) { const left = E.floorOf(run).units.filter((k) => !run.dead[k]).length; return say(id === "original" ? T.ORIGINAL_WAIT(left) : id === "gardener" ? T.GARDENER_WAIT(left) : T.CURATOR_WAIT(left)); }
  return fight(id);
}
async function fight(id, resume = false) {
  W.busy++;
  closeSheet();
  S.relay(); document.body.classList.add("staged");
  await ST.openStage(id);
  const res = await runDuel(run, id, ui, resume);
  if (res === "won") {
    const first = !run.kills && run.copy === 1, rw = E.winFight(run); run.after = id;
    setUnit(id, "dead"); save(); hud();
    await ST.closeStage(); document.body.classList.remove("staged");
    W.busy--;
    const extra = [rw.over ? `+${rw.over} overkill` : "", rw.fast ? `+${rw.fast} for a pull to spare` : ""].filter(Boolean).join(", ");
    const lines = [`You pull the Symbiont's teeth out of ${UNITS[id].name}'s port. <b>+${rw.bio} Biomass</b>${extra ? ` <small>(${extra})</small>` : ""}, <b>+${rw.cells} power cells</b>.`];
    lines.push(`The grid keeps a little of this: <b>+${rw.residue} <i class="rs"></i> residue</b>${rw.firstKill ? `. Every copy after you will know ${UNITS[id].name}: it starts with ${Math.round(KNOWN_CUT * 100)}% less Core.` : "."}`);
    for (const h of rw.hatched) lines.push(`An egg in the brood tank splits. <b>${h.name}</b> crawls out${h.mutation ? `, changed: ${h.mutation.name.toLowerCase()}` : ""}, and goes ${h.at.tank ? "into your holding tank" : `onto strand ${h.at.strand + 1}`}.`);
    for (const b of rw.bred) lines.push(`The Spawning Bed twitches. <b>${b.name}</b> is born ${b.at.tank ? "into the tank" : `on strand ${b.at.strand + 1}`}.`);
    if (rw.hungry) lines.push(rw.hungry.ate ? `The Symbiont's hungry and you've no Biomass. It eats your <b>${rw.hungry.ate}</b>.` : `The Symbiont feeds: <b>−${rw.hungry.fed} Biomass</b>, one for each strand.`);
    await say(lines);
    if (rw.picks === 0) await say([`The chest's welded itself shut. Whatever was in there, it's keeping.`]);
    await afterWin(id);
    if (first && !run.story.grow) { run.story.grow = 1; save(); await say(T.GROW); }
  } else if (res === "lost") {
    E.loseFight(run); run.killer = id; save();
    return dying();
  } else {
    await ST.closeStage(); document.body.classList.remove("staged");
    W.busy--;
  }
  hud(); refreshPrompt();
}
// what's in its chest, and what's said over it. A reload in the middle comes back here
async function afterWin(id) {
    await salvage();
    hud(); delete run.after;
    if (id === "original") { await story(T.ENDING40(copyShown())); run.story.won40 = 1; save(); return ending(); }
    if (UNITS[id].boss) { setLift(true); await story(id === "gardener" ? T.ENDING2(copyShown()) : T.ENDING(copyShown())); run.story[id === "gardener" ? "lift2" : "lift"] = 1; save(); W.busy++; await openLift(); W.busy--; }
    else if (E.floorClear(run) && !run.story["cleared" + floorNo()]) { run.story["cleared" + floorNo()] = 1; save(); await say([floorNo() === 40 ? "At the end of the corridor, the hum of the cables changes. Nothing on this floor draws on the chair now but the chair itself." : `Down at the end of the corridor, the LOCKDOWN sign stutters. The lift's drawing from one machine now: ${UNITS[bossOf()].name}'s.`]); }
    save(); hud(); refreshPrompt();
}
async function dying() {
  const id = run.killer, st = run.stats;
  await chooseHeir();
  const worn = E.setGrudge(run, id); save();
  const tip = !(st.bred + st.spliced + st.mutated + (st.lab || 0)) ? T.TIP.labs : !st.earthed && run.kills ? T.TIP.cable : T.TIP[id] || "";
  await story(T.DEATH(copyShown(), E.metaOf(run).residue, tip, worn && { unit: UNITS[id].name, name: worn.s.name }));
  again();
}
// the next copy: straight back in, no title in the way
function again() { run = E.nextCopy(run); run.story.wake = 1; W.focus = null; Object.assign(W, { x: -4.3, z: -4.6, yaw: -1.6, pitch: 0 }); go(); }
function go() { save(); try { sessionStorage.setItem("vale.go", "1"); } catch {} location.reload(); }
const ui = {
  stage: ST, setChest: (id, cols) => setUnitChest(id, cols), shake: (a) => shake(a), save: () => { save(); hud(); }, confirm,
  info: (html, actions) => info(html, actions), get copy() { return copyShown(); },
};

// ---- the upgrade: one of three things out of the unit, each with what it does ----
const fmt = (x) => Math.round(x).toLocaleString("en-GB");
function deltaHTML(was, now) {
  if (!was || !now) return "";
  const d = now.mid - was.mid, pc = was.mid ? Math.round((d / was.mid) * 100) : 0;
  const h0 = was.hurt, h1 = now.hurt, dh = h0 != null && h1 != null ? h1 - h0 : 0;
  const guard = Math.abs(dh) >= 0.1 ? `<div class="dl ${dh < 0 ? "up" : "down"}"><span>Gets through to you</span> ${h0} → <b>${h1}</b> <em>Body a pull</em></div>` : "";
  const ks0 = BOND_ORDER.some((k) => Math.abs((now.kinds[k] || 0) - (was.kinds[k] || 0)) >= 4);
  if (!d && !ks0) return guard || `<div class="dl same"><span>Ordinary pull</span> <em>unchanged: it helps another way</em></div>`;
  const head = d ? `<div class="dl ${d > 0 ? "up" : "down"}"><span>Ordinary pull</span> ${fmt(was.mid)} → <b>${fmt(now.mid)}</b> <em>${d > 0 ? "▲" : "▼"}${Math.abs(pc)}%</em></div>` : `<div class="dl same"><span>Ordinary pull</span> ${fmt(now.mid)} <em>no change</em></div>`;
  const ks = BOND_ORDER.map((k) => [k, was.kinds[k] || 0, now.kinds[k] || 0]).filter(([, x, y]) => Math.abs(y - x) >= 4)
    .map(([k, x, y]) => `<span class="k-${k}">${BONDS[k].name} ${x}→${y}%</span>`).join(" ");
  return head + guard + (ks ? `<div class="dk">${ks}</div>` : "");
}
function offerHTML(o, i, was) {
  let tag = "", body = "", cls = o.type;
  const sp = (s, line) => `<div class="sv-sp">${specHTML(s)}<div><b>${s.name}</b><p>${line}</p></div></div>`;
  if (o.type === "organ") { tag = "Organ"; body = `<b>${ORGANS[o.id].name}</b><p>${ORGANS[o.id].text(1, { n: 0 })}</p><p class="muted">${run.machine.organs.length < run.machine.slots ? "Grafted straight in." : "Into a jar: graft it at Surgery."}</p>`; }
  if (o.type === "feed") { const g = run.machine.organs[o.i]; tag = "Grow an organ"; body = `<b>${ORGANS[g.id].name} ${"●".repeat(g.l + 1)}${"○".repeat(2 - g.l)}</b><p>${ORGANS[g.id].text(g.l + 1, g)}</p>`; cls = "organ"; }
  if (o.type === "strand") { tag = "Grow a strand"; body = `<b>A ${run.machine.strands.length + 1}th strand</b><p>Bonds can run ${run.machine.strands.length + 1} long: bigger Pulse, more Surge. It costs 1\uE001 more to feed.</p>`; cls = "organ"; }
  if (o.type === "serum") { tag = "Serum"; body = `<b>${itemPic(o.id)} ${SERUMS[o.id].name}</b><p>${SERUMS[o.id].text}</p>`; }
  if (o.type === "heal") { tag = "Patch you up"; body = `<b>+4 max Body, and full</b><p>Body ${run.body}/${run.bodyMax} → ${run.bodyMax + 4}/${run.bodyMax + 4}.</p>`; cls = "serum"; }
  if (o.type === "spec") { const s = ghost(o.sp); tag = "Specimen"; body = sp(s, `Pulse ${s.pulse} · Hide ${s.hide} · Bite ${s.bite}<br>${o.swap != null ? `Replaces the <b>${o.swapName}</b> on strand ${o.strand + 1} (it goes to your tank).` : o.strand != null ? `Onto strand ${o.strand + 1}.` : "Into your tank."}`); }
  if (o.type === "back") { tag = "Yours"; body = sp({ ...o.s, uid: 0, clone: false, tumour: 0 }, `The last copy's, out of its chest. Take it back: Pulse ${o.s.pulse} · Hide ${o.s.hide} · Bite ${o.s.bite}.`); cls = "organ"; }
  if (o.type === "clone") { const s = run.specs[o.uid]; tag = "Free clone"; body = sp(s, `A second <b>${s.name}</b>, on the same strand. Copies make Clone bonds.`); cls = "lab"; }
  if (o.type === "splice") { const A = run.specs[o.a], B = run.specs[o.b], p = E.splicePreview(run, o.a, o.b); const look = ghost(p.sp); Object.assign(look, p); tag = "Free splice"; body = sp(look, `<b>${A.name}</b> + <b>${B.name}</b>: Pulse ${p.pulse} · Hide ${p.hide} · Bite ${p.bite}. The ${B.name} is used up.`); cls = "lab"; }
  return `<button class="slot slot-${cls} ${E.canSalvage(run, i) ? "" : "full"}" data-i="${i}"><small>${tag}</small>${body}${deltaHTML(was, o.now)}</button>`;
}
function salvage() {
  return new Promise((res) => {
    const s = run.salvage; if (!s) return res();
    const el = sheet(`<h3>${s.picks > 1 ? "Take two" : "Take one"}</h3><p class="muted">${s.picks > 1 ? "The chest's blown wide open. Take two things: each one says what it does to an ordinary pull." : "Its chest is open. Each of these says what it does to an ordinary pull. The rest goes for Biomass."}</p><div class="slots">${s.opts.map((o, i) => offerHTML(o, i, s.was)).join("")}</div><div class="row-btns"><button class="btn ghost" id="svSkip">Render the lot · +4\uE001</button></div>`, "wide");
    el.onclick = (e) => {
      if (e.target.id === "svSkip") { E.skipSalvage(run); S.coin(); save(); closeSheet(); return res(); }
      const b = e.target.closest(".slot"); if (!b) return;
      const i = +b.dataset.i, o = s.opts[i];
      if (!E.canSalvage(run, i)) { S.bad(); toast(o.type === "serum" ? `Your serum belt's full (${MAX_SERUMS}).` : "No room for another organ: every slot's full and you're carrying 3."); return; }
      const got = E.takeSalvage(run, i); S.level(); save(); closeSheet(); hud();
      if (!got) toast("Nowhere to put it. It dies on the floor.", 2600);
      else if (o.now) toast(`Done. An ordinary pull: <b>${fmt(o.now.mid)}</b>.`, 2600);
      oddsSeen = null;
      if (run.salvage) return salvage().then(res);
      res();
    };
  });
}

// ---- the labs ----
// what a piece of lab work would do to an ordinary pull, before you pay for it
const prev = (o) => `<div class="prev">${deltaHTML(E.oddsOf(run, 400, true), E.offerOdds(run, o, 400, true))}</div>`;
const station = (title, body, extra = "") => sheet(`<h3>${title}</h3>${oddsHTML()}${body}<div class="row-btns">${extra}<button class="btn ghost" id="sMach">\uE003 Your Symbiont</button><button class="btn primary" id="sX">Done</button></div>`, "wide");
function stationClicks(el, handlers) {
  el.onclick = async (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled) { if (e.target === el) closeSheet(); return; }
    if (b.id === "sX") return closeSheet();
    if (b.id === "sMach") { closeSheet(); return machine(); }
    if (handlers[b.id]) { S.click(); closeSheet(); await handlers[b.id](b); }
  };
}
const bioLine = () => `<p class="have">You have <b>\uE001 ${run.bio} Biomass</b> and <b>\uE002 ${run.cells} power cells</b>.</p>`;
const eggsHTML = () => run.eggs.map((g) => `<div class="egg"><span>\uE009</span>${g.o.name}</div>`).join("");

// Incubation: two of one family make an egg that hatches after your next win.
function incubator() {
  const el = station("Brood tanks · breed", `<p>Three glass ovens, amber-lit. Put two specimens of the <b>same family</b> in, and they lay an egg. It hatches after your next win: an offspring with the average of their Pulse, one parent's Bite, the tougher Hide, and a sigil from each. Sometimes it comes out <b>better</b>.</p>
    ${bioLine()}<p>Breeding costs <b>${COST.breed}\uE001</b> (less if a parent has a sigil that likes it). Eggs: ${run.eggs.length}/3</p><div class="eggs">${eggsHTML() || `<span class="muted">No eggs.</span>`}</div>`,
    `<button class="btn primary" id="sBreed" ${run.eggs.length < 3 ? "" : "disabled"}>Choose two to breed</button>`);
  stationClicks(el, {
    sBreed: async () => {
      const a = await pickSpec("Breed: the first parent", () => true, "Its family decides who it can breed with."); if (a == null) return incubator();
      const A = run.specs[a];
      const b = await pickSpec(`Breed: a mate for the ${A.name}`, (u) => u !== a && E.shareFam(A, run.specs[u]), `It has to share a family: ${A.fams.join(" or ")}.`); if (b == null) return incubator();
      const cost = E.breedCost(run, a, b);
      if (!E.canBreed(run, a, b)) { S.bad(); toast(run.bio < cost ? `Not enough Biomass (${cost}).` : "They won't breed."); return incubator(); }
      if (!(await confirm(`<div class="pair">${specHTML(A)}<span>+</span>${specHTML(run.specs[b])}</div><p>Breed the <b>${A.name}</b> with the <b>${run.specs[b].name}</b> for <b>${cost}\uE001</b>? Both parents stay on the Symbiont.</p>`, "Breed", "Not yet"))) return incubator();
      const egg = E.breed(run, a, b); S.level(); save(); hud();
      toast(`An egg: <b>${egg.o.name}</b>. It hatches after your next win.`, 3000);
      incubator();
    },
  });
}
// the cloning vat: an exact copy, a bit thinner-skinned
function vat() {
  const el = station("Cloning vat · clone", `<p>The vat's water is clear now. In the middle of it, the thing with your face sleeps, curled up. Around it, little cradles for smaller things.</p><p>Clone a specimen: an exact copy of it, sigils and all, with <b>1 less Hide</b>. It goes onto the same strand if there's room. Copies of one species make <b>Clone</b> bonds, and five make a <b>Colony</b>.</p>${bioLine()}<p>Cloning costs <b>${COST.clone}\uE001</b>.</p>`,
    `<button class="btn primary" id="sClone">Choose one to clone</button>`);
  stationClicks(el, {
    sClone: async () => {
      const u = await pickSpec("Clone which?", (x) => E.canClone(run, x), `${COST.clone}\uE001 each.`); if (u == null) return vat();
      const s = run.specs[u];
      if (!(await confirm(`<div class="pair">${specHTML(s)}</div><p>Clone the <b>${s.name}</b> for <b>${E.cloneCost(run, u)}\uE001</b>?</p>${prev({ type: "clone", uid: u })}`, "Clone it", "Not yet"))) return vat();
      const got = E.cloneSpec(run, u); run.stats.lab = 1;
      if (!got) { S.bad(); toast("Nowhere to put a copy."); return vat(); }
      S.level(); save(); hud(); toast(`A second ${s.name}: ${got.at.tank ? "in your holding tank" : `on strand ${got.at.strand + 1}`}.`, 2800);
      vat();
    },
  });
}
// the splicer: two become one chimera
function splicer() {
  const tum = Object.values(run.specs).some((s) => s.tumour && E.where(run, s.uid));
  const el = station("The splicer · splice", `<p>A steel arm over a slab, with a needle at the end of it as fine as a hair. Lay two specimens under it and it stitches them into one <b>chimera</b>: both families, the stronger one's Pulse plus half the other's, the better Bite and Hide, and up to three sigils (it keeps the pairs that <b>resonate</b>).</p><p>The second one is used up. Splicing costs <b>${COST.splice}\uE001</b>. It can also cut a tumour out, for ${COST.mutate}\uE001.</p>${bioLine()}`,
    `<button class="btn ghost" id="sCut" ${tum ? "" : "disabled"}>Cut out a tumour</button><button class="btn primary" id="sSplice">Choose two to splice</button>`);
  stationClicks(el, {
    sSplice: async () => {
      const a = await pickSpec("Splice: the body (it keeps its place)"); if (a == null) return splicer();
      const b = await pickSpec(`Splice: what goes into the ${run.specs[a].name}? (used up)`, (u) => u !== a); if (b == null) return splicer();
      const p = E.splicePreview(run, a, b);
      if (!E.canSplice(run, a, b)) { S.bad(); toast(run.bio < COST.splice ? `Not enough Biomass (${COST.splice}).` : "That strand can't lose another specimen (3 at least)."); return splicer(); }
      const look = { ...p, uid: 0 };
      if (!(await confirm(`<div class="pair">${specHTML(run.specs[a])}<span>+</span>${specHTML(run.specs[b])}<span>=</span>${specHTML(look)}</div>${specInfo(look)}<p>Splice them for <b>${COST.splice}\uE001</b>?</p>${prev({ type: "splice", a, b })}`, "Splice", "Not yet"))) return splicer();
      const s = E.splice(run, a, b); S.level(); shake(0.03); save(); hud();
      await info(specInfo(s, `<p class="good">Spliced.</p>`), [], specCard(s));
      splicer();
    },
    sCut: async () => {
      const u = await pickSpec("Cut a tumour out of which?", (x) => run.specs[x]?.tumour > 0); if (u == null) return splicer();
      if (E.excise(run, u)) { S.buy(); save(); hud(); toast("Cut out. It'll scar."); } else { S.bad(); toast(`Not enough Biomass (${COST.mutate}).`); }
      splicer();
    },
  });
}
// the mutagen bath: roll the dice on a specimen
function bath() {
  const odds = MUTATE.map((m) => `<li class="${m.good ? "good" : m.bad ? "bad" : ""}"><b>${m.p}%</b> ${m.name}</li>`).join("");
  const el = station("Mutagen bath · mutate", `<p>A shallow trough of something yellow that moves on its own. Dip a specimen in and it changes. The stencil on the side says what it can do, and how often:</p><ul class="odds">${odds}</ul><p>A new sigil pushes out the oldest if it already has three. Each dip costs <b>${COST.mutate}\uE001</b>.</p>${bioLine()}`,
    `<button class="btn primary" id="sDip" ${run.bio >= COST.mutate ? "" : "disabled"}>Choose one to dip</button>`);
  stationClicks(el, {
    sDip: async () => {
      let u = await pickSpec("Dip which?", () => true, `${COST.mutate}\uE001 a dip.`); if (u == null) return bath();
      for (;;) {
        const r = E.mutate(run, u);
        if (!r) { S.bad(); toast("Not enough Biomass."); break; }
        const s = run.specs[u], bad = r.id === "tumour";
        if (bad) S.bad(); else S.level();
        shake(0.03); save(); hud();
        const what = r.id === "sigil" ? `It grows a sigil.` : r.id === "fam" ? `Its family shifts: it's <b>${r.fam}</b> now.` : r.name + ".";
        const a = await info(specInfo(s, `<p class="${bad ? "bad" : "good"}"><b>${what}</b></p>`), [{ id: "again", label: `Dip it again · ${COST.mutate}\uE001`, off: run.bio < COST.mutate }], specCard(s));
        if (a !== "again") break;
      }
      bath();
    },
  });
}
// The Sequencer (floor 2): no luck in it. Pick a specimen, it reads it and
// offers three sigils it could write. Pick one.
function sequencer() {
  const el = station("The Sequencer · write a sigil", `<p>A white bench with a ring of teal light turning over it. Lay a specimen in the ring and it reads the whole of it, then offers three sigils it could write in. No dice: you choose.</p><p>Its offer for a specimen holds until you take one. A new sigil pushes out the oldest if it already has three. Each write costs <b>${COST.sequence}\uE001</b>.</p>${bioLine()}`,
    `<button class="btn primary" id="sSeq" ${run.bio >= COST.sequence ? "" : "disabled"}>Choose a specimen</button>`);
  stationClicks(el, {
    sSeq: async () => {
      const u = await pickSpec("Sequence which?", () => true, `${COST.sequence}\uE001 a write.`); if (u == null) return sequencer();
      const s = run.specs[u], offer = E.seqOffer(run, u); save();
      const base = E.oddsOf(run);
      const gain = (k) => { const r = E.offerOdds(run, { type: "seq", uid: u, sig: k }, 300); if (!r || !base.mid) return ""; const pc = Math.round(((r.mid - base.mid) / base.mid) * 100); return pc ? ` <em class="${pc > 0 ? "good" : "bad"}">${pc > 0 ? "▲" : "▼"}${Math.abs(pc)}%</em>` : ""; };
      const opts = offer.map((k) => `<p class="sig"><b>${SIG[k].glyph} ${SIG[k].name}</b>${gain(k)} ${SIG[k].text}</p>`).join("");
      const drop = s.sigils.length >= 3 ? `<p class="muted small">It has three already: <b>${SIG[s.sigils[0]].name}</b> goes.</p>` : "";
      const a = await info(specInfo(s, `<h4>It could write</h4>${opts}${drop}`), offer.map((k) => ({ id: k, label: `${SIG[k].glyph} ${SIG[k].name} · ${COST.sequence}\uE001`, off: !E.canSequence(run, u) })), specCard(s));
      if (a && E.sequence(run, u, a)) { S.level(); shake(0.03); save(); hud(); toast(`${s.name} takes <b>${SIG[a].name}</b>.`); }
      sequencer();
    },
  });
}
// Surgery: organs in and out, feed them, grow a strand, open a slot
function graftTable() {
  const m = run.machine;
  const organ = (o, i, inBag) => `<div class="organ"><div><b>${ORGANS[o.id].name}</b> <span class="lv">${"●".repeat(o.l)}${"○".repeat(3 - o.l)}</span><p>${E.organText(o)}</p></div><div class="ob">${inBag
    ? m.organs.length < m.slots ? `<button class="btn primary small" data-gr="${i}">Graft in</button>` : `<button class="btn primary small" data-sw="${i}">Swap in</button>`
    : `${o.l < 3 ? `<button class="btn primary small" data-fd="${i}" ${E.canFeed(run, i) ? "" : "disabled"}>Feed · ${E.feedCost(o)}\uE001${feedGain(i)}</button>` : `<span class="muted small">Full grown</span>`}<button class="btn ghost small" data-ug="${i}" ${run.bag.length < 3 ? "" : "disabled"}>Take out</button>`}</div></div>`;
  const base = E.oddsOf(run);
  const gain = (o) => { const r = E.offerOdds(run, o, 300); if (!r || !base.mid) return ""; const pc = Math.round(((r.mid - base.mid) / base.mid) * 100); return pc ? ` <em class="${pc > 0 ? "good" : "bad"}">${pc > 0 ? "▲" : "▼"}${Math.abs(pc)}%</em>` : ""; };
  const feedGain = (i) => gain({ type: "feed", i });
  const sc = E.strandCost(run), nth = m.strands.length + 1;
  const el = station("The graft table · organs", `<p>A steel table with leather straps and a drain. Organs graft into the Symbiont's body and change how every bond scores. Feed them Biomass to grow them (three sizes).</p>${bioLine()}
    <h4>Grafted · ${m.organs.length}/${m.slots} slots</h4><div class="organs">${m.organs.map((o, i) => organ(o, i, false)).join("") || `<p class="muted">None yet. Beaten units carry them.</p>`}</div>
    <h4>In jars · ${run.bag.length}/3</h4><div class="organs">${run.bag.map((o, i) => organ(o, i, true)).join("") || `<p class="muted">Nothing in jars.</p>`}</div>
    <h4>Grow the Symbiont</h4><div class="grow">
      <button class="btn ${E.canGrowStrand(run) ? "primary" : "ghost"}" id="sStrand" ${E.canGrowStrand(run) ? "" : "disabled"}>${m.strands.length >= 5 ? "Five strands: it's full grown" : `Grow a ${nth}th strand · ${sc}\uE002${gain({ type: "strand" })}`}</button>
      <button class="btn ${E.canAddSlot(run) ? "primary" : "ghost"}" id="sSlot" ${E.canAddSlot(run) ? "" : "disabled"}>${m.slots >= MAX_SLOTS ? "Every organ slot open" : `Open an organ slot · ${COST.slot}\uE002`}</button></div>
    <p class="muted small">A 4th strand lets bonds run four long (Pulse ×1.5, +2 Surge); a 5th, five long (×2, +4). Each strand costs 1\uE001 more to feed after every fight.</p>`);
  el.onclick = async (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled) { if (e.target === el) closeSheet(); return; }
    if (b.id === "sX") return closeSheet();
    if (b.id === "sMach") { closeSheet(); return machine(); }
    if (b.dataset.sw != null) {
      const i = +b.dataset.sw, a = await info(`<h4>${ORGANS[run.bag[i].id].name}</h4><p>${E.organText(run.bag[i])}</p><p class="muted">Every slot's full. Which one comes out, into the jar?</p>`, m.organs.map((o, k) => ({ id: `o${k}`, label: ORGANS[o.id].name })));
      if (a && E.swapOrgan(run, i, +a.slice(1))) { S.level(); save(); hud(); toast("One out, one in."); }
      return graftTable();
    }
    let ok = false, msg = "";
    if (b.dataset.fd != null) { ok = E.feedOrgan(run, +b.dataset.fd); msg = "It swells. Grown."; }
    else if (b.dataset.gr != null) { ok = E.graft(run, +b.dataset.gr); msg = "Grafted. The Symbiont shudders and takes it."; }
    else if (b.dataset.ug != null) { ok = E.ungraft(run, +b.dataset.ug); msg = "Out, and into a jar."; }
    else if (b.id === "sStrand") { ok = E.growStrand(run); msg = "A new strand pushes out of its back, with specimens already budding on it."; }
    else if (b.id === "sSlot") { ok = E.addSlot(run); msg = "Room for another organ."; }
    else return;
    if (ok) { run.stats.lab = 1; S.level(); save(); hud(); toast(msg, 2600); } else S.bad();
    closeSheet(); graftTable();
  };
}
function medBay() {
  const el = station("Med bay · heal", `<p>A dentist's chair with a cable socket in the armrest. Plug a power cell into it and it pumps you full of something: <b>+${COST.heal} Body</b> a cell.</p>${bioLine()}<p>Body <b>${run.body}/${run.bodyMax}</b>.</p>`,
    `<button class="btn primary" id="sHeal" ${E.canHeal(run) ? "" : "disabled"}>Use a cell · +${COST.heal} Body</button>`);
  stationClicks(el, { sHeal: async () => { if (E.heal(run)) { S.buy(); save(); hud(); } medBay(); } });
}

// What an ordinary pull looks like now, and what it looked like the last time you checked.
let oddsSeen = null;
function oddsHTML() {
  const o = E.oddsOf(run); if (!o) return "";
  const was = oddsSeen && oddsSeen.mid !== o.mid ? ` <span class="${o.mid > oddsSeen.mid ? "good" : "bad"}">${o.mid > oddsSeen.mid ? "▲" : "▼"} was ${oddsSeen.mid.toLocaleString("en-GB")}</span>` : "";
  oddsSeen = o;
  const ks = BOND_ORDER.filter((k) => o.kinds[k]).map((k) => `<span class="k-${k}">${BONDS[k].name} ${o.kinds[k]}%</span>`).join(" · ");
  return `<div class="odds-line"><b>An ordinary pull:</b> ${o.mid.toLocaleString("en-GB")}${was} · one in ten: ${o.top.toLocaleString("en-GB")}<br><small>${ks || "nothing bonds yet"}</small></div>`;
}
// ---- your Symbiont: strands, organs, serums ----
function machine(tab = "strands", sel = null) {
  const tabs = [["strands", "Strands"], ["organs", "Organs"], ["serums", "Serums"]];
  const m = run.machine;
  const orgRow = (o) => `<div class="organ"><div><b>${ORGANS[o.id].name}</b> <span class="lv">${"●".repeat(o.l)}${"○".repeat(3 - o.l)}</span><p>${E.organText(o)}</p></div></div>`;
  let body = "";
  if (tab === "strands") {
    body = `${oddsHTML()}<p class="muted">Each strand is a reel. It loops top to bottom, and you see three of it at a time. Tap a specimen to read it, move it or cull it.</p>${strandsHTML(sel)}`;
  } else if (tab === "organs") {
    body = `<p class="muted">${m.organs.length}/${m.slots} slots. Grafting and feeding happen at Surgery.</p><div class="organs">${m.organs.map(orgRow).join("") || "<p>None yet.</p>"}</div>${run.bag.length ? `<h4>In jars</h4><div class="organs">${run.bag.map(orgRow).join("")}</div>` : ""}${run.eggs.length ? `<h4>Eggs</h4><div class="eggs">${eggsHTML()}</div>` : ""}`;
  } else {
    body = `<p class="muted">${run.serums.length}/${MAX_SERUMS} on your belt. Most are for fights.</p><div class="items">${run.serums.map((id, i) => `<div class="item">${itemPic(id)}<div><b>${SERUMS[id].name}</b><p>${SERUMS[id].text}</p></div><button class="btn ${E.serumUsable(run, i) ? "primary" : "ghost"} small" data-use="${i}" ${E.serumUsable(run, i) ? "" : "disabled"}>Use</button></div>`).join("") || "<p>Empty.</p>"}</div>`;
  }
  const el = sheet(`<h3>\uE003 The Symbiont</h3><p class="have">Body <b>${run.body}/${run.bodyMax}</b> · \uE001 <b>${run.bio}</b> · \uE002 <b>${run.cells}</b> · <i class="rs"></i> <b>${E.metaOf(run).residue}</b> · it eats ${m.strands.length}\uE001 after every fight</p><div class="tabs">${tabs.map(([k, n]) => `<button class="${k === tab ? "on" : ""}" data-t="${k}">${n}</button>`).join("")}</div>${body}<div class="row-btns"><button class="btn primary" id="mX">Done</button></div>`, "wide");
  el.onclick = async (e) => {
    if (e.target === el) return closeSheet();
    const t = e.target.closest("button, .sp"); if (!t) return;
    if (t.dataset.t) { S.click(); closeSheet(); return machine(t.dataset.t); }
    if (t.id === "mX") return closeSheet();
    if (t.classList.contains("sp")) {
      const uid = +t.dataset.uid, s = run.specs[uid], at = E.where(run, uid); if (!s || !at) return;
      const n = m.strands.length, acts = [];
      if (!at.tank) acts.push({ id: "up", label: "▲", ghost: 1 }, { id: "down", label: "▼", ghost: 1 });
      for (let k = 0; k < n; k++) if (at.tank || k !== at.strand) acts.push({ id: `to${k}`, label: `To strand ${k + 1}`, ghost: 1, off: m.strands[k].length >= MAX_STRAND || (!at.tank && m.strands[at.strand].length <= MIN_STRAND) });
      if (!at.tank) acts.push({ id: "tank", label: "To the tank", ghost: 1, off: run.tank.length >= MAX_TANK || m.strands[at.strand].length <= MIN_STRAND });
      acts.push({ id: "cull", label: `Cull · +${COST.cull}\uE001`, ghost: 1, off: !E.canCull(run, uid) });
      closeSheet();
      const a = await info(specInfo(s, `<p class="muted small">${at.tank ? "In your holding tank." : `Strand ${at.strand + 1}, ${m.strands[at.strand].indexOf(uid) + 1} of ${m.strands[at.strand].length}.`}</p>`), acts, specCard(s));
      let ok = true;
      if (a === "up") ok = E.shiftSpec(run, uid, -1);
      else if (a === "down") ok = E.shiftSpec(run, uid, 1);
      else if (a === "tank") ok = E.moveSpec(run, uid, "tank");
      else if (a?.startsWith("to")) ok = E.moveSpec(run, uid, +a.slice(2));
      else if (a === "cull") { if (await confirm(`Cull the <b>${s.name}</b>? The Symbiont reabsorbs it: +${COST.cull}\uE001.`, "Cull it", "Keep it")) { ok = !!E.cull(run, uid); if (ok) S.coin(); } else return machine("strands", uid); }
      if (!ok) { S.bad(); toast(`A strand needs ${MIN_STRAND} at least and holds ${MAX_STRAND}; the tank holds ${MAX_TANK}.`); } else if (a) { S.click(); save(); hud(); }
      return machine("strands", a && a !== "cull" ? uid : null);
    }
    if (t.dataset.use != null) {
      const i = +t.dataset.use, it = SERUMS[run.serums[i]];
      closeSheet();
      if (it.pick) {
        const u = await pickSpec(`${it.name}: which specimen?`); if (u == null) return machine("serums");
        const r = E.useSerum(run, i, u);
        if (r) { S.level(); save(); await info(specInfo(run.specs[u], `<p class="${r.id === "tumour" ? "bad" : "good"}"><b>${r.name || "Done"}.</b></p>`), [], specCard(run.specs[u])); } else S.bad();
      } else if (E.useSerum(run, i)) { S.buy(); toast(`${it.name}: ${it.text}`); }
      save(); hud(); return machine("serums");
    }
  };
}

// ---- the panels ----
function puzzle(key) {
  if (run.solved[key]) return say(key === "fuse" ? ["All three breakers on \uE002. Incubation hums."] : ["The valves are turned. The scrubber vent burns blue."]);
  W.busy++;
  return focusOn(key, 1.5).then(() => new Promise((res) => {
    const el = $("#event"); el.hidden = false; el.innerHTML = "";
    runEvent(key, el, async (reward) => {
      el.hidden = true; el.innerHTML = "";
      if (reward) {
        run.solved[key] = 1;
        run.cells += reward.cells || 0;
        if (reward.body) { run.bodyMax += reward.body; run.body = run.bodyMax; }
        if (reward.serum && run.serums.length < MAX_SERUMS) run.serums.push(reward.serum);
        if (reward.power) setPower(true);
        toast(reward.text, 2800); save(); hud();
      }
      await unfocus(); W.busy--; refreshPrompt(); res();
    });
  }));
}

// ---- the lift ----
function mark(k) { try { const t = JSON.parse(localStorage.getItem("spindecks.trilogy") || "{}") || {}; t.vale = t.vale || {}; t.vale[k] = t.vale[k] || Date.now(); localStorage.setItem("spindecks.trilogy", JSON.stringify(t)); } catch {} }
async function ascend(to, title, sub, text, q) {
  if (!(await confirm(`${q}<br><small class="muted">Your Symbiont, Body, Biomass and everything in your tank go with you.</small>`, "Go up", "Not yet"))) return;
  const el = $("#endView");
  el.innerHTML = `<div class="end"><small>VALE BIOMECHANICS</small><h1>${title}</h1><h2>${sub}</h2><p>${text}</p></div>`;
  el.hidden = false; W.busy++;
  run.floor = to; run.fight = null; Object.assign(W, { x: 0, z: 0.4, yaw: 0, pitch: 0 }); run.pos = { x: 0, z: 0.4, yaw: 0 };
  const M = E.metaOf(run); M.floor = Math.max(M.floor || 1, to);
  run.story["arrived" + (to === 2 ? "" : to)] = 0; save();
  await wait(2000);
  go();
}
async function lift() {
  if (floorNo() === 1) {
    if (!run.dead.curator) return say(T.LOOK.liftDead);
    mark("intake");
    return ascend(2, "FLOOR 2", "GENETICS", "The doors close. The lift goes up, slowly. The Symbiont on your arm goes still and listens.", "Take the lift up to <b>floor 2, Genetics</b>? There's no button to come back down.");
  }
  if (floorNo() === 2) {
    if (!run.dead.gardener) return say(T.LOOK.liftDead2);
    mark("genetics");
    return ascend(40, "FLOOR 40", "EXECUTIVE", "The padded doors close. The lift goes up for a long time. Thirty-eight floors of breathing go past in the dark: you can hear them through the walls.", "Take the lift up to <b>floor 40</b>, where the original is kept? This is the last floor.");
  }
}
// ---- the end: unplug the original, or take the chair ----
async function ending() {
  const c = await new Promise((res) => {
    const el = sheet(`<h3>The chair</h3><p>The original sits with its visor up and its hands in its lap, the cables loose across its knees. The city glows through the glass. If nobody sits in the chair, it goes dark.</p>
      <div class="slots"><button class="slot" data-e="unplug"><small>End</small><b>Unplug it</b><p>Pull every cable out. The city goes dark. Whatever comes after, it comes for everyone.</p></button><button class="slot" data-e="chair"><small>End</small><b>Take the chair</b><p>Sit down and plug in. The city stays lit. Somewhere below, another copy wakes.</p></button></div>
      <div class="row-btns"><button class="btn ghost" id="eLater">Not yet</button></div>`, "wide");
    el.onclick = (e) => { if (e.target.id === "eLater") { closeSheet(); return res(null); } const b = e.target.closest("[data-e]"); if (b) { closeSheet(); res(b.dataset.e); } };
  });
  if (!c) return;
  await story(c === "unplug" ? T.END_UNPLUG(copyShown()) : T.END_CHAIR(copyShown()));
  mark("original"); mark(c === "unplug" ? "unplugged" : "chair");
  const M = E.metaOf(run); M.endings = { ...(M.endings || {}), [c]: (M.endings?.[c] || 0) + 1 };
  save();
  const el = $("#endView"), st = run.stats;
  el.innerHTML = `<div class="end"><small>VALE BIOMECHANICS</small><h1>VALE</h1><h2>${c === "unplug" ? "MORNING" : "THE CHAIR"}</h2><p>${c === "unplug" ? "The city is dark, and then it isn't." : "The city stays lit. The reels never stop."}</p>
    <p class="muted">Copy ${copyShown().toLocaleString("en-GB")} reached the original with ${run.machine.strands.length} strands and ${run.machine.organs.length} organs. Best total ${st.best.toLocaleString("en-GB")}; ${st.bred} bred, ${st.spliced} spliced, ${st.mutated} mutated or sequenced. ${M.earned} residue left by every copy.</p>
    <p class="muted small">Endings seen: ${Object.keys(M.endings).map((k) => (k === "unplug" ? "Morning" : "The chair")).join(", ")}${Object.keys(M.endings).length < 2 ? " · there's another" : ""}.</p>
    <div class="row-btns"><button class="btn ghost" id="eBack">Back out</button><button class="btn primary" id="eNew">Start again as a new copy</button></div></div>`;
  el.hidden = false; W.busy++;
  el.querySelector("#eBack").onclick = () => { el.hidden = true; W.busy--; };
  el.querySelector("#eNew").onclick = again;
}

// ---- starting up ----
async function begin() {
  document.title = "VALE";
  startAudio();
  $("#intro").hidden = true;
  const pos = run.pos ? { x: run.pos.x, z: run.pos.z, yaw: run.pos.yaw } : null;
  TANKS = floorNo() === 40 ? TANKS40 : floorNo() === 2 ? TANKS2 : TANKS1;
  const ld = $("#loading"); ld.hidden = false;
  try { await initWorld($("#worldHost"), { onStep: (k) => ld.style.setProperty("--k", k), onUse, label, pos, floor: floorNo(), unitCol: Object.fromEntries(Object.entries(UNITS).map(([k, u]) => [k, u.col])) }); }
  catch (e) { console.error(e); ld.querySelector("p").textContent = "The floor didn't load. Check your connection and reload."; return; }
  ld.hidden = true;
  W.promptEl = $("#prompt"); W.stickEl = $("#stick");
  W.blockKeys = () => !$("#say").hidden || !$("#sheet").hidden || !$("#story").hidden || !$("#duel").hidden || !$("#event").hidden || !$("#endView").hidden;
  for (const k of Object.keys(run.dead)) setUnit(k, "dead");
  setPower(!!run.solved.fuse);
  setCradle(!!run.machine);
  setLift(!!run.dead[bossOf()]);
  if (run.dead[bossOf()]) openLift();
  for (const [k, tier] of Object.entries(TANKS)) { const t = E.tankOffer(run, k, tier); setTank(k, artURL(t.sp), t.done); }
  hud(); save();
  setInterval(() => { if (!W.focus && !W.busy) save(); }, 3000);
  if (floorNo() === 40 && !run.story.arrived40) { await story(T.ARRIVE40(copyShown())); run.story.arrived40 = 1; save(); }
  else if (floorNo() === 2 && !run.story.arrived) { await story(T.ARRIVE(copyShown())); run.story.arrived = 1; save(); }
  else if (run.phase === "dead") return dying();
  else if (run.fight) return fight(run.fight.unit, true);
  else if (run.after) { const id = run.after; if (id === "original" || UNITS[id].boss || run.salvage) await afterWin(id); else { delete run.after; save(); } }
  else if (run.salvage) await salvage();
  else if (run.story.wake) { await story(T.AGAIN(copyShown())); delete run.story.wake; run.story.intro = 1; save(); return cradle(); }
  else if (!run.story.intro) { await story(T.INTRO); run.story.intro = 1; save(); }
}
function wire() {
  addEventListener("pointerdown", startAudio, { capture: true }); // after a reload, sound waits for a touch
  $("#useBtn").addEventListener("pointerdown", (e) => { e.preventDefault(); use(); });
  $("#machBtn").onclick = () => { if (!W.busy && !W.focus && run?.machine) { S.click(); machine(); } };
  $("#muteBtn").onclick = () => { setMuted(!isMuted()); $("#muteBtn").classList.toggle("off", isMuted()); };
  $("#muteBtn").classList.toggle("off", isMuted());
  $("#startBtn").onclick = begin;
  $("#newBtn").onclick = () => {
    if (run && !window.confirm("Start again as a new copy? This one's Symbiont dies with it.")) return;
    run = run ? E.nextCopy(run) : E.newRun();
    if (run.copy > 1) run.story.wake = 1;
    save(); begin();
  };
}

(async function boot() {
  wire();
  const ok = await checkAccess();
  if (!ok) return;
  run = load();
  if (!run) { run = E.newRun(); save(); $("#newBtn").hidden = true; $("#startBtn").textContent = "Step out of the bedsit"; }
  else { $("#startBtn").textContent = "Carry on"; $("#newBtn").hidden = false; }
  $("#startBtn").disabled = false; E.relink(run);
  window.__vale = { get run() { return run; }, set run(r) { run = r; }, E, W, POIS, hud, save, fight, onUse, closeSheet };
  let straight = false; try { straight = sessionStorage.getItem("vale.go") === "1"; sessionStorage.removeItem("vale.go"); } catch {}
  if (straight) begin();
})();
