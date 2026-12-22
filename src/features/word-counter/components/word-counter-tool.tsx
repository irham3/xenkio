'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Leaf, Spread } from '@/components/tools/spread';
import { useHandedText } from '@/components/tools/use-handed-text';
import { computeStats, computeTopWords } from '../lib/text-stats';

const SAMPLE =
    'The sea was calm in the morning. By noon the wind had picked up, and the small boats came back to the harbour.\n\nNobody minded. The sea would be calm again tomorrow.';

export function WordCounterTool() {
    const [text, setText] = useState('');
    useHandedText(setText);
    const deferredText = useDeferredValue(text);
    const stats = useMemo(() => computeStats(deferredText), [deferredText]);
    const topWords = useMemo(() => computeTopWords(deferredText, 10), [deferredText]);
    const most = topWords[0]?.count ?? 1;

    const counts = [
        { label: 'Characters', value: stats.characters },
        { label: 'No spaces', value: stats.charactersNoSpaces },
        { label: 'Sentences', value: stats.sentences },
        { label: 'Paragraphs', value: stats.paragraphs },
        { label: 'Lines', value: stats.lines },
    ];

    return (
        <Spread>
            <Leaf
                title="Your text"
                htmlFor="word-counter-input"
                actions={
                    <>
                        {!text && (
                            <button type="button" onClick={() => setText(SAMPLE)} className="link-action">
                                Use the sample
                            </button>
                        )}
                        {text && <CopyButton value={text} />}
                    </>
                }
            >
                <textarea
                    id="word-counter-input"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="Type or paste your text"
                    className="ruled font-sans! text-lg!"
                />
            </Leaf>
            <Leaf title="The count" foot="Times are based on 200 words a minute reading and 130 speaking">
                <dl>
                    <div className="flex flex-row-reverse items-baseline justify-end gap-3">
                        <dt className="text-2xl text-ink">Words</dt>
                        <dd className="text-7xl leading-none font-semibold tracking-tight text-ink tabular-nums">
                            {stats.words.toLocaleString()}
                        </dd>
                    </div>
                    <div className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-x-6 gap-y-3">
                        {counts.map((item) => (
                            <div key={item.label} className="flex flex-col-reverse">
                                <dt className="text-gray-600">{item.label}</dt>
                                <dd className="text-2xl font-semibold text-ink tabular-nums">
                                    {item.value.toLocaleString()}
                                </dd>
                            </div>
                        ))}
                    </div>
                </dl>
                <p className="text-ink">
                    Reading takes <strong>{stats.readingTime}</strong>, saying it aloud{' '}
                    <strong>{stats.speakingTime}</strong>
                </p>
                {topWords.length > 0 && (
                    <>
                        <h3 className="mt-2 font-semibold text-ink">Words used most</h3>
                        <ul className="space-y-1">
                            {topWords.map((item) => (
                                <li key={item.word} className="flex items-baseline justify-between gap-4">
                                    <span className="min-w-0 flex-1">
                                        {/* The highlighter stroke is as long as the word is frequent. */}
                                        <span
                                            className="theme-fixed inline-block max-w-full truncate bg-marker px-1 align-bottom font-medium text-[#0a1a2a]"
                                            style={{ minWidth: `${(item.count / most) * 100}%` }}
                                        >
                                            {item.word}
                                        </span>
                                    </span>
                                    <span className="w-28 shrink-0 text-right text-gray-600 tabular-nums">
                                        {item.count}× ({item.density.toFixed(1)}%)
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </Leaf>
        </Spread>
    );
}
