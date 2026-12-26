import { join } from 'node:path';
import type { PDFPageProxy } from 'pdfjs-dist';
import type { PageText, TextItem } from '@/features/pdf-to-excel/lib/tables';
import { chosenPages } from '../input';

type Pdfjs = typeof import('pdfjs-dist');

/**
 * pdf.js looks for a canvas package when it loads, and builds one matrix. Text needs neither, so it gets an
 * empty stand-in and its warnings about the missing package are dropped.
 */
async function loadPdfjs(): Promise<Pdfjs> {
    const { warn } = console;
    const missing = ['DOMMatrix', 'ImageData', 'Path2D'].filter((name) => !(name in globalThis));
    for (const name of missing) Reflect.set(globalThis, name, class {});
    console.warn = () => {};
    try {
        // The worker registers itself, and pdf.js then runs it in this thread.
        await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
        return await import('pdfjs-dist/legacy/build/pdf.mjs');
    } finally {
        console.warn = warn;
        for (const name of missing) Reflect.deleteProperty(globalThis, name);
    }
}

/** The largest page the PDF format allows, in points. */
const MAX_SIDE = 14_400;

let pdfjs: Promise<Pdfjs> | undefined;

/** pdf.js only names a font, such as "ABCDEF+Times-Bold", once the page's drawing steps are read. */
async function boldFonts(page: PDFPageProxy, names: Set<string>): Promise<Set<string>> {
    if (names.size === 0) return names;
    await page.getOperatorList();
    return new Set(
        [...names].filter((name) => {
            const font: { name?: string } = page.commonObjs.has(name) ? page.commonObjs.get(name) : {};
            return /bold|black|heavy/i.test(font.name ?? '');
        }),
    );
}

/** The upright text of a page, placed as the page is shown. */
async function readPage(page: PDFPageProxy, number: number, { Util }: Pdfjs): Promise<PageText> {
    const { width, height, transform } = page.getViewport({ scale: 1 });
    // Text is laid out by these sizes, so an impossible one would never finish.
    if (!(width <= MAX_SIDE && height <= MAX_SIDE)) throw new Error(`Page ${number} has an impossible size.`);
    const { items } = await page.getTextContent();
    const names = items.flatMap((item) => ('str' in item && item.str.trim() ? [item.fontName] : []));
    const bold = await boldFonts(page, new Set(names));
    const pieces: TextItem[] = [];
    for (const item of items) {
        if (!('str' in item) || item.str.trim() === '') continue;
        const [a, b, c, d, x, y] = Util.transform(transform, item.transform);
        if (Math.abs(b) > 0.01 * Math.abs(a) || a < 0) continue;
        // Nobody sees text outside the page, and its position can be any number.
        const isOnPage = x >= 0 && x <= width && y >= 0 && y <= height;
        if (!isOnPage) continue;
        pieces.push({
            text: item.str,
            x,
            y,
            width: Math.min(item.width, width - x),
            height: Math.min(Math.hypot(c, d), height),
            bold: bold.has(item.fontName),
        });
    }
    return { number, width, height, items: pieces };
}

function describe(error: unknown): string {
    if (error instanceof Error && error.name === 'PasswordException') return 'it needs a password';
    return 'damaged or not a PDF';
}

export async function readPdfPages(
    name: string,
    data: Uint8Array,
    pages: string,
): Promise<{ pages: PageText[]; pageCount: number }> {
    pdfjs ??= loadPdfjs();
    const library = await pdfjs;
    const task = library.getDocument({
        // pdf.js takes the bytes away from the caller.
        data: data.slice(),
        cMapUrl: join(import.meta.dirname, 'cmaps/'),
        disableFontFace: true,
        verbosity: library.VerbosityLevel.ERRORS,
    });
    try {
        const document = await task.promise.catch((error: unknown) => {
            throw new Error(`Could not open "${name}": ${describe(error)}.`, { cause: error });
        });
        const found: PageText[] = [];
        for (const index of chosenPages(pages, document.numPages)) {
            library.PagesMapper.instance.pagesNumber = document.numPages;
            const page = await document.getPage(index + 1);
            found.push(await readPage(page, index + 1, library));
            page.cleanup();
        }
        return { pages: found, pageCount: document.numPages };
    } finally {
        await task.destroy();
    }
}
