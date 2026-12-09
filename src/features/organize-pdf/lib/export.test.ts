import { describe, expect, it } from 'vitest';
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRef, PDFString, degrees } from 'pdf-lib';
import { BoardPage } from './board';
import { buildPdf } from './export';
import { OutlineNode, readOutline, writeOutline } from './outline';

/** Five pages with bookmarks (one nested under "Middle" and reached by name) and a named link on page 1. */
async function bookmarked(id: string): Promise<{ id: string; name: string; file: File }> {
    const doc = await PDFDocument.create();
    const refs = [0, 1, 2, 3, 4].map((i) => doc.addPage([300 + i, 500]).ref);
    const view = [PDFName.of('Fit')];
    const node = (title: string, target: number, children: OutlineNode<PDFRef>[] = []) => ({
        title,
        target: refs[target],
        view,
        open: true,
        children,
    });
    writeOutline(doc, [node('Intro', 0), node('Middle', 2, [node('Named', 3)]), node('End', 4)]);
    const named = doc.context.obj({ Names: [PDFString.of('chap'), doc.context.obj([refs[3], ...view])] });
    doc.catalog.set(PDFName.of('Names'), doc.context.obj({ Dests: named }));
    const link = doc.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [0, 0, 10, 10], Dest: PDFString.of('chap') });
    doc.getPage(0).node.set(PDFName.of('Annots'), doc.context.obj([doc.context.register(link)]));
    // The nested bookmark reaches its page by name, as many real files do.
    const middle = doc.catalog.lookup(PDFName.of('Outlines'), PDFDict).lookup(PDFName.of('First'), PDFDict);
    const nested = middle.lookup(PDFName.of('Next'), PDFDict).lookup(PDFName.of('First'), PDFDict);
    nested.set(PDFName.of('Dest'), PDFString.of('chap'));
    return { id, name: `${id}.pdf`, file: new File([new Uint8Array(await doc.save())], `${id}.pdf`) };
}

const titles = (nodes: OutlineNode<number>[]): unknown[] =>
    nodes.map((node) => [node.title, node.target, ...(node.children.length ? [titles(node.children)] : [])]);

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

    it('keeps bookmarks and named links, and groups bookmarks by file', async () => {
        const files = [await bookmarked('c'), await bookmarked('d')];
        // Pages 2 and 3 of c are dropped, so "Middle" survives only through its child.
        const pages = [page('c', 4), page('c', 0), page('c', 3), page('c', 3), page('d', 0)];

        const output = await PDFDocument.load(await buildPdf(pages, files));
        expect(titles(readOutline(output))).toEqual([
            [
                'c',
                0,
                [
                    ['Intro', 1],
                    ['Middle', 2, [['Named', 2]]],
                    ['End', 0],
                ],
            ],
            ['d', 4, [['Intro', 4]]],
        ]);
        const link = output.getPage(1).node.Annots()?.lookup(0, PDFDict);
        expect(link?.lookup(PDFName.of('Dest'), PDFArray).get(0)).toBe(output.getPage(2).ref);
    });

    it('names the file when it cannot be read', async () => {
        const broken = { id: 'x', name: 'broken.pdf', file: new File([new Uint8Array([1, 2, 3])], 'broken.pdf') };
        await expect(buildPdf([page('x', 0)], [broken])).rejects.toThrow('"broken.pdf"');
    });
});
