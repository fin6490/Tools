// codebreaker-gen — AI question sets for the Maths Codebreaker on spindecks.app.
// Given a topic + difficulty, returns a set of short quiz questions whose answers
// are whole numbers, so the generator can map each distinct answer to a letter.
// Generated once per (difficulty, normalized-topic) and cached in cb_sets, so a
// popular topic costs about one model call no matter how many classes use it.
// Anonymous (verify_jwt off): topic length + difficulty are bounded, each call is
// cheap (haiku, low effort), and repeats are served from cache.
//
// POST { topic, difficulty, count } -> { questions: [{ q: string, a: number }] }
import Anthropic from "npm:@anthropic-ai/sdk@0.132.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2?target=deno";

const MODEL = "claude-haiku-5-5";
const cors = () => ({
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
});
const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(), "Content-Type": "application/json", "Cache-Control": "no-store" } });

const DIFFS: Record<string, string> = {
  easy: "ages 9-11: simple, friendly questions; answers mostly 1-30",
  medium: "ages 11-14: moderate questions; answers mostly 1-99",
  hard: "ages 14-16: challenging questions; answers may be 1-200",
};

function clean(raw: unknown): { q: string; a: number }[] {
  let arr: unknown = raw;
  if (typeof raw === "string") {
    const m = raw.match(/\[[\s\S]*\]/); if (!m) return [];
    try { arr = JSON.parse(m[0]); } catch { return []; }
  }
  if (!Array.isArray(arr)) return [];
  const out: { q: string; a: number }[] = [];
  const seenQ = new Set<string>();
  for (const it of arr) {
    if (!it || typeof it !== "object") continue;
    const o = it as Record<string, unknown>;
    const q = String(o.q ?? o.question ?? "").trim();
    const a = Number(o.a ?? o.answer);
    if (!q || q.length > 120) continue;
    if (!Number.isInteger(a) || a < 0 || a > 999) continue;
    const qk = q.toLowerCase();
    if (seenQ.has(qk)) continue; seenQ.add(qk);
    out.push({ q, a });
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors() });
  if (req.method !== "POST") return json({ questions: null }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const topicRaw = String(body.topic ?? "").trim();
    const difficulty = String(body.difficulty ?? "medium").toLowerCase();
    const count = Math.max(12, Math.min(28, Number(body.count) || 24));
    if (!topicRaw || topicRaw.length > 80 || !DIFFS[difficulty]) return json({ questions: null }, 200);

    const normTopic = topicRaw.toLowerCase().replace(/\s+/g, " ").slice(0, 80);
    const key = `${difficulty}:${normTopic}`;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: cached } = await admin.from("cb_sets").select("questions").eq("key", key).maybeSingle();
    if (cached?.questions && Array.isArray(cached.questions) && cached.questions.length >= 12) {
      return json({ questions: cached.questions, cached: true }, 200);
    }

    const apiKey = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
    if (!apiKey) return json({ questions: null }, 200);

    const system = "You write short quiz questions for a classroom codebreaker puzzle. EVERY question must have a single, specific, correct WHOLE-NUMBER answer (a count, a total, a year, a quantity, or a maths result). Avoid questions whose answer is a word, a decimal, a fraction, or negative. Keep each question under 12 words, factually correct, and classroom-appropriate. Make the answers as varied and distinct from each other as you can. Respond with ONLY a JSON array of objects like [{\"q\":\"...\",\"a\":12}], no prose, no markdown.";
    const user = `Topic: ${normTopic}\nDifficulty: ${DIFFS[difficulty]}\nGive ${count} questions as a JSON array. Answers must be whole numbers and as many different values as possible.`;

    let questions: { q: string; a: number }[] = [];
    try {
      const client = new Anthropic({ apiKey });
      const msg = await client.messages.create({
        model: MODEL, max_tokens: 1400, system,
        messages: [{ role: "user", content: user }],
        output_config: { effort: "low" },
      });
      if (msg.stop_reason !== "refusal") {
        const text = (msg.content || []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
        questions = clean(text);
      }
    } catch { questions = []; }

    if (questions.length < 12) return json({ questions: null }, 200);
    questions = questions.slice(0, count);

    try { await admin.from("cb_sets").upsert({ key, topic: normTopic, difficulty, questions }, { onConflict: "key", ignoreDuplicates: true }); } catch { /* ignore */ }
    return json({ questions }, 200);
  } catch (e) {
    return json({ questions: null, error: String((e as Error)?.message || e) }, 200);
  }
});
