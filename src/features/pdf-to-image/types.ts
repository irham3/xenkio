export type ImageFormat = 'jpg' | 'png';

export interface ConversionOptions {
    scale: number; // 1 = 72 DPI
    format: ImageFormat;
    quality: number; // 0.1 to 1.0 (for jpg)
    pageRange: string; // e.g. "1-3, 5"; empty means every page
}

export interface PagePreview {
    pageNumber: number;
    width: number;
    height: number;
    imageUrl: string; // Blob URL
    blob: Blob;
    fileName: string;
}

export interface ConversionResult {
    images: PagePreview[];
    zipBlob: Blob;
    zipFileName: string;
    reducedPages: number; // pages rendered below the requested resolution to fit browser canvas limits
}

export type ConversionStatus = 'idle' | 'processing' | 'completed' | 'error';
