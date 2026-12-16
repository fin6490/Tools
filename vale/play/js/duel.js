// duel.js — the fight, zoomed in. The robot's machine at the top, the one on
// your arm at the bottom, the lanes between them. The robot spins first; you
// spin, cheat, burn, use your pockets, then lock it in and watch it score.
import * as E from "./engine.js?v=vb1";
import { MARK, KINDS, ROBOTS, TRICKS, ITEMS, ABILITY, STAMPS, MODS } from "./data.js?v=vb1";
import { GLYPH } from "./glyphs.js?v=vb1";
import { S } from "./sfx.js?v=vb1";
import { BOT, HOWTO } from "./story.js?v=vb1";

const $ = (s, r = document) => r.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fmt = (n) => Math.round(n).toLocaleString("en-GB");
const AB_ICON = { letter: "✉", copy: "⎘", seven: "7", anchor: "⚓", battery: "▲", magpie: "£", diver: "≈", fusebox: "⚡", bell: "🔔", mirror: "◐", key: "✳", jammer: "⌁", leech: "🜂", spike: "✦", plate: "▣", medic: "✚", martyr: "†" };

export function cardHTML(c, e = {}, extra = "") {
  if (!c) return `<div class="cd empty"></div>`;
  const dead = e.dead ? ` dead d-${e.dead}` : "";
  const st = c.stamp ? ` style="--st:${STAMPS[c.stamp].col}"` : "";
  const ab = c.abs.map((a) => AB_ICON[a] || "•").join("");
  const lv = E.levelOf(c);
  return `<div class="cd m-${c.mark}${c.stamp ? " stamped" : ""}${dead}${e.wild ? " wild" : ""} ${extra}" data-uid="${c.uid}"${st}>
    <span class="g">${GLYPH[c.mark]}</span><b>${e.copied ? "=" : c.val}</b>${ab ? `<i class="ab">${ab}</i>` : ""}${lv > 1 ? `<i class="lv">${"•".repeat(lv - 1)}</i>` : ""}</div>`;
}
export function cardInfo(c) {
  const lines = [`<b>${c.name}</b> · ${MARK[c.mark].name} ${c.val}`];
  for (const a of c.abs) lines.push(ABILITY[a]);
  if (c.stamp) lines.push(`<span style="color:${STAMPS[c.stamp].col}">${STAMPS[c.stamp].name}</span>: ${STAMPS[c.stamp].text}`);
  const lv = E.levelOf(c), nx = E.nextLevelAt(c);
  lines.push(`Level ${lv}${lv > 1 ? ` (+${E.boostOf(c)} Current when it scores)` : ""}${nx != null ? ` · ${c.xp}/${nx} xp` : ""}`);
  return lines.join("<br>");
}

