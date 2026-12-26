// Packs the built package, installs it in an empty folder and uses it the three ways people do.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { PDFDocument } from '../../scripts/qa/pdf-fixtures.mjs';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
const folder = await mkdtemp(join(tmpdir(), 'xenkio-package-'));
const inFolder = (name) => join(folder, name);

async function writePdf(name, pages) {
    const document = await PDFDocument.create();
    for (let i = 0; i < pages; i++) document.addPage();
    await writeFile(inFolder(name), await document.save());
}
const pagesIn = async (name) => (await PDFDocument.load(await readFile(inFolder(name)))).getPageCount();

async function testCommandLine(cli) {
    const xenkio = (...args) => run(process.execPath, [cli, ...args], { cwd: folder });
    await xenkio('merge', 'a.pdf', 'b.pdf', '-o', 'cli.pdf');
    assert.equal(await pagesIn('cli.pdf'), 5);
    await assert.rejects(xenkio('merge', 'a.pdf', 'b.pdf', '-o', 'cli.pdf'), /already exists. Add --force/);

    const piped = run(process.execPath, [cli, 'json', '--indent', '0'], { cwd: folder });
    piped.child.stdin.end('{ "id": 12345678901234567890 }');
    assert.equal((await piped).stdout, '{"id":12345678901234567890}\n');
    console.log('  ok  command line');
}

async function testMcp(cli) {
    const client = new Client({ name: 'smoke', version: '1.0.0' });
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [cli, 'mcp', folder] }));
    try {
        const { tools } = await client.listTools();
        assert.ok(tools.some(({ name }) => name === 'merge_pdf'));
        const merge = (output) =>
            client.callTool({ name: 'merge_pdf', arguments: { inputs: ['a.pdf', 'b.pdf'], output } });
        assert.ok(!(await merge('mcp.pdf')).isError);
        assert.equal(await pagesIn('mcp.pdf'), 5);
        const outside = await merge('../escaped.pdf');
        assert.ok(outside.isError);
        assert.match(outside.content[0].text, /outside the folders/);
    } finally {
        await client.close();
    }
    console.log('  ok  MCP server');
}

async function testLibrary(installed) {
    const { mergePdfs } = await import(pathToFileURL(join(installed, 'dist/index.js')).href);
    const merged = await mergePdfs([await readFile(inFolder('a.pdf')), await readFile(inFolder('b.pdf'))]);
    assert.equal((await PDFDocument.load(merged)).getPageCount(), 5);
    console.log('  ok  library');
}

try {
    const { stdout } = await run('npm', ['pack', '--json', '--pack-destination', folder], { cwd: here });
    const [{ filename, size }] = Object.values(JSON.parse(stdout));
    await writeFile(inFolder('package.json'), '{"private":true}');
    await run('npm', ['install', '--offline', '--no-audit', '--no-fund', inFolder(filename)], { cwd: folder });
    console.log(`Installed ${filename}, ${Math.round(size / 1024)} KB`);
    await Promise.all([writePdf('a.pdf', 2), writePdf('b.pdf', 3)]);

    const installed = inFolder('node_modules/xenkio');
    await Promise.all([
        testCommandLine(join(installed, 'dist/cli.js')),
        testMcp(join(installed, 'dist/cli.js')),
        testLibrary(installed),
    ]);
} finally {
    await rm(folder, { recursive: true, force: true });
}
