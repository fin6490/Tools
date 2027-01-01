// remind.js — the opt-in daily reminder. Two ways:
//  · Notifications (Web Push): the browser subscribes with our public VAPID key,
//    and the subscription, the chosen hour and the time zone go to push_subs via
//    push_subscribe(). The daily-reminders Edge Function sends one message a day at
//    that hour, skipped if this device has already played today's daily.
//  · Calendar: a recurring daily event, as a file (/reminders/spindecks-daily-HH.ics)
//    for Apple and Outlook, or a ready-filled Google Calendar event. For browsers
//    without push (iPhone Safari unless SpinDecks is on the Home Screen).
// The card offers one tap, picked for the browser: notifications where they work
// (Android, desktop, iPhone Home Screen app), the Calendar app on iPhone Safari,
// Google Calendar on Android and Chromebooks. Other options sit one tap behind.
// Nothing is sent or stored until the player chooses one.
import { el, escapeHtml } from "./quizkit.js?v=20270101a";
import { QUIET } from "./busy.js?v=20270101a";
import { SUPABASE_ENABLED } from "./supa-config.js?v=20270101a";
import { pushSubscribe, pushUnsubscribe, myDeviceId, logDiveStep } from "./supa.js?v=20270101a";
import { ico } from "./art.js?v=20270101a";
import { track } from "./track.js?v=20270101a";

// Counted anonymously with the other steps after a dive: 14 asked for notifications,
// 15 they're on, 16 refused or failed, 17 took the calendar instead.
const mark = (step) => logDiveStep({ day: Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1, mode: "daily", step, outcome: "next" });

export const VAPID_PUBLIC = "BFPov7zfGERfUY9JyaRXsFZuaRigfgguSEiQ3SnW02Je2YHOmagr-9Ot6xaQ3HctMNQWmQzeio5v6SMbKLbJ4RA";
const KEY = "spindeck.reminder";
const HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 06:00–22:00
const pad = (h) => String(h).padStart(2, "0");
const read = () => { try { const r = JSON.parse(localStorage.getItem(KEY) || "null"); return r && r.on ? r : null; } catch { return null; } };
const write = (v) => { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* private mode */ } };
const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London"; } catch { return "Europe/London"; } };
const isIOS = () => /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
export const canPush = () => SUPABASE_ENABLED && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const icsHref = (h) => `/reminders/spindecks-daily-${pad(h)}.ics`;
// Google Calendar: a ready-filled daily event, starting tomorrow at that hour in
// the player's own time zone. School Chromebooks and Android phones live here.
const googleFirst = () => /Android|CrOS/.test(navigator.userAgent);
function gcalHref(h) {
  const d = new Date(); d.setDate(d.getDate() + 1);
  const ymd = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const p = new URLSearchParams({
    action: "TEMPLATE", text: QUIET ? "SpinDecks: today's puzzles" : "SpinDecks: where did I finish?", dates: `${ymd}T${pad(h)}0000/${ymd}T${pad(h)}1500`, ctz: zone(),
    recur: "RRULE:FREQ=DAILY", details: (QUIET ? "See what everyone said yesterday" : "See where yesterday's dive finished") + ", then play today's three: https://spindecks.app/daily/?r=2",
  });
  return "https://calendar.google.com/calendar/render?" + p.toString();
}
const unb64u = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; };
const defaultHour = () => { const h = new Date().getHours(); return Math.min(21, Math.max(7, h)); };
function hourSelect(cur) {
  const sel = el("select", "dojo-input rm-sel");
  sel.setAttribute("aria-label", "Reminder time");
  HOURS.forEach((h) => { const o = document.createElement("option"); o.value = String(h); o.textContent = `${pad(h)}:00`; if (h === cur) o.selected = true; sel.appendChild(o); });
  return sel;
}
// iPhone Safari opens a calendar file in the Calendar app's "add" sheet; with a
// download attribute it would save it to Files instead.
const calLink = (a, h) => { a.href = icsHref(h); if (isIOS()) a.removeAttribute("download"); else a.setAttribute("download", `spindecks-daily-${pad(h)}.ics`); };

async function swReg() {
  let reg = await navigator.serviceWorker.getRegistration();
  if (!reg) reg = await navigator.serviceWorker.register("/sw.js");
  if (!reg.active) await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 8000))]);
  return (await navigator.serviceWorker.getRegistration()) || reg;
}

