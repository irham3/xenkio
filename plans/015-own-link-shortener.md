# Plan 015: Run our own link shortener on Cloudflare Pages, with edit and delete by the creator

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 82612276..HEAD -- src/features/link-shortener src/app/tools/link-shortener public/_redirects next.config.ts`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: L
- **Risk**: HIGH (public redirect service can be abused; needs a Cloudflare KV namespace and a Turnstile site key the operator must create)
- **Depends on**: none
- **Category**: direction (feature)
- **Planned at**: commit `82612276`, 2026-12-09

## Why this matters

The current tool sends the visitor's URL to v.gd. That is a third party, and it limits the alias to letters, digits and `_` (5 to 30 characters). A shortener on our own domain removes the third party, allows hyphens and any alias a browser accepts, and lets the creator edit the destination or delete the link later. The site has no accounts, so ownership is proven with a secret token handed out at creation.

## Current state

- Static export: `next.config.ts` sets `output: 'export'` only during build, for Cloudflare Pages. `public/_redirects` and `public/_headers` exist. There is no `functions/` folder, so no server code runs today.
- `src/features/link-shortener/lib/link-shortener-utils.ts`: `isValidUrl` (http/https, no credentials), `isValidAlias` (`/^[A-Za-z0-9_]{5,30}$/`, the v.gd rule), `shortenUrl` calls `https://v.gd/create.php`, `readShortenResponse`, `parseHistory`.
- `src/features/link-shortener/hooks/use-link-shortener.ts`: reducer with history in `localStorage` key `link-shortener-history`, max 20 entries. `ShortenedLink` in `types.ts` is `{ id, originalUrl, shortUrl, createdAt }`.
- `src/app/tools/link-shortener/page.tsx` metadata says the URL is sent to v.gd.
- The site markets itself as private and on-device. A server-side shortener is the first feature that must store user data; the copy has to say so plainly.

## Decisions already made

- Runs on Cloudflare Pages Functions with one KV namespace (`LINKS`). No new vendor.
- All short links live under `/s/<alias>`. The prefix keeps them out of every site route, so no reserved-word list is needed.
- **Alias**: no extra rules beyond what a browser accepts in a URL path segment. Any characters allowed; the server stores the decoded alias and matches it exactly (case-sensitive, like a normal URL path). Only these are refused, because they cannot work in a path: empty, `/`, `?`, `#`, `\`, control characters, and aliases longer than 200 characters (KV key limit is 512 bytes). A visitor who sends no alias gets a random 7-character one from `a-z0-9`.
- **Destination**: any URL the browser can open. The one exception is that the scheme must be `http:` or `https:` (a redirect to `javascript:`, `data:` or `file:` is refused by browsers and would only create broken or hostile links). Credentials inside the URL stay refused, as today.
- Ownership: a random 256-bit `manage token` returned once at creation. The server stores only its SHA-256 hash. The browser keeps the token in `localStorage` next to the link.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test` | pass |
| Build | `npm run build` | exit 0, no warnings |
| Local Functions run | `npx wrangler pages dev out --kv LINKS` | serves site and `/api`, `/s` locally |

## Scope

**In scope**:
- `functions/s/[alias].ts` (create): `GET /s/<alias>` redirect.
- `functions/api/links/index.ts` (create): `POST` create.
- `functions/api/links/[alias].ts` (create): `GET` (reload by key), `PATCH` edit, `DELETE` remove.
- `functions/_lib/` (create): validation, token hashing, rate limit, Turnstile check, shared by the three files.
- `src/features/link-shortener/**` (replace the v.gd client with a client for our API; keep the file layout).
- `src/app/tools/link-shortener/page.tsx` (copy and metadata).
- `public/sw.js`: skip `/s/` and `/api/` so the service worker never caches a redirect.
- `vitest.config.ts` and `package.json` (`format` scripts) to cover `functions/`.
- `wrangler.toml` (create, KV binding names only; no secrets).
- `docs/` one short operator note on the KV namespace and Turnstile keys.

