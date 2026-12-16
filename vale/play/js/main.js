// main.js — VALE: Meridian Road. The street in 3D, and everything laid over
// it: the HUD, what people say, Dex's bench, the fence, your machine and your
// pockets, the duels, the puzzles, death and the next copy.
import * as E from "./engine.js?v=vb1";
import { MARK, MODS, ITEMS, UPGRADES, TRIGS, EFFS, CARDS, MAX_ITEMS, STREET_ROBOTS, ROBOTS } from "./data.js?v=vb1";
import { initWorld, W, setArm, raiseArm, focusOn, unfocus, setRobot, setRobotChest, setLift, shake, posNow, refreshPrompt, use } from "./world.js?v=vb1";
import { runDuel, cardHTML, cardInfo } from "./duel.js?v=vb1";
import { runEvent } from "./puzzles.js?v=vb1";
import { S, start as startAudio, setMuted, isMuted } from "./sfx.js?v=vb1";
import * as T from "./story.js?v=vb1";
import { checkAccess } from "./access.js?v=vb1";

const $ = (s, r = document) => r.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const KEY = "vale.v2.run";
let run = null;

// ---- saving ----
function save() { try { if (run) { run.pos = posNow(); localStorage.setItem(KEY, JSON.stringify(run)); } } catch {} }
function load() { try { const r = JSON.parse(localStorage.getItem(KEY) || "null"); return r && r.v === 2 ? r : null; } catch { return null; } }
const copyShown = () => T.copyNo() + (run.copy - 1);

// ---- little overlays ----
let toastT = 0;
function toast(t, ms = 2000) { const el = $("#toast"); el.innerHTML = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), ms); }
let opT = 0;
function op(t, col) { const el = $("#op"); el.innerHTML = t; el.style.color = col || ""; el.hidden = false; clearTimeout(opT); opT = setTimeout(() => (el.hidden = true), 4200); }
function story(pages) {
  return new Promise((res) => {
    let i = 0; const ov = $("#story"); W.busy++;
    clearTimeout(toastT); $("#toast").hidden = true;
    const show = () => { const p = pages[i]; $("#storyK").textContent = p.k || ""; $("#storyText").innerHTML = p.t.map((x) => `<p>${x}</p>`).join(""); $("#storyBtn").textContent = i < pages.length - 1 ? "Go on" : "Right"; };
    ov.hidden = false; show();
    $("#storyBtn").onclick = () => { S.click(); i++; if (i < pages.length) show(); else { ov.hidden = true; W.busy--; res(); } };
  });
}
// people talking: one line at a time, tap to go on
function say(lines) {
  return new Promise((res) => {
    const arr = (Array.isArray(lines) ? lines : [lines]).map((l) => (typeof l === "string" ? { who: "", t: l } : l));
    let i = 0; const el = $("#say"); W.busy++;
    const show = () => { const l = arr[i]; el.innerHTML = `${l.who ? `<b>${l.who}</b>` : ""}<p>${l.t}</p><small>${i < arr.length - 1 ? "tap" : "tap to close"}</small>`; el.classList.toggle("narr", !l.who); };
    el.hidden = false; show();
    el.onclick = () => { S.click(); i++; if (i < arr.length) show(); else { el.hidden = true; el.onclick = null; W.busy--; refreshPrompt(); res(); } };
  });
}
function sheet(html, cls = "") { const el = $("#sheet"); el.className = `sheet ${cls}`; el.innerHTML = `<div class="sheet-in">${html}</div>`; el.hidden = false; W.busy++; return el; }
function closeSheet() { const el = $("#sheet"); if (el.hidden) return; el.hidden = true; el.innerHTML = ""; W.busy = Math.max(0, W.busy - 1); refreshPrompt(); hud(); }
function confirm(text, yes = "Yes", no = "No") {
  return new Promise((res) => {
    const el = sheet(`<p>${text}</p><div class="row-btns"><button class="btn ghost" id="cNo">${no}</button><button class="btn primary" id="cYes">${yes}</button></div>`, "small");
    el.querySelector("#cYes").onclick = () => { closeSheet(); res(true); };
    el.querySelector("#cNo").onclick = () => { closeSheet(); res(false); };
  });
}
function cardSheet(c, actions = []) {
  return new Promise((res) => {
    const el = sheet(`<div class="cs">${cardHTML(c)}<div>${cardInfo(c)}</div></div><div class="row-btns">${actions.map((a) => `<button class="btn ${a.ghost ? "ghost" : "primary"}" data-a="${a.id}" ${a.off ? "disabled" : ""}>${a.label}</button>`).join("")}<button class="btn ghost" data-a="">Close</button></div>`, "small");
    el.onclick = (e) => { const b = e.target.closest("[data-a]"); if (!b) { if (e.target === el) { closeSheet(); res(null); } return; } closeSheet(); res(b.dataset.a || null); };
  });
}
// the machine's reels, as columns of cards you can tap
function reelsHTML(sel = null) {
  return `<div class="reels" style="--n:${run.machine.reels.length}">${run.machine.reels.map((r, ri) => `<div class="reel"><small>Reel ${ri + 1}</small>${r.map((u) => cardHTML(run.cards[u], {}, u === sel ? "sel" : "")).join("")}</div>`).join("")}</div>`;
}
function pickCard(title, filter = () => true) {
  return new Promise((res) => {
    const el = sheet(`<h3>${title}</h3>${reelsHTML()}<div class="row-btns"><button class="btn ghost" id="pkX">Cancel</button></div>`);
    el.querySelectorAll(".cd").forEach((x) => { if (!filter(+x.dataset.uid)) x.classList.add("dim"); });
    el.onclick = (e) => {
      if (e.target.id === "pkX") { closeSheet(); return res(null); }
      const c = e.target.closest(".cd"); if (!c || c.classList.contains("dim")) return;
      closeSheet(); res(+c.dataset.uid);
    };
  });
}

