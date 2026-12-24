// classboard.js — the /class-leaderboard/ page. Teachers make a class board and
// get a code; pupils join with the code and a first name or nickname; the page
// then shows that class's boards: today's and this week's Daily Champion points,
// and each player's deepest Deep Dive this week at each level (KS3, GCSE, A-level).
import { el, escapeHtml } from "./quizkit.js?v=20261224c";
import { ico, medal } from "./art.js?v=20261224c";
import { renderComboBoard } from "./dailies.js?v=20261224c";
import { myDeviceId } from "./supa.js?v=20261224c";
import { track } from "./track.js?v=20261224c";
import {
  enabled, CODE_RE, normCode, PAGE, classUrl, myClass, forgetMyClass, ownedClasses, ownsClass, forgetOwned,
  classInfo, createClass, joinClass, leaveClass, classRoster, rosterMap, removeMember, deleteClass,
  classDives, bestDives, weekStartIso, DIVE_LEVELS,
} from "./classes.js?v=20261224c";

const app = document.getElementById("classApp");
const esc = (s) => escapeHtml(String(s ?? "")).replace(/"/g, "&quot;");
const LEVEL_HREF = { daily: "/deep-dive/", "ks3-random": "/ks3-maths-krillion/", "gcse-random": "/gcse-maths-krillion/", "alevel-random": "/a-level-maths-krillion/", "newyear-random": "/new-year-maths-quiz/", random: "/deep-dive/" };
const LEVEL_KEY = "spindeck.clDiveLevel";

function input({ ph = "", max = 24, value = "", cls = "" } = {}) {
  const i = el("input", "dojo-input cl-input" + (cls ? " " + cls : ""));
  i.maxLength = max; i.placeholder = ph; i.value = value; i.autocomplete = "off";
  return i;
}
function field(text, inp) { const l = el("label", "cl-field"); l.append(el("span", "cl-label", esc(text)), inp); return l; }
function button(text, cls = "btn", type = "button") { const b = el("button", cls, text); b.type = type; return b; }
function fail(errEl, text, focusEl) { errEl.textContent = text; errEl.hidden = false; if (focusEl) focusEl.focus(); }

function go(code) {
  try { history.pushState(null, "", classUrl(code)); } catch { /* file:// */ }
  showClass(code);
}

function start() {
  if (!app) return;
  if (!enabled) { app.innerHTML = `<p class="muted">Class leaderboards need an internet connection.</p>`; return; }
  const q = new URLSearchParams(location.search);
  const code = normCode(q.get("c"));
  if (CODE_RE.test(code)) { showClass(code); return; }
  const mine = myClass();
  if (mine && !q.has("new")) { showClass(mine.code); return; }
  showHome();
}

/* ---------- no class yet: join one or make one ---------- */

function showHome(msg = "") {
  app.innerHTML = "";
  const grid = el("div", "cl-home");

  const join = el("section", "cl-card cl-join");
  join.appendChild(el("h2", "cl-card-ttl", `${ico("crowd")} Join your class`));
  join.appendChild(el("p", "cl-card-sub", "Your teacher will give you a 6-character code."));
  const codeIn = input({ ph: "e.g. K7M2QX", max: 9, cls: "cl-code-input" });
  codeIn.setAttribute("autocapitalize", "characters"); codeIn.spellcheck = false;
  const nameIn = input({ ph: "e.g. Sam B" });
  const jb = button("Join the class", "btn primary", "submit");
  const jerr = el("p", "cl-err"); jerr.setAttribute("role", "alert");
  if (msg) jerr.textContent = msg; else jerr.hidden = true;
  const jf = el("form", "cl-form");
  jf.append(field("Class code", codeIn), field("Your first name or a nickname", nameIn), jb, jerr);
  jf.addEventListener("submit", async (e) => {
    e.preventDefault();
    const c = normCode(codeIn.value), n = nameIn.value.trim();
    jerr.hidden = true;
    if (!CODE_RE.test(c)) return fail(jerr, "Codes are 6 letters and numbers, like K7M2QX.", codeIn);
    if (!n) return fail(jerr, "Add your first name or a nickname.", nameIn);
    jb.disabled = true; jb.textContent = "Joining…";
    try { await joinClass(c, n); track("class_join", { from: "home" }); go(c); }
    catch (err) { fail(jerr, err.message); jb.disabled = false; jb.textContent = "Join the class"; }
  });
  join.appendChild(jf);

  const make = el("section", "cl-card cl-make");
  make.appendChild(el("h2", "cl-card-ttl", `${ico("trophy")} Teachers: make a class board`));
  make.appendChild(el("p", "cl-card-sub", "No sign-up and no emails. You get a code to give the class, and this browser keeps the key that lets you manage it."));
  const cn = input({ ph: "e.g. 8X3 maths", max: 40 });
  const mb = button("Make the class board", "btn", "submit");
  const merr = el("p", "cl-err"); merr.hidden = true; merr.setAttribute("role", "alert");
  const mf = el("form", "cl-form");
  mf.append(field("Class name", cn), mb, merr);
  mf.addEventListener("submit", async (e) => {
    e.preventDefault();
    const n = cn.value.trim();
    merr.hidden = true;
    if (!n) return fail(merr, "Give the class a name, like 8X3 maths.", cn);
    mb.disabled = true; mb.textContent = "Making it…";
    try { const code = await createClass(n); track("class_create", {}); go(code); }
    catch (err) { fail(merr, err.message); mb.disabled = false; mb.textContent = "Make the class board"; }
  });
  make.appendChild(mf);

  grid.append(join, make);
  app.appendChild(grid);

  const mine = myClass();
  const own = Object.entries(ownedClasses()).filter(([code]) => !mine || code !== mine.code);
  if (mine || own.length) {
    const yours = el("section", "cl-card cl-yours");
    yours.appendChild(el("h2", "cl-card-ttl", "Your class boards"));
    const ul = el("ul", "cl-yours-list");
    if (mine) ul.appendChild(el("li", "", `<a href="${classUrl(mine.code)}">${esc(mine.name)}</a> <span class="muted">· you're in it${ownsClass(mine.code) ? " and made it" : ""}</span>`));
    own.forEach(([code, o]) => ul.appendChild(el("li", "", `<a href="${classUrl(code)}">${esc(o.name || code)}</a> <span class="muted">· you made it · ${code}</span>`)));
    yours.appendChild(ul);
    app.appendChild(yours);
  }
}

/* ---------- one class ---------- */

async function showClass(code) {
  app.innerHTML = `<p class="muted cl-loading">Loading the class…</p>`;
  let info = null;
  try { info = await classInfo(code); }
  catch (err) { showHome(err.message); return; }
  if (!info) {
    const mine = myClass();
    if (mine && mine.code === code) forgetMyClass();
    if (ownsClass(code)) forgetOwned(code);
    try { history.replaceState(null, "", PAGE); } catch { /* file:// */ }
    showHome(`There's no class with the code ${code}. Check it with your teacher.`);
    return;
  }
  try { if (normCode(new URLSearchParams(location.search).get("c")) !== code) history.replaceState(null, "", classUrl(code)); } catch { /* file:// */ }
  const roster = (await classRoster(code, { fresh: true })) || [];
  const meId = myDeviceId();
  const meRow = roster.find((m) => m.device_id === meId) || null;
  const owner = ownsClass(code);
  const mine = myClass();
  if (mine && mine.code === code && !meRow) forgetMyClass();   // the teacher removed us
  track("class_view", { member: meRow ? 1 : 0, owner: owner ? 1 : 0, size: roster.length });

  app.innerHTML = "";
  const head = el("section", "cl-head");
  head.innerHTML = `<p class="cl-eyebrow">Class leaderboard</p><h2 class="cl-name">${esc(info.name)}</h2>`
    + `<p class="cl-meta">${roster.length} ${roster.length === 1 ? "player" : "players"} · code <b class="cl-code">${code}</b></p>`;
  app.appendChild(head);

  app.appendChild(meRow ? memberBar(code, info, meRow) : joinBar(code, info, owner));
  if (owner) app.appendChild(teacherPanel(code, info, roster));

  const cta = el("div", "cl-cta");
  cta.innerHTML = `<a class="btn primary" href="/daily/">Play today's dailies</a>`
    + `<span class="cl-cta-dives">Practice dives: <a href="/ks3-maths-krillion/">KS3</a> · <a href="/gcse-maths-krillion/">GCSE</a> · <a href="/a-level-maths-krillion/">A-level</a></span>`;
  app.appendChild(cta);

  const boards = el("div", "cl-boards dl-board-mount");
  app.appendChild(boards);
  renderComboBoard(boards, { only: rosterMap(roster), idPrefix: "cl", tabKey: "spindeck.clBoardTab", label: info.name, limit: 80 }).catch(() => {});

  const dives = el("section", "cl-dives");
  app.appendChild(dives);
  renderDives(dives, roster, meId).catch(() => {});

  const more = el("p", "cl-more muted");
  more.innerHTML = `<a href="${PAGE}?new=1">Join or make another class</a>`;
  app.appendChild(more);
}

function memberBar(code, info, meRow) {
  const bar = el("div", "cl-me");
  const draw = () => {
    bar.innerHTML = "";
    bar.appendChild(el("span", "cl-me-txt", `You're in this class as <b>${esc(meRow.name)}</b>.`));
    const rn = button("Change name", "btn ghost cl-small");
    const lv = button("Leave", "btn ghost cl-small");
    rn.addEventListener("click", rename);
    lv.addEventListener("click", async () => {
      if (!confirm(`Leave ${info.name}? Your scores stay on the main boards.`)) return;
      lv.disabled = true;
      await leaveClass();
      showClass(code);
    });
    bar.append(rn, lv);
  };
  const rename = () => {
    bar.innerHTML = "";
    const f = el("form", "cl-inline");
    const n = input({ value: meRow.name });
    const save = button("Save", "btn primary cl-small", "submit");
    const cancel = button("Cancel", "btn ghost cl-small");
    const err = el("p", "cl-err"); err.hidden = true; err.setAttribute("role", "alert");
    cancel.addEventListener("click", draw);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = n.value.trim();
      if (!v) return fail(err, "Your name needs at least one character.", n);
      save.disabled = true;
      try { await joinClass(code, v); showClass(code); }
      catch (ex) { fail(err, ex.message); save.disabled = false; }
    });
    f.append(field("Your name in this class", n), save, cancel, err);
    bar.appendChild(f);
    n.focus(); n.select();
  };
  draw();
  return bar;
}

