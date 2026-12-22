// remind.js — the opt-in daily reminder. Two ways:
//  · Notifications (Web Push): the browser subscribes with our public VAPID key,
//    and the subscription, the chosen hour and the time zone go to push_subs via
//    push_subscribe(). The daily-reminders Edge Function sends one nudge a day at
//    that hour, skipped if this device has already played today's daily.
//  · Calendar: a recurring daily event, as a file (/reminders/spindecks-daily-HH.ics)
//    for Apple and Outlook, or a ready-filled Google Calendar event. For browsers
//    without push (iPhone Safari unless SpinDecks is on the Home Screen).
// Nothing is sent or stored until the player chooses one.
import { el, escapeHtml } from "./quizkit.js?v=20261216r";
import { SUPABASE_ENABLED } from "./supa-config.js?v=20261216r";
import { pushSubscribe, pushUnsubscribe, myDeviceId } from "./supa.js?v=20261216r";
import { ico } from "./art.js?v=20261216r";
import { track } from "./track.js?v=20261216r";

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
    action: "TEMPLATE", text: "SpinDecks daily five", dates: `${ymd}T${pad(h)}0000/${ymd}T${pad(h)}1500`, ctz: zone(),
    recur: "RRULE:FREQ=DAILY", details: "Deep Dive, Shoal, Connections, Angle and Percentile: https://spindecks.app/daily/?r=2",
  });
  return "https://calendar.google.com/calendar/render?" + p.toString();
}
const unb64u = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; };
const defaultHour = () => { const h = new Date().getHours(); return Math.min(21, Math.max(7, h)); };

async function swReg() {
  let reg = await navigator.serviceWorker.getRegistration();
  if (!reg) reg = await navigator.serviceWorker.register("/sw.js");
  if (!reg.active) await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 8000))]);
  return (await navigator.serviceWorker.getRegistration()) || reg;
}

// Ask, subscribe and register. Resolves { ok } or { ok: false, why }.
async function turnOnPush(hour) {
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

// The reminder card. `source` names where it sits (for the analytics event).
export function renderReminder(mount, { source = "" } = {}) {
  if (!mount) return;
  let open = false, msg = "";
  const draw = () => {
    const st = read();
    mount.innerHTML = "";
    const box = el("section", "rm" + (st ? " on" : ""));
    box.setAttribute("aria-label", "Daily reminder");
    if (st && !open) {
      box.innerHTML = st.on === "push"
        ? `<p class="rm-line">${ico("bell", "rm-ico")} <b>Daily reminder on</b> at ${pad(st.hour)}:00. Skipped on days you've already played.</p>`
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
      const b = el("button", "btn ghost rm-open", `${ico("bell", "rm-ico")} Remind me each day`);
      b.type = "button";
      b.addEventListener("click", () => { open = true; track("reminder_open", { source }); draw(); });
      box.appendChild(b);
      if (msg) box.appendChild(el("p", "rm-msg muted", escapeHtml(msg)));
      mount.appendChild(box);
      return;
    }
    box.classList.add("open");
    box.appendChild(el("p", "rm-ttl", `${ico("bell", "rm-ico")} A daily reminder for the daily five`));
    const lab = el("label", "rm-when", "At ");
    const sel = el("select", "dojo-input rm-sel");
    const cur = (st && st.hour) ?? defaultHour();
    HOURS.forEach((h) => { const o = document.createElement("option"); o.value = String(h); o.textContent = `${pad(h)}:00`; if (h === cur) o.selected = true; sel.appendChild(o); });
    lab.appendChild(sel);
    lab.appendChild(document.createTextNode(" each day, your time"));
    box.appendChild(lab);
    const row = el("div", "rm-btns");
    const gFirst = googleFirst();
    const cal = el("a", "btn " + (canPush() || gFirst ? "ghost" : "primary") + " rm-cal", `${ico("calendar", "rm-ico")} ${gFirst ? "Other calendar" : "Apple / Outlook calendar"}`);
    cal.href = icsHref(cur);
    cal.setAttribute("download", `spindecks-daily-${pad(cur)}.ics`);
    const gcal = el("a", "btn " + (gFirst && !canPush() ? "primary" : "ghost") + " rm-gcal", `${ico("calendar", "rm-ico")} Google Calendar`);
    gcal.href = gcalHref(cur); gcal.target = "_blank"; gcal.rel = "noopener";
    sel.addEventListener("change", () => { cal.href = icsHref(+sel.value); cal.setAttribute("download", `spindecks-daily-${pad(+sel.value)}.ics`); gcal.href = gcalHref(+sel.value); });
    const picked = (method) => () => { write({ on: "calendar", hour: +sel.value, t: Date.now() }); track("reminder_on", { method, hour: +sel.value, source }); open = false; setTimeout(draw, 300); };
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
      note.textContent = "One nudge a day at that time, skipped if you've already played. Turn it off here any time.";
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
}
