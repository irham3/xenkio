// Small generated inputs for the document-tool flows. Nothing is read from disk.
import { deflateSync } from 'node:zlib';
import { createRequire } from 'node:module';
import JSZip from 'jszip';

// pdf-lib's ES build breaks under plain Node (pako import), so its CommonJS build is used.
export const { PDFDocument, StandardFonts } = createRequire(import.meta.url)('pdf-lib');

/** A PDF with one line of text per page: "<label> page N". */
export async function makePdf(pages, label = 'Sample') {
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    for (let i = 1; i <= pages; i++) {
        pdf.addPage([300, 200]).drawText(`${label} page ${i}`, { x: 20, y: 100, size: 18, font });
    }
    return Buffer.from(await pdf.save());
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});
const crc32 = (bytes) => {
    let c = 0xffffffff;
    for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
};

/** A solid-colour RGB PNG. */
export function makePng(width = 40, height = 30, [r, g, b] = [200, 40, 40]) {
    const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => [r, g, b]).flat())]);
    const chunk = (type, data) => {
        const body = Buffer.concat([Buffer.from(type), data]);
        const out = Buffer.alloc(body.length + 8);
        out.writeUInt32BE(data.length, 0);
        body.copy(out, 4);
        out.writeUInt32BE(crc32(body), body.length + 4);
        return out;
    };
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(height, 4);
    header.set([8, 2, 0, 0, 0], 8);
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', header),
        chunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}

/** A ZIP archive from { name: text } entries. */
export async function makeZip(entries) {
    const zip = new JSZip();
    for (const [name, text] of Object.entries(entries)) zip.file(name, text);
    return zip.generateAsync({ type: 'nodebuffer' });
}

/** The smallest .docx Word and docx-preview open: one paragraph per line of text. */
export async function makeDocx(lines) {
    const w = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const body = lines.map((line) => `<w:p><w:r><w:t>${line}</w:t></w:r></w:p>`).join('');
    return makeZip({
        '[Content_Types].xml':
            '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
        '_rels/.rels':
            '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
        'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="${w}"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>`,
    });
}

/** A buffer upload for Playwright's setInputFiles. */
export const upload = (name, buffer, mimeType) => ({ name, mimeType, buffer: Buffer.from(buffer) });

/** A one-page PDF whose content is a large stream stored without compression, so compressors have work to do. */
export async function makeBulkyPdf() {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([300, 200]);
    page.node.set(
        pdf.context.obj('Contents'),
        pdf.context.register(pdf.context.stream('0 0 m 100 100 l S\n'.repeat(20000))),
    );
    return Buffer.from(await pdf.save({ useObjectStreams: false }));
}

/** Opens a tool online and saves every app file through the service worker, so lazy chunks (pdf.js, editors) exist offline. */
export async function warmTool(page, url) {
    await page.goto(url);
    await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 });
    await page.evaluate(async () => {
        const assets = await (await fetch('/offline-manifest.json')).json();
        const queue = [...assets];
        await Promise.all(
            Array.from({ length: 8 }, async () => {
                for (let e = queue.pop(); e; e = queue.pop())
                    await fetch(e[0])
                        .then((r) => r.arrayBuffer())
                        .catch(() => undefined);
            }),
        );
    });
}
