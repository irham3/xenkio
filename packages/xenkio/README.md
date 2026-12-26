# xenkio

[![npm version](https://img.shields.io/npm/v/xenkio)](https://www.npmjs.com/package/xenkio)
[![Node.js version](https://img.shields.io/node/v/xenkio)](https://nodejs.org)
[![Types included](https://img.shields.io/npm/types/xenkio)](#api)
[![License](https://img.shields.io/npm/l/xenkio)](https://github.com/irham3/xenkio/blob/master/LICENSE)

Merge, split and watermark PDFs, remove personal data from text, and convert JSON, YAML and SQL on your own computer. Use it as a JavaScript library, a command line tool, or an MCP server for AI assistants.

```js
import { redactPersonalData } from 'xenkio';

redactPersonalData('Ask Budi at budi@acme.co.id', { terms: ['Budi'] }).text;
// 'Ask [YOUR WORDS] at [EMAIL]'
```

- [Why xenkio](#why-xenkio)
- [Install](#install)
- [JavaScript](#javascript)
- [Command line](#command-line)
- [AI assistants (MCP)](#ai-assistants-mcp)
- [API](#api)
- [Limits](#limits)

## Why xenkio

- Files stay on your computer. There is no upload, account, API key or usage limit, and the package collects no analytics.
- One install covers PDF and data work. It adds a single package of about 3 MB, with no dependencies, native modules or install scripts.
- An AI assistant can work on your files inside folders you choose. It cannot read or save outside them, and it never replaces an existing file.
- The same code runs the tools on [xenkio.com](https://xenkio.com), so you can try most of them in a browser first.

It also handles details that are easy to miss in a quick script:

| Task | What xenkio does |
|---|---|
| Merge PDFs | Keeps the links inside each file working |
| Split a PDF by size | Measures each saved part, so it stays under your limit unless a single page is larger |
| Number pages | Also writes the numbers as page labels, so the page box in a PDF viewer matches |
| Remove PDF metadata | Removes XMP and leftovers of earlier versions along with the title and author |
| Format JSON | Keeps every digit: `12345678901234567890` stays as it is, while `JSON.parse` turns it into `12345678901234567000` |
| JSON to CSV | Gives nested values their own column, and stops a spreadsheet from running text such as `=SUM(A1)` as a formula |

## Install

```bash
npm install xenkio
```

Needs Node.js 22 or later. For the command line and MCP you can skip this step and use `npx`.

## JavaScript

PDF functions take and return bytes, so they work with files, uploads or anything else you can read into a `Uint8Array`.

```js
import fs from 'node:fs/promises';
import { mergePdfs, numberPdfPages } from 'xenkio';

const cover = await fs.readFile('cover.pdf');
const report = await fs.readFile('report.pdf');

const merged = await mergePdfs([cover, report]);
const full = await numberPdfPages(merged, { pages: '2-', template: '{n} / {total}' });
await fs.writeFile('full.pdf', full);
```

Split a PDF into parts small enough to email:

```js
import fs from 'node:fs/promises';
import { splitPdf } from 'xenkio';

const parts = await splitPdf(await fs.readFile('report.pdf'), { maxBytes: 5 * 1024 * 1024 });
for (const { label, data } of parts) await fs.writeFile(`report-${label}.pdf`, data);
```

Turn an API response into a spreadsheet:

```js
import { jsonToCsv } from 'xenkio';

jsonToCsv('[{"name":"Ana","address":{"city":"Bandung"}}]');
// name,address.city
// Ana,Bandung
```

When something is wrong with the input, functions throw an `Error` with a message you can show to people.

## Command line

```bash
npx xenkio merge cover.pdf report.pdf -o full.pdf
npx xenkio split report.pdf --pages "1-3, 4-"
npx xenkio redact chat.txt --terms "Budi Santoso" -o chat-clean.txt
cat orders.json | npx xenkio json-to-csv > orders.csv
```

| Command | What it does |
|---|---|
| `merge` | Join PDFs |
| `split` | Split a PDF by pages or file size |
| `rotate` | Turn pages |
| `watermark` | Draw text on the pages |
| `number` | Print page numbers |
| `metadata` | Show the title, author, dates and other properties |
| `clean` | Remove those properties |
| `redact` | Replace emails, phone, card, IBAN, NIK and NPWP numbers in text |
| `json-to-csv` | Turn a JSON array into CSV |
| `json` | Format, sort or minify JSON |
| `sql` | Format SQL |
| `yaml` | Check YAML, or convert it to and from JSON |
| `hash` | Compute or compare a checksum |

`xenkio <command> --help` lists the options. Existing files are kept unless you add `--force`.

## AI assistants (MCP)

The MCP server gives an assistant the same 13 tools. You can then ask for things like "merge the invoices from March and number the pages".

Claude Code:

```bash
claude mcp add xenkio -- npx -y xenkio mcp ~/Documents/pdfs
```

Codex:

```bash
codex mcp add xenkio -- npx -y xenkio mcp ~/Documents/pdfs
```

Cursor (`.cursor/mcp.json`), Claude Desktop and other MCP apps:

```json
{
  "mcpServers": {
    "xenkio": {
      "command": "npx",
      "args": ["-y", "xenkio", "mcp", "/Users/you/Documents/pdfs"]
    }
  }
}
```

The last part is the folder the assistant may use. You can name several. Links inside a folder that lead outside it are refused.

Text a tool returns becomes part of the conversation, and most assistants run in the cloud. For private text, ask for the result to be saved to a file. The assistant then sees only the file name and the counts.

## API

TypeScript types are included, with a description of every option.

PDF functions are async. They accept a `Uint8Array`, or `{ name, data }` to put a file name in error messages.

| Function | Options | Returns |
|---|---|---|
| `mergePdfs(files, options?)` | `pageSize` | PDF bytes |
| `splitPdf(file, options)` | `pages` and `output`, or `maxBytes` | `{ label, data }[]` |
| `rotatePdf(file, options)` | `degrees`, `pages` | PDF bytes |
| `watermarkPdf(file, options)` | `text`, `pages`, `size`, `color`, `opacity`, `rotation`, `layout`, `behind` | PDF bytes |
| `numberPdfPages(file, options?)` | `position`, `template`, `start`, `pages`, `size` | PDF bytes |
| `readPdfMetadata(file)` | | Title, author, dates and other properties, and `signed` |
| `setPdfMetadata(file, changes)` | The properties to change; an empty string removes one | PDF bytes |
| `removePdfMetadata(file)` | | PDF bytes |

`pages` is a list such as `"1-3, 5, 8-"`. `"8-"` means page 8 to the end.

Text and data functions are synchronous, except `hash`.

| Function | Options | Returns |
|---|---|---|
| `findPersonalData(text, options?)` | `terms` | `{ kind, start, end, text }[]` |
| `redactPersonalData(text, options?)` | `terms` | `{ text, counts }` |
| `jsonToCsv(json, options?)` | `delimiter`, `flatten`, `escapeFormulas` | CSV text |
| `formatJson(json, options?)` | `indent`, `sortKeys` | JSON text |
| `formatSql(sql, options?)` | `dialect` (16 of them), `indent`, `keywordCase` | SQL text |
| `formatYaml(yaml)` | | `{ output, warnings }` |
| `yamlToJson(yaml)` | | `{ output, warnings }` |
| `jsonToYaml(json)` | | `{ output, warnings }` |
| `hash(data, algorithm?)` | `MD5`, `SHA1`, `SHA224`, `SHA256` (default), `SHA384`, `SHA512`, `SHA3_256`, `RIPEMD160` | Promise of a hex digest |

## Limits

- Redaction finds emails and numbers by their pattern. It does not recognise names or addresses, so list those in `terms`, and read the result before you share it. It works on text, not on PDFs.
- PDFs with a password or editing restrictions cannot be opened. Remove those first.
- Watermarks and page numbers use a standard PDF font, which covers Latin letters only.
- Changing a signed PDF makes its signature invalid. `readPdfMetadata` tells you whether a file is signed.
- YAML conversion rounds integers beyond 9007199254740991 and says so in `warnings`. Quote them to keep every digit.
- The command line and MCP server read files up to 512 MB.

## Help and contributing

Report a bug or ask for a tool in [GitHub issues](https://github.com/irham3/xenkio/issues). The source is in [`packages/xenkio`](https://github.com/irham3/xenkio/tree/master/packages/xenkio), and changes are listed in the [changelog](https://github.com/irham3/xenkio/blob/master/CHANGELOG.md). If xenkio saves you time, a [star on GitHub](https://github.com/irham3/xenkio) helps other people find it.

## License

[AGPL-3.0-only](https://github.com/irham3/xenkio/blob/master/LICENSE), the same as the website. You can use it for free, at work too. If you distribute software that includes it, or let people use a modified version over a network, the AGPL asks you to share the source under the same license. The licenses of the bundled libraries are in `dist/THIRD_PARTY_LICENSES.txt`.
