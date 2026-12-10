import { describe, expect, it } from 'vitest';
import { PDFDocument, degrees } from 'pdf-lib';
import { DEFAULT_SETTINGS as NUMBER_DEFAULTS, numberStamper } from '@/features/pdf-page-numbers/lib/plan';
import { DEFAULT_SETTINGS as WATERMARK_DEFAULTS, watermarkStamper } from '@/features/watermark-pdf/lib/plan';
import { stampFile, stampPage } from './stamp';

const STANDARD_FONTS = `${process.cwd()}/node_modules/pdfjs-dist/standard_fonts/`;

/** Plain, rotated 90, cropped, and rotated 270 with a CropBox offset from the origin. */
async function samplePdf() {
    const doc = await PDFDocument.create();
    doc.addPage([595, 842]);
    doc.addPage([595, 842]).setRotation(degrees(90));
    doc.addPage([595, 842]).setCropBox(100, 200, 300, 400);
    const last = doc.addPage([595, 842]);
    last.setCropBox(50, 60, 400, 500);
    last.setRotation(degrees(-90));
    // Some content of its own, so the layer order can be checked. Reloading gives fresh pages.
    for (const page of doc.getPages()) page.drawRectangle({ x: 0, y: 0, width: 595, height: 842, opacity: 0.1 });
    return PDFDocument.load(await doc.save());
}

interface Placed {
    text: string;
    x: number;
    y: number;
    /** Direction of the baseline on screen. */
    dx: number;
    dy: number;
    width: number;
    height: number;
}

/** Reopens the PDF with pdf.js and returns each text run in view space (as a viewer shows the page). */
async function textOnScreen(bytes: Uint8Array): Promise<{ runs: Placed[][]; textFirst: boolean[] }> {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const doc = await pdfjs.getDocument({
        data: bytes,
        useWorkerFetch: false,
        isEvalSupported: false,
        standardFontDataUrl: STANDARD_FONTS,
    }).promise;
    const pages: Placed[][] = [];
    const textFirst: boolean[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 1 });
        const content = await page.getTextContent();
        const { fnArray } = await page.getOperatorList();
        textFirst.push(fnArray.indexOf(pdfjs.OPS.showText) < fnArray.indexOf(pdfjs.OPS.constructPath));
        pages.push(
            content.items.flatMap((item) => {
                if (!('str' in item) || !item.str.trim()) return [];
                const [a, b, , , e, f] = item.transform as number[];
                const [x, y] = viewport.convertToViewportPoint(e, f);
                const [x2, y2] = viewport.convertToViewportPoint(e + a, f + b);
                return [
                    { text: item.str, x, y, dx: x2 - x, dy: y2 - y, width: viewport.width, height: viewport.height },
                ];
            }),
        );
    }
    await doc.destroy();
    return { runs: pages, textFirst };
}

async function stampAll(prepare: ReturnType<typeof numberStamper>) {
    const doc = await samplePdf();
    const stamper = await prepare(doc, 'sample.pdf', 0);
    doc.getPages().forEach((page, i) => stampPage(doc, page, stamper, i, doc.getPageCount()));
    return (await textOnScreen(await doc.save())).runs;
}

describe('stamping rotated and cropped pages', () => {
    it('puts each page number upright in the visible bottom-right corner', async () => {
        const pages = await stampAll(
            numberStamper({ ...NUMBER_DEFAULTS, position: 'bottom-right', format: 'page-n-of-total', margin: 20 }),
        );
        pages.forEach((runs, i) => {
            expect(runs).toHaveLength(1);
            const [{ text, x, y, dx, dy, width, height }] = runs;
            expect(text).toBe(`Page ${i + 1} of 4`);
            // Baseline starts inside the visible page, near its bottom-right corner, and reads left to right.
            expect(x).toBeGreaterThan(width / 2);
            expect(x).toBeLessThan(width - 20);
            expect(y).toBeGreaterThan(height - 40);
            expect(y).toBeLessThan(height - 15);
            expect(dx).toBeGreaterThan(0);
            expect(Math.abs(dy)).toBeLessThan(1e-6);
        });
    });

    it('numbers only the chosen pages, counting from the start number', async () => {
        const pages = await stampAll(
            numberStamper({ ...NUMBER_DEFAULTS, pages: '2-', format: 'n-of-total', start: 1 }),
        );
        expect(pages.map((runs) => runs.map((run) => run.text))).toEqual([[], ['1 of 3'], ['2 of 3'], ['3 of 3']]);
    });

    it('centres a text watermark on the visible page, behind the content when asked', async () => {
        const doc = await samplePdf();
        const stamper = await watermarkStamper({ ...WATERMARK_DEFAULTS, text: 'DRAFT', layer: 'behind' })(
            doc,
            'x.pdf',
            0,
        );
        doc.getPages().forEach((page, i) => stampPage(doc, page, stamper, i, doc.getPageCount()));
        const { runs, textFirst } = await textOnScreen(await doc.save());
        expect(textFirst).toEqual([true, true, true, true]);
        for (const [run] of runs) {
            expect(run.text).toBe('DRAFT');
            // Rotated -45 degrees on screen: the baseline climbs to the right.
            expect(run.dx).toBeGreaterThan(0);
            expect(run.dy).toBeLessThan(0);
            expect(run.x).toBeGreaterThan(0);
            expect(run.x).toBeLessThan(run.width / 2);
            expect(run.y).toBeGreaterThan(run.height / 2);
            expect(run.y).toBeLessThan(run.height);
        }
    });

    it('labels pages like the print, skips blank pages and carries Bates numbers on', async () => {
        const source = await PDFDocument.create();
        for (let i = 0; i < 4; i++) {
            const page = source.addPage([400, 500]);
            if (i !== 2) page.drawText(`Body ${i}`, { x: 50, y: 400 });
        }
        const file = new File([new Uint8Array(await source.save())], 'brief.pdf', { type: 'application/pdf' });
        const prepare = numberStamper({
            ...NUMBER_DEFAULTS,
            pages: '2-',
            skipBlank: true,
            bates: true,
            batesPrefix: 'X',
            batesDigits: 3,
        });
        const result = await stampFile(file, prepare, 10, new AbortController().signal, () => {});
        expect(result.carry).toBe(3);

        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        const bytes = new Uint8Array(await result.blob.arrayBuffer());
        const doc = await pdfjs.getDocument({
            data: bytes,
            useWorkerFetch: false,
            isEvalSupported: false,
            standardFontDataUrl: STANDARD_FONTS,
        }).promise;
        expect(await doc.getPageLabels()).toEqual(['i', '1', '2', '3']);
        const printed: string[][] = [];
        let artifacts = 0;
        for (let i = 1; i <= doc.numPages; i++) {
            const content = await (await doc.getPage(i)).getTextContent({ includeMarkedContent: true });
            artifacts += content.items.filter((item) => 'tag' in item && item.tag === 'Artifact').length;
            printed.push(
                content.items
                    .flatMap((item) =>
                        'str' in item && !item.str.startsWith('Body') && item.str.trim() ? [item.str] : [],
                    )
                    .sort(),
            );
        }
        await doc.destroy();
        // The blank third page keeps its place in the count and its Bates number, but shows no page number.
        expect(printed).toEqual([[], ['1', 'X011'], ['X012'], ['3', 'X013']]);
        expect(artifacts).toBe(5);
    });
});