// ---- the HUD ----
function objective() {
  if (!run.machine) return "Find Dex's lock-up: down the road, on the left.";
  const left = STREET_ROBOTS.filter((k) => !run.dead[k]);
  if (left.length) return `Machines feeding the lift: ${4 - left.length}/4 dead. ${left.map((k) => ROBOTS[k].name).join(", ")} left.`;
  if (!run.dead.arrears) return "The lift's drawing from ARREARS now. It's at the tower.";
  return "The lift's open.";
}
function hud() {
  if (!run) return;
  $("#hBody").style.width = `${run.body / run.bodyMax * 100}%`;
  $("#hBody").classList.toggle("low", run.body * 3 < run.bodyMax);
  $("#hBodyT").textContent = `${run.body}/${run.bodyMax}`;
  $("#hCash").textContent = `£${run.cash}`;
  $("#hCells").textContent = `⚡${run.cells}`;
  $("#hObj").textContent = objective();
  $("#machBtn").hidden = !run.machine;
  if (run.machine) setArm(true, run.machine.reels.map((r) => r.slice(0, 3).map((u) => MARK[run.cards[u].mark].col)));
  else setArm(false);
}

// ---- what the prompt says, and what using it does ----
function label(id) {
  const d = run.dead;
  switch (id) {
    case "bedsit": return "Number 17";
    case "bookies": return "Look in the bookies";
    case "plugged": return "Look at the people";
    case "laund": return run.solved.laund ? "The launderette (done)" : "Go into the launderette";
    case "fence": return "Use the SWAP machine";
    case "body": return "Look at the body";
    case "dex": return run.machine ? "Dex's bench" : "Talk to Dex";
    case "gas": return run.solved.gas ? "The gas main (off)" : "Go into the hut";
    case "billboard": return "Read the billboard";
    case "lift": return d.arrears ? "Take the lift" : "The lift";
    default:
      if (ROBOTS[id]) return d[id] ? `${ROBOTS[id].name} (dead)` : run.machine ? `Fight ${ROBOTS[id].name}` : `${ROBOTS[id].name}`;
  }
  return null;
}
async function onUse(id) {
  if (W.busy) return;
  S.click();
  if (ROBOTS[id]) return robotUse(id);
  switch (id) {
    case "bedsit": return say(T.LOOK.bedsit);
    case "bookies": return say(T.LOOK.bookies);
    case "plugged": return say(T.LOOK.plugged);
    case "billboard": return say(T.LOOK.billboard);
    case "body": {
      await say(T.LOOK.body);
      if (!run.story.loot && run.items.length < MAX_ITEMS) { run.story.loot = 1; run.items.push("fuse"); save(); await say(T.LOOK.bodyLoot); hud(); }
      return;
    }
    case "dex": return dex();
    case "fence": return fence();
    case "laund": return puzzle("laund", "launderette");
    case "gas": return puzzle("gas", "gasmain");
    case "lift": return lift();
  }
}
async function robotUse(id) {
  if (run.dead[id]) return say(`${ROBOTS[id].name}'s screen is dark. Its machine's cold. The cable out of its back has gone slack.`);
  if (!run.machine) return say(T.NO_MACHINE[id]);
  if (id === "arrears") {
    const left = STREET_ROBOTS.filter((k) => !run.dead[k]).length;
    if (left) return say(T.ARREARS_WAIT(left));
  }
  return fight(id);
}

