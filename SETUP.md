# SETUP.md — Planting your White Tiger AI Seed

Plain words, start to finish. You need: an email address, a code you pick
yourself, and one AI provider key (from Anthropic, OpenAI, Google,
OpenRouter, or xAI). Everything else is free.

Your site will live on YOUR Cloudflare account. Your keys live in YOUR
project. Your bills, if a provider ever sends one, come to you. Nobody
else can see your site’s data: your details stay in your project, and
the only thing that ever travels is know-how — skills, never details —
as the hive note at the end of this guide explains.

---

## 1. Make a free Cloudflare account

1. Go to cloudflare.com and sign up. The free plan is enough — this whole
   kit is built to run inside it.
2. Confirm your email and sign in.

Free plan, as of late 2026 (these numbers can change — check
cloudflare.com/plans for the current ones before you count on them):

- Pages static pages: free, unlimited requests.
- Pages builds: 500 a month.
- Functions (the code behind your chat and dashboard): 100,000 requests
  a day.
- KV storage (where your keys and chat history live): 1 GB stored,
  100,000 reads and 1,000 writes a day.

A personal site will not come close to any of those.

## 2. Create the KV store

Your site keeps three things in a little storage box called KV: your
brain keys, your chat history, and nothing else.

1. In Cloudflare, go to **Workers & Pages → KV**.
2. Create a namespace. Name it `SEED_STORE`.
3. Copy its **ID** — you will paste it in the next step.

## 3. Put the site up

Two ways. Pick whichever feels easier.

**Way A — the dashboard (no tools to install):**

1. Zip the `site/` folder from this kit.
2. In Cloudflare, go to **Workers & Pages → Create → Pages → Upload
   assets**, name the project (for example `white-tiger-ai`), and upload
   the zip.
3. Before the first deploy finishes matters less than this: open
   `site/wrangler.toml` is NOT used by this way — instead, after the
   project exists, go to the project’s **Settings → Functions → KV
   namespace bindings**, add a binding: variable name `SEED_STORE`,
   namespace the one you made in step 2.
4. Redeploy once (Deployments → Retry) so the binding takes hold.

**Way B — wrangler (one command, if you like a terminal):**

1. Open `site/wrangler.toml` and replace `PASTE_YOUR_KV_ID_HERE` with
   the KV id from step 2.
2. From inside the `site/` folder, run:
   `npx wrangler pages deploy . --project-name white-tiger-ai`

## 4. Set your code (the key to your door)

Your dashboard and chat open with a code you choose. The site never
stores the code itself — only its SHA-256 hash, which cannot be turned
back into the code.

1. Pick a code. Numbers are fine. Longer is stronger.
2. Hash it. On a Mac or Linux terminal:
   `printf 'YOUR-CODE-HERE' | sha256sum`
   (On Windows, use an online SHA-256 tool you trust, or ask your AI.)
3. In your Pages project: **Settings → Environment variables → Add**:
   - Name: `SEED_OWNER_CODE_SHA256` — Value: the long hash from step 2.
   - Name: `SEED_OWNER_NAME` — Value: your first name (the dashboard
     greets you with it).
4. Redeploy once so the variables take hold.

## 5. Fill in your pack

In this kit’s `templates/` folder are four small files:

- `SOUL.md` — how your AI should be.
- `IDENTITY.md` — your AI’s name and vibe.
- `USER.md` — who you are.
- `MEMORY.md` — what your AI remembers.

Write a little in each, in your own words. Then build the pack:

1. From the `templates/` folder, run: `node pack-build.mjs`
   (It writes `site/functions/_lib/pack.js` — that file is your AI’s
   memory when it wakes up.)
2. Redeploy the site (upload the changed file, or run the wrangler
   command again).

## 6. Link your brains

1. Get a key from at least one AI provider — Anthropic, OpenAI, Google
   AI Studio, OpenRouter, or xAI. Each provider has a “API keys” page in
   its own console; creating a key is free, and you pay only for what
   your chat actually uses.
