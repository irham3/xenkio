import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';
import type { SourceFile } from './lib/export';

/** A PDF opened onto the board. */
export interface OrganizeFile extends SourceFile {
    /** Short label shown on each of its pages: A, B, C... */
    label: string;
    size: number;
    /** Size in points of each page as it appears, after the page's own rotation. */
    pageSizes: { width: number; height: number }[];
    /** Missing when pdf.js cannot draw the file; pages then show a plain placeholder. */
    preview?: { document: PDFDocumentProxy; loadingTask: PDFDocumentLoadingTask };
}
