'use client';

import { useRef, useState } from 'react';
import { UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ACCEPTED_FILES, readTableFile, type ImportedSheet } from '../lib/read-file';

export function useFileImport(onImport: (text: string, isTabular: boolean) => void) {
    const [sheets, setSheets] = useState<ImportedSheet[]>([]);
    const [sheetName, setSheetName] = useState('');

    const importFile = async (file: File) => {
        try {
            const imported = await readTableFile(file);
            setSheets(imported.sheets);
            setSheetName(imported.sheets[0].name);
            onImport(imported.sheets[0].text, imported.isTabular);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Could not read this file.');
        }
    };

    const selectSheet = (name: string) => {
        const sheet = sheets.find((candidate) => candidate.name === name);
        if (!sheet) return;
        setSheetName(name);
        onImport(sheet.text, true);
    };

    return { sheets, sheetName, importFile, selectSheet };
}

export function FileImport({
    controller,
    className,
}: {
    controller: ReturnType<typeof useFileImport>;
    className?: string;
}) {
    const inputRef = useRef<HTMLInputElement>(null);
    const { sheets, sheetName, importFile, selectSheet } = controller;

    return (
        <div className="flex flex-wrap items-center gap-2">
            {sheets.length > 1 && (
                <label className="flex items-center gap-2 font-medium text-ink">
                    Sheet
                    <select
                        value={sheetName}
                        onChange={(event) => selectSheet(event.target.value)}
                        className="field max-w-40"
                    >
                        {sheets.map((sheet) => (
                            <option key={sheet.name} value={sheet.name}>
                                {sheet.name}
                            </option>
                        ))}
                    </select>
                </label>
            )}
            <button type="button" onClick={() => inputRef.current?.click()} className={cn('btn-secondary', className)}>
                <UploadSimple aria-hidden="true" className="size-4" weight="bold" />
                Upload CSV or Excel
            </button>
            <input
                ref={inputRef}
                type="file"
                accept={ACCEPTED_FILES}
                aria-label="Upload CSV or Excel file"
                className="hidden"
                onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void importFile(file);
                    event.target.value = '';
                }}
            />
        </div>
    );
}
