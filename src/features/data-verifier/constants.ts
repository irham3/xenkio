import type { MatchStatus, SavedState } from './types';

export const STORAGE_KEY = 'xenkio_data_verifier_v2';

export const LEGACY_STORAGE_KEY = 'xenkio_data_verifier_full_state';

export const ROWS_PER_PAGE = 50;

export const EMPTY_STATE: SavedState = {
    targetText: '',
    sourceInputs: [{ id: 'src-1', name: 'Master Source', content: '' }],
    project: null,
    hasRun: false,
};

export const STATUS_LABELS: Record<MatchStatus, string> = {
    identical: 'Verified',
    partial: 'Partial match',
    mismatch: 'Mismatch',
    missing_in_source: 'Not in reference',
    missing_in_target: 'Not in target',
    duplicate: 'Duplicate key',
};
