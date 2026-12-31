// quiz-round — fresh pub-quiz questions for the Christmas Quiz on spindecks.app.
// Given a topic (e.g. "pop culture", "the year in news") and a year, returns a
// round of short question/answer pairs, so the quiz's topical rounds can be kept
// current each year without hand-editing. Generated once per (year, topic) and
// cached in quiz_rounds. Anonymous (verify_jwt off): topic length + year are
// bounded, each call is cheap (haiku, low effort), repeats are served from cache, and
// only NEW_A_DAY new rounds are made a day.
//
// POST { topic, year, count } -> { questions: [{ q: string, a: string }] }
import Anthropic from "npm:@anthropic-ai/sdk@0.132.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2?target=deno";

const MODEL = "claude-haiku-5-5";
const NEW_A_DAY = 30;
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

function clean(raw: string): { q: string; a: string }[] {
  const m = raw.match(/\[[\s\S]*\]/); if (!m) return [];
  let arr: unknown; try { arr = JSON.parse(m[0]); } catch { return []; }
  if (!Array.isArray(arr)) return [];
  const out: { q: string; a: string }[] = []; const seen = new Set<string>();
  for (const it of arr) {
    if (!it || typeof it !== "object") continue;
    const o = it as Record<string, unknown>;
    const q = String(o.q ?? o.question ?? "").trim();
    const a = String(o.a ?? o.answer ?? "").trim();
    if (!q || !a || q.length > 180 || a.length > 120) continue;
    const k = q.toLowerCase(); if (seen.has(k)) continue; seen.add(k);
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
    const year = Math.floor(Number(body.year));
    const count = Math.max(6, Math.min(12, Number(body.count) || 8));
    if (!topicRaw || topicRaw.length > 60 || !Number.isInteger(year) || year < 2000 || year > 2100) return json({ questions: null }, 200);

    const normTopic = topicRaw.toLowerCase().replace(/\s+/g, " ").slice(0, 60);
    const key = `${year}:${normTopic}`;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: cached } = await admin.from("quiz_rounds").select("questions").eq("key", key).maybeSingle();
    if (cached?.questions && Array.isArray(cached.questions) && cached.questions.length >= 5) return json({ questions: cached.questions, cached: true }, 200);

    const apiKey = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
    if (!apiKey) return json({ questions: null, why: "no-key" }, 200);
    const { data: left } = await admin.rpc("ai_take", { p_what: "quiz-round", p_cap: NEW_A_DAY });
    if (left !== true) return json({ questions: null, why: "daily limit" }, 200);

    const system = "You write fun questions for a family and classroom Christmas pub quiz. Each question is one or two sentences with a SINGLE short, unambiguous, factually-correct answer. Keep it suitable for ages 10+ — nothing adult, graphic or offensive, and no gambling or alcohol focus. Mix easy and medium difficulty. Prefer well-established facts you are confident are correct; if unsure of a very recent fact, choose a safer question. Respond with ONLY a JSON array like [{\"q\":\"...\",\"a\":\"...\"}], no prose, no markdown.";
    const user = `Topic: ${normTopic}\nYear: ${year}\nWrite ${count} quiz questions about this topic, pitched to the year ${year} (recent and relevant where it makes sense, but only facts you're sure of). Return a JSON array of {q, a}.`;

    let questions: { q: string; a: string }[] = [];
    try {
      const client = new Anthropic({ apiKey });
      const msg = await client.messages.create({ model: MODEL, max_tokens: 1600, system, messages: [{ role: "user", content: user }], output_config: { effort: "low" } });
      spent(admin, "quiz-round", msg.usage);
      if (msg.stop_reason !== "refusal") {
        const text = (msg.content || []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
        questions = clean(text);
      }
    } catch (e) { return json({ questions: null, why: "ai-error", error: String((e as Error)?.message || e) }, 200); }

    if (questions.length < 5) return json({ questions: null, why: "too-few" }, 200);
    questions = questions.slice(0, count);
    try { await admin.from("quiz_rounds").upsert({ key, topic: normTopic, year, questions }, { onConflict: "key", ignoreDuplicates: true }); } catch { /* ignore */ }
    return json({ questions }, 200);
  } catch (e) {
    return json({ questions: null, error: String((e as Error)?.message || e) }, 200);
  }
});