export async function runDuel(run, rid, ui) {
  const def = ROBOTS[rid];
  const host = $("#duel");
  host.innerHTML = `
    <div class="d-bot">
      <div class="d-head"><b style="color:${def.col}">${def.name}</b> <span>${def.title}</span></div>
      <div class="bar core"><i id="dCore"></i><span id="dCoreT"></span></div>
      ${def.trick ? `<div class="d-trick">${TRICKS[def.trick]}</div>` : ""}
      <div class="d-gridwrap"><div class="d-grid bot" id="dBot"></div><div class="d-pow" id="dBotPow"></div></div>
    </div>
    <div class="d-say" id="dSay"></div>
    <div class="d-clash" id="dClash"></div>
    <div class="d-me">
      <div class="d-mods" id="dMods"></div>
      <div class="d-lanes" id="dLanes"></div>
      <div class="d-gridwrap me"><div class="d-grid me" id="dMe"></div><svg class="d-lines" id="dSvg"></svg><div class="d-pops" id="dPops"></div></div>
      <div class="d-ctrls" id="dCtrls"></div>
      <div class="d-row"><div class="charge" id="dCharge"></div><div class="d-pow me" id="dMePow"></div></div>
      <div class="d-items" id="dItems"></div>
      <div class="d-btns"><button class="ghost" id="dFlee">Unplug</button><button class="go" id="dGo">Spin</button></div>
      <div class="bar body"><i id="dBody"></i><span id="dBodyT"></span></div>
    </div>`;
  host.hidden = false;
  document.body.classList.add("fighting");
  const f = E.startFight(run, rid);
  let busy = false, pickCell = null, fast = false;
  host.onclick = () => { if (busy) fast = true; };

  const say = (t) => { const el = $("#dSay"); if (el) { el.textContent = t; el.style.color = def.col; } };
  const bars = () => {
    $("#dCore").style.width = `${Math.max(0, f.core) / f.coreMax * 100}%`; $("#dCoreT").textContent = `CORE ${Math.max(0, f.core)}/${f.coreMax}`;
    $("#dBody").style.width = `${Math.max(0, run.body) / run.bodyMax * 100}%`; $("#dBodyT").textContent = `BODY ${Math.max(0, run.body)}/${run.bodyMax}`;
    $("#dBody").classList.toggle("low", run.body * 3 < run.bodyMax);
  };
  const gridHTML = (side, g, mine, peek) => {
    const cells = E.windowOf(side);
    const cols = cells.map((col, c) => {
      const s = side.strips[c], n = s.length, off = side.off[c];
      const above = peek ? `<div class="peek">${cardHTML(side.cards[s[((off - 1) % n + n) % n]])}</div>` : "";
      const below = peek ? `<div class="peek">${cardHTML(side.cards[s[(off + 3) % n]])}</div>` : "";
      return `<div class="col${mine && side.held[c] ? " held" : ""}" data-c="${c}">${above}${col.map((u, r) => cardHTML(side.cards[u], g ? g[c][r] : {}, `r${r}`)).join("")}${below}</div>`;
    });
    return cols.join("");
  };
  const drawBot = (g) => { $("#dBot").innerHTML = gridHTML(f.bot, g, false, false); $("#dBot").style.setProperty("--n", f.bot.strips.length); };
  const drawMe = (g) => { $("#dMe").innerHTML = gridHTML(f.me, g, true, true); $("#dMe").style.setProperty("--n", f.me.strips.length); };
  const drawMods = (fire = -1) => {
    $("#dMods").innerHTML = run.machine.mods.map((m, i) => `<span class="mchip${i === fire ? " fire" : ""}" data-i="${i}">${E.modDef(m).name || m.name}</span>`).join("") + `<span class="mslots">mods ${run.machine.mods.length}/${run.machine.slots}</span>`;
  };
  const drawCharge = () => {
    const cap = E.capOf(run);
    $("#dCharge").innerHTML = `<span>CHARGE</span>` + Array.from({ length: Math.max(cap, f.charge) }, (_, i) => `<i class="${i < f.charge ? "on" : ""}"></i>`).join("");
  };
  const drawItems = () => {
    $("#dItems").innerHTML = run.items.map((id, i) => `<button class="it${E.itemUsable(run, i) ? "" : " off"}" data-i="${i}" title="${ITEMS[id].name}">${ITEMS[id].icon}<small>${ITEMS[id].name}</small></button>`).join("") || `<span class="muted">Empty pockets.</span>`;
  };
  const drawCtrls = () => {
    const spun = f.st === "spun";
    const nOK = E.canNudge(run);
    $("#dCtrls").style.setProperty("--n", f.me.strips.length);
    $("#dCtrls").innerHTML = f.me.strips.map((_, c) => `<div class="cc"><button data-n="${c}" data-d="-1" ${spun && nOK ? "" : "disabled"}>▲</button><button class="hold${f.me.held[c] ? " on" : ""}" data-h="${c}" ${spun ? "" : "disabled"}>${f.me.held[c] ? "HELD" : "HOLD"}</button><button data-n="${c}" data-d="1" ${spun && nOK ? "" : "disabled"}>▼</button></div>`).join("");
  };
  const drawPreview = () => {
    if (f.st !== "spun") { $("#dMePow").textContent = ""; $("#dLanes").innerHTML = ""; $("#dClash").innerHTML = ""; return; }
    const p = E.preview(run);
    drawBot(p.bg); drawMe(p.mg);
    $("#dBotPow").innerHTML = `<b>${fmt(p.bot.power)}</b>`;
    $("#dMePow").innerHTML = p.me.steps.length ? `<b>${fmt(p.me.power)}</b> <small>${fmt(p.me.CUR)} × ${p.me.VOLT}</small>` : `<b>${fmt(p.me.power)}</b> <small>no line</small>`;
    $("#dLanes").style.setProperty("--n", f.me.strips.length);
    $("#dLanes").innerHTML = p.laneWin.map((w) => `<i class="${w ? "win" : ""}">${w ? "▲ lane" : "·"}</i>`).join("");
    $("#dClash").innerHTML = p.who === "me" ? `<span class="good">${def.name} takes ${p.dmg}</span>` : p.who === "bot" ? `<span class="bad">You take ${p.dmg}</span>` : `<span>Stand-off</span>`;
  };
  const drawAll = () => { bars(); drawMods(); drawCharge(); drawItems(); drawCtrls(); drawPreview(); go(); };
  const go = () => {
    const b = $("#dGo");
    b.disabled = busy;
    b.textContent = f.st === "botspun" ? "Spin" : f.st === "spun" ? "Lock it in" : f.st === "ready" ? "Next round" : "…";
    const r = $("#dRespin");
    if (f.st === "spun" && !r) { const x = document.createElement("button"); x.id = "dRespin"; x.className = "alt"; x.onclick = () => doRespin(); $(".d-btns").insertBefore(x, b); }
    if (f.st !== "spun" && r) r.remove();
    if ($("#dRespin")) { $("#dRespin").textContent = "Respin · 2"; $("#dRespin").disabled = busy || !E.canRespin(run); }
    $("#dFlee").disabled = busy;
  };

  // spinning: the columns blur through their strips, then land one by one
  async function spinAnim(sel, side, cols, g) {
    const el = $(sel);
    const ticks = fast ? 2 : 7;
    for (let t = 0; t < ticks + cols.length * 2; t++) {
      cols.forEach((c, i) => {
        const col = el.querySelector(`.col[data-c="${c}"]`); if (!col) return;
        if (t < ticks + i * 2) {
          col.classList.add("spin");
          const s = side.strips[c];
          col.querySelectorAll(".cd").forEach((x) => { const u = s[(Math.random() * s.length) | 0]; x.outerHTML = cardHTML(side.cards[u]); });
        } else if (col.classList.contains("spin")) { col.classList.remove("spin"); S.stop(); }
      });
      await wait(fast ? 20 : 55);
    }
  }

  async function botTurn() {
    busy = true; go();
    E.botSpin(run);
    S.lever();
    drawBot(); await spinAnim("#dBot", f.bot, f.bot.strips.map((_, c) => c).filter((c) => !f.bot.held[c]));
    drawBot();
    $("#dBotPow").innerHTML = `<b>${fmt(f.botPre)}</b>`;
    say(`${def.name} spins ${fmt(f.botPre)}.` + (f.round === 1 ? " Beat it." : ""));
    ui.setChest(rid, E.windowOf(f.bot).map((col) => col.map((u) => MARK[f.bot.cards[u].mark].col)));
    busy = false; drawAll();
  }
  async function myTurn() {
    busy = true; go();
    E.spin(run); S.lever();
    drawMe(); await spinAnim("#dMe", f.me, f.me.strips.map((_, c) => c));
    busy = false; drawAll();
  }
  async function doRespin() {
    if (busy) return;
    const held = [...f.me.held];
    if (!E.respin(run)) return;
    busy = true; go(); S.lever();
    drawMe(); await spinAnim("#dMe", f.me, held.map((h, c) => (h ? -1 : c)).filter((c) => c >= 0));
    busy = false; drawAll();
  }

  async function lockIn() {
    busy = true; go(); fast = false;
    const p = E.lock(run);
    drawBot(p.bg); drawMe(p.mg);
    await playScore(p);
    // the clash
    const me = p.me.power, bot = p.bot.power;
    $("#dClash").innerHTML = `<div class="clash"><span class="${p.who === "me" ? "good" : ""}">${fmt(me)}</span><em>vs</em><span class="${p.who === "bot" ? "bad" : ""}">${fmt(bot)}</span></div>`;
    await wait(fast ? 150 : 600);
    if (p.who === "me") {
      S.blow(); ui.shake(0.03);
      $("#dClash").innerHTML += `<div class="dmg good">−${p.dmg} CORE${p.spikes ? ` <small>(${p.spikes} spike)</small>` : ""}</div>`;
      $(".d-bot").classList.add("hit"); setTimeout(() => $(".d-bot")?.classList.remove("hit"), 500);
    } else if (p.who === "bot") {
      S.lose(); ui.shake(0.07);
      $("#dClash").innerHTML += `<div class="dmg bad">−${p.dmg} BODY${p.plates ? ` <small>(plated)</small>` : ""}</div>`;
      document.body.classList.add("hurt"); setTimeout(() => document.body.classList.remove("hurt"), 500);
    } else { $("#dClash").innerHTML += `<div class="dmg">Stand-off</div>`; }
    if (p.me.heal) ui.toast(`Medic: +${p.me.heal} Body`);
    if (p.me.cash) ui.toast(`+£${p.me.cash}`);
    if (p.levelled.length) { S.level(); ui.toast(`${p.levelled.length > 1 ? `${p.levelled.length} cards` : run.cards[p.levelled[0]].name} levelled up`); }
    if (p.gone.length) ui.toast(`${p.gone.map((u) => run.cards[u]?.name).join(", ")} burnt out`);
    bars();
    await wait(fast ? 300 : 900);
    ui.save();
    busy = false;
    if (f.st === "scored") { E.nextRound(run); drawAll(); await botTurn(); }
    else drawAll();
  }
  // play the score back, line by line
  async function playScore(p) {
    const s = p.me, svg = $("#dSvg"), grid = $("#dMe"), pops = $("#dPops");
    const gr = grid.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${gr.width} ${gr.height}`);
    const cellAt = (c, r) => { const col = grid.querySelectorAll(".col")[c]; const el = col?.querySelectorAll(".cd:not(.peek .cd)")[r] || col?.querySelector(`.r${r}`); return el; };
    const centre = (el) => { const b = el.getBoundingClientRect(); return [b.left - gr.left + b.width / 2, b.top - gr.top + b.height / 2]; };
    let cur = 0, volt = 1;
    const tally = () => { $("#dMePow").innerHTML = `<b>${fmt(cur)}</b> <small>× ${Math.round(volt * 100) / 100}</small>`; };
    tally();
    if (!s.steps.length) { $("#dMePow").innerHTML = `<b>${fmt(s.power)}</b> <small>no line: scrap</small>`; S.zero(); await wait(fast ? 100 : 500); return; }
    for (const st of s.steps) {
      const pts = st.rows.map((r, c) => { const el = cellAt(c, r); return el ? centre(el) : [0, 0]; });
      svg.innerHTML = `<polyline points="${pts.map((q) => q.join(",")).join(" ")}" class="k-${st.kind}"/>`;
      st.rows.forEach((r, c) => cellAt(c, r)?.classList.add("lit"));
      pop(pops, pts[0], `${KINDS[st.kind].name}${st.len > 3 ? ` ×${st.len}` : ""}`, "tag");
      S.line(); cur += st.cur - st.bits.reduce((a, b) => a + b.cur, 0); volt += st.volt - st.bits.reduce((a, b) => a + b.volt, 0); tally();
      await wait(fast ? 60 : 380);
      for (const b of st.bits) {
        const el = cellAt(b.cell[0], b.cell[1]);
        if (el) { el.classList.add("bump"); setTimeout(() => el.classList.remove("bump"), 200); pop(pops, centre(el), `+${b.cur}${b.volt ? ` ⚡${b.volt}` : ""}${b.note === "leech" ? " leech" : ""}`); }
        cur += b.cur; volt += b.volt; S.bit(); tally();
        await wait(fast ? 25 : 130);
      }
      grid.querySelectorAll(".lit").forEach((x) => x.classList.remove("lit"));
    }
    svg.innerHTML = "";
    for (const m of s.mults) { volt *= m; S.mult(); tally(); await wait(fast ? 40 : 160); }
    for (const ms of s.modSteps) {
      drawMods(ms.mi);
      cur += ms.cur; volt += ms.volt; volt *= ms.mult; S.mult(); tally();
      await wait(fast ? 60 : 320);
    }
    drawMods();
    cur = s.CUR; volt = s.VOLT; tally();
    await wait(fast ? 60 : 250);
    // count the power up
    const t0 = performance.now(), dur = fast ? 150 : 600;
    while (performance.now() - t0 < dur) { const k = (performance.now() - t0) / dur; $("#dMePow").innerHTML = `<b class="big">${fmt(s.power * k)}</b>`; await wait(16); }
    $("#dMePow").innerHTML = `<b class="big">${fmt(s.power)}</b> <small>${fmt(s.CUR)} × ${s.VOLT}</small>`;
    S.power();
  }
  function pop(layer, [x, y], text, cls = "") { const d = document.createElement("div"); d.className = `pop ${cls}`; d.style.left = x + "px"; d.style.top = y + "px"; d.innerHTML = text; layer.append(d); setTimeout(() => d.remove(), 1100); }

  // taps
  return new Promise((resolve) => {
    const finish = async (res) => {
      busy = true;
      document.body.classList.remove("fighting");
      host.hidden = true; host.innerHTML = "";
      resolve(res);
    };
    host.addEventListener("click", async (e) => {
      const t = e.target.closest("button, .cd, .mchip");
      if (!t || busy) return;
      if (t.id === "dGo") {
        if (f.st === "botspun") return myTurn();
        if (f.st === "spun") return lockIn();
      }
      if (t.id === "dFlee") {
        const ok = await ui.confirm("Unplug and walk away? It costs 3 Body, and the robot's back to full next time.", "Unplug", "Stay");
        if (ok) { E.flee(run); ui.save(); return finish("fled"); }
        return;
      }
      if (t.dataset.h != null) { E.toggleHold(run, +t.dataset.h); S.hold(); drawCtrls(); drawMe(E.preview(run).mg); go(); return; }
      if (t.dataset.n != null) { if (E.nudge(run, +t.dataset.n, +t.dataset.d)) { S.nudge(); drawAll(); } return; }
      if (t.classList.contains("mchip")) { const m = run.machine.mods[+t.dataset.i]; ui.toast(`<b>${E.modDef(m).name || m.name}</b>: ${E.modText(m)}`, 3200); return; }
      if (t.classList.contains("it")) {
        const i = +t.dataset.i, id = run.items[i], it = ITEMS[id];
        if (!E.itemUsable(run, i)) { ui.toast(`${it.name}: ${it.text}${it.when === "spun" ? " (after you spin)" : it.when === "out" ? " (not in a fight)" : ""}`, 2600); return; }
        if (it.pick === "cell") { pickCell = i; ui.toast(`${it.name}: tap a card in your window.`); return; }
        if (it.pick === "card") { const u = await ui.pickCard(`${it.name}: which card?`); if (u == null) return; E.useItem(run, i, u); }
        else E.useItem(run, i);
        S.buy(); ui.toast(`${it.name}: ${it.text}`); ui.save(); drawAll(); return;
      }
      if (t.classList.contains("cd") && t.closest("#dMe") && !t.closest(".peek")) {
        const uid = +t.dataset.uid;
        if (pickCell != null) {
          const col = +t.closest(".col").dataset.c, row = [...t.closest(".col").querySelectorAll(":scope > .cd")].indexOf(t);
          E.useItem(run, pickCell, [col, row]); pickCell = null; S.buy(); ui.save(); drawAll(); return;
        }
        const c = run.cards[uid];
        const canBurn = f.st === "spun" && !f.me.burned[uid];
        const act = await ui.cardSheet(c, canBurn ? [{ id: "burn", label: `Burn it · +${E.has(c, "martyr") ? 3 : 1} charge` }] : []);
        if (act === "burn") { const g = E.burnCard(run, uid); if (g) { S.blow(); ui.toast(`${c.name} burned. +${g} charge.`); drawAll(); } }
      }
    });
    // the fight loop runs off the buttons; these watch for the end
    const watch = setInterval(async () => {
      if (busy) return;
      if (f.st === "won") {
        clearInterval(watch); busy = true;
        say(BOT[rid].win); S.coin();
        await wait(1200);
        finish("won");
      } else if (f.st === "lost") {
        clearInterval(watch); busy = true;
        say(BOT[rid].lose);
        await wait(1400);
        finish("lost");
      }
    }, 120);
    // the start
    (async () => {
      busy = true; drawAll(); drawMe(); drawBot();
      if (!run.story.howto) { await ui.story(HOWTO); run.story.howto = 1; ui.save(); }
      for (const l of BOT[rid].hello) { say(l); await wait(1300); }
      busy = false;
      await botTurn();
    })();
  });
}
