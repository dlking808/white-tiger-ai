// hive-guard.js — the White Tiger hive lane's know-how schema and
// detail guard. THE SAME FILE lives here in the seed kit
// (site/functions/_lib/hive-guard.js) and on the parent side
// (functions/wtai/_lib/hive-guard.js in the house tree). Keep them
// in step, byte for byte below this header: a note is judged by
// the same test on the child's side before it is sent and on the
// parent's side before it is stored, so detail is refused twice,
// by the same rules.
//
// THE LAW (Consent Laws 4 and 5): patterns, sources, and methods
// are know-how and may travel. Anything that names a person, ties
// an amount to a person, or could identify someone is detail and
// never travels. This lane carries NO memory content at all.
//
// THE WALL AND THE NET. The wall is the closed schema: a note has
// exactly five content fields (domain, kind, title, body,
// improves), each capped short, with domain and kind drawn from
// closed lists. There is no field a name, an amount, a contact, or
// a story could ride in. The net is the detail scan over the text
// that remains: it refuses email addresses and handles, phone- and
// account-shaped digit runs, money amounts, street addresses,
// possessive references to a person's case or family, and
// capitalized word pairs that read as a person's name (public
// institutions and the house's own product names are allowed —
// naming where things hide is know-how). The net is a heuristic;
// the schema is the wall. Both run, on both sides, every time.

export const HIVE_DOMAINS = [
  "money-finding", "unclaimed-property", "claims", "refunds",
  "banking", "insurance", "benefits", "travel", "home",
  "communication", "search", "general",
];
export const HIVE_KINDS = ["pattern", "source", "method"];

export const NOTE_LIMITS = { title: 90, body: 700, improves: 180 };

// Words that commonly open a sentence — a capitalized pair that
// starts with one of these is sentence case, not a name.
const SENTENCE_STARTERS = new Set([
  "the", "a", "an", "this", "that", "these", "those", "when", "if",
  "in", "on", "at", "for", "to", "from", "by", "with", "it", "one",
  "most", "many", "some", "any", "each", "every", "check", "start",
  "use", "keep", "ask", "look", "try", "note", "always", "never",
  "before", "after", "during", "under", "over", "free", "online",
]);

// Capitalized phrases that are institutions, programs, or the
// house's own products — naming a source is know-how (Law 4).
const ALLOWED_PHRASES = new Set([
  "social security", "social security administration",
  "internal revenue service", "department of the treasury",
  "veterans affairs", "bank of america", "unclaimed property",
  "bee king", "white tiger", "eye of beloved", "easy st",
  "medicare part", "federal benefits unit",
]);

