// codebreaker-gen — AI question sets for the Maths Codebreaker on spindecks.app.
// Given a topic + difficulty, returns short quiz questions whose answers are whole
// numbers, so the generator can map each distinct answer to a letter. Works for ANY
// topic, numeric or not: the model is taught to reframe a topic into whole-number
// questions (counts, years, quantities, "how many letters in X", …) and we retry
// once with a firmer nudge if the first pass is thin. Generated once per
// (difficulty, normalized-topic) and cached in cb_sets, so a popular topic costs
// about one model call no matter how many classes use it, and only NEW_A_DAY new
// topics are made a day. Anonymous (verify_jwt off).
//
// POST { topic, difficulty, count } -> { questions: [{ q: string, a: number }] }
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

const DIFFS: Record<string, string> = { easy: "ages 9-11", medium: "ages 11-14", hard: "ages 14-16" };

function clean(raw: string): { q: string; a: number }[] {
  const m = raw.match(/\[[\s\S]*\]/); if (!m) return [];
  let arr: unknown; try { arr = JSON.parse(m[0]); } catch { return []; }
  if (!Array.isArray(arr)) return [];
  const out: { q: string; a: number }[] = []; const seen = new Set<string>();
  for (const it of arr) {
    if (!it || typeof it !== "object") continue;
    const o = it as Record<string, unknown>;
    const q = String(o.q ?? o.question ?? "").trim();
    const a = Number(o.a ?? o.answer);
    if (!q || q.length > 120) continue;
    if (!Number.isInteger(a) || a < 0 || a > 999) continue;
    const qk = q.toLowerCase(); if (seen.has(qk)) continue; seen.add(qk);
    out.push({ q, a });
  }
  return out;
}
const distinct = (qs: { a: number }[]) => new Set(qs.map((x) => x.a)).size;

const SYSTEM = "You turn ANY topic into short quiz questions that EACH have a single, correct, non-negative WHOLE-NUMBER answer, for a classroom codebreaker puzzle. The topic may not be mathematical: reframe it into number-answer questions using techniques that always work: counts; the NUMBER OF LETTERS in a key word (How many letters are in RAINBOW? -> 7) - use this a lot; years and dates; quantities, sizes, positions or rankings; simple maths about the topic. Rules: every answer is a whole number; keep each question under 14 words; be factually correct and classroom-appropriate; make answers as VARIED as you can. Respond with ONLY a JSON array like [{\"q\":\"...\",\"a\":12}], no prose, no markdown, no code fences.";

async function gen(client: Anthropic, topic: string, diff: string, count: number, firm: boolean): Promise<{ qs: { q: string; a: number }[]; raw: string; usage: unknown }> {
  const user = `Topic: ${topic}\nAge: ${DIFFS[diff]}\nGive ${count} questions as a JSON array. Every answer must be a whole number; use many DIFFERENT values.${firm ? " You MUST return at least " + count + " items; lean on 'how many letters in WORD' questions to reach the count." : ""}`;
  const msg = await client.messages.create({ model: MODEL, max_tokens: 2200, system: SYSTEM, messages: [{ role: "user", content: user }], output_config: { effort: "low" } });
  if (msg.stop_reason === "refusal") return { qs: [], raw: "[refusal]", usage: msg.usage };
  const raw = (msg.content || []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
  return { qs: clean(raw), raw, usage: msg.usage };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors() });
  if (req.method !== "POST") return json({ questions: null }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const topicRaw = String(body.topic ?? "").trim();
    const difficulty = String(body.difficulty ?? "medium").toLowerCase();
    const debug = !!body.debug;
    const count = Math.max(16, Math.min(28, Number(body.count) || 24));
    if (!topicRaw || topicRaw.length > 80 || !DIFFS[difficulty]) return json({ questions: null }, 200);

    const normTopic = topicRaw.toLowerCase().replace(/\s+/g, " ").slice(0, 80);
    const key = `${difficulty}:${normTopic}`;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: cached } = await admin.from("cb_sets").select("questions").eq("key", key).maybeSingle();
    if (cached?.questions && Array.isArray(cached.questions) && cached.questions.length >= 12) return json({ questions: cached.questions, cached: true }, 200);

    const apiKey = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();
    if (!apiKey) return json({ questions: null, why: "no-key" }, 200);
    const { data: left } = await admin.rpc("ai_take", { p_what: "codebreaker-gen", p_cap: NEW_A_DAY });
    if (left !== true) return json({ questions: null, why: "daily limit" }, 200);
    const client = new Anthropic({ apiKey });
    const good = (qs: { a: number }[]) => qs.length >= 12 && distinct(qs) >= 8;
    let r = { qs: [] as { q: string; a: number }[], raw: "", usage: null as unknown };
    try {
      r = await gen(client, normTopic, difficulty, count, false);
      spent(admin, "codebreaker-gen", r.usage);
      if (!good(r.qs)) { const r2 = await gen(client, normTopic, difficulty, count, true); spent(admin, "codebreaker-gen", r2.usage); if (distinct(r2.qs) > distinct(r.qs)) r = r2; }
    } catch (e) { return json({ questions: null, why: "ai-error", error: String((e as Error)?.message || e) }, 200); }
    if (!good(r.qs)) return json({ questions: null, why: "too-few", ...(debug ? { parsed: r.qs.length, distinct: distinct(r.qs), raw: r.raw.slice(0, 600) } : {}) }, 200);
    const questions = r.qs.slice(0, count);
    try { await admin.from("cb_sets").upsert({ key, topic: normTopic, difficulty, questions }, { onConflict: "key", ignoreDuplicates: true }); } catch { /* ignore */ }
    return json({ questions }, 200);
  } catch (e) {
    return json({ questions: null, error: String((e as Error)?.message || e) }, 200);
  }
});