// ---- a fight ----
async function fight(id) {
  W.busy++;
  closeSheet();
  await focusOn(id, ROBOTS[id].boss ? 3.0 : 2.4);
  await raiseArm(true);
  const res = await runDuel(run, id, ui);
  if (res === "won") {
    const rw = E.winFight(run);
    setRobot(id, "dead"); save(); hud();
    toast(`+£${rw.cash} · +${rw.cells} power cells${rw.heal ? ` · +${rw.heal} Body` : ""}`, 2600);
    await raiseArm(false); await unfocus();
    W.busy--;
    await salvage();
    if (E.streetClear(run)) setLift(false);
    if (id === "arrears") { setLift(true); await story(T.ENDING(copyShown())); run.story.lift = 1; save(); hud(); }
    else if (E.streetClear(run) && !run.story.cleared) { run.story.cleared = 1; save(); await say(["Somewhere at the end of the street, a lamp over a lift door flickers. Four machines down. The lift's drawing from ARREARS now."]); }
  } else if (res === "lost") {
    E.loseFight(run);
    await story(T.DEATH(copyShown()));
    run = E.nextCopy(run); run.story.wake = 1; save();
    location.reload();
    return;
  } else {
    await raiseArm(false); await unfocus();
    W.busy--;
  }
  hud(); refreshPrompt();
}
const ui = {
  op, toast, save: () => { save(); hud(); }, story, confirm, cardSheet, pickCard, shake: (a) => shake(a),
  setChest: (id, cols) => setRobotChest(id, cols),
};

// ---- salvage: one thing out of the robot ----
function salvage() {
  return new Promise((res) => {
    const draw = () => {
      const s = run.salvage; if (!s) { closeSheet(); return res(); }
      const el = sheet(`<h3>Salvage</h3><p class="muted">Its machine's open. Take one thing.</p><div class="slots">${s.opts.map((o, i) => slotHTML(o, i, E.canSalvage(run, i) ? "" : "full")).join("")}</div><div class="row-btns"><button class="btn ghost" id="svSkip">Strip it for scrap · +£2</button></div>`);
      el.onclick = async (e) => {
        if (e.target.id === "svSkip") { E.skipSalvage(run); S.coin(); save(); closeSheet(); return res(); }
        const b = e.target.closest(".slot"); if (!b) return;
        const i = +b.dataset.i;
        if (!E.canSalvage(run, i)) { toast(fullWhy(s.opts[i])); S.bad(); return; }
        E.takeSalvage(run, i); S.buy(); save(); closeSheet(); res();
      };
    };
    draw();
  });
}
function fullWhy(o) { return o.type === "mod" ? "Every mod slot's full. Sell one at Dex's, or buy a slot." : o.type === "item" ? "Your pockets are full." : o.type === "part" ? "You can carry 4 parts." : "Every reel's full."; }
function slotHTML(o, i, extra = "", price = false) {
  let name = "", body = "", tag = "";
  if (o.type === "card") { name = CARDS[o.id].name; body = cardHTML({ ...CARDS[o.id], uid: 0, abs: CARDS[o.id].ab ? [CARDS[o.id].ab] : [], xp: 0 }); tag = "Card"; }
  if (o.type === "mod") { name = MODS[o.id].name; body = `<p>${E.modText({ id: o.id })}</p>`; tag = "Mod"; }
  if (o.type === "item") { name = ITEMS[o.id].name; body = `<p><span class="ico">${ITEMS[o.id].icon}</span> ${ITEMS[o.id].text}</p>`; tag = "Pocket"; }
  if (o.type === "part") { name = o.kind === "trig" ? "Trigger part" : "Effect part"; body = `<p>${partText(o)}</p>`; tag = "Part"; }
  return `<button class="slot slot-${o.type} ${o.sold ? "sold" : ""} ${extra}" data-i="${i}"><small>${tag}</small><b>${name}</b>${body}${price ? `<span class="price">${o.sold ? "SOLD" : "£" + o.cost}</span>` : ""}</button>`;
}
const EFF_WORDS = { cur: "+Current", volt: "+Voltage", mult: "×Voltage", cash: "+£", xp: "+xp" };
function partText(p) { return p.kind === "trig" ? `When: ${TRIGS[p.id].text}` : `Does: ${EFF_WORDS[p.id]} (${EFFS[p.id].amt.join(" / ")} by trigger)`; }

