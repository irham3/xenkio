export type IndentType = 'SPACE' | 'TAB';
export type IndentSize = 2 | 4 | 8;

export interface JsonFormatterOptions {
    json: string;
    indentType: IndentType;
    indentSize: IndentSize;
    sortKeys: boolean;
}

export interface JsonFormatterResult {
    formatted: string;
    isValid: boolean;
    error?: string;
}

export interface JsonFormatterStats {
    originalSize: number;
    formattedSize: number;
}

export type JsonView = 'format' | 'minify' | 'graph' | 'typescript';
