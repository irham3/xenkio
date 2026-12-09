import { describe, expect, it } from 'vitest';
import { PDFDocument, degrees } from 'pdf-lib';
import { BoardPage } from './board';
import { buildPdf } from './export';

/** A PDF whose pages have distinct widths (100, 101, ...) so they can be told apart. */
async function source(id: string, count: number, base: number): Promise<{ id: string; name: string; file: File }> {
    const doc = await PDFDocument.create();
    for (let i = 0; i < count; i++) doc.addPage([base + i, 500]);
    doc.getPage(0).setRotation(degrees(90));
    return { id, name: `${id}.pdf`, file: new File([new Uint8Array(await doc.save())], `${id}.pdf`) };
}

const page = (fileId: string, pageIndex: number, rotation: 0 | 90 | 180 | 270 = 0): BoardPage => ({
    id: `${fileId}${pageIndex}-${Math.random()}`,
    kind: 'page',
    fileId,
    pageIndex,
    rotation,
});

describe('buildPdf', () => {
    it('writes interleaved, repeated, rotated and blank pages in board order', async () => {
        const files = [await source('a', 3, 100), await source('b', 2, 200)];
        const pages: BoardPage[] = [
            page('b', 1),
            page('a', 0, 90),
            { id: 'blank', kind: 'blank', width: 300, height: 400, rotation: 0 },
            page('a', 2),
            page('b', 0, 270),
            page('a', 2, 180),
        ];

        const output = await PDFDocument.load(await buildPdf(pages, files));
        const result = output.getPages().map((p) => [p.getWidth(), p.getRotation().angle]);
        expect(result).toEqual([
            [201, 0],
            [100, 180],
            [300, 0],
            [102, 0],
            [200, 0],
            [102, 180],
        ]);
    });

    it('names the file when it cannot be read', async () => {
        const broken = { id: 'x', name: 'broken.pdf', file: new File([new Uint8Array([1, 2, 3])], 'broken.pdf') };
        await expect(buildPdf([page('x', 0)], [broken])).rejects.toThrow('"broken.pdf"');
    });
});
