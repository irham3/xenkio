'use client';

import { CopyButton } from '@/components/shared';
import { type UUIDItem } from '../types';

interface HistorySidebarProps {
    history: UUIDItem[];
    onClear: () => void;
}

export function HistorySidebar({ history, onClear }: HistorySidebarProps) {
    return (
        <section>
            <div className="flex items-center justify-between gap-4">
                <h3 className="text-lg font-semibold text-ink">History</h3>
                {history.length > 0 && (
                    <button type="button" onClick={onClear} className="link-action">
                        Clear history
                    </button>
                )}
            </div>
            {history.length === 0 ? (
                <p className="text-gray-600">History is empty</p>
            ) : (
                <ol className="max-h-80 overflow-y-auto">
                    {history.map((item) => (
                        <li key={item.id} className="flex items-center gap-3 border-b border-gray-300 py-1 text-ink">
                            <span className="text-gray-600">{item.version}</span>
                            <span className="min-w-0 flex-1 font-mono break-all">{item.value}</span>
                            <span className="text-gray-600">
                                {new Date(item.timestamp).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                })}
                            </span>
                            <CopyButton
                                value={item.value}
                                size="icon"
                                variant="ghost"
                                showText={false}
                                className="size-11"
                            />
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
}
