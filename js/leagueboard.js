// leagueboard.js — the /league/ page. Someone makes a league for a group chat
// and shares the link; friends join with a name; the page shows the league's
// tables: points from all of today's dailies and this week's total (the weekly
// winner), with the Deep Dive depths folded underneath.
import { saveOffer } from "./account.js?v=20261226t";
import { el, escapeHtml } from "./quizkit.js?v=20261226t";
import { ico, medal } from "./art.js?v=20261226t";
import { renderComboBoard, dailyDone, dayNumber, nextDaily } from "./dailies.js?v=20261226t";
import { myDeviceId } from "./supa.js?v=20261226t";
import { track } from "./track.js?v=20261226t";
import { renderNudges } from "./nudge.js?v=20261226t";
import { renderReminder } from "./remind.js?v=20261226t";
import { rosterMap } from "./classes.js?v=20261226t";
import {
  enabled, CODE_RE, normCode, PAGE, leagueUrl, myLeagues, inLeague, ownedLeagues, ownsLeague, forgetLeague, forgetOwnedLeague,
  leagueInfo, createLeague, joinLeague, leaveLeague, leagueRoster, removeLeagueMember, deleteLeague, standings, leagueDives,
} from "./leagues.js?v=20261226t";

const app = document.getElementById("leagueApp");
const esc = (s) => escapeHtml(String(s ?? "")).replace(/"/g, "&quot;");
const fmtM = (n) => (n | 0).toLocaleString("en-GB") + " m";

function input({ ph = "", max = 24, value = "", cls = "" } = {}) {
  const i = el("input", "dojo-input cl-input" + (cls ? " " + cls : ""));
  i.maxLength = max; i.placeholder = ph; i.value = value; i.autocomplete = "off";
  return i;
}
function field(text, inp) { const l = el("label", "cl-field"); l.append(el("span", "cl-label", esc(text)), inp); return l; }
function button(text, cls = "btn", type = "button") { const b = el("button", cls, text); b.type = type; return b; }
function fail(errEl, text, focusEl) { errEl.textContent = text; errEl.hidden = false; if (focusEl) focusEl.focus(); }

function go(code) {
  try { history.pushState(null, "", leagueUrl(code)); } catch { /* file:// */ }
  showLeague(code);
}

function start() {
  if (!app) return;
  if (!enabled) { app.innerHTML = `<p class="muted">Leagues need an internet connection.</p>`; return; }
  const q = new URLSearchParams(location.search);
  const code = normCode(q.get("c"));
  if (CODE_RE.test(code)) { showLeague(code); return; }
  const mine = myLeagues();
  if (mine.length === 1 && !q.has("new")) { showLeague(mine[0].code); return; }
  showHome();
}

/* ---------- no league open: make one, join one, or pick one of yours ---------- */

function showHome(msg = "") {
  app.innerHTML = "";
  const mine = myLeagues();
  if (mine.length) {
    const yours = el("section", "cl-card cl-yours lg-yours");
    yours.appendChild(el("h2", "cl-card-ttl", `${ico("trophy")} Your leagues`));
    const ul = el("ul", "cl-yours-list");
    mine.forEach((l) => ul.appendChild(el("li", "", `<a href="${leagueUrl(l.code)}">${esc(l.name)}</a> <span class="muted">· you're ${esc(l.me || "in it")}${ownsLeague(l.code) ? " · you made it" : ""}</span>`)));
    yours.appendChild(ul);
    const offer = saveOffer("Keep your leagues on any device");
    if (offer) yours.appendChild(offer);
    app.appendChild(yours);
  }
  const grid = el("div", "cl-home");

  const make = el("section", "cl-card cl-make lg-make");
  make.appendChild(el("h2", "cl-card-ttl", `${ico("crowd")} Make a league`));
  make.appendChild(el("p", "cl-card-sub", "Share the link and friends join with a name. No sign-up."));
  const ln = input({ ph: "e.g. The Smiths", max: 40 });
  const yn = input({ ph: "e.g. Sam" });
  const mb = button("Make the league", "btn primary", "submit");
  const merr = el("p", "cl-err"); merr.setAttribute("role", "alert");
  if (msg) merr.textContent = msg; else merr.hidden = true;
  const mf = el("form", "cl-form");
  mf.append(field("League name", ln), field("Your name in the league", yn), mb, merr);
  mf.addEventListener("submit", async (e) => {
    e.preventDefault();
    const n = ln.value.trim(), me = yn.value.trim();
    merr.hidden = true;
    if (!n) return fail(merr, "Give the league a name, like The Smiths or Office quiz team.", ln);
    if (!me) return fail(merr, "Add the name your friends know you by.", yn);
    mb.disabled = true; mb.textContent = "Making it…";
    try {
      const code = await createLeague(n);
      await joinLeague(code, me);
      track("league_create", {});
      try { history.pushState(null, "", leagueUrl(code)); } catch { /* file:// */ }
      showLeague(code, { justMade: true });
    } catch (err) { fail(merr, err.message); mb.disabled = false; mb.textContent = "Make the league"; }
  });
  make.appendChild(mf);

  const join = el("section", "cl-card cl-join lg-join");
  join.appendChild(el("h2", "cl-card-ttl", `${ico("key")} Got a code?`));
  join.appendChild(el("p", "cl-card-sub", "Type the 6-character code."));
  const codeIn = input({ ph: "e.g. K7M2QX", max: 9, cls: "cl-code-input" });
  codeIn.setAttribute("autocapitalize", "characters"); codeIn.spellcheck = false;
  const jb = button("Open the league", "btn", "submit");
  const jerr = el("p", "cl-err"); jerr.hidden = true; jerr.setAttribute("role", "alert");
  const jf = el("form", "cl-form");
  jf.append(field("League code", codeIn), jb, jerr);
  jf.addEventListener("submit", (e) => {
    e.preventDefault();
    const c = normCode(codeIn.value);
    jerr.hidden = true;
    if (!CODE_RE.test(c)) return fail(jerr, "Codes are 6 letters and numbers, like K7M2QX.", codeIn);
    go(c);
  });
  join.appendChild(jf);

  grid.append(make, join);
  app.appendChild(grid);
}

/* ---------- one league ---------- */

async function showLeague(code, { justMade = false } = {}) {
  app.innerHTML = `<p class="muted cl-loading">Loading the league…</p>`;
  let info = null;
  try { info = await leagueInfo(code); }
  catch (err) { showHome(err.message); return; }
  if (!info) {
    if (inLeague(code)) forgetLeague(code);
    if (ownsLeague(code)) forgetOwnedLeague(code);
    try { history.replaceState(null, "", PAGE); } catch { /* file:// */ }
    showHome(`There's no league with the code ${code}. Check the link you were sent, or make a new league.`);
    return;
  }
  try { if (normCode(new URLSearchParams(location.search).get("c")) !== code) history.replaceState(null, "", leagueUrl(code)); } catch { /* file:// */ }
  const roster = (await leagueRoster(code, { fresh: true })) || [];
  const meId = myDeviceId();
  const meRow = roster.find((m) => m.device_id === meId) || null;
  const owner = ownsLeague(code);
  if (inLeague(code) && !meRow) forgetLeague(code);   // removed by the maker
  track("league_view", { member: meRow ? 1 : 0, owner: owner ? 1 : 0, size: roster.length });

  app.innerHTML = "";
  const head = el("section", "cl-head");
  head.innerHTML = `<p class="cl-eyebrow">Friend league</p><h2 class="cl-name">${esc(info.name)}</h2>`
    + `<p class="cl-meta">${roster.length} ${roster.length === 1 ? "player" : "players"} · code <b class="cl-code">${code}</b></p>`;
  app.appendChild(head);

  app.appendChild(meRow ? memberBar(code, info, meRow) : joinBar(code, info));
  if (meRow || owner) app.appendChild(inviteBox(code, info, justMade || roster.length < 2));

  const combo = el("section", "lg-combo"), cm = el("div", "cl-boards dl-board-mount"), after = el("div");
  combo.append(cm, after);
  app.appendChild(combo);
  const only = rosterMap(roster);
  renderComboBoard(cm, { only, idPrefix: "lg", tabKey: "spindeck.lgBoardTab", label: info.name, limit: 50, group: "league" }).then(({ rows }) => {
    const played = new Set(rows.map((r) => r.key)), waiting = [...only].filter(([k]) => !played.has(k)).map(([, n]) => n);
    const wait = el("p", "muted lg-waiting", `Still to play today: ${waiting.map(esc).join(", ")}`);
    if (rows.length && waiting.length) after.appendChild(wait);
    if (!meRow) return;
    // Dived already? Then the ones who haven't are a tap to nudge, which says it better.
    const ng = el("div", "ng-mount"); after.appendChild(ng);
    renderNudges(ng, { source: "league", code, max: 30 }).then((n) => { if (n) wait.remove(); }).catch(() => {});
    const next = nextDaily("", dailyDone());
    after.appendChild(el("p", "lg-cta", next ? `<a class="btn primary" href="${next.href}">${played.has("d:" + meId) ? "Next:" : "Play"} ${esc(next.short)} ▸</a>` : `<a class="btn ghost" href="/daily/">All of today's dailies done ✓</a>`));
    const rm = el("div", "rm-mount"); after.appendChild(rm); renderReminder(rm, { source: "league", friends: true });
  }).catch(() => {});

  // Just the Deep Dive, for anyone who wants the depths.
  const dive = el("details", "lg-dive");
  dive.appendChild(el("summary", "", `${ico("down")} Deep Dive depths`));
  dive.addEventListener("toggle", () => { if (dive.open && dive.children.length < 2) renderDiveTables(dive, roster, meId).catch(() => {}); });
  app.appendChild(dive);

  if (owner) app.appendChild(makerPanel(code, info, roster));

  const offer = meRow && saveOffer("Keep your leagues on any device");
  if (offer) app.appendChild(offer);

  const others = myLeagues().filter((l) => l.code !== code);
  const more = el("p", "cl-more muted");
  more.innerHTML = (others.length ? `Your other leagues: ${others.map((l) => `<a href="${leagueUrl(l.code)}">${esc(l.name)}</a>`).join(" · ")} · ` : "") + `<a href="${PAGE}?new=1">Make another league</a>`;
  app.appendChild(more);
}

function memberBar(code, info, meRow) {
  const bar = el("div", "cl-me");
  const draw = () => {
    bar.innerHTML = "";
    bar.appendChild(el("span", "cl-me-txt", `You're in this league as <b>${esc(meRow.name)}</b>.`));
    const rn = button("Change name", "btn ghost cl-small");
    const lv = button("Leave", "btn ghost cl-small");
    rn.addEventListener("click", rename);
    lv.addEventListener("click", async () => {
      if (!confirm(`Leave ${info.name}? Your scores stay on the main boards.`)) return;
      lv.disabled = true;
      await leaveLeague(code);
      showLeague(code);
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
      try { await joinLeague(code, v); showLeague(code); }
      catch (ex) { fail(err, ex.message); save.disabled = false; }
    });
    f.append(field("Your name in this league", n), save, cancel, err);
    bar.appendChild(f);
    n.focus(); n.select();
  };
  draw();
  return bar;
}

function joinBar(code, info) {
  const f = el("form", "cl-me cl-joinbar lg-joinbar");
  f.appendChild(el("p", "cl-me-txt", `You've been invited to <b>${esc(info.name)}</b>. Join with the name your friends know you by, then play any of today's dailies to get on the table.`));
  const n = input({ ph: "e.g. Sam" });
  const b = button("Join the league", "btn primary", "submit");
  const err = el("p", "cl-err"); err.hidden = true; err.setAttribute("role", "alert");
  f.append(field("Your name", n), b, err);
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = n.value.trim();
    if (!v) return fail(err, "Add a name first.", n);
    b.disabled = true; b.textContent = "Joining…";
    try { await joinLeague(code, v); track("league_join", {}); showLeague(code); }
    catch (ex) { fail(err, ex.message); b.disabled = false; b.textContent = "Join the league"; }
  });
  return f;
}

