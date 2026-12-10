<p align="center">
  <a href="https://xenkio.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/brand/xenkio-white.svg">
      <img src="docs/brand/xenkio-black.svg" alt="Xenkio" width="220">
    </picture>
  </a>
</p>

<p align="center">
  Free tools for PDFs, images, video, text and code that run in your browser.<br>
  <a href="https://xenkio.com"><strong>xenkio.com</strong></a>
</p>

<p align="center">
  <a href="https://github.com/irham3/xenkio/actions/workflows/ci.yml"><img src="https://github.com/irham3/xenkio/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="https://github.com/irham3/xenkio/releases/latest"><img src="https://img.shields.io/github/v/release/irham3/xenkio" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-blue" alt="License: AGPL-3.0"></a>
  <a href="https://github.com/irham3/xenkio/stargazers"><img src="https://img.shields.io/github/stars/irham3/xenkio?style=flat" alt="GitHub stars"></a>
  <a href="https://github.com/irham3/xenkio/pkgs/container/xenkio"><img src="https://img.shields.io/badge/docker-ghcr.io%2Firham3%2Fxenkio-2496ED?logo=docker&logoColor=white" alt="Docker image"></a>
</p>

<p align="center">
  <a href="https://xenkio.com">Use it online</a> ·
  <a href="#self-host-it">Self-host it</a> ·
  <a href="https://github.com/irham3/xenkio/issues/new?template=tool_request.yml">Request a tool</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

![Xenkio: your files stay on your device](public/og-image.jpg)

## What it is

Xenkio is a static web app with 144 tools. There is no account, no paid tier and no application server: your browser does the work, so the files you open are processed on your own device.

Most online PDF and image sites upload your file to their server, cap how many files you can process, and ask for an account or a subscription past that. Xenkio does the same jobs in the tab, with no limit, and you can run your own copy with one Docker command.

![Merge PDF merging three files after the network is switched off](docs/demo/merge-pdf-offline.gif)

<sub>Merge PDF on xenkio.com with the network switched off after the page loads. The files are merged in the tab and nothing is uploaded.</sub>

| Category | Tools | Examples |
|---|---:|---|
| Media and images | 26 | Compress, resize, background remover, video editor, AI upscaler |
| Developer tools | 25 | JSON formatter, CSV editor, JWT debugger, regex tester |
| PDF and documents | 22 | Merge, split, organize pages, redact, sign, PDF to Word |
| Text utilities | 18 | Diff checker, case converter, Markdown editor, word counter |
| Security and privacy | 14 | Password generator, text encryptor, hashes, TOTP |
| Design tools | 13 | Palettes, gradients, contrast checker, flexbox generator |
| Web and SEO | 13 | Meta tags, sitemap, schema markup, DNS lookup |
| Calculators | 13 | Age, BMI, unit, subnet, scientific |

The full registry is in [`src/data/tools.ts`](src/data/tools.ts).

## What uses the network

Most tools make no request with your input. The exceptions are listed here so you can decide before using them.

**Download code or models on first use.** Your files stay local, but the host sees your IP address.

| Tool | Downloads from |
|---|---|
| Video compressor, video to GIF, video editor, audio editor, extract audio | jsDelivr or unpkg (FFmpeg) |
| AI image upscaler | jsDelivr (runtime; the models come from this site) |
| PDF to Word, Doc to Markdown | jsDelivr and PyPI (Pyodide and Python packages), plus OCR data for scanned PDFs |
| Edit PDF (only when reading text in pictures) | OCR language data, as for scanned PDFs in PDF to Word |
| Background remover, speech to text | Hugging Face (models) |
| Face anonymizer | Hugging Face and jsDelivr (model and runtime) |
| PDF reader gesture control | TensorFlow Hub, served by Kaggle (hand-tracking model) |
| Font pairing | Google Fonts |
| Background remover sample backdrops | Unsplash |

**Fetch a file you point to.** Upload tools with a "paste a public Google Drive link" field read that file from Google's Drive API straight into your browser. Only the file ID and a public, referrer-restricted API key go to Google. Nothing from your device is uploaded. The field only appears when the site is built with `NEXT_PUBLIC_GOOGLE_DRIVE_API_KEY`.

**Send input to an outside service.** These cannot work locally.