**Out of scope** (do NOT touch):
- Other tools, the offline pack, and `src/lib/offline-pack.ts`. This tool needs the network and must say so, since the rest of the site works offline.
- Accounts, login, click analytics, QR codes, bulk import.

## Git workflow

- Branch: `feat/own-link-shortener` from `master`.
- Conventional commits, e.g. `feat(link-shortener): redirect and create endpoints`. No AI attribution lines.
- Merge to `master` goes through an issue and a PR that links it with `Closes #<n>`, as the repo rules require.
- Do NOT push or open a PR unless the operator asks.

## Implementation notes (2026-12-09)

- Built on `feat/own-link-shortener`. Create order is: size and JSON check, rate limit, format checks, Turnstile, then write (cheap checks before the Cloudflare call).
- The public Turnstile site key sits in `src/features/link-shortener/lib/config.ts`; localhost uses Cloudflare's always-pass test key. No site-key variable in the dashboard.
- Stored destinations are normalised with `new URL(url).href`.
- Old v.gd history (`link-shortener-history`) is left in localStorage and no longer shown; the list now uses `link-shortener-links`.

## Accepted limits (2026-12-09)

- KV has no atomic check-and-set, so two creates of the same alias within a fraction of a second can both succeed and the later write wins. Accepted for now. If abuse shows up, move link records to D1 with a UNIQUE alias column or a Durable Object.
- A deleted alias is free again. Chosen on purpose by the owner: old shared links to it can later point somewhere else.

## Steps

### Step 0: Operator prerequisites (STOP gate)

The operator creates: a KV namespace for `LINKS` (production and preview) bound to the Pages project, and a Turnstile widget (site key public, secret key as Pages secret `TURNSTILE_SECRET`). Confirm both exist before writing endpoint code.

**Verify**: operator states the binding name `LINKS` and the secret `TURNSTILE_SECRET` are set; `npx wrangler pages dev out --kv LINKS` starts without a binding error.

### Step 1: Pure helpers and tests

Create `functions/_lib/alias.ts` with `validateAlias(alias: string): { ok: true } | { ok: false; reason: string }` implementing exactly the alias rule above, `randomAlias(): string` (7 characters from `a-z0-9`, using `crypto.getRandomValues`), and `validateDestination(url: string)` (http/https, no credentials, at most 2048 characters). Create `functions/_lib/token.ts` with `newToken()` (32 random bytes, base64url) and `hashToken(token)` (SHA-256 hex). Add `functions/_lib/*.test.ts`: alias with `-`, alias with `/` refused, empty refused, 201 characters refused, a Unicode alias accepted, `javascript:` destination refused, token hash is stable and differs per token. Reuse the repo's vitest config; if it does not pick up `functions/`, add that folder to `include` in `vitest.config.ts`.

**Verify**: `npm test -- functions` → pass.

### Step 2: Redirect endpoint

`GET /s/<alias>`: look up `LINKS` key `l:<alias>`; found → `302` with `Location` set to the stored URL (use 302 so an edit takes effect without browser caches); not found or deleted → `404` with a plain page that links to the tool. Send `Cache-Control: no-store` and `Referrer-Policy: no-referrer`. Never render the destination into HTML.

**Verify**: with `wrangler pages dev`, create a key by hand, then `curl -sI localhost:8788/s/test-1` shows `302` and the right `Location`; a missing alias shows `404`.

### Step 3: Create endpoint

`POST /api/links` with JSON `{ url, alias?, turnstile }`. Order: verify the Turnstile token with Cloudflare's `siteverify`; validate destination and alias; rate limit per IP (store a counter in KV with a 1 hour TTL, limit 20 creates per hour; the operator may tune it); refuse an alias that already exists with `409`; write `l:<alias>` = `{ url, tokenHash, createdAt }`; respond `201` with `{ alias, shortUrl, manageToken }`. The token appears in this response only. Body larger than 4 KB → `413`.

