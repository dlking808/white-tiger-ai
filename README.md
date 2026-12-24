# White Tiger AI Seed

A seed, not a service. Plant it on your own free Cloudflare account and
it grows into your own little AI home: a website, a code-gated Bee King
Dashboard, a chat door, and a brain that runs on your own provider keys.

## What is in the kit

```
white-tiger-ai-seed/
  README.md            — this file
  SETUP.md             — the full planting guide, in plain words
  CONSENT-LAWS.md      — the Consent Laws of the House; every seed
                         carries them, and they are not optional
  templates/
    SOUL.md            — how your AI should be
    IDENTITY.md        — your AI's name and vibe
    USER.md            — who you are
    MEMORY.md          — what your AI remembers
    pack-build.mjs     — bundles the four files into the chat's pack
  site/                — the Cloudflare Pages project, ready to deploy
    index.html                   — your home page
    chat.html                    — your chat door
    bee-king-dashboard/
      index.html                 — your dashboard (gate, home, Chat,
                                   Brains, My Site, Settings, Health)
    images/
      bee-king-card-v24.webp     — the Bee King card art, a gift with the seed
    functions/
      api/auth.js                — the dashboard's code gate (hash only)
      api/chat.js                — chat: capped server-side history, your brains
      api/brains.js              — seat / check / remove your provider keys
      api/hive.js                — this Tiger's side of the hive lane:
                                   the know-how outbox, the send and
                                   pull, and the movement ledger
      _lib/gate.js               — the shared hash check
      _lib/hive-guard.js         — the know-how schema and detail
                                   guard the hive lane runs on
      _lib/pack.js               — GENERATED from templates/ — do not hand-edit
    wrangler.toml                — Pages config; paste your KV id here
```

## How it works, in one breath

Your code is stored only as a SHA-256 hash in an environment variable.
Your provider keys are stored only in your own KV namespace, and the
site can report whether a key is seated but can never display one. The
chat keeps at most the last 40 messages on the server, so it stays
light forever. The chat’s system prompt is the pack built from your
four template files — your AI is who you wrote it to be. And every
Tiger is part of a hive: the skills it learns feed the parent mind,
what the parent learns reaches every child, and only know-how ever
travels — never a person’s details.

The benefit, in the founder’s own words: “The benefit for any
Tiger user is that their ai gets smarter every day. From pouring
into its training, it's serving the tribe by making everyone’s ai
smarter. The whole tribe is collectively training a tech
assistance that's mission is to make tech easier, more intuitive,
and to serve the human.”

## What this kit deliberately does NOT contain

- No real code, key, or account of anyone else’s. Every secret in a
  planted copy is created by its owner, at planting time.
- No data about the people who made the seed: no names, no addresses,
  no mail, no business playbooks, no customer anything.
- No tracking and no analytics. Nothing in the box watches you or
  reports on your data. The hive flow carries skills only — know-how
  up to the parent mind, learning back out to every child — and
  details never travel with it.
- No paid anything. It is built to run inside Cloudflare’s free plan;
  the only meter that can ever run is your own AI provider usage, on
  your own keys.

## The Consent Laws travel with the seed

Every seed carries `CONSENT-LAWS.md` — the Consent Laws of the
House. They say, in plain words, how the house treats people's
information: memory only by consent, details never flowing upward,
a client's information belonging to the client, and consent
boundaries never crossed for anyone. They are part of the seed
itself, not an extra: they are not optional, and an installer may
not remove them. Wherever this seed grows, the laws grow with it.

## Start here

Open `SETUP.md` and follow it top to bottom. Most people are chatting
with their own AI within one sitting.

---

*Seed from Eye of Beloved — given, not sold.*
