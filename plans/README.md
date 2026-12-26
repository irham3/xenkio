# Implementation Plans

Execute in the order below unless dependencies say otherwise. Each executor: read the plan fully before starting, honor its STOP conditions, and update your row when done.

## Execution order & status

| Plan | Title | Priority | Effort | Depends on | Status |
|------|-------|----------|--------|------------|--------|
| 001  | Metadata Editor v1 | P2 | M | — | DONE |
| 002  | More users and stars for the Xenkio repo | P2 | M | — | IN PROGRESS (phase 1 repo setup done 2026-12-07; launch channels blocked, see below) |
| 003  | Show real differences on the homepage and fix the "Used the most" heading | P1 | S | — | DONE (#278) |
| 004  | Recent and Favorites, stored only in the browser | P1 | M | — (do 003 first to avoid merge noise) | DONE (#280) |
| 005  | Put "edit existing text" and OCR into the Edit PDF title, description and schema | P1 | S | — | DONE (#276) |
| 006  | "Got a file?" shortlist by file type on the homepage | P2 (parity) | M | 004 | DONE (#280) |
| 007  | Image Compressor: better encoder, target size, output formats | P1 | L | — | DONE (#278, encoder #288) |
| 008  | PDF Compressor: fine controls, target size, responsive UI | P1 | M | — | DONE (#278) |
| 009  | Background Remover: model license decision and cancel | P1 | M | — | DONE (#278) |
| 010  | Search that finds the right tool (incl. Indonesian) | P1 | M | — | DONE (#278) |
| 011  | One simple tool flow, applied to the two compressors | P2 | M | 007, 008 | DONE (#282) |
| 012  | Format entry pages (png-to-jpg and friends) | P2 | M | 010 | DONE (#280) |
| 013  | Show on-device tools with honest download sizes | P1 | M | 003 | DONE (#278) |
| 014  | Standalone Image to Text (OCR) tool | P2 | M | — (measure first) | DONE (#284; accuracy on real photos unmeasured) |
| 015  | Own link shortener on Cloudflare Pages with edit and delete | P2 | L | — (needs KV and Turnstile from the operator) | DONE (#298; real-token create not checked, needs a human click on Turnstile) |
| 016  | Tool pages follow the landing page design language | P1 | L | 011 | TODO |
| 017  | Navigation: Tools folder, one search, My desk | P1 | L | — | IN PROGRESS |
| 018  | Tool ideas backlog (on-device AI, WASM engines, improvements) | P2 | — | split into own plans | TODO |
| 019  | Merge tools that do the same job | P2 | S | — | DONE (#471) |
| 020  | CSV editor: TSV, JSON Lines and Excel | P2 | S | — | DONE (#469) |
| 021  | Natural voices for text to speech | P2 | M | — | DONE (#463) |
| 022  | Word to PDF keeps layout and selectable text | P2 | S | — | DONE (#464) |
| 023  | Face Anonymizer for video | P2 | M | — | DONE (#467) |
| 024  | Rename photos by EXIF date | P2 | S | — | DONE (#462) |
| 025  | Searchable PDF with an OCR text layer | P2 | S | — | DONE (#455) |
| 026  | LLM token counter | P2 | S | — | DONE (#445) |
| 025  | Open any archive | P2 | M | — | DONE (#457) |
| 028  | PDF tables to Excel | P2 | M | — | DONE (#456) |
| 027  | Jump cut | P2 | M | — | DONE (#450) |
| 029  | PII scrubber | P2 | L | — | DONE (#444) |
| 030  | CV and résumé builder | P2 | M | — | DONE (#454) |
| 031  | Offline translator | P2 | M | — | DONE (#441) |
| 032  | Chat with a PDF | P2 | M | — | DONE (#443) |
| 033  | Python runner and notebook viewer | P2 | M | — | DONE (#452) |
| 034  | Math OCR, photo to LaTeX | P2 | M | — | DONE (#451) |
| 035  | Office to PDF | P2 | M | — | DONE (#460) |
| 036  | Photo Compositor: place a cut-out on another photo | P2 | M | — | DONE |
| 037  | ID Document Reader: passport MRZ, KTP, SIM into fields on the device | P2 | L | — (phase 0 measures OCR first) | IN PROGRESS (phase 1 passport built; KTP/SIM need photos) |
| 040  | The `xenkio` npm package (MCP server, CLI, SDK) and /developers | P2 | L | — | IN PROGRESS (package built; npm release waits for the owner, then the page) |

Status values: TODO | IN PROGRESS | DONE | BLOCKED (one-line reason) | REJECTED (one-line rationale)

## Quality gate

A change that claims to be better must show a measured result against the current Xenkio build and, where one exists, the best competitor, on the same input. If it is not better, drop it. Plans 007, 008, 009 and 014 carry their own measurement step. 004 and 006 are parity features (competitors have them) and rank below the quality plans.

## Dependency notes

- 011 runs after 007 and 008; 012 after 010; 013 after 003.
- 016 lifts the "do not restyle shared primitives" limit of 011; it runs after 011 and changes `src/components/ui` once for every tool.

- 006 depends on 004 because both add a section to `src/app/(marketing)/page.tsx`; 006 goes after `<SavedTools />`.
- 003 and 005 are independent and small; either can go first.

## Findings considered and rejected

- Count of tools as a selling point: not worth chasing. Competitor catalogs are about 4x larger and mostly variations of the same engines.
- Cross-tab sync of favorites, search-modal integration, and handing the chosen file to a tool were deferred, not rejected; see Maintenance notes in 004 and 006.
- Finding 7 (Countdown Timer and Data Checker shown under "Developer Tools" on the homepage shelf) and finding 8 (vague analytics wording on `/how-it-works`) were not selected in this round.
