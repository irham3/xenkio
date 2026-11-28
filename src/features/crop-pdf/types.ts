import type { PageViewport, PDFDocumentProxy } from 'pdfjs-dist';

export interface PdfFile {
    name: string;
    pageCount: number;
    arrayBuffer: ArrayBuffer;
    pdfDocument: PDFDocumentProxy;
    /** Each page as displayed (CropBox applied, rotated) at scale 1. */
    pageViews: PageViewport[];
    destroy: () => Promise<void>;
}

/** Crop area in displayed page coordinates: points from the top-left corner. */
export interface CropRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface PageDimensions {
    width: number;
    height: number;
}

export type CropMode = 'all' | 'individual';
