'use client';

import { useState } from 'react';
import { ChartBar, X, Check } from '@phosphor-icons/react/dist/ssr';
import { FileImport, useFileImport } from '@/features/data-verifier/components/file-import';
import type { NumberFormat } from '../types';

// ─── Paste Zone ────────────────────────────────────────────
export function PasteZone({
    text,
    onTextChange,
    numberFormat,
    onNumberFormatChange,
    onSubmit,
}: {
    text: string;
    onTextChange: (text: string) => void;
    numberFormat: NumberFormat;
    onNumberFormatChange: (format: NumberFormat) => void;
    onSubmit: () => void;
}): React.ReactElement {
    const [dragOver, setDragOver] = useState(false);
    const fileImport = useFileImport(onTextChange);

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file) void fileImport.importFile(file);
    };

    return (
        <div
            className={`dropzone relative ${dragOver ? 'border-primary bg-primary-50' : ''}`}
            onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
        >
            <div className="flex flex-col items-center justify-center py-12 px-6">
                <h2 className="text-lg font-semibold text-ink mb-1">Paste or upload your data</h2>
                <p className="text-sm text-gray-600 mb-6 text-center max-w-md">
                    Paste from Excel or Google Sheets, or upload a CSV or Excel file
                </p>

                <div className="w-full max-w-3xl space-y-4">
                    <div className="relative group">
                        <textarea
                            aria-label="Table data"
                            value={text}
                            onChange={(e) => onTextChange(e.target.value)}
                            placeholder="Columns separated by tabs or commas"
                            className="field h-48 p-4 text-sm placeholder:text-gray-400 resize-none font-mono"
                            spellCheck={false}
                        />
                        {text && (
                            <button
                                onClick={() => onTextChange('')}
                                aria-label="Clear all"
                                className="absolute top-2 right-2 flex h-11 w-11 items-center justify-center text-gray-500 hover:text-error-600 hover:bg-error-50 rounded-xl transition-colors"
                                title="Clear all"
                            >
                                <X className="w-4 h-4" weight="duotone" />
                            </button>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-3">
                            <FileImport controller={fileImport} />
                            <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600">
                                Number format
                                <select
                                    value={numberFormat}
                                    onChange={(e) =>
                                        onNumberFormatChange(
                                            e.target.value === '.' ? '.' : e.target.value === ',' ? ',' : 'auto',
                                        )
                                    }
                                    className="field w-auto py-1 text-xs"
                                >
                                    <option value="auto">Detect automatically</option>
                                    <option value=".">1,234.56</option>
                                    <option value=",">1.234,56</option>
                                </select>
                            </label>
                        </div>

                        <button
                            onClick={onSubmit}
                            disabled={!text.trim()}
                            className="w-full sm:w-auto flex min-h-11 items-center justify-center gap-2 btn-primary text-sm"
                        >
                            <ChartBar className="w-4 h-4" weight="duotone" />
                            Analyze and visualize data
                        </button>
                    </div>
                </div>

                {text.length > 0 && (
                    <p className="mt-4 text-xs text-gray-400 flex items-center gap-1">
                        <Check className="w-3 h-3 text-success-600" weight="duotone" />
                        {text.split(/\r\n|\r|\n/).filter((l) => l.trim()).length} lines in editor
                    </p>
                )}
            </div>
        </div>
    );
}
