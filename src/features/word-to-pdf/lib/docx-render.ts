import { markPageFields } from './page-fields';

const A4_RATIO = 297 / 210;

/**
 * The document is rendered in its own frame: app styles cannot leak into it (and
 * html2canvas cannot read the app's oklch colors), scripts cannot run, and the
 * policy blocks any request the document might try to make.
 */
const FRAME_HTML = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; font-src data: blob:; style-src 'unsafe-inline'"></head><body style="margin:0;background:#fff"></body></html>`;

const LAYOUT_CSS = `.docx-wrapper{background:#fff!important;padding:0!important}.docx-wrapper>section.docx{box-shadow:none!important;margin:0!important}:where(section.docx td){padding:0 5.4pt}`;

export interface RenderedDocx {
    frame: HTMLIFrameElement;
    sections: HTMLElement[];
}

async function readDocx(file: File): Promise<ArrayBuffer> {
    const buffer = await file.arrayBuffer();
    const [first, second] = new Uint8Array(buffer, 0, Math.min(2, buffer.byteLength));
    // D0 CF is the old binary Office container, used by .doc and by encrypted .docx.
    if (first === 0xd0 && second === 0xcf) {
        throw new Error(
            'This is an old .doc file or a password-protected document. Save it as an unprotected .docx and try again.',
        );
    }
    // DOCX files are ZIP archives and start with "PK".
    if (first !== 0x50 || second !== 0x4b) {
        throw new Error('This file is not a valid .docx document.');
    }
    return buffer;
}

function createFrame(): Promise<HTMLIFrameElement> {
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-same-origin allow-modals');
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.title = 'Document renderer';
    // Off screen rather than hidden, so the browser still lays it out.
    Object.assign(frame.style, {
        position: 'fixed',
        top: '0',
        left: '-10000px',
        width: '2400px',
        height: '1200px',
        border: '0',
    });
    return new Promise((resolve) => {
        frame.onload = () => resolve(frame);
        frame.srcdoc = FRAME_HTML;
        document.body.appendChild(frame);
    });
}

function addStyle(doc: Document, css: string): HTMLStyleElement {
    const style = doc.createElement('style');
    style.textContent = css;
    doc.head.appendChild(style);
    return style;
}

/** Swaps the saved page numbers in headers and footers for stand-ins the PDF writer fills in per page. */
async function markPageNumbers(buffer: ArrayBuffer): Promise<ArrayBuffer> {
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(buffer);
    for (const part of zip.file(/^word\/(header|footer)\d*\.xml$/)) {
        zip.file(part.name, markPageFields(await part.async('string')));
    }
    return zip.generateAsync({ type: 'arraybuffer' });
}

/** Renders a .docx into a detached frame. The caller must remove the frame. */
export async function renderDocx(file: File, { pageMarks = false } = {}): Promise<RenderedDocx> {
    let buffer = await readDocx(file);
    if (pageMarks) buffer = await markPageNumbers(buffer);
    const { renderAsync } = await import('docx-preview');
    const frame = await createFrame();

    try {
        const doc = frame.contentDocument;
        if (!doc) throw new Error('Could not create the document renderer.');

        await renderAsync(buffer, doc.body, doc.head, {
            className: 'docx',
            ignoreLastRenderedPageBreak: false,
            useBase64URL: true,
            // Alternative chunks are raw HTML embedded in the file.
            renderAltChunks: false,
        });
        addStyle(doc, LAYOUT_CSS);

        await doc.fonts.ready;
        await Promise.all(Array.from(doc.images, (image) => image.decode().catch(() => undefined)));

        const sections = Array.from(doc.querySelectorAll<HTMLElement>('section.docx'));
        if (sections.length === 0) throw new Error('No printable content was found in this document.');

        return { frame, sections };
    } catch (err) {
        frame.remove();
        throw err;
    }
}

export function pageMetrics(section: HTMLElement) {
    const view = section.ownerDocument.defaultView ?? window;
    const style = view.getComputedStyle(section);
    const width = section.offsetWidth;
    return {
        width,
        pageHeight: parseFloat(style.minHeight) || Math.round(width * A4_RATIO),
        paddingTop: parseFloat(style.paddingTop) || 0,
        paddingBottom: parseFloat(style.paddingBottom) || 0,
    };
}

/** Opens the print dialog, where "Save as PDF" keeps the text selectable. */
export function printSections({ frame, sections }: RenderedDocx): void {
    const doc = frame.contentDocument;
    const view = frame.contentWindow;
    if (!doc || !view) throw new Error('Could not open the print view.');

    const rules = sections.map((section, index) => {
        const { width, pageHeight } = pageMetrics(section);
        section.style.setProperty('page', `docx${index}`);
        // One pixel short of the page, so rounding cannot add a blank page.
        section.style.minHeight = `${pageHeight - 1}px`;
        if (index < sections.length - 1) section.style.breakAfter = 'page';
        return `@page docx${index}{size:${width}px ${pageHeight}px;margin:0}`;
    });
    addStyle(
        doc,
        `${rules.join('')}@media print{.docx-wrapper{display:block!important}section.docx{overflow:visible!important;-webkit-box-decoration-break:clone;box-decoration-break:clone;print-color-adjust:exact;-webkit-print-color-adjust:exact}}`,
    );

    view.focus();
    view.print();
}
