'use client';

import { FileImport, useFileImport } from './file-import';
import { cn } from '@/lib/utils';

// Paste box with file upload
export function TableInput({
    value,
    onChange,
    placeholder,
    label,
    className,
}: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    label: string;
    className: string;
}) {
    const fileImport = useFileImport(onChange);
    return (
        <div className="space-y-2">
            <div className="flex justify-end">
                <FileImport controller={fileImport} />
            </div>
            <textarea
                aria-label={label}
                className={cn('field p-4 font-mono text-sm', className)}
                placeholder={placeholder}
                value={value}
                spellCheck={false}
                onChange={(e) => onChange(e.target.value)}
            />
        </div>
    );
}
