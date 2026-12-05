import {
    PDFDocument,
    StandardFonts,
    BlendMode,
    degrees,
    rgb,
    type PDFFont,
    type PDFImage,
    type PDFPage,
} from 'pdf-lib';
import { boxToPdf, type LoadedPdf, type PageInfo } from '@/features/sign-pdf/placement';
import type { EditItem, FontFamily, TextItem } from '../types';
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

function drawText(page: PDFPage, info: PageInfo, font: PDFFont, item: TextItem) {
    item.text.split('\n').forEach((line, i) => {
        if (!line) return;
        // A box that ends on the baseline: its bottom-left corner is where the line starts.
        const { rotate, x, y } = boxToPdf(info, {
            ...item.box,
            y: item.box.y + i * LINE_HEIGHT * item.size,
            height: BASELINE * item.size,
        });
        page.drawText(line, { x, y, size: item.size, font, color: color(item.color), rotate: degrees(rotate) });
    });
}

/**
 * Draws every edit onto its original page, then drops and reorders pages in place so
 * form fields and the rest of the file survive. `order` lists the original page indexes to keep.
 */
export async function exportEdited(pdf: LoadedPdf, items: EditItem[], order: number[]): Promise<Uint8Array> {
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

    const kept = items.filter((item) => order.includes(item.pageIndex));

    // Covers go first so they never hide anything added on top of them.
    for (const item of kept) {
        if (item.kind !== 'text' || !item.cover) continue;
        const { rotate, ...rect } = boxToPdf(pdf.pages[item.pageIndex], { ...item.cover, rotation: 0 });
        pages[item.pageIndex].drawRectangle({ ...rect, rotate: degrees(rotate), color: color(item.cover.fill) });
    }

    for (const item of kept) {
        const page = pages[item.pageIndex];
        const info = pdf.pages[item.pageIndex];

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
        } else {
            const { rotate, ...rect } = boxToPdf(info, item.box);
            page.drawImage(await embed(item.dataUrl), { ...rect, rotate: degrees(rotate) });
        }
    }

    if (order.length !== pages.length || order.some((source, i) => source !== i)) {
        for (let i = pages.length - 1; i >= 0; i--) output.removePage(i);
        for (const source of order) output.addPage(pages[source]);
    }
    return output.save();
}
