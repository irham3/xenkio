import type { Project } from '../types';

interface AuditTrailProps {
    project: Project;
    onClear: () => void;
    onUndo: (logIndex: number) => void;
}

export function AuditTrail({ project, onClear, onUndo }: AuditTrailProps) {
    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-semibold text-ink">Audit trail</h3>
                <button type="button" onClick={onClear} className="link-action">
                    Clear logs
                </button>
            </div>
            {project.auditLog.length === 0 ? (
                <p className="text-gray-600">No changes recorded yet</p>
            ) : (
                <ol className="max-h-128 divide-y divide-dashed divide-gray-300 overflow-auto">
                    {project.auditLog
                        .map((log, i) => (
                            <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                                <span className="font-mono text-[0.9375rem] text-gray-600">
                                    {new Date(log.timestamp).toLocaleTimeString()}
                                </span>
                                <span className="font-semibold text-ink">
                                    Row {log.targetIndex + 1}, {log.column}
                                </span>
                                <span className="min-w-0 flex-1 wrap-break-word">
                                    <span className="text-error-600 line-through">{log.oldValue || '(empty)'}</span>
                                    {' → '}
                                    <span className="font-semibold text-success-700">{log.newValue || '(empty)'}</span>
                                </span>
                                <button type="button" onClick={() => onUndo(i)} className="link-action">
                                    Undo
                                </button>
                            </li>
                        ))
                        .reverse()}
                </ol>
            )}
        </div>
    );
}
