// duel.js — a fight, zoomed in on the Symbiont on your arm. A race: drain the
// unit's Core with your bonds before it chews through your Body. Every pull it
// shows you where it'll bite; you spin, then nudge, hold and re-pull, sacrifice
// and bleed, use your serums; then cash in. The bonds score straight off its
// Core, then the lever goes and the next fuse blows, live or dead, and then it
// bites, and your front row blocks with its Hide.
import * as E from "./engine.js?v=ve2";
import { UNITS, TRICKS, BONDS, SERUMS, ORGANS, FUSE, LINES } from "./data.js?v=ve2";
import { specHTML, specInfo, famHue } from "./specs.js?v=ve2";
import { BOT, BARK } from "./story.js?v=ve2";
import { S, bedStart, bedStop, bedMood, bedHush } from "./sfx.js?v=ve2";
import * as FX from "./fx.js?v=ve2";

const $ = (s, r = document) => r.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// the serums' pictures, in the order art/table_items.py renders them
export const ITEM_ART = ["adrenaline", "coagulant", "dart", "hormone", "mutagen", "tester", "puller", "lead", "sedative"];
export const itemPic = (id) => `<i class="pic" style="--i:${ITEM_ART.indexOf(id)}"></i>`;
const n = (x) => Math.round(x).toLocaleString("en-GB");

// what it slides across the table to you, the first time
const RULES = `<div class="rules"><h4>BEFORE WE START</h4><ol>
  <li>Line up your strands. The bonds hit its <b>Core</b>.</li>
  <li>Then you throw the lever, and the next <b>fuse</b> blows. It showed you how many are <b class="lv">live</b> and how many are <b class="dd">dead</b>. Nobody knows the order.</li>
  <li>Cable on <b>IT</b>: a live one <b>doubles</b> what you just did.</li>
  <li>Cable on <b>YOU</b>: a dead one <b>earths</b> you, and nothing it does this pull lands. A live one stops your heart: −${FUSE.shock} Body.</li>
  <li>Every time you take the cable and it's dead, that's <b>nerve</b>: the next live one into IT hits another time over. A live one on you, and it's gone.</li>
  <li>Then it bites where it said it would. Whatever's left when it goes down, you can throw at its chest.</li></ol></div>`;
