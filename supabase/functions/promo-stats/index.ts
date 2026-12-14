// promo-stats — owner-only read of the holiday promo tables (promo_events,
// promo_feedback), which have no public SELECT policy. The caller must be a
// signed-in SpinDecks account whose email is in HIGHROLLER_OWNER_EMAILS (the
// same owner set as highroller-chat). Everyone else gets 403. verify_jwt is off
// so the browser CORS preflight works; the user is checked by hand below.
//
// POST {} -> { totals:[{game,plays,people,devices}], byDay:[{day,game,plays}],
//              feedback:[{game,rating,wants,created_at}], feedbackCount, avgRating }
import { createClient } from "https://esm.sh/@supabase/supabase-js@2?target=deno";

const ORIGINS = [
  "https://spindecks.app", "https://www.spindecks.app",
  "http://localhost:8123", "http://localhost:8099", "http://127.0.0.1:8099",
];
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status: number, origin: string) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ code: "method" }, 405, origin);
  try {
    const auth = req.headers.get("Authorization") || "";
    const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ code: "not_signed_in" }, 401, origin);

    const owners = (Deno.env.get("HIGHROLLER_OWNER_EMAILS") || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
    const owner = !!user.email && owners.includes(user.email.toLowerCase());
    if (!owner) return json({ code: "not_owner" }, 403, origin);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: events } = await admin.from("promo_events").select("game,user_id,device_id,created_at");
    const { data: feedback } = await admin.from("promo_feedback").select("game,rating,wants,created_at").order("created_at", { ascending: false }).limit(100);

    const byGame: Record<string, { plays: number; users: Set<string>; devices: Set<string> }> = {};
    const day: Record<string, number> = {};
    for (const e of events || []) {
      const g = byGame[e.game] || (byGame[e.game] = { plays: 0, users: new Set(), devices: new Set() });
      g.plays++;
      if (e.user_id) g.users.add(e.user_id);
      if (e.device_id) g.devices.add(e.device_id);
      const d = String(e.created_at).slice(0, 10);
      day[d + "|" + e.game] = (day[d + "|" + e.game] || 0) + 1;
    }
    const totals = Object.entries(byGame).map(([game, v]) => ({ game, plays: v.plays, people: v.users.size, devices: v.devices.size }));
    const byDay = Object.entries(day).map(([k, plays]) => { const [d, game] = k.split("|"); return { day: d, game, plays }; })
      .sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));

    const rated = (feedback || []).filter((f) => f.rating != null);
    const avgRating = rated.length ? Math.round((rated.reduce((a, f) => a + (f.rating as number), 0) / rated.length) * 10) / 10 : null;

    return json({ totals, byDay, feedback: feedback || [], feedbackCount: (feedback || []).length, avgRating }, 200, origin);
  } catch (e) {
    return json({ code: "server", error: String((e as Error)?.message || e) }, 500, origin);
  }
});
