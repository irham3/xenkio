import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, CheckCircle, Info, ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr';
import { motion, AnimatePresence } from 'motion/react';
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
            <Card className="overflow-hidden">
                <div className="overflow-auto max-h-162.5 custom-scrollbar">
                    <table className="w-full text-left border-collapse min-w-300">
                        <thead className="sticky top-0 z-20 bg-gray-50/95 border-b border-gray-100">
                            <tr>
                                <th className="p-4 w-12 text-center text-xs font-semibold text-gray-500">#</th>
                                <th className="p-4 text-xs font-semibold text-gray-500 ">
                                    Ref point ({project.duplicateKey})
                                </th>
                                {project.columnMappings.map((m, i) => (
                                    <th key={i} className="p-4 text-xs font-semibold text-gray-500 ">
                                        {m.targetColumn}
                                        {project.sources.length > 1 && (
                                            <span className="block normal-case font-medium text-gray-400">
                                                {project.sources.find((s) => s.id === m.sourceId)?.name}
                                            </span>
                                        )}
                                    </th>
                                ))}
                                <th className="p-4 w-40 text-center text-xs font-semibold text-gray-500 sticky right-0 bg-gray-50/95 shadow-[-10px_0_20px_-5px_rgba(0,0,0,0.05)] border-l border-gray-100">
                                    Operation
                                </th>
                            </tr>
                        </thead>
                        <tbody className="text-[13px] font-medium">
                            <AnimatePresence initial={false}>
                                {paginatedResults.map((r, i) => (
                                    <motion.tr
                                        key={r.id}
                                        layout="position"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className={cn(
                                            'group border-b border-gray-50/50 transition h-24',
                                            r.status === 'mismatch'
                                                ? 'bg-error-50/10 hover:bg-error-50/30'
                                                : r.status === 'partial'
                                                  ? 'bg-amber-50/10 hover:bg-amber-50/30'
                                                  : r.status === 'duplicate'
                                                    ? 'bg-gray-100/40 hover:bg-gray-100'
                                                    : r.status === 'missing_in_source'
                                                      ? 'bg-gray-50/30 hover:bg-gray-100'
                                                      : 'hover:bg-gray-50/80',
                                        )}
                                    >
                                        <td className="p-4 text-center font-mono text-xs text-gray-300">
                                            {(currentPage - 1) * ROWS_PER_PAGE + i + 1}
                                        </td>
                                        <td className="p-4">
                                            <div className="flex flex-col gap-1">
                                                <span className="font-mono font-semibold text-ink leading-none antialiased">
                                                    {r.label}
                                                </span>
                                                <div className="flex gap-1.5 flex-wrap">
                                                    {r.status === 'missing_in_target' && (
                                                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-xs font-semibold border border-amber-200 shadow-sm">
                                                            Not in target
                                                        </span>
                                                    )}
                                                    {r.ambiguous && (
                                                        <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 text-xs font-semibold border border-gray-300 shadow-sm">
                                                            Duplicate reference key
                                                        </span>
                                                    )}
                                                    {r.isDuplicate && (
                                                        <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-700 text-xs font-semibold border border-gray-300 shadow-sm">
                                                            Duplicate detected
                                                        </span>
                                                    )}
                                                    {r.missingFrom.length > 0 && (
                                                        <span className="px-1.5 py-0.5 rounded bg-gray-200 text-gray-600 text-xs font-semibold shadow-sm">
                                                            Not in {r.missingFrom.join(', ')}
                                                        </span>
                                                    )}
                                                    {r.status === 'partial' && (
                                                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-xs font-semibold border border-amber-200 shadow-sm">
                                                            Partial match
                                                        </span>
                                                    )}
                                                    {r.status === 'mismatch' && (
                                                        <span className="px-1.5 py-0.5 rounded bg-error-50 text-error-600 text-xs font-semibold border border-error-500/30 shadow-sm">
                                                            Data mismatch
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        {project.columnMappings.map((m, mappingIndex) => {
                                            const isMismatch = r.mismatched.includes(mappingIndex);
                                            const isPartial = r.partial.includes(mappingIndex);
                                            const sVal = r.sourceValues[mappingIndex] ?? '';
                                            const tVal = r.data[m.targetColumn] ?? '';

                                            return (
                                                <td key={mappingIndex} className="p-4 relative">
                                                    <div
                                                        className={cn(
                                                            'px-4 py-3 rounded-2xl transition antialiased',
                                                            isMismatch
                                                                ? 'bg-error-50 text-red-700 border border-error-500/30'
                                                                : isPartial
                                                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                                                  : 'text-gray-600 bg-gray-50/50 border border-gray-100/50',
                                                        )}
                                                    >
                                                        {r.targetIndex === null ? (
                                                            <span className="text-gray-500">
                                                                {sVal ? `Reference: ${sVal}` : '-'}
                                                            </span>
                                                        ) : (
                                                            <>
                                                                <DiffHighlight sVal={sVal} tVal={tVal} />
                                                                {!tVal && <span className="text-gray-500 ">Empty</span>}
                                                                {(isMismatch || isPartial) && (
                                                                    <span className="sr-only">
                                                                        Reference value: {sVal || 'empty'}
                                                                    </span>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                    {(isMismatch || isPartial) && (
                                                        <div
                                                            aria-hidden="true"
                                                            className="absolute top-1 right-6 z-10 scale-90 opacity-0 group-hover:opacity-100 transition pointer-events-none"
                                                        >
                                                            <div className="bg-success-600 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-soft flex items-center gap-2 border border-white/20">
                                                                <ArrowRight className="w-3 h-3" weight="duotone" />{' '}
                                                                Correct: {sVal || '(empty)'}
                                                            </div>
                                                        </div>
                                                    )}
                                                </td>
                                            );
                                        })}
                                        <td className="p-4 text-center sticky right-0 group-hover:bg-primary-50/50 transition shadow-[-20px_0_30px_-5px_rgba(0,0,0,0.03)] border-l border-gray-100 bg-white">
                                            {canFix(r) ? (
                                                <Button
                                                    size="sm"
                                                    onClick={() => onFixRow(r)}
                                                    className="h-11 px-5 border border-gray-300 bg-white text-ink hover:bg-washi-deep font-semibold text-xs"
                                                >
                                                    <ArrowCounterClockwise className="w-4 h-4 mr-2" weight="duotone" />{' '}
                                                    Repair
                                                </Button>
                                            ) : r.status === 'identical' ? (
                                                <div className="flex items-center justify-center gap-2.5 text-success-500 bg-success-50/80 py-2 rounded-2xl border border-success-100">
                                                    <CheckCircle className="w-5 h-5 shrink-0" weight="duotone" />
                                                    <span className="text-xs font-semibold ">Verified</span>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center justify-center gap-1 opacity-20">
                                                    <Info className="w-5 h-5" weight="duotone" />
                                                    <span className="text-xs font-semibold">Skip</span>
                                                </div>
                                            )}
                                        </td>
                                    </motion.tr>
                                ))}
                            </AnimatePresence>
                        </tbody>
                    </table>
                </div>
            </Card>

            {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm pt-4">
                    <span className="text-gray-600 font-semibold">
                        Page {currentPage} of {totalPages} <span className="text-gray-300 mx-2">|</span> {totalRecords}{' '}
                        records
                    </span>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onPageChange(currentPage - 1)}
                            disabled={currentPage === 1}
                            className="h-11 font-semibold"
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onPageChange(currentPage + 1)}
                            disabled={currentPage === totalPages}
                            className="h-11 font-semibold"
                        >
                            Next
                        </Button>
                    </div>
                </div>
            )}
        </>
    );
}
