'use client';

import { useId } from 'react';

export const inputClass = 'h-11 w-full rounded-lg border border-gray-300 bg-surface px-3 text-sm text-ink';

export interface Message {
    text: string;
    failed: boolean;
}

export function Status({ busy, message }: { busy: string | null; message: Message | null }) {
    const failed = !busy && message?.failed;
    return (
        <p role="status" className={failed ? 'text-sm font-medium text-red-600' : 'text-sm text-gray-600'}>
            {busy ?? message?.text}
        </p>
    );
}

export function Field({
    label,
    hint,
    children,
}: {
    label: string;
    hint?: string;
    children: (id: string) => React.ReactNode;
}) {
    const id = useId();
    return (
        <div className="space-y-1">
            <label htmlFor={id} className="block text-sm font-semibold text-ink">
                {label}
            </label>
            {children(id)}
            {hint && <p className="text-xs text-gray-600">{hint}</p>}
        </div>
    );
}

export function FilePick({
    label,
    accept,
    disabled,
    onPick,
}: {
    label: string;
    accept?: string;
    disabled?: boolean;
    onPick: (file: File) => void;
}) {
    return (
        <Field label={label}>
            {(id) => (
                <input
                    id={id}
                    type="file"
                    accept={accept}
                    disabled={disabled}
                    className="block w-full text-sm text-gray-600"
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        if (file) onPick(file);
                    }}
                />
            )}
        </Field>
    );
}
