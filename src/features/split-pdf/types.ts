import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';

export interface PdfPreview {
    document: PDFDocumentProxy;
    loadingTask: PDFDocumentLoadingTask;
}

export interface PdfFile {
    id: string;
    file: File;
    name: string;
    size: number;
    pageCount: number;
    preview?: PdfPreview;       // Absent when pdf.js cannot render the file
}

export type SplitMode = 'custom' | 'fixed_size';

// How custom ranges become files: one per range, one in total, or one per page
export type RangeOutput = 'ranges' | 'merged' | 'pages';

export type SplitOptions =
    | { mode: 'custom'; ranges: string; output: RangeOutput; pageOrder: number[] }
    | { mode: 'fixed_size'; limitBytes: number; pageOrder: number[] };

export interface SplitPart {
    label: string;
    bytes: Uint8Array;
}