// The player id on this device has changed (playersync.js): tell the reminder, so
// it still knows when today's puzzle has been played.
export async function movePush() {
  const r = read();
  if (!r || r.on !== "push" || !canPush()) return;
  const reg = await navigator.serviceWorker.getRegistration(), sub = reg && await reg.pushManager.getSubscription();
  if (!sub) return;
  const j = sub.toJSON();
  await pushSubscribe({ endpoint: j.endpoint, p256dh: j.keys && j.keys.p256dh, auth: j.keys && j.keys.auth, hour: r.hour, tz: zone(), device: myDeviceId() });
}

// Ask, subscribe and register. Resolves { ok } or { ok: false, why }.
async function turnOnPush(hour) {
  mark(14);
  const r = await askPush(hour);
  mark(r.ok ? 15 : 16);
  return r;
}
async function askPush(hour) {
  if (Notification.permission === "denied") return { ok: false, why: "blocked" };
  const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (perm !== "granted") return { ok: false, why: perm === "denied" ? "blocked" : "dismissed" };
  try {
    const reg = await swReg();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(VAPID_PUBLIC) });
    const j = sub.toJSON();
    const ok = await pushSubscribe({ endpoint: j.endpoint, p256dh: j.keys && j.keys.p256dh, auth: j.keys && j.keys.auth, hour, tz: zone(), device: myDeviceId() });
    if (!ok) return { ok: false, why: "server" };
    write({ on: "push", hour, endpoint: j.endpoint, t: Date.now() });
    return { ok: true };
  } catch { return { ok: false, why: "failed" }; }
}
async function turnOff() {
  const r = read();
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
    const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
    const ep = (sub && sub.endpoint) || (r && r.endpoint);
    if (ep) await pushUnsubscribe(ep);
    if (sub) await sub.unsubscribe();
  } catch { /* offline: the server drops it when the push service says it's gone */ }
  write(null);
}

// One small button beside the egg a dive leaves: the best way for this browser, in
// one tap. The card with the other ways is further down, under tomorrow's countdown,
// and most people have moved on to the next puzzle before they get to it.
function renderMini(mount, source) {
  const push = canPush();
  if (read() || (push && Notification.permission === "denied")) return;
  miniButton(mount, source, push);
}
function miniButton(mount, source, push, label = "Tell me") {
  const hour = defaultHour(), how = push ? "push" : googleFirst() ? "google" : "calendar";
  const b = el(push ? "button" : "a", "btn ghost rm-mini", `${ico(push ? "bell" : "calendar", "rm-ico")} ${label}`);
  b.setAttribute("aria-label", push ? "Tell me when it hatches" : "Put it in my calendar");
  const on = () => {
    track("reminder_on", { method: how, hour, source, quick: 1 });
    mount.innerHTML = `<small class="rm-mini-on" role="status">${ico(push ? "bell" : "calendar", "rm-ico")} ${pad(hour)}:00<span class="sr-only"> reminder set</span></small>`;
    window.dispatchEvent(new Event("sd:reminder"));
  };
  if (push) {
    b.type = "button";
    b.addEventListener("click", async () => {
      b.disabled = true; track("reminder_open", { source, quick: 1 });
      const r = await turnOnPush(hour);
      // Notifications turned down: the calendar can do it instead.
      if (r.ok) on(); else { b.remove(); miniButton(mount, source, false, "Calendar"); }
    });
  } else {
    if (how === "google") { b.href = gcalHref(hour); b.target = "_blank"; b.rel = "noopener"; } else calLink(b, hour);
    // The link has to be there still when the browser follows it.
    b.addEventListener("click", () => { mark(17); write({ on: "calendar", hour, t: Date.now() }); setTimeout(on, 400); });
  }
  mount.appendChild(b);
}

