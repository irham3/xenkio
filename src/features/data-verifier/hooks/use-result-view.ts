import { useState, useMemo } from 'react';
import type { VerificationRow } from '../types';
import { ROWS_PER_PAGE } from '../constants';
import { resultsMatchFilter } from '../lib/results';

export function useResultView(results: VerificationRow[]) {
    const [filter, setFilter] = useState<'all' | 'issues_only'>('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState('verifier');
    const [page, setPage] = useState(1);

    const displayedResults = useMemo(() => {
        return results.filter((r) => resultsMatchFilter(r, searchTerm, filter));
    }, [results, filter, searchTerm]);

    const totalPages = Math.max(1, Math.ceil(displayedResults.length / ROWS_PER_PAGE));
    const currentPage = Math.min(page, totalPages);
    const paginatedResults = displayedResults.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);

    return {
        filter,
        setFilter,
        searchTerm,
        setSearchTerm,
        activeTab,
        setActiveTab,
        setPage,
        displayedResults,
        totalPages,
        currentPage,
        paginatedResults,
    };
}
