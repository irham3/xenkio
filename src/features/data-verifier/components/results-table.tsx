import { cn } from '@/lib/utils';
import type { VerificationRow, Project } from '../types';
import { ROWS_PER_PAGE } from '../constants';
import { canFix } from '../lib/results';
import { DiffHighlight } from './diff-highlight';

interface ResultsTableProps {
    project: Project;
    paginatedResults: VerificationRow[];
    currentPage: number;
    totalPages: number;
    totalRecords: number;
    onPageChange: (page: number) => void;
    onFixRow: (row: VerificationRow) => void;
}

export function ResultsTable({
    project,
    paginatedResults,
    currentPage,
    totalPages,
    totalRecords,
    onPageChange,
    onFixRow,
}: ResultsTableProps) {
    return (
        <>
            <div className="max-h-160 overflow-auto">
                <table className="w-full min-w-2xl border-collapse text-left">
                    <thead className="sticky top-0 z-20 bg-surface">
                        <tr className="border-b-2 border-gray-300 text-[0.9375rem] text-gray-600">
                            <th className="w-10 py-2 pr-2 font-semibold">#</th>
                            <th className="p-2 font-semibold">Ref point ({project.duplicateKey})</th>
                            {project.columnMappings.map((m, i) => (
                                <th key={i} className="p-2 font-semibold">
                                    {m.targetColumn}
                                    {project.sources.length > 1 && (
                                        <span className="block font-normal">
                                            {project.sources.find((s) => s.id === m.sourceId)?.name}
                                        </span>
                                    )}
                                </th>
                            ))}
                            <th className="p-2 font-semibold">Operation</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedResults.map((r, i) => {
                            const notes = [
                                r.status === 'missing_in_target' && 'Not in target',
                                r.ambiguous && 'Duplicate reference key',
                                r.isDuplicate && 'Duplicate detected',
                                r.missingFrom.length > 0 && `Not in ${r.missingFrom.join(', ')}`,
                                r.status === 'partial' && 'Partial match',
                                r.status === 'mismatch' && 'Data mismatch',
                            ].filter((note): note is string => Boolean(note));
                            return (
                                <tr key={r.id} className="border-b border-gray-200 align-top">
                                    <td className="py-3 pr-2 text-[0.9375rem] text-gray-600 tabular-nums">
                                        {(currentPage - 1) * ROWS_PER_PAGE + i + 1}
                                    </td>
                                    <td className="p-2 py-3">
                                        <span className="block font-mono font-semibold text-ink">{r.label}</span>
                                        {notes.map((note) => (
                                            <span key={note} className="block text-[0.9375rem] text-gray-600">
                                                {note}
                                            </span>
                                        ))}
                                    </td>
                                    {project.columnMappings.map((m, mappingIndex) => {
                                        const isMismatch = r.mismatched.includes(mappingIndex);
                                        const isPartial = r.partial.includes(mappingIndex);
                                        const sVal = r.sourceValues[mappingIndex] ?? '';
                                        const tVal = r.data[m.targetColumn] ?? '';

                                        return (
                                            <td
                                                key={mappingIndex}
                                                className={cn(
                                                    'p-2 py-3 text-ink',
                                                    isMismatch && 'bg-error-50',
                                                    isPartial && 'bg-amber-50',
                                                )}
                                            >
                                                {r.targetIndex === null ? (
                                                    <span className="text-gray-600">
                                                        {sVal ? `Reference: ${sVal}` : '-'}
                                                    </span>
                                                ) : (
                                                    <>
                                                        <DiffHighlight sVal={sVal} tVal={tVal} />
                                                        {!tVal && <span className="text-gray-600">Empty</span>}
                                                        {(isMismatch || isPartial) && (
                                                            <span className="block text-[0.9375rem] text-gray-700">
                                                                Reference: {sVal || '(empty)'}
                                                            </span>
                                                        )}
                                                    </>
                                                )}
                                            </td>
                                        );
                                    })}
                                    <td className="p-2">
                                        {canFix(r) ? (
                                            <button type="button" onClick={() => onFixRow(r)} className="btn-secondary">
                                                Repair
                                            </button>
                                        ) : (
                                            <span
                                                className={cn(
                                                    'inline-flex min-h-11 items-center font-semibold',
                                                    r.status === 'identical' ? 'text-success-700' : 'text-gray-600',
                                                )}
                                            >
                                                {r.status === 'identical' ? 'Verified' : 'Skip'}
                                            </span>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-gray-600">
                        Page {currentPage} of {totalPages}, {totalRecords} records
                    </span>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => onPageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="btn-secondary"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            onClick={() => onPageChange(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            className="btn-secondary"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
