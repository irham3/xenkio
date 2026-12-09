import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { Rect } from './lib/geometry';
import type { RedactOutcome } from './lib/rasterize';
import type { Verification } from './lib/verify';

export interface PageInfo {
    /** CropBox as [x0, y0, x1, y1]. */
    view: number[];
    rotate: number;
    /** As shown, in points. */
    width: number;
    height: number;
}

export interface LoadedPdf {
    name: string;
    bytes: Uint8Array;
    pdf: PDFDocumentProxy;
    pages: PageInfo[];
}

/** An area to redact, in view-space points on one page. */
export interface RedactBox extends Rect {
    id: string;
    /** Zero-based. */
    page: number;
    /** Text the box was made for, when it came from a search. */
    text?: string;
}

export type Quality = '150' | '200' | '300';
export type BoxColor = 'black' | 'white';

export interface ExportResult extends RedactOutcome {
    name: string;
    verification: Verification;
    /** Pages that were read with OCR: their text cannot be checked in the result. */
    ocrPages: number[];
}

export type ExportState =
    | { status: 'idle' }
    | { status: 'running'; done: number; total: number }
    | { status: 'done'; result: ExportResult }
    | { status: 'error'; message: string };
