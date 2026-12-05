export type EntityMode = 'encode' | 'decode';

export interface HtmlEntityOptions {
    input: string;
    mode: EntityMode;
    encodeNonAscii: boolean;
}

export interface HtmlEntityStats {
    originalChars: number;
    resultChars: number;
    entitiesCount: number;
    sizeDiff: number;
}