// ---- the fence ----
function fence() {
  if (!run.machine) return say(["The SWAP machine's screen lights up: <b>PLEASE CONNECT YOUR PORT.</b> You've got nothing to connect it to."]);
  E.openShop(run);
  const draw = () => {
    const sh = run.shop;
    const el = sheet(`<h3>SWAP · vending</h3><p class="muted">£${run.cash} · ${run.machine.mods.length}/${run.machine.slots} mods · ${run.items.length}/${MAX_ITEMS} pockets · ${run.parts.length}/4 parts</p>
      <div class="slots">${sh.slots.map((o, i) => slotHTML(o, i, o.sold ? "" : E.canBuy(run, i) ? "" : "dim", true)).join("")}</div>
      <div class="row-btns"><button class="btn ghost" id="fRe">Restock · £${sh.restock}</button><button class="btn primary" id="fX">Done</button></div><p class="muted small">Stock changes after every robot you kill.</p>`);
    el.onclick = (e) => {
      if (e.target.id === "fX") return closeSheet();
      if (e.target.id === "fRe") { if (E.restock(run)) { S.buy(); save(); closeSheet(); draw(); } else { S.bad(); toast("Not enough money."); } return; }
      const b = e.target.closest(".slot"); if (!b) return;
      const i = +b.dataset.i, o = sh.slots[i];
      if (o.sold) return;
      if (!E.canBuy(run, i)) { S.bad(); toast(run.cash < o.cost ? "Not enough money." : fullWhy(o)); return; }
      E.buy(run, i); S.buy(); save(); closeSheet(); draw();
    };
  };
  draw();
}

