// dive-grade — grade a single free-typed answer in Deep Dive on spindecks.app.
// Every dive is open "name one of these" prompts (maths-flavoured general
// knowledge, pop culture and a little pure maths), and no list of accepted
// answers can cover every valid one. When the local fuzzy matcher doesn't
// recognise what a player typed, the client asks here: is this a genuinely
// correct, on-topic answer to the prompt, and if so, how rare is it (tier 0 =
// obvious .. 5 = obscure-but-correct)? Returns -1 if it's wrong, made up or
// off-topic. It can only ever ACCEPT a correct answer the banks missed, never
// change one the banks already scored.
//
// Verdicts are cached in dive_grades by (prompt key, normalised answer), so the
// same answer to the same prompt is only ever judged once (rejections are
// re-checked after a week in case the judge was too strict). Anonymous
// (verify_jwt off): inputs are length-bounded and each call is cheap.
//
// POST { theme, prompt, tiers: [csv x6], answer, pk?, ans? }
//   -> { tier: 0..5 | -1, cached?: true } or { tier: -1, error } when the judge
//      couldn't be reached (the client then treats it as "couldn't check").
import Anthropic from "npm:@anthropic-ai/sdk@0.132.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2?target=deno";

const MODEL = "claude-haiku-5-5";
const REJECT_TTL_MS = 7 * 24 * 3600 * 1000;
const cors = () => ({
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
});
const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(), "Content-Type": "application/json", "Cache-Control": "no-store" } });

const clampTier = (t: number) => Math.max(-1, Math.min(5, Math.round(t)));

// Parse the model's reply into a tier in [-1, 5]. The reply is schema-shaped
// JSON {valid, tier}; a bare number is accepted as a fallback. Returns null when
// nothing usable came back (so it isn't mistaken for a rejection).
function parseTier(raw: string): number | null {
  const text = String(raw || "").trim();
  if (!text) return null;
  const m = text.match(/\{[\s\S]*\}/);
  if (m) {
    try {
      const o = JSON.parse(m[0]);
      if (o && (o.valid === false || o.correct === false)) return -1;
      const t = Number(o.tier);
      if (Number.isFinite(t)) return clampTier(t);
    } catch { /* fall through */ }
  }
  const n = text.match(/-?\d+/);
  if (n) { const t = Number(n[0]); if (Number.isFinite(t)) return clampTier(t); }
  return null;
}

const SCHEMA = {
  type: "object",
  properties: {
    valid: { type: "boolean" },
    tier: { type: "integer", enum: [-1, 0, 1, 2, 3, 4, 5] },
  },
  required: ["valid", "tier"],
  additionalProperties: false,
};

const SYSTEM = [
  "You are the judge for \"Deep Dive\", a daily answer game with a numbers theme. Each prompt asks players to name something that fits a category: often general knowledge or pop culture with a number in it (films, songs, books, TV shows, sport, money, time, measurement, shapes, landmarks, history), sometimes a piece of school maths. Rarer correct answers score more.",
  "You get the prompt, a sample of accepted answers grouped into six rarity tiers (tier 0 = the most common answer people give, tier 5 = obscure but still correct), and ONE answer a player typed that the game's own matcher did not recognise.",
  "Be fair to the player. If the answer is a genuine, correct member of the category and meets every condition in the prompt (for example, the number really is in the title, the shape really has that many sides), ACCEPT it, even when it is not in the samples: they are only a sample. Allow obvious spelling slips, missing articles and common short forms when the intended answer is clear.",
  "Rate a correct answer by how few players would think of it, relative to the samples: 0 or 1 for an answer most people would give, 2 or 3 for a good but less obvious one, 4 or 5 for something genuinely obscure.",
  "Reject (valid false, tier -1) only when you are confident the answer is wrong, made up, breaks a condition in the prompt, is off-topic, or is not classroom-appropriate. Unfamiliar is not the same as wrong.",
  "Reply with the JSON object only.",
].join("\n\n");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors() });
  if (req.method !== "POST") return json({ tier: -1 }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const theme = String(body.theme ?? "").trim().slice(0, 80);
    const prompt = String(body.prompt ?? "").trim().slice(0, 160);
    const answer = String(body.answer ?? "").trim().slice(0, 60);
    const tiersIn = Array.isArray(body.tiers) ? (body.tiers as unknown[]).slice(0, 6).map((x) => String(x ?? "").slice(0, 200)) : [];
    const pk = String(body.pk ?? "").trim().toLowerCase();
    const ans = String(body.ans ?? "").trim().toLowerCase().slice(0, 60);
    if (!prompt || !answer) return json({ tier: -1 }, 200);

    // Cache: one verdict per (prompt, answer).
    const canCache = /^[0-9a-f]{4,16}$/.test(pk) && ans.length >= 1;
    const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const admin = canCache && url && key ? createClient(url, key) : null;
    if (admin) {
      try {
        const { data } = await admin.from("dive_grades").select("tier, created_at").eq("pk", pk).eq("ans", ans).maybeSingle();
        if (data && Number.isFinite(data.tier)) {
          const fresh = data.tier >= 0 || (Date.now() - new Date(data.created_at).getTime()) < REJECT_TTL_MS;
          if (fresh) return json({ tier: data.tier, cached: true }, 200);
        }
      } catch { /* cache miss */ }
    }

    const apiKey = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
    if (!apiKey) return json({ tier: -1, error: "judge off" }, 200);

    const banks = tiersIn.map((t, i) => `tier ${i}: ${t || "(none)"}`).join("\n");
    const user = `Theme: ${theme || "(general)"}\nPrompt: ${prompt}\nSample accepted answers by rarity tier:\n${banks}\n\nPlayer's answer: "${answer}"`;

    let tier: number | null = null;
    try {
      const client = new Anthropic({ apiKey });
      // The model thinks briefly before answering, and that thinking counts
      // toward max_tokens, so leave plenty of room for the short JSON reply.
      const msg = await client.messages.create({
        model: MODEL, max_tokens: 1024, system: SYSTEM,
        messages: [{ role: "user", content: user }],
        output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      } as never);
      // deno-lint-ignore no-explicit-any
      const m = msg as any;
      if (m.stop_reason === "refusal") tier = -1;
      else if (m.stop_reason === "end_turn") {
        const text = (m.content || []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
        tier = parseTier(text);
      }
    } catch (e) {
      return json({ tier: -1, error: String((e as Error)?.message || e).slice(0, 120) }, 200);
    }
    if (tier === null) return json({ tier: -1, error: "no verdict" }, 200);

    if (admin) {
      try { await admin.from("dive_grades").upsert({ pk, ans, tier, created_at: new Date().toISOString() }, { onConflict: "pk,ans" }); } catch { /* ignore */ }
    }
    return json({ tier }, 200);
  } catch (e) {
    return json({ tier: -1, error: String((e as Error)?.message || e).slice(0, 120) }, 200);
  }
});
