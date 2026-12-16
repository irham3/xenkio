import type { PDFPageProxy } from 'pdfjs-dist';
import { apply, boundsOf, viewTransform } from './geometry';
import { buildLines, type Measure, type TextLine } from './text-index';

/** Character widths as the browser would draw them, closer to a PDF's than equal widths. */
export function canvasMeasure(): Measure {
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return (text) => text.length;
    return (text, family = 'sans-serif') => {
        context.font = `100px ${family}`;
        return context.measureText(text).width;
    };
}

/** The searchable lines of a page, in view-space points. */
export async function readPageLines(page: PDFPageProxy, measure: Measure): Promise<TextLine[]> {
    const content = await page.getTextContent();
    const items = content.items.flatMap((item) =>
        'str' in item ? [{ ...item, fontFamily: content.styles[item.fontName]?.fontFamily }] : [],
    );
    const transform = viewTransform(page.view, page.rotate);
    const lines = buildLines(items, transform, measure);
    // Comments and form fields are drawn on the page, so their text is searchable too.
    for (const note of await page.getAnnotations()) {
        const text = String(note.contentsObj?.str || note.fieldValue || '').trim();
        if (!text || !['FreeText', 'Widget'].includes(note.subtype)) continue;
        const [x0, y0, x1, y1] = note.rect;
        const rect = boundsOf([apply(transform, x0, y0), apply(transform, x1, y1)]);
        lines.push({ text, rects: Array.from(text, () => rect) });
    }
    return lines;
}
