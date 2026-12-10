'use client';

import { ClipboardText, Table, UploadSimple } from '@phosphor-icons/react/dist/ssr';
import { useId, useState } from 'react';
import { DriveLinkImport } from '@/components/shared';
import { DownloadRows } from '@/components/tools/download-rows';
import { StepHeading } from '@/components/tools/step-heading';
import { Button } from '@/components/ui/button';

interface AddDataProps {
    onChoose: () => void;
    onFiles: (files: File[]) => void;
    onPaste: (text: string) => void;
    onSample: () => void;
    disabled: boolean;
    /** Pasting and the sample need the engine; chosen files wait for it. */
    engineSaved: boolean;
    waiting: File[];
}

/** Step 1 before any data is loaded: choose, drop, paste, import from Drive, or try the sample. */
export function AddData({ onChoose, onFiles, onPaste, onSample, disabled, engineSaved, waiting }: AddDataProps) {
    const pasteId = useId();
    const [pasting, setPasting] = useState(false);
    const [text, setText] = useState('');

    return (
        <section className="space-y-4" aria-labelledby={`${pasteId}-heading`}>
            <StepHeading step={1}>
                <span id={`${pasteId}-heading`}>Add data</span>
            </StepHeading>
            <div className="dropzone flex flex-col items-center gap-4 px-6 py-12 text-center">
                <Table className="size-10 text-brand" weight="bold" aria-hidden="true" />
                <div className="space-y-2">
                    <p className="text-lg font-semibold text-ink">Drop CSV, Excel, JSON or Parquet files</p>
                    <p className="text-pretty text-gray-600">
                        Several files become several tables you can join with SQL. Files of hundreds of megabytes open
                        in seconds.
                    </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3">
                    <Button size="lg" onClick={onChoose} disabled={disabled}>
                        <UploadSimple className="mr-2 size-5" weight="bold" aria-hidden="true" />
                        Choose files
                    </Button>
                    <Button
                        size="lg"
                        variant="outline"
                        onClick={() => setPasting((open) => !open)}
                        aria-expanded={pasting}
                    >
                        <ClipboardText className="mr-2 size-5" weight="bold" aria-hidden="true" />
                        Paste data
                    </Button>
                </div>
                <button
                    type="button"
                    onClick={onSample}
                    disabled={disabled || !engineSaved}
                    className="min-h-11 text-sm font-medium text-primary-800 underline-offset-4 hover:underline disabled:opacity-50"
                >
                    Try it with sample orders and customers
                </button>
            </div>

            {pasting && (
                <div className="panel space-y-3 p-4">
                    <label htmlFor={pasteId} className="text-sm font-medium text-ink">
                        Paste rows copied from a spreadsheet or a CSV file
                    </label>
                    <textarea
                        id={pasteId}
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        rows={6}
                        spellCheck={false}
                        placeholder={'name,city\nAna,Jakarta'}
                        className="field font-mono text-sm"
                    />
                    <div className="flex justify-end">
                        <Button onClick={() => onPaste(text)} disabled={disabled || !engineSaved || text.trim() === ''}>
                            Read pasted data
                        </Button>
                    </div>
                </div>
            )}

            <DriveLinkImport onFile={(file) => onFiles([file])} disabled={disabled} />

            <div className="panel space-y-2 p-4">
                <DownloadRows ids={['duckdb']} />
                {waiting.length > 0 && (
                    <p className="text-sm text-gray-700" role="status">
                        Waiting for the engine: {waiting.map((file) => file.name).join(', ')}
                    </p>
                )}
            </div>

            <p className="text-sm text-gray-600">
                The engine is DuckDB, <span className="font-mono">34 MB</span> once unpacked. Everything runs on this
                device and nothing is uploaded. A table takes about 1.5 to 2 times its CSV size in memory, and each undo step keeps one more
                copy, so a <span className="font-mono">200 MB</span> CSV wants about{' '}
                <span className="font-mono">1 GB</span> free.
            </p>
        </section>
    );
}
