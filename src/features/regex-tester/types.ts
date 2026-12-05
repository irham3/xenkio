export interface RegexOptions {
    pattern: string;
    testText: string;
    flags: RegexFlags;
    /** Replacement string to preview, or null when replacing is switched off. */
    replacement: string | null;
}

export interface RegexFlags {
    global: boolean;
    caseInsensitive: boolean;
    multiline: boolean;
    dotAll: boolean;
    unicode: boolean;
    sticky: boolean;
}

export interface RegexCapture {
    /** Group number or name. */
    label: string;
    /** Undefined when the group did not take part in the match. */
    value: string | undefined;
}

export interface RegexMatch {
    match: string;
    index: number;
    captures: RegexCapture[];
    length: number;
}

export interface RegexResult {
    isValid: boolean;
    matches: RegexMatch[];
    matchCount: number;
    /** More matches exist beyond the listed limit. */
    truncated: boolean;
    replaced: string | null;
    executionTime: number;
    error?: string;
}