// ---- Dex ----
async function dex() {
  if (!run.machine) {
    await say(run.story.died ? T.DEX_AGAIN : T.DEX_FIRST(copyShown()));
    E.fitMachine(run); run.story.fitted = 1; save(); hud();
    S.level(); await raiseArm(true, 500); await wait(600); await raiseArm(false, 500);
    toast("The machine's on your arm. 🦾 to look at it.", 3200);
    return;
  }
  bench();
}
function bench(tab = "up") {
  const tabs = [["up", "Upgrades"], ["splice", "Splice"], ["craft", "Build a mod"], ["talk", "Talk"]];
  let body = "";
  if (tab === "up") {
    body = `<p class="muted">You have <b>⚡${run.cells}</b> power cells and £${run.cash}.</p><div class="ups">${Object.entries(UPGRADES).map(([k, u]) => `<button class="up" data-u="${k}" ${E.canUpgrade(run, k) ? "" : "disabled"}><b>${u.name}</b><small>${u.need(run) ? u.text : k === "reel5" && run.machine.reels.length < 4 ? "Fit a 4th reel first." : "Done."}</small><span>⚡${u.cost}</span></button>`).join("")}</div>
      <div class="row-btns"><button class="btn ghost" id="bHeal" ${E.healCost(run) && run.cash >= E.healCost(run) ? "" : "disabled"}>Patch you up · £${E.healCost(run)}</button></div>`;
  } else if (tab === "splice") {
    body = `<p class="muted">Splice two cards into one, for £2. The keeper takes the donor's abilities (two at most), its stamp and its experience. Two of exactly the same card come out a value higher.</p><div class="row-btns"><button class="btn primary" id="bSplice" ${run.cash >= 2 ? "" : "disabled"}>Choose the cards</button></div>`;
  } else if (tab === "craft") {
    const trigs = run.parts.map((p, i) => [p, i]).filter(([p]) => p.kind === "trig"), effs = run.parts.map((p, i) => [p, i]).filter(([p]) => p.kind === "eff");
    body = `<p class="muted">A trigger part and an effect part make a mod of your own. Name it.</p>
      <div class="parts">${run.parts.map((p, i) => `<label class="part"><input type="radio" name="${p.kind}" value="${i}"> ${partText(p)}</label>`).join("") || "<p>No parts. Robots drop them; the SWAP machine sells them.</p>"}</div>
      ${trigs.length && effs.length ? `<input id="bName" maxlength="20" placeholder="Name it"><div class="row-btns"><button class="btn primary" id="bCraft" ${run.machine.mods.length < run.machine.slots ? "" : "disabled"}>Build it</button></div>${run.machine.mods.length >= run.machine.slots ? `<p class="muted small">Every mod slot's full.</p>` : ""}` : ""}`;
  } else {
    body = `<p>“${T.DEX_IDLE[(Math.random() * T.DEX_IDLE.length) | 0]}”</p>`;
  }
  const el = sheet(`<h3>Dex's bench</h3><div class="tabs">${tabs.map(([k, n]) => `<button class="${k === tab ? "on" : ""}" data-t="${k}">${n}</button>`).join("")}</div>${body}<div class="row-btns"><button class="btn ghost" id="bMach">🦾 Your machine</button><button class="btn primary" id="bX">Done</button></div>`);
  el.onclick = async (e) => {
    const t = e.target.closest("button, input"); if (!t) return;
    if (t.dataset.t) { S.click(); closeSheet(); return bench(t.dataset.t); }
    if (t.id === "bX") return closeSheet();
    if (t.id === "bMach") { closeSheet(); return machine(); }
    if (t.dataset.u) { if (E.upgrade(run, t.dataset.u)) { S.level(); save(); toast(`${UPGRADES[t.dataset.u].name}: done.`); closeSheet(); bench("up"); } return; }
    if (t.id === "bHeal") { if (E.heal(run)) { S.buy(); save(); closeSheet(); bench("up"); } return; }
    if (t.id === "bSplice") {
      closeSheet();
      const keep = await pickCard("Splice: the card to keep"); if (keep == null) return bench("splice");
      const give = await pickCard("Splice: the donor (it's used up)", (u) => u !== keep); if (give == null) return bench("splice");
      if (E.splice(run, keep, give)) { S.level(); save(); await cardSheet(run.cards[keep]); } else { S.bad(); toast("That reel can't lose another card (3 at least)."); }
      return bench("splice");
    }
    if (t.id === "bCraft") {
      const ti = +(el.querySelector('input[name="trig"]:checked')?.value ?? -1), ei = +(el.querySelector('input[name="eff"]:checked')?.value ?? -1);
      if (ti < 0 || ei < 0) { toast("Pick a trigger and an effect."); return; }
      const m = E.craft(run, ti, ei, el.querySelector("#bName").value);
      if (m) { S.level(); save(); toast(`<b>${m.name}</b>: ${E.modText(m)}`, 3200); closeSheet(); bench("craft"); }
    }
  };
}

