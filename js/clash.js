// clash.js — Reef Rivals: a classroom gamification arena (ocean themed).
//
// Students earn points for good work and behaviour (the teacher awards them at
// the board), spend those points to level up a sea creature — five stats plus a
// shop of gear — and then every so often all the creatures compete in an
// end-of-lesson contest (a Current Race, a Reef Rumble or a Shipwreck Dive)
// where the stats and items they invested in change their odds. Random events,
// mischief between rivals and a season hall of fame keep it unpredictable.
//
// Rosters link to the user's saved Wheel of Names lists, so you can play with
// your real class. Zero dependencies; everything persists in localStorage.
// (Internal ids — the "clash" slug/view/storage key and stat/contest/item ids —
// stay stable; only the theming is ocean.)
import { el, escapeHtml } from "./quizkit.js?v=20261211p";
import { getState, save } from "./storage.js?v=20261211p";
import * as sound from "./sound.js?v=20261211p";
import { burst } from "./confetti.js?v=20261211p";
import { parseEntries } from "./wheel.js?v=20261211p";

const rint = (n) => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n; };
const pick = (arr) => arr[rint(arr.length)];
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "hero";

/* ---------- creatures ---------- */
// Stat ids stay power/speed/magic/luck/defence under the hood; only the names
// and icons are ocean-flavoured.
const STATS = [
  { id: "power", name: "Bite", icon: "🦷" },
  { id: "speed", name: "Speed", icon: "💨" },
  { id: "magic", name: "Guile", icon: "🌀" },
  { id: "luck", name: "Luck", icon: "🐚" },
  { id: "defence", name: "Armour", icon: "🛡️" },
];
const KINDS = {
  shark: { name: "Shark", emoji: "🦈", bonus: "power" },
  dolphin: { name: "Dolphin", emoji: "🐬", bonus: "speed" },
  octopus: { name: "Octopus", emoji: "🐙", bonus: "magic" },
  crab: { name: "Crab", emoji: "🦀", bonus: "luck" },
  puffer: { name: "Pufferfish", emoji: "🐡", bonus: "defence" },
};
const KIND_IDS = Object.keys(KINDS);

/* ---------- reef market ---------- */
// perm: a permanent piece of gear (one per creature) that adds to a stat.
// use:  a one-use item, consumed the next time that creature enters a contest.
// Item ids and effects stay stable so saved gear keeps working.
const ITEMS = [
  { id: "sword", name: "Jagged Jaws", emoji: "🦷", cost: 5, type: "perm", stat: "power", amt: 3, desc: "+3 Bite, forever." },
  { id: "boots", name: "Swift Fins", emoji: "🐟", cost: 5, type: "perm", stat: "speed", amt: 3, desc: "+3 Speed, forever." },
  { id: "orb", name: "Glowing Lure", emoji: "💡", cost: 5, type: "perm", stat: "magic", amt: 3, desc: "+3 Guile, forever." },
  { id: "clover", name: "Lucky Pearl", emoji: "🦪", cost: 4, type: "perm", stat: "luck", amt: 2, desc: "+2 Luck, forever." },
  { id: "armour", name: "Barnacle Shell", emoji: "🐚", cost: 5, type: "perm", stat: "defence", amt: 3, desc: "+3 Armour, forever." },
  { id: "potion", name: "Pearl Dust", emoji: "✨", cost: 3, type: "use", effect: "luck", desc: "One-use: a big luck surge in your next contest." },
  { id: "horn", name: "Conch Horn", emoji: "📯", cost: 6, type: "use", effect: "rally", desc: "One-use: a boost to every stat for your next contest." },
  { id: "herb", name: "Sea Sponge", emoji: "🧽", cost: 4, type: "use", effect: "shield", desc: "One-use: soaks up your worst mishap next contest." },
  { id: "charm", name: "Lucky Starfish", emoji: "⭐", cost: 5, type: "use", effect: "reroll", desc: "One-use: re-rolls a bad event in your favour next contest." },
];
const itemById = (id) => ITEMS.find((i) => i.id === id);

