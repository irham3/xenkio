# Link shortener: running and moderating it

The shortener runs as Cloudflare Pages Functions in `functions/`, next to the static site.

## What it needs on the Pages project

| Setting | Where | Value |
|---|---|---|
| KV binding `LINKS` | Settings > Bindings | the `xenkio-links` namespace |
| Secret `TURNSTILE_SECRET` | Settings > Variables and secrets | the secret key of the "Xenkio" Turnstile widget |

The public site key is in `src/features/link-shortener/lib/config.ts`. The widget allows `xenkio.com` and `xenkio.pages.dev`. Do not add a `wrangler.toml`: for a Pages project it would override the bindings set in the dashboard.

## Data

- `l:<alias>` holds `{ url, tokenHash, createdAt }`. The edit key itself is never stored, only its SHA-256 hash.
- `r:<ip>:<hour>` counts creates per address (20 an hour) and expires after an hour.

## Removing an abusive link

Reports arrive as GitHub issues. Delete the alias, which makes its address answer 404:

```bash
npx wrangler kv key delete "l:<alias>" --namespace-id <id of xenkio-links> --remote
```

To refuse a destination host for good, add it to `BLOCKED_HOSTS` in `functions/_lib/blocklist.ts` (subdomains are covered).

## Run it locally

```bash
npm run build
printf 'TURNSTILE_SECRET=1x0000000000000000000000000000000AA\n' > .dev.vars
npx wrangler pages dev out --kv LINKS
```

On localhost the form uses Cloudflare's always-pass test site key, and `.dev.vars` holds the matching test secret. `.dev.vars` and `.wrangler/` are ignored by Git.

## Known limits

- KV has no atomic check-and-set. Two creates of the same alias at the same instant can both succeed and the later write wins. If that is abused, move the records to D1 with a UNIQUE alias column or a Durable Object.
- A deleted alias can be registered again.
- A change to a link can take up to about a minute to reach every location.
