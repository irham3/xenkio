'use client';

import { useId, useState } from 'react';
import { cn } from '@/lib/utils';
import { formatTime, parseTime } from '../lib/time';

interface TimeFieldProps {
    label: string;
    value: number | null;
    /** Called with a valid time in seconds when the person presses Enter or leaves the field. */
    onCommit: (seconds: number) => void;
    max: number;
    disabled?: boolean;
}

/** Text field for a time such as `1:02.5` or `62.5`, checked when the person is done typing. */
export function TimeField({ label, value, onCommit, max, disabled }: TimeFieldProps) {
    const id = useId();
    const [draft, setDraft] = useState<string | null>(null);
    const [invalid, setInvalid] = useState(false);
    const shown = draft ?? (value === null ? '' : formatTime(value));

    const commit = () => {
        if (draft === null) return;
        const seconds = parseTime(draft);
        if (seconds === null || seconds > max) {
            setInvalid(true);
            return;
        }
        setInvalid(false);
        setDraft(null);
        onCommit(seconds);
    };

    return (
        <div className="min-w-0 space-y-1">
            <label htmlFor={id} className="text-xs font-medium text-gray-600">
                {label}
            </label>
            <input
                id={id}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                placeholder="0:00.00"
                disabled={disabled}
                value={shown}
                aria-invalid={invalid}
                aria-describedby={invalid ? `${id}-error` : undefined}
                onChange={(event) => {
                    setDraft(event.target.value);
                    if (invalid && parseTime(event.target.value) !== null) setInvalid(false);
                }}
                onBlur={commit}
                onKeyDown={(event) => {
                    if (event.key === 'Enter') commit();
                    if (event.key === 'Escape') {
                        setDraft(null);
                        setInvalid(false);
                    }
                }}
                className={cn('field font-mono tabular-nums', invalid && 'border-error-600')}
            />
            {invalid && (
                <p id={`${id}-error`} className="text-xs text-error-600" role="alert">
                    Use a time up to {formatTime(max)}, like 1:02.5 or 62.5
                </p>
            )}
        </div>
    );
}
