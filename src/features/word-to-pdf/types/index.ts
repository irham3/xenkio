
export interface WordFile {
    file: File;
    name: string;
    size: number;
}

export type ConversionStatus = 'idle' | 'processing' | 'completed' | 'error';