function inviteBox(code, info, open) {
  const box = el("details", "lg-invite");
  box.open = open;
  box.appendChild(el("summary", "", `${ico("crowd")} Invite friends`));
  const link = `${location.origin}${leagueUrl(code)}`;
  const text = `Join my league "${info.name}" on SpinDecks. A few quick puzzles a day, and the most points this week wins.`;
  const body = el("div", "lg-invite-body");
  body.appendChild(el("p", "", "Send this link to your group chat. Friends tap it, type a name, and they're in."));
  const row = el("div", "cl-share-row");
  const li = input({ value: link, max: 200, cls: "cl-link" }); li.readOnly = true;
  const share = button(`${ico("crowd")} Share the link`, "btn primary");
  share.addEventListener("click", async () => {
    track("league_invite", { how: navigator.share ? "share" : "copy" });
    try { if (navigator.share) { await navigator.share({ title: info.name, text, url: link }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(`${text} ${link}`); share.textContent = "Copied ✓"; }
    catch { li.select(); share.textContent = "Press Ctrl+C"; }
    setTimeout(() => { share.innerHTML = `${ico("crowd")} Share the link`; }, 2000);
  });
  const copy = button("Copy link", "btn ghost");
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(link); copy.textContent = "Copied ✓"; }
    catch { li.select(); copy.textContent = "Press Ctrl+C"; }
    setTimeout(() => { copy.textContent = "Copy link"; }, 2000);
  });
  row.append(li, share, copy);
  body.appendChild(row);
  box.appendChild(body);
  return box;
}

