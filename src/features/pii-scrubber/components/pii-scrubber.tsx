'use client';

import { useMemo, useState } from 'react';
import { parseTerms } from '@/features/redact-pdf/lib/patterns';
import { Choices } from '@/components/tools/spread';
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
            <label className="block space-y-2 font-medium text-ink">
                <span className="block">Names</span>
                <select
                    value={modelId}
                    onChange={(event) => setModelId(event.target.value)}
                    className="field w-full font-normal"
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
                    <p className="text-gray-600">
                        Both models can miss names, especially outside English. Add any names you need hidden below and
                        run the search again.
                    </p>
                    <DownloadRows ids={[model.downloadId]} compact />
                </>
            )}
            <label className="block space-y-2 font-medium text-ink">
                Also hide these words, such as names that were missed (separate with commas)
                <input
                    value={words}
                    onChange={(event) => setWords(event.target.value)}
                    className="field w-full font-normal"
                />
            </label>
        </>
    );

    return (
        <div className="w-full space-y-4">
            <Choices<'file' | 'text'>
                legend="What to scrub"
                name="pii-source"
                options={[
                    { value: 'file', label: 'PDF or picture' },
                    { value: 'text', label: 'Text' },
                ]}
                value={source}
                onChange={setSource}
            />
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
