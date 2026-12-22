'use client';

import { useId } from 'react';

export const inputClass = 'field w-full';

const FILE_CLASS =
    'block w-full text-gray-600 file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-gray-300 file:bg-surface file:px-4 file:font-semibold file:text-ink';
export { FILE_CLASS as fileClass };

export interface Message {
    text: string;
    failed: boolean;
}

export function Status({ busy, message }: { busy: string | null; message: Message | null }) {
    const failed = !busy && message?.failed;
    return (
        <p role="status" className={failed ? 'font-medium text-error-600' : 'text-gray-600'}>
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
            <label htmlFor={id} className="block font-medium text-ink">
                {label}
            </label>
            {children(id)}
            {hint && <p className="text-[0.9375rem] text-gray-600">{hint}</p>}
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
                    className={FILE_CLASS}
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
