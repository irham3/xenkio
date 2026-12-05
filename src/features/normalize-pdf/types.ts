export type NormalizeMode = 'fit' | 'fill' | 'stretch' | 'center';
export type PageOrientation = 'portrait' | 'landscape';

export interface PageDimensions {
    width: number;
    height: number;
}

export interface PdfFile {
    file: File;
    name: string;
    size: number;
    pageCount: number;
    pageDimensions: PageDimensions[];
    arrayBuffer: ArrayBuffer;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfDocument?: any; // pdf.js document
}

export interface NormalizeOptions {
    targetSize: PageDimensions;
    mode: NormalizeMode;
}
