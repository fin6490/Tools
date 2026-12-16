// duel.js — a fight, zoomed in on the Symbiont on your arm and the unit's
// machine opposite it. The unit spins first; you spin, then nudge, hold and
// respin, sacrifice and bleed, use your serums; then lock it in. The front row
// fights, the bonds score Pulse × Surge, and whoever's behind bleeds.
import * as E from "./engine.js?v=vc1";
import { UNITS, TRICKS, BONDS, SERUMS, ORGANS } from "./data.js?v=vc1";
import { specHTML, specInfo, famHue } from "./specs.js?v=vc1";
import { BOT } from "./story.js?v=vc1";
import { S } from "./sfx.js?v=vc1";

const $ = (s, r = document) => r.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const n = (x) => Math.round(x).toLocaleString("en-GB");

export function runDuel(run, uid, ui) {
  return new Promise((resolve) => {
    const def = UNITS[uid];
    const f = E.startFight(run, uid);
    const root = $("#duel");
    document.body.classList.add("fighting");
    root.hidden = false;
    let anim = false, mode = null, ended = false;
    root.innerHTML = `
      <div class="d-bot">
        <div class="d-head"><b>${def.name}</b><span>${def.title}</span></div>
        <div class="bar core"><i id="dCore"></i><span id="dCoreT"></span></div>
        <div class="d-trick">${def.trick ? `<b>${TRICKS[def.trick].name}.</b> ${TRICKS[def.trick].text}` : "No tricks. It just spins."}${def.organs.length ? ` <span class="muted">Organs: ${def.organs.map((o) => `${ORGANS[o.id].name} ${"I".repeat(o.l)}`).join(", ")}</span>` : ""}</div>
        <div class="d-gridwrap"><div class="d-grid bot" id="dBot" style="--n:${f.bot.strands.length}"></div></div>
        <div class="d-total" id="dBotT"></div>
      </div>
      <div class="d-say" id="dSay"></div>
      <div class="d-clash" id="dClash"></div>
      <div class="d-me">
        <div class="d-read" id="dRead"></div>
        <div class="d-gridwrap me" id="dWrap"><div class="d-grid me" id="dMe"></div><svg class="d-lines" id="dLines"></svg><div class="d-pops" id="dPops"></div></div>
        <div class="d-ctrls" id="dCtrls"></div>
        <div class="d-row"><div class="charge" id="dCharge"></div><div class="d-organs" id="dOrg"></div></div>
        <div class="d-items" id="dItems"></div>
        <div class="d-btns">
          <button class="btn ghost" id="dFlee">Unplug</button>
          <button class="btn ghost" id="dBleed">Bleed</button>
          <button class="btn" id="dRe">Respin · 2⚡</button>
          <button class="btn primary" id="dGo">Spin</button>
        </div>
        <div class="bar body"><i id="dBody"></i><span id="dBodyT"></span></div>
      </div>`;
    const el = { bot: $("#dBot"), me: $("#dMe"), wrap: $("#dWrap"), lines: $("#dLines"), pops: $("#dPops"), read: $("#dRead"), botT: $("#dBotT"), clash: $("#dClash"), say: $("#dSay"), ctrls: $("#dCtrls"), charge: $("#dCharge"), org: $("#dOrg"), items: $("#dItems"), go: $("#dGo"), re: $("#dRe"), bleed: $("#dBleed"), flee: $("#dFlee") };
    const say = (t, cls = "") => { el.say.innerHTML = t; el.say.className = `d-say ${cls}`; };

    // ---- drawing ----
    function bars() {
      $("#dCore").style.width = `${Math.max(0, f.core) / f.coreMax * 100}%`; $("#dCoreT").textContent = `Core ${Math.max(0, f.core)}/${f.coreMax}`;
      $("#dBody").style.width = `${Math.max(0, run.body) / run.bodyMax * 100}%`; $("#dBodyT").textContent = `Body ${Math.max(0, run.body)}/${run.bodyMax}`;
      $("#dBody").classList.toggle("low", run.body * 3 < run.bodyMax);
    }
    function gridHTML(side, g, opts = {}) {
      const win = E.windowOf(side);
      return side.strands.map((strand, c) => {
        const lit = strand.some((u) => side.specs[u] && E.has(side.specs[u], "biolum"));
        const at = (d) => strand[(((side.off[c] + d) % strand.length) + strand.length) % strand.length];
        const cells = [0, 1, 2].map((r) => {
          const u = win[c][r], s = side.specs[u], e = g?.[c]?.[r];
          const cls = [`r${r}`, e?.dead ? (opts.final ? "dead" : "doom") : "", opts.bond?.has(`${c},${r}`) ? "bond" : "", opts.harv && opts.harv[0] === c && opts.harv[1] === r ? "harv" : ""].join(" ");
          return specHTML(s, { cls, pulse: e ? e.pulse : undefined, mini: opts.mini });
        }).join("");
        const peek = (d) => (lit && opts.peek ? `<div class="peek">${specHTML(side.specs[at(d)], { mini: true })}</div>` : "");
        const held = side.held?.[c] ? "held" : "";
        const clamp = opts.clamp === c ? "clamp" : "";
        return `<div class="col ${held} ${clamp}" data-c="${c}">${peek(-1)}${cells}${peek(3)}</div>`;
      }).join("");
    }
    function draw(p = null, final = false) {
      const bond = new Set();
      if (p) for (const st of p.me.steps) st.rows.forEach((r, c) => bond.add(`${c},${r}`));
      const botBond = new Set();
      if (p) for (const st of p.bot.steps) st.rows.forEach((r, c) => botBond.add(`${c},${r}`));
      if (f.st !== "ready") el.bot.innerHTML = gridHTML(f.bot, p?.bg, { final, bond: botBond });
      el.me.innerHTML = f.st === "botspun" || f.st === "ready" ? gridHTML(f.me, null, { peek: false }) : gridHTML(f.me, p?.mg, { final, bond, harv: p?.harvest, clamp: f.clamp, peek: true });
      el.me.style.setProperty("--n", f.me.strands.length);
      // the unit's total
      const bt = p ? p.bot : f.st !== "ready" ? { total: f.botPre, steps: [] } : null;
      el.botT.innerHTML = bt ? `${def.name} <b>${n(bt.total)}</b> <small>${(p ? p.bot.steps : []).map((s) => `${BONDS[s.kind].name} ×${s.len}`).join(" · ") || (bt.total ? "" : "nothing bonds")}</small>` : "";
      // your read-out: the bonds you've got, live
      if (p && !final) {
        const rows = p.me.steps.map((s) => `<div class="bnd k-${s.kind}"><b>${BONDS[s.kind].name} ×${s.len}</b><span class="pl">${n(s.pulse)}</span>×<span class="sr">${s.surge}</span>=<span class="ot">${n(s.out)}</span></div>`).join("");
        const verdict = p.toBot || p.toMe ? `${p.toBot ? `<span class="good">Core −${p.toBot}</span>` : ""}${p.toBot && p.toMe ? " · " : ""}${p.toMe ? `<span class="bad">Body −${p.toMe}</span>` : ""}` : "Even";
        const deaths = p.ev.botDead.length || p.ev.meDead.length || p.ev.direct.bot || p.ev.direct.me ? `<div class="fr">Front row: ${p.ev.botDead.length} of theirs die, ${p.ev.meDead.length} of yours${p.ev.direct.bot ? ` · ${p.ev.direct.bot} bite into its core` : ""}${p.ev.direct.me ? ` · <span class="bad">${p.ev.direct.me} into you</span>` : ""}</div>` : "";
        el.read.innerHTML = `${rows || `<div class="bnd none">No bonds: scrap ${n(p.me.total)}</div>`}${deaths}<div class="tot">You <b>${n(p.me.total)}</b> vs <b>${n(p.bot.total)}</b> → ${verdict}</div>`;
      } else if (f.st === "botspun") el.read.innerHTML = `<div class="tot">Beat <b>${n(f.botPre)}</b>. Spin.</div>`;
      else if (!p) el.read.innerHTML = "";
      el.lines.innerHTML = "";
      controls();
      bars();
    }
    function controls() {
      const spun = f.st === "spun" && !anim && !ended;
      el.ctrls.style.setProperty("--n", f.me.strands.length);
      el.ctrls.innerHTML = f.me.strands.map((_, c) => {
        const clamp = f.clamp === c;
        return `<div class="cc"><button data-nudge="${c}" data-d="-1" ${spun && E.canNudge(run, c) ? "" : "disabled"} aria-label="Nudge strand ${c + 1} up">▲</button><button class="hold ${f.me.held[c] ? "on" : ""}" data-hold="${c}" ${spun && !clamp ? "" : "disabled"}>${clamp ? "🔒" : f.me.held[c] ? "Held" : "Hold"}</button><button data-nudge="${c}" data-d="1" ${spun && E.canNudge(run, c) ? "" : "disabled"} aria-label="Nudge strand ${c + 1} down">▼</button></div>`;
      }).join("");
      const cap = E.capNow(run);
      el.charge.innerHTML = `<span>Charge</span>${Array.from({ length: Math.max(cap, f.charge) }, (_, i) => `<i class="${i < f.charge ? "on" : ""}"></i>`).join("")}`;
      el.org.innerHTML = run.machine.organs.map((o) => `<span class="mchip" title="${ORGANS[o.id].text(o.l, o)}">${ORGANS[o.id].name}${o.l > 1 ? " " + "I".repeat(o.l) : ""}${o.id === "gut" && o.n ? ` +${o.n}` : ""}</span>`).join("");
      el.items.innerHTML = run.serums.map((id, i) => `<button class="it ${mode?.i === i ? "on" : ""}" data-it="${i}" ${E.serumUsable(run, i) && !anim && !ended ? "" : "disabled"}><span>${SERUMS[id].icon}</span><small>${SERUMS[id].name}</small></button>`).join("");
      el.re.disabled = !(spun && E.canRespin(run));
      el.bleed.disabled = !(spun && E.canBleed(run));
      el.bleed.textContent = "Bleed · 2 Body → 1⚡";
      el.flee.disabled = anim || ended;
      if (!ended) {
        el.go.disabled = anim || !(f.st === "botspun" || f.st === "spun" || f.st === "scored");
        el.go.textContent = f.st === "botspun" ? "Spin" : f.st === "spun" ? "Lock in" : f.st === "scored" ? "Next round" : "…";
      }
    }
    const live = () => { const p = E.preview(run); draw(p); return p; };

    // ---- spinning ----
    async function spinAnim(side, grid, cols) {
      const spinCols = [...grid.querySelectorAll(".col")];
      const pool = side.strands.flat();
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
    async function botTurn() {
      anim = true; controls();
      E.botSpin(run);
      el.bot.innerHTML = gridHTML(f.bot, null, { mini: true });
      S.lever();
      await spinAnim(f.bot, el.bot, f.bot.strands.map(() => true));
      ui.setChest?.(uid, E.windowOf(f.bot).map((col) => col.map((u) => famHue(f.bot.specs[u].fams[0]))));
      anim = false;
      if (f.clamp != null) say(`${def.name} clamps strand ${f.clamp + 1}.`, "warn");
      else say(`Round ${f.round}. ${def.name} has <b>${n(f.botPre)}</b>.`);
      draw();
    }
    async function mySpin() {
      anim = true; controls();
      E.spin(run);
      el.me.innerHTML = gridHTML(f.me, null, { peek: false });
      S.lever();
      await spinAnim(f.me, el.me, f.me.strands.map(() => true));
      anim = false;
      if (f.shoved != null) { say(`${def.name} shoves strand ${f.shoved + 1} a step.`, "warn"); ui.shake?.(0.03); }
      else say("Nudge, hold and respin, or lock it in.");
      live();
    }
    async function respinAnim() {
      const keep = f.me.held.map((h, c) => h || c === f.clamp);
      if (!E.respin(run)) return;
      anim = true; controls(); S.lever();
      el.me.innerHTML = gridHTML(f.me, null, { peek: false });
      await spinAnim(f.me, el.me, keep.map((k) => !k));
      anim = false; live();
    }

    // ---- locking in: the front row fights, then the bonds score ----
    function centre(c, r) {
      const col = el.me.querySelectorAll(".col")[c]; if (!col) return null;
      const cell = col.querySelectorAll(":scope > .sp")[r]; if (!cell) return null;
      const a = cell.getBoundingClientRect(), b = el.wrap.getBoundingClientRect();
      return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2];
    }
    function pop(xy, html, cls = "") { if (!xy) return; const d = document.createElement("div"); d.className = `pop ${cls}`; d.style.left = xy[0] + "px"; d.style.top = xy[1] + "px"; d.innerHTML = html; el.pops.append(d); setTimeout(() => d.remove(), 1400); }
    async function lockIn() {
      anim = true; mode = null; controls();
      const p = E.lock(run);
      draw(p, true); el.read.innerHTML = "";
      // the front row
      const deaths = p.ev.botDead.length + p.ev.meDead.length;
      if (deaths) { el.clash.innerHTML = `<span class="tag">FRONT ROW · ${p.ev.botDead.length} of theirs, ${p.ev.meDead.length} of yours</span>`; for (let i = 0; i < deaths; i++) { S.stop(1); await wait(110); } await wait(380); }
      // the bonds, one at a time
      const w = el.wrap.getBoundingClientRect();
      el.lines.setAttribute("viewBox", `0 0 ${w.width} ${w.height}`);
      let shown = 0;
      for (const [i, st] of p.me.steps.entries()) {
        const pts = st.rows.map((r, c) => centre(c, r)).filter(Boolean);
        el.lines.insertAdjacentHTML("beforeend", `<polyline class="k-${st.kind}" points="${pts.map((q) => q.join(",")).join(" ")}"/>`);
        S.line(i);
        pop(pts[0], `${BONDS[st.kind].name} ×${st.len}`, "tag");
        await wait(260);
        pop(pts[Math.floor(pts.length / 2)], `<span class="pl">${n(st.pulse)}</span> × <span class="sr">${st.surge}</span>`);
        S.mult(); await wait(300);
        shown += st.out;
        el.read.innerHTML = `<div class="tot big">You <b>${n(shown)}</b></div>`;
        await wait(180);
      }
      if (!p.me.steps.length) { el.read.innerHTML = `<div class="tot big">No bonds: scrap <b>${n(p.me.total)}</b> vs ${n(p.bot.total)}</div>`; S.zero(); await wait(350); }
      else { el.read.innerHTML = `<div class="tot big">You <b class="${p.me.total > p.bot.total ? "good" : ""}">${n(p.me.total)}</b> vs ${n(p.bot.total)}</div>`; S.power(p.me.total > 1000); }
      await wait(380);
      // the damage
      const parts = [];
      if (p.toBot) parts.push(`<span class="good dmg">−${p.toBot} <small>CORE</small></span>`);
      if (p.toMe) parts.push(`<span class="bad dmg">−${p.toMe} <small>BODY</small></span>`);
      if (p.heal) parts.push(`<span class="good dmg">+${p.heal} <small>BODY</small></span>`);
      el.clash.innerHTML = parts.join(" ") || `<span class="muted">Nobody bleeds.</span>`;
      if (p.toMe) { document.body.classList.add("hurt"); setTimeout(() => document.body.classList.remove("hurt"), 500); ui.shake?.(0.06); S.lose(); }
      else if (p.toBot) { $(".d-bot").classList.add("hit"); setTimeout(() => $(".d-bot")?.classList.remove("hit"), 500); S.coin(); }
      bars();
      anim = false;
      ui.save?.();
      if (f.st === "won") return finish("won");
      if (f.st === "lost") return finish("lost");
      controls();
    }
    function finish(res) {
      ended = true; controls();
      const lines = BOT[uid];
      if (res === "won") { say(lines.win, "good"); S.blow(); el.clash.innerHTML = `<span class="tag big">UNIT DOWN</span>`; }
      else { say(lines.lose, "bad"); el.clash.innerHTML = `<span class="tag big bad">FLATLINE</span>`; }
      el.go.disabled = false; el.go.textContent = res === "won" ? "Take what's in it" : "…";
      el.go.dataset.end = res;
      if (res === "lost") setTimeout(() => close(res), 1800);
    }
    let closed = false;
    function close(res) {
      if (closed) return; closed = true;
      root.hidden = true; root.innerHTML = ""; root.onclick = null;
      document.body.classList.remove("fighting");
      resolve(res);
    }

    // ---- input ----
    root.onclick = async (e) => {
      const b = e.target.closest("button");
      if (b?.id === "dGo" && b.dataset.end) return close(b.dataset.end);
      if (anim || ended) return;
      const cell = e.target.closest(".sp");
      if (b?.id === "dGo") {
        S.click();
        if (f.st === "botspun") return mySpin();
        if (f.st === "spun") return lockIn();
        if (f.st === "scored") { E.nextRound(run); el.clash.innerHTML = ""; return botTurn(); }
        return;
      }
      if (b?.id === "dRe") { S.click(); return respinAnim(); }
      if (b?.id === "dBleed") { if (E.bleed(run)) { S.lose(); document.body.classList.add("hurt"); setTimeout(() => document.body.classList.remove("hurt"), 400); live(); } return; }
      if (b?.id === "dFlee") { if (await ui.confirm(`Unplug from ${def.name}? It costs you 4 Body, and it's back to full next time.`, "Unplug", "Stay")) { E.flee(run); close("fled"); } return; }
      if (b?.dataset.nudge != null) { if (E.nudge(run, +b.dataset.nudge, +b.dataset.d)) { S.nudge(); live(); } return; }
      if (b?.dataset.hold != null) { if (E.toggleHold(run, +b.dataset.hold)) { S.hold(); live(); } return; }
      if (b?.dataset.it != null) {
        const i = +b.dataset.it, it = SERUMS[run.serums[i]];
        if (mode?.i === i) { mode = null; say(""); controls(); return; }
        if (it.pick === "bot") { mode = { i, pick: "bot" }; say(`${it.name}: tap one of ${def.name}'s front row.`, "warn"); controls(); return; }
        if (it.pick === "mine" || it.pick === "any") { mode = { i, pick: "mine" }; say(`${it.name}: tap one of your specimens.`, "warn"); controls(); return; }
        if (E.useSerum(run, i)) { S.buy(); say(`${it.name}. ${it.text}`); if (f.st === "spun") live(); else draw(); ui.save?.(); }
        return;
      }
      if (!cell) return;
      const uidC = +cell.dataset.uid;
      const inBot = !!e.target.closest("#dBot");
      const colEl = cell.closest(".col"), c = colEl ? +colEl.dataset.c : -1;
      if (mode?.pick === "bot" && inBot && cell.classList.contains("r1")) { const nm = SERUMS[run.serums[mode.i]].name; if (E.useSerum(run, mode.i, c)) { S.blow(); say(`${nm}: its front specimen in lane ${c + 1} is dead this round.`); } mode = null; ui.save?.(); return live(); }
      if (mode?.pick === "mine" && !inBot && !cell.closest(".peek")) { const nm = SERUMS[run.serums[mode.i]].name; const r = E.useSerum(run, mode.i, uidC); if (r) { S.level(); say(r.name ? `${nm}: ${r.name}.` : `${nm}: done.`); } else S.bad(); mode = null; ui.save?.(); return f.st === "spun" ? live() : draw(); }
      if (inBot) { const s = f.bot.specs[uidC]; if (s) await ui.info(specInfo(s)); return; }
      if (cell.closest(".peek")) return;
      const s = run.specs[uidC]; if (!s) return;
      if (f.st !== "spun") { await ui.info(specInfo(s)); return; }
      const can = E.canSacrifice(run, uidC);
      const a = await ui.info(specInfo(s), [{ id: "sac", label: "Sacrifice it · +2⚡", off: !can }]);
      if (a === "sac" && E.sacrifice(run, uidC)) { S.lose(); say(`You let the Symbiont have the ${s.name}. It grows back after the fight.`); live(); ui.save?.(); }
      else if (a === "sac") { S.bad(); say("That strand can't lose another specimen this fight."); }
    };

    // ---- start ----
    (async () => {
      draw();
      const hello = typeof BOT[uid].hello === "function" ? BOT[uid].hello(ui.copy || 1) : BOT[uid].hello;
      anim = true; controls();
      for (const l of hello) { say(l, "unit"); await wait(1400); }
      anim = false;
      await botTurn();
    })();
  });
}
