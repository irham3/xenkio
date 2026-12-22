import { PDFDocument, degrees } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { splitDocument } from './split';

describe('splitDocument', () => {
    it('saves turned pages turned, by original page number and on top of their own rotation', async () => {
        const source = await PDFDocument.create();
        for (let i = 0; i < 3; i++) source.addPage([100, 200]);
        source.getPage(2).setRotation(degrees(90));

        const shared = { pageOrder: [3, 1, 2], rotations: { 1: 90, 3: 360 + 270 } };
        const anglesOf = async (bytes: Uint8Array) =>
            (await PDFDocument.load(bytes)).getPages().map((page) => page.getRotation().angle);

        const [merged] = await splitDocument(
            source,
            { mode: 'custom', ranges: '1-3', output: 'merged', ...shared },
            () => {},
        );
        expect(await anglesOf(merged.bytes)).toEqual([0, 90, 0]);

        const [whole] = await splitDocument(source, { mode: 'fixed_size', limitBytes: 1e6, ...shared }, () => {});
        expect(await anglesOf(whole.bytes)).toEqual([0, 90, 0]);
    });
});
