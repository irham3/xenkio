# Contributing to Xenkio

## Before you start

- Search the [open issues](https://github.com/irham3/xenkio/issues) first.
- For a new tool or a large change, open an issue and agree on the scope before writing code.
- Never report a security problem in a public issue. See [SECURITY.md](SECURITY.md).

## Setup

See [Run it locally](README.md#run-it-locally).

## Workflow

1. Branch from `master` (`feat/...`, `fix/...`, `docs/...`).
2. Make one logical change per commit, using [Conventional Commits](https://www.conventionalcommits.org/), for example `fix(merge-pdf): keep page order`.
3. Run `npm run lint` and `npm run build`. Both must finish with no errors and no warnings.
4. Open a pull request into `master` that links its issue (`Closes #123`).

## Code rules

- TypeScript without `any`, `@ts-ignore` or new `eslint-disable` comments.
- File names in kebab-case.
- Run `npm run format` before you commit. CI runs `npm run format:check` and fails on unformatted files (config in `.prettierrc.json`).
- To keep `git blame` useful after the mass format, run `git config blame.ignoreRevsFile .git-blame-ignore-revs` once (GitHub reads the file already).
- Process input in the browser. If a tool has to contact an outside service, say so on the tool page before the user submits, and add it to [What uses the network](README.md#what-uses-the-network).
- Follow [docs/design/tool-pages.md](docs/design/tool-pages.md) for anything visible.
- Add a dependency only when the platform and existing packages cannot do the job. Check that its license is compatible with AGPL-3.0.

## Adding a tool

1. Put the logic in `src/features/<tool-name>/` (components, hooks, lib).
2. Add the route in `src/app/tools/<tool-name>/` with its page metadata. The shared tool shell already renders the title, description and breadcrumb.
3. Register it in [`src/data/tools.ts`](src/data/tools.ts). The `slug` is its identifier; there is no number to assign.

## Releases

Versions follow [Semantic Versioning](https://semver.org/) and are tagged `vX.Y.Z`:

| Commit                                                                                             | Next version |
| -------------------------------------------------------------------------------------------------- | ------------ |
| `fix:`                                                                                             | patch        |
| `feat:`                                                                                            | minor        |
| `!` or a `BREAKING CHANGE:` footer, such as removing a tool or changing its URL without a redirect | major        |

Other types, such as `docs:` or `chore:`, do not cause a release on their own.

After changes reach `master`, [release-please](https://github.com/googleapis/release-please) opens or updates a release pull request with the new version and [changelog](CHANGELOG.md). Merging it creates the tag, the GitHub release and the Docker image. Do not edit the version or create tags by hand.

Pull requests are squash merged, so the pull request title is the commit release-please reads. A check rejects titles that are not [Conventional Commits](https://www.conventionalcommits.org/).

The release pull request merges itself when the repository has auto-merge enabled and a `RELEASE_PLEASE_TOKEN` secret: a fine-grained token for this repository with read and write access to contents and pull requests. Without the secret, a maintainer approves and merges it.

## License of contributions

By opening a pull request you agree that your contribution is licensed under [AGPL-3.0](LICENSE) and that you have the right to submit it.