**Verify**: `curl` with a valid body returns `201` and a token; the same alias again returns `409`; 21 quick calls from one IP end in `429`.

### Step 4: Edit and delete endpoints

`PATCH /api/links/<alias>` with header `Authorization: Bearer <manageToken>` and body `{ url }` replaces the destination. `DELETE /api/links/<alias>` removes the key. Compare `hashToken(token)` with the stored hash using a constant-time comparison. A wrong or missing token returns `403` with the same body whether or not the alias exists, so aliases cannot be probed. Deleted aliases become free again; say so in the UI.

**Verify**: PATCH with the right token changes the `Location` seen in Step 2; wrong token → `403`; DELETE then GET → `404`.

### Step 5: Tool UI

Replace the v.gd client in `src/features/link-shortener/lib/link-shortener-utils.ts` with calls to the three endpoints; delete `isValidAlias`'s v.gd rule and the v.gd response parsing, and share the alias rule through one module so the form and the server cannot drift (the client check is a convenience; the server decides). Add the Turnstile widget to the form. Extend `ShortenedLink` with `alias` and `manageToken`; the history list shows Copy, Edit destination and Delete per row. Show the token warning once: "Your browser keeps the key that lets you edit or delete this link. Clearing site data loses it." Offer "Copy edit key" so the user can back it up; accept a pasted key to manage a link from another browser. Offline: show "This tool needs a connection" instead of an error. Remove the v.gd text from the page description and add the honest line that the destination URL is stored on Xenkio's servers.

**Verify**: `npm run typecheck && npm run lint` → exit 0; manual: create, copy, open the short link, edit the destination, open again (new target), delete, open (404).

### Step 6: Abuse controls

Add a blocklist check at create time for destinations whose host is on a list kept in `functions/_lib/blocklist.ts` (start with the operator's list; can be empty). Add a `/report` form target (a mailto link is enough) on the 404 and tool pages. Document in `docs/` how to delete a reported alias with `wrangler kv key delete l:<alias>`. Do not add Safe Browsing or any third-party URL check without the operator's approval, because that would send URLs to another party.

**Verify**: a blocklisted host returns `422` at create time.

### Step 7: Full gate

Run `npm run format:check && npm run lint && npm run typecheck && npm test && npm run build`. Run the BLA read-only checks on `out/` as the repo rules require and report findings.

**Verify**: all exit 0, no warnings; `out/` still contains no server code, and `functions/` deploys separately with Pages.

## Test plan

- Unit: alias rule, destination rule, token hash (Step 1).
- Manual: the create, edit, delete, 404 and rate-limit flows from Steps 2 to 5.
- No e2e.

## Done criteria

- [ ] KV and Turnstile exist and are bound (Step 0)
- [ ] Aliases with `-` and other URL-safe characters work; `/ ? # \` and over-long aliases are refused
- [ ] Creator can edit and delete with the key; a wrong key gets `403`
- [ ] No request goes to v.gd any more (`grep -rn "v.gd" src functions` empty)
- [ ] Page copy says the URL is stored on Xenkio's servers and that the tool needs a connection
- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build` exit 0 with no warnings
- [ ] Only in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- The operator cannot create KV or Turnstile (the design depends on both).
- Pages Functions cannot be deployed from this repo's current Cloudflare setup (check how the site is deployed before writing code).
- You would need a third-party service for abuse checks.

## Maintenance notes

- This is the only part of Xenkio that stores user data. Keep it out of the offline pack and say so in the privacy copy.
- Abuse handling is ongoing work. Someone has to read reports and delete aliases.
- KV is eventually consistent; an edit can take up to about 60 seconds to show on every edge. Mention it near the Edit button.
- Deferred: link expiry, click counts, custom domains, QR code per link.
