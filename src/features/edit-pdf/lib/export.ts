import fontkit from '@pdf-lib/fontkit';
import {
    PDFDocument,
    PDFHexString,
    PDFName,
    PDFString,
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
import type { PDFPageProxy } from 'pdfjs-dist';
import type { Crop, EditItem, FigureItem, FontFamily, InkItem, LinkItem, NoteItem, PageRef, TextItem } from '../types';
import { arrowHead } from './figure';
import { withoutCoveredItems } from './redact';
import { fillForm, type FormValue } from './forms';
import { pageInfoOf, rotatedInfo } from './rotate';
import { alignShare, baselineOf, glyphSize, isCustom, lineHeightOf, renderTextImage, scriptShift } from './text';

function color(hex: string) {
    const n = parseInt(hex.slice(1), 16);
    return rgb((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

const STANDARD_FONTS: Record<
    Exclude<FontFamily, `custom:${string}`>,
    [StandardFonts, StandardFonts, StandardFonts, StandardFonts]
> = {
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
    STANDARD_FONTS[family as keyof typeof STANDARD_FONTS][(bold ? 1 : 0) + (italic ? 2 : 0)];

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
    const drawn = glyphSize(item);
    const spacing = item.letterSpacing ?? 0;
    const leading = lineHeightOf(item) * size;
    if (item.highlight) {
        const { rotate, ...rect } = boxToPdf(info, box);
        page.drawRectangle({ ...rect, rotate: degrees(rotate), color: color(item.highlight), opacity: item.opacity });
    }
    item.text.split('\n').forEach((line, i) => {
        if (!line) return;
        const chars = spacing ? [...line] : [line];
        const widths = chars.map((chunk) => font.widthOfTextAtSize(chunk, drawn) + spacing);
        const lineWidth = widths.reduce((sum, w) => sum + w, 0) - (spacing ? spacing : 0);
        const left = (box.width - lineWidth) * alignShare(item);
        // A box that ends on the baseline: its bottom-left corner is where the line starts.
        const height = baselineOf(item) * size;
        const dy = i * leading + height / 2 - box.height / 2 + scriptShift(item) * size;
        let offset = 0;
        chars.forEach((chunk, c) => {
            const centre = inBox(box, left + offset, dy);
            const { rotate, x, y } = boxToPdf(info, {
                x: centre.x - box.width / 2,
                y: centre.y - height / 2,
                width: box.width,
                height,
                rotation: box.rotation,
            });
            page.drawText(chunk, {
                x,
                y,
                size: drawn,
                font,
                color: color(item.color),
                rotate: degrees(rotate),
                opacity: item.opacity,
            });
            offset += widths[c];
        });

        // Lines are drawn along the text, so they turn with the box.
        const decorate = (fromTop: number) => {
            const lineY = i * leading + fromTop * size - box.height / 2 + scriptShift(item) * size;
            const start = inBox(box, -box.width / 2 + left, lineY);
            const end = inBox(box, -box.width / 2 + left + lineWidth, lineY);
            page.drawLine({
                start: pointToPdf(info, start.x, start.y),
                end: pointToPdf(info, end.x, end.y),
                thickness: Math.max(0.5, drawn * 0.06),
                color: color(item.color),
                opacity: item.opacity,
            });
        };
        if (item.underline) decorate(baselineOf(item) + 0.12 * (drawn / size));
        if (item.strike) decorate(baselineOf(item) - 0.3 * (drawn / size));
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

/** A small yellow note, plus the real PDF note that holds the comment text. */
function drawNote(doc: PDFDocument, page: PDFPage, info: PageInfo, item: NoteItem) {
    const { rotate, ...rect } = boxToPdf(info, item.box);
    page.drawRectangle({
        ...rect,
        rotate: degrees(rotate),
        color: rgb(1, 0.85, 0.25),
        borderColor: rgb(0.55, 0.4, 0),
        borderWidth: 0.8,
    });
    for (const dy of [-4, 0, 4]) {
        const toUser = (dx: number) => {
            const view = inBox(item.box, dx, dy);
            return pointToPdf(info, view.x, view.y);
        };
        page.drawLine({ start: toUser(-5), end: toUser(5), thickness: 1, color: rgb(0.4, 0.3, 0) });
    }
    if (!item.text.trim()) return;
    const note = doc.context.obj({
        Type: 'Annot',
        Subtype: 'Text',
        Rect: [rect.x, rect.y, rect.x + rect.width, rect.y + rect.height],
        Contents: PDFHexString.fromText(item.text),
        Name: 'Comment',
        C: [1, 0.85, 0.25],
        F: 4,
    });
    page.node.addAnnot(doc.context.register(note));
}

/** A clickable area. Nothing is drawn: the area is what readers make clickable. */
function addLink(doc: PDFDocument, page: PDFPage, info: PageInfo, item: LinkItem, target: PDFPage | undefined) {
    const corners = [
        pointToPdf(info, item.box.x, item.box.y),
        pointToPdf(info, item.box.x + item.box.width, item.box.y + item.box.height),
    ];
    const rect = [
        Math.min(...corners.map((c) => c.x)),
        Math.min(...corners.map((c) => c.y)),
        Math.max(...corners.map((c) => c.x)),
        Math.max(...corners.map((c) => c.y)),
    ];
    const action =
        item.target.type === 'url'
            ? doc.context.obj({ Type: 'Action', S: 'URI', URI: PDFString.of(item.target.url) })
            : target && doc.context.obj([target.ref, PDFName.of('Fit')]);
    if (!action) return;
    const link = doc.context.obj({
        Type: 'Annot',
        Subtype: 'Link',
        Rect: rect,
        Border: [0, 0, 0],
        ...(item.target.type === 'url' ? { A: action } : { Dest: action }),
    });
    page.node.addAnnot(doc.context.register(link));
}

function drawFigure(page: PDFPage, info: PageInfo, item: FigureItem) {
    const { box } = item;
    const stroke = { thickness: item.width, color: color(item.color), lineCap: LineCapStyle.Round };
    const toUser = (dx: number, dy: number) => {
        const view = inBox(box, dx, dy);
        return pointToPdf(info, view.x, view.y);
    };
    if (item.figure === 'rect' || item.figure === 'ellipse') {
        const { rotate, ...rect } = boxToPdf(info, box);
        const common = { rotate: degrees(rotate), borderColor: color(item.color), borderWidth: item.width };
        if (item.figure === 'rect') page.drawRectangle({ ...rect, ...common });
        else
            page.drawEllipse({
                x: rect.x + rect.width / 2,
                y: rect.y + rect.height / 2,
                xScale: rect.width / 2,
                yScale: rect.height / 2,
                ...common,
            });
        return;
    }
    if (item.figure === 'underline' || item.figure === 'strikeout') {
        const dy = item.figure === 'underline' ? box.height / 2 - item.width : 0;
        page.drawLine({ start: toUser(-box.width / 2, dy), end: toUser(box.width / 2, dy), ...stroke });
        return;
    }
    const sy = item.flip ? 1 : -1;
    const start = toUser(-box.width / 2, (sy * box.height) / 2);
    const end = toUser(box.width / 2, (-sy * box.height) / 2);
    page.drawLine({ start, end, ...stroke });
    if (item.figure === 'arrow') {
        const [a, tip, b] = arrowHead(
            -box.width / 2,
            (sy * box.height) / 2,
            box.width / 2,
            (-sy * box.height) / 2,
            item.width,
        );
        page.drawLine({ start: toUser(...a), end: toUser(...tip), ...stroke });
        page.drawLine({ start: toUser(...b), end: toUser(...tip), ...stroke });
    }
}

const FLAT_SCALE = 2;
const MAX_FLAT_PIXELS = 12_000_000;

/** Edits that hide what is under them: a changed line of text, and a solid box. */
export const hidesContent = (item: EditItem) =>
    (item.kind === 'text' && item.cover !== undefined) || (item.kind === 'shape' && !item.multiply);

/** A redaction always removes what is under it, whether or not Erase the original is on. */
export const isRedaction = (item: EditItem) => item.kind === 'shape' && item.redact === true;

const needsFlattening = (items: EditItem[], erase: boolean) =>
    items.some(isRedaction) || (erase && items.some(hidesContent));

/**
 * The page as a picture with everything that hides content painted in, so what was under it is gone
 * from the picture. `view` is the page as displayed, in points.
 */
async function flattenPage(page: PDFPageProxy, view: PageInfo, turn: number, items: EditItem[]) {
    const scale = Math.min(FLAT_SCALE, Math.sqrt(MAX_FLAT_PIXELS / (view.width * view.height)));
    const viewport = page.getViewport({ scale, rotation: (page.rotate + turn) % 360 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, viewport }).promise;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available in this browser.');
    for (const item of items) {
        if (item.kind === 'text' && item.cover) {
            const { x, y, width, height, fill } = item.cover;
            ctx.fillStyle = fill;
            ctx.fillRect(x * scale, y * scale, width * scale, height * scale);
        } else if (item.kind === 'shape' && !item.multiply) {
            const { x, y, width, height, rotation } = item.box;
            ctx.save();
            ctx.translate((x + width / 2) * scale, (y + height / 2) * scale);
            ctx.rotate((rotation * Math.PI) / 180);
            ctx.fillStyle = item.fill;
            ctx.fillRect((-width / 2) * scale, (-height / 2) * scale, width * scale, height * scale);
            ctx.restore();
        }
    }
    const url = canvas.toDataURL('image/png');
    canvas.width = 0;
    return url;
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
    /** Bytes of the fonts the user added, by id. */
    customFonts: Record<string, ArrayBuffer>,
    /** Turn pages that hide content into pictures, so the hidden content is gone from the file. */
    erase = false,
    /** What the user typed into the form fields, by field name. */
    formValues: Record<string, FormValue> = {},
    /** The part of each page to keep, by page key, in view-space points. */
    crops: Record<number, Crop> = {},
): Promise<Uint8Array> {
    const output = await PDFDocument.load(await sources[0].file.arrayBuffer());
    fillForm(output, formValues);
    // Form fields do not survive being copied into a new file, so they become part of the pages first.
    // Pages that are saved as pictures show the file as it was opened, without what was typed in.
    if (needsFlattening(items, erase) && output.getForm().getFields().length > 0) output.getForm().flatten();
    const original = output.getPages();
    const loaded = new Map<number, Promise<PDFDocument>>();
    const sourceDoc = (source: number) => {
        const doc = loaded.get(source) ?? sources[source].file.arrayBuffer().then((bytes) => PDFDocument.load(bytes));
        loaded.set(source, doc);
        return doc;
    };

    const used = new Set<number>();
    const pages: PDFPage[] = [];
    /** Pages rebuilt as a picture; edits on them are placed like on a blank page. */
    const flat = new Set<number>();
    for (const ref of refs) {
        const own = items.filter((item) => item.pageIndex === ref.key);
        if (!ref.blank && needsFlattening(own, erase)) {
            const view = rotatedInfo(pageInfoOf(sources, ref), rotations[ref.key] ?? 0);
            const source = await sources[ref.source].doc.getPage(ref.index + 1);
            const picture = await output.embedPng(await flattenPage(source, view, rotations[ref.key] ?? 0, own));
            const page = output.addPage([view.width, view.height]);
            page.drawImage(picture, { x: 0, y: 0, width: view.width, height: view.height });
            flat.add(ref.key);
            pages.push(page);
        } else if (ref.blank) {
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

    const fonts = new Map<string, Promise<PDFFont>>();
    const fontFor = (item: TextItem) => {
        const key = isCustom(item.family) ? item.family : standardFont(item);
        let font = fonts.get(key);
        if (!font) {
            if (isCustom(item.family)) {
                output.registerFontkit(fontkit);
                font = output.embedFont(customFonts[item.family.slice(7)], { subset: true });
            } else {
                font = output.embedFont(standardFont(item));
            }
            fonts.set(key, font);
        }
        return font;
    };
    const images = new Map<string, Promise<PDFImage>>();
    const embed = (dataUrl: string) => {
        const image = images.get(dataUrl) ?? output.embedPng(dataUrl);
        images.set(dataUrl, image);
        return image;
    };

    const infoOf = (key: number) => {
        const view = rotatedInfo(pageInfoOf(sources, pageOf.get(key)!.ref), rotations[key] ?? 0);
        return flat.has(key) ? { ...view, transform: [1, 0, 0, -1, 0, view.height] } : view;
    };
    const kept = withoutCoveredItems(items).filter((item) => pageOf.has(item.pageIndex));

    // Covers go first so they never hide anything added on top of them.
    for (const item of kept) {
        if (item.kind !== 'text' || !item.cover || flat.has(item.pageIndex)) continue;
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
            if (isCustom(item.family) || item.text.split('\n').every((line) => canEncode(font, line))) {
                drawText(page, info, font, item);
            } else {
                const { rotate, ...rect } = boxToPdf(info, item.box);
                page.drawImage(await embed(renderTextImage(item)), {
                    ...rect,
                    rotate: degrees(rotate),
                    opacity: item.opacity,
                });
            }
        } else if (item.kind === 'shape') {
            if (flat.has(item.pageIndex) && !item.multiply) continue;
            const { rotate, ...rect } = boxToPdf(info, item.box);
            page.drawRectangle({
                ...rect,
                rotate: degrees(rotate),
                color: color(item.fill),
                blendMode: item.multiply ? BlendMode.Multiply : undefined,
            });
        } else if (item.kind === 'ink') {
            drawInk(page, info, item);
        } else if (item.kind === 'figure') {
            drawFigure(page, info, item);
        } else if (item.kind === 'link') {
            addLink(
                output,
                page,
                info,
                item,
                item.target.type === 'page' ? pageOf.get(item.target.key)?.page : undefined,
            );
        } else if (item.kind === 'note') {
            drawNote(output, page, info, item);
        } else {
            const { rotate, ...rect } = boxToPdf(info, item.box);
            page.drawImage(await embed(item.dataUrl), { ...rect, rotate: degrees(rotate) });
        }
    }

    for (const { key } of refs) {
        const extra = flat.has(key) ? 0 : (rotations[key] ?? 0);
        const page = pageOf.get(key)!.page;
        if (extra) page.setRotation(degrees((page.getRotation().angle + extra) % 360));
    }

    for (const { key } of refs) {
        const crop = crops[key];
        if (!crop) continue;
        const info = infoOf(key);
        const corners = [pointToPdf(info, crop.x, crop.y), pointToPdf(info, crop.x + crop.width, crop.y + crop.height)];
        const [left, right] = [Math.min(...corners.map((c) => c.x)), Math.max(...corners.map((c) => c.x))];
        const [bottom, top] = [Math.min(...corners.map((c) => c.y)), Math.max(...corners.map((c) => c.y))];
        pageOf.get(key)!.page.setCropBox(left, bottom, right - left, top - bottom);
    }

    const untouched = pages.length === original.length && pages.every((page, i) => page === original[i]);
    if (!untouched) {
        for (let i = output.getPageCount() - 1; i >= 0; i--) output.removePage(i);
        for (const page of pages) output.addPage(page);
    }
    if (flat.size === 0) return output.save();
    // Pages that were dropped are still stored in the file until it is written out again, so copy
    // only the pages that are used into a new file.
    const clean = await PDFDocument.create();
    for (const page of await clean.copyPages(output, output.getPageIndices())) clean.addPage(page);
    return clean.save();
}
