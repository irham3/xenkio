import { PDFDocument } from 'pdf-lib';

export interface PdfFile {
    file: File;
    name: string;
    size: number;
    pageCount: number;
    arrayBuffer: ArrayBuffer;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfDocument?: any; // pdf.js document
}

export interface PageDimensions {
    width: number;
    height: number;
}

export type NormalizeMode = 'fit' | 'fill' | 'stretch' | 'center';

export interface NormalizeOptions {
    targetSize: {
        width: number;
        height: number;
    };
    mode: NormalizeMode;
    maintainAspectRatio: boolean;
}
