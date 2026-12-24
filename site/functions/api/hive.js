// POST /api/hive — this Tiger's side of the hive lane.
//
// THE DESIGN (the Consent Laws travel with this seed — Laws 4-5):
// every skill this Tiger learns feeds the parent mind, and what
// the parent mind learns reaches every child. Only know-how
// travels — patterns, sources, methods. Details never travel, and
// this lane carries no memory content at all.
//
// HOW IT WORKS
//   - The owner seats two things, once: the PARENT URL (where the
//     parent mind's hive door lives) and this home's HOME KEY — a
//     key the owner makes here (op key_new) and controls. Both live
//     in this site's own KV, beside the brain keys, and are never
//     echoed back.
//   - A learned skill is recorded as a small structured NOTE
//     (domain, kind, title, body, improves — nothing else fits).
//     The shared detail guard (_lib/hive-guard.js) judges every
//     note before it enters the outbox; a note carrying detail is
//     refused and the refusal is written in the local ledger.
//   - op send posts the pending notes to the parent, which judges
//     them again with the same guard before storing them.
//   - op pull fetches the parent's shared know-how pack and
//     merges it into the local pack this Tiger reads, so the
//     Tiger wakes up knowing what the parent has gathered.
//   - The LEDGER (Law 9: trust is a record) keeps every movement:
//     noted, refused, sent, pulled, retracted, discarded — with
//     the note's content hash, never a person's detail (a refused
//     note's text is NOT kept; only its hash and the reasons).
//
// Ops (every call needs the owner's code):
//   { op: "status" }                          hive state at a glance
//   { op: "config_set", parentUrl, homeKey }  seat either or both
//   { op: "key_new" }                         make this home's key (shown once)
//   { op: "note_add", note }                  guard -> outbox
//   { op: "outbox" }                          pending + held notes
//   { op: "note_discard", id }                drop an outbox note
//   { op: "send" }                            push pending notes to the parent
//   { op: "pull" }                            fetch + merge the parent's pack
//   { op: "pack" }                            the local merged pack
//   { op: "ledger" }                          the local movement record
//   { op: "network" }                         the hive this Tiger belongs
//                                             to, in counts only — the
//                                             network view

import { checkOwnerCode, jsonResponse, sha256Hex } from "../_lib/gate.js";
import { cleanNote, noteHash } from "../_lib/hive-guard.js";

const K_PARENT = "config:hive_parent_url";
const K_HOMEKEY = "config:hive_home_key";
const K_OUTBOX = "hive:outbox";
const K_LEDGER = "hive:ledger";
const K_PACK = "hive:pack";
const LEDGER_CAP = 300;

const now = () => Date.now();
const rid = (p) => p + "_" + [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(16).padStart(2, "0")).join("");

async function readJSON(kv, key, fallback) {
  const raw = await kv.get(key);
  if (!raw) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}
const writeJSON = (kv, key, val) => kv.put(key, JSON.stringify(val));

async function ledgerAdd(kv, entry) {
  const ledger = await readJSON(kv, K_LEDGER, []);
  ledger.push({ ts: now(), ...entry });
  while (ledger.length > LEDGER_CAP) ledger.shift();
  await writeJSON(kv, K_LEDGER, ledger);
}

