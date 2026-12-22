'use client';

import { useId, useState } from 'react';
import type { DropzoneState } from 'react-dropzone';
import { DownloadRows } from '@/components/tools/download-rows';
import { StartSheet } from '@/components/tools/start-sheet';
import { Button } from '@/components/ui/button';
import { CsvScene } from './csv-scene';

interface AddDataProps {
    dropzone: DropzoneState;
    onFiles: (files: File[]) => void;
    onPaste: (text: string) => void;
    onSample: () => void;
    disabled: boolean;
    /** Pasting and the sample need the engine; chosen files wait for it. */
    engineSaved: boolean;
    waiting: File[];
}

/** Step 1 before any data is loaded: choose, drop, paste, import from Drive, or try the sample. */
export function AddData({ dropzone, onFiles, onPaste, onSample, disabled, engineSaved, waiting }: AddDataProps) {
    const pasteId = useId();
    const [pasting, setPasting] = useState(false);
    const [text, setText] = useState('');

    return (
        <section className="space-y-4" aria-label="Add data">
            <StartSheet
                dropzone={dropzone}
                title="Drop data files here"
                hint="CSV, Excel, JSON or Parquet. Several files become tables you can join with SQL"
                action="Choose files"
                disabled={disabled}
                inputLabel="Choose data files"
                onFiles={onFiles}
                scene={<CsvScene />}
            >
                <button
                    type="button"
                    onClick={() => setPasting((open) => !open)}
                    aria-expanded={pasting}
                    className="link-action"
                >
                    Paste data
                </button>
                <button type="button" onClick={onSample} disabled={disabled || !engineSaved} className="link-action">
                    Try sample orders and customers
                </button>
            </StartSheet>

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
                device and nothing is uploaded. A table takes about 1.5 to 2 times its CSV size in memory, and each undo
                step keeps one more copy, so a <span className="font-mono">200 MB</span> CSV wants about{' '}
                <span className="font-mono">1 GB</span> free.
            </p>
        </section>
    );
}
