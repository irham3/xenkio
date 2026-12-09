import { describe, expect, it } from 'vitest';
import { PDFDict, PDFDocument, PDFName, PDFPage, StandardFonts } from 'pdf-lib';
import { assembleRedacted, hasNoMetadata } from './assemble';
import { findLeftovers } from './verify';

// A 1x1 white PNG.
const PNG = Uint8Array.from(
    atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII='),
    (c) => c.charCodeAt(0),
);

/** How many fonts or pictures a page's resources list. */
const count = (page: PDFPage, kind: 'Font' | 'XObject') => {
    const dict = page.node.Resources()?.lookup(PDFName.of(kind));
    return dict instanceof PDFDict ? dict.keys().length : 0;
};

async function sample() {
    const doc = await PDFDocument.create();
    doc.setTitle('Salary review for Budi');
    doc.setAuthor('HR');
    const font = await doc.embedFont(StandardFonts.Helvetica);
    doc.addPage([300, 400]).drawText('budi@example.com', { x: 20, y: 300, size: 12, font });
    doc.addPage([300, 400]).drawText('Public page', { x: 20, y: 300, size: 12, font });
    return doc.save();
}

describe('assembleRedacted', () => {
    it('replaces flagged pages with only the picture, copies the rest and drops metadata', async () => {
        const out = await PDFDocument.load(
            await assembleRedacted(await sample(), [{ image: PNG, format: 'png', width: 300, height: 400 }, null]),
            { updateMetadata: false },
        );
        expect(out.getPageCount()).toBe(2);
        expect(hasNoMetadata(out)).toBe(true);
        expect(out.getTitle()).toBeUndefined();

        const [flat, kept] = out.getPages();
        expect(flat.getSize()).toEqual({ width: 300, height: 400 });
        expect(count(flat, 'Font')).toBe(0);
        expect(count(flat, 'XObject')).toBe(1);
        expect(count(kept, 'Font')).toBe(1);
    });
});

describe('findLeftovers', () => {
    it('reports terms still in the page text or raw data, ignoring case and spacing', () => {
        expect(
            findLeftovers(
                ['Budi Santoso', 'budi@example.com', 'secret'],
                ['Signed: BUDI  SANTOSO', 'nothing'],
                ['x secret y'],
            ),
        ).toEqual([
            { term: 'Budi Santoso', pages: [1], inRawData: false },
            { term: 'secret', pages: [], inRawData: true },
        ]);
    });
});
