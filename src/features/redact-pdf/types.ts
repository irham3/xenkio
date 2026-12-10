import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { Rect } from './lib/geometry';
import type { Verification } from './lib/verify';
import type { Removed } from './worker/redact-core.mjs';

export interface PageInfo {
    /** CropBox as [x0, y0, x1, y1]. */
    view: number[];
    rotate: number;
    /** As shown, in points. */
    width: number;
    height: number;
}

/** pdf.js' own layer settings, with every layer switched on. */
export type LayerConfig = Awaited<ReturnType<PDFDocumentProxy['getOptionalContentConfig']>>;

export interface LoadedPdf {
    name: string;
    bytes: Uint8Array;
    pdf: PDFDocumentProxy;
    pages: PageInfo[];
    /** Shows hidden layers in the preview, because the new file shows them too. */
    layers: LayerConfig;
}

/** An area to redact, in view-space points on one page. */
export interface RedactBox extends Rect {
    id: string;
    /** Zero-based. */
    page: number;
    /** Text the box was made for, when it came from a search. */
    text?: string;
}

/** `remove` cuts the content out of the page; `flatten` also turns that page into a picture. */
export type Method = 'remove' | 'flatten';
export type Quality = '150' | '200' | '300';
export type BoxColor = 'black' | 'white';

export interface ExportResult {
    name: string;
    bytes: Uint8Array;
    inputSize: number;
    /** One-based pages that had boxes. */
    redacted: number[];
    flattened: number[];
    removed: Removed;
    verification: Verification;
    /** Pages that were read with OCR: their text cannot be checked in the result. */
    ocrPages: number[];
}

export type ExportStage = 'engine' | 'redacting' | 'checking';

export type ExportState =
    | { status: 'idle' }
    | { status: 'running'; stage: ExportStage }
    | { status: 'done'; result: ExportResult }
    | { status: 'error'; message: string };
