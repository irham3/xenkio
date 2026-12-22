'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, Example, Leaf, Spread } from '@/components/tools/spread';
import { countWords } from '@/features/word-counter/lib/text-stats';
import { applySwap, type SwapMode } from '../lib/swap';

const MODES = [
    { value: 'space-to-newline', label: 'Spaces to new lines' },
    { value: 'newline-to-space', label: 'New lines to spaces' },
] as const;

const EXAMPLES: Record<SwapMode, string> = {
    'space-to-newline': 'eggs milk bread',
    'newline-to-space': 'eggs\nmilk\nbread',
};

function count(text: string) {
    const characters = text.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ').length;
    const lines = text ? text.replace(/\n$/, '').split('\n').length : 0;
    return `${characters.toLocaleString()} characters, ${countWords(text).toLocaleString()} words, ${lines.toLocaleString()} ${lines === 1 ? 'line' : 'lines'}`;
}

export function LinebreakSwapTool() {
    const [input, setInput] = useState('');
    const [mode, setMode] = useState<SwapMode>('space-to-newline');
    const settled = useDeferredValue(input);
    const output = useMemo(() => (settled.trim() ? applySwap(settled, mode) : ''), [settled, mode]);
    const example = EXAMPLES[mode];

    return (
        <Spread toolbar={<Choices legend="Direction" name="swap" value={mode} options={MODES} onChange={setMode} />}>
            <Leaf title="Your text" htmlFor="swap-input" foot={count(input)}>
                <textarea
                    id="swap-input"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Type or paste text"
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title={mode === 'space-to-newline' ? 'One per line' : 'On one line'}
                actions={output && <CopyButton value={output} variant="default" />}
                foot={output && count(output)}
            >
                {output ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-words whitespace-pre-wrap">
                        {output}
                    </pre>
                ) : (
                    <Example from={example} to={applySwap(example, mode)} onTry={() => setInput(example)} />
                )}
            </Leaf>
        </Spread>
    );
}