// ---- your machine: reels, mods, pockets ----
function machine(tab = "reels", sel = null) {
  const tabs = [["reels", "Reels"], ["mods", "Mods"], ["items", "Pockets"]];
  let body = "";
  if (tab === "reels") {
    body = `<p class="muted">Each reel is a strip, top to bottom, and it loops. Tap a card to move it. Lines pay from the left; what's level with what is everything.</p>${reelsHTML(sel)}`;
  } else if (tab === "mods") {
    body = `<p class="muted">${run.machine.mods.length}/${run.machine.slots} slots. They fire left to right: order matters.</p><div class="mods">${run.machine.mods.map((m, i) => `<div class="mod"><b>${E.modDef(m).name || m.name}</b><p>${E.modText(m)}</p><div class="row-btns"><button class="btn ghost" data-mv="${i}" data-d="-1" ${i ? "" : "disabled"}>◀</button><button class="btn ghost" data-mv="${i}" data-d="1" ${i < run.machine.mods.length - 1 ? "" : "disabled"}>▶</button><button class="btn ghost" data-sell="${i}">Sell</button></div></div>`).join("") || "<p>No mods yet.</p>"}</div>`;
  } else {
    body = `<p class="muted">${run.items.length}/${MAX_ITEMS}. Most work mid-fight.</p><div class="items">${run.items.map((id, i) => `<div class="item"><span class="ico">${ITEMS[id].icon}</span><div><b>${ITEMS[id].name}</b><p>${ITEMS[id].text}</p></div><button class="btn ${E.itemUsable(run, i) ? "primary" : "ghost"}" data-use="${i}" ${E.itemUsable(run, i) ? "" : "disabled"}>Use</button><button class="btn ghost" data-drop="${i}">Sell £1</button></div>`).join("") || "<p>Empty.</p>"}</div>`;
  }
  const el = sheet(`<h3>🦾 The machine on your arm</h3><div class="tabs">${tabs.map(([k, n]) => `<button class="${k === tab ? "on" : ""}" data-t="${k}">${n}</button>`).join("")}</div>${body}<div class="row-btns"><button class="btn primary" id="mX">Done</button></div>`, "wide");
  el.onclick = async (e) => {
    const t = e.target.closest("button, .cd"); if (!t) return;
    if (t.dataset.t) { S.click(); closeSheet(); return machine(t.dataset.t); }
    if (t.id === "mX") return closeSheet();
    if (t.classList.contains("cd")) {
      const uid = +t.dataset.uid, c = run.cards[uid], r = E.reelOf(run, uid), n = run.machine.reels.length;
      const acts = [
        { id: "up", label: "▲ Up", ghost: 1 }, { id: "down", label: "▼ Down", ghost: 1 },
        ...(r > 0 ? [{ id: "left", label: `◀ To reel ${r}` }] : []), ...(r < n - 1 ? [{ id: "right", label: `To reel ${r + 2} ▶` }] : []),
      ];
      closeSheet();
      const a = await cardSheet(c, acts);
      let ok = true;
      if (a === "up") ok = E.shiftCard(run, uid, -1);
      if (a === "down") ok = E.shiftCard(run, uid, 1);
      if (a === "left") ok = E.moveCard(run, uid, r - 1);
      if (a === "right") ok = E.moveCard(run, uid, r + 1);
      if (!ok) { S.bad(); toast("A reel needs 3 cards at least, 8 at most."); } else if (a) { S.click(); save(); }
      return machine("reels", a ? uid : null);
    }
    if (t.dataset.mv != null) { E.moveMod(run, +t.dataset.mv, +t.dataset.d); S.click(); save(); closeSheet(); return machine("mods"); }
    if (t.dataset.sell != null) { const v = E.sell(run, "mod", +t.dataset.sell); S.coin(); toast(`Sold for £${v}.`); save(); closeSheet(); return machine("mods"); }
    if (t.dataset.drop != null) { E.sell(run, "item", +t.dataset.drop); S.coin(); save(); closeSheet(); return machine("items"); }
    if (t.dataset.use != null) {
      const i = +t.dataset.use, it = ITEMS[run.items[i]];
      closeSheet();
      if (it.pick === "card") { const u = await pickCard(`${it.name}: which card?`); if (u == null) return machine("items"); if (!E.useItem(run, i, u)) { S.bad(); toast("Can't do that to that card."); } else { S.buy(); toast(`${it.name}: done.`); } }
      else if (E.useItem(run, i)) { S.buy(); toast(`${it.name}: ${it.text}`); }
      save(); return machine("items");
    }
  };
}

