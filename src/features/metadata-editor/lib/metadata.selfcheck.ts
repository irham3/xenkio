// Run: bun src/features/metadata-editor/lib/metadata.selfcheck.ts  (jiti cannot load pdf-lib's compressor)
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import JSZip from 'jszip';
import { PDFDocument, PDFName } from 'pdf-lib';
import { buildCommands } from './commands';
import { stripJpeg } from './jpeg';
import { cleanOffice, editOffice, readOffice } from './office';
import { cleanPdf, editPdf, readPdf } from './pdf';

const text = (bytes: Uint8Array) => Buffer.from(bytes).toString('latin1');

async function main() {
    // JPEG: EXIF, comment and trailing data go; pixels, restart markers and orientation stay.
    const segment = (marker: number, body: number[]) => [0xff, marker, 0, body.length + 2, ...body];
    const ascii = (value: string) => [...Buffer.from(value, 'latin1')];
    const exif = [
        ...ascii('Exif\0\0MM\0*'),
        0,
        0,
        0,
        8,
        0,
        1,
        1,
        0x12,
        0,
        3,
        0,
        0,
        0,
        1,
        0,
        6,
        0,
        0,
        0,
        0,
        0,
        0,
        ...ascii('SECRETGPS'),
    ];
    const scan = [...segment(0xda, [1, 1, 0]), 0x12, 0xff, 0x00, 0xff, 0xd0, 0x34];
    const jpeg = new Uint8Array([
        0xff,
        0xd8,
        ...segment(0xe1, exif),
        ...segment(0xfe, ascii('SECRETNOTE')),
        ...scan,
        0xff,
        0xd9,
        ...ascii('SECRETTAIL'),
    ]);
    const stripped = stripJpeg(jpeg);
    assert.deepEqual(stripped.removed, ['EXIF', 'Comment', 'Data after the image']);
    assert.ok(!text(stripped.bytes).includes('SECRET'));
    assert.ok(text(stripped.bytes).endsWith(text(new Uint8Array([...scan, 0xff, 0xd9]))));
    assert.deepEqual(stripJpeg(stripped.bytes).bytes, stripped.bytes);
    assert.equal(stripped.bytes[stripped.bytes.indexOf(0x12) + 8], 6);
    assert.throws(() => stripJpeg(jpeg.subarray(0, 20)));

    // PDF: edits change only the given fields; cleaning leaves no trace of the old values.
    const source = await PDFDocument.create();
    source.addPage();
    source.setAuthor('SECRETAUTHOR');
    source.setTitle('Old');
    const xmp = source.context.register(source.context.stream('<x>SECRETXMP</x>', { Type: 'Metadata' }));
    source.catalog.set(PDFName.of('Metadata'), xmp);
    const pdf = await source.save({ useObjectStreams: false });
    const edited = await editPdf(pdf, { Title: 'Judul é', ModDate: '2020-01-15T02:00:00.000Z' });
    const after = await readPdf(edited);
    assert.equal(after.values.Title, 'Judul é');
    assert.equal(after.values.Author, 'SECRETAUTHOR');
    assert.equal(after.values.ModDate, '2020-01-15T02:00:00.000Z');
    assert.ok(!text(edited).includes('SECRETXMP'));
    const cleaned = await cleanPdf(pdf);
    assert.deepEqual(new Set(Object.values((await readPdf(cleaned)).values)), new Set(['']));
    assert.equal((await PDFDocument.load(cleaned)).getPageCount(), 1);
    const loaded = await PDFDocument.load(cleaned, { updateMetadata: false });
    const dump = loaded.context
        .enumerateIndirectObjects()
        .map(([, object]) => object.toString())
        .join();
    assert.ok(!dump.includes('SECRET') && !dump.includes('Producer'));

    // Office: values are escaped, missing properties are added, cleaning drops personal parts.
    const zip = new JSZip();
    zip.file('[Content_Types].xml', '<Types/>');
    zip.file(
        '_rels/.rels',
        '<Relationships><Relationship Id="a" Type="x/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="b" Type="x/extended-properties" Target="/docProps/app.xml"/><Relationship Id="c" Type="x/metadata/thumbnail" Target="docProps/thumbnail.jpeg"/></Relationships>',
    );
    zip.file(
        'docProps/core.xml',
        '<?xml version="1.0"?><cp:coreProperties xmlns:cp="c" xmlns:dc="d"><dc:creator>SECRET &amp; co</dc:creator><dc:title/></cp:coreProperties>',
    );
    zip.file('docProps/app.xml', '<Properties xmlns="e"><Company>SECRETCORP</Company><Pages>1</Pages></Properties>');
    zip.file('docProps/thumbnail.jpeg', 'SECRETTHUMB');
    zip.file('word/document.xml', '<body/>');
    const docx = await zip.generateAsync({ type: 'uint8array' });
    assert.equal((await readOffice(docx)).values.creator, 'SECRET & co');
    const changed = await readOffice(
        await editOffice(docx, { title: '<a> $& "b"', creator: '', created: '2020-01-15T02:00:00.000Z' }),
    );
    assert.equal(changed.values.title, '<a> $& "b"');
    assert.equal(changed.values.creator, '');
    assert.equal(changed.values.created, '2020-01-15T02:00:00Z');
    assert.equal(changed.values.Company, 'SECRETCORP');
    const clean = await JSZip.loadAsync(await cleanOffice(docx));
    const parts = await Promise.all(Object.values(clean.files).map((file) => file.async('string')));
    assert.ok(!parts.join().includes('SECRET') && !parts.join().includes('thumbnail'));
    assert.ok(parts.join().includes('<Pages>1</Pages>'));
    await assert.rejects(readOffice(new Uint8Array([1, 2, 3])));

    // Commands: hostile names stay inside their quotes.
    const request = {
        system: 'mac',
        filename: `-a'; touch pwned; '$(touch pwned2).txt`,
        created: '2019-03-02T08:07:06',
        modified: '2020-01-15T09:00',
        origin: 'set',
        url: "https://e.test/'&<\n; touch pwned3",
    } as const;
    const windows = buildCommands({ ...request, system: 'windows', filename: 'a\u2019; b.txt' });
    assert.ok(windows.includes("-LiteralPath 'a\u2019\u2019; b.txt'"));
    assert.equal(buildCommands({ ...request, filename: ' ' }), '');
    if (process.platform === 'darwin') {
        const folder = mkdtempSync(join(tmpdir(), 'xenkio-meta-'));
        try {
            writeFileSync(join(folder, request.filename), '');
            execFileSync('/bin/sh', ['-ec', buildCommands(request)], { cwd: folder });
            assert.deepEqual(readdirSync(folder), [request.filename]);
            const stat = execFileSync('stat', ['-f', '%SB|%Sm', '-t', '%F %T', join(folder, request.filename)], {
                encoding: 'utf8',
            });
            assert.equal(stat.trim(), '2019-03-02 08:07:06|2020-01-15 09:00:00');
        } finally {
            rmSync(folder, { recursive: true, force: true });
        }
    }
    console.log('metadata selfcheck passed');
}

void main();