/* ---------- contests ---------- */
const CONTESTS = {
  race: {
    name: "The Current Race", emoji: "🌊", lane: "race",
    blurb: "Ride the current to the finish — Speed wins, with a little Luck.",
    weights: { speed: 3, luck: 1, power: 0.4 }, win: "rides the current home first",
    events: [
      { t: "🌊 catches a fast current!", d: 14 }, { t: "💨 kicks into a sprint!", d: 11 },
      { t: "🐬 rides a dolphin's wake!", d: 16 }, { t: "🪼 gets stung by a jellyfish!", d: -12 },
      { t: "🪨 bumps into a rock", d: -8 }, { t: "🌿 tangles in the kelp", d: -7 },
    ],
  },
  battle: {
    name: "Reef Rumble", emoji: "🦈", lane: "battle",
    blurb: "Last creature in the reef. Bite to strike, Armour to survive.",
    weights: { power: 2.4, defence: 1.7, luck: 0.6 }, win: "is the last one swimming",
    events: [
      { t: "💥 lands a crunching bite!", d: 15 }, { t: "🌀 unleashes an ink blast!", d: 13 },
      { t: "🐚 blocks with its shell", d: 9 }, { t: "😵 drops its guard", d: -12 },
      { t: "🤕 takes a nasty nip", d: -10 }, { t: "🌪️ is swept off balance", d: -8 },
    ],
  },
  treasure: {
    name: "Shipwreck Dive", emoji: "🚢", lane: "treasure",
    blurb: "Dive the wreck for treasure — Luck and Guile light the way.",
    weights: { luck: 2.4, magic: 1.8, speed: 0.6 }, win: "surfaces with the treasure",
    events: [
      { t: "💰 finds a sunken chest!", d: 15 }, { t: "💎 grabs the biggest pearl!", d: 16 },
      { t: "🗺️ reads the old sea-chart!", d: 12 }, { t: "🕳️ drops into a dark trench!", d: -12 },
      { t: "🐙 wakes a giant octopus!", d: -10 }, { t: "🪢 gets tangled in old nets", d: -7 },
    ],
  },
};
// A sometimes-on twist for the whole contest.
const LESSON_EVENTS = [
  { id: "double", t: "🌊 High Tide! Every prize counts twice today." },
  { id: "underdog", t: "🐠 Small Fry's Day! The creature in last place gets a big boost." },
  { id: "wild", t: "🌀 Wild Waters! Fortune swings harder than ever." },
  { id: "bonus", t: "🫧 Feeding Frenzy! Everyone earns a bonus point." },
];

// Creature-vs-creature mischief — spend points to stir up chaos between rivals.
// target: "rival" (pick one), "random" (a random rival), "self" (protect you).
// Ids stay stable (used to index the buttons).
const MISCHIEF = [
  { id: "pickpocket", emoji: "🦀", name: "Crab Snatch", cost: 2, target: "rival", desc: "Pinch 3 points from a rival (Hiding blocks it)." },
  { id: "hex", emoji: "🐙", name: "Ink Cloud", cost: 3, target: "rival", desc: "Knock 1 off a rival's best stat (Hiding blocks it)." },
  { id: "swap", emoji: "🌊", name: "Riptide Swap", cost: 4, target: "rival", desc: "Swap points with a rival (Hiding blocks it)." },
  { id: "prank", emoji: "🪼", name: "Jellyfish Sting", cost: 1, target: "random", desc: "A random rival loses 2 points — unblockable!" },
  { id: "ward", emoji: "🪸", name: "Hide in the Reef", cost: 2, target: "self", desc: "Hide — blocks the next bit of mischief against you." },
];
// Milestone title for the hall of fame, by contest wins.
const titleFor = (w) => w >= 10 ? "Leviathan" : w >= 5 ? "Deep Hunter" : w >= 3 ? "Reef Champion" : w >= 1 ? "Reef Fighter" : "Minnow";

