<p align="center">
  <a href="https://xenkio.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/brand/xenkio-white.svg">
      <img src="docs/brand/xenkio-black.svg" alt="Xenkio" width="220">
    </picture>
  </a>
</p>

<p align="center">
  Edit PDFs, photos, video, audio and code in your browser. Your files stay on your device.<br>
  No upload, no account, no daily limit, no ads.<br>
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

![Xenkio home page: search for a job and open the tool](public/og-image.jpg)

You have a contract to sign, a bank statement to black out, or a clip that is too big to email. The usual route is to upload it to a stranger's server and hope it gets deleted. Xenkio brings the code to the file: the page loads, your own processor does the work, and you download the result.

![Merge PDF merging three files after the network is switched off](docs/demo/merge-pdf-offline.gif)

<sub>Merge PDF with the network switched off after the page loads. The three files are merged in the tab.</sub>

## Why Xenkio

- **Private by construction.** No server of ours receives your files. Open the network tab and check.
- **No meter.** No daily task count, no file-count cap, no watermark added to your results, no paid tier. The practical ceiling is your device's memory.
- **Real work, beyond format converters.** Edit the text already inside a PDF, redact so the words are really gone, trim video without re-encoding, remove noise from audio.
- **AI that runs locally.** Background removal, image upscaling, speech to text and face blurring download their model once, then run on your machine.
- **Works offline.** Save the tools you need and use them with no connection.
- **Yours to keep.** The source is AGPL-3.0 and one Docker command runs the whole site on your own hardware.

![Edit PDF changing a line of text that is already in a statement](docs/demo/edit-pdf.gif)

<sub>Edit PDF. Click a line that is already in the document and type over it.</sub>

![Redact PDF removing account details from a statement](docs/demo/redact-pdf.gif)

<sub>Redact PDF. The marked text is removed from the file, so it cannot be copied back out.</sub>

## How it compares

