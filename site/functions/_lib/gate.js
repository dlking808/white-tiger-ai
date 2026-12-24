// _lib/gate.js — the shared door check for the White Tiger AI Seed.
//
// Only the SHA-256 hash of the owner's code is ever configured, in the
// environment variable SEED_OWNER_CODE_SHA256 (set at setup time — see
// SETUP.md). A raw code never lives in this code, and a code typed into
// the site is hashed and compared in constant time, then forgotten.

const enc = new TextEncoder();

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(String(text)));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Constant-time string compare (lengths leak, values do not).
export function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export function jsonResponse(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

// True when the presented code is the owner's code.
// Fails closed: if no hash is configured yet, nobody gets in.
export async function checkOwnerCode(env, code) {
  const want = env && env.SEED_OWNER_CODE_SHA256;
  if (!want || typeof code !== "string" || !code) return false;
  const digest = await sha256Hex(code);
  return timingSafeEqual(digest, String(want).trim().toLowerCase());
}
