export interface ImageToBase64Options {
    image?: File;
    includeMimeType: boolean;
}

export interface ImageToBase64Result {
    /** Raw base64 text, kept as a Blob so large files stay out of the JavaScript heap. */
    base64: Blob;
    /** Data URL header, `data:<mime>;base64,`. */
    dataUrlPrefix: string;
    previewUrl: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    dimensions?: {
        width: number;
        height: number;
    };
}