|                                           | Xenkio                      | [iLovePDF](https://www.ilovepdf.com/pricing) free | [Smallpdf](https://smallpdf.com/blog/smallpdf-free-vs-pro-plan-comparison) free        |
| ----------------------------------------- | --------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Where your file is processed              | On your device              | On their servers                                  | On their servers, [deleted after an hour for most tools](https://smallpdf.com/support) |
| Free use                                  | No daily limit              | Limited tools and processing                      | Limited downloads                                                                      |
| Account or paid plan                      | None                        | Premium for full access                           | Pro for full access                                                                    |
| Also covers images, video, audio and code | Yes                         | Mainly documents                                  | Mainly documents                                                                       |
| Works offline                             | Yes, after saving the tools | Not in the browser version                        | Not in the browser version                                                             |
| Source code and self-hosting              | Open, Docker image          | Closed                                            | Closed                                                                                 |

<sub>Competitor details are taken from their own pages as of December 2026 and can change.</sub>

**Where those services are the better choice:** you need team accounts, polished mobile apps, to collect signatures from other people, or to push very large files through a weak phone. A server can do that heavy lifting; a browser tab is limited by your device.

**Compared with other offline tool sites,** do not judge by the length of the tool list. Check three things: can you read the source, can you run it yourself, and does it say plainly what still touches the network? Xenkio is open source, ships a Docker image, and lists every exception below.

## What you can do

| Category             | Examples                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------- |
| PDF and documents    | Edit text, merge, split, organize pages, redact, sign, watermark, PDF to Word             |
| Media and images     | Background remover, AI upscaler, compress, video editor, audio editor, screenshot framing |
| Developer tools      | JSON formatter, CSV editor with SQL, JWT debugger, regex tester                           |
| Text utilities       | Diff checker, case converter, Markdown editor, word counter                               |
| Security and privacy | File encryption (age), password generator, hashes, TOTP                                   |
| Design tools         | Palettes, gradients, contrast checker, flexbox generator                                  |
| Web and SEO          | Meta tags, sitemap, schema markup, DNS lookup                                             |
| Calculators          | Age, BMI, unit, subnet, scientific                                                        |

[Browse them all](https://xenkio.com/tools), or read the registry in [`src/data/tools.ts`](src/data/tools.ts).

## What uses the network

Most tools make no request with your input. The exceptions are listed here so you can decide before using them.

**Download code or models when you press Download.** Nothing of this kind is fetched on its own. Your files stay local, but the host sees your IP address.

| Tool                                                                      | Downloads from                                                                              |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Video compressor, video to GIF, video editor, audio editor, extract audio | jsDelivr or unpkg (FFmpeg)                                                                  |
| AI image upscaler                                                         | jsDelivr (runtime; the models come from this site)                                          |
| Python Runner                                                             | jsDelivr (Pyodide, and the libraries your code imports); code you run can reach other sites |
| Math OCR                                                                  | Hugging Face (the model) and jsDelivr (the runtime)                                         |
| PDF to Word, Doc to Markdown                                              | jsDelivr and PyPI (Pyodide and Python packages), plus OCR data for scanned PDFs             |
| Edit PDF (only when reading text in pictures)                             | OCR language data, as for scanned PDFs in PDF to Word                                       |
| Background remover, speech to text, meeting notes                         | Hugging Face (models)                                                                       |
| Face anonymizer                                                           | Hugging Face and jsDelivr (model and runtime)                                               |
| PDF reader gesture control                                                | TensorFlow Hub, served by Kaggle (hand-tracking model)                                      |
| Font pairing                                                              | Google Fonts                                                                                |
| Background remover sample backdrops                                       | Unsplash                                                                                    |

**Talk to your own computer.** Meeting notes can send the transcript to [Ollama](https://ollama.com) on the same machine (127.0.0.1), only if you choose it as the notes model. The transcript does not leave the device.

**Fetch a file you point to.** Upload tools with a "paste a public Google Drive link" field read that file from Google's Drive API straight into your browser. Only the file ID and a public, referrer-restricted API key go to Google. Nothing from your device is uploaded. The field only appears when the site is built with `NEXT_PUBLIC_GOOGLE_DRIVE_API_KEY`.

**Send input to an outside service.** These cannot work locally.

| Tool                            | What is sent, and where                                                                                                                                     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Link shortener                  | The long URL and alias, to Xenkio's own server, which stores them so the link can redirect. The human check (Cloudflare Turnstile) also contacts Cloudflare |
| DNS lookup                      | The domain and record type, to Cloudflare DNS                                                                                                               |
| HTTP status checker             | The URL, to Xenkio's own server function, which requests it and returns statuses and headers. No third-party checker                                        |
| My IP address                   | A request from your IP, to ipinfo.io or ipwho.is                                                                                                            |
| Speed test                      | Filler data, to speed.cloudflare.com                                                                                                                        |
| Video telemetry map             | The map area of your route (tile requests), to OpenStreetMap, Esri or OpenTopoMap. The video is not sent                                                    |
| P2P share                       | A connection handshake through a PeerJS server, then data goes between peers                                                                                |
| Speech to text (browser engine) | Some browsers send microphone audio to their vendor's recognition service                                                                                   |
| Feedback form                   | Your email and message, to a Google Apps Script endpoint                                                                                                    |

The hosted site may also load Cloudflare Web Analytics and PostHog. PostHog runs cookieless (no cookie, no local storage) and honors Do Not Track and Global Privacy Control. It receives page views with the visitor's country, browser and device, the tool slug when a tool is used, the file type of a download, searches that found no tool, clicks (by element, without their text), web vitals and script errors. It also records session replays: input values and all text inside a tool are masked, and images, video, canvas and audio inside a tool are left out. File contents are never sent. It is off unless `NEXT_PUBLIC_POSTHOG_KEY` is set at build time.

## Run it locally

You need Node.js 22 or newer and npm.

```bash
git clone https://github.com/irham3/xenkio.git
cd xenkio
npm ci
npm run dev
```

Open <http://localhost:3000>.

| Command         | What it does                                                     |
| --------------- | ---------------------------------------------------------------- |
| `npm run dev`   | Development server                                               |
| `npm run lint`  | ESLint                                                           |
| `npm run build` | Type check and static export to `out/`                           |
| `npm start`     | Serve `out/` locally (fetches the `serve` package through `npx`) |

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
            - '8080:80'
        restart: unless-stopped
```

To build the image yourself, run `docker build -t xenkio .`. The image serves the export with nginx and the same headers as xenkio.com ([`docker/nginx.conf`](docker/nginx.conf)). Put it behind HTTPS (a reverse proxy such as Caddy, nginx or Traefik with a certificate). Over plain HTTP on any host other than `localhost`, browsers turn off the camera, microphone, screen capture, notifications, JWT signature checks, key-pair encryption in the text encryptor, key pairs in the file encryptor, offline use and saving downloaded models. The other tools work.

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

Models, engines, libraries and fonts made by others keep their own licences: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Third-party libraries and models keep their own licenses. Note that [GSAP](https://gsap.com/standard-license) is distributed under its own terms, not an open source license. The Xenkio name and logo are not covered by the code license; use your own branding for a fork.

If Xenkio saved you a trip to an upload site, a star helps other people find it.

## The name

_Xen_ comes from the Greek _xenos_ (foreign, new) and _ki_ from the Japanese 器 (vessel, tool).
