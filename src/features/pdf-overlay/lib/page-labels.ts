import { PDFArray, PDFDict, PDFHexString, PDFName, PDFNumber, PDFString, type PDFDocument } from 'pdf-lib';

/** PDF page label styles: decimal, roman upper and lower, letters upper and lower. */
export type LabelStyle = 'D' | 'R' | 'r' | 'A' | 'a';

/** The label a PDF viewer shows for one page, such as "iv" or "A-3". */
export interface PageLabel {
    style: LabelStyle | null;
    prefix: string;
    value: number;
}

const STYLES = new Set<string>(['D', 'R', 'r', 'A', 'a']);

function textOf(value: unknown): string {
    return value instanceof PDFString || value instanceof PDFHexString ? value.decodeText() : '';
}

/** Collects the [start, label dict] pairs of a page-label number tree, Kids included. */
function collect(node: PDFDict, out: [number, PDFDict][], depth = 0) {
    if (depth > 16) return;
    const nums = node.lookup(PDFName.of('Nums'));
    if (nums instanceof PDFArray) {
        for (let i = 0; i + 1 < nums.size(); i += 2) {
            const key = nums.lookup(i);
            const dict = nums.lookup(i + 1);
            if (key instanceof PDFNumber && dict instanceof PDFDict) out.push([key.asNumber(), dict]);
        }
    }
    const kids = node.lookup(PDFName.of('Kids'));
    if (kids instanceof PDFArray) {
        for (let i = 0; i < kids.size(); i++) {
            const kid = kids.lookup(i);
            if (kid instanceof PDFDict) collect(kid, out, depth + 1);
        }
    }
}

/** One label per page from the document's /PageLabels, or null when it has none. */
export function readPageLabels(doc: PDFDocument): PageLabel[] | null {
    const root = doc.catalog.lookup(PDFName.of('PageLabels'));
    if (!(root instanceof PDFDict)) return null;
    const ranges: [number, PDFDict][] = [];
    collect(root, ranges);
    if (ranges.length === 0) return null;
    ranges.sort((a, b) => a[0] - b[0]);

    const pageCount = doc.getPageCount();
    const labels: PageLabel[] = Array.from({ length: pageCount }, (_, index) => ({
        style: 'D',
        prefix: '',
        value: index + 1,
    }));
    ranges.forEach(([start, dict], i) => {
        const end = Math.min(i + 1 < ranges.length ? ranges[i + 1][0] : pageCount, pageCount);
        const style = dict.lookup(PDFName.of('S'));
        const name = style instanceof PDFName ? style.decodeText() : '';
        const first = dict.lookup(PDFName.of('St'));
        const base = first instanceof PDFNumber ? Math.max(1, Math.round(first.asNumber())) : 1;
        const prefix = textOf(dict.lookup(PDFName.of('P')));
        for (let page = Math.max(0, start); page < end; page++) {
            labels[page] = {
                style: STYLES.has(name) ? (name as LabelStyle) : null,
                prefix,
                value: base + page - start,
            };
        }
    });
    return labels;
}

const continues = (previous: PageLabel, next: PageLabel) =>
    previous.style === next.style && previous.prefix === next.prefix && next.value === previous.value + 1;

/** Replaces /PageLabels with the fewest ranges that give every page its label. */
export function writePageLabels(doc: PDFDocument, labels: PageLabel[]) {
    const nums: (PDFNumber | PDFDict)[] = [];
    labels.forEach((label, index) => {
        if (index > 0 && continues(labels[index - 1], label)) return;
        const dict = doc.context.obj({});
        if (label.style) {
            dict.set(PDFName.of('S'), PDFName.of(label.style));
            if (label.value !== 1) dict.set(PDFName.of('St'), PDFNumber.of(label.value));
        }
        if (label.prefix) dict.set(PDFName.of('P'), PDFHexString.fromText(label.prefix));
        nums.push(PDFNumber.of(index), dict);
    });
    doc.catalog.set(PDFName.of('PageLabels'), doc.context.obj({ Nums: doc.context.obj(nums) }));
}
