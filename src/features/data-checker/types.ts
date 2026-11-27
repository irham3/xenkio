export type RowStatus = 'unchecked' | 'valid' | 'invalid';

export interface DataRow {
    id: string;
    index: number;
    value: string;
    status: RowStatus;
    comment: string;
    timeSpentMs?: number;
    /** Column values when the data was loaded with a header row */
    cells?: string[];
}

export interface DataCheckerState {
    rows: DataRow[];
    headers: string[] | null;
    currentIndex: number;
    /** Previous versions of the rows changed by each action, newest last */
    history: DataRow[][];
}

export interface DataCheckerStats {
    total: number;
    checked: number;
    valid: number;
    invalid: number;
    unchecked: number;
    progress: number;
    totalTimeMs: number;
    averageTimeMs: number;
    estimatedTimeRemainingMs: number;
}