function joinBar(code, info, owner) {
  const f = el("form", "cl-me cl-joinbar");
  const mine = myClass();
  const lead = owner ? "Playing too? Join with your name to get on the board." : `Join <b>${esc(info.name)}</b> to get on this board.`;
  f.appendChild(el("p", "cl-me-txt", lead + (mine && mine.code !== code ? ` <span class="muted">(You'll leave ${esc(mine.name)}: you can be in one class at a time.)</span>` : "")));
  const n = input({ ph: "e.g. Sam B" });
  const b = button("Join", "btn primary", "submit");
  const err = el("p", "cl-err"); err.hidden = true; err.setAttribute("role", "alert");
  f.append(field("Your first name or a nickname", n), b, err);
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = n.value.trim();
    if (!v) return fail(err, "Add your first name or a nickname.", n);
    b.disabled = true; b.textContent = "Joining…";
    try { await joinClass(code, v); track("class_join", { from: "class" }); showClass(code); }
    catch (ex) { fail(err, ex.message); b.disabled = false; b.textContent = "Join"; }
  });
  return f;
}

function teacherPanel(code, info, roster) {
  const box = el("details", "cl-teach");
  box.open = roster.length < 3;
  box.appendChild(el("summary", "", `${ico("key")} Teacher tools`));
  const link = `${location.origin}${classUrl(code)}`;
  const share = el("div", "cl-share");
  share.appendChild(el("p", "", `Pupils go to <b>${esc(location.host)}${PAGE}</b> and enter the code <b class="cl-code">${code}</b>, or open this link:`));
  const row = el("div", "cl-share-row");
  const li = input({ value: link, max: 200, cls: "cl-link" }); li.readOnly = true;
  const copy = button("Copy link", "btn");
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(link); copy.textContent = "Copied ✓"; }
    catch { li.select(); copy.textContent = "Press Ctrl+C"; }
    setTimeout(() => { copy.textContent = "Copy link"; }, 2000);
  });
  const big = button("Show the code on the board", "btn ghost");
  big.addEventListener("click", () => showBigCode(code, info.name));
  row.append(li, copy, big);
  share.appendChild(row);
  box.appendChild(share);

  box.appendChild(el("p", "cl-teach-h", `Players (${roster.length})`));
  if (!roster.length) box.appendChild(el("p", "muted", "No one has joined yet. Names appear here as pupils join."));
  const ul = el("ul", "cl-roster");
  roster.forEach((m) => {
    const liEl = el("li", "cl-roster-row");
    liEl.appendChild(el("span", "cl-roster-name", esc(m.name)));
    const rm = button("Remove", "btn ghost cl-small");
    rm.setAttribute("aria-label", `Remove ${m.name}`);
    rm.addEventListener("click", async () => {
      if (!confirm(`Remove ${m.name} from ${info.name}?`)) return;
      rm.disabled = true;
      try { await removeMember(code, m.device_id); showClass(code); }
      catch (ex) { alert(ex.message); rm.disabled = false; }
    });
    liEl.appendChild(rm);
    ul.appendChild(liEl);
  });
  box.appendChild(ul);

  const foot = el("div", "cl-teach-foot");
  foot.appendChild(el("p", "muted", "Only this browser can remove names or delete the class: its key isn't stored anywhere else. Anyone with the code can see the board, so ask pupils to use a first name and initial or a nickname."));
  const del = button("Delete this class", "btn ghost cl-small cl-danger");
  del.addEventListener("click", async () => {
    if (!confirm(`Delete ${info.name}? The class board and its list of names go for good. Everyone's scores stay on the main boards.`)) return;
    del.disabled = true;
    try { await deleteClass(code); track("class_delete", {}); try { history.replaceState(null, "", PAGE); } catch {} showHome(); }
    catch (ex) { alert(ex.message); del.disabled = false; }
  });
  foot.appendChild(del);
  box.appendChild(foot);
  return box;
}