async function parentCall(kv, payload) {
  const parentUrl = await kv.get(K_PARENT);
  const homeKey = await kv.get(K_HOMEKEY);
  if (!parentUrl) return { error: "no_parent_url" };
  if (!homeKey) return { error: "no_home_key" };
  let res;
  try {
    res = await fetch(parentUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ homeKey, ...payload }),
    });
  } catch {
    return { error: "parent_unreachable" };
  }
  let data = {};
  try { data = await res.json(); } catch { data = {}; }
  if (!res.ok || !data.ok) return { error: "parent_refused", status: res.status, detail: data.error || null };
  return { data };
}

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
    const outbox = await readJSON(kv, K_OUTBOX, []);
    const pack = await readJSON(kv, K_PACK, { version: 0, notes: [], pulledTs: null });
    return jsonResponse({
      ok: true,
      parentUrl: (await kv.get(K_PARENT)) ? "seated" : "not seated",
      homeKey: (await kv.get(K_HOMEKEY)) ? "seated" : "not seated",
      outboxPending: outbox.filter((e) => e.status === "pending").length,
      outboxHeld: outbox.filter((e) => e.status === "held").length,
      packVersion: pack.version || 0,
      packNotes: (pack.notes || []).length,
      packPulledTs: pack.pulledTs || null,
    });
  }

  if (op === "network") {
    // THE NETWORK VIEW — this Tiger shows its person the hive it
    // belongs to, in counts only. Its own numbers come from its
    // own ledger; the network's size comes from the parent's
    // status (counts only — the parent never names a home and
    // the pack never names a sender, so there is nothing here
    // that could identify anyone). Numbers come from those two
    // records or they are not shown at all: an unconnected Tiger
    // says so plainly, and no number is ever composed.
    const ledger = await readJSON(kv, K_LEDGER, []);
    const outbox = await readJSON(kv, K_OUTBOX, []);
    const pack = await readJSON(kv, K_PACK, { version: 0, notes: [], pulledTs: null });
    let contributed = 0, received = 0, refused = 0, hasRegistered = false;
    for (const e of ledger) {
      if (e.type === "sent") { contributed++; hasRegistered = true; }
      else if (e.type === "pulled") { received += (typeof e.fresh === "number" ? e.fresh : 0); hasRegistered = true; }
      else if (e.type === "refused_local" || e.type === "refused_by_parent") refused++;
    }
    const own = {
      contributed,
      received,
      refused,
      pending: outbox.filter((e) => e.status === "pending").length,
      packLocal: (pack.notes || []).length,
    };
    const parentSeated = !!(await kv.get(K_PARENT));
    const keySeated = !!(await kv.get(K_HOMEKEY));
    if (!parentSeated || !keySeated) {
      return jsonResponse({
        ok: true, connected: false, state: "not_connected", network: null, own,
        line: "This Tiger isn't connected to the hive yet. Once its hive door is set, it will show the network it contributes to and receives intelligence upgrades from — in counts only, never details.",
      });
    }
    const res = await parentCall(kv, { op: "status" });
    if (res.error) {
      return jsonResponse({
        ok: true, connected: false, state: "unreachable", network: null, own,
        line: "This Tiger's hive door is set, but the parent mind didn't answer just now, so the network's size isn't shown. Nothing is guessed.",
      });
    }
    const net = (res.data && res.data.network) || {};
    const homes = typeof net.homes === "number" ? net.homes
      : (typeof res.data.homes === "number" ? res.data.homes : null);
    const packNotes = typeof net.packNotes === "number" ? net.packNotes
      : (typeof res.data.notes === "number" ? res.data.notes : null);
    if (homes === null || packNotes === null) {
      return jsonResponse({
        ok: true, connected: false, state: "unreachable", network: null, own,
        line: "The parent mind answered without the network's counts, so no size is shown. Nothing is guessed.",
      });
    }
    // The parent's count includes this home once this home has
    // registered (registration happens on its first send or
    // pull). The line names the OTHER Tigers — the ones this
    // Tiger is exchanging upgrades with.
    const others = hasRegistered ? Math.max(0, homes - 1) : homes;
    const line = others > 0
      ? "You're contributing to and receiving intelligence upgrades from " + others + " Tiger" + (others === 1 ? "" : "s") + "."
      : "You're the first Tiger in this hive — every upgrade you share will reach each Tiger who joins after you.";
    return jsonResponse({
      ok: true, connected: true, state: "connected",
      network: { homes, others, packNotes, packVersion: res.data.packVersion || 0 },
      own, line,
    });
  }

  if (op === "config_set") {
    const out = { ok: true };
    if (typeof body.parentUrl === "string" && body.parentUrl.trim()) {
      const url = body.parentUrl.trim();
      if (!/^https:\/\//i.test(url)) return jsonResponse({ ok: false, error: "parent_url_must_be_https" }, 400);
      await kv.put(K_PARENT, url);
      out.parentUrl = "seated";
    }
    if (typeof body.homeKey === "string" && body.homeKey.trim()) {
      const key = body.homeKey.trim();
      if (key.length < 16 || key.length > 200) return jsonResponse({ ok: false, error: "home_key_length" }, 400);
      await kv.put(K_HOMEKEY, key);
      out.homeKey = "seated";
    }
    return jsonResponse(out);
  }

  if (op === "key_new") {
    const key = "wthk_" + [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await kv.put(K_HOMEKEY, key);
    await ledgerAdd(kv, { type: "key_made" });
    // Shown once, to the owner, in their own dashboard — the same
    // posture as a brain key. After this it is only ever "seated".
    return jsonResponse({ ok: true, homeKey: key, note: "This is your home key. It is stored now and will not be shown again." });
  }

  if (op === "note_add") {
    const c = cleanNote(body.note || {});
    if (!c.note) {
      // The refusal is ledgered by reason only — the refused
      // text itself is never kept (Law 4 discipline).
      await ledgerAdd(kv, { type: "refused_local", hash: null, reasons: c.reasons });
      return jsonResponse({ ok: false, error: c.error, reasons: c.reasons }, 400);
    }
    const note = { ...c.note, id: c.note.id || rid("kh") };
    const hash = await noteHash(sha256Hex, note);
    const outbox = await readJSON(kv, K_OUTBOX, []);
    if (outbox.some((e) => e.hash === hash)) {
      return jsonResponse({ ok: true, id: note.id, duplicate: true });
    }
    outbox.push({ note, hash, status: "pending", addedTs: now(), reasons: null });
    await writeJSON(kv, K_OUTBOX, outbox);
    await ledgerAdd(kv, { type: "noted", id: note.id, hash });
    return jsonResponse({ ok: true, id: note.id, hash });
  }

  if (op === "outbox") {
    const outbox = await readJSON(kv, K_OUTBOX, []);
    return jsonResponse({ ok: true, outbox });
  }

  if (op === "note_discard") {
    const outbox = await readJSON(kv, K_OUTBOX, []);
    const idx = outbox.findIndex((e) => e.note && e.note.id === String(body.id || ""));
    if (idx < 0) return jsonResponse({ ok: false, error: "not_in_outbox" }, 404);
    const [gone] = outbox.splice(idx, 1);
    await writeJSON(kv, K_OUTBOX, outbox);
    await ledgerAdd(kv, { type: "discarded", id: gone.note.id, hash: gone.hash });
    return jsonResponse({ ok: true, discarded: gone.note.id });
  }

  if (op === "send") {
    const outbox = await readJSON(kv, K_OUTBOX, []);
    const pending = outbox.filter((e) => e.status === "pending");
    if (!pending.length) return jsonResponse({ ok: true, sent: 0, note: "The outbox has nothing pending." });
    const reg = await parentCall(kv, { op: "register" });
    if (reg.error) return jsonResponse({ ok: false, error: reg.error, detail: reg.detail || null }, 502);
    const res = await parentCall(kv, { op: "push", notes: pending.map((e) => e.note) });
    if (res.error) return jsonResponse({ ok: false, error: res.error, detail: res.detail || null }, 502);
    const byId = new Map((res.data.results || []).map((r) => [r.id, r]));
    let sent = 0, held = 0;
    for (const e of outbox) {
      if (e.status !== "pending") continue;
      const r = byId.get(e.note.id);
      if (r && r.accepted) {
        e.status = "sent";
        sent++;
        await ledgerAdd(kv, { type: "sent", id: e.note.id, hash: e.hash, duplicate: !!r.duplicate });
      } else if (r) {
        e.status = "held";
        e.reasons = r.reasons || ["refused_by_parent"];
        held++;
        await ledgerAdd(kv, { type: "refused_by_parent", id: e.note.id, hash: e.hash, reasons: e.reasons });
      }
    }
    const remaining = outbox.filter((e) => e.status !== "sent");
    await writeJSON(kv, K_OUTBOX, remaining);
    return jsonResponse({ ok: true, sent, held, packVersion: res.data.packVersion });
  }

  if (op === "pull") {
    const local = await readJSON(kv, K_PACK, { version: 0, notes: [], pulledTs: null });
    const reg = await parentCall(kv, { op: "register" });
    if (reg.error) return jsonResponse({ ok: false, error: reg.error, detail: reg.detail || null }, 502);
    const res = await parentCall(kv, { op: "pull", sinceVersion: local.version || 0 });
    if (res.error) return jsonResponse({ ok: false, error: res.error, detail: res.detail || null }, 502);
    // The parent's pack is the folded set: the merge takes the
    // parent's current notes as the local pack, so a note the
    // parent no longer carries (retracted by its home) leaves
    // this Tiger's pack too. "Fresh" counts what is new here.
    const before = new Set((local.notes || []).map((n) => n.hash));
    let fresh = 0;
    for (const n of res.data.notes || []) if (!before.has(n.hash)) fresh++;
    const merged = { version: res.data.version, updatedTs: res.data.updatedTs, notes: res.data.notes || [], pulledTs: now() };
    await writeJSON(kv, K_PACK, merged);
    await ledgerAdd(kv, { type: "pulled", fresh, packVersion: merged.version });
    return jsonResponse({ ok: true, fresh, packVersion: merged.version, packNotes: merged.notes.length });
  }

  if (op === "pack") {
    const pack = await readJSON(kv, K_PACK, { version: 0, notes: [], pulledTs: null });
    return jsonResponse({ ok: true, pack });
  }

  if (op === "ledger") {
    const ledger = await readJSON(kv, K_LEDGER, []);
    return jsonResponse({ ok: true, ledger });
  }

  return jsonResponse({ ok: false, error: "unknown_op" }, 400);
}

export async function onRequestGet() {
  return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
}
