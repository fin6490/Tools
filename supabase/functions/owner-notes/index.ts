// owner-notes — hands the site owner's account the things nobody else should be able to load.
// They live in public.owner_notes, which has row level security and no policies, so this function
// (with the service role) is the only way to read them. Who the owner is comes from the same
// secret highroller-chat uses (HIGHROLLER_OWNER_EMAILS). verify_jwt is off so the browser's CORS
// preflight works; the user is checked by hand below.
//
// POST { key }  -> { body }   (401 signed out, 404 for everybody else and for unknown keys)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2?target=deno";

const ORIGINS = ["https://spindecks.app", "https://www.spindecks.app", "http://localhost:8123"];
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status: number, origin: string) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ code: "method" }, 405, origin);
  try {
    const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return json({ code: "not_signed_in" }, 401, origin);
    const owners = (Deno.env.get("HIGHROLLER_OWNER_EMAILS") || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
    if (!user.email || !owners.includes(user.email.toLowerCase())) return json({ code: "not_found" }, 404, origin);
    const { key } = await req.json().catch(() => ({}));
    if (typeof key !== "string" || key.length > 64) return json({ code: "not_found" }, 404, origin);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data } = await admin.from("owner_notes").select("body").eq("key", key).maybeSingle();
    return data ? json({ body: data.body }, 200, origin) : json({ code: "not_found" }, 404, origin);
  } catch {
    return json({ code: "server" }, 500, origin);
  }
});
