// dive-grade — grade a single free-typed answer in Deep Dive (the maths rarity
// game) on spindecks.app. Every dive is now open "name one of these" prompts, and
// no list of accepted answers can cover every valid one. When the local fuzzy
// matcher doesn't recognise what a player typed, the player can INSIST, and the
// client asks here: is this a genuinely correct, on-topic answer to the prompt,
// and if so, how rare is it (tier 0 = obvious .. 5 = obscure-but-correct)? Returns
// -1 if it's wrong, made up or off-topic. The player must opt in per prompt, so a
// model call happens only when someone argues for an unlisted answer; it can only
// ever ACCEPT a genuinely correct answer the banks missed, never change a scored
// one. Anonymous (verify_jwt off): inputs are length-bounded and each call is
// cheap (haiku, low effort).
//
// POST { theme, prompt, tiers: [csv x6], answer } -> { tier: 0..5 | -1 }
import Anthropic from "npm:@anthropic-ai/sdk@0.132.0";

const MODEL = "claude-haiku-5-5";
const cors = () => ({
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
});
const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(), "Content-Type": "application/json", "Cache-Control": "no-store" } });

// Parse the model's reply into a tier in [-1, 5]. Accepts a bare number or a
// small JSON object {valid, tier}. Anything unparseable is treated as "wrong".
function parseTier(raw: string): number {
  const text = String(raw || "").trim();
  const m = text.match(/\{[\s\S]*\}/);
  if (m) {
    try {
      const o = JSON.parse(m[0]);
      if (o && (o.valid === false || o.correct === false)) return -1;
      const t = Number(o.tier);
      if (Number.isFinite(t)) return Math.max(-1, Math.min(5, Math.round(t)));
    } catch { /* fall through */ }
  }
  const n = text.match(/-?\d+/);
  if (n) { const t = Number(n[0]); if (Number.isFinite(t)) return Math.max(-1, Math.min(5, Math.round(t))); }
  return -1;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors() });
  if (req.method !== "POST") return json({ tier: -1 }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const theme = String(body.theme ?? "").trim().slice(0, 80);
    const prompt = String(body.prompt ?? "").trim().slice(0, 160);
    const answer = String(body.answer ?? "").trim().slice(0, 60);
    const tiersIn = Array.isArray(body.tiers) ? (body.tiers as unknown[]).slice(0, 6).map((x) => String(x ?? "").slice(0, 200)) : [];
    if (!prompt || !answer || answer.length < 1) return json({ tier: -1 }, 200);

    const apiKey = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
    if (!apiKey) return json({ tier: -1 }, 200);

    const banks = tiersIn.map((t, i) => `tier ${i}: ${t || "(none)"}`).join("\n");
    const system = "You are the judge for \"Deep Dive\", a maths-and-knowledge game where players name a member of a category and rarer/cleverer correct answers score higher. You are given a prompt, some example accepted answers grouped into six rarity tiers (tier 0 = most obvious/common, tier 5 = most obscure but still correct), and ONE answer a player typed that the game's own matcher did not already recognise. Your job is to be fair to the player: if their answer is a genuinely correct, on-topic member of that category, ACCEPT it — even when it is nowhere in the examples (the examples are only a sample, not the full list of correct answers). Judge how rare/obscure a correct answer is RELATIVE to the examples and return the single best-fitting tier 0..5 (more obscure than everything listed can be 5; a very common one 0). Return tier -1 ONLY when you are confident the answer is wrong, made up, or off-topic — not merely because it is unfamiliar or missing from the examples. Do not reject a well-known correct answer. Keep it classroom-appropriate. Respond with ONLY compact JSON: {\"valid\":true,\"tier\":3} or {\"valid\":false,\"tier\":-1}. No prose.";
    const user = `Theme: ${theme || "(general)"}\nPrompt: ${prompt}\nExample accepted answers by rarity tier:\n${banks}\n\nPlayer's answer: "${answer}"\n\nGrade it.`;

    let tier = -1;
    try {
      const client = new Anthropic({ apiKey });
      const msg = await client.messages.create({
        model: MODEL, max_tokens: 60, system,
        messages: [{ role: "user", content: user }],
        output_config: { effort: "low" },
      });
      if (msg.stop_reason !== "refusal") {
        const text = (msg.content || []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
        tier = parseTier(text);
      }
    } catch { tier = -1; }

    return json({ tier }, 200);
  } catch (e) {
    return json({ tier: -1, error: String((e as Error)?.message || e) }, 200);
  }
});
