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
import type { EditItem, TextItem } from '../types';
import { BASELINE, LINE_HEIGHT, renderTextImage } from './text';

function color(hex: string) {
    const n = parseInt(hex.slice(1), 16);
    return rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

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
    const font = await output.embedFont(StandardFonts.Helvetica);
    const images = new Map<string, Promise<PDFImage>>();
    const embed = (dataUrl: string) => {
        const image = images.get(dataUrl) ?? output.embedPng(dataUrl);
        images.set(dataUrl, image);
        return image;
    };

    for (const item of items) {
        if (!order.includes(item.pageIndex)) continue;
        const page = pages[item.pageIndex];
        const info = pdf.pages[item.pageIndex];

        if (item.kind === 'text') {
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
