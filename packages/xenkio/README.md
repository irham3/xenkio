# xenkio

PDF, text and data tools from [xenkio.com](https://xenkio.com), for an AI assistant (MCP), a terminal or your own code. They run on your computer. The package has no server and collects no analytics.

Needs Node.js 22 or later. It installs no other packages.

## AI assistant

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

The last part is the folder the assistant may use. You can name several. It cannot read or save anything outside them, even through a link inside the folder, and it never replaces an existing file.

Text a tool returns becomes part of the conversation, and most assistants run in the cloud. For private text, ask for the result to be saved to a file. The assistant then sees only the file name and the counts.

## Terminal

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

`redact` does not recognise names or addresses. List them with `--terms`, and read the result before you share it.

## JavaScript

```js
import fs from 'node:fs/promises';
import { mergePdfs, numberPdfPages } from 'xenkio';

const cover = await fs.readFile('cover.pdf');
const report = await fs.readFile('report.pdf');
const merged = await mergePdfs([cover, report]);
const full = await numberPdfPages(merged, { pages: '2-' });
await fs.writeFile('full.pdf', full);
```

Types are included.

## Licence

AGPL-3.0-only, the same as the website. The licences of the bundled libraries are in `dist/THIRD_PARTY_LICENSES.txt`.
