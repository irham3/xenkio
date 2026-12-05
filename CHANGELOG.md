# Changelog

All notable changes are listed here. Versions follow [Semantic Versioning](https://semver.org/). Entries after 1.0.0 are generated from [Conventional Commits](https://www.conventionalcommits.org/) by release-please.

## [1.2.0](https://github.com/irham3/xenkio/compare/v1.1.0...v1.2.0) (2026-12-05)


### Features

* add GitHub Sponsors link ([#208](https://github.com/irham3/xenkio/issues/208)) ([ae1a256](https://github.com/irham3/xenkio/commit/ae1a2565d74957accf6a75e95ee478a10f1b33c1))
* add Normalize PDF Size tool ([ab8efe5](https://github.com/irham3/xenkio/commit/ab8efe530a15d321060cc2f1318b80f8eb369440))
* add Normalize PDF Size tool ([814e49c](https://github.com/irham3/xenkio/commit/814e49c158ccee9c1a91afdcb28d8d6b206ab6f2))
* add the Metadata Editor and Video Downloader tools ([ca58afd](https://github.com/irham3/xenkio/commit/ca58afdfb510c94b4f891afb42f3ec1761a1715c))
* **analytics:** add cookieless PostHog page and tool usage stats ([a16474e](https://github.com/irham3/xenkio/commit/a16474ebe93f083ad5ce114c942f394a8664c0ff))
* **analytics:** add cookieless PostHog page and tool usage stats ([6798a41](https://github.com/irham3/xenkio/commit/6798a41b177677e983d3873f3a8492d0b9b83def))
* **background-remover:** preview the smart selection and apply it with a button ([#178](https://github.com/irham3/xenkio/issues/178)) ([f12b147](https://github.com/irham3/xenkio/commit/f12b1478239bca1f3255238685f0a44c928f3e97))
* **background-remover:** save High detail in the background once the first model is ready ([#169](https://github.com/irham3/xenkio/issues/169)) ([5b491a0](https://github.com/irham3/xenkio/commit/5b491a033229f66ceb2d8c5cdbeb64d3c8ea0ac7))
* **background-remover:** show model download progress and a clear error ([#165](https://github.com/irham3/xenkio/issues/165)) ([c5b9be4](https://github.com/irham3/xenkio/commit/c5b9be42f18423fb3ec2a53f7b37057ebcb2fba2))
* **background-remover:** smart select to erase or restore similar-colour areas ([#173](https://github.com/irham3/xenkio/issues/173)) ([f225812](https://github.com/irham3/xenkio/commit/f2258123af934cd72520ea044da225a5fa78add2))
* **edit-pdf:** add a PDF editor for text, images, highlights and pages ([#214](https://github.com/irham3/xenkio/issues/214)) ([0cc2cfa](https://github.com/irham3/xenkio/commit/0cc2cfab3725891c56a75d4881a3576200c9b0dc))
* **edit-pdf:** add rectangle, ellipse, line and arrow outlines ([#234](https://github.com/irham3/xenkio/issues/234)) ([9398d5e](https://github.com/irham3/xenkio/commit/9398d5e3ae20c388ec2f32b3eab6cce9008c4bed))
* **edit-pdf:** edit existing text is on by default, scanned pages are read automatically ([#248](https://github.com/irham3/xenkio/issues/248)) ([753e578](https://github.com/irham3/xenkio/commit/753e57860b54e391bf56d3eb374fd8675a6c2ff1))
* **edit-pdf:** edit inline, multi-select, undo, full screen and page management ([#226](https://github.com/irham3/xenkio/issues/226)) ([a6de1ca](https://github.com/irham3/xenkio/commit/a6de1cab84b156b1bca5e56e9605197c1f12454c))
* **edit-pdf:** edit text that is already on the page ([#216](https://github.com/irham3/xenkio/issues/216)) ([c8637ef](https://github.com/irham3/xenkio/commit/c8637ef6724224e0d783fedce2867e2ce6170e37))
* **edit-pdf:** find and edit text inside pictures with OCR ([#221](https://github.com/irham3/xenkio/issues/221)) ([82d319e](https://github.com/irham3/xenkio/commit/82d319e7577ec8b6936dac64eef346180ac040ac))
* **edit-pdf:** find text, fill forms, sticky notes and text markup ([#238](https://github.com/irham3/xenkio/issues/238)) ([a70dc66](https://github.com/irham3/xenkio/commit/a70dc6681546fadbf9e35f4e596526c6023ed1a2))
* **edit-pdf:** font menu, text styles, font detection and erase the original ([#228](https://github.com/irham3/xenkio/issues/228)) ([99f1b55](https://github.com/irham3/xenkio/commit/99f1b553503a68f3a96ce1bc1f6c5870c329b6d7))
* **edit-pdf:** redaction, crop, page numbers and watermark ([#240](https://github.com/irham3/xenkio/issues/240)) ([819ab8c](https://github.com/irham3/xenkio/commit/819ab8c1b8b807ddf2a7a586c37c9ec918514bd8))
* **edit-pdf:** rotate pages and draw freehand ([#223](https://github.com/irham3/xenkio/issues/223)) ([7bb3632](https://github.com/irham3/xenkio/commit/7bb36323d4b27fe6ff6b0d07792ffbde1717d816))
* **edit-pdf:** signature, links and a password for the saved file ([#244](https://github.com/irham3/xenkio/issues/244)) ([271cd02](https://github.com/irham3/xenkio/commit/271cd0224462e96c312a3aeac47fdc1151a57e65))
* **offline:** save models and engines for offline use ([#160](https://github.com/irham3/xenkio/issues/160)) ([8fb52c0](https://github.com/irham3/xenkio/commit/8fb52c0ccf06878d60b255e8ca71cf670962905c))
* **pdf-to-word:** add exact layout mode ([#195](https://github.com/irham3/xenkio/issues/195)) ([30d012d](https://github.com/irham3/xenkio/commit/30d012d1fc4105cc2bbb3ff1c88ee34fb70291c2))
* **speech-to-text:** default to Whisper small and let users choose Fast or Accurate ([#182](https://github.com/irham3/xenkio/issues/182)) ([fdc3be2](https://github.com/irham3/xenkio/commit/fdc3be2dd10551c178e71b6a60d515eaa0b1f150))
* **speech-to-text:** show transcription progress, export VTT, add six languages ([#171](https://github.com/irham3/xenkio/issues/171)) ([a197c9c](https://github.com/irham3/xenkio/commit/a197c9cd92491c41958fd7d00c0f7906a4e68b7b))
* **theme:** add light and dark mode with a spreading switch ([#236](https://github.com/irham3/xenkio/issues/236)) ([559a3f0](https://github.com/irham3/xenkio/commit/559a3f0b0416636f31f056347d81811606f8099a))
* **tools:** ask before leaving a tool that is still working ([#186](https://github.com/irham3/xenkio/issues/186)) ([7a80884](https://github.com/irham3/xenkio/commit/7a808849e11aca1a649f0cf3ec7e61d29e32580f))


### Bug Fixes

* **analytics:** keep query strings and raw search text out of PostHog ([fe621b4](https://github.com/irham3/xenkio/commit/fe621b43612164f45ece4c2990f44f0cb98a1a6f))
* **background-remover:** show why the model failed to load ([#167](https://github.com/irham3/xenkio/issues/167)) ([c8dfd15](https://github.com/irham3/xenkio/commit/c8dfd153ac418048553f72cfbe8ebd35f95cad02))
* **cache:** serve sw.js without caching so updates reach users ([#232](https://github.com/irham3/xenkio/issues/232)) ([f6d4f36](https://github.com/irham3/xenkio/commit/f6d4f360e0ee809aa8146d07a38ba368f4835eb1))
* **cache:** stop stale pages pointing at old chunks after a deploy ([#230](https://github.com/irham3/xenkio/issues/230)) ([1cbe3e0](https://github.com/irham3/xenkio/commit/1cbe3e067344b3af0986c08e04ce302a58465741))
* **deps:** bump cross-spawn to 7.1.2 ([51723bc](https://github.com/irham3/xenkio/commit/51723bc34b2f45a3182a5dea120f50e497636c62))
* **deps:** bump cross-spawn to 7.1.2 ([1c18916](https://github.com/irham3/xenkio/commit/1c189160498a53919b997166551cea4e2d7b6605))
* **edit-pdf:** drop edits under a redaction and say crop keeps content ([#242](https://github.com/irham3/xenkio/issues/242)) ([e697f28](https://github.com/irham3/xenkio/commit/e697f28ad996e0a8e67365a4d5ef46cbc257959e))
* **offline:** leave no-store requests on engine hosts out of the cache ([#163](https://github.com/irham3/xenkio/issues/163)) ([c98ed92](https://github.com/irham3/xenkio/commit/c98ed92102f687f84f0759a54e25672e6639a881))
* **offline:** save every OCR language in the offline pack and check engine tools offline ([#175](https://github.com/irham3/xenkio/issues/175)) ([2f6ba31](https://github.com/irham3/xenkio/commit/2f6ba313e6d03386d962b8312ae19e324ca5c5cc))
* **speech-to-text:** remove cloud live dictation so the tool works offline ([#180](https://github.com/irham3/xenkio/issues/180)) ([aa8ac4f](https://github.com/irham3/xenkio/commit/aa8ac4f72383f7c74e5f10370a83f5499a62180c))
* **theme:** stop colour fades and the cross-fade after the theme switch ([#246](https://github.com/irham3/xenkio/issues/246)) ([bdea46b](https://github.com/irham3/xenkio/commit/bdea46bc1c5766d820d1a48b9bf111bbba664d19))


### Performance Improvements

* **video-compressor:** encode with WebCodecs instead of ffmpeg.wasm ([#184](https://github.com/irham3/xenkio/issues/184)) ([9de81b9](https://github.com/irham3/xenkio/commit/9de81b972d7896b3ff00bc232b9ad2da6d613ba1))

## [1.1.0](https://github.com/irham3/xenkio/compare/v1.0.0...v1.1.0) (2026-12-02)


### Features

* publish a self-hostable Docker image ([9cf066a](https://github.com/irham3/xenkio/commit/9cf066ae81947e521d320e9d0945aa68607eaf0a))

## [1.0.0](https://github.com/irham3/xenkio/releases/tag/v1.0.0) (2026-11-28)

First tagged release: 130 browser-based tools for PDFs, images and video, text, development, design, security, web and calculations.

### Features

* new design across the homepage, tool list and every tool page, with a new logo, icons and Gabarito and JetBrains Mono type
* page transitions and scroll motion that respect the reduced motion setting
* canonical URLs, structured data, sitemap, `llms.txt` and tool guides

### Bug Fixes

* functional, security and edge case fixes across the tools
* the service worker no longer serves one tool's worker to another
* `og-generator` and `twitter-card` merged into `meta-tag-generator`, with redirects

### Security

* pinned Python packages for the document converters, a hash check on the Pyodide loader and fixed model revisions
* shared formula injection check for CSV exports
* updated dependencies

### Documentation

* AGPL-3.0 license, new README, contributing guide, code of conduct, security policy and templates

### Known limitations

* the background remover's RMBG-1.4 model is licensed for non-commercial use only
* no Content-Security-Policy is set
