import type { PDFPageProxy } from 'pdfjs-dist';
import { createOcrWorker, recognisePage } from '@/features/pdf-to-word/utils/ocr';
import type { TextRun } from '../types';
import { runArea } from './runs';
import { measureText } from './text';

/** Tesseract's row height is about this share of the font size. */
const ROW_TO_FONT = 0.94;

type StandardFamily = 'sans' | 'serif' | 'mono';
const FAMILIES: StandardFamily[] = ['sans', 'serif', 'mono'];

/**
 * Tesseract does not report the typeface, so pick the built-in family whose width for the same
 * text and size comes closest to the width the line takes on the page.
 */
export function closestFamily(
    text: string,
    size: number,
    width: number,
    measure: (text: string, size: number, family: StandardFamily) => number,
): StandardFamily {
    let best: StandardFamily = 'sans';
    let bestGap = Infinity;
    for (const family of FAMILIES) {
        const gap = Math.abs(measure(text, size, family) - width);
        if (gap < bestGap) {
            best = family;
            bestGap = gap;
        }
    }
    return best;
}

const measureWidth = (text: string, size: number, family: StandardFamily) =>
    measureText(text, size, { family, bold: false, italic: false }).width;

/**
 * Reads the page as a picture and returns the lines it finds, skipping any that sit on text
 * the PDF already has. The language data is fetched the first time a language is used.
 */
export async function extractImageRuns(
    page: PDFPageProxy,
    pageIndex: number,
    languages: string,
    existing: TextRun[],
    rotation: number,
): Promise<TextRun[]> {
    const worker = await createOcrWorker(languages);
    try {
        const lines = await recognisePage(page, worker, rotation);
        const known = existing.map(runArea);
        return lines
            .filter((line) => {
                const cx = (line.x0 + line.x1) / 2;
                const cy = (line.top + line.bottom) / 2;
                return !known.some((a) => cx >= a.x && cx <= a.x + a.width && cy >= a.y && cy <= a.y + a.height);
            })
            .map((line, i) => {
                const width = line.x1 - line.x0;
                const size = Math.max(6, line.size / ROW_TO_FONT);
                return {
                    id: `${pageIndex}:ocr${existing.length + i}`,
                    text: line.text,
                    x: line.x0,
                    baseline: line.base,
                    width,
                    size,
                    family: closestFamily(line.text, size, width, measureWidth),
                    bold: false,
                    italic: false,
                    area: {
                        x: line.x0 - 1,
                        y: line.top - 1,
                        width: width + 2,
                        height: line.bottom - line.top + 2,
                    },
                };
            });
    } finally {
        await worker.terminate();
    }
}
