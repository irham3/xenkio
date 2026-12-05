export type DiffViewMode = 'split' | 'unified';

export type DiffType = 'chars' | 'words' | 'lines';

export interface DiffChange {
    value: string;
    /** Original-side text of an unchanged chunk (it can differ when options ignore something). */
    original?: string;
    added?: boolean;
    removed?: boolean;
}

export interface DiffOptions {
    originalText: string;
    modifiedText: string;
    diffType: DiffType;
    ignoreCase: boolean;
    ignoreWhitespace: boolean;
}

export interface DiffResult {
    changes: DiffChange[];
    /** Unit of the statistics: characters, words or lines. */
    diffType: DiffType;
    stats: DiffStats;
    executionTime: number;
}

export interface DiffStats {
    additions: number;
    deletions: number;
    unchanged: number;
}
