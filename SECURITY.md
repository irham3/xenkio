# Security policy

## Reporting a vulnerability

Report it privately through [GitHub private vulnerability reporting](https://github.com/irham3/xenkio/security/advisories/new). Do not open a public issue.

Include the affected tool or file, steps to reproduce, and the impact you expect. You can expect a first reply within about a week. This is a volunteer project and there is no bug bounty.

## Supported versions

Only the current `master` branch and the site deployed from it receive fixes.

## In scope

- Script injection or other ways one person's content can run in another's session
- Data leaving the browser where the tool does not say so
- Flaws in the encryption, hashing, password or TOTP tools
- Vulnerable dependencies with a realistic path to exploitation here

## Out of scope

- Problems in the outside services listed in the [README](README.md#what-uses-the-network)
- Denial of service, social engineering and automated scanner output without a working example
