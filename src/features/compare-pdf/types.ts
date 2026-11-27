import type { PDFPageProxy } from 'pdfjs-dist';

export type CompareViewMode = 'ghost' | 'diff' | 'sidebyside';

export type CompareStatus =
    | 'idle'
    | 'loading-a'
    | 'loading-b'
    | 'ready'
    | 'comparing'
    | 'complete'
    | 'error';

export interface PdfInfo {
    /** Fetched at load time; see loadPdfInfo. */
    pages: PDFPageProxy[];
    numPages: number;
    name: string;
    size: number;
    destroy: () => Promise<void>;
}

export interface RenderedPage {
    imageData: ImageData;
    width: number;
    height: number;
}

export interface PageDiffResult {
    pageNumber: number;
    diffPercentage: number;
    /** Set when the other document has no page with this number. */
    onlyIn: 'a' | 'b' | null;
    diffUrl: string; // Blob URL
}

export interface CompareResult {
    pages: PageDiffResult[];
    totalPages: number;
}
