import { useEffect, useMemo, useCallback } from 'react';
import { toast } from 'sonner';
import { saveAs } from 'file-saver';
import type { VerificationRow, ColumnMapping, DataSource, Project, SourceInput } from '../types';
import { compareData, applyFixes, undoChange, guessKeys, guessMappings } from '../lib/data-utils';
import { parseTable, toSpreadsheetText } from '../lib/table';
import { usePersistentState } from '../lib/storage';
import { isSavedState, projectFromLegacy } from '../lib/saved-state';
import { STORAGE_KEY, EMPTY_STATE, LEGACY_STORAGE_KEY, STATUS_LABELS } from '../constants';
import { canFix } from '../lib/results';
import { useResultView } from './use-result-view';

export function useDataVerifier() {
    const [saved, setSaved] = usePersistentState(STORAGE_KEY, EMPTY_STATE, isSavedState);
    const { targetText, sourceInputs, project, hasRun } = saved;

    // Carry over work saved by the previous version, then free its storage.
    useEffect(() => {
        const timer = setTimeout(() => {
            try {
                const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
                if (raw === null) return;
                localStorage.removeItem(LEGACY_STORAGE_KEY);
                const legacy = projectFromLegacy(JSON.parse(raw));
                if (legacy) setSaved((prev) => (prev.project ? prev : { ...prev, project: legacy, hasRun: false }));
            } catch {
                // blocked storage or an unreadable old save
            }
        }, 0);
        return () => clearTimeout(timer);
    }, [setSaved]);

    const results = useMemo(() => (project && hasRun ? compareData(project) : []), [project, hasRun]);
    const view = useResultView(results);
    const { displayedResults, setPage } = view;

    const setProject = useCallback(
        (update: (current: Project) => Project) => {
            setSaved((prev) => (prev.project ? { ...prev, project: update(prev.project) } : prev));
        },
        [setSaved],
    );

    const setSourceInput = (id: string, changes: Partial<SourceInput>) => {
        setSaved((prev) => ({
            ...prev,
            sourceInputs: prev.sourceInputs.map((s) => (s.id === id ? { ...s, ...changes } : s)),
        }));
    };

    const addSourceInput = () => {
        setSaved((prev) => ({
            ...prev,
            sourceInputs: [
                ...prev.sourceInputs,
                { id: `src-${Date.now()}`, name: `Source ${prev.sourceInputs.length + 1}`, content: '' },
            ],
        }));
    };

    const removeSourceInput = (id: string) => {
        setSaved((prev) => ({ ...prev, sourceInputs: prev.sourceInputs.filter((s) => s.id !== id) }));
    };

    const handleInitialize = () => {
        const target = parseTable(targetText);
        if (target.rows.length === 0) return toast.error('Target needs a header row and at least one data row.');

        const sources: DataSource[] = [];
        let raggedRows = target.raggedRows;
        for (const input of sourceInputs) {
            if (!input.content.trim()) continue;
            const table = parseTable(input.content);
            if (table.rows.length === 0)
                return toast.error(`${input.name}: add a header row and at least one data row.`);
            raggedRows += table.raggedRows;
            sources.push({
                id: input.id,
                name: input.name.trim() || 'Source',
                headers: table.headers,
                rows: table.rows,
                ...guessKeys(target.headers, table.headers),
            });
        }
        if (sources.length === 0) return toast.error('Please provide at least one source.');
        if (raggedRows > 0)
            toast.warning(`${raggedRows} rows have more or fewer cells than their header. Check the column alignment.`);

        const next: Project = {
            targetHeaders: target.headers,
            targetRows: target.rows,
            sources,
            columnMappings: guessMappings({ targetHeaders: target.headers, sources }),
            checkDuplicates: true,
            duplicateKey: sources[0].targetKey,
            caseSensitive: false,
            ignoreWhitespace: true,
            auditLog: [],
        };
        setSaved((prev) => ({ ...prev, project: next, hasRun: false }));
    };

    const runCompare = () => {
        if (!project) return;
        setSaved((prev) => ({ ...prev, hasRun: true }));
        setPage(1);
        toast.success(
            project.columnMappings.length === 0
                ? 'Checked which records exist. Add column pairs to compare values.'
                : `Verification complete for ${project.targetRows.length} rows.`,
        );
    };

    const addMapping = () => {
        setProject((prev) => ({
            ...prev,
            columnMappings: [
                ...prev.columnMappings,
                {
                    sourceId: prev.sources[0].id,
                    sourceColumn: prev.sources[0].headers[0],
                    targetColumn: prev.targetHeaders[0],
                    matchType: 'exact',
                },
            ],
        }));
    };

    const updateMapping = (index: number, changes: Partial<ColumnMapping>) => {
        setProject((prev) => ({
            ...prev,
            columnMappings: prev.columnMappings.map((m, i) => (i === index ? { ...m, ...changes } : m)),
        }));
    };

    const updateSource = (id: string, changes: Partial<DataSource>) => {
        setProject((prev) => ({ ...prev, sources: prev.sources.map((s) => (s.id === id ? { ...s, ...changes } : s)) }));
    };

    const removeMapping = (index: number) => {
        setProject((prev) => ({ ...prev, columnMappings: prev.columnMappings.filter((_, i) => i !== index) }));
    };

    const handleFixRow = (row: VerificationRow) => {
        setProject((prev) => applyFixes(prev, [row], Date.now()));
    };

    const handleSyncAll = useCallback(() => {
        const issues = displayedResults.filter(canFix);
        const safe = issues.filter((r) => !r.ambiguous);
        const skipped = issues.length - safe.length;
        if (safe.length > 0) setProject((prev) => applyFixes(prev, safe, Date.now()));
        if (safe.length > 0) toast.success(`Updated ${safe.length} rows from the reference data.`);
        else toast.info('No filtered rows can be fixed automatically.');
        if (skipped > 0)
            toast.warning(`${skipped} rows with duplicate reference keys were skipped. Review them one by one.`);
    }, [displayedResults, setProject]);

    const handleUndo = (logIndex: number) => {
        setProject((prev) => undoChange(prev, logIndex));
        toast.success('Action undone');
    };

    const exportMatrix = () => {
        if (!project) return [];
        return [project.targetHeaders, ...project.targetRows.map((r) => project.targetHeaders.map((h) => r[h] ?? ''))];
    };

    const downloadCsv = (matrix: string[][], filename: string) => {
        saveAs(new Blob(['﻿', toSpreadsheetText(matrix)], { type: 'text/csv;charset=utf-8;' }), filename);
    };

    const handleExportReport = () => {
        if (!project) return;
        const header = ['Verification Status', 'Record Key', 'Differences', ...project.targetHeaders];
        const body = results.map((r) => {
            const differences = [...r.mismatched, ...r.partial].map(
                (i) => `${project.columnMappings[i].targetColumn}: reference is "${r.sourceValues[i] ?? ''}"`,
            );
            if (r.missingFrom.length > 0) differences.push(`Not in ${r.missingFrom.join(', ')}`);
            if (r.isDuplicate) differences.push('Duplicate key in target');
            if (r.ambiguous) differences.push('Duplicate key in reference');
            return [
                STATUS_LABELS[r.status],
                r.label,
                differences.join('; '),
                ...project.targetHeaders.map((h) => r.data[h] ?? ''),
            ];
        });
        downloadCsv([header, ...body], 'verification_report.csv');
    };

    const handleCopyTSV = async () => {
        try {
            await navigator.clipboard.writeText(toSpreadsheetText(exportMatrix(), '\t'));
            toast.success('Copied, ready to paste into Excel');
        } catch {
            toast.error('Failed to copy data.');
        }
    };

    const stats = useMemo(() => {
        const targets = results.filter((r) => r.targetIndex !== null);
        const identical = targets.filter((r) => r.status === 'identical').length;
        return {
            score: targets.length > 0 ? Math.floor((identical / targets.length) * 100) : 0,
            mismatch: results.filter((r) => r.status === 'mismatch' || r.status === 'partial').length,
            missingReference: results.filter((r) => r.status === 'missing_in_source').length,
            missingTarget: results.filter((r) => r.status === 'missing_in_target').length,
            dupes: results.filter((r) => r.isDuplicate || r.ambiguous).length,
            fixes: project?.auditLog.length ?? 0,
        };
    }, [results, project]);

    // Keyboard Shortcuts
    useEffect(() => {
        if (!hasRun) return;
        const handleDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter') handleSyncAll();
        };
        window.addEventListener('keydown', handleDown);
        return () => window.removeEventListener('keydown', handleDown);
    }, [handleSyncAll, hasRun]);

    return {
        setSaved,
        targetText,
        sourceInputs,
        project,
        hasRun,
        setProject,
        view,
        stats,
        setSourceInput,
        addSourceInput,
        removeSourceInput,
        handleInitialize,
        runCompare,
        addMapping,
        updateMapping,
        updateSource,
        removeMapping,
        handleFixRow,
        handleSyncAll,
        handleUndo,
        exportMatrix,
        downloadCsv,
        handleExportReport,
        handleCopyTSV,
    };
}

export type DataVerifier = ReturnType<typeof useDataVerifier>;
