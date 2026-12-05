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
import type { EditItem, FontFamily, InkItem, TextItem } from '../types';
import { rotatedInfo } from './rotate';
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
 * Draws every edit onto its original page, then drops and reorders pages in place so
 * form fields and the rest of the file survive. `order` lists the original page indexes to keep.
 */
export async function exportEdited(
    pdf: LoadedPdf,
    items: EditItem[],
    order: number[],
    rotations: Record<number, number>,
): Promise<Uint8Array> {
    const output = await PDFDocument.load(await pdf.file.arrayBuffer());
    const pages = output.getPages();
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

    const infoOf = (index: number) => rotatedInfo(pdf.pages[index], rotations[index] ?? 0);
    const kept = items.filter((item) => order.includes(item.pageIndex));

    // Covers go first so they never hide anything added on top of them.
    for (const item of kept) {
        if (item.kind !== 'text' || !item.cover) continue;
        const { rotate, ...rect } = boxToPdf(infoOf(item.pageIndex), { ...item.cover, rotation: 0 });
        pages[item.pageIndex].drawRectangle({ ...rect, rotate: degrees(rotate), color: color(item.cover.fill) });
    }

    for (const item of kept) {
        const page = pages[item.pageIndex];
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

    for (const [index, extra] of Object.entries(rotations)) {
        const page = pages[Number(index)];
        if (extra && page) page.setRotation(degrees((page.getRotation().angle + extra) % 360));
    }

    if (order.length !== pages.length || order.some((source, i) => source !== i)) {
        for (let i = pages.length - 1; i >= 0; i--) output.removePage(i);
        for (const source of order) output.addPage(pages[source]);
    }
    return output.save();
}
