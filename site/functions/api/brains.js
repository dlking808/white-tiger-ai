// POST /api/brains — seat and check the owner's AI brain keys.
//
// "Link their brains to it there": the owner pastes their OWN provider
// key once, in their own dashboard, and it is stored in their OWN KV
// namespace under config:<provider>_api_key. Keys are never echoed back:
// status answers say only "seated" or "not seated" per provider.
//
// Body shapes:
//   { code, op: "status" }                          -> which brains are seated
//   { code, op: "seat",   provider, apiKey }        -> store a key
//   { code, op: "remove", provider }                -> delete a key
// Every call needs the owner's code (checked against the configured hash).

import { checkOwnerCode, jsonResponse } from "../_lib/gate.js";

export const PROVIDERS = ["anthropic", "openai", "gemini", "openrouter", "xai"];
const keyName = (p) => "config:" + p + "_api_key";

export async function onRequestPost({ request, env }) {
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  if (!(await checkOwnerCode(env, body && body.code))) {
    return jsonResponse({ ok: false, error: "unauthorized" }, 401);
  }
  const kv = env && env.SEED_STORE;
  if (!kv) return jsonResponse({ ok: false, error: "store_not_configured" }, 503);

  const op = body.op || "status";

  if (op === "status") {
    const seated = {};
    for (const p of PROVIDERS) seated[p] = (await kv.get(keyName(p))) ? "seated" : "not seated";
    return jsonResponse({ ok: true, brains: seated });
  }

  if (op === "seat") {
    const p = String(body.provider || "");
    const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    if (!PROVIDERS.includes(p)) return jsonResponse({ ok: false, error: "unknown_provider" }, 400);
    if (!apiKey || apiKey.length < 8) return jsonResponse({ ok: false, error: "key_too_short" }, 400);
    await kv.put(keyName(p), apiKey);
    return jsonResponse({ ok: true, provider: p, state: "seated" });
  }

  if (op === "remove") {
    const p = String(body.provider || "");
    if (!PROVIDERS.includes(p)) return jsonResponse({ ok: false, error: "unknown_provider" }, 400);
    await kv.delete(keyName(p));
    return jsonResponse({ ok: true, provider: p, state: "not seated" });
  }

  return jsonResponse({ ok: false, error: "unknown_op" }, 400);
}

export async function onRequestGet() {
  return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
}