function makerPanel(code, info, roster) {
  const box = el("details", "cl-teach lg-maker");
  box.appendChild(el("summary", "", `${ico("key")} League settings`));
  box.appendChild(el("p", "cl-teach-h", `Players (${roster.length})`));
  if (!roster.length) box.appendChild(el("p", "muted", "No one has joined yet."));
  const ul = el("ul", "cl-roster");
  roster.forEach((m) => {
    const liEl = el("li", "cl-roster-row");
    liEl.appendChild(el("span", "cl-roster-name", esc(m.name)));
    const rm = button("Remove", "btn ghost cl-small");
    rm.setAttribute("aria-label", `Remove ${m.name}`);
    rm.addEventListener("click", async () => {
      if (!confirm(`Remove ${m.name} from ${info.name}?`)) return;
      rm.disabled = true;
      try { await removeLeagueMember(code, m.device_id); showLeague(code); }
      catch (ex) { alert(ex.message); rm.disabled = false; }
    });
    liEl.appendChild(rm);
    ul.appendChild(liEl);
  });
  box.appendChild(ul);
  const foot = el("div", "cl-teach-foot");
  foot.appendChild(el("p", "muted", "Only this browser can remove names or delete the league: its key isn't stored anywhere else. Anyone with the link can see the table."));
  const del = button("Delete this league", "btn ghost cl-small cl-danger");
  del.addEventListener("click", async () => {
    if (!confirm(`Delete ${info.name}? The league and its list of names go for good. Everyone's scores stay on the main boards.`)) return;
    del.disabled = true;
    try { await deleteLeague(code); track("league_delete", {}); try { history.replaceState(null, "", PAGE); } catch {} showHome(); }
    catch (ex) { alert(ex.message); del.disabled = false; }
  });
  foot.appendChild(del);
  box.appendChild(foot);
  return box;
}

