import type { jsPDF } from 'jspdf';
import { findPageBreaks, type Box } from './paginate';
import { PAGE_MARK, PAGES_MARK } from './page-fields';
import { pageMetrics } from './docx-render';
import { addExtendedFont, readWords, writeWords, type Word } from './text-layer';

const PT_PER_PX = 0.75;

// html2canvas measures text baselines with a probe image in the app's own document, where
// Tailwind's `img { display: block }` pushes all text down. Restore the probe while capturing.
const PROBE_CSS = 'img[src^="data:image/gif;base64,R0lGODlhAQAB"]{display:inline!important}';

/** A rendered section cut into the parts each PDF page is built from, all in pixels from its top. */
interface Layout {
    section: HTMLElement;
    width: number;
    pageHeight: number;
    /** Height of the top margin with its header, repeated on every page. */
    top: number;
    /** Where the bottom margin with its footer starts in the rendered section, and its height. */
    footerStart: number;
    bottom: number;
    /** Where each page's share of the body starts, followed by where the body ends. */
    cuts: number[];
}

/** Line boxes, images and table rows, relative to `origin`. */
function unbreakableBoxes(body: Element, origin: number): Box[] {
    const doc = body.ownerDocument;
    const rects: DOMRect[] = Array.from(body.querySelectorAll('img, svg, tr'), (el) => el.getBoundingClientRect());
    const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const range = doc.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        range.selectNodeContents(node);
        rects.push(...Array.from(range.getClientRects()));
    }
    return rects.map((rect) => ({ top: rect.top - origin, bottom: rect.bottom - origin }));
}

// docx-preview only splits at explicit breaks, so one section can span many pages.
function layOut(section: HTMLElement): Layout {
    const { width, pageHeight, paddingTop, paddingBottom } = pageMetrics(section);
    const origin = section.getBoundingClientRect().top;
    const height = section.offsetHeight;
    const body = section.querySelector(':scope > article') ?? section;
    const bodyRect = body.getBoundingClientRect();
    const footer = section.querySelector(':scope > footer')?.getBoundingClientRect();

    const top = body === section ? paddingTop : bodyRect.top - origin;
    const footerStart = Math.min(height - paddingBottom, footer ? footer.top - origin : height);
    const bottom = height - footerStart;
    const end = body === section ? footerStart : bodyRect.bottom - origin;
    const room = pageHeight - top - bottom;
    const boxes = unbreakableBoxes(body, origin + top);
    const breaks = findPageBreaks(end - top, room, room, boxes);

    return { section, width, pageHeight, top, footerStart, bottom, cuts: [top, ...breaks.map((b) => b + top), end] };
}

function fillPageNumbers(section: HTMLElement, page: number, pages: number) {
    const walker = section.ownerDocument.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    const fields: [Node, string][] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent ?? '';
        if (text.includes(PAGE_MARK) || text.includes(PAGES_MARK)) fields.push([node, text]);
    }
    for (const [node, text] of fields) {
        node.textContent = text.replaceAll(PAGE_MARK, String(page)).replaceAll(PAGES_MARK, String(pages));
    }
    return () => {
        for (const [node, text] of fields) node.textContent = text;
    };
}

/**
 * Turns the rendered sections into PDF pages of the document's own size: a picture of each page, with its
 * text written invisibly on top so it can be selected and searched.
 */
export async function sectionsToPdf(
    sections: HTMLElement[],
    signal: AbortSignal,
    onProgress: (fraction: number) => void,
): Promise<Blob> {
    const [{ jsPDF }, { default: html2canvas }] = await Promise.all([import('jspdf'), import('html2canvas')]);
    const probeStyle = document.createElement('style');
    probeStyle.textContent = PROBE_CSS;
    document.head.appendChild(probeStyle);

    const layouts = sections.map(layOut);
    const total = layouts.reduce((sum, layout) => sum + layout.cuts.length - 1, 0);
    const allWords = sections.map((section) => readWords(section, section.getBoundingClientRect()));
    let pdf: jsPDF | null = null;
    let extended = false;
    let page = 0;

    const addSlice = async (layout: Layout, start: number, height: number, at: number) => {
        if (!pdf || height < 1) return;
        signal.throwIfAborted();
        const canvas = await html2canvas(layout.section, {
            scale: 2,
            y: start,
            height,
            backgroundColor: '#ffffff',
            logging: false,
        });
        pdf.addImage(canvas, 'JPEG', 0, at * PT_PER_PX, layout.width * PT_PER_PX, height * PT_PER_PX);
        canvas.width = 0;
        canvas.height = 0;
    };

    try {
        for (const layout of layouts) {
            const { section, width, pageHeight, top, footerStart, bottom, cuts } = layout;
            for (let slice = 0; slice < cuts.length - 1; slice++) {
                page += 1;
                const [start, end] = [cuts[slice], cuts[slice + 1]];
                const format = [width * PT_PER_PX, pageHeight * PT_PER_PX];
                const orientation = width > pageHeight ? 'landscape' : 'portrait';
                if (pdf) {
                    pdf.addPage(format, orientation);
                } else {
                    pdf = new jsPDF({ unit: 'pt', format, orientation, compress: true });
                    extended = await addExtendedFont(pdf, allWords.flat());
                }

                const restore = fillPageNumbers(section, page, total);
                try {
                    const words: Word[] = readWords(section, section.getBoundingClientRect());
                    await addSlice(layout, 0, top, 0);
                    await addSlice(layout, start, end - start, top);
                    await addSlice(layout, footerStart, bottom, pageHeight - bottom);

                    const within = (from: number, to: number) =>
                        words.filter((word) => {
                            const middle = word.top + word.height / 2;
                            return middle >= from && middle < to;
                        });
                    writeWords(pdf, within(0, top), PT_PER_PX, 0, extended);
                    writeWords(pdf, within(start, end), PT_PER_PX, top - start, extended);
                    writeWords(
                        pdf,
                        within(footerStart, Infinity),
                        PT_PER_PX,
                        pageHeight - bottom - footerStart,
                        extended,
                    );
                } finally {
                    restore();
                }
                onProgress(page / total);
            }
        }
    } finally {
        probeStyle.remove();
    }

    if (!pdf) throw new Error('No printable content was found in this document.');
    return pdf.output('blob');
}
