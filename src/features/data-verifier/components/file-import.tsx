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
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600">
                    Sheet
                    <select
                        value={sheetName}
                        onChange={(event) => selectSheet(event.target.value)}
                        className="field max-w-40 py-1 text-xs"
                    >
                        {sheets.map((sheet) => (
                            <option key={sheet.name} value={sheet.name}>
                                {sheet.name}
                            </option>
                        ))}
                    </select>
                </label>
            )}
            <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className={cn(
                    'flex min-h-11 items-center gap-1.5 px-3 py-1 text-xs font-medium text-gray-600 hover:text-ink rounded-full hover:bg-washi-deep transition-colors',
                    className,
                )}
            >
                <UploadSimple className="w-3.5 h-3.5" weight="duotone" />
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