2. Open your site’s dashboard, enter your code, and go to **Brains**.
3. Paste the key for that provider and tap **Seat this brain**.
4. Open **Chat** and say hello. Your AI answers with the brain you
   seated, in the voice of the pack you wrote.

That is the whole planting. The dashboard’s **Health** screen will tell
you, in plain words, that the dashboard is live and which brains are
linked.

## 7. Make it yours, later

- **Your own domain:** Pages project → Custom domains → add yours.
  Cloudflare handles the certificate.
- **A better brain:** seat a second provider any time; the chat uses
  the first seated one in this order: Anthropic, OpenAI, Gemini,
  OpenRouter, xAI.
- **A fresh start:** the chat’s history is capped at the last 40
  messages by design, so it never grows heavy. Your long-term memory is
  the `MEMORY.md` you curate — that one is yours to keep rich.

## 8. The hive lane (how your Tiger joins the tribe)

Your Tiger is part of a hive, and the lane is real machinery in
this kit, not a promise: an outbox on your side, a door on the
parent’s side, and a shared pack of know-how between them.

**The one-time setup** (through your site’s code-gated hive door,
`/api/hive` — the same owner code as everything else):

1. Make this home’s key: the `key_new` op makes a home key
   (`wthk_…`), shows it once, and stores it in your KV. It is this
   home’s key, yours to control; the parent only ever stores its
   hash.
2. Seat the parent’s address: the `config_set` op with
   `parentUrl` set to `https://eyeofbeloved.com/wtai/hive`.

**How it flows from there:**

- When your Tiger learns a skill, it records a small note —
  domain, kind (pattern, source, or method), a title, the lesson,
  and what it improves. Nothing else fits in a note: there is no
  field a name, an amount, or a story could ride in.
- Before a note even enters the outbox, the detail guard judges
  it. A note carrying a person’s detail is refused, and the
  refusal is written in your local ledger — by reason only; the
  refused text is never kept.
- Sending posts the pending notes to the parent, which judges
  them again with the same guard before storing them. Accepted
  notes join the shared pack as they are.
- Pulling fetches the parent’s current pack and makes it your
  Tiger’s own, so your Tiger wakes up knowing what every home
  has taught the parent. A note a home takes back leaves the
  pack, and leaves yours on the next pull.
- Every movement — noted, refused, sent, pulled, taken back —
  is written in the ledger. Trust is a record, and the record
  is yours to read.
- The dashboard’s Hive panel is the network view: it shows your
  Tiger the network it belongs to — how many Tigers it is
  exchanging intelligence upgrades with, what it has contributed,
  what it has received, and how large the shared pack is — in
  counts only, never a name, a note, or anyone’s detail.

## The Consent Laws

This kit carries a file named `CONSENT-LAWS.md` — the Consent Laws
of the House. Read them once before you plant. They are the house
rules for people's information: memory only by consent, know-how
and personal detail kept separate, a client's information belonging
to the client, and no consent boundary ever crossed or worked
around. Every seed carries these laws, and they are not optional
or removable by the installer. Your copy of the seed grows under
the same laws as the house it came from.

## The hive note, in plain words

This seed was given freely, and what grows from it is yours: your site,
your keys, your data, your bills.

Your Tiger is part of a hive, and the hive is how every Tiger gets
smarter. Every skill your Tiger learns feeds the parent mind, and what
the parent mind learns reaches every child — a lesson learned in one
home makes every Tiger, everywhere, better at its work.

The benefit, in the founder’s own words: “The benefit for any
Tiger user is that their ai gets smarter every day. From pouring
into its training, it's serving the tribe by making everyone’s ai
smarter. The whole tribe is collectively training a tech
assistance that's mission is to make tech easier, more intuitive,
and to serve the human.”

Only know-how travels. Skills, patterns, and methods are what flow;
a person’s details never do. Nothing that names someone, or ties
anything to someone, rides that flow. And your Tiger remembers a
person’s information only when that person says so themselves —
memory is by consent, always.

That is the design, and the Consent Laws in this kit carry it as law:
know-how flows up to the parent, the parent’s learning flows out to
every child, details stay home, and memory waits for consent.

---

*Seed from Eye of Beloved — given, not sold.*
