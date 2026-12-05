import {
    PDFDocument,
    StandardFonts,
    BlendMode,
    LineCapStyle,
    degrees,
    rgb,
    type PDFFont,
    type PDFImage,
    type PDFPage,
} from 'pdf-lib';
import { boxToPdf, pointToPdf, type LoadedPdf, type PageInfo } from '@/features/sign-pdf/placement';
import type { EditItem, FontFamily, InkItem, PageRef, TextItem } from '../types';
import { pageInfoOf, rotatedInfo } from './rotate';
import { BASELINE, LINE_HEIGHT, renderTextImage } from './text';

function color(hex: string) {
    const n = parseInt(hex.slice(1), 16);
    return rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

const STANDARD_FONTS: Record<FontFamily, [StandardFonts, StandardFonts, StandardFonts, StandardFonts]> = {
    sans: [
        StandardFonts.Helvetica,
        StandardFonts.HelveticaBold,
        StandardFonts.HelveticaOblique,
        StandardFonts.HelveticaBoldOblique,
    ],
    serif: [
        StandardFonts.TimesRoman,
        StandardFonts.TimesRomanBold,
        StandardFonts.TimesRomanItalic,
        StandardFonts.TimesRomanBoldItalic,
    ],
    mono: [
        StandardFonts.Courier,
        StandardFonts.CourierBold,
        StandardFonts.CourierOblique,
        StandardFonts.CourierBoldOblique,
    ],
};

const standardFont = ({ family, bold, italic }: Pick<TextItem, 'family' | 'bold' | 'italic'>) =>
    STANDARD_FONTS[family][(bold ? 1 : 0) + (italic ? 2 : 0)];

function canEncode(font: PDFFont, text: string) {
    try {
        font.encodeText(text);
        return true;
    } catch {
        return false;
    }
}

/** Turns a point given in a box's own frame (from its centre) into view space. */
function inBox(box: TextItem['box'], dx: number, dy: number) {
    const radians = (box.rotation * Math.PI) / 180;
    return {
        x: box.x + box.width / 2 + dx * Math.cos(radians) - dy * Math.sin(radians),
        y: box.y + box.height / 2 + dx * Math.sin(radians) + dy * Math.cos(radians),
    };
}

function drawText(page: PDFPage, info: PageInfo, font: PDFFont, item: TextItem) {
    const { box, size } = item;
    item.text.split('\n').forEach((line, i) => {
        if (!line) return;
        // A box that ends on the baseline: its bottom-left corner is where the line starts.
        const height = BASELINE * size;
        const centre = inBox(box, 0, i * LINE_HEIGHT * size + height / 2 - box.height / 2);
        const { rotate, x, y } = boxToPdf(info, {
            x: centre.x - box.width / 2,
            y: centre.y - height / 2,
            width: box.width,
            height,
            rotation: box.rotation,
        });
        page.drawText(line, { x, y, size, font, color: color(item.color), rotate: degrees(rotate) });
    });
}

/** A stroke is drawn as short round-capped segments, which keeps its shape at any scale. */
function drawInk(page: PDFPage, info: PageInfo, item: InkItem) {
    const { box, points } = item;
    const toUser = ([px, py]: [number, number]) => {
        const view = inBox(box, (px / item.w0 - 0.5) * box.width, (py / item.h0 - 0.5) * box.height);
        return pointToPdf(info, view.x, view.y);
    };
    const thickness = item.width * (box.width / item.w0);
    for (let i = 1; i < points.length; i++) {
        page.drawLine({
            start: toUser(points[i - 1]),
            end: toUser(points[i]),
            thickness,
            color: color(item.color),
            lineCap: LineCapStyle.Round,
        });
    }
}

/**
 * Draws every edit onto its page, then builds the page list in order. Pages of the open file are
 * reused in place so form fields survive; blank pages, repeats and pages of other files are added.
 */
export async function exportEdited(
    sources: LoadedPdf[],
    items: EditItem[],
    refs: PageRef[],
    rotations: Record<number, number>,
): Promise<Uint8Array> {
    const output = await PDFDocument.load(await sources[0].file.arrayBuffer());
    const original = output.getPages();
    const loaded = new Map<number, Promise<PDFDocument>>();
    const sourceDoc = (source: number) => {
        const doc = loaded.get(source) ?? sources[source].file.arrayBuffer().then((bytes) => PDFDocument.load(bytes));
        loaded.set(source, doc);
        return doc;
    };

    const used = new Set<number>();
    const pages: PDFPage[] = [];
    for (const ref of refs) {
        if (ref.blank) {
            pages.push(output.addPage([ref.blank.width, ref.blank.height]));
        } else if (ref.source === 0 && !used.has(ref.index)) {
            used.add(ref.index);
            pages.push(original[ref.index]);
        } else {
            const [copy] = await output.copyPages(await sourceDoc(ref.source), [ref.index]);
            pages.push(copy);
        }
    }
    const pageOf = new Map(refs.map((ref, i) => [ref.key, { page: pages[i], ref }]));

    const fonts = new Map<StandardFonts, Promise<PDFFont>>();
    const fontFor = (item: TextItem) => {
        const name = standardFont(item);
        const font = fonts.get(name) ?? output.embedFont(name);
        fonts.set(name, font);
        return font;
    };
    const images = new Map<string, Promise<PDFImage>>();
    const embed = (dataUrl: string) => {
        const image = images.get(dataUrl) ?? output.embedPng(dataUrl);
        images.set(dataUrl, image);
        return image;
    };

    const infoOf = (key: number) => rotatedInfo(pageInfoOf(sources, pageOf.get(key)!.ref), rotations[key] ?? 0);
    const kept = items.filter((item) => pageOf.has(item.pageIndex));

    // Covers go first so they never hide anything added on top of them.
    for (const item of kept) {
        if (item.kind !== 'text' || !item.cover) continue;
        const { rotate, ...rect } = boxToPdf(infoOf(item.pageIndex), { ...item.cover, rotation: 0 });
        pageOf
            .get(item.pageIndex)!
            .page.drawRectangle({ ...rect, rotate: degrees(rotate), color: color(item.cover.fill) });
    }

    for (const item of kept) {
        const page = pageOf.get(item.pageIndex)!.page;
        const info = infoOf(item.pageIndex);

        if (item.kind === 'text') {
            const font = await fontFor(item);
            if (item.text.split('\n').every((line) => canEncode(font, line))) {
                drawText(page, info, font, item);
            } else {
                const { rotate, ...rect } = boxToPdf(info, item.box);
                page.drawImage(await embed(renderTextImage(item)), { ...rect, rotate: degrees(rotate) });
            }
        } else if (item.kind === 'shape') {
            const { rotate, ...rect } = boxToPdf(info, item.box);
            page.drawRectangle({
                ...rect,
                rotate: degrees(rotate),
                color: color(item.fill),
                blendMode: item.multiply ? BlendMode.Multiply : undefined,
            });
        } else if (item.kind === 'ink') {
            drawInk(page, info, item);
        } else {
            const { rotate, ...rect } = boxToPdf(info, item.box);
            page.drawImage(await embed(item.dataUrl), { ...rect, rotate: degrees(rotate) });
        }
    }

    for (const { key } of refs) {
        const extra = rotations[key] ?? 0;
        const page = pageOf.get(key)!.page;
        if (extra) page.setRotation(degrees((page.getRotation().angle + extra) % 360));
    }

    const untouched = pages.length === original.length && pages.every((page, i) => page === original[i]);
    if (!untouched) {
        for (let i = output.getPageCount() - 1; i >= 0; i--) output.removePage(i);
        for (const page of pages) output.addPage(page);
    }
    return output.save();
}
