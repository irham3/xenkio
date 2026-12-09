export type ImageFormat = 'jpg' | 'png';

export interface ConversionOptions {
    scale: number; // 1 = 72 DPI
    format: ImageFormat;
    quality: number; // 0.1 to 1.0 (for jpg)
    pageRange: string; // e.g. "1-3, 5"; empty means every page
}

export interface ConversionResult {
    /** One image per page; the ZIP is built only when the user asks for it. */
    pages: { name: string; blob: Blob }[];
    zipFileName: string;
    pageCount: number;
    reducedPages: number; // pages rendered below the requested resolution to fit browser canvas limits
}