export function runDuel(run, uid, ui, resume = false) {
  return new Promise((resolve) => {
    const def = UNITS[uid];
    const f = resume ? E.relink(run) : E.startFight(run, uid);
    // a trick's words, with this unit's own numbers in them
    const trickText = (k) => TRICKS[k].text.replace("{P}", n(E.platingOf(f))).replace("1% of its Core", n(E.leechOf(f)) + " Core");
    const bark = (i) => { const b = BARK[f.phase ? "" : uid]; return b ? ` <span class="unit">${def.name}: ${b[i]}</span>` : ""; };
    const root = $("#duel");
    document.body.classList.add("fighting");
    root.hidden = false;
    let anim = false, mode = null, ended = false, shownCore = f.core;
    root.innerHTML = `
      <div class="d-bot">
        <div class="d-head"><b>${def.name}</b><span>${def.title}</span><em class="d-pulls" id="dPulls"></em></div>
        <div class="bar core"><i id="dCore"></i><span id="dCoreT"></span></div>
        <div class="d-trick" id="dTrick">${f.known ? `<span class="known">KNOWN −10% CORE</span> ` : ""}${def.trick ? `<b>${TRICKS[def.trick].name}.</b> ${trickText(def.trick)}` : "No tricks. It just bites."}</div>
      </div>
      <div class="d-say" id="dSay"></div>
      <div class="d-clash" id="dClash"></div>
      <div class="d-deck">
        <div class="d-left">
          <div class="d-items" id="dItems"></div>
          <div class="d-row"><div class="charge" id="dCharge"></div><div class="d-organs" id="dOrg"></div></div>
          <div class="d-vitals"><canvas id="dEcg" width="260" height="44"></canvas><div class="bar body"><i id="dBody"></i><span id="dBodyT"></span></div></div>
        </div>
        <div class="d-me">
          <div class="d-read" id="dRead"></div>
          <div class="d-fangs" id="dFangs"></div>
          <div class="d-gridwrap me" id="dWrap"><div class="d-grid me" id="dMe"></div><svg class="d-lines" id="dLines"></svg><div class="d-pops" id="dPops"></div></div>
          <div class="d-ctrls" id="dCtrls"></div>
        </div>
        <div class="d-right">
          <div class="d-rack"><small>IN THE BREAKER</small><div class="d-pips" id="dRack"></div></div>
          <div class="d-clamp" id="dClamp"><small>CLAMP THE CABLE TO</small><div><button data-clamp="it">IT</button><button data-clamp="me">YOU</button></div></div>
          <div class="d-btns">
            <button class="btn ghost" id="dFlee">Unplug</button>
            <button class="btn ghost" id="dBleed">Bleed</button>
            <button class="btn" id="dRe">Re-pull</button>
            <button class="btn" id="dAgain" hidden></button>
            <button class="btn primary" id="dGo">Pull</button>
          </div>
        </div>
      </div>`;
    const el = { me: $("#dMe"), wrap: $("#dWrap"), lines: $("#dLines"), pops: $("#dPops"), read: $("#dRead"), fangs: $("#dFangs"), clash: $("#dClash"), say: $("#dSay"), ctrls: $("#dCtrls"), charge: $("#dCharge"), org: $("#dOrg"), items: $("#dItems"), go: $("#dGo"), re: $("#dRe"), bleed: $("#dBleed"), flee: $("#dFlee"), rack: $("#dRack"), clamp: $("#dClamp") };
    const ST = ui.stage; let rackLive = 0, rackDead = 0, blown = []; // what it showed you, and what's gone since
    const say = (t, cls = "") => { el.say.innerHTML = t; el.say.className = `d-say ${cls}`; };

    // ---- drawing ----
    function bars(core = shownCore) {
      $("#dCore").style.width = `${Math.max(0, core) / f.coreMax * 100}%`; $("#dCoreT").textContent = `CORE ${n(Math.max(0, core))} / ${n(f.coreMax)}`;
      $("#dBody").style.width = `${Math.max(0, run.body) / run.bodyMax * 100}%`; $("#dBodyT").textContent = `BODY ${Math.max(0, run.body)} / ${run.bodyMax}`;
      const low = run.body * 3 < run.bodyMax; $("#dBody").classList.toggle("low", low); document.body.classList.toggle("dying", low); if (ST?.stage) ST.stage.low = low; bedMood(low, E.overtime(f));
      const over = E.overtime(f), live = f.st === "aim" || f.st === "spun";
      $("#dPulls").innerHTML = over ? `<span class="ot">OVERTIME ${over}</span>` : Array.from({ length: f.pulls }, (_, i) => `<i class="${i < f.pull - (live ? 1 : 0) ? "used" : live && i === f.pull - 1 ? "now" : ""}"></i>`).join("");
    }
    function gridHTML(side, g, opts = {}) {
      const win = E.windowOf(side), isLit = (st) => st.some((u) => side.specs[u] && E.has(side.specs[u], "biolum")), anyLit = side.strands.some(isLit);
      return side.strands.map((strand, c) => {
        const lit = isLit(strand);
        const at = (d) => strand[(((side.off[c] + d) % strand.length) + strand.length) % strand.length];
        const cells = [0, 1, 2].map((r) => {
          const u = win[c][r], s = side.specs[u], e = g?.[c]?.[r];
          const cls = [`r${r}`, opts.bond?.has(`${c},${r}`) ? "bond" : "", opts.harv && opts.harv[0] === c && opts.harv[1] === r ? "harv" : ""].join(" ");
          return specHTML(s, { cls, pulse: e ? e.pulse : undefined, mini: opts.mini });
        }).join("");
        const peek = (d) => (lit && opts.peek ? `<div class="peek">${specHTML(side.specs[at(d)], { mini: true })}</div>` : anyLit && opts.peek ? `<div class="peek none"></div>` : "");
        const held = side.held?.[c] ? "held" : "";
        const clamp = opts.clamp === c ? "clamp" : opts.frost === c ? "frost" : "";
        return `<div class="col ${held} ${clamp}" data-c="${c}">${peek(-1)}${cells}${peek(3)}</div>`;
      }).join("");
    }
    // the unit's teeth over each of your lanes: how hard, and what your front row makes of it
    function fangs(p = null) {
      el.fangs.style.setProperty("--n", f.me.strands.length);
      const hits = p?.bites.hits || [];
      el.fangs.innerHTML = f.me.strands.map((_, c) => {
        const it = f.intent.find((x) => x.c === c);
        const into = hits.filter((h) => h.t === c);
        if (E.trickNow(f) === "dark" && !p?.final) return `<div class="fang dark">?</div>`;
        if (!it && !into.length) return `<div class="fang none"></div>`;
        if (f.darted) return `<div class="fang off">${it ? `\uE005${it.bite}` : ""}<small>darted</small></div>`;
        let note = "";
        if (p) {
          const h = into[0];
          if (!h) note = `<small>→ lure</small>`;
          else if (h.why.includes("ink")) note = `<small class="ok">ink: 0</small>`;
          else if (h.why.includes("carapace") || h.why.includes("molt")) note = `<small class="ok">shrugged</small>`;
          else if (h.why.includes("open") || h.why.includes("gone")) note = `<small class="bad">open −${into.reduce((a, x) => a + x.thru, 0)}</small>`;
          else { const thru = into.reduce((a, x) => a + x.thru, 0); note = thru ? `<small class="bad">\uE006${h.block} −${thru}</small>` : `<small class="ok">\uE006${h.block} blocked</small>`; }
        }
        const bite = into.length ? into.reduce((a, x) => a + x.bite, 0) : it.bite;
        return `<div class="fang ${p && into.length && into.every((x) => !x.thru) ? "held" : ""}">\uE005${bite}${note}</div>`;
      }).join("");
    }
    function draw(p = null, final = false) {
      const bond = new Set();
      if (p) for (const st of p.me.steps) st.rows.forEach((r, c) => bond.add(`${c},${r}`));
      el.me.innerHTML = f.st === "aim" || f.st === "ready" ? gridHTML(f.me, null, { peek: false }) : gridHTML(f.me, p?.mg, { final, bond, harv: p?.harvest, clamp: f.clamp, frost: f.frost, peek: true });
      el.me.style.setProperty("--n", f.me.strands.length);
      fangs(f.st === "spun" ? p : null);
      if (p && !final) {
        const rows = p.me.steps.map((s) => `<div class="bnd k-${s.kind}"><b>${BONDS[s.kind].name} ×${s.len}</b><i class="mth"><span class="pl">${n(s.pulse)}</span>×<span class="sr">${s.surge}</span>=</i><span class="ot">${n(s.out)}</span></div>`).join("");
        const cut = [p.mirrored ? `mirror −${n(p.mirrored)}` : "", p.levy ? `levy −${n(p.levy)}` : "", p.plated ? `plating −${n(p.plated)}` : "", p.firewall ? `firewall −${n(p.firewall)}` : "", p.leech ? `leeches ${n(p.leech)} back` : ""].filter(Boolean).join(", ");
        const dark = E.trickNow(f) === "dark", q = f.known1, odds = E.oddsLive(f), nn = f.fuses.length;
        const plate = (live) => { const x = E.preview(run, live), left = f.core - x.toBot, sure = q === live || odds === (live ? 1 : 0), no = odds === (live ? 0 : 1);
          const you = dark && !x.earthed ? `YOU ?${x.shock ? ` −${x.shock}` : ""}` : x.toMe ? `YOU −${x.toMe}${x.shock ? " ⚡" : ""}` : x.earthed ? "EARTHED" : "BLOCKED";
          return `<div class="way ${live ? "live" : "dead"} ${no ? "no" : ""} ${sure ? "sure" : ""}"><small>${live ? "LIVE" : "DEAD"} <em>${sure ? "next" : no ? "no" : `${live ? E.liveLeft(f) : E.deadLeft(f)}/${nn}`}</em></small><b>${left <= 0 ? "KILLS IT" : `−${n(x.toBot)}`}</b><span class="${x.toMe || (dark && !x.earthed) ? "bad" : "good"}">${you}</span></div>`; };
        const flat = E.preview(run, false), early = f.core - flat.bondHit <= 0;
        el.read.innerHTML = `<div class="bnds ${p.me.steps.length > 2 ? "many" : ""}">${rows || `<div class="bnd none">No bonds: scrap ${n(p.raw)}</div>`}${cut ? `<div class="bnd none">${cut}</div>` : ""}</div>${early ? `<div class="ways"><div class="way sure kill"><small>YOUR BONDS ALONE</small><b>KILLS IT</b><span class="good">NO FUSE</span></div></div>` : !nn ? `<div class="ways"><div class="way sure dead"><small>THIS PULL</small><b>−${n(flat.toBot)}</b><span class="${flat.toMe ? "bad" : "good"}">${dark ? "YOU ?" : flat.toMe ? `YOU −${flat.toMe}` : "BLOCKED"}</span></div></div>` : `<div class="ways">${plate(true)}${plate(false)}</div>`}`;
      } else if (f.st === "aim") {
        const total = f.intent.reduce((a, x) => a + x.bite, 0);
        if (E.trickNow(f) === "dark") el.read.innerHTML = `<div class="tot">It'll bite somewhere. Thick shells in front.</div>`;
        else el.read.innerHTML = `<div class="tot">${f.intent.length ? `Bites <b>${f.intent.length === 1 ? `lane ${f.intent[0].c + 1}` : `lanes ${f.intent.map((x) => x.c + 1).join(" & ")}`}</b> for <b class="bad">${total}</b>. Your front row blocks.` : "It's not biting this pull."}</div>`;
      } else if (!p) el.read.innerHTML = "";
      el.lines.innerHTML = "";
      if (p && !final && f.lesson && f.pull < 3) guide();
      controls();
      bars();
    }
    // the first fight: the five lines that score, drawn across the strands
    function guide() {
      const w = el.wrap.getBoundingClientRect(); el.lines.setAttribute("viewBox", `0 0 ${w.width} ${w.height}`);
      el.lines.innerHTML = LINES.map((L) => `<polyline class="guide" points="${f.me.strands.map((_, c) => centre(c, L.rows[c])).filter(Boolean).map((q) => q.join(",")).join(" ")}"/>`).join("");
    }
    function controls() {
      root.classList.toggle("lesson1", !!f.lesson && f.pull < 2); root.classList.toggle("lesson2", !!f.lesson && f.pull === 2);
      const spun = f.st === "spun" && !anim && !ended;
      el.ctrls.style.setProperty("--n", f.me.strands.length);
      el.ctrls.innerHTML = f.me.strands.map((_, c) => {
        const clamp = f.clamp === c || f.frost === c;
        return `<div class="cc"><button data-nudge="${c}" data-d="-1" ${spun && E.canNudge(run, c) ? "" : "disabled"} aria-label="Nudge strand ${c + 1} up">▲</button><button class="hold ${f.me.held[c] ? "on" : ""}" data-hold="${c}" ${spun && !clamp ? "" : "disabled"}>${f.frost === c ? "\uE007" : clamp ? "\uE008" : f.me.held[c] ? "Held" : "Hold"}</button><button data-nudge="${c}" data-d="1" ${spun && E.canNudge(run, c) ? "" : "disabled"} aria-label="Nudge strand ${c + 1} down">▼</button></div>`;
      }).join("");
      const cap = E.capNow(run);
      el.charge.innerHTML = `<span>Charge</span>${Array.from({ length: Math.max(cap, f.charge) }, (_, i) => `<i class="${i < f.charge ? "on" : ""}"></i>`).join("")}`;
      el.org.innerHTML = run.machine.organs.map((o) => `<span class="mchip" title="${ORGANS[o.id].text(o.l, o)}">${ORGANS[o.id].name}${o.l > 1 ? " " + "I".repeat(o.l) : ""}${o.id === "gut" && o.n ? ` +${o.n}` : ""}</span>`).join("");
      el.items.innerHTML = run.serums.map((id, i) => `<button class="it ${mode?.i === i || mode?.arm === i ? "on" : ""} ${E.serumUsable(run, i) && !anim && !ended ? "" : "cant"}" data-it="${i}">${itemPic(id)}<small>${SERUMS[id].name}</small></button>`).join("") || `<p class="none">Nothing on the table.</p>`;
      rack();
      el.clamp.classList.toggle("off", !(spun || f.st === "aim") || anim || ended);
      el.clamp.querySelectorAll("button").forEach((b) => { b.classList.toggle("on", f.at === b.dataset.clamp); b.disabled = anim || ended || !f.fuses.length || !(f.st === "aim" || f.st === "spun"); });
      el.re.disabled = !(spun && E.canRespin(run));
      el.bleed.disabled = !(spun && E.canBleed(run));
      el.bleed.innerHTML = "Bleed<small>−2 Body, +1\uE002</small>"; el.re.innerHTML = "Re-pull<small>2\uE002</small>"; el.flee.innerHTML = "Unplug<small>−4 Body</small>";
      el.flee.disabled = anim || ended;
      if (!ended) {
        el.go.disabled = anim || !(f.st === "aim" || f.st === "spun" || f.st === "scored");
        el.go.textContent = f.st === "aim" ? "Pull" : f.st === "spun" ? "Throw it" : f.st === "scored" ? "Next pull" : "…";
      }
    }
    // what's left in the breaker: it told you what went in, and you've seen what came out
    function rack() {
      const left = f.fuses.length, L = E.liveLeft(f), D = left - L; if (anim && f.loaded && !rackLive && !rackDead) return;
      const pip = (k, gone) => `<i class="${k} ${gone ? "gone" : ""}"></i>`;
      el.rack.innerHTML = Array.from({ length: rackLive }, (_, i) => pip("live", i >= L)).join("") + Array.from({ length: rackDead }, (_, i) => pip("dead", i >= D)).join("") + (f.known1 != null ? `<b class="${f.known1 ? "live" : "dead"}">NEXT: ${f.known1 ? "LIVE" : "DEAD"}</b>` : "") + (f.nerve ? `<b class="nerve" title="Nerve">NERVE ×${E.joltOf(f)}</b>` : "");
    }
    async function loadRack() {
      const { live: L, dead: D } = f.loaded; rackLive = rackDead = 0; el.rack.innerHTML = "";
      document.body.classList.add("laying"); ST.look("table"); await wait(420);
      say(`${def.name} lays out <b class="lv">${L} live</b>, <b class="dd">${D} dead</b>.`, "unit");
      await ST.layRack(L, D, (live) => { S.fuse(live); if (live) rackLive++; else rackDead++; el.rack.innerHTML += `<i class="${live ? "live" : "dead"}"></i>`; });
      await wait(900); say("And loads them where you can't see the order.", "unit"); await ST.feedRack(() => S.load()); await wait(250); document.body.classList.remove("laying"); ST.look("unit");
    }
    const live = () => { const p = E.preview(run); draw(p); return p; };

    // ---- spinning ----
    async function spinAnim(side, grid, cols) {
      const spinCols = [...grid.querySelectorAll(".col")];
      const pool = side.strands.flat();
      if (FX.on) {
        const fill = (i) => Array.from({ length: 12 + i * 4 }, () => specHTML(side.specs[pool[(Math.random() * pool.length) | 0]], { mini: true }));
        await Promise.all(spinCols.map((col, i) => (cols[i] ? FX.reel(col, fill(i), i, () => S.tick(), (k) => S.stop(k)) : null)));
        return;
      }
      const t0 = performance.now();
      spinCols.forEach((c, i) => { if (cols[i]) c.classList.add("spin"); });
      await new Promise((res) => {
        const tick = () => {
          const t = performance.now() - t0;
          let busy = false;
          spinCols.forEach((col, i) => {
            if (!cols[i]) return;
            if (t < 380 + i * 170) { busy = true; col.querySelectorAll(".sp").forEach((x) => { const s = side.specs[pool[(Math.random() * pool.length) | 0]]; x.outerHTML = specHTML(s, { mini: true, cls: x.className.replace(/^sp\s*/, "") }); }); }
            else if (col.classList.contains("spin")) { col.classList.remove("spin"); S.stop(i); }
          });
          if (busy) { S.tick(); setTimeout(tick, 60); } else res();
        };
        tick();
      });
    }
    async function aim() {
      anim = true; controls();
      E.beginPull(run); ST.clampStage("it"); bars();
      if (f.loaded && !run.story.fuses) { run.story.fuses = 1; ui.save?.(); await ui.info(RULES); }
      if (f.loaded) await loadRack(); else document.body.classList.remove("laying");
      ui.setChest?.(uid, E.windowOf(f.bot).map((col) => col.map((u) => famHue(f.bot.specs[u].fams[0]))));
      anim = false;
      if (f.phase || def.trick === "cycle" || def.trick === "mirror") { const D = E.defOf(f), t = E.trickNow(f); const tr = $("#dTrick"); if (tr) { tr.innerHTML = `${f.known ? `<span class="known">KNOWN −10% CORE</span> ` : ""}${D.trick === "mirror" ? (t ? `<b>Mirror: immune to ${BONDS[f.immune].name} this pull.</b> Hit it with something else.` : `<b>Mirror.</b> ${TRICKS.mirror.text}`) : `<b>${D.trick === "cycle" ? (D.phase2 || f.phase ? "Surge" : TRICKS.cycle.name) + ": " : ""}${t ? TRICKS[t].name : "asleep"}.</b> ${t ? trickText(t) : ""}`}`; FX.kick(tr); } }
      if (f.regrew) { bars(); FX.hit($("#dCore").parentElement, "#7affc8"); }
      const over = E.overtime(f);
      if (over === 1) say(`OVERTIME. ${def.name} is done waiting: more teeth, every pull.`, "bad");
      else if (f.clamp != null) say(`${def.name} clamps strand ${f.clamp + 1}.`, "warn");
      else if (f.frost != null) say(`${def.name} freezes strand ${f.frost + 1}: it won't spin. You can still nudge it.`, "warn");
      else if (f.regrew) say(`${def.name} grows back: <b>+${n(f.regrew)}</b> Core.`, "warn");
      else if (f.staticked) say(`${E.defOf(f).name} drains <b>${f.staticked}</b> Charge.`, "warn");
      else if (E.trickNow(f) === "dark") say(`The lights go out. You can't see where ${E.defOf(f).name} will bite.`, "warn");
      else if (f.lesson && f.pull === 1) say("Three strands of living things, turning. Three rows across them. <b class=\"lv\">Pull.</b>");
      else if (f.lesson && f.pull === 2) say(`It'll bite where the \uE005 is. Your middle row's the front: its second number blocks. <b class="lv">Pull.</b>`);
      else say(`Pull ${f.pull}${f.pull <= f.pulls ? ` of ${f.pulls}` : ""}. Watch where it means to bite.`);
      draw(); ui.save?.();
    }
    async function mySpin() {
      anim = true; controls();
      E.spin(run);
      el.me.innerHTML = gridHTML(f.me, null, { peek: false });
      S.lever();
      await spinAnim(f.me, el.me, f.me.strands.map((_, c) => c !== f.frost));
      anim = false;
      if (f.shoved != null) { say(`${def.name} shoves strand ${f.shoved + 1} a step.`, "warn"); ui.shake?.(0.03); }
      else if (f.lesson && f.pull === 1) say("Same species, same family, or shells rising or falling along a line: that's a <b class=\"lv\">bond</b>, and it comes off its Core.");
      else if (f.lesson && f.pull === 2) say("<b class=\"lv\">▲ ▼</b> nudge a strand for 1 Charge: to make a line, or to put a thick shell under its teeth.");
      else say("Line them up. Then choose who's on the cable, and throw it.");
      live(); ui.save?.();
    }
    async function respinAnim() {
      const keep = f.me.held.map((h, c) => h || c === f.clamp || c === f.frost);
      if (!E.respin(run)) return;
      anim = true; controls(); S.lever();
      el.me.innerHTML = gridHTML(f.me, null, { peek: false });
      await spinAnim(f.me, el.me, keep.map((k) => !k));
      anim = false; live(); ui.save?.();
    }

    // ---- cashing in: the bonds score off its Core, then it bites ----
    function centre(c, r) {
      const col = el.me.querySelectorAll(".col")[c]; if (!col) return null;
      const cell = col.querySelectorAll(":scope > .sp")[r]; if (!cell) return null;
      const a = cell.getBoundingClientRect(), b = el.wrap.getBoundingClientRect();
      return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2];
    }
    function pop(xy, html, cls = "") { if (!xy) return; const d = document.createElement("div"); d.className = `pop ${cls}`; d.style.left = xy[0] + "px"; d.style.top = xy[1] + "px"; d.innerHTML = html; el.pops.append(d); setTimeout(() => d.remove(), 1400); }
    async function countUp(from, to, ms, paint) {
      const t0 = performance.now();
      await new Promise((res) => { const step = () => { const k = Math.min(1, (performance.now() - t0) / ms); paint(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); else res(); }; step(); });
    }
    async function cashIn() {
      anim = true; mode = null; controls();
      const coreBefore = f.core;
      const p = E.lock(run); const base = p.bondHit / p.surge;
      draw(p, true); el.read.innerHTML = ""; fangs(null);
      const coreBar = $("#dCore").parentElement, bodyBar = $("#dBody").parentElement;
      const cellEl = (c, r) => el.me.querySelectorAll(".col")[c]?.querySelectorAll(":scope > .sp")[r];
      const abs = (c, r) => { const x = cellEl(c, r); return x ? FX.centreOf(x) : null; };
      // the bonds, one at a time: the line draws, the specimens throb, the
      // sparks fly up into the Core and it drains as they land
      const w = el.wrap.getBoundingClientRect();
      el.lines.setAttribute("viewBox", `0 0 ${w.width} ${w.height}`);
      let shown = 0, core = coreBefore;
      const scale = p.raw ? base / p.raw : 0;
      const total = (v) => { const t = el.read.querySelector(".tot b"); if (t) t.textContent = n(v); else el.read.innerHTML = `<div class="tot big"><b>${n(v)}</b></div>`; };
      const drain = (by, ms = 420) => { const from = core; core -= by; return FX.count(from, core, ms, (v) => { shownCore = v; bars(v); }); };
      for (const [i, st] of p.me.steps.entries()) {
        const pts = st.rows.map((r, c) => centre(c, r)).filter(Boolean);
        el.lines.insertAdjacentHTML("beforeend", `<polyline class="k-${st.kind}" points="${pts.map((q) => q.join(",")).join(" ")}"/>`);
        S.line(i);
        FX.throb(st.rows.map((r, c) => cellEl(c, r)).filter(Boolean));
        pop(pts[0], `${BONDS[st.kind].name} ×${st.len}`, "tag");
        await wait(200);
        pop(pts[Math.floor(pts.length / 2)], `<span class="pl">${n(st.pulse)}</span> × <span class="sr">${st.surge}</span>`);
        if (st.cut) { await wait(160); pop(pts[pts.length - 1], `${st.why === "mirror" ? "mirrored" : "plating"} −${n(st.cut)}`, "block"); }
        S.mult();
        const midCell = abs(Math.floor(st.rows.length / 2), st.rows[Math.floor(st.rows.length / 2)]);
        const col = getComputedStyle(el.lines.lastElementChild).stroke || "#ffc94a";
        const counting = FX.count(shown, shown + st.out, 380, total).then(() => FX.kick(el.read.querySelector(".tot b")));
        await FX.fly(midCell, coreBar, Math.min(14, 3 + Math.round(st.out / 60)), col, () => { FX.hit(coreBar, col); S.coin(); });
        await Promise.all([counting, drain(st.out * scale)]);
        shown += st.out;
      }
      if (!p.me.steps.length) { total(p.raw); S.zero(); if (p.raw) await drain(p.raw * scale); await wait(300); }
      if (p.firewall) { say(`Firewall: ${n(p.firewall)} soaked up.`, "warn"); await wait(400); }
      if (p.levy) { say(`Levy: it skims <b>${n(p.levy)}</b> off the top.`, "warn"); await wait(400); }
      // then the lever. Nobody knows, not even it
      if (!p.early && !p.nofuse) {
        say(p.onMe ? "The cable's on you." : `The cable's on ${def.name}.`, "warn"); document.body.classList.add("hush"); bedHush(true); ST.look("lever");
        await ST.throwLever(p.live, p.onMe, { hush: S.hush, live: S.live, dead: S.dud, out: () => { S.out(); document.body.classList.add("out"); ecg.flat = 1; } });
        document.body.classList.remove("hush", "out"); bedHush(false); ST.look("unit"); rack();
        el.clash.innerHTML = `<span class="tag big ${p.live ? "live" : "dead"}">${p.live ? "LIVE" : "DEAD"}</span>`; FX.stamp(el.clash.querySelector(".tag.big"));
        if (p.surge > 1) { say(`${p.spent ? "All that nerve. " : ""}It takes it, ×${p.surge}.${bark(2)}`, "good"); const c0 = $("#dCore").parentElement; FX.hit(c0, "#ffd9a0"); FX.burst(FX.centreOf(c0), "#ffd9a0", 26, 420); await Promise.all([FX.count(shown || p.raw, p.score, 620, total), drain(p.bondHit - base, 620)]); FX.kick(el.read.querySelector(".tot b"), 1.6); }
        else if (p.shock) { say(`Your heart stops. Then it doesn't.${bark(0)}`, "bad"); bars(shownCore); FX.hit(bodyBar, "#fff"); pop([el.wrap.clientWidth / 2, 20], `−${p.shock}`, "bite"); }
        else if (p.earthed) say(`Earthed: it can't touch you. <b class="lv">Nerve: the next live one hits ×${E.joltOf(f)}.</b>${bark(1)}`, "good");
        else say("Nothing. A dud.", "");
        await wait(p.live || p.onMe ? 1100 : 650); el.clash.innerHTML = "";
      }
      S.power(p.score > 1000);
      if (p.score >= 1000) { ui.shake?.(Math.min(0.08, p.score / 40000)); el.read.querySelector(".tot")?.classList.add("huge"); FX.kick(el.read.querySelector(".tot b"), 1.8); }
      $(".d-bot").classList.add("hit"); setTimeout(() => $(".d-bot")?.classList.remove("hit"), 500);
      await wait(200);
      // then it bites, unless it's already dead
      if (!p.bitten && p.score) say(`${def.name} never got to bite.`, "good");
      for (const h of p.bites.hits) {
        const fang = el.fangs.children[h.c], cell = cellEl(h.t, 1), at = abs(h.t, 1), xy = centre(h.t, 1);
        await FX.chomp(fang, cell, h.thru > 0);
        if (h.thru) { pop(xy, `−${h.thru}`, "bite"); S.lose(); FX.burst(at, "#e8213f", 10 + h.thru * 2); FX.hit(bodyBar, "#e8213f"); }
        else { pop(xy, h.why.includes("ink") ? "ink" : h.why.includes("carapace") || h.why.includes("molt") ? "shrugged" : `\uE006${h.block}`, "block"); FX.burst(at, h.why.includes("ink") ? "#222" : "#5cf0a0", 6, 160); }
        if (h.back) { pop(xy && [xy[0], xy[1] + 26], `bites back −${h.back}`, "block"); await FX.fly(at, coreBar, 3, "#5cf0a0", () => FX.hit(coreBar, "#5cf0a0")); await drain(h.back, 250); }
        if (h.why.includes("barbed")) pop(xy && [xy[0], xy[1] - 30], "barbed!", "tag");
        await wait(120);
      }
      for (const g of p.gorged || []) { const xy = centre(g.c, 1); pop(xy, `eaten: ${g.name}`, "bite"); FX.burst(abs(g.c, 1), "#8a2232", 14); await wait(260); }
      if (p.gorged?.length) say(`${E.defOf(f).name} eats ${p.gorged.map((g) => g.name).join(" and ")}. ${p.gorged.length > 1 ? "They're" : "It's"} gone for the rest of the fight.`, "bad");
      if (p.leech) { say(`${def.name} drinks what got through: <b>${n(p.leech)}</b> back.`, "warn"); FX.hit(coreBar, "#c4ff6a"); await wait(250); }
      if (p.woke) {
        await drain(core, 300); core = 0;
        const D = E.defOf(f);
        el.clash.innerHTML = `<span class="tag big bad">IT WAKES</span>`; FX.stamp(el.clash.querySelector(".tag.big")); ui.shake?.(0.1); S.blow();
        $(".d-head b").textContent = D.name; $(".d-head span").textContent = D.title; $("#dTrick").innerHTML = `<b>Surge.</b> A different trick every pull: ${D.cycle.map((k) => TRICKS[k].name.toLowerCase()).join(", ")}.`;
        say((BOT[uid].wake || ["THE CABLES TIGHTEN."]).join(" "), "bad");
        await wait(1400);
        core = f.core; shownCore = f.core; bars(); FX.hit(coreBar, "#ffffff");
        await wait(600); el.clash.innerHTML = "";
      }
      if (core !== f.core) await drain(core - f.core, 250);
      shownCore = f.core;
      if (p.toMe - p.shock > 0) { document.body.classList.add("hurt"); setTimeout(() => document.body.classList.remove("hurt"), 500); ui.shake?.(0.05); }
      const parts = [`<span class="good dmg">−${n(p.toBot)} <small>CORE</small></span>`];
      if (p.toMe) parts.push(`<span class="bad dmg">−${p.toMe} <small>BODY</small></span>`);
      if (p.heal) parts.push(`<span class="good dmg">+${p.heal} <small>BODY</small></span>`);
      el.clash.innerHTML = parts.join(" ");
      FX.kick(el.clash, 1.4);
      bars();
      anim = false;
      ui.save?.();
      if (f.st === "won") return finish("won");
      if (f.st === "lost") return finish("lost");
      const left = f.pulls - f.pull;
      say(left > 0 ? `${n(f.core)} to go. ${left} pull${left > 1 ? "s" : ""} before overtime.` : `${n(f.core)} to go. Overtime from here: it bites harder every pull.`, left > 0 ? "" : "warn");
      controls();
    }
    function finish(res) {
      ended = true; controls(); el.fangs.innerHTML = ""; bedStop();
      const lines = BOT[uid];
      if (res === "won") {
        say(lines.win, "good"); S.blow();
        const over = Math.max(0, -f.core), spare = f.pulls - f.pull;
        const extra = [over * 10 >= f.coreMax ? `overkill ${n(over)}` : "", spare >= 1 ? `${spare} pull${spare > 1 ? "s" : ""} to spare` : ""].filter(Boolean).join(" · ");
        el.clash.innerHTML = `<span class="tag big">UNIT DOWN</span>`; el.read.innerHTML = `<div class="tot"><b class="good">${extra || "clean kill"}</b></div>`;
      } else { say(lines.lose, "bad"); el.clash.innerHTML = `<span class="tag big bad">FLATLINE</span>`; }
      el.go.disabled = false; el.go.textContent = res === "won" ? "Take what's in it" : "…"; if (res === "lost") { ecg.flat = 99; S.out(); if (ST?.stage) ST.stage.want = 0.08; }
      el.go.dataset.end = res;
      if (res === "won" && E.canEncore(run)) { const L = E.liveLeft(f), N = f.fuses.length, a = $("#dAgain"); $(".d-btns").classList.add("again"); a.hidden = false; a.innerHTML = `Throw it again<small><b class="lv">live ${L}/${N}</b>: take two · <b class="dd">dead ${N - L}/${N}</b>: it locks</small>`; el.go.textContent = "Take one"; say(`${N === 1 ? "There's a fuse" : `There are ${N} fuses`} left in there. The cable's still on its chest.`, "warn"); rack(); }
      FX.stamp(el.clash.querySelector(".tag.big"));
      if (res === "won") { FX.burst(FX.centreOf($("#dCore").parentElement), "#ffc94a", 40, 420); ui.shake?.(0.08); }
      if (res === "lost") setTimeout(() => close(res), 1800);
    }
    let closed = false;
    function close(res) {
      if (closed) return; closed = true;
      root.hidden = true; root.innerHTML = ""; root.onclick = null;
      document.body.classList.remove("fighting", "dying", "hush", "out", "laying"); ecg.stop = true; bedStop();
      resolve(res);
    }

    // ---- input ----
    root.onclick = async (e) => {
      const b = e.target.closest("button");
      if (b?.id === "dGo" && b.dataset.end) return close(b.dataset.end);
      if (b?.id === "dAgain" && !anim) {
        anim = true; b.hidden = true; el.go.disabled = true; $(".d-btns").classList.remove("again"); el.clash.innerHTML = ""; el.read.innerHTML = ""; ST.clampStage("it");
        const live = E.encore(run); ui.save?.(); say("One more.", "warn"); document.body.classList.add("hush"); ST.look("lever");
        await ST.throwLever(live, false, { hush: S.hush, live: S.live, dead: S.dud });
        document.body.classList.remove("hush"); ST.look("unit"); rack();
        el.clash.innerHTML = `<span class="tag big ${live ? "live" : "dead"}">${live ? "LIVE" : "DEAD"}</span>`; FX.stamp(el.clash.querySelector(".tag.big"));
        say(live ? "The chest blows open. Take two." : "Nothing. Then a clunk, as the chest locks.", live ? "good" : "bad"); if (live) S.power(true); else S.bad();
        el.go.textContent = live ? "Take two" : "Get up"; el.go.disabled = false; anim = false; return;
      }
      if (anim || ended) return;
      const cell = e.target.closest(".sp");
      if (b?.id === "dGo") {
        S.click();
        if (f.st === "aim") return mySpin();
        if (f.st === "spun") return cashIn();
        if (f.st === "scored") { E.nextRound(run); el.clash.innerHTML = ""; return aim(); }
        return;
      }
      if (b?.dataset.clamp) { if (f.at !== b.dataset.clamp && E.clampTo(run, b.dataset.clamp)) { S.clamp(); ST.clampStage(f.at); say(f.at === "me" ? `On you. <b class="dd">Dead</b>: nothing it does lands. <b class="lv">Live</b>: −${f.lead ? FUSE.shock * 2 : FUSE.shock} Body.` : `On it. <b class="lv">Live</b>: your bonds hit ×${E.joltOf(f)}. <b class="dd">Dead</b>: nothing extra.`); if (f.st === "spun") live(); else controls(); ui.save?.(); } return; }
      if (b?.id === "dRe") { S.click(); return respinAnim(); }
      if (b?.id === "dBleed") { if (E.bleed(run)) { S.lose(); document.body.classList.add("hurt"); setTimeout(() => document.body.classList.remove("hurt"), 400); live(); ui.save?.(); } return; }
      if (b?.id === "dFlee") { if (await ui.confirm(`Unplug from ${def.name}? It costs you 4 Body, and it's back to full next time.`, "Unplug", "Stay")) { E.flee(run); close("fled"); } return; }
      if (b?.dataset.nudge != null) { if (E.nudge(run, +b.dataset.nudge, +b.dataset.d)) { S.nudge(); live(); ui.save?.(); FX.slide(el.me.querySelectorAll(".col")[+b.dataset.nudge], +b.dataset.d); } return; }
      if (b?.dataset.hold != null) { if (E.toggleHold(run, +b.dataset.hold)) { S.hold(); live(); } return; }
      if (b?.dataset.it != null) {
        const i = +b.dataset.it, id = run.serums[i], it = SERUMS[id];
        if (!E.serumUsable(run, i)) { say(`<b>${it.name}.</b> ${it.text}`); return; }
        if (mode?.arm !== i && mode?.i !== i) { mode = { arm: i }; S.click(); say(`<b>${it.name}.</b> ${it.text} <b class="lv">Tap again to use it.</b>`); controls(); return; }
        if (mode?.arm === i) mode = null;
        if (id === "tester") { E.useSerum(run, i); S.level(); say(`The needle ${f.known1 ? `jumps. The next one's <b class="lv">live</b>` : `doesn't move. The next one's <b class="dd">dead</b>`}.`, "warn"); live(); ui.save?.(); return; }
        if (id === "puller") { const r = E.useSerum(run, i); S.fuse(r.fuse); anim = true; controls(); say(`You pull one. It was <b class="${r.fuse ? "lv" : "dd"}">${r.fuse ? "live" : "dead"}</b>.`, "warn"); await ST.spitFuse(r.fuse, false); anim = false; live(); ui.save?.(); return; }
        if (mode?.i === i) { mode = null; say(""); controls(); return; }
        if (it.pick === "mine" || it.pick === "any") { mode = { i, pick: "mine" }; say(`${it.name}: tap one of your specimens.`, "warn"); controls(); return; }
        if (E.useSerum(run, i)) { S.buy(); say(`${it.name}. ${it.text}`); if (f.st === "spun") live(); else draw(); ui.save?.(); }
        return;
      }
      if (!cell) return;
      const uidC = +cell.dataset.uid;
      if (mode?.pick === "mine" && !cell.closest(".peek")) { const nm = SERUMS[run.serums[mode.i]].name; const r = E.useSerum(run, mode.i, uidC); if (r) { S.level(); say(r.name ? `${nm}: ${r.name}.` : `${nm}: done.`); } else S.bad(); mode = null; ui.save?.(); return f.st === "spun" ? live() : draw(); }
      if (cell.closest(".peek")) return;
      const s = run.specs[uidC]; if (!s) return;
      if (f.st !== "spun") { await ui.info(specInfo(s)); return; }
      const can = E.canSacrifice(run, uidC);
      const a = await ui.info(specInfo(s), [{ id: "sac", label: "Sacrifice it · +2\uE002", off: !can }]);
      if (a === "sac" && E.sacrifice(run, uidC)) { S.lose(); say(`You let the Symbiont have the ${s.name}. It grows back after the fight.`); live(); ui.save?.(); }
      else if (a === "sac") { S.bad(); say("That strand can't lose another specimen this fight."); }
    };

    // ---- your heart, on a screen the size of a matchbox ----
    const ecg = { t: 0, x: 0, flat: 0, stop: false, last: performance.now() };
    (function beat(now) {
      if (ecg.stop) return; requestAnimationFrame(beat); const cv = $("#dEcg"); if (!cv || !now) return;
      const g = cv.getContext("2d"), w = cv.width, h = cv.height, dt = Math.min(0.05, (now - ecg.last) / 1000); ecg.last = now; ecg.flat = Math.max(0, ecg.flat - dt);
      const k = Math.max(0, run.body) / run.bodyMax, rate = 0.95 + (1 - k) * 1.35, was = ecg.t % 1; ecg.t += dt * rate; if (ecg.t % 1 < was && !ecg.flat && document.body.classList.contains("dying")) S.heart();
      const y = (p) => { if (ecg.flat || run.body <= 0) return 0; const b = (c, s, a) => a * Math.exp(-(((p - c) / s) ** 2)); return b(0.16, 0.03, 0.14) - b(0.245, 0.012, 0.2) + b(0.275, 0.013, 1) - b(0.31, 0.014, 0.36) + b(0.48, 0.045, 0.22); };
      const adv = dt * 90, x0 = ecg.x; ecg.x += adv; g.fillStyle = "rgba(3,9,6,1)"; g.fillRect(x0 % w, 0, adv + 16, h); if ((x0 % w) + adv + 16 > w) g.fillRect(0, 0, 16, h);
      g.strokeStyle = k < 0.34 ? "#ff4a3c" : "#8fe0a4"; g.lineWidth = 2; g.beginPath(); const Y = h * 0.68 - y(ecg.t % 1) * h * 0.55; g.moveTo(x0 % w, ecg.y ?? Y); if (ecg.x % w > x0 % w) g.lineTo(ecg.x % w, Y); g.stroke(); ecg.y = Y;
    })(performance.now());

    // ---- start ----
    (async () => {
      if (resume) { // the page went in the middle of it: the same pull, the same rack
        if (f.fuses.length && f.shown) { rackLive = f.shown.live; rackDead = f.shown.dead; }
        bedStart(); S.lampOn(); ST.clampStage(f.at); ST.look("unit");
        ui.setChest?.(uid, E.windowOf(f.bot).map((col) => col.map((u) => famHue(f.bot.specs[u].fams[0]))));
        if (f.phase) { const D = E.defOf(f); $(".d-head b").textContent = D.name; $(".d-head span").textContent = D.title; }
        if (f.st === "spun") live(); else draw();
        if (f.st === "won" || f.st === "lost") return finish(f.st);
        if (f.st === "ready") return aim();
        return say(`Where were we. ${def.name} hasn't moved.`, "warn");
      }
      draw();
      const hello = typeof BOT[uid].hello === "function" ? BOT[uid].hello(ui.copy || 1) : BOT[uid].hello;
      anim = true; controls(); bedStart(); S.lampOn();
      document.body.classList.add("laying");
      for (const l of f.grudge ? [hello[0], `${def.name} opens its chest. In the first jar: <b class="lv">your ${f.grudge.name}</b>.`] : hello) { say(l, "unit"); await wait(f.grudge ? 1900 : 1400); }
      anim = false;
      await aim();
    })();
  });
}
