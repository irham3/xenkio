import type { Worker } from 'tesseract.js';
import { createOcrWorker } from '@/features/pdf-to-word/utils/ocr';
import { union } from '@/features/redact-pdf/lib/geometry';
import type { Box, Rect } from '../types';
import { findSecrets } from './secrets';

export interface Word {
    text: string;
    rect: Rect;
}

const MAX_OCR_PIXELS = 16_000_000;

/**
 * Boxes for every secret in the recognised lines. A match covers whole words, plus a margin,
 * because positions inside a word are guesses and a visible first letter is a leak.
 */
export function boxesFromLines(lines: Word[][]): Box[] {
    const boxes: Box[] = [];
    for (const words of lines) {
        let text = '';
        const spans = words.map((word) => {
            if (text) text += ' ';
            const start = text.length;
            text += word.text;
            return { start, end: text.length, rect: word.rect };
        });
        for (const match of findSecrets(text)) {
            const rect = spans
                .filter((span) => span.start < match.end && span.end > match.start)
                .map((span) => span.rect)
                .reduce(union);
            const margin = Math.max(2, rect.height * 0.25);
            boxes.push({
                id: `found-${boxes.length}`,
                rect: {
                    x: rect.x - margin,
                    y: rect.y - margin,
                    width: rect.width + 2 * margin,
                    height: rect.height + 2 * margin,
                },
                found: { kind: match.kind, text: match.text },
                on: false,
            });
        }
    }
    return boxes;
}

/** A larger, dark-on-light copy of the screenshot: small and light-on-dark text is read far better. */
function prepare(source: HTMLCanvasElement) {
    const scale = Math.min(2, Math.sqrt(MAX_OCR_PIXELS / (source.width * source.height)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(source.width * scale);
    canvas.height = Math.round(source.height * scale);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Canvas is not available in this browser.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);

    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let sum = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4 * 97) {
        sum += data[i] * 0.3 + data[i + 1] * 0.6 + data[i + 2] * 0.1;
        count++;
    }
    if (sum / count < 110) {
        context.globalCompositeOperation = 'difference';
        context.fillRect(0, 0, canvas.width, canvas.height);
    }
    return { canvas, scale };
}

async function recognise(worker: Worker, source: HTMLCanvasElement): Promise<Box[]> {
    const { canvas, scale } = prepare(source);
    const { data } = await worker.recognize(canvas, {}, { blocks: true });
    canvas.width = 0;
    const lines = (data.blocks ?? [])
        .flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines))
        .map((line) =>
            line.words.map(({ text, bbox }) => ({
                text,
                rect: {
                    x: bbox.x0 / scale,
                    y: bbox.y0 / scale,
                    width: (bbox.x1 - bbox.x0) / scale,
                    height: (bbox.y1 - bbox.y0) / scale,
                },
            })),
        );
    return boxesFromLines(lines);
}

/** Reads the screenshot on this device and returns what looks private. Aborting stops the OCR worker. */
export async function detectSecrets(
    source: HTMLCanvasElement,
    signal: AbortSignal,
    onProgress: (fraction: number) => void,
): Promise<Box[]> {
    const run = async () => {
        const worker = await createOcrWorker('eng', ({ status, progress }) => {
            if (status === 'recognizing text') onProgress(progress);
        });
        const stop = () => void worker.terminate();
        try {
            // The worker may have started after the abort, so look before listening.
            signal.throwIfAborted();
            signal.addEventListener('abort', stop, { once: true });
            return await recognise(worker, source);
        } finally {
            signal.removeEventListener('abort', stop);
            stop();
        }
    };
    // A terminated worker never settles its job, so the abort has to end the wait itself.
    const aborted = new Promise<never>((_, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    });
    return Promise.race([run(), aborted]);
}
