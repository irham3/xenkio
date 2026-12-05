export type MorseMode = 'encode' | 'decode';

export interface MorseOptions {
    mode: MorseMode;
    input: string;
}

export interface MorseResult {
    output: string;
    /** Parts of the input that could not be converted. */
    warning?: string;
    error?: string;
}
