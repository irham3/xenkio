'use client';

import { useState, useCallback, useMemo, useDeferredValue } from 'react';
import { Copy, Check, Trash, Clock, ChartBar } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared';
import { computeStats, computeTopWords } from '../lib/text-stats';

export function WordCounterTool() {
    const [text, setText] = useState('');
    const [copied, setCopied] = useState(false);
    const deferredText = useDeferredValue(text);
    const stats = useMemo(() => computeStats(deferredText), [deferredText]);
    const topWords = useMemo(() => computeTopWords(deferredText, 10), [deferredText]);

    const handleCopy = useCallback(async () => {
        if (!text) {
            toast.error('Nothing to copy');
            return;
        }
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            toast.success('Text copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy text');
        }
    }, [text]);

    const handleClear = useCallback(() => {
        setText('');
        toast.success('Text cleared');
    }, []);

    return (
        <div className="space-y-6">
            <div className="panel overflow-hidden">
                <div className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <label htmlFor="word-counter-input" className="text-sm font-semibold text-ink">
                            Enter or paste your text
                        </label>
                        <div className="flex gap-2">
                            <button
                                onClick={handleCopy}
                                className={cn('btn-secondary gap-1.5 px-4 text-sm', copied && 'text-success-700')}
                            >
                                {copied ? (
                                    <Check className="h-3.5 w-3.5" weight="duotone" />
                                ) : (
                                    <Copy className="h-3.5 w-3.5" weight="duotone" />
                                )}
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                            <button onClick={handleClear} className="btn-secondary gap-1.5 px-4 text-sm">
                                <Trash className="h-3.5 w-3.5" weight="duotone" />
                                Clear
                            </button>
                        </div>
                    </div>
                    <textarea
                        id="word-counter-input"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Type or paste your text here..."
                        className="field h-64 resize-y text-base leading-relaxed"
                    />
                </div>

                <dl className="grid grid-cols-2 gap-px border-t border-gray-200 bg-gray-200 sm:grid-cols-3 lg:grid-cols-6">
                    <Stat label="Words" value={stats.words} />
                    <Stat label="Characters" value={stats.characters} />
                    <Stat label="No spaces" value={stats.charactersNoSpaces} />
                    <Stat label="Sentences" value={stats.sentences} />
                    <Stat label="Paragraphs" value={stats.paragraphs} />
                    <Stat label="Lines" value={stats.lines} />
                </dl>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-2">
                <div className="panel space-y-4 p-4 sm:p-5">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                        <Clock className="h-4 w-4 text-primary" weight="duotone" />
                        Time estimates
                    </h2>
                    <dl className="divide-y divide-gray-200 text-sm">
                        <div className="flex items-center justify-between py-2">
                            <dt>Reading time</dt>
                            <dd className="font-semibold text-ink">{stats.readingTime}</dd>
                        </div>
                        <div className="flex items-center justify-between py-2">
                            <dt>Speaking time</dt>
                            <dd className="font-semibold text-ink">{stats.speakingTime}</dd>
                        </div>
                    </dl>
                    <p className="text-xs text-gray-600">Based on 200 wpm reading and 130 wpm speaking</p>
                </div>

                <div className="panel space-y-4 p-4 sm:p-5">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                        <ChartBar className="h-4 w-4 text-primary" weight="duotone" />
                        Top keywords
                    </h2>
                    {topWords.length === 0 ? (
                        <EmptyState>Keyword density appears here</EmptyState>
                    ) : (
                        <div className="space-y-2">
                            {topWords.map((item) => (
                                <div key={item.word} className="flex items-center gap-3">
                                    <span className="w-24 truncate text-sm font-medium text-ink">{item.word}</span>
                                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-washi-deep">
                                        <div
                                            className="h-2 rounded-full bg-primary"
                                            style={{ width: `${Math.min(item.density * 3, 100)}%` }}
                                        />
                                    </div>
                                    <span className="w-20 text-right text-xs text-gray-600">
                                        {item.count}× ({item.density.toFixed(1)}%)
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function Stat({ label, value }: { label: string; value: number }) {
    return (
        <div className="flex flex-col-reverse gap-0.5 bg-white px-4 py-3">
            <dt className="text-xs text-gray-600">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums text-ink">{value.toLocaleString()}</dd>
        </div>
    );
}
