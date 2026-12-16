'use client';

import { useState } from 'react';
import { DownloadRows } from '@/components/tools/download-rows';
import { Textarea } from '@/components/ui/textarea';
import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { TOKENIZERS, tokenizerDownloadId } from '../tokenizers';
import { useTokenCount } from '../use-token-count';

const SHADES = ['bg-primary-100', 'bg-gray-200'];

export function TokenCounterTool() {
    const [text, setText] = useState('');
    const [id, setId] = useState(TOKENIZERS[0].id);
    const tokenizer = TOKENIZERS.find((entry) => entry.id === id) ?? TOKENIZERS[0];
    const saved = useDownloaded(tokenizerDownloadId(tokenizer.id));
    const ready = tokenizer.kind === 'tiktoken' || saved;
    const { result, counting } = useTokenCount(text, tokenizer, ready);

    const tokens = !text ? 0 : result && !result.error ? result.count : null;
    const stats = [
        ['Tokens', tokens === null ? '…' : tokens.toLocaleString('en-US')],
        ['Characters', Array.from(text).length.toLocaleString('en-US')],
        ['Words', text.split(/\s+/).filter(Boolean).length.toLocaleString('en-US')],
    ];
    const shown = result?.segments.reduce((sum, segment) => sum + segment.tokens, 0) ?? 0;

    return (
        <div className="mx-auto w-full max-w-[74rem] px-4 py-8 sm:px-8">
            <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
                <div className="panel space-y-4 p-5">
                    <fieldset className="space-y-2">
                        <legend className="mb-1.5 text-sm font-medium text-ink">Tokenizer</legend>
                        {TOKENIZERS.map((entry) => (
                            <label
                                key={entry.id}
                                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-gray-300 bg-surface p-3 text-sm has-[:checked]:border-ink"
                            >
                                <input
                                    type="radio"
                                    name="tokenizer"
                                    className="mt-0.5"
                                    checked={id === entry.id}
                                    onChange={() => setId(entry.id)}
                                />
                                <span>
                                    <span className="block font-medium text-ink">{entry.name}</span>
                                    <span className="block text-gray-600">{entry.detail}</span>
                                    <span className="block text-gray-600">
                                        {formatDownloadSize(
                                            entry.kind === 'tiktoken'
                                                ? entry.bytes
                                                : entry.files.reduce((sum, [, bytes]) => sum + bytes, 0),
                                        )}
                                        , {entry.licence}
                                    </span>
                                </span>
                            </label>
                        ))}
                    </fieldset>
                    {tokenizer.kind === 'hub' && <DownloadRows ids={[tokenizerDownloadId(tokenizer.id)]} />}
                </div>

                <div className="flex min-w-0 flex-col gap-4">
                    <div className="panel p-4">
                        <Textarea
                            aria-label="Text to count"
                            value={text}
                            onChange={(event) => setText(event.target.value)}
                            placeholder="Type or paste your text here..."
                            spellCheck={false}
                            className="field h-56 resize-y text-base"
                        />
                    </div>

                    <dl className="panel grid grid-cols-3 divide-x divide-gray-200" aria-live="polite">
                        {stats.map(([label, value]) => (
                            <div key={label} className="p-4 text-center">
                                <dt className="text-sm text-gray-600">{label}</dt>
                                <dd className="text-2xl font-semibold tabular-nums text-ink">{value}</dd>
                            </div>
                        ))}
                    </dl>

                    <section className="panel p-4" aria-label="Tokens in your text">
                        <h2 className="mb-2 font-semibold text-ink">Tokens in your text</h2>
                        {result?.error ? (
                            <p role="alert" className="text-sm text-error-600">
                                {result.error}
                            </p>
                        ) : !text || !result ? (
                            <p className="text-sm text-gray-600">
                                {!ready
                                    ? 'Download this tokenizer to count with it.'
                                    : counting
                                      ? 'Counting...'
                                      : 'Each token is shaded here.'}
                            </p>
                        ) : (
                            <div className="max-h-96 overflow-auto whitespace-pre-wrap break-words font-mono text-sm leading-7 text-ink">
                                {result.segments.map((segment, index) => (
                                    <span key={index} className={SHADES[index % SHADES.length]}>
                                        {segment.text}
                                    </span>
                                ))}
                            </div>
                        )}
                        {result && result.count > shown && !result.error && (
                            <p className="mt-2 text-sm text-gray-600">
                                Showing the first {shown.toLocaleString('en-US')} tokens. The count covers all of them.
                            </p>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}
