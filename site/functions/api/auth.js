// POST /api/auth — the dashboard's code gate.
//
// Body: { code }
// The owner code is checked against the SHA-256 hash configured in the
// SEED_OWNER_CODE_SHA256 environment variable (see _lib/gate.js). Only
// the owner exists in the seed: a right code opens admin mode, anything
// else is refused with 401.

import { checkOwnerCode, jsonResponse } from "../_lib/gate.js";

export async function onRequestPost({ request, env }) {
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  const ok = await checkOwnerCode(env, body && body.code);
  if (!ok) return jsonResponse({ ok: false, error: "unauthorized" }, 401);
  return jsonResponse({
    ok: true,
    mode: "admin",
    name: (env && env.SEED_OWNER_NAME) || "friend",
    health: {
      dashboard: "live",
      chatDoor: "/chat.html",
      note: "Your dashboard and your chat are live. The chat keeps its history on the server in a small capped list, so it stays light and never piles up.",
    },
  });
}

export async function onRequestGet() {
  return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
}
