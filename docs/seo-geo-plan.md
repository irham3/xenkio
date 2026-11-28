# Xenkio SEO and GEO marketing plan

Written 28 November 2026. Everything below happens outside the code and needs the owner's accounts.

## 1. Fix first

1. Deploy the current build. On 28 November the live site returned 404 for `/llms.txt`, showed "Xenkio" twice in the home title, and served a `robots.txt` with a `Disallow: /private/` rule that the repository does not have. Compare Cloudflare's managed `robots.txt` setting if the rule survives the deploy.
2. In Cloudflare, keep "Block AI bots" off if you want AI search to cite the site. A spoofed user-agent test returned 200 for GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot and CCBot, which does not prove the verified bots get through.
3. Decide on training crawlers. `robots.txt` allows everything today. Blocking GPTBot, ClaudeBot, CCBot or Google-Extended is a licensing choice and leaves search citation bots untouched.
4. Add privacy policy and terms pages. Most directories ask for them.

## 2. Indexing

- Google Search Console: submit `https://xenkio.com/sitemap.xml`, then request indexing for the ten most used tools.
- Bing Webmaster Tools: submit the same sitemap. Bing's index also feeds several AI assistants. Consider IndexNow after deploys.

## 3. Entity signals

- GitHub repository: add a description and topics (`pdf-tools`, `image-compressor`, `developer-tools`, `webassembly`). Once the `LICENSE` file is on the default branch, say which license it is (the working tree has AGPL-3.0).
- Create one profile each on LinkedIn, X and YouTube with the same name, logo and one-line description, then add their URLs to `sameAs` in `src/app/layout.tsx`.

## 4. Listings

Order: AlternativeTo and SaaSHub, then Product Hunt (prepare three weeks ahead), BetaList, DevHunt, then Show HN with the technical angle (PDF, video and AI processing in the browser). Open each site first to confirm it is alive, and vary the description.

| Use | Copy |
|---|---|
| Tagline | Browser tools that keep your files on your device |
| 60 characters | Free PDF, image and code tools that run in your browser |
| Alternative framing | A free option to upload-based PDF and image sites. File tools process on your own device, with no account. |
| Developer framing | JSON, JWT, hash, regex and subnet tools in one site, plus PDF and video processing with WebAssembly. |

Say "file tools run on your device", not "everything is offline": a few tools use the network, listed on `/how-it-works`.

## 5. Content to publish next

- Comparison pages for the two or three upload-based services your visitors already use. State only what you verified on their sites, with the date.
- One short screen recording per top tool on YouTube, showing the network tab while a file is processed.
- Answer real questions on Reddit and Stack Exchange, saying you built the tool.

## 6. Measure monthly

- Search Console: indexed pages out of the sitemap total, clicks, queries per tool page.
- Referrals from `chatgpt.com`, `perplexity.ai`, `gemini.google.com`, `claude.ai`, `copilot.microsoft.com`.
- Ask ChatGPT, Perplexity and Google AI Mode "free tool to merge PDF without uploading" and four similar questions. Record whether Xenkio appears.

If indexed pages have not grown six weeks after the deploy, check Search Console's "Crawled, currently not indexed" list and improve those pages before adding listings.