// ---- the puzzles ----
function puzzle(key, id) {
  if (run.solved[key]) return say(key === "laund" ? ["The Golden Grid's dark. The sleepers are still asleep. You've had what it had."] : ["The pipes hum the right note now. The gas goes to the river."]);
  W.busy++;
  return focusOn(key, 1.6).then(() => new Promise((res) => {
    const el = $("#event"); el.hidden = false; el.innerHTML = "";
    runEvent(id, el, async (reward) => {
      el.hidden = true; el.innerHTML = "";
      if (reward) {
        run.solved[key] = 1;
        run.cash += reward.cash || 0; run.cells += reward.cells || 0;
        if (reward.body) { run.bodyMax += reward.body; run.body = run.bodyMax; }
        toast(reward.text, 2800); save(); hud();
      }
      await unfocus(); W.busy--; refreshPrompt(); res();
    });
  }));
}

// ---- the lift ----
async function lift() {
  if (!run.dead.arrears) return say(T.LOOK.liftDead);
  const el = $("#endView");
  el.innerHTML = `<div class="end"><small>VALE · MERIDIAN ROAD</small><h1>FLOOR 1</h1><h2>THE TRADING FLOOR</h2><p>The doors close. The lift goes up. You can hear the tower breathing.</p><p class="muted">To be continued. Copy ${copyShown().toLocaleString("en-GB")} cleared the street: best power ${run.stats.best.toLocaleString("en-GB")}, ${run.stats.jackpots} jackpots.</p>
    <div class="row-btns"><button class="btn ghost" id="eBack">Back down to the street</button><button class="btn primary" id="eNew">Start again as a new copy</button></div></div>`;
  el.hidden = false; W.busy++;
  el.querySelector("#eBack").onclick = () => { el.hidden = true; W.busy--; };
  el.querySelector("#eNew").onclick = () => { run = E.nextCopy(run); delete run.story.died; run.story.wake = 1; save(); location.reload(); };
  try { const t = JSON.parse(localStorage.getItem("spindecks.trilogy") || "{}") || {}; t.vale = t.vale || {}; t.vale.street = t.vale.street || Date.now(); localStorage.setItem("spindecks.trilogy", JSON.stringify(t)); } catch {}
}

// ---- starting up ----
async function begin() {
  startAudio();
  $("#intro").hidden = true;
  const host = $("#worldHost");
  const pos = run.pos ? { x: run.pos.x, z: run.pos.z, yaw: run.pos.yaw } : null;
  initWorld(host, { onUse, label, pos });
  W.promptEl = $("#prompt"); W.stickEl = $("#stick");
  W.blockKeys = () => !$("#say").hidden || !$("#sheet").hidden || !$("#story").hidden || !$("#duel").hidden;
  for (const k of Object.keys(run.dead)) setRobot(k, "dead");
  setLift(!!run.dead.arrears);
  hud();
  setInterval(() => { if (!W.focus && !W.busy) save(); }, 3000);
  if (!run.story.intro) { await story(T.INTRO); run.story.intro = 1; save(); }
  else if (run.story.wake) { await story(T.AGAIN(copyShown())); delete run.story.wake; save(); }
  op(objective());
}
function wire() {
  $("#useBtn").addEventListener("pointerdown", (e) => { e.preventDefault(); use(); });
  $("#machBtn").onclick = () => { if (!W.busy && !W.focus) machine(); };
  $("#muteBtn").onclick = () => { setMuted(!isMuted()); $("#muteBtn").classList.toggle("off", isMuted()); };
  $("#muteBtn").classList.toggle("off", isMuted());
  $("#sheet").addEventListener("click", (e) => { if (e.target.id === "sheet") closeSheet(); });
  $("#startBtn").onclick = begin;
  $("#newBtn").onclick = async () => { if (!run || (await confirmPlain())) { const c = run ? run.copy : 0; run = E.newRun(); if (c) { run.copy = c + 1; run.story.died = 1; run.story.intro = 1; run.story.wake = 1; } save(); begin(); } };
}
function confirmPlain() { return Promise.resolve(window.confirm("Start again as a new copy? This one's machine goes with it.")); }

(async function boot() {
  wire();
  const ok = await checkAccess();
  if (!ok) return;
  run = load();
  if (!run) { run = E.newRun(); save(); $("#newBtn").hidden = true; $("#startBtn").textContent = "Open the front door"; }
  else { $("#startBtn").textContent = "Carry on"; $("#newBtn").hidden = false; }
  $("#startBtn").disabled = false;
  window.__vale = { get run() { return run; }, set run(r) { run = r; }, E, W, hud, save, fight, onUse };
})();
