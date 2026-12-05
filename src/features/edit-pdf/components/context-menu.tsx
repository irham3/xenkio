import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type MenuEntry =
    'separator' | { label: string; hint?: string; danger?: boolean; disabled?: boolean; run: () => void };

/** A right-click menu at a screen position. Arrow keys move, Enter runs, Escape or a click outside closes. */
export function ContextMenu({
    x,
    y,
    entries,
    onClose,
}: {
    x: number;
    y: number;
    entries: MenuEntry[];
    onClose: () => void;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const [at, setAt] = useState({ left: x, top: y });

    useEffect(() => {
        const box = ref.current;
        if (!box) return;
        const { width, height } = box.getBoundingClientRect();
        setAt({
            left: Math.max(4, Math.min(x, window.innerWidth - width - 4)),
            top: Math.max(4, Math.min(y, window.innerHeight - height - 4)),
        });
        box.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    }, [x, y]);

    const move = (e: React.KeyboardEvent) => {
        const buttons = [...(ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
        const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
        if (e.key === 'ArrowDown') buttons[(i + 1) % buttons.length]?.focus();
        else if (e.key === 'ArrowUp') buttons[(i - 1 + buttons.length) % buttons.length]?.focus();
        else if (e.key === 'Escape') onClose();
        else return;
        e.preventDefault();
        e.stopPropagation();
    };

    return (
        <div
            className="fixed inset-0 z-[200]"
            onPointerDown={onClose}
            onContextMenu={(e) => {
                e.preventDefault();
                onClose();
            }}
        >
            <div
                ref={ref}
                role="menu"
                className="fixed min-w-52 rounded-2xl border border-gray-200 bg-surface p-1.5 shadow-medium"
                style={at}
                onPointerDown={(e) => e.stopPropagation()}
                onKeyDown={move}
            >
                {entries.map((entry, i) =>
                    entry === 'separator' ? (
                        <div key={i} role="separator" className="my-1 h-px bg-gray-200" />
                    ) : (
                        <button
                            key={entry.label}
                            type="button"
                            role="menuitem"
                            disabled={entry.disabled}
                            className={cn(
                                'flex w-full items-center justify-between gap-6 rounded-xl px-3 py-2 text-left text-sm outline-none disabled:opacity-40',
                                entry.danger
                                    ? 'text-error-600 focus:bg-error-50 hover:bg-error-50'
                                    : 'text-ink focus:bg-washi-deep hover:bg-washi-deep',
                            )}
                            onClick={() => {
                                onClose();
                                entry.run();
                            }}
                        >
                            {entry.label}
                            {entry.hint && <span className="font-mono text-xs text-gray-500">{entry.hint}</span>}
                        </button>
                    ),
                )}
            </div>
        </div>
    );
}
