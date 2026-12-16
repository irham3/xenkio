# HTTP status checker

`POST /api/status-check` (`functions/api/status-check.ts`) follows a URL's redirects, at most 10, and returns each hop's status, `Location`, time and headers. It never reads a response body. A browser cannot do this itself: a cross-origin `fetch` with `redirect: 'manual'` returns an opaque response.

It needs no binding or variable. Self-hosted builds without Pages Functions (the Docker image) can only use the "Direct from browser" method.

Protections:

- http and https only, ports 80, 443, 8080 and 8443, no credentials in the URL.
- Every hop is checked before it is requested: names are resolved over Cloudflare DNS and refused if any address is private, loopback, link-local or reserved. Cloudflare's egress cannot reach private networks, which covers a name that changes its answer after the check.
- Same-origin requests only, 8 s per hop and 20 s in total.
- 60 checks per IPv4 address or IPv6 /64 per hour, counted in the Cache API of each data center, so it does not spend the KV writes the link shortener needs. It is approximate: simultaneous requests can overshoot it. For a hard limit, add a Cloudflare WAF rate limiting rule on `/api/status-check`.

Local run: `npm run build`, then `npx wrangler pages dev out`.
