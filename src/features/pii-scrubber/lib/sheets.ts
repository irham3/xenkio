import type { Worker as OcrWorker } from 'tesseract.js';
import { createOcrWorker } from '@/features/pdf-to-word/utils/ocr';
import { viewSize } from '@/features/redact-pdf/lib/geometry';
import { lacksText, readWords } from '@/features/redact-pdf/lib/ocr';
import { canvasMeasure, readPageLines } from '@/features/redact-pdf/lib/page-lines';
import { linesFromWords, type OcrWord, type TextLine } from '@/features/redact-pdf/lib/text-index';
import { getPdfjs, getPdfPage } from '@/lib/pdf-worker';

const MAX_CANVAS_PIXELS = 16_000_000;

/** One page of a PDF, or a picture, with its text and where each character sits. */
export interface Sheet {
    width: number;
    height: number;
    lines: TextLine[];
    /** Canvas pixels per unit for the exported file. */
    exportScale: number;
    draw: (canvas: HTMLCanvasElement, scale: number) => Promise<void>;
}

export interface Opened {
    isPdf: boolean;
    sheets: Sheet[];
    close: () => void;
}

export interface ReadOptions {
    languages: string;
    /** Also read pictures on pages that already have text. */
    ocrEveryPage: boolean;
    signal: AbortSignal;
    onProgress: (done: number, total: number) => void;
}

const fitScale = (width: number, height: number, most: number) =>
    Math.min(most, Math.sqrt(MAX_CANVAS_PIXELS / (width * height)));

async function imageWords(canvas: HTMLCanvasElement, worker: OcrWorker): Promise<OcrWord[][]> {
    const { data } = await worker.recognize(canvas, {}, { blocks: true });
    const lines = (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines));
    return lines.map((line) =>
        line.words.map((word) => ({
            text: word.text.trim(),
            rect: {
                x: word.bbox.x0,
                y: word.bbox.y0,
                width: word.bbox.x1 - word.bbox.x0,
                height: word.bbox.y1 - word.bbox.y0,
            },
        })),
    );
}

async function openImage(file: File, { languages, signal, onProgress }: ReadOptions): Promise<Opened> {
    const bitmap = await createImageBitmap(file);
    const shrink = fitScale(bitmap.width, bitmap.height, 1);
    const width = Math.floor(bitmap.width * shrink);
    const height = Math.floor(bitmap.height * shrink);
    const sheet: Sheet = {
        width,
        height,
        lines: [],
        exportScale: 1,
        draw: async (canvas, scale) => {
            canvas.width = Math.round(width * scale);
            canvas.height = Math.round(height * scale);
            canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        },
    };
    onProgress(0, 1);
    const worker = await createOcrWorker(languages);
    try {
        signal.throwIfAborted();
        const canvas = document.createElement('canvas');
        await sheet.draw(canvas, 1);
        sheet.lines = linesFromWords(await imageWords(canvas, worker));
    } finally {
        await worker.terminate();
    }
    return { isPdf: false, sheets: [sheet], close: () => bitmap.close() };
}

async function openPdf(file: File, { languages, ocrEveryPage, signal, onProgress }: ReadOptions): Promise<Opened> {
    const { getDocument } = await getPdfjs();
    const task = getDocument({ data: await file.arrayBuffer() });
    const measure = canvasMeasure();
    let worker: OcrWorker | null = null;
    try {
        const document = await task.promise;
        const sheets: Sheet[] = [];
        for (let number = 1; number <= document.numPages; number++) {
            signal.throwIfAborted();
            onProgress(number - 1, document.numPages);
            const page = await getPdfPage(document, number);
            const size = viewSize(page.view, page.rotate);
            const lines = await readPageLines(page, measure);
            if (ocrEveryPage || (await lacksText(page))) {
                worker ??= await createOcrWorker(languages);
                lines.push(...linesFromWords(await readWords(page, worker)));
            }
            sheets.push({
                ...size,
                lines,
                exportScale: fitScale(size.width, size.height, 2.5),
                draw: async (canvas, scale) => {
                    const current = await getPdfPage(document, number);
                    // The viewport includes /UserUnit, the line positions do not.
                    const viewport = current.getViewport({ scale: scale / current.userUnit });
                    canvas.width = Math.ceil(viewport.width);
                    canvas.height = Math.ceil(viewport.height);
                    await current.render({ canvas, viewport }).promise;
                },
            });
        }
        return { isPdf: true, sheets, close: () => void task.destroy() };
    } catch (error) {
        await task.destroy();
        throw error;
    } finally {
        await worker?.terminate();
    }
}

export const openFile = (file: File, options: ReadOptions): Promise<Opened> =>
    file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? openPdf(file, options) : openImage(file, options);
