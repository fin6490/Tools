// dive-report — an AI "dive briefing" for Deep Dive (the maths rarity game) on
// spindecks.app. Writes a short, upbeat preview of the day's seven prompts with
// one surprising maths fact. Generated ONCE per daily seed and cached in the
// dive_briefings table, so it costs about one model call per day no matter how
// many people play. Anonymous (no sign-in): verify_jwt is off and we only ever
// generate for the current daily seed (today ± 1 day, UTC), so arbitrary seeds
// can't run up the bill. The Anthropic key lives only here (ANTHROPIC_API_KEY,
// shared with highroller-chat).
//
// POST { kind: "briefing", seed, prompts: [text, …] } -> { text: string | null }
import Anthropic from "npm:@anthropic-ai/sdk@0.132.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2?target=deno";

const MODEL = "claude-haiku-5-5";
// Public, anonymous, non-sensitive endpoint (returns only a shared daily briefing),
// so any origin may call it — cost is bounded by the daily-seed-only cache, not CORS.
const cors = () => ({
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
});
const json = (body: unknown, status: number, _origin: string) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(), "Content-Type": "application/json", "Cache-Control": "no-store" } });

// Daily seeds we'll generate for: today and its neighbours in UTC, so a player
// whose local date is a few hours ahead/behind still gets a briefing. At most
// three generations a day in total (each cached after the first hit).
function allowedSeeds(): Set<number> {
  const mk = (d: Date) => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  const now = Date.now(), day = 864e5;
  return new Set([mk(new Date(now - day)), mk(new Date(now)), mk(new Date(now + day))]);
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors() });
  if (req.method !== "POST") return json({ text: null }, 405, origin);
  try {
    const body = await req.json().catch(() => ({}));
    const seed = Number(body.seed);
    if (!Number.isInteger(seed)) return json({ text: null }, 200, origin);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Cache hit — return the shared briefing for this day.
    const { data: cached } = await admin.from("dive_briefings").select("text").eq("seed", seed).maybeSingle();
    if (cached?.text) return json({ text: cached.text }, 200, origin);

    // Only generate for a current daily seed, so cost is bounded.
    if (!allowedSeeds().has(seed)) return json({ text: null }, 200, origin);

    const prompts: string[] = Array.isArray(body.prompts)
      ? body.prompts.filter((p: unknown) => typeof p === "string" && p.length > 0 && p.length <= 140).slice(0, 7)
      : [];
    if (prompts.length < 3) return json({ text: null }, 200, origin);

    const key = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
    if (!key) return json({ text: null }, 200, origin);

    const system = "You are the Dive-Master for \"Deep Dive\", a maths game where players give rare, clever answers to sink deeper into the ocean (score = depth). Write a short briefing that previews today's seven prompts and drops exactly ONE genuinely surprising but accurate maths fact tied to one of them. Rules: 2-3 sentences, under 60 words, plain prose (no markdown, no lists, no headings), upbeat and a little playful, classroom-friendly for ages 11-16. Do NOT reveal specific best answers. Start straight into it (no \"Welcome\").";
    const user = "Today's seven prompts:\n" + prompts.map((p, i) => `${i + 1}. ${p}`).join("\n");

    let text = "";
    try {
      const client = new Anthropic({ apiKey: key }); // key already trimmed above
      const msg = await client.messages.create({
        model: MODEL, max_tokens: 220, system,
        messages: [{ role: "user", content: user }],
        output_config: { effort: "low" },
      });
      if (msg.stop_reason !== "refusal") {
        text = (msg.content || []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("").trim();
      }
    } catch { text = ""; }
    if (!text) return json({ text: null }, 200, origin);
    text = text.slice(0, 500);

    // Store for everyone else today (ignore a race: first writer wins).
    try { await admin.from("dive_briefings").upsert({ seed, text }, { onConflict: "seed", ignoreDuplicates: true }); } catch { /* ignore */ }
    return json({ text }, 200, origin);
  } catch (e) {
    return json({ text: null, error: String((e as Error)?.message || e) }, 200, origin);
  }
});
