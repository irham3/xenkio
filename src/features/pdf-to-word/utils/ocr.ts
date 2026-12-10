import type { PDFPageProxy } from 'pdfjs-dist';
import type { Worker } from 'tesseract.js';
import { getPdfjs } from '@/lib/pdf-worker';
import { whenCachingReady } from '@/lib/service-worker';

/** Shape read by converter.py; each entry is one recognised line of text. */
export interface OCRLine {
    text: string;
    x0: number;
    top: number;
    x1: number;
    bottom: number;
    size: number;
    /** Baseline of the line, in points from the top of the page. */
    base: number;
}

export interface ScanResult {
    /** Pages without any text layer. */
    scannedPages: number;
    /** Recognised lines keyed by zero-based page index. */
    lines: Record<number, OCRLine[]>;
}

const MAX_CANVAS_PIXELS = 16_000_000;

async function hasTextLayer(page: PDFPageProxy): Promise<boolean> {
    const { items } = await page.getTextContent();
    return items.some((item) => 'str' in item && item.str.trim() !== '');
}

export async function recognisePage(page: PDFPageProxy, worker: Worker, rotation = 0): Promise<OCRLine[]> {
    const turn = (page.rotate + rotation) % 360;
    const base = page.getViewport({ scale: 1, rotation: turn });
    const scale = Math.min(2.5, Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height)));
    const viewport = page.getViewport({ scale, rotation: turn });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);

    try {
        await page.render({ canvas, viewport }).promise;
        const { data } = await worker.recognize(canvas, {}, { blocks: true });
        const lines = (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines));
        // Whole lines keep Tesseract's own word spacing (CJK has none) and reading order.
        return lines
            .filter((line) => line.text.trim() !== '')
            .map((line) => ({
                text: line.text.trim(),
                x0: line.bbox.x0 / scale,
                top: line.bbox.y0 / scale,
                x1: line.bbox.x1 / scale,
                bottom: line.bbox.y1 / scale,
                size: Math.min(48, Math.max(6, line.rowAttributes.rowHeight / scale)),
                base: (line.baseline.y0 + line.baseline.y1) / 2 / scale,
            }));
    } finally {
        canvas.width = 0;
        canvas.height = 0;
    }
}

// The Chinese, Japanese and Hindi language data sets options of Tesseract's older recogniser. The small
// LSTM-only core is built without them and logs an error for each, so these three load the full core.
const NEEDS_FULL_CORE = /\b(chi_sim|jpn|hin)\b/;
// The full core would then follow the data's request for a vertical-text add-on that is never downloaded,
// and log errors about it. Recognised text is the same without it.
const NO_SUB_LANGUAGES = 'tessedit_load_sublangs \n';

/**
 * Tesseract's worker and core are served from this site. Its default is a CDN script loaded
 * through a blob worker, which the service worker cannot cache, so OCR would fail offline.
 */
export async function createOcrWorker(
    languages: string,
    logger?: (message: { status: string; progress: number }) => void,
): Promise<Worker> {
    const { createWorker } = await import('tesseract.js');
    const base = `${window.location.origin}/vendor/tesseract`;
    const fullCore = NEEDS_FULL_CORE.test(languages);
    return createWorker(
        languages,
        undefined,
        {
            workerPath: `${base}/worker.min.js`,
            corePath: base,
            workerBlobURL: false,
            legacyCore: fullCore,
            // An explicit `logger: undefined` replaces Tesseract's no-op default, and every progress message then throws.
            ...(logger && { logger }),
        },
        fullCore ? NO_SUB_LANGUAGES : undefined,
    );
}

export const OCR_LANGUAGES = [
    { value: 'ind+eng', label: 'Indonesian + English' },
    { value: 'eng', label: 'English' },
    { value: 'spa+eng', label: 'Spanish' },
    { value: 'fra+eng', label: 'French' },
    { value: 'deu+eng', label: 'German' },
    { value: 'rus+eng', label: 'Russian' },
    { value: 'ara+eng', label: 'Arabic' },
    { value: 'hin+eng', label: 'Hindi' },
    { value: 'chi_sim+eng', label: 'Chinese (Simplified)' },
    { value: 'jpn+eng', label: 'Japanese' },
    { value: 'kor+eng', label: 'Korean' },
];

const warmed = new Set<string>();

/** Downloads the OCR engine and language data ahead of a scan so they are saved for offline use. Rejects on failure. */
export async function warmOcr(languages: string): Promise<void> {
    if (warmed.has(languages)) return;
    warmed.add(languages);
    try {
        await whenCachingReady();
        const worker = await createOcrWorker(languages);
        await worker.terminate();
    } catch (error) {
        warmed.delete(languages);
        throw error;
    }
}

/**
 * Finds pages without a text layer and, when `languages` is set (e.g. "ind+eng"),
 * reads them with Tesseract. Pages that already have text are never OCRed, so
 * nothing is duplicated.
 */
export async function scanPdf(
    data: Uint8Array,
    languages: string | null,
    signal: AbortSignal,
    onProgress: (fraction: number) => void,
): Promise<ScanResult> {
    const pdfjs: typeof import('pdfjs-dist') = await getPdfjs();
    // pdf.js transfers the buffer to its worker, so hand it a copy.
    const loadingTask = pdfjs.getDocument({ data: data.slice() });
    let worker: Worker | null = null;
    const result: ScanResult = { scannedPages: 0, lines: {} };

    try {
        const pdf = await loadingTask.promise;
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
            signal.throwIfAborted();
            const page = await pdf.getPage(pageNumber);
            if (!(await hasTextLayer(page))) {
                result.scannedPages++;
                if (languages) {
                    if (!worker) {
                        worker = await createOcrWorker(languages);
                    }
                    signal.throwIfAborted();
                    result.lines[pageNumber - 1] = await recognisePage(page, worker);
                }
            }
            page.cleanup();
            onProgress(pageNumber / pdf.numPages);
        }
        return result;
    } finally {
        await worker?.terminate();
        await loadingTask.destroy();
    }
}
