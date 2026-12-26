# 040: the `xenkio` npm package (MCP server, CLI, SDK) and /developers

- Written against: `b991ccda`
- Status: package DONE in the pull request that adds this file. The owner publishes it to npm. The /developers page
  goes live after that, so its commands work from the first day.

## Why

Developers and AI assistants can only use Xenkio by opening the site. Most tool logic already lives in plain
TypeScript modules under `src/features/*/lib`, so the same code can run in Node without a server or an upload.

## Decisions

- One package, `packages/xenkio`, with three faces: `xenkio <command>`, `xenkio mcp <folder>` and `import … from 'xenkio'`.
- It reuses `src/features/*/lib`. It holds no second copy of any tool.
- `src/tools.ts` describes each tool once (zod schema, text, example). The CLI options, the MCP tool list and the
  /developers page are all read from it.
- Everything is bundled, so the package has no runtime dependencies. The build writes the licences of what it bundled.
- The MCP server reads and writes only inside the folders named at start, and never replaces a file.
- The version follows the site through `extra-files` in `release-please-config.json`.
- No hosted API: it would need uploads, which the site promises not to do.
- Licence stays AGPL-3.0-only. Another licence needs the agreement of every contributor.

## Out of scope

AI, video, image and PDF redaction tools. They still need a canvas, a worker or a model.

## Done when

- `npm run build:package` passes without warnings, and `npm test` covers the package.
- The packed tarball installs in an empty folder and answers the CLI, an MCP client and an `import`.

## Maintenance

A change to a `lib` module listed in `packages/xenkio/src/pdf.ts` or `data.ts` changes the package too. Keep those
modules free of `window`, `document` and workers, or the package build or tests will fail.
