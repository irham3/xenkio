# Changelog

All notable changes are listed here. Versions follow [Semantic Versioning](https://semver.org/). Entries after 1.0.0 are generated from [Conventional Commits](https://www.conventionalcommits.org/) by release-please.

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