export function initClash(root) {
  const panel = root.querySelector(".clash-panel");
  if (!panel) return;
  let soundOn = getState().soundOn !== false;
  const fx = (fn) => { if (soundOn) try { fn(); } catch {} };

  const cfg = () => {
    const s = getState(); if (!s.clash) s.clash = {};
    const d = s.clash;
    if (typeof d.rosterWheelId === "undefined") d.rosterWheelId = null;
    if (typeof d.startPoints !== "number") d.startPoints = 3;
    if (!d.classes || typeof d.classes !== "object") d.classes = {};
    return d;
  };
  const wheels = () => getState().wheels || [];
  const classKey = () => cfg().rosterWheelId || "adhoc";
  const classStore = () => { const d = cfg(); const k = classKey(); if (!d.classes[k]) d.classes[k] = { chars: {}, lastAward: null }; return d.classes[k]; };
  const rosterNames = () => {
    const w = wheels().find((x) => x.id === cfg().rosterWheelId);
    if (w) return parseEntries(w.text).map((e) => e.label).filter(Boolean);
    return [];
  };

  // Make/keep a hero for every name on the roster.
  function syncChars() {
    const st = classStore(); const names = rosterNames();
    names.forEach((name, i) => {
      const id = slug(name);
      if (!st.chars[id]) {
        const kind = KIND_IDS[(hashName(name) + i) % KIND_IDS.length];
        const stats = {}; STATS.forEach((s) => { stats[s.id] = 1; }); stats[KINDS[kind].bonus] += 1;
        st.chars[id] = { id, name, kind, points: cfg().startPoints, stats, gear: [], uses: [], wins: 0, contests: 0, earned: cfg().startPoints };
      } else if (st.chars[id].name !== name) st.chars[id].name = name;
    });
    save();
  }
  const hashName = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  // Heroes in roster order (falls back to any stored heroes for ad-hoc play).
  const heroes = () => {
    const st = classStore(); const names = rosterNames();
    if (names.length) return names.map((n) => st.chars[slug(n)]).filter(Boolean);
    return Object.values(st.chars);
  };
  const persist = () => save();

  // Effective stat = invested level + kind bonus(already baked) + permanent gear.
  const statOf = (c, s) => {
    let v = c.stats[s] || 0;
    (c.gear || []).forEach((g) => { const it = itemById(g); if (it && it.stat === s) v += it.amt; });
    return v;
  };

  /* ============================ lobby ============================ */
  function renderLobby(flash) {
    panel.innerHTML = "";
    const card = el("div", "clash-lobby");
    card.appendChild(el("p", "dojo-eyebrow", "Classroom gamification · ocean"));
    card.appendChild(el("h2", "dojo-title", "🐙 Reef Rivals"));
    card.appendChild(el("p", "dojo-lede", "Turn good work and behaviour into an undersea adventure. Award points at the board, let students level up their sea creature and buy gear from the reef market, then end the lesson with a contest — a Current Race, a Reef Rumble or a Shipwreck Dive — where what they invested in decides who wins. Link a class from your saved Wheel of Names lists to play with your real students."));
    if (flash) card.appendChild(el("p", "dojo-flash", flash));

    const field = el("div", "dojo-field dojo-field-inline");
    field.appendChild(el("label", "dojo-lbl", "Class roster"));
    const sel = el("select", "dojo-select");
    const none = el("option"); none.value = ""; none.textContent = "— ad-hoc creatures —"; sel.appendChild(none);
    wheels().forEach((w) => { const o = el("option"); o.value = w.id; o.textContent = `${w.name} (${parseEntries(w.text).length})`; if (w.id === cfg().rosterWheelId) o.selected = true; sel.appendChild(o); });
    sel.addEventListener("change", () => { cfg().rosterWheelId = sel.value || null; save(); renderLobby(); });
    field.appendChild(sel);
    card.appendChild(field);

    const spField = el("div", "dojo-field dojo-field-inline");
    spField.appendChild(el("label", "dojo-lbl", "Starting points"));
    const sp = el("input", "dojo-input dojo-select-sm clash-scnum"); sp.type = "number"; sp.min = "0"; sp.max = "50"; sp.value = cfg().startPoints;
    sp.addEventListener("input", () => { cfg().startPoints = Math.max(0, Math.min(50, Math.floor(+sp.value || 0))); save(); });
    spField.appendChild(sp); spField.appendChild(el("span", "dojo-hint", "given to each new creature"));
    card.appendChild(spField);

    const names = rosterNames();
    card.appendChild(el("p", "dojo-hint", names.length
      ? `${names.length} student${names.length === 1 ? "" : "s"} in this class: ${escapeHtml(names.slice(0, 6).join(", "))}${names.length > 6 ? "…" : ""}`
      : "No class picked — you can add a few ad-hoc creatures to try it out. To play with your class, make a wheel of their names in the Wheel of Names tool, then pick it here."));

    const btns = el("div", "dojo-editbtns");
    const go = el("button", "btn primary dojo-begin", names.length ? "Dive into the Reef ▶" : "Add creatures & dive in ▶");
    go.addEventListener("click", () => { if (!rosterNames().length) return addAdhoc(); syncChars(); renderHall(); });
    btns.appendChild(go);
    if (!names.length) {
      const add = el("button", "btn ghost", "Add ad-hoc creatures");
      add.addEventListener("click", addAdhoc);
      btns.appendChild(add);
    }
    card.appendChild(btns);

    // How it works
    const how = el("div", "clash-how");
    how.innerHTML = `<p class="clash-howttl">How it works</p>
      <ol class="clash-howlist">
        <li><b>Award points</b> at the board for great work, effort, behaviour and teamwork.</li>
        <li>Students <b>spend points</b> to raise their creature's five stats and buy gear from the reef market — or stir up <b>mischief</b> against a rival.</li>
        <li>At the end of the lesson, run a <b>contest</b> — the stats and items they chose change who wins, with random events for drama.</li>
        <li>Winners earn bonus points and climb the <b>Reef Legends</b> hall of fame — so it pays to keep doing well, and every contest is different.</li>
      </ol>`;
    card.appendChild(how);
    panel.appendChild(card);
  }

  function addAdhoc() {
    const raw = prompt("Type a few creature names, separated by commas:", "Alex, Sam, Jordan, Riley");
    if (!raw) return;
    const st = classStore();
    raw.split(/[,\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 40).forEach((name, i) => {
      const id = slug(name); if (st.chars[id]) return;
      const kind = KIND_IDS[(hashName(name) + i) % KIND_IDS.length];
      const stats = {}; STATS.forEach((s) => { stats[s.id] = 1; }); stats[KINDS[kind].bonus] += 1;
      st.chars[id] = { id, name, kind, points: cfg().startPoints, stats, gear: [], uses: [], wins: 0, contests: 0, earned: cfg().startPoints };
    });
    save(); renderHall();
  }

  /* ============================ the hall ============================ */
  function renderHall() {
    normalizeKinds();
    panel.innerHTML = "";
    const wrap = el("div", "clash-hall");
    wrap.appendChild(el("div", "dojo-toprow", `
      <span class="dojo-set">🐙 Reef Rivals — ${escapeHtml(className())}</span>
      <span class="dojo-topbtns">
        <button class="btn primary" id="clContest">🌊 End-of-lesson contest</button>
        <button class="btn ghost" id="clFame">🏅 Reef Legends</button>
        <button class="btn ghost" id="clAll">+1 to all</button>
        <button class="btn ghost" id="clBack">Back</button>
      </span>`));

    const hs = heroes();
    if (!hs.length) { wrap.appendChild(el("p", "dojo-hint", "No creatures yet — go back and pick a class or add some names.")); panel.appendChild(wrap); bindHall(wrap); return; }

    wrap.appendChild(el("p", "clash-hallhint", "Tap a creature to award points, level up stats, visit the reef market or cause mischief. Spend them wisely before the contest!"));
    const grid = el("div", "clash-grid");
    hs.forEach((c) => grid.appendChild(heroCard(c)));
    wrap.appendChild(grid);
    panel.appendChild(wrap);
    bindHall(wrap);
  }
  const className = () => { const w = wheels().find((x) => x.id === cfg().rosterWheelId); return w ? w.name : "ad-hoc creatures"; };

  function bindHall(wrap) {
    const back = wrap.querySelector("#clBack"); if (back) back.addEventListener("click", () => renderLobby());
    const all = wrap.querySelector("#clAll"); if (all) all.addEventListener("click", () => { heroes().forEach((c) => { c.points += 1; c.earned += 1; }); save(); fx(sound.beep); renderHall(); });
    const con = wrap.querySelector("#clContest"); if (con) con.addEventListener("click", chooseContest);
    const fame = wrap.querySelector("#clFame"); if (fame) fame.addEventListener("click", renderFame);
  }

  function heroCard(c) {
    const card = el("div", "clash-hero clash-k-" + c.kind);
    card.innerHTML = `
      <div class="clash-heromain">
        <span class="clash-avatar">${KINDS[c.kind].emoji}</span>
        <span class="clash-hero-id">
          <span class="clash-hero-name">${escapeHtml(c.name)}</span>
          <span class="clash-hero-kind">${KINDS[c.kind].name}${c.wins ? ` · 🏆${c.wins}` : ""}${(c.streak || 0) >= 2 ? ` · 🔥${c.streak}` : ""}${c.ward ? " · 🪸" : ""}</span>
        </span>
        <span class="clash-points" title="Points to spend">${c.points}<small>pts</small></span>
      </div>
      <div class="clash-statline">${STATS.map((s) => `<span class="clash-stat" title="${s.name}">${s.icon}<b>${statOf(c, s.id)}</b></span>`).join("")}</div>
      ${(c.gear.length || c.uses.length) ? `<div class="clash-gearline">${c.gear.map((g) => itemById(g) ? `<span title="${itemById(g).name}">${itemById(g).emoji}</span>` : "").join("")}${c.uses.map((u) => itemById(u) ? `<span class="clash-use" title="${itemById(u).name} (one-use, next contest)">${itemById(u).emoji}</span>` : "").join("")}</div>` : ""}`;
    card.addEventListener("click", () => openHero(c));
    return card;
  }

  /* ---------- hero overlay: award / level up / shop ---------- */
  function openHero(c) {
    const ov = el("div", "clash-overlay");
    const sheet = el("div", "clash-sheet clash-k-" + c.kind);
    const head = el("div", "clash-sheethead");
    head.innerHTML = `<span class="clash-avatar lg">${KINDS[c.kind].emoji}</span>
      <span class="clash-sheetid"><span class="clash-sheetname">${escapeHtml(c.name)}</span>
      <span class="clash-sheetkind">${KINDS[c.kind].name} · ${c.points} points to spend · earned ${c.earned} all-term${c.wins ? ` · 🏆 ${c.wins}` : ""}</span></span>
      <button class="icon-btn clash-close" aria-label="Close">✕</button>`;
    sheet.appendChild(head);

    // Award points
    sheet.appendChild(el("p", "clash-secttl", "🎖️ Award points"));
    const reasons = ["Great work", "Super effort", "Good behaviour", "Helping hand", "Teamwork", "Bonus"];
    const rChips = el("div", "clash-chips");
    let reason = reasons[0];
    reasons.forEach((r, i) => { const b = el("button", "chip" + (i === 0 ? " on" : ""), r); b.addEventListener("click", () => { reason = r; rChips.querySelectorAll(".chip").forEach((x) => x.classList.remove("on")); b.classList.add("on"); }); rChips.appendChild(b); });
    sheet.appendChild(rChips);
    const amts = el("div", "clash-awardbtns");
    [1, 2, 3, 5].forEach((n) => { const b = el("button", "btn ghost clash-amt", "+" + n); b.addEventListener("click", () => award(c, n, reason, sheet)); amts.appendChild(b); });
    const undo = el("button", "btn ghost clash-undo", "Undo last"); undo.addEventListener("click", () => undoAward(sheet)); amts.appendChild(undo);
    sheet.appendChild(amts);
    const note = el("p", "clash-awardnote"); note.id = "clAwardNote"; sheet.appendChild(note);

    // Level up stats
    sheet.appendChild(el("p", "clash-secttl", "📈 Level up stats — 1 point each"));
    const sg = el("div", "clash-levelgrid");
    STATS.forEach((s) => {
      const row = el("div", "clash-levelrow");
      row.innerHTML = `<span class="clash-lvlname">${s.icon} ${s.name}</span><span class="clash-lvlval" data-s="${s.id}">${statOf(c, s.id)}</span>`;
      const b = el("button", "btn ghost clash-lvlbtn", "+1"); b.disabled = c.points < 1;
      b.addEventListener("click", () => { if (c.points < 1) return; c.points -= 1; c.stats[s.id] += 1; save(); fx(sound.beep); refreshSheet(c, sheet); });
      row.appendChild(b); sg.appendChild(row);
    });
    sheet.appendChild(sg);

    // Shop
    sheet.appendChild(el("p", "clash-secttl", "🛒 The Reef Market"));
    const shop = el("div", "clash-shop");
    ITEMS.forEach((it) => {
      const owned = it.type === "perm" && c.gear.includes(it.id);
      const row = el("div", "clash-shopitem" + (owned ? " owned" : ""));
      row.innerHTML = `<span class="clash-shopic">${it.emoji}</span>
        <span class="clash-shopinfo"><span class="clash-shopname">${it.name} ${it.type === "use" ? '<span class="clash-usetag">one-use</span>' : ""}</span>
        <span class="clash-shopdesc">${it.desc}</span></span>`;
      const b = el("button", "btn ghost clash-buy", owned ? "Owned" : `Buy ${it.cost}`);
      b.disabled = owned || c.points < it.cost;
      b.addEventListener("click", () => buy(c, it, sheet));
      row.appendChild(b); shop.appendChild(row);
    });
    sheet.appendChild(shop);

    // Mischief — spend points to mess with rivals.
    sheet.appendChild(el("p", "clash-secttl", "🐙 Mischief — spend points to cause chaos"));
    const mArea = el("div", "clash-mischief"); sheet.appendChild(mArea);
    renderMischief(c, sheet, mArea);

    ov.appendChild(sheet);
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
    sheet.querySelector(".clash-close").addEventListener("click", close);
    function close() { ov.remove(); renderHall(); }
    panel.appendChild(ov);
  }

  function refreshSheet(c, sheet) {
    sheet.querySelector(".clash-sheetkind").textContent = `${KINDS[c.kind].name} · ${c.points} points to spend · earned ${c.earned} all-term${c.wins ? ` · 🏆 ${c.wins}` : ""}`;
    sheet.querySelectorAll(".clash-lvlval").forEach((e) => { e.textContent = statOf(c, e.dataset.s); });
    sheet.querySelectorAll(".clash-lvlbtn").forEach((b) => { b.disabled = c.points < 1; });
    sheet.querySelectorAll(".clash-shopitem").forEach((row, i) => {
      const it = ITEMS[i]; const owned = it.type === "perm" && c.gear.includes(it.id);
      const b = row.querySelector(".clash-buy");
      row.classList.toggle("owned", owned);
      b.textContent = owned ? "Owned" : `Buy ${it.cost}`; b.disabled = owned || c.points < it.cost;
    });
    // keep the mischief buttons' affordability in sync
    const mArea = sheet.querySelector(".clash-mischief");
    if (mArea && mArea.querySelector(".clash-mbtns")) {
      const rivals = heroes().filter((h) => h.id !== c.id);
      mArea.querySelectorAll(".clash-mbtn").forEach((b, i) => { const m = MISCHIEF[i]; b.disabled = c.points < m.cost || (m.target !== "self" && !rivals.length) || (m.id === "ward" && c.ward); });
    }
  }

  function award(c, n, reason, sheet) {
    c.points += n; c.earned += n;
    classStore().lastAward = { id: c.id, amt: n };
    save(); fx(sound.coin || sound.beep);
    const note = sheet.querySelector("#clAwardNote"); if (note) note.textContent = `+${n} for ${reason.toLowerCase()} — ${c.points} points to spend.`;
    refreshSheet(c, sheet);
  }
  function undoAward(sheet) {
    const st = classStore(); const la = st.lastAward; if (!la) return;
    const c = st.chars[la.id]; if (!c) return;
    c.points = Math.max(0, c.points - la.amt); c.earned = Math.max(0, c.earned - la.amt); st.lastAward = null; save();
    const note = sheet.querySelector("#clAwardNote"); if (note) note.textContent = `Undid +${la.amt}.`;
    // the undone hero might be a different one than the open sheet; refresh current
    const open = heroes().find((h) => sheet.classList.contains("clash-k-" + h.kind));
    refreshSheet(c, sheet);
  }
  function buy(c, it, sheet) {
    if (c.points < it.cost) return;
    if (it.type === "perm") { if (c.gear.includes(it.id)) return; c.gear.push(it.id); }
    else c.uses.push(it.id);
    c.points -= it.cost; save(); fx(sound.fanfare || sound.beep);
    refreshSheet(c, sheet);
  }

  /* ---------- mischief (hero vs hero) ---------- */
  function renderMischief(c, sheet, area, msg) {
    area.innerHTML = "";
    const rivals = heroes().filter((h) => h.id !== c.id);
    const row = el("div", "clash-mbtns");
    MISCHIEF.forEach((m) => {
      const b = el("button", "btn ghost clash-mbtn", `${m.emoji} ${m.name} · ${m.cost}`);
      b.title = m.desc;
      b.disabled = c.points < m.cost || (m.target !== "self" && !rivals.length) || (m.id === "ward" && c.ward);
      b.addEventListener("click", () => {
        if (m.target === "self") { c.points -= m.cost; c.ward = true; save(); fx(sound.beep); refreshSheet(c, sheet); renderMischief(c, sheet, area, `🪸 ${escapeHtml(c.name)} hides in the reef — the next mischief against them bounces off.`); }
        else if (m.target === "random") { const t = pick(rivals); const loss = Math.min(2, t.points); t.points -= loss; c.points -= m.cost; save(); fx(sound.buzz); refreshSheet(c, sheet); renderMischief(c, sheet, area, `🪼 ${escapeHtml(c.name)} stings ${escapeHtml(t.name)} — they lose ${loss} point${loss === 1 ? "" : "s"}!`); }
        else pickMischiefTarget(c, m, sheet, area);
      });
      row.appendChild(b);
    });
    area.appendChild(row);
    const note = el("p", "clash-mnote"); if (msg) note.innerHTML = msg; area.appendChild(note);
  }
  function pickMischiefTarget(c, m, sheet, area) {
    area.innerHTML = "";
    area.appendChild(el("p", "clash-mprompt", `${m.emoji} ${m.name}: choose a rival.`));
    const list = el("div", "clash-mtargets");
    heroes().filter((h) => h.id !== c.id).forEach((t) => {
      const b = el("button", "btn ghost clash-mtarget", `${KINDS[t.kind].emoji} ${escapeHtml(t.name)}${t.ward ? " 🪸" : ""}`);
      b.addEventListener("click", () => { const msg = resolveMischief(c, m, t); save(); refreshSheet(c, sheet); renderMischief(c, sheet, area, msg); });
      list.appendChild(b);
    });
    area.appendChild(list);
    const cancel = el("button", "btn ghost clash-mcancel", "Cancel"); cancel.addEventListener("click", () => renderMischief(c, sheet, area));
    area.appendChild(cancel);
  }
  function resolveMischief(c, m, t) {
    c.points = Math.max(0, c.points - m.cost);
    if (t.ward) { t.ward = false; fx(sound.buzz); return `🪸 ${escapeHtml(t.name)} is hidden in the reef — ${escapeHtml(c.name)}'s ${m.name.toLowerCase()} finds nothing (the points were still spent).`; }
    if (m.id === "pickpocket") { const amt = Math.min(3, t.points); t.points -= amt; c.points += amt; fx(sound.fanfare); return `🦀 ${escapeHtml(c.name)} pinches ${amt} point${amt === 1 ? "" : "s"} from ${escapeHtml(t.name)}!`; }
    if (m.id === "hex") { const bestStat = STATS.map((s) => s.id).reduce((a, b) => (t.stats[b] || 0) > (t.stats[a] || 0) ? b : a); let drop = 0; if ((t.stats[bestStat] || 0) > 0) { t.stats[bestStat] -= 1; drop = 1; } fx(sound.buzz); return drop ? `🐙 ${escapeHtml(c.name)} inks ${escapeHtml(t.name)} — their ${STATS.find((s) => s.id === bestStat).name} drops by 1!` : `🐙 ${escapeHtml(c.name)} inks ${escapeHtml(t.name)}, but their stats were already rock bottom.`; }
    if (m.id === "swap") { const tmp = c.points; c.points = t.points; t.points = tmp; fx(sound.beep); return `🌊 ${escapeHtml(c.name)} rides a riptide and swaps points with ${escapeHtml(t.name)}!`; }
    return "";
  }

  /* ============================ contests ============================ */
  function chooseContest() {
    const ov = el("div", "clash-overlay");
    const sheet = el("div", "clash-sheet clash-chooser");
    sheet.appendChild(el("p", "clash-secttl", "Choose the end-of-lesson contest"));
    const grid = el("div", "clash-choosegrid");
    Object.entries(CONTESTS).forEach(([id, ct]) => {
      const b = el("button", "clash-choosecard");
      b.innerHTML = `<span class="clash-chooseic">${ct.emoji}</span><span class="clash-choosename">${ct.name}</span><span class="clash-chooseblurb">${ct.blurb}</span>`;
      b.addEventListener("click", () => { ov.remove(); runContest(id); });
      grid.appendChild(b);
    });
    const surprise = el("button", "clash-choosecard clash-surprise");
    surprise.innerHTML = `<span class="clash-chooseic">🎲</span><span class="clash-choosename">Surprise me!</span><span class="clash-chooseblurb">Let fate pick the contest.</span>`;
    surprise.addEventListener("click", () => { ov.remove(); runContest(pick(Object.keys(CONTESTS))); });
    grid.appendChild(surprise);
    sheet.appendChild(grid);
    const cancel = el("button", "btn ghost", "Cancel"); cancel.addEventListener("click", () => ov.remove());
    sheet.appendChild(cancel);
    ov.appendChild(sheet);
    ov.addEventListener("click", (e) => { if (e.target === ov) ov.remove(); });
    panel.appendChild(ov);
  }

  function runContest(type) {
    const ct = CONTESTS[type]; const hs = heroes(); if (hs.length < 2) { renderHall(); return; }
    const lesson = rint(100) < 45 ? pick(LESSON_EVENTS) : null;

    const results = hs.map((c) => {
      const uses = c.uses || [];
      const has = (eff) => uses.some((u) => itemById(u) && itemById(u).effect === eff);
      // base from weighted effective stats
      let score = 0; for (const s in ct.weights) score += ct.weights[s] * statOf(c, s);
      if (has("rally")) score += 6;         // Rally Horn: all-round boost
      if (has("luck")) score += 8 + rint(8); // Luck Potion: big luck surge
      // base randomness (wild magic widens it)
      score += rint(lesson && lesson.id === "wild" ? 30 : 18);
      // 1–2 random events
      const log = [];
      const nEv = 1 + rint(2);
      for (let k = 0; k < nEv; k++) { const ev = pick(ct.events); log.push({ ...ev }); }
      // Healing Herb: cancel the worst mishap. Rabbit's Foot: flip a mishap to a boon.
      if (has("shield")) { const worst = worstIdx(log); if (worst >= 0 && log[worst].d < 0) { log[worst].t = "🌿 " + log[worst].t.replace(/^\S+\s/, "") + " — but the Healing Herb shrugs it off!"; log[worst].d = 0; } }
      if (has("reroll")) { const worst = worstIdx(log); if (worst >= 0 && log[worst].d < 0) { log[worst].t = "🐇 " + log[worst].t.replace(/^\S+\s/, "") + " — but the Rabbit's Foot turns their luck!"; log[worst].d = Math.abs(log[worst].d); } }
      log.forEach((e) => { score += e.d; });
      return { c, score: Math.max(1, Math.round(score)), log, usedUp: uses.slice() };
    });

    // Underdog's Day: biggest boost to the current lowest.
    if (lesson && lesson.id === "underdog" && results.length) {
      const low = results.reduce((a, b) => (b.score < a.score ? b : a));
      low.score += 14; low.log.push({ t: "🫶 Underdog's Day boost!", d: 14 });
    }

    results.sort((a, b) => b.score - a.score || rint(2) - 0.5);

    // Consume one-use items + record a contest played.
    results.forEach((r) => { r.c.uses = []; r.c.contests = (r.c.contests || 0) + 1; });
    // Awards (doubled on a Double Rewards day).
    const mult = lesson && lesson.id === "double" ? 2 : 1;
    const prize = [5, 3, 1];
    results.forEach((r, i) => {
      let p = (prize[i] || 0) + 1; // +1 for taking part
      if (lesson && lesson.id === "bonus") p += 1;
      p *= mult;
      r.award = p; r.c.points += p; r.c.earned += p;
    });
    // Wins + win streaks for the hall of fame.
    results.forEach((r, i) => {
      if (i === 0) { r.c.wins = (r.c.wins || 0) + 1; r.c.streak = (r.c.streak || 0) + 1; r.c.bestStreak = Math.max(r.c.bestStreak || 0, r.c.streak); }
      else r.c.streak = 0;
    });
    save();
    renderContest(type, results, lesson);
  }
  const worstIdx = (log) => { let wi = -1, wv = 0; log.forEach((e, i) => { if (e.d < wv) { wv = e.d; wi = i; } }); return wi; };

  function renderContest(type, results, lesson) {
    const ct = CONTESTS[type];
    panel.innerHTML = "";
    const wrap = el("div", "clash-arena clash-lane-" + ct.lane);
    wrap.appendChild(el("div", "dojo-toprow", `
      <span class="dojo-set">${ct.emoji} ${escapeHtml(ct.name)}</span>
      <span class="dojo-topbtns"><button class="btn ghost" id="clArenaBack">Back to hall</button></span>`));
    wrap.appendChild(el("p", "clash-arenablurb", escapeHtml(ct.blurb)));
    if (lesson) wrap.appendChild(el("div", "clash-lessonevent", lesson.t));

    const max = Math.max(...results.map((r) => r.score));
    const track = el("div", "clash-track");
    results.forEach((r, i) => {
      const lane = el("div", "clash-lanerow");
      lane.innerHTML = `<span class="clash-lanehero"><span class="clash-avatar">${KINDS[r.c.kind].emoji}</span><span class="clash-lanename">${escapeHtml(r.c.name)}</span></span>
        <span class="clash-lanetrack"><span class="clash-lanefill" style="--pct:0%"><span class="clash-lanerunner">${KINDS[r.c.kind].emoji}</span></span></span>
        <span class="clash-lanescore">—</span>`;
      track.appendChild(lane);
      // animate after insert
      setTimeout(() => {
        const fill = lane.querySelector(".clash-lanefill");
        const sc = lane.querySelector(".clash-lanescore");
        fill.style.setProperty("--pct", Math.round((r.score / max) * 100) + "%");
        if (sc) { let shown = 0; const target = r.score; const iv = setInterval(() => { shown += Math.max(1, Math.round(target / 18)); if (shown >= target) { shown = target; clearInterval(iv); } sc.textContent = shown; }, 40); }
      }, 220 + i * 90);
    });
    wrap.appendChild(track);

    // Event log + podium, revealed after the bars fill.
    const after = el("div", "clash-after");
    wrap.appendChild(after);
    panel.appendChild(wrap);
    wrap.querySelector("#clArenaBack").addEventListener("click", () => renderHall());
    fx(sound.swoosh || sound.beep);

    const revealDelay = 220 + results.length * 90 + 1100;
    setTimeout(() => {
      const champ = results[0];
      const pod = el("div", "clash-podium");
      pod.innerHTML = `<p class="clash-champttl">🏆 ${escapeHtml(champ.c.name)} ${ct.win}!</p>`;
      const medal = ["🥇", "🥈", "🥉"];
      const tbl = el("table", "clash-restable");
      tbl.innerHTML = `<thead><tr><th>#</th><th class="l">Creature</th><th>Score</th><th>Reward</th></tr></thead>`;
      const tb = el("tbody");
      results.forEach((r, i) => {
        const tr = el("tr", i === 0 ? "clash-win" : "");
        tr.innerHTML = `<td>${medal[i] || i + 1}</td><td class="l">${KINDS[r.c.kind].emoji} ${escapeHtml(r.c.name)}</td><td class="clash-rsc">${r.score}</td><td class="clash-rwd">+${r.award}</td>`;
        tb.appendChild(tr);
        if (r.log && r.log.length) { const er = el("tr", "clash-evrow"); er.innerHTML = `<td></td><td class="l" colspan="3">${r.log.map((e) => escapeHtml(e.t)).join(" ")}</td>`; tb.appendChild(er); }
      });
      tbl.appendChild(tb); pod.appendChild(tbl);
      const again = el("div", "dojo-editbtns clash-arenabtns");
      const re = el("button", "btn primary", "Back to the hall ▶"); re.addEventListener("click", () => renderHall());
      const other = el("button", "btn ghost", "Run another contest"); other.addEventListener("click", chooseContest);
      again.append(re, other); pod.appendChild(again);
      after.appendChild(pod);
      try { burst(220); } catch {}
      fx(sound.fanfare);
    }, revealDelay);
  }

  /* ============================ hall of fame (Reef Legends) ============================ */
  // Keep saved creatures valid after the re-theme: remap any old fantasy kind to
  // a sea creature, deterministically.
  function normalizeKinds() {
    const chars = classStore().chars; let changed = false;
    Object.values(chars).forEach((c) => { if (!KINDS[c.kind]) { c.kind = KIND_IDS[hashName(c.id || c.name || "x") % KIND_IDS.length]; changed = true; } });
    if (changed) save();
  }
  function renderFame() {
    normalizeKinds();
    panel.innerHTML = "";
    const wrap = el("div", "clash-hall clash-fame");
    wrap.appendChild(el("div", "dojo-toprow", `
      <span class="dojo-set">🏅 Reef Legends — ${escapeHtml(className())}</span>
      <span class="dojo-topbtns">
        <button class="btn ghost" id="clFameReset">New season</button>
        <button class="btn ghost" id="clFameBack">Back to the reef</button>
      </span>`));
    const hs = heroes();
    const played = hs.some((c) => (c.contests || 0) > 0 || (c.wins || 0) > 0);
    if (!played) {
      wrap.appendChild(el("p", "dojo-hint", "No contests yet this season. Run an end-of-lesson contest and the champions of the reef will appear here — total wins, win streaks and the points they've earned all term."));
    } else {
      const ranked = hs.slice().sort((a, b) => (b.wins || 0) - (a.wins || 0) || (b.bestStreak || 0) - (a.bestStreak || 0) || (b.earned || 0) - (a.earned || 0));
      const champ = ranked[0];
      wrap.appendChild(el("p", "clash-famecrown", champ && (champ.wins || 0) > 0
        ? `👑 ${escapeHtml(champ.name)} rules the reef — ${titleFor(champ.wins)} with ${champ.wins} win${champ.wins === 1 ? "" : "s"}!`
        : "The season is wide open — no wins yet."));
      const tbl = el("table", "clash-fametable");
      tbl.innerHTML = `<thead><tr><th>#</th><th class="l">Creature</th><th class="l">Title</th><th>🏆</th><th>🔥 best</th><th>💰 earned</th></tr></thead>`;
      const tb = el("tbody"); const medal = ["🥇", "🥈", "🥉"];
      ranked.forEach((c, i) => {
        const tr = el("tr", i === 0 && (c.wins || 0) > 0 ? "clash-win" : "");
        tr.innerHTML = `<td>${medal[i] || i + 1}</td><td class="l">${KINDS[c.kind].emoji} ${escapeHtml(c.name)}</td><td class="l clash-fametitle">${titleFor(c.wins || 0)}</td><td>${c.wins || 0}</td><td>${c.bestStreak || 0}</td><td>${c.earned || 0}</td>`;
        tb.appendChild(tr);
      });
      tbl.appendChild(tb); wrap.appendChild(tbl);
    }
    panel.appendChild(wrap);
    wrap.querySelector("#clFameBack").addEventListener("click", renderHall);
    wrap.querySelector("#clFameReset").addEventListener("click", () => {
      if (!confirm("Start a new season? This clears wins, streaks and contest counts for every creature — their points, stats and gear are kept.")) return;
      heroes().forEach((c) => { c.wins = 0; c.streak = 0; c.bestStreak = 0; c.contests = 0; });
      save(); renderFame();
    });
  }

  renderLobby();
}
