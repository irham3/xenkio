import * as mupdf from 'mupdf';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { redact, stripReplacementText } from '../worker/redact-core.mjs';
import { matchPreset } from './patterns';
import { findLeftovers, hasNoMetadata, rawStrings } from './verify';

/** A page with a secret line, a comment, a mail link, an attachment and a title. */
function fixture(): Uint8Array {
    const doc = new mupdf.PDFDocument();
    const font = doc.addSimpleFont(new mupdf.Font('Helvetica'));
    const stream = 'BT /F0 14 Tf 40 700 Td (Name: Budi Santoso) Tj 0 -30 Td (Public line stays) Tj ET';
    doc.insertPage(-1, doc.addPage([0, 0, 600, 800], 0, { Font: { F0: font } }, stream));
    doc.setMetaData('info:Title', 'Budi file');
    const page = doc.loadPage(0);
    const note = page.createAnnotation('FreeText');
    note.setRect([300, 40, 560, 70]);
    note.setContents('Reviewer Budi');
    note.update();
    page.createLink([40, 90, 200, 110], 'mailto:budi@example.com');
    doc.insertEmbeddedFile('a.txt', doc.addEmbeddedFile('a.txt', 'text/plain', 'Budi salary', new Date(), new Date()));
    return doc.saveToBuffer('').asUint8Array().slice();
}

const boxOver = (term: string, bytes: Uint8Array) => {
    const page = mupdf.Document.openDocument(bytes, 'application/pdf').loadPage(0);
    const [x0, y0, x1, y1] = page.getBounds();
    return page.search(term, {}).flatMap((quads) =>
        quads.map((q) => ({
            page: 0,
            x: (q[0] - 1 - x0) / (x1 - x0),
            y: (q[1] - 1 - y0) / (y1 - y0),
            width: (q[6] - q[0] + 2) / (x1 - x0),
            height: (q[7] - q[1] + 2) / (y1 - y0),
        })),
    );
};

describe('redact', () => {
    it('removes the boxed text and hidden content but keeps the rest as text', async () => {
        const source = fixture();
        // The comment is an annotation, so it is boxed by its rectangle.
        const areas = [
            ...boxOver('Budi Santoso', source),
            { page: 0, x: 300 / 600, y: 40 / 800, width: 260 / 600, height: 30 / 800 },
        ];
        const result = redact(mupdf, source, { areas, fill: 'black', flatten: false, dpi: 150 });

        const out = await PDFDocument.load(result.bytes, { updateMetadata: false });
        const raw = rawStrings(out);
        expect(findLeftovers(['Budi', 'salary'], [], raw)).toEqual([]);
        expect(hasNoMetadata(out)).toBe(true);
        expect(result.removed.attachments).toEqual(['a.txt']);
        expect(result.removed.comments).toBe(1);

        const text = mupdf.Document.openDocument(result.bytes, 'application/pdf')
            .loadPage(0)
            .toStructuredText('')
            .asText();
        expect(text).toContain('Public line stays');
        expect(text).not.toContain('Budi');
    });

    it('turns a flattened page into a picture with no text', () => {
        const source = fixture();
        const result = redact(mupdf, source, {
            areas: boxOver('Budi Santoso', source),
            fill: 'black',
            flatten: true,
            dpi: 150,
        });
        const page = mupdf.Document.openDocument(result.bytes, 'application/pdf').loadPage(0);
        expect(page.toStructuredText('').asText().trim()).toBe('');
        expect(result.flattened).toEqual([0]);
    });
});

describe('hidden extras', () => {
    it('drops replacement text, unknown entries and drawings a box only touches', () => {
        const doc = new mupdf.PDFDocument();
        const font = doc.addSimpleFont(new mupdf.Font('Helvetica'));
        // A line that starts inside the box and runs out of it, and replacement text in the stream.
        const stream =
            '/Span <</ActualText (a (nested) Budi)>> BDC BT /F0 14 Tf 40 700 Td (Budi) Tj ET EMC 40 600 m 500 600 l S';
        doc.insertPage(-1, doc.addPage([0, 0, 600, 800], 0, { Font: { F0: font } }, stream));
        const page = doc.findPage(0);
        page.put('AF', [doc.addStream('Budi file', {})]);
        // Replacement text in a direct dictionary, nested inside the page resources.
        page.get('Resources').put('Properties', { P0: { ActualText: doc.newString('Budi property') } });
        doc.getTrailer()
            .get('Root')
            .put('Threads', [{ Title: doc.newString('Budi thread') }]);
        const source = doc.saveToBuffer('').asUint8Array().slice();

        const result = redact(mupdf, source, {
            areas: [
                { page: 0, x: 0.05, y: 0.09, width: 0.2, height: 0.04 },
                { page: 0, x: 0.05, y: 0.23, width: 0.1, height: 0.04 },
            ],
            fill: 'white',
            flatten: false,
            dpi: 150,
        });
        const out = mupdf.Document.openDocument(result.bytes, 'application/pdf').asPDF();
        const plain = new TextDecoder('latin1').decode(out?.saveToBuffer('decompress').asUint8Array());
        expect(plain).not.toContain('Budi');
        expect(plain).not.toMatch(/500 \d+ l/);
    });
});