| Tool | What is sent, and where |
|---|---|
| Link shortener | The long URL and alias, to Xenkio's own server, which stores them so the link can redirect. The human check (Cloudflare Turnstile) also contacts Cloudflare |
| DNS lookup | The domain and record type, to Cloudflare DNS |
| HTTP status checker | The URL, to redirectcheck.org and api.hackertarget.com |
| My IP address | A request from your IP, to ipinfo.io or ipwho.is |
| Speed test | Filler data, to speed.cloudflare.com |
| P2P share | A connection handshake through a PeerJS server, then data goes between peers |
| Speech to text (browser engine) | Some browsers send microphone audio to their vendor's recognition service |
| Feedback form | Your email and message, to a Google Apps Script endpoint |

The hosted site may also load Cloudflare Web Analytics and PostHog. PostHog runs cookieless (no cookie, no local storage), honors Do Not Track, records no sessions, and receives only page views, the tool slug when a tool is used, and searches that found no tool. File contents and tool input are never sent. It is off unless `NEXT_PUBLIC_POSTHOG_KEY` is set at build time.

## Run it locally

You need Node.js 20.9 or newer and npm.

```bash
git clone https://github.com/irham3/xenkio.git
cd xenkio
npm ci
npm run dev
```

Open <http://localhost:3000>.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run lint` | ESLint |
| `npm run build` | Type check and static export to `out/` |
| `npm start` | Serve `out/` locally (fetches the `serve` package through `npx`) |

## Self-host it

Xenkio is plain static files, so one small container serves everything. Images for amd64 and arm64 (Raspberry Pi included) are published to the GitHub Container Registry.

```bash
docker run -d --name xenkio -p 8080:80 --restart unless-stopped ghcr.io/irham3/xenkio:latest
```

Open <http://localhost:8080>. With Docker Compose:

```yaml
services:
  xenkio:
    image: ghcr.io/irham3/xenkio:latest
    ports:
      - "8080:80"
    restart: unless-stopped
```

To build the image yourself, run `docker build -t xenkio .`. The image serves the export with nginx and the same headers as xenkio.com ([`docker/nginx.conf`](docker/nginx.conf)). Put it behind HTTPS: camera, microphone and service worker features need a secure context on any host other than `localhost`.

### Configuration

Nothing is required. The one optional variable is described in [`.env.example`](.env.example). If you deploy a fork, set it, or feedback from your users goes to the Xenkio maintainers. For a Docker build, pass it with `--build-arg NEXT_PUBLIC_FEEDBACK_API_URL=...`.

### Deployment

`npm run build` writes plain static files to `out/`, ready for any static host. xenkio.com runs on Cloudflare Pages, which also reads [`public/_headers`](public/_headers) and [`public/_redirects`](public/_redirects). On another host, reproduce those headers: the video compressor needs the `Cross-Origin-Embedder-Policy` and `Cross-Origin-Opener-Policy` pair.

## Project layout

```text
src/
  app/          routes; one folder per tool under app/tools/
  features/     tool logic: components, hooks and lib per tool
  components/   shared layout, UI and the tool page shell
  data/         tool and category registry
public/         static assets, service worker, Python converters
docs/           brand files and design notes
```

Built with Next.js (App Router, static export), React, TypeScript and Tailwind CSS.

## Browser support

Chrome, Edge and Firefox 95 or newer, and Safari 15.4 or newer. Some tools depend on newer browser features and may need a more recent version.

## Contributing

Bug reports, tool ideas and pull requests are welcome. Issues labelled [good first issue](https://github.com/irham3/xenkio/labels/good%20first%20issue) are small and self-contained. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and follow the [code of conduct](CODE_OF_CONDUCT.md). Report security problems privately, as described in [SECURITY.md](SECURITY.md).

## License

[GNU Affero General Public License v3.0](LICENSE). If you run a modified version as a network service, you must offer its users your source code.

Third-party libraries and models keep their own licenses. Note that [GSAP](https://gsap.com/standard-license) is distributed under its own terms, not an open source license. The Xenkio name and logo are not covered by the code license; use your own branding for a fork.

If Xenkio saved you a trip to an upload site, a star helps other people find it.

## The name

*Xen* comes from the Greek *xenos* (foreign, new) and *ki* from the Japanese 器 (vessel, tool).