/* ---------- the Deep Dive depths (folded): today, this week, last week's deepest ---------- */

const rowHtml = (i, name, score, extra, me) =>
  `<div class="lb-row dl-combo-row${me ? " me" : ""}"><span class="lb-rank">${i < 3 ? medal(i + 1) : i + 1 + "."}</span><span class="lb-name">${esc(name)}${extra ? ` <span class="muted lg-extra">${extra}</span>` : ""}</span><span class="lb-score">${score}</span></div>`;

async function renderDiveTables(mount, roster, meId) {
  const names = new Map(roster.map((m) => [m.device_id, m.name]));
  const wrap = el("div", "lg-tables");
  wrap.innerHTML = `<p class="muted lb-empty">Loading the tables…</p>`;
  mount.appendChild(wrap);
  const st = standings(await leagueDives(roster), roster);
  wrap.innerHTML = "";

  // Last week's winner, when there was one.
  if (st.lastWeek.length) {
    const w = st.lastWeek[0];
    const ban = el("p", "lg-winner");
    ban.innerHTML = `${ico("trophy")} <span>Deepest last week: <b>${esc(names.get(w.device_id) || "A diver")}</b> with ${fmtM(w.total)} from ${w.days} ${w.days === 1 ? "dive" : "dives"}.</span>`;
    wrap.appendChild(ban);
  }

  // Today.
  const t = el("section", "lb dl-combo lg-table");
  t.appendChild(el("p", "lb-ttl", `${ico("down")} Today's Deep Dive <span class="muted lg-day">#${dayNumber()}</span>`));
  const tl = el("div", "lb-list dl-combo-list");
  if (!st.today.length) tl.appendChild(el("p", "muted lb-empty", "No one has dived today yet. Be the first."));
  st.today.forEach((r, i) => { tl.insertAdjacentHTML("beforeend", rowHtml(i, names.get(r.device_id), fmtM(r.depth), "", r.device_id === meId)); });
  t.appendChild(tl);
  const dived = new Set(st.today.map((r) => r.device_id));
  const waiting = roster.filter((m) => !dived.has(m.device_id));
  if (waiting.length && st.today.length) t.appendChild(el("p", "muted lg-waiting", `Still to dive: ${waiting.map((m) => esc(m.name)).join(", ")}`));
  wrap.appendChild(t);

  // This week.
  const wk = el("section", "lb dl-combo lg-table");
  wk.appendChild(el("p", "lb-ttl", `${ico("calendar")} This week`));
  wk.appendChild(el("p", "muted dl-combo-sub", `Daily dives added up since Monday.`));
  const wl = el("div", "lb-list dl-combo-list");
  if (!st.week.length) wl.appendChild(el("p", "muted lb-empty", "No daily dives this week yet."));
  st.week.forEach((r, i) => { wl.insertAdjacentHTML("beforeend", rowHtml(i, names.get(r.device_id), fmtM(r.total), `${r.days} ${r.days === 1 ? "dive" : "dives"}`, r.device_id === meId)); });
  wk.appendChild(wl);
  wrap.appendChild(wk);
}

window.addEventListener("popstate", start);
start();
