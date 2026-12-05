'use client';

import { useCallback, useMemo, useEffect, useRef } from 'react';
import { parseTable, toSpreadsheetText } from '@/features/data-verifier/lib/table';
import { usePersistentState } from '@/features/data-verifier/lib/storage';
import { exportMatrix, nextIndexAfter, undoLast, updateRows } from '../lib/review';
import { isCheckerState } from '../lib/saved-state';
import type { DataRow, DataCheckerState, DataCheckerStats, RowStatus } from '../types';

function generateId(): string {
    return Math.random().toString(36).substring(2, 11);
}

const EMPTY_STATE: DataCheckerState = {
    rows: [],
    headers: null,
    currentIndex: 0,
    history: [],
};

function toRow(value: string, index: number, cells?: string[]): DataRow {
    return { id: generateId(), index, value, cells, status: 'unchecked', comment: '', timeSpentMs: 0 };
}

export function useDataChecker() {
    const [state, setState] = usePersistentState('xenkio-data-checker-state', EMPTY_STATE, isCheckerState);

    // Timer refs
    const lastTickRef = useRef(0);
    const lastActionTimeRef = useRef(0);

    // Track active time per row
    useEffect(() => {
        lastTickRef.current = Date.now();
        lastActionTimeRef.current = Date.now();

        const handleActivity = () => {
            lastActionTimeRef.current = Date.now();
        };

        window.addEventListener('mousemove', handleActivity);
        window.addEventListener('keydown', handleActivity);
        window.addEventListener('click', handleActivity);

        const interval = setInterval(() => {
            const now = Date.now();
            const elapsed = now - lastTickRef.current;
            lastTickRef.current = now;

            if (elapsed > 5000) return; // Prevent big jumps (e.g. computer sleep)
            if (now - lastActionTimeRef.current > 30000) return; // Stop counting if AFK for 30s

            setState((prev) => {
                const current = prev.rows[prev.currentIndex];
                // If all done, stop counting
                if (!current || !prev.rows.some((r) => r.status === 'unchecked')) return prev;

                const newRows = [...prev.rows];
                newRows[prev.currentIndex] = { ...current, timeSpentMs: (current.timeSpentMs || 0) + elapsed };
                return { ...prev, rows: newRows };
            });
        }, 1000);

        return () => {
            clearInterval(interval);
            window.removeEventListener('mousemove', handleActivity);
            window.removeEventListener('keydown', handleActivity);
            window.removeEventListener('click', handleActivity);
        };
    }, [setState]);

    const stats: DataCheckerStats = useMemo(() => {
        const total = state.rows.length;
        let valid = 0;
        let invalid = 0;
        let unchecked = 0;
        let totalTimeMs = 0;

        for (const r of state.rows) {
            if (r.status === 'valid') valid++;
            else if (r.status === 'invalid') invalid++;
            else unchecked++;
            totalTimeMs += r.timeSpentMs || 0;
        }

        const checked = valid + invalid;
        // Floor, so 100% only ever means every item has been reviewed.
        const progress = total > 0 ? Math.floor((checked / total) * 100) : 0;

        const averageTimeMs = checked > 0 ? totalTimeMs / checked : 0;
        const estimatedTimeRemainingMs = unchecked > 0 ? averageTimeMs * unchecked : 0;

        return {
            total,
            checked,
            valid,
            invalid,
            unchecked,
            progress,
            totalTimeMs,
            averageTimeMs,
            estimatedTimeRemainingMs,
        };
    }, [state.rows]);

    const currentRow = state.rows[state.currentIndex] ?? null;

    /** Returns false when the input holds nothing to review. */
    const loadData = useCallback(
        (input: string, hasHeader: boolean): boolean => {
            let headers: string[] | null = null;
            let rows: DataRow[];
            if (hasHeader) {
                const table = parseTable(input);
                headers = table.headers;
                rows = table.rows.map((record, index) => {
                    const cells = table.headers.map((header) => record[header].trim());
                    return toRow(cells.filter(Boolean).join(' | '), index, cells);
                });
            } else {
                rows = input
                    .split(/\r\n|\r|\n/)
                    .filter((line) => line.trim())
                    .map((line, index) => toRow(line.trim(), index));
            }
            if (rows.length === 0) return false;
            setState({ rows, headers, currentIndex: 0, history: [] });
            return true;
        },
        [setState],
    );

    const markCurrent = useCallback(
        (status: RowStatus, comment: string) => {
            setState((prev) => {
                const next = updateRows(prev, (_, index) => index === prev.currentIndex, { status, comment });
                return { ...next, currentIndex: nextIndexAfter(next.rows, prev.currentIndex) };
            });
        },
        [setState],
    );

    const markCurrentValid = useCallback(() => markCurrent('valid', ''), [markCurrent]);
    const markCurrentInvalid = useCallback((comment: string) => markCurrent('invalid', comment), [markCurrent]);

    const markRemainingAsValid = useCallback(() => {
        setState((prev) => {
            const next = updateRows(prev, (row, index) => index >= prev.currentIndex && row.status === 'unchecked', {
                status: 'valid',
            });
            return { ...next, currentIndex: next.rows.length - 1 };
        });
    }, [setState]);

    const setRowStatus = useCallback(
        (rowId: string, status: RowStatus, comment = '') => {
            setState((prev) => updateRows(prev, (row) => row.id === rowId, { status, comment }));
        },
        [setState],
    );

    const goTo = useCallback(
        (target: (prev: DataCheckerState) => number) => {
            setState((prev) => ({ ...prev, currentIndex: Math.max(0, Math.min(target(prev), prev.rows.length - 1)) }));
        },
        [setState],
    );

    const goToIndex = useCallback((index: number) => goTo(() => index), [goTo]);
    const goToNext = useCallback(() => goTo((prev) => prev.currentIndex + 1), [goTo]);
    const goToPrev = useCallback(() => goTo((prev) => prev.currentIndex - 1), [goTo]);
    const goToNextUnchecked = useCallback(() => {
        goTo((prev) =>
            prev.rows.some((r) => r.status === 'unchecked')
                ? nextIndexAfter(prev.rows, prev.currentIndex)
                : prev.currentIndex,
        );
    }, [goTo]);

    const resetAll = useCallback(() => {
        setState((prev) => ({
            ...updateRows(prev, () => true, { status: 'unchecked', comment: '' }),
            currentIndex: 0,
        }));
    }, [setState]);

    const clearAll = useCallback(() => setState(EMPTY_STATE), [setState]);

    const updateRowValue = useCallback(
        (index: number, value: string, cells?: string[]) => {
            setState((prev) => updateRows(prev, (_, i) => i === index, cells ? { value, cells } : { value }));
        },
        [setState],
    );

    const undo = useCallback(() => setState(undoLast), [setState]);

    const exportAsCSV = useCallback((): string => toSpreadsheetText(exportMatrix(state)), [state]);

    const nextRow = state.rows.find((r, idx) => idx > state.currentIndex && r.status === 'unchecked') ?? null;

    return {
        state,
        stats,
        currentRow,
        nextRow,
        loadData,
        markCurrentValid,
        markCurrentInvalid,
        markRemainingAsValid,
        setRowStatus,
        goToIndex,
        goToNext,
        goToPrev,
        goToNextUnchecked,
        resetAll,
        clearAll,
        updateRowValue,
        undo,
        exportAsCSV,
    };
}