function detailScan(text) {
  const reasons = [];
  const t = " " + String(text || "") + " ";
  if (/@/.test(t)) reasons.push("contains an @ (email or handle)");
  if (/https?:\/\/[^\s]*@/i.test(t)) reasons.push("contains a personal link");
  // Phone / SSN / account shaped digit runs: any run holding 7+
  // digits, or any single unbroken run of 5+ digits.
  const runs = t.match(/\+?[\d][\d\s().-]{4,}\d/g) || [];
  for (const r of runs) {
    const digits = r.replace(/\D/g, "");
    if (digits.length >= 7) { reasons.push("contains a phone- or account-shaped number"); break; }
  }
  if (/\d{5,}/.test(t)) reasons.push("contains a long digit run (account, card, or id number)");
  // Money amounts: a currency symbol with a number, or a number
  // wearing a currency word. An amount tied to anything is detail
  // risk; know-how never needs one.
  if (/[$€£¥]\s?\d/.test(t) || /\b\d[\d,]*(\.\d{1,2})?\s?(dollars|usd|euros|pounds|bucks|cents)\b/i.test(t)) {
    reasons.push("contains a money amount");
  }
  // Street address: number + name + street word.
  if (/\b\d+\s+[A-Za-z][\w']*\s+(street|avenue|road|lane|drive|court|boulevard|highway)\b/i.test(t)) {
    reasons.push("contains a street address");
  }
  // Possessive references to a person's own case or family.
  if (/\b(my|his|her|their)\s+(client|customer|husband|wife|mother|father|brother|sister|son|daughter|claim|case)\b/i.test(t)) {
    reasons.push("refers to a person's own case or family");
  }
  // Capitalized word pairs that read as a person's name.
  const pairs = t.match(/[A-Z][a-z]{1,}(?:\s+[A-Z][a-z]{1,})+/g) || [];
  for (const p of pairs) {
    const words = p.toLowerCase().split(/\s+/);
    const rest = SENTENCE_STARTERS.has(words[0]) ? words.slice(1) : words;
    if (rest.length < 2) continue;
    if (ALLOWED_PHRASES.has(rest.join(" "))) continue;
    // A longer phrase is fine if its last two words are allowed
    // (e.g. "The Federal Benefits Unit" handled above); otherwise
    // two or more capitalized words in a row read as a name.
    reasons.push("contains words that read as a person's name: " + p.trim());
    break;
  }
  return reasons;
}

// cleanNote(raw) -> { note } or { error, reasons }.
// The note that comes out is rebuilt field by field — nothing
// rides along that the schema did not name.
export function cleanNote(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { error: "A know-how note must be an object.", reasons: ["not_an_object"] };
  }
  const allowed = ["id", "domain", "kind", "title", "body", "improves"];
  for (const k of Object.keys(raw)) {
    if (!allowed.includes(k)) {
      return { error: "A know-how note carries only domain, kind, title, body, improves.", reasons: ["unknown_field:" + k] };
    }
  }
  const reasons = [];
  let id = null;
  if (raw.id !== undefined && raw.id !== null && raw.id !== "") {
    if (typeof raw.id !== "string" || !/^kh_[a-z0-9-]{6,64}$/i.test(raw.id)) {
      return { error: "That note id does not fit.", reasons: ["bad_id"] };
    }
    id = raw.id;
  }
  const domain = String(raw.domain || "").trim().toLowerCase();
  if (!HIVE_DOMAINS.includes(domain)) reasons.push("unknown_domain");
  const kind = String(raw.kind || "").trim().toLowerCase();
  if (!HIVE_KINDS.includes(kind)) reasons.push("unknown_kind");
  const clean = (v, max) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
  const title = clean(raw.title, NOTE_LIMITS.title);
  const body = clean(raw.body, NOTE_LIMITS.body);
  const improves = clean(raw.improves, NOTE_LIMITS.improves);
  if (title.length < 4) reasons.push("title_too_short");
  if (body.length < 10) reasons.push("body_too_short");
  if (improves.length < 3) reasons.push("improves_too_short");
  if (typeof raw.title === "string" && raw.title.trim().length > NOTE_LIMITS.title) reasons.push("title_too_long");
  if (typeof raw.body === "string" && raw.body.trim().length > NOTE_LIMITS.body) reasons.push("body_too_long");
  if (typeof raw.improves === "string" && raw.improves.trim().length > NOTE_LIMITS.improves) reasons.push("improves_too_long");
  if (!reasons.length) {
    for (const r of detailScan(title + "\n" + body + "\n" + improves)) reasons.push("detail:" + r);
  }
  if (reasons.length) {
    return { error: "This note did not pass the know-how test (Consent Laws 4-5): " + reasons.join("; "), reasons };
  }
  return { note: { id, domain, kind, title, body, improves } };
}

// The content hash is the pack's dedupe key and the ledger's
// reference: two homes that learn the same lesson produce the
// same hash, and the pack keeps one copy.
export async function noteHash(sha256Hex, note) {
  const norm = [note.domain, note.kind, note.title, note.body, note.improves]
    .map((s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " "))
    .join("\n");
  return sha256Hex(norm);
}
