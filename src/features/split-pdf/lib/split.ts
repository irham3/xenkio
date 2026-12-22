import { PDFDocument } from 'pdf-lib';
import { appendPages, turnPage } from '@/features/merge-pdf/lib/pdf-utils';
import { PageRotations, SplitOptions, SplitPart } from '../types';
import { parsePageRanges } from './ranges';

async function buildPdf(source: PDFDocument, pages: number[], rotations: PageRotations): Promise<Uint8Array> {
    const output = await PDFDocument.create();
    const added = await appendPages(
        output,
        source,
        pages.map((page) => page - 1),
    );
    added.forEach((page, i) => turnPage(page, rotations[pages[i]] ?? 0));
    return output.save();
}

function labelFor(pages: number[], partNumber: number): string {
    if (pages.length === 1) return `page-${pages[0]}`;
    const contiguous = pages.every((page, i) => i === 0 || page === pages[i - 1] + 1);
    return contiguous ? `pages-${pages[0]}-${pages[pages.length - 1]}` : `part-${partNumber}`;
}

/** Packs as many consecutive pages as fit into each part, measuring the real saved size. */
async function splitBySize(
    source: PDFDocument,
    { pageOrder: order, limitBytes, rotations }: Extract<SplitOptions, { mode: 'fixed_size' }>,
    onProgress: (percent: number) => void,
): Promise<SplitPart[]> {
    const parts: SplitPart[] = [];
    let start = 0;
    while (start < order.length) {
        const remaining = order.length - start;
        const build = (count: number) => buildPdf(source, order.slice(start, start + count), rotations);

        let count = 1;
        let bytes = await build(count);
        // Smallest page count known not to fit: double until one fails, then bisect.
        let tooMany = bytes.byteLength > limitBytes ? 2 : remaining + 1;
        while (count + 1 < tooMany) {
            const next = tooMany > remaining ? Math.min(count * 2, remaining) : Math.floor((count + tooMany) / 2);
            const candidate = await build(next);
            if (candidate.byteLength <= limitBytes) {
                count = next;
                bytes = candidate;
            } else {
                tooMany = next;
            }
        }

        parts.push({ label: `part-${parts.length + 1}`, bytes });
        start += count;
        onProgress(Math.round((start / order.length) * 100));
        await new Promise((resolve) => setTimeout(resolve));
    }
    return parts;
}

export async function splitDocument(
    source: PDFDocument,
    options: SplitOptions,
    onProgress: (percent: number) => void,
): Promise<SplitPart[]> {
    if (options.mode === 'fixed_size') {
        return splitBySize(source, options, onProgress);
    }

    const parsed = parsePageRanges(options.ranges, source.getPageCount());
    if ('error' in parsed) throw new Error(parsed.error);

    // Ranges name original page numbers. Once pages are dragged, their new order wins.
    const reordered = options.pageOrder.some((page, i) => page !== i + 1);
    const position = new Map(options.pageOrder.map((page, i) => [page, i]));
    const arrange = (pages: number[]) =>
        reordered ? [...pages].sort((a, b) => (position.get(a) ?? 0) - (position.get(b) ?? 0)) : pages;

    let groups: number[][];
    if (options.output === 'merged') groups = [arrange(parsed.groups.flat())];
    else if (options.output === 'pages') groups = arrange(parsed.groups.flat()).map((page) => [page]);
    else groups = parsed.groups.map(arrange);

    const parts: SplitPart[] = [];
    for (const pages of groups) {
        parts.push({
            label: labelFor(pages, parts.length + 1),
            bytes: await buildPdf(source, pages, options.rotations),
        });
        onProgress(Math.round((parts.length / groups.length) * 100));
        await new Promise((resolve) => setTimeout(resolve));
    }
    return parts;
}
