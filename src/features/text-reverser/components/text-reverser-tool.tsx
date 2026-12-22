'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, Example, Leaf, Spread } from '@/components/tools/spread';
import { countWords } from '@/features/word-counter/lib/text-stats';
import { applyReversal, type ReversalMode } from '../lib/reverse-text';

const MODES: readonly { value: ReversalMode; label: string }[] = [
    { value: 'characters', label: 'Characters' },
    { value: 'words', label: 'Each word' },
    { value: 'word-order', label: 'Word order' },
    { value: 'lines', label: 'Each line' },
    { value: 'line-order', label: 'Line order' },
];

const DESCRIPTIONS: Record<ReversalMode, string> = {
    characters: 'The whole text runs backwards',
    words: 'Each word is spelled backwards, in its own place',
    'word-order': 'The words of each line swap ends',
    lines: 'Each line runs backwards',
    'line-order': 'The last line comes first',
};

const EXAMPLE = 'live not on evil';
const LINE_EXAMPLE = 'one\ntwo\nthree';

function count(text: string) {
    const lines = text ? text.split('\n').length : 0;
    return `${text.length.toLocaleString()} characters, ${countWords(text).toLocaleString()} words, ${lines.toLocaleString()} ${lines === 1 ? 'line' : 'lines'}`;
}

export function TextReverserTool() {
    const [input, setInput] = useState('');
    const [mode, setMode] = useState<ReversalMode>('characters');
    const settled = useDeferredValue(input);
    const output = useMemo(() => applyReversal(settled, mode), [settled, mode]);
    const example = mode === 'line-order' ? LINE_EXAMPLE : EXAMPLE;

    return (
        <Spread
            toolbar={
                <Choices legend="What to reverse" name="reverse" value={mode} options={MODES} onChange={setMode} />
            }
        >
            <Leaf title="Your text" htmlFor="reverse-input" foot={count(input)}>
                <textarea
                    id="reverse-input"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Type or paste text"
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title="Reversed"
                actions={output && <CopyButton value={output} variant="default" />}
                foot={DESCRIPTIONS[mode]}
            >
                {output ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-words whitespace-pre-wrap">
                        {output}
                    </pre>
                ) : (
                    <Example from={example} to={applyReversal(example, mode)} onTry={() => setInput(example)} />
                )}
            </Leaf>
        </Spread>
    );
}
