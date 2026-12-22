export interface ImageFile {
    id: string;
    file: File;
    name: string;
    size: number;
    preview: string;
    /** Clockwise turn in degrees; it keeps counting past 360 so the preview never spins back. */
    rotation: number;
}

export type PageSizeMode = 'original' | 'standard';
export type StandardPageSize = 'A4' | 'LETTER' | 'LEGAL';
export type Orientation = 'auto' | 'portrait' | 'landscape';
export type MarginSize = 'none' | 'small' | 'large';
export type OutputMode = 'single' | 'multiple';

export interface ConversionOptions {
    pageMode: PageSizeMode;
    standardSize: StandardPageSize;
    orientation: Orientation;
    margin: MarginSize;
    outputMode: OutputMode;
}
