import type { VerificationRow, MatchType } from '../types';

export const canFix = (r: VerificationRow) => r.targetIndex !== null && r.mismatched.length + r.partial.length > 0;

export const toMatchType = (value: string): MatchType => (value === 'contains' || value === 'fuzzy' ? value : 'exact');

// Filter Logic Helper
export const resultsMatchFilter = (r: VerificationRow, term: string, filterType: string) => {
    if (filterType === 'issues_only' && r.status === 'identical') return false;
    if (!term) return true;
    const lowerTerm = term.toLowerCase();
    return [r.label, ...Object.values(r.data)].some((val) => val.toLowerCase().includes(lowerTerm));
};
