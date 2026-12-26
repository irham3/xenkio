import { describeLoadError } from '@/features/merge-pdf/lib/pdf-utils';
import { parsePageRange, selectedPages } from '@/features/pdf-overlay/lib/page-range';
import type { PdfInput } from './pdf';

export function named(input: PdfInput, fallback = 'document.pdf'): { name: string; data: Uint8Array<ArrayBuffer> } {
    const { name, data } = input instanceof Uint8Array ? { name: fallback, data: input } : input;
    return { name, data: new Uint8Array(data) };
}

export const openError = (name: string, cause: unknown): Error =>
    new Error(`Could not open "${name}": ${describeLoadError(cause)}.`, { cause });

/** 0-based indices of the pages a list such as "1-3, 5" names. */
export function chosenPages(pages: string, pageCount: number): number[] {
    const range = parsePageRange(pages);
    if (!range.ok) throw new Error(range.error);
    const chosen = selectedPages(range.runs, pageCount);
    if (chosen.length === 0) throw new Error(`No page matches "${pages}". The PDF has ${pageCount}.`);
    return chosen;
}
