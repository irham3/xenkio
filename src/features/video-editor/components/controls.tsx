'use client';

import { useId, useState } from 'react';
import { cn } from '@/lib/utils';
import { formatTime, parseTime } from '../lib/time';

/** Chip used for small choices (aspect, speed, size, format). */
export function Chip({
    active,
    onClick,
    children,
    disabled,
    label,
}: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
    disabled?: boolean;
    label?: string;
}) {
    return (
        <button
            type="button"
            aria-pressed={active}
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                'min-h-11 min-w-11 rounded-full border px-3.5 text-[0.9375rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-45',
                active
                    ? 'border-ink bg-washi-deep font-semibold text-ink'
                    : 'border-gray-300 bg-surface text-ink hover:bg-washi-deep',
            )}
        >
            {children}
        </button>
    );
}

export function IconButton({
    label,
    onClick,
    children,
    disabled,
    shortcut,
    pressed,
}: {
    label: string;
    onClick: () => void;
    children: React.ReactNode;
    disabled?: boolean;
    shortcut?: string;
    pressed?: boolean;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            title={shortcut ? `${label} (${shortcut})` : label}
            aria-keyshortcuts={shortcut}
            aria-pressed={pressed}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                'grid size-11 place-items-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-45',
                pressed
                    ? 'border-ink bg-washi-deep text-ink ring-1 ring-ink'
                    : 'border-gray-300 bg-surface text-ink hover:bg-washi-deep',
            )}
        >
            {children}
        </button>
    );
}

/** In or out time typed as text; applied on Enter or when the field loses focus. */
export function TimeField({
    label,
    value,
    onCommit,
}: {
    label: string;
    value: number;
    onCommit: (time: number) => boolean;
}) {
    const id = useId();
    const [draft, setDraft] = useState<string | null>(null);
    const [invalid, setInvalid] = useState(false);
    const commit = () => {
        if (draft === null) return;
        const parsed = parseTime(draft);
        const ok = parsed !== null && onCommit(parsed);
        setInvalid(!ok);
        if (ok) setDraft(null);
    };
    return (
        <div className="min-w-0 flex-1 space-y-1">
            <label htmlFor={id} className="text-[0.9375rem] font-medium text-ink">
                {label}
            </label>
            <input
                id={id}
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                value={draft ?? formatTime(value, 2)}
                aria-invalid={invalid}
                aria-describedby={invalid ? `${id}-error` : undefined}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={commit}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') commit();
                    if (event.key === 'Escape') {
                        setDraft(null);
                        setInvalid(false);
                    }
                }}
                className="field font-mono tabular-nums aria-invalid:border-red-600"
            />
            {invalid && (
                <p id={`${id}-error`} role="alert" className="text-[0.9375rem] text-red-700">
                    Type a time inside the video, like 1:05.5
                </p>
            )}
        </div>
    );
}
