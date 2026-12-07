export interface ImageToBase64Result {
    dataUrl: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    dimensions?: {
        width: number;
        height: number;
    };
}

export type SnippetFormat = 'data-url' | 'raw' | 'html' | 'css';
