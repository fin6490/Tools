// daily-reminders — sends the once-a-day Web Push to players who turned reminders
// on (push_subs), at the hour they chose in their own time zone. Players who
// dived on yesterday's daily get "Your Dive #N result is in" (result.js);
// everyone else gets "today's daily five is ready". Called hourly by pg_cron
// with the x-cron-key header (the key lives in private.app_kv, generated in the
// database). Skips devices that have already played today's daily, and removes
// subscriptions the push service says are gone. The VAPID key pair is generated
// here on first use and kept in private.app_kv; GET returns only the public key.
//
// POST {}                      -> send this hour's reminders
// POST { dry: true }           -> report who is due, send nothing
// POST { endpoint: "https…" }  -> send one test reminder to that subscription
import { createClient } from "https://esm.sh/@supabase/supabase-js@2?target=deno";
import { newVapidKeys, sendPush } from "./pushlib.js";
import { message, placings } from "./result.js";

const SUBJECT = "https://spindecks.app";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
const dayNumber = () => Math.max(1, Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86400000) + 1);
const hourIn = (tz: string) => {
  try { return Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(new Date())); }
  catch { return new Date().getUTCHours(); }
};

// deno-lint-ignore no-explicit-any
async function config(admin: any) {
  let { data } = await admin.rpc("push_config_get");
  if (!data || !data.vapid_jwk) {
    const k = await newVapidKeys();
    await admin.rpc("push_config_init", { p_jwk: JSON.stringify(k.jwk), p_pub: k.pub });
    ({ data } = await admin.rpc("push_config_get"));
  }
  return data || {};
}

// Yesterday's daily, every diver placed. An empty map if it can't be read, so
// the reminder still goes out with its usual words.
// deno-lint-ignore no-explicit-any
async function yesterday(admin: any, day: number) {
  const t = (d: number) => new Date(Date.UTC(2026, 0, 1) + (d - 1) * 86400000).toISOString();
  const rows: unknown[] = [];
  try {
    for (let from = 0; from < 20000; from += 1000) {
      const { data, error } = await admin.from("dive_scores").select("device_id,depth").eq("mode", "daily")
        .gte("created_at", t(day - 1)).lt("created_at", t(day)).order("id").range(from, from + 999);
      if (error) return new Map();
      rows.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    return placings(rows);
  } catch { return new Map(); }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type" } });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const cfg = await config(admin);
    if (req.method === "GET") return json({ vapidPublic: cfg.vapid_public || null });
    if (req.method !== "POST") return json({ code: "method" }, 405);
    const key = req.headers.get("x-cron-key") || "";
    if (!cfg.reminder_cron_key || key !== cfg.reminder_cron_key) return json({ code: "forbidden" }, 403);

    const body = await req.json().catch(() => ({}));
    const dry = body && body.dry === true;
    const only = body && typeof body.endpoint === "string" ? body.endpoint : null;
    const day = dayNumber();

    let q = admin.from("push_subs").select("id,endpoint,p256dh,auth,local_hour,tz,device_id,last_sent_day,fails");
    q = only ? q.eq("endpoint", only) : q.or(`last_sent_day.is.null,last_sent_day.lt.${day}`);
    const { data: subs, error } = await q.limit(5000);
    if (error) return json({ code: "db", error: error.message }, 500);
    const all = subs || [];
    const due = only ? all : all.filter((s: { tz: string; local_hour: number }) => hourIn(s.tz) === s.local_hour);

    // Already played today's daily on this device? Then no nudge needed.
    const played = new Set<string>();
    const devs = [...new Set(due.map((s: { device_id: string | null }) => s.device_id).filter(Boolean))] as string[];
    if (!only) {
      const start = new Date(Date.UTC(2026, 0, 1) + (day - 1) * 86400000).toISOString();
      for (let i = 0; i < devs.length; i += 150) {
        const chunk = devs.slice(i, i + 150);
        const [a, b] = await Promise.all([
          admin.from("dive_scores").select("device_id").eq("mode", "daily").gte("created_at", start).in("device_id", chunk),
          admin.from("puzzle_scores").select("device_id").eq("day", day).in("device_id", chunk),
        ]);
        for (const r of [...(a.data || []), ...(b.data || [])]) if (r.device_id) played.add(r.device_id);
      }
    }
    const send = due.filter((s: { device_id: string | null }) => !(s.device_id && played.has(s.device_id)));
    const placed = send.length || dry ? await yesterday(admin, day) : new Map();
    const results = send.filter((s: { device_id: string | null }) => s.device_id && placed.has(s.device_id)).length;
    if (dry) return json({ day, checked: all.length, due: due.length, skippedPlayed: due.length - send.length, wouldSend: send.length, withResult: results, diversYesterday: placed.size });

    const jwk = JSON.parse(cfg.vapid_jwk), pub = cfg.vapid_public;
    const sent: number[] = [], gone: number[] = [], failed: { id: number; fails: number }[] = [];
    const statuses: Record<string, number> = {};
    let i = 0;
    const worker = async () => {
      while (i < send.length) {
        const s = send[i++];
        const payload = JSON.stringify(message(day, s.device_id ? placed.get(s.device_id) : null));
        let st = 0;
        try { st = await sendPush(s, payload, { jwk, pub, subject: SUBJECT }); } catch { st = -1; }
        statuses[st] = (statuses[st] || 0) + 1;
        if (st >= 200 && st < 300) sent.push(s.id);
        else if (st === 404 || st === 410) gone.push(s.id);
        else failed.push({ id: s.id, fails: (s.fails || 0) + 1 });
      }
    };
    await Promise.all(Array.from({ length: Math.min(10, send.length) }, worker));

    if (sent.length) await admin.from("push_subs").update({ last_sent_day: day, fails: 0 }).in("id", sent);
    if (gone.length) await admin.from("push_subs").delete().in("id", gone);
    const dead = failed.filter((f) => f.fails >= 5).map((f) => f.id);
    if (dead.length) await admin.from("push_subs").delete().in("id", dead);
    for (const f of failed.filter((f) => f.fails < 5)) await admin.from("push_subs").update({ fails: f.fails }).eq("id", f.id);

    return json({ day, checked: all.length, due: due.length, skippedPlayed: due.length - send.length, sent: sent.length, withResult: results, gone: gone.length, failed: failed.length, statuses });
  } catch (e) {
    return json({ code: "server", error: String((e as Error)?.message || e) }, 500);
  }
});
