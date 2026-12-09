import {
    PDFArray,
    PDFContentStream,
    PDFDict,
    PDFDocument,
    PDFName,
    PDFOperator,
    PDFOperatorNames,
    PDFPage,
    StandardFonts,
    degrees,
    endMarkedContent,
    popGraphicsState,
    pushGraphicsState,
    rgb,
    type PDFFont,
    type PDFImage,
} from 'pdf-lib';
import { pageView, toUserSpace, type PageView, type Placement } from './geometry';

export type FontChoice = 'sans' | 'serif' | 'mono';

const FONTS: Record<FontChoice, [StandardFonts, StandardFonts]> = {
    sans: [StandardFonts.Helvetica, StandardFonts.HelveticaBold],
    serif: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold],
    mono: [StandardFonts.Courier, StandardFonts.CourierBold],
};

export function embedFont(doc: PDFDocument, family: FontChoice, bold: boolean): Promise<PDFFont> {
    return doc.embedFont(FONTS[family][bold ? 1 : 0]);
}

/**
 * The standard PDF fonts cover WinAnsi only: Latin letters with accents and common symbols.
 * Returns the characters of `text` they cannot draw, once each.
 */
export function unsupportedCharacters(text: string): string[] {
    const extra = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
    const missing = new Set<string>();
    for (const character of text) {
        const code = character.codePointAt(0) ?? 0;
        const ok = (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || extra.includes(character);
        if (!ok) missing.add(character);
    }
    return [...missing];
}

/** `text` with each character a standard font cannot draw replaced by `?`, for text the visitor did not type. */
export function drawableText(text: string): string {
    const missing = new Set(unsupportedCharacters(text));
    return missing.size ? Array.from(text, (character) => (missing.has(character) ? '?' : character)).join('') : text;
}

export function hexToRgb(hex: string) {
    const value = /^#?([0-9a-f]{6})$/i.exec(hex.trim())?.[1] ?? '000000';
    const channel = (offset: number) => parseInt(value.slice(offset, offset + 2), 16) / 255;
    return rgb(channel(0), channel(2), channel(4));
}

/**
 * What a mark is, written as a pagination artifact so screen readers, reflow and copied text skip it
 * the way they skip a running header.
 */
export type MarkRole = 'Header' | 'Footer' | 'Watermark';

export interface TextMark {
    kind: 'text';
    role: MarkRole;
    text: string;
    font: PDFFont;
    size: number;
    color: string;
    opacity: number;
    centre: Placement['centre'];
    rotation: number;
}

export interface ImageMark {
    kind: 'image';
    role: MarkRole;
    image: PDFImage;
    width: number;
    height: number;
    opacity: number;
    centre: Placement['centre'];
    rotation: number;
}

export type Mark = TextMark | ImageMark;

/** Size of a line of text, and where its baseline sits below the top of that box. */
export function measureText(font: PDFFont, text: string, size: number) {
    const ascent = font.heightAtSize(size, { descender: false });
    const height = font.heightAtSize(size);
    return { width: font.widthOfTextAtSize(text, size), height, ascent };
}

export function viewOf(page: PDFPage): PageView {
    return pageView(page.getMediaBox(), page.getCropBox(), page.getRotation().angle);
}

export type Layer = 'over' | 'behind';

/** Names the artifact's properties in the page resources, since an operator cannot carry a dictionary. */
function artifactProperties(page: PDFPage, role: MarkRole): PDFName {
    const { Resources } = page.node.normalizedEntries();
    const existing = Resources.lookup(PDFName.of('Properties'));
    const properties = existing instanceof PDFDict ? existing : page.doc.context.obj({});
    if (properties !== existing) Resources.set(PDFName.of('Properties'), properties);
    const name = PDFName.of(`Xk${role}`);
    properties.set(name, page.doc.context.obj({ Type: 'Pagination', Subtype: role }));
    return name;
}

function drawMark(page: PDFPage, view: PageView, mark: Mark) {
    page.pushOperators(
        PDFOperator.of(PDFOperatorNames.BeginMarkedContentSequence, [
            PDFName.of('Artifact'),
            artifactProperties(page, mark.role),
        ]),
    );
    drawContent(page, view, mark);
    page.pushOperators(endMarkedContent());
}

function drawContent(page: PDFPage, view: PageView, mark: Mark) {
    if (mark.kind === 'image') {
        const placement = { centre: mark.centre, width: mark.width, height: mark.height, rotation: mark.rotation };
        const { x, y, rotate } = toUserSpace(view, placement);
        page.drawImage(mark.image, {
            x,
            y,
            width: mark.width,
            height: mark.height,
            rotate: degrees(rotate),
            opacity: mark.opacity,
        });
        return;
    }
    const { width, height, ascent } = measureText(mark.font, mark.text, mark.size);
    const placement = { centre: mark.centre, width, height, rotation: mark.rotation };
    // pdf-lib starts text at the left end of its baseline.
    const { x, y, rotate } = toUserSpace(view, placement, { x: -width / 2, y: -height / 2 + ascent });
    page.drawText(mark.text, {
        x,
        y,
        font: mark.font,
        size: mark.size,
        color: hexToRgb(mark.color),
        opacity: mark.opacity,
        rotate: degrees(rotate),
    });
}

/**
 * Draws marks on one page. "over" first wraps the existing content in q/Q, so a page that
 * leaves its transform changed cannot move the marks. "behind" puts the marks first, so the
 * page's own content paints on top of them.
 */
export function drawMarks(doc: PDFDocument, page: PDFPage, marks: Mark[], layer: Layer = 'over') {
    if (marks.length === 0) return;
    const view = viewOf(page);
    for (const mark of marks) drawMark(page, view, mark);

    // pdf-lib appended one new content stream holding every mark.
    const contents = page.node.Contents();
    if (!(contents instanceof PDFArray) || contents.size() === 0) return;
    const marksRef = contents.get(contents.size() - 1);
    contents.remove(contents.size() - 1);
    if (layer === 'behind') {
        contents.insert(0, marksRef);
        return;
    }
    const stream = (operator: ReturnType<typeof pushGraphicsState>) =>
        doc.context.register(PDFContentStream.of(doc.context.obj({}), [operator]));
    contents.insert(0, stream(pushGraphicsState()));
    contents.push(stream(popGraphicsState()));
    contents.push(marksRef);
}
