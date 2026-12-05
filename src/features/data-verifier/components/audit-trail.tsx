import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowRight, ArrowCounterClockwise } from '@phosphor-icons/react/dist/ssr';
import { EmptyState } from '@/components/shared';
import type { Project } from '../types';

interface AuditTrailProps {
    project: Project;
    onClear: () => void;
    onUndo: (logIndex: number) => void;
}

export function AuditTrail({ project, onClear, onUndo }: AuditTrailProps) {
    return (
        <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-6">
                <div>
                    <h3 className="text-xl font-semibold text-ink">Audit trail</h3>
                </div>
                <Button variant="outline" onClick={() => onClear()} className="h-11">
                    Clear logs
                </Button>
            </div>
            <div className="overflow-auto max-h-125 p-2 custom-scrollbar">
                {project.auditLog.length === 0 ? (
                    <EmptyState>No changes recorded yet</EmptyState>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead className="text-xs font-semibold text-gray-600border-b border-gray-50">
                            <tr>
                                <th className="p-4">Time</th>
                                <th className="p-4">Target row</th>
                                <th className="p-4">Field</th>
                                <th className="p-4">Change log</th>
                                <th className="p-4 w-28 text-center" />
                            </tr>
                        </thead>
                        <tbody className="text-sm">
                            {project.auditLog
                                .map((log, i) => (
                                    <tr
                                        key={i}
                                        className="border-b border-gray-50/50 hover:bg-gray-50/50 transition-colors"
                                    >
                                        <td className="p-4 text-xs text-gray-400 font-mono ">
                                            {new Date(log.timestamp).toLocaleTimeString()}
                                        </td>
                                        <td className="p-4 font-semibold text-ink">Row {log.targetIndex + 1}</td>
                                        <td className="p-4">
                                            <span className="px-2 py-1 bg-primary-50 text-primary-700 rounded-lg font-semibold text-xs">
                                                {log.column}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <span className="text-error-600 line-through bg-error-50 px-2 py-0.5 rounded text-xs">
                                                    {log.oldValue || '(empty)'}
                                                </span>
                                                <ArrowRight className="w-3 h-3 text-gray-300" weight="duotone" />
                                                <span className="text-success-700 font-semibold bg-success-50 px-2 py-0.5 rounded text-xs">
                                                    {log.newValue || '(empty)'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="p-4 text-center">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onUndo(i)}
                                                className="h-11 px-3 text-gray-600 hover:text-ink font-semibold text-xs"
                                            >
                                                <ArrowCounterClockwise
                                                    className="w-3.5 h-3.5 mr-1.5"
                                                    weight="duotone"
                                                />{' '}
                                                Undo
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                                .reverse()}
                        </tbody>
                    </table>
                )}
            </div>
        </Card>
    );
}