// The reminder card, worded as what players want from it: where they finished.
// `source` names where it sits (for the analytics event); `result: false` is for
// someone who hasn't played yet, so there's no place to tell them about.
// `friends` is the league page's: only where notifications work and aren't on yet.
// `egg`: there's one waiting (sw.js puts it at the top of the message). `mini`: just
// the small button.
export function renderReminder(mount, { source = "", result = true, friends = false, egg = false, mini = false } = {}) {
  if (mini) { if (mount) renderMini(mount, source); return; }
  if (friends && (!canPush() || read() || Notification.permission === "denied")) return;
  const ask = friends ? "Let friends nudge me" : egg ? "Tell me when it hatches" : result ? "Tell me where I finished" : "Tell me when it's ready";
  if (!mount) return;
  let open = false, msg = "";
  const draw = () => {
    const st = read();
    mount.innerHTML = "";
    const box = el("section", "rm" + (st ? " on" : ""));
    box.setAttribute("aria-label", "Daily reminder");
    if (st && !open) {
      box.innerHTML = st.on === "push"
        ? friends ? `<p class="rm-line">${ico("bell", "rm-ico")} <b>Friends can nudge you.</b> We'll also tell you where you finished, at ${pad(st.hour)}:00.</p>`
        : `<p class="rm-line">${ico("bell", "rm-ico")} <b>We'll tell you ${egg ? "when it hatches" : "where you finished"}</b> at ${pad(st.hour)}:00. Skipped if you've already been back.</p>`
        : `<p class="rm-line">${ico("calendar", "rm-ico")} <b>Calendar reminder</b> at ${pad(st.hour)}:00 each day. Delete it in your calendar to stop it.</p>`;
      const row = el("div", "rm-btns");
      const ch = el("button", "btn ghost rm-small", "Change time");
      ch.type = "button"; ch.addEventListener("click", () => { open = true; draw(); });
      row.appendChild(ch);
      if (st.on === "push") {
        const off = el("button", "btn ghost rm-small", "Turn off");
        off.type = "button";
        off.addEventListener("click", async () => { off.disabled = true; await turnOff(); track("reminder_off", { source }); msg = "Reminder off."; draw(); });
        row.appendChild(off);
      } else {
        const forget = el("button", "btn ghost rm-small", "Hide this");
        forget.type = "button"; forget.addEventListener("click", () => { write(null); draw(); });
        row.appendChild(forget);
      }
      box.appendChild(row);
      mount.appendChild(box);
      return;
    }
    if (!open) {
      // One big button, the best way for this browser, and one other way under it.
      // The time can be changed once it's on (or in their calendar).
      box.classList.add("rm-quick");
      const how = canPush() ? "push" : isIOS() ? "ios" : googleFirst() ? "google" : "ics";
      const sel = hourSelect((st && st.hour) ?? defaultHour());
      const note = el("p", "rm-msg muted", escapeHtml(msg));
      const picked = (method) => () => { mark(17); write({ on: "calendar", hour: +sel.value, t: Date.now() }); track("reminder_on", { method, hour: +sel.value, source, quick: 1 }); setTimeout(draw, 400); };
      const calA = (cls, label) => { const a = el("a", cls + " rm-cal", label); calLink(a, +sel.value); a.addEventListener("click", picked("calendar")); return a; };
      const gcalA = (cls, label) => { const a = el("a", cls + " rm-gcal", label); a.href = gcalHref(+sel.value); a.target = "_blank"; a.rel = "noopener"; a.addEventListener("click", picked("google")); return a; };
      const BIG = `btn ${source === "daily-page" || mount.closest(".nx") ? "ghost" : "primary"} rm-push`, cal = ico("calendar", "rm-ico");
      let main, alt;
      if (how === "push") {
        main = el("button", BIG, `${ico("bell", "rm-ico")} ${ask}`);
        main.type = "button";
        main.addEventListener("click", async () => {
          main.disabled = true; main.textContent = "Asking your browser…";
          track("reminder_open", { source, quick: 1 });
          const r = await turnOnPush(+sel.value);
          if (r.ok) { track("reminder_on", { method: "push", hour: +sel.value, source, quick: 1 }); msg = ""; draw(); return; }
          main.disabled = false; main.innerHTML = `${ico("bell", "rm-ico")} ${ask}`;
          note.textContent = r.why === "blocked" ? "Notifications are blocked for SpinDecks in your browser settings. Allow them there, or use your calendar instead."
            : r.why === "dismissed" ? "No problem. You can use your calendar instead."
            : "Couldn't turn on notifications just now. Try again, or use your calendar.";
        });
        alt = el("button", "rm-alt", "use my calendar");
        alt.type = "button"; alt.addEventListener("click", () => { open = true; track("reminder_open", { source }); draw(); });
      } else if (how === "google") { main = gcalA(BIG, `${cal} Add to Google Calendar`); alt = calA("rm-alt", "another calendar"); }
      else { main = calA(BIG, `${cal} ${how === "ios" ? "Add to Calendar" : "Add to my calendar"}`); alt = gcalA("rm-alt", "Google Calendar"); }
      sel.addEventListener("change", () => [main, alt].forEach((a) => { if (a.classList.contains("rm-gcal")) a.href = gcalHref(+sel.value); else if (a.classList.contains("rm-cal")) calLink(a, +sel.value); }));
      if (friends) {
        const line = el("p", "rm-quickline", "You'll also hear where you finished each day.");
        main.classList.replace("primary", "ghost"); box.append(main, line, note); mount.appendChild(box);
        return;
      }
      const line = el("p", "rm-quickline", "or ");
      line.append(alt);
      box.append(main, line, note);
      mount.appendChild(box);
      return;
    }
    box.classList.add("open");
    box.appendChild(el("p", "rm-ttl", `${ico("bell", "rm-ico")} ${egg ? ask : "Tell me where I finished"}`));
    const lab = el("label", "rm-when", "At ");
    const cur = (st && st.hour) ?? defaultHour();
    const sel = hourSelect(cur);
    lab.appendChild(sel);
    lab.appendChild(document.createTextNode(" each day, your time"));
    box.appendChild(lab);
    const row = el("div", "rm-btns");
    const gFirst = googleFirst();
    const cal = el("a", "btn " + (canPush() || gFirst ? "ghost" : "primary") + " rm-cal", `${ico("calendar", "rm-ico")} ${gFirst ? "Other calendar" : "Apple / Outlook calendar"}`);
    calLink(cal, cur);
    const gcal = el("a", "btn " + (gFirst && !canPush() ? "primary" : "ghost") + " rm-gcal", `${ico("calendar", "rm-ico")} Google Calendar`);
    gcal.href = gcalHref(cur); gcal.target = "_blank"; gcal.rel = "noopener";
    sel.addEventListener("change", () => { calLink(cal, +sel.value); gcal.href = gcalHref(+sel.value); });
    const picked = (method) => () => { mark(17); write({ on: "calendar", hour: +sel.value, t: Date.now() }); track("reminder_on", { method, hour: +sel.value, source }); open = false; setTimeout(draw, 300); };
    cal.addEventListener("click", picked("calendar"));
    gcal.addEventListener("click", picked("google"));
    const note = el("p", "rm-msg muted");
    if (canPush()) {
      const on = el("button", "btn primary rm-push", `${ico("bell", "rm-ico")} Turn on notifications`);
      on.type = "button";
      on.addEventListener("click", async () => {
        on.disabled = true; on.textContent = "Asking your browser…";
        const r = await turnOnPush(+sel.value);
        if (r.ok) { track("reminder_on", { method: "push", hour: +sel.value, source }); open = false; msg = ""; draw(); return; }
        on.disabled = false; on.innerHTML = `${ico("bell", "rm-ico")} Turn on notifications`;
        note.textContent = r.why === "blocked" ? "Notifications are blocked for SpinDecks in your browser settings. Allow them there, or add a calendar reminder instead."
          : r.why === "dismissed" ? "No problem. You can add a calendar reminder instead."
          : "Couldn't turn on notifications just now. Try again, or add a calendar reminder.";
      });
      row.appendChild(on);
      note.textContent = "One message a day at most, skipped if you've already been back. League friends can nudge you too. Turn it off here any time.";
    } else if (isIOS() && !standalone()) {
      note.innerHTML = "On iPhone and iPad, notifications work once SpinDecks is on your Home Screen (Share, then <b>Add to Home Screen</b>). Or add a daily event to your calendar.";
    } else {
      note.textContent = "Adds a daily event with an alert to your calendar.";
    }
    if (gFirst) row.append(gcal, cal); else row.append(cal, gcal);
    const cancel = el("button", "btn ghost rm-small", "Not now");
    cancel.type = "button"; cancel.addEventListener("click", () => { open = false; draw(); });
    row.appendChild(cancel);
    box.appendChild(row);
    box.appendChild(note);
    mount.appendChild(box);
  };
  draw();
  if (!read()) window.addEventListener("sd:reminder", () => { if (mount.isConnected) draw(); }, { once: true });
}