describe('links', () => {
    it('keeps web, mail and in-file targets and drops scripts, other schemes and attached actions', () => {
        const doc = new mupdf.PDFDocument();
        doc.insertPage(-1, doc.addPage([0, 0, 600, 800], 0, {}, ''));
        const script = (code: string) => ({ S: 'JavaScript', JS: doc.newString(code) });
        const uri = (target: string, extra = {}) => ({ S: 'URI', URI: doc.newString(target), ...extra });
        const link = (row: number, entries: object) =>
            doc.addObject({ Type: 'Annot', Subtype: 'Link', Rect: [10, row, 100, row + 20], ...entries });
        doc.findPage(0).put('Annots', [
            link(10, { A: uri('https://ok.example', { Next: script('FROM_NEXT') }) }),
            link(40, { A: uri('mailto:a@mail.example'), AA: { E: script('FROM_AA') }, PA: uri('FROM_PA') }),
            link(70, { A: uri('javascript:FROM_SCHEME') }),
            link(100, { A: { S: 'Launch', F: doc.newString('FROM_LAUNCH') } }),
            link(130, { A: script('FROM_ACTION') }),
            link(160, { A: { S: 'GoTo', D: [doc.findPage(0), 'Fit'], Next: [script('FROM_GOTO')] } }),
        ]);
        const source = doc.saveToBuffer('').asUint8Array().slice();

        const result = redact(mupdf, source, { areas: [], fill: 'black', flatten: false, dpi: 150 });

        const out = mupdf.Document.openDocument(result.bytes, 'application/pdf').asPDF();
        const plain = new TextDecoder('latin1').decode(out?.saveToBuffer('decompress').asUint8Array());
        expect(plain).not.toContain('FROM_');
        expect(plain).toContain('https://ok.example');
        expect(plain).toContain('mailto:a@mail.example');
        expect(out?.loadPage(0).getLinks()).toHaveLength(3);
        expect(result.removed.scripts).toBe(true);
    });

    it('drops a link that sits under a box', () => {
        const source = fixture();
        const result = redact(mupdf, source, {
            areas: boxOver('Budi Santoso', source),
            fill: 'black',
            flatten: false,
            dpi: 150,
        });
        const out = mupdf.Document.openDocument(result.bytes, 'application/pdf').asPDF();
        expect(new TextDecoder('latin1').decode(out?.saveToBuffer('decompress').asUint8Array())).not.toContain(
            'budi@example.com',
        );
    });
});

describe('stripReplacementText', () => {
    it('drops replacement strings, even after bytes that would confuse a parser', () => {
        const input = 'BI ID \x01 EI ( EI /Span<</Actual#54ext(x \\) (y) z)/MCID 0>> BDC /E 12 Tf';
        expect(stripReplacementText(input)).toBe('BI ID \x01 EI ( EI /Span<</MCID 0>> BDC /E 12 Tf');
        // A false hit that never closes must not hide the real one after it.
        expect(stripReplacementText('% /Alt (\n/Span<</ActualText (secret)>> BDC')).not.toContain('secret');
    });
});

describe('npwp preset', () => {
    it('finds dotted and 15 digit numbers', () => {
        const text = 'NPWP 09.254.294.3-407.000 or 092542943407000';
        expect(matchPreset(text, 'npwp').length).toBe(2);
    });
});

describe('findLeftovers', () => {
    it('reports terms still in the page text or raw data, ignoring case and spacing', () => {
        expect(findLeftovers(['Budi Santoso', 'secret'], ['Signed: BUDI  SANTOSO'], ['x secret y'])).toEqual([
            { term: 'Budi Santoso', pages: [1], inRawData: false },
            { term: 'secret', pages: [], inRawData: true },
        ]);
    });
});