function showBigCode(code, name) {
  const ov = el("div", "cl-big");
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", "Class code");
  ov.innerHTML = `<p class="cl-big-name">${esc(name)}</p>`
    + `<p class="cl-big-how">Go to <b>${esc(location.host)}${PAGE}</b><br>and enter the code</p>`
    + `<p class="cl-big-code" aria-label="${code.split("").join(" ")}">${code}</p>`;
  const done = button("Done", "btn primary cl-big-close");
  ov.appendChild(done);
  const close = () => { ov.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  done.addEventListener("click", close);
  ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
  document.addEventListener("keydown", onKey);
  document.body.appendChild(ov);
  done.focus();
}

/* ---------- the class's dives this week, by level ---------- */

async function renderDives(mount, roster, meId) {
  const box = el("div", "lb dl-combo cl-dive-box");
  box.appendChild(el("p", "lb-ttl", `${ico("down")} Deep Dive this week`));
  box.appendChild(el("p", "muted dl-combo-sub", "Each player's deepest dive since Monday, at each level."));
  const levels = el("div", "cl-levels");
  levels.setAttribute("role", "group");
  levels.setAttribute("aria-label", "Dive level");
  const list = el("div", "lb-list dl-combo-list");
  list.appendChild(el("p", "muted lb-empty", "Loading…"));
  box.append(levels, list);
  mount.appendChild(box);

  const rows = await classDives(roster, weekStartIso());
  const names = new Map(roster.map((m) => [m.device_id, m.name]));
  const count = (mode) => new Set(rows.filter((r) => r.mode === mode).map((r) => r.device_id)).size;
  let saved = "";
  try { saved = localStorage.getItem(LEVEL_KEY) || ""; } catch { /* private mode */ }
  let pick = DIVE_LEVELS.some(([m]) => m === saved) && count(saved) ? saved : "";
  if (!pick) pick = DIVE_LEVELS.map(([m]) => m).sort((a, b) => count(b) - count(a))[0];

  const btns = {};
  const draw = (mode) => {
    pick = mode;
    try { localStorage.setItem(LEVEL_KEY, mode); } catch { /* private mode */ }
    Object.entries(btns).forEach(([m, b]) => b.setAttribute("aria-pressed", m === mode ? "true" : "false"));
    list.innerHTML = "";
    const ranked = bestDives(rows, mode).filter((r) => names.has(r.device_id));
    const label = DIVE_LEVELS.find(([m]) => m === mode)[1];
    if (!ranked.length) {
      list.appendChild(el("p", "muted lb-empty", `No ${esc(label)} dives from the class this week yet. <a href="${LEVEL_HREF[mode]}">Go for a dive →</a>`));
      return;
    }
    ranked.forEach((r, i) => {
      const row = el("div", "lb-row dl-combo-row" + (r.device_id === meId ? " me" : ""));
      row.innerHTML = `<span class="lb-rank">${i < 3 ? medal(i + 1) : i + 1 + "."}</span><span class="lb-name">${esc(names.get(r.device_id))}</span><span class="lb-score">${r.depth} m</span>`;
      list.appendChild(row);
    });
  };
  DIVE_LEVELS.forEach(([mode, label]) => {
    const n = count(mode);
    const b = button(`${esc(label)}${n ? ` <span class="cl-level-n">${n}</span>` : ""}`, "cl-level");
    b.addEventListener("click", () => draw(mode));
    btns[mode] = b;
    levels.appendChild(b);
  });
  draw(pick);
}

window.addEventListener("popstate", start);
start();
