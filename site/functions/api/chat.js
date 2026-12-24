// POST /api/chat — the owner's chat door.
//
// Body shapes:
//   { code, message }        -> send a message, get the reply
//   { code, op: "history" }  -> the kept conversation so far
//   { code, op: "clear" }    -> wipe the kept conversation
//
// Design notes:
// - Owner only: the code is checked against the configured hash.
// - The conversation lives SERVER-SIDE in KV (key "convo:main") and is
//   capped at 40 messages. That cap is the anti-lockup design: history
//   can never pile up until the chat chokes.
// - The brain is whichever provider key the owner seated (see
//   /api/brains). Pick order: Anthropic, OpenAI, Gemini, OpenRouter,
//   xAI. Keys and bills are the owner's own — they live in the owner's
//   KV and are charged to the owner's provider accounts.
// - The system prompt is the owner's pack: functions/_lib/pack.js,
//   generated from templates/ by templates/pack-build.mjs.
// - Model names are defaults below; the owner can override any of them
//   by storing config:<provider>_model in KV, and should update the
//   default if a provider renames a model.

import { checkOwnerCode, jsonResponse } from "../_lib/gate.js";
import { PACK_TEXT } from "../_lib/pack.js";

const CONVO_KEY = "convo:main";
const HISTORY_CAP = 40;      // messages kept, total (yours + the AI's)
const TEXT_CAP = 4000;       // chars kept per message
const PICK_ORDER = ["anthropic", "openai", "gemini", "openrouter", "xai"];
const DEFAULT_MODELS = {
  anthropic: "claude-sonnet-4-5",
  openai: "gpt-4o-mini",
  gemini: "gemini-2.0-flash",
  openrouter: "openai/gpt-4o-mini",
  xai: "grok-3",
};
// OpenAI-shaped chat endpoints (OpenRouter and xAI speak this shape too).
const OPENAI_SHAPED = {
  openai: "https://api.openai.com/v1/chat/completions",
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
  xai: "https://api.x.ai/v1/chat/completions",
};

async function loadHistory(kv) {
  try {
    const raw = await kv.get(CONVO_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((m) => m && (m.role === "user" || m.role === "assistant")) : [];
  } catch { return []; }
}

async function saveHistory(kv, history) {
  const capped = history.slice(-HISTORY_CAP).map((m) => ({
    role: m.role,
    text: String(m.text || "").slice(0, TEXT_CAP),
  }));
  await kv.put(CONVO_KEY, JSON.stringify(capped));
  return capped;
}

async function callAnthropic(apiKey, model, system, history) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1500,
      system,
      messages: history.map((m) => ({ role: m.role, content: m.text })),
    }),
  });
  if (!res.ok) throw new Error("anthropic_" + res.status);
  const data = await res.json();
  const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
  if (!text) throw new Error("anthropic_empty");
  return text;
}

async function callOpenAiShaped(provider, apiKey, model, system, history) {
  const res = await fetch(OPENAI_SHAPED[provider], {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer " + apiKey,
    },
    body: JSON.stringify({
      model,
      max_tokens: 1500,
      messages: [{ role: "system", content: system }].concat(
        history.map((m) => ({ role: m.role, content: m.text }))
      ),
    }),
  });
  if (!res.ok) throw new Error(provider + "_" + res.status);
  const data = await res.json();
  const text = data.choices && data.choices[0] && data.choices[0].message
    ? data.choices[0].message.content : "";
  if (!text) throw new Error(provider + "_empty");
  return text;
}

async function callGemini(apiKey, model, system, history) {
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" +
    encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(apiKey);
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: history.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }],
      })),
    }),
  });
  if (!res.ok) throw new Error("gemini_" + res.status);
  const data = await res.json();
  const cand = data.candidates && data.candidates[0];
  const text = cand && cand.content && cand.content.parts
    ? cand.content.parts.map((p) => p.text || "").join("") : "";
  if (!text) throw new Error("gemini_empty");
  return text;
}

async function runBrain(kv, system, history) {
  for (const provider of PICK_ORDER) {
    const apiKey = await kv.get("config:" + provider + "_api_key");
    if (!apiKey) continue;
    const model = (await kv.get("config:" + provider + "_model")) || DEFAULT_MODELS[provider];
    if (provider === "anthropic") return { text: await callAnthropic(apiKey, model, system, history), provider };
    if (provider === "gemini") return { text: await callGemini(apiKey, model, system, history), provider };
    return { text: await callOpenAiShaped(provider, apiKey, model, system, history), provider };
  }
  return null;
}

export async function onRequestPost({ request, env }) {
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  if (!(await checkOwnerCode(env, body && body.code))) {
    return jsonResponse({ ok: false, error: "unauthorized" }, 401);
  }
  const kv = env && env.SEED_STORE;
  if (!kv) return jsonResponse({ ok: false, error: "store_not_configured" }, 503);

  const op = body.op || "send";

  if (op === "history") {
    return jsonResponse({ ok: true, messages: await loadHistory(kv) });
  }
  if (op === "clear") {
    await kv.put(CONVO_KEY, "[]");
    return jsonResponse({ ok: true, messages: [] });
  }
  if (op !== "send") return jsonResponse({ ok: false, error: "unknown_op" }, 400);

  const text = typeof body.message === "string" ? body.message.trim() : "";
  if (!text) return jsonResponse({ ok: false, error: "message_required" }, 400);

  const history = await loadHistory(kv);
  history.push({ role: "user", text: text.slice(0, TEXT_CAP) });

  const system =
    "You are the AI described in the pack below, talking with your owner on their own website.\n\n" +
    PACK_TEXT;
  let out;
  try {
    out = await runBrain(kv, system, history);
  } catch (e) {
    return jsonResponse({ ok: false, error: "brain_failed", detail: String(e && e.message || e) }, 502);
  }
  if (!out) {
    return jsonResponse({
      ok: false,
      error: "no_brain_seated",
      detail: "No brain key is seated yet. Open the dashboard's Brains screen and seat one of your provider keys.",
    }, 409);
  }

  history.push({ role: "assistant", text: out.text });
  const kept = await saveHistory(kv, history);
  return jsonResponse({ ok: true, reply: out.text, brain: out.provider, messages: kept });
}

export async function onRequestGet() {
  return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
}
