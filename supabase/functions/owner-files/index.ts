// owner-files: hands the site owner's account a set of private files, and nobody else.
// Files live in the private bucket "owner-files", stored by content: b/<sha256>. sets/<name>.json lists
// which file goes at which path, so a new set goes live in one step once all its files are in.
// verify_jwt is off so the browser's CORS preflight works; the user is checked by hand below.
//
// POST { action: "open", set, have }  -> { version, files: [{ path, sha, type, size, url? }] }
//      owner only (or an upload key). Links last ten minutes and leave out files listed in `have`.
// PUT  (body = the file, x-sha256, x-file-type)       -> stores one file          (upload key only)
// POST { action: "missing", shas }                    -> { missing }              (upload key only)
// POST { action: "commit", set, version, files }      -> makes the set live       (upload key only)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2?target=deno";

const BUCKET = "owner-files";
const LINK_SECONDS = 600;
const SHA = /^[0-9a-f]{64}$/;
const SET = /^[a-z0-9-]{1,32}$/;
const PATH = /^[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/;
const ORIGINS = ["https://spindecks.app", "https://www.spindecks.app", "http://localhost:8123"];
const cors = (origin: string) => ({
  "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status: number, origin: string) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });
const hex = async (b: ArrayBuffer) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("");

type Entry = { path: string; sha: string; type: string; size: number };

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST" && req.method !== "PUT") return json({ code: "method" }, 405, origin);
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const store = admin.storage.from(BUCKET);

    const key = req.headers.get("x-upload-key") || "";
    let uploader = false;
    if (key.length >= 40 && key.length <= 200) {
      const hash = await hex(new TextEncoder().encode(key).buffer as ArrayBuffer);
      const { data } = await admin.from("owner_file_keys").select("hash").eq("hash", hash).gt("expires_at", new Date().toISOString()).maybeSingle();
      uploader = !!data;
    }

    if (!uploader) {
      const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
      const { data: { user } } = await userClient.auth.getUser();
      if (!user) return json({ code: "not_signed_in" }, 401, origin);
      const owners = (Deno.env.get("HIGHROLLER_OWNER_EMAILS") || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
      if (!user.email || !owners.includes(user.email.toLowerCase())) return json({ code: "not_found" }, 404, origin);
      if (req.method === "PUT") return json({ code: "not_found" }, 404, origin);
    }

    if (req.method === "PUT") {
      const body = await req.arrayBuffer();
      const sha = await hex(body);
      if (sha !== req.headers.get("x-sha256")) return json({ code: "bad_hash" }, 400, origin);
      const { error } = await store.upload(`b/${sha}`, body, { contentType: req.headers.get("x-file-type") || "application/octet-stream", upsert: true });
      return error ? json({ code: "store", message: error.message }, 500, origin) : json({ sha }, 200, origin);
    }

    const q = await req.json().catch(() => ({}));

    if (q.action === "open") {
      if (typeof q.set !== "string" || !SET.test(q.set)) return json({ code: "not_found" }, 404, origin);
      const { data: blob } = await store.download(`sets/${q.set}.json`);
      if (!blob) return json({ code: "not_found" }, 404, origin);
      const set: { version: string; files: Entry[] } = JSON.parse(await blob.text());
      const have = new Set(Array.isArray(q.have) ? q.have : []);
      const need = [...new Set(set.files.map((f) => f.sha))].filter((s) => !have.has(s));
      const links = new Map<string, string>();
      if (need.length) {
        const { data, error } = await store.createSignedUrls(need.map((s) => `b/${s}`), LINK_SECONDS);
        if (error || !data || data.some((d) => !d.signedUrl)) return json({ code: "server" }, 500, origin);
        data.forEach((d, i) => links.set(need[i], d.signedUrl));
      }
      return json({ version: set.version, files: set.files.map((f) => ({ ...f, url: links.get(f.sha) })) }, 200, origin);
    }

    if (!uploader) return json({ code: "not_found" }, 404, origin);

    const missing = async (shas: string[]) => {
      const out: string[] = [];
      for (let i = 0; i < shas.length; i += 100) {
        const part = shas.slice(i, i + 100);
        const { data, error } = await store.createSignedUrls(part.map((s) => `b/${s}`), 60);
        if (error) throw error;
        data.forEach((d, j) => { if (d.error || !d.signedUrl) out.push(part[j]); });
      }
      return out;
    };
    if (q.action === "missing" && Array.isArray(q.shas) && q.shas.every((s: unknown) => typeof s === "string" && SHA.test(s)))
      return json({ missing: await missing(q.shas) }, 200, origin);

    if (q.action === "commit" && SET.test(q.set || "") && typeof q.version === "string" && Array.isArray(q.files) && q.files.length
      && q.files.every((f: Entry) => SHA.test(f.sha) && PATH.test(f.path) && typeof f.type === "string" && Number.isInteger(f.size))) {
      const gone = await missing([...new Set<string>(q.files.map((f: Entry) => f.sha))]);
      if (gone.length) return json({ code: "missing", missing: gone }, 409, origin);
      const body = JSON.stringify({ version: q.version, files: q.files });
      const old = await store.download(`sets/${q.set}.json`);
      if (old.data) { // keep the one before, so a bad set can be put back
        const up = await store.upload(`sets/${q.set}.previous.json`, await old.data.arrayBuffer(), { contentType: "application/json", upsert: true });
        if (up.error) return json({ code: "store" }, 500, origin);
      }
      const { error } = await store.upload(`sets/${q.set}.json`, body, { contentType: "application/json", upsert: true, cacheControl: "0" });
      return error ? json({ code: "store", message: error.message }, 500, origin) : json({ ok: true, files: q.files.length }, 200, origin);
    }
    return json({ code: "bad_request" }, 400, origin);
  } catch {
    return json({ code: "server" }, 500, origin);
  }
});
