'use client';

import { useState } from 'react';
import { Choices, ErrorSlip, Leaf, Spread } from '@/components/tools/spread';
import { DownloadRows } from '@/components/tools/download-rows';
import { formatDownloadSize } from '@/lib/downloads/format';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { TOKENIZERS, tokenizerDownloadId } from '../tokenizers';
import { useTokenCount } from '../use-token-count';

// Neighbouring tokens take turns, so each one can be told apart.
const SHADES = ['bg-marker text-[#0a1a2a]', 'bg-washi-deep text-ink'];

const OPTIONS = TOKENIZERS.map((entry) => ({ value: entry.id, label: entry.name }));

const SAMPLE = 'Tokenizers split unfamiliar words like antidisestablishmentarianism into pieces.';

export function TokenCounterTool() {
    const [text, setText] = useState('');
    const [id, setId] = useState(TOKENIZERS[0].id);
    const tokenizer = TOKENIZERS.find((entry) => entry.id === id) ?? TOKENIZERS[0];
    const saved = useDownloaded(tokenizerDownloadId(tokenizer.id));
    const ready = tokenizer.kind === 'tiktoken' || saved;
    const { result, counting } = useTokenCount(text, tokenizer, ready);

    const tokens = !text ? 0 : result && !result.error ? result.count : null;
    const characters = Array.from(text).length.toLocaleString('en-US');
    const words = text.split(/\s+/).filter(Boolean).length.toLocaleString('en-US');
    const shown = result?.segments.reduce((sum, segment) => sum + segment.tokens, 0) ?? 0;
    const bytes =
        tokenizer.kind === 'tiktoken' ? tokenizer.bytes : tokenizer.files.reduce((sum, [, size]) => sum + size, 0);

    return (
        <Spread toolbar={<Choices legend="Tokenizer" name="tokenizer" value={id} options={OPTIONS} onChange={setId} />}>
            <Leaf
                title="Your text"
                htmlFor="token-input"
                actions={
                    !text && (
                        <button type="button" onClick={() => setText(SAMPLE)} className="link-action">
                            Use the sample
                        </button>
                    )
                }
                foot={`${tokenizer.detail}. ${formatDownloadSize(bytes)}, ${tokenizer.licence}`}
            >
                {tokenizer.kind === 'hub' && <DownloadRows ids={[tokenizerDownloadId(tokenizer.id)]} />}
                <textarea
                    id="token-input"
                    aria-label="Text to count"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="Type or paste your text"
                    spellCheck={false}
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title="Tokens in your text"
                foot={
                    result &&
                    !result.error &&
                    result.count > shown &&
                    `Showing the first ${shown.toLocaleString('en-US')} tokens. The count covers all of them.`
                }
            >
                <p aria-live="polite" className="flex flex-wrap items-baseline gap-x-3">
                    <span className="text-6xl leading-none font-semibold tracking-tight text-ink tabular-nums">
                        {tokens === null ? '…' : tokens.toLocaleString('en-US')}
                    </span>
                    <span className="text-xl text-ink">{tokens === 1 ? 'token' : 'tokens'}</span>
                    <span className="text-gray-600">
                        from {words} words, {characters} characters
                    </span>
                </p>
                {result?.error ? (
                    <ErrorSlip>{result.error}</ErrorSlip>
                ) : !text || !result ? (
                    <p className="text-gray-600">
                        {!ready
                            ? 'Download this tokenizer to count with it'
                            : counting
                              ? 'Counting'
                              : 'Each token is shaded here'}
                    </p>
                ) : (
                    <div
                        tabIndex={0}
                        aria-label="Shaded tokens"
                        className="max-h-96 overflow-auto font-mono leading-8 break-words whitespace-pre-wrap"
                    >
                        {result.segments.map((segment, index) => (
                            <span key={index} className={`py-1 ${SHADES[index % SHADES.length]}`}>
                                {segment.text}
                            </span>
                        ))}
                    </div>
                )}
            </Leaf>
        </Spread>
    );
}
