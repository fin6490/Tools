// dive-pack — AI theme packs for Deep Dive (the maths rarity game) on spindecks.app.
// Given a theme, returns 7 "name one of these" prompts, each with SIX rarity tiers
// of accepted answers (tier 0 = obvious, tier 5 = most obscure/impressive). The
// game scores these locally with its own fuzzy matcher, exactly like its built-in
// prompts, so rarity scoring stays consistent and nothing depends on the model at
// play time. Generated once per normalized theme and cached in dive_packs.
// Anonymous (verify_jwt off): theme length is bounded, each call is cheap (haiku,
// low effort), repeats are served from cache, and only NEW_A_DAY new themes are made a day.
//
// POST { theme } -> { prompts: [{ text, example, tiers: [csv x6], reveal? }] }
import Anthropic from "npm:@anthropic-ai/sdk@0.132.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2?target=deno";

const MODEL = "claude-haiku-5-5";
const NEW_A_DAY = 50;
const cors = () => ({
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
});
const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(), "Content-Type": "application/json", "Cache-Control": "no-store" } });

// Notes what a call really used (ai_use in the database), after the player has their answer.
// deno-lint-ignore no-explicit-any
const spent = (admin: any, what: string, u: any) => {
  const p = Promise.resolve(admin.rpc("ai_spent", { p_what: what, p_in: (u?.input_tokens || 0) + (u?.cache_read_input_tokens || 0) + (u?.cache_creation_input_tokens || 0), p_out: u?.output_tokens || 0 })).catch(() => {});
  // deno-lint-ignore no-explicit-any
  try { (globalThis as any).EdgeRuntime.waitUntil(p); } catch { /* it still runs */ }
};

type Prompt = { text: string; example: string; tiers: string[]; reveal?: string };

function clean(raw: unknown): Prompt[] {
  let arr: unknown = raw;
  if (typeof raw === "string") {
    const m = raw.match(/\[[\s\S]*\]/); if (!m) return [];
    try { arr = JSON.parse(m[0]); } catch { return []; }
  }
  if (!Array.isArray(arr)) return [];
  const out: Prompt[] = [];
  for (const it of arr) {
    if (!it || typeof it !== "object") continue;
    const o = it as Record<string, unknown>;
    const text = String(o.text ?? "").trim();
    const example = String(o.example ?? "").trim().slice(0, 90);
    const reveal = String(o.reveal ?? "").trim().slice(0, 160);
    let tiers = o.tiers;
    if (!text || text.length > 110 || !Array.isArray(tiers)) continue;
    // Normalize to exactly 6 comma-separated strings; must have real answers.
    const t6 = (tiers as unknown[]).slice(0, 6).map((x) => String(x ?? "").toLowerCase().replace(/\s*,\s*/g, ",").replace(/[^a-z0-9 ,'\-]/g, "").trim());
    while (t6.length < 6) t6.push("");
    const total = t6.join(",").split(",").filter((s) => s.trim().length).length;
    if (total < 6) continue; // need a usable spread of answers
    out.push({ text, example: example || "name one — rarer answers score more", tiers: t6, reveal: reveal || undefined });
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors() });
  if (req.method !== "POST") return json({ prompts: null }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const themeRaw = String(body.theme ?? "").trim();
    if (!themeRaw || themeRaw.length > 60) return json({ prompts: null }, 200);

    const normTheme = themeRaw.toLowerCase().replace(/\s+/g, " ").slice(0, 60);
    const key = normTheme;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: cached } = await admin.from("dive_packs").select("prompts").eq("key", key).maybeSingle();
    if (cached?.prompts && Array.isArray(cached.prompts) && cached.prompts.length >= 5) {
      return json({ prompts: cached.prompts, cached: true }, 200);
    }

    const apiKey = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
    if (!apiKey) return json({ prompts: null }, 200);
    const { data: left } = await admin.rpc("ai_take", { p_what: "dive-pack", p_cap: NEW_A_DAY });
    if (left !== true) return json({ prompts: null, why: "daily limit" }, 200);

    const system = "You build prompts for \"Deep Dive\", a classroom maths-and-knowledge game where players give rare, clever answers to score more (common answer = shallow, obscure-but-valid answer = deep). For a given theme, write 7 prompts, each asking the player to NAME one member of a category related to the theme. IMPORTANT: only use categories with a FINITE, fully-listable set of correct answers that you can enumerate across the six tiers (e.g. 'a prime number under 100', 'a type of triangle', 'a 2D shape', 'a Greek letter'). NEVER use infinite or uncountable categories where a player could give a correct answer you didn't list — do NOT write prompts like 'name an irrational number', 'name a real number', 'name an integer', 'name a surd', 'name a decimal', 'name an even number' (unbounded). Bound any number category with a range. Keep EVERYTHING at or below UK GCSE (ages 11-16, Higher tier at most): never use A-level or university topics - no calculus (differentiation, integration, limits), logarithms, radians, trig identities beyond basic sin/cos/tan, complex numbers or matrices; if a theme sounds advanced, stay with its most basic GCSE-friendly parts. Never use LaTeX or backslash commands in any text or answer (no int, frac, sqrt, sum; write a square root as 'root 6', 'pi' not a symbol, 'x squared' not 'x^2'). For EACH prompt give SIX tiers of accepted answers, tier 0 = the most obvious/common answers, tier 5 = the most obscure but still genuinely correct answers, and the tiers together should contain essentially ALL reasonable correct answers. Every answer you list MUST be a correct member of the category. Use short answers (a word or two, lowercase; write a square root as 'root 6', not a symbol), 2-6 per tier, comma-separated. Keep it classroom-appropriate for ages 11-16 and factually accurate. Respond with ONLY a JSON array like [{\"text\":\"Name a prime number under 100\",\"example\":\"e.g. 2, 7, 13\",\"tiers\":[\"2,3,5,7\",\"11,13,17\",\"23,29,31\",\"53,59,61\",\"83,89,97\",\"71,73,79\"],\"reveal\":\"one short fact\"}], no prose, no markdown.";
    const user = `Theme: ${normTheme}\nGive 7 prompts as described, as a JSON array.`;

    let prompts: Prompt[] = [];
    try {
      const client = new Anthropic({ apiKey });
      // Haiku 5 can spend tokens on internal thinking; keep effort low and give a
      // generous budget so the full pack JSON always fits (else it hits max_tokens
      // with no text).
      const msg = await client.messages.create({
        model: MODEL, max_tokens: 6000, system,
        messages: [{ role: "user", content: user }],
        output_config: { effort: "low" },
      });
      spent(admin, "dive-pack", msg.usage);
      if (msg.stop_reason !== "refusal") {
        const text = (msg.content || []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
        prompts = clean(text);
      }
    } catch { prompts = []; }

    if (prompts.length < 5) return json({ prompts: null }, 200);
    prompts = prompts.slice(0, 7);

    try { await admin.from("dive_packs").upsert({ key, theme: normTheme, prompts }, { onConflict: "key", ignoreDuplicates: true }); } catch { /* ignore */ }
    return json({ prompts }, 200);
  } catch (e) {
    return json({ prompts: null, error: String((e as Error)?.message || e) }, 200);
  }
});
