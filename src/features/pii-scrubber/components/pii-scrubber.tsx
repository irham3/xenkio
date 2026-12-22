'use client';

import { useMemo, useState } from 'react';
import { parseTerms } from '@/features/redact-pdf/lib/patterns';
import { DownloadRows } from '@/components/tools/download-rows';
import { NAME_MODELS } from '../models';
import { FileScrubber } from './file-scrubber';
import { TextScrubber } from './text-scrubber';

export function PiiScrubber() {
    const [source, setSource] = useState<'file' | 'text'>('file');
    const [modelId, setModelId] = useState('');
    const [words, setWords] = useState('');
    const model = NAME_MODELS.find((entry) => entry.id === modelId) ?? null;
    const look = useMemo(() => ({ model, terms: parseTerms(words) }), [model, words]);

    const options = (
        <>
            <label className="block text-sm text-gray-600">
                Names{' '}
                <select
                    value={modelId}
                    onChange={(event) => setModelId(event.target.value)}
                    className="field ml-1 text-sm"
                >
                    <option value="">Do not look for names</option>
                    {NAME_MODELS.map((entry) => (
                        <option key={entry.id} value={entry.id}>
                            {entry.label}
                        </option>
                    ))}
                </select>
            </label>
            {model && (
                <>
                    <p className="text-sm text-gray-600">
                        Both models can miss names, especially outside English. Add any names you need hidden below and
                        run the search again.
                    </p>
                    <DownloadRows ids={[model.downloadId]} compact />
                </>
            )}
            <label className="block text-sm text-gray-600">
                Also hide these words, such as names that were missed (separate with commas)
                <input value={words} onChange={(event) => setWords(event.target.value)} className="field mt-1 w-full" />
            </label>
        </>
    );

    return (
        <div className="w-full space-y-4">
            <div role="group" aria-label="What to scrub" className="flex gap-2">
                {(['file', 'text'] as const).map((entry) => (
                    <button
                        key={entry}
                        type="button"
                        aria-pressed={source === entry}
                        onClick={() => setSource(entry)}
                        className={source === entry ? 'btn-primary' : 'btn-secondary'}
                    >
                        {entry === 'file' ? 'PDF or picture' : 'Text'}
                    </button>
                ))}
            </div>
            {source === 'file' ? (
                <FileScrubber look={look} options={options} />
            ) : (
                <>
                    {options}
                    <TextScrubber look={look} />
                </>
            )}
        </div>
    );
}
