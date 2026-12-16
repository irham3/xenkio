# Plan 009: Settle the Background Remover model license and add cancel

> **Executor instructions**: Follow this plan step by step. Run every verification command and confirm the expected result before moving to the next step. If anything in "STOP conditions" occurs, stop and report; do not improvise. This plan contains a decision that belongs to the operator: do not choose for them. When done, update the status row for this plan in `plans/README.md` unless a reviewer dispatched you and said they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99f1b55..HEAD -- src/features/background-remover`
> If any in-scope file changed, compare the "Current state" excerpts with the live code first; on a mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: MED (touches the model path of a flagship tool)
- **Depends on**: none
- **Category**: direction (quality, legal)
- **Planned at**: commit `99f1b55`, 2026-12-05

## Why this matters

Background Remover is Xenkio's clearest advantage: the competitor's "remove background" tools only handle plain, white, or green-screen backgrounds, while Xenkio runs a real segmentation model on the device. Two things keep it from being a clean win. First, the default model's own code comment says its weights are licensed for non-commercial use, and Xenkio is a public site with a sponsor link; the operator should decide knowingly. Second, there is no way to cancel a running job, and files over 10 MB are refused.

## Current state

- `src/features/background-remover/constants.ts` (lines 3–26):

```ts
// RMBG-1.4: best size/quality trade-off for general photos (44 MB int8 on CPU, 88 MB fp16 on GPU).
// Its weights are licensed by BRIA for non-commercial use.
// BiRefNet-lite (MIT): finer hair and edge detail, 123 MB fp16, WebGPU only. ...
standard:  { repo: 'briaai/RMBG-1.4', revision: 'da1d078…', label: 'Standard', size: '44–88 MB', requiresWebGpu: false },
detailed:  { repo: 'wonfy/BiRefNet_lite-ONNX-webgpu', revision: 'c40eaa2…', label: 'High detail', size: '123 MB', requiresWebGpu: true },
```

- The model runs in a Web Worker (`src/features/background-remover/lib/bg-remover.worker.ts`) through `@huggingface/transformers`; jobs are serialized in one worker; no per-image cancel and no worker `terminate` in the processing path; input limit 10 MB (`components/background-remover.tsx` ~line 69); output is PNG; a compare slider exists.
- Site facts that matter for the license question: AGPL-3.0 (`LICENSE`), free to use, a "Support Xenkio" sponsor link in the footer (`src/data/site.ts` `SPONSOR_URL`). Whether this counts as non-commercial use under the model's license is a legal judgment this plan does not make.

## Commands you will need

| Purpose | Command | Expected on success |
|---|---|---|
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, no warnings |
| Format check | `npm run format:check` | exit 0 |
| Unit tests | `npm test` | pass |
| Build | `npm run build` | exit 0, no warnings |
| Offline QA | `npm run qa:offline` | exit 0 |

## Scope

**In scope**:
- `src/features/background-remover/**`
- `src/lib/offline-pack.ts` (only if a model changes)
- `plans/009-background-remover-license-and-cancel.md` (record the decision)

**Out of scope** (do NOT touch):
- Other features using `@huggingface/transformers` (speech to text, face anonymizer).
- The editor and manual brush tools.

## Git workflow

- Branch: `fix/background-remover-license-cancel` from `master`.
- Conventional commits, e.g. `feat(background-remover): cancel a running job`. No AI attribution lines.
- Do NOT push or open a PR unless the operator asks.

## Steps

### Step 1: Operator decision (STOP until recorded)

Open the model's license text on its model page and read it (the `briaai/RMBG-1.4` page on huggingface.co). Report to the operator, in 5 lines: what the license says about commercial use, and whether a free public site with a sponsor link needs a commercial license. **Do not decide.** Wait for the operator to choose one of:

- **A. Keep as is**: record "kept, non-commercial site" in this file and add a visible credit/license note on the tool page.
- **B. Swap the default** to a model whose license permits this use. Candidates must be verified, not assumed: read each candidate's license first. `BiRefNet_lite` is already in the code as the High detail option (marked MIT in the code comment; verify at the source before relying on it).
- **C. Ask the model owner for a commercial license** and keep the model meanwhile.

**Verify**: the decision (A, B, or C) is written under a "Decision" heading at the bottom of this file, with the date.

### Step 2 (only if B): Measure before swapping

Compare the candidate against RMBG-1.4 on the same 10 photos the operator provides: edge quality (hair, glass, fur) judged side by side with the compare slider, and time on CPU (wasm) and on WebGPU. A swap is justified only if the operator agrees the candidate is at least as good on those photos. Record the comparison in the PR description. Add the new model to `src/lib/offline-pack.ts` `PACK_ITEMS` (follow the existing `background-remover` item) and keep revisions pinned to a commit.

**Verify**: `npm run build && npm run qa:offline` → exit 0.

### Step 3: Cancel a running job

Add a Cancel button visible while an image is processing. Cancelling must stop the work for that image and leave the others untouched: if the worker cannot abort an inference, terminate and recreate the worker and re-queue the remaining images (the model stays cached by the browser, so recreation should be fast). Show the cancelled image as "Cancelled" with a retry action.

**Verify**: `npm run typecheck && npm run lint` → exit 0; manual: start a 3-image batch, cancel the first mid-run; the second and third still complete.

### Step 4: Large images

Replace the hard 10 MB refusal with a downscale-before-inference step for large inputs (decode, resize so the longest side is at most the model's useful input size or 4096 px, whichever the pipeline needs), and state on the page that very large photos are processed at reduced size. Keep the compare slider and PNG output.

**Verify**: manual: a 20 MB photo is accepted and produces a PNG; the page text mentions the reduced size; no console errors.

### Step 5: Full gate

Run `npm run format:check && npm test && npm run build && npm run qa:offline`.

**Verify**: all exit 0 with no warnings.

## Test plan

- No new unit test for the worker (the repo has no DOM or worker test setup). If you extract a pure helper (for example the downscale-size calculation), give it a node unit test.
- Manual checks in Steps 3 and 4 are the acceptance tests.

## Done criteria

- [ ] "Decision" section exists and is signed with the operator's choice and date
- [ ] Cancel works without affecting other queued images
- [ ] Large photos are accepted and the page says they are processed at reduced size
- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run qa:offline` exit 0
- [ ] Only in-scope files changed (`git status`)
- [ ] `plans/README.md` status row updated

## STOP conditions

- The operator has not made the Step 1 decision.
- A candidate model's license cannot be read or is unclear: report, do not swap.
- Cancelling requires changing code shared with another feature.

## Maintenance notes

- This plan does not give legal advice. The decision is the operator's; if the site adds revenue, revisit it.
- Model files and revisions are pinned on purpose; a swap must pin to a commit and be added to the offline pack.
- Deferred: matting-quality edge refinement and an alpha-level (feather) slider.

## Decision

2026-12-05, operator: **A + C**. Keep RMBG-1.4 as the Standard model and show a visible credit and license note on the tool page (A). In parallel the operator may ask BRIA for a commercial license (C); the model stays meanwhile. Facts read from the model page that day: license `bria-rmbg-1.4`, "Creative Commons license for non-commercial use", commercial use "subject to a commercial agreement with BRIA". BiRefNet_lite is MIT, but its ONNX repo notes that the DIS5K training data restricts commercial use. Not legal advice; revisit if the site earns revenue.

2026-12-16 (#484): replaced. A public site cannot ship a non-commercial model, so RMBG-1.4 is removed. Standard is now ormbg (Apache-2.0); High detail stays BiRefNet lite (MIT). BiRefNet lite cannot be the default because it needs 16-bit WebGPU.
