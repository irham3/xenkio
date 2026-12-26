import { PDFDocument } from 'pdf-lib';
import { expect, test } from 'vitest';
import {
    hash,
    mergePdfs,
    numberPdfPages,
    readPdfMetadata,
    redactPersonalData,
    removePdfMetadata,
    rotatePdf,
    setPdfMetadata,
    splitPdf,
    watermarkPdf,
} from './index';

async function makePdf(pages: number): Promise<Uint8Array> {
    const document = await PDFDocument.create();
    for (let i = 0; i < pages; i++) document.addPage([200, 300]);
    return document.save();
}
const pageCount = async (data: Uint8Array) => (await PDFDocument.load(data)).getPageCount();

test('merges, splits and rotates pages', async () => {
    const merged = await mergePdfs([await makePdf(2), await makePdf(3)]);
    expect(await pageCount(merged)).toBe(5);

    const parts = await splitPdf(merged, { pages: '1-2, 5' });
    expect(parts.map(({ label }) => label)).toEqual(['pages-1-2', 'page-5']);
    expect(await pageCount(parts[0].data)).toBe(2);

    const turned = await PDFDocument.load(await rotatePdf(merged, { degrees: 90, pages: '2' }));
    expect(turned.getPages().map((page) => page.getRotation().angle)).toEqual([0, 90, 0, 0, 0]);
});

test('says what is wrong with a PDF or a page list', async () => {
    const pdf = await makePdf(2);
    await expect(mergePdfs([pdf, { name: 'notes.txt', data: new Uint8Array([1]) }])).rejects.toThrow('notes.txt');
    await expect(watermarkPdf(pdf, { text: 'Draft', pages: '9' })).rejects.toThrow('No page matches');
    await expect(watermarkPdf(pdf, { text: '機密' })).rejects.toThrow('cannot be drawn');
});

test('keeps defaults when an option is undefined', async () => {
    const pdf = await makePdf(1);
    expect(await pageCount(await watermarkPdf(pdf, { text: 'Draft', size: undefined }))).toBe(1);
    expect(await pageCount(await numberPdfPages(pdf, { position: undefined }))).toBe(1);
});

test('sets and removes metadata', async () => {
    const named = await setPdfMetadata(await makePdf(1), { author: 'Ada' });
    expect((await readPdfMetadata(named)).author).toBe('Ada');
    expect((await readPdfMetadata(await removePdfMetadata(named))).author).toBe('');
});

test('redacts personal data and counts it', () => {
    expect(redactPersonalData('_Budi_ and Budiman', { names: ['Budi'] }).text).toBe('_[NAME]_ and Budiman');
    expect(redactPersonalData('Ada: hello@example.com', { terms: ['Ada'] })).toEqual({
        text: '[YOUR WORDS]: [EMAIL]',
        counts: { term: 1, email: 1 },
    });
});

test('hashes bytes and text alike', async () => {
    const expected = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    expect(await hash('abc')).toBe(expected);
    expect(await hash(new TextEncoder().encode('abc'))).toBe(expected);
});
