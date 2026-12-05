export type MatchStatus =
    'identical' | 'partial' | 'mismatch' | 'missing_in_target' | 'missing_in_source' | 'duplicate';

export type MatchType = 'exact' | 'contains' | 'fuzzy';

export type DataSource = {
    id: string;
    name: string;
    headers: string[];
    rows: Record<string, string>[];
    sourceKey: string;
    targetKey: string;
};

export type ColumnMapping = {
    sourceId: string;
    sourceColumn: string;
    targetColumn: string;
    matchType: MatchType;
};

export type AuditEntry = {
    targetIndex: number;
    timestamp: number;
    column: string;
    oldValue: string;
    newValue: string;
};

export type CompareOptions = {
    caseSensitive: boolean;
    ignoreWhitespace: boolean;
};

export type Project = CompareOptions & {
    targetHeaders: string[];
    targetRows: Record<string, string>[];
    sources: DataSource[];
    columnMappings: ColumnMapping[];
    checkDuplicates: boolean;
    duplicateKey: string;
    auditLog: AuditEntry[];
};

export type VerificationRow = {
    id: string;
    /** Null for records that exist only in a reference source */
    targetIndex: number | null;
    data: Record<string, string>;
    label: string;
    status: MatchStatus;
    /** Indexes into Project.columnMappings */
    mismatched: number[];
    partial: number[];
    /** One entry per column mapping; null when the source has no record for this row */
    sourceValues: (string | null)[];
    missingFrom: string[];
    isDuplicate: boolean;
    /** The key appears more than once in a source, so the matched record is a guess */
    ambiguous: boolean;
};

export type SourceInput = { id: string; name: string; content: string };

export type SavedState = {
    targetText: string;
    sourceInputs: SourceInput[];
    project: Project | null;
    hasRun: boolean;
};
