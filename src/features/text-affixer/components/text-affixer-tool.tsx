'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Choices, Example, Leaf, Spread } from '@/components/tools/spread';
import { addAffixes, type AffixMode } from '../lib/affix';

const MODES = [
    { value: 'lines', label: 'Each line' },
    { value: 'whole', label: 'Whole text' },
] as const;

const EXAMPLE = { text: 'apples\npears', prefix: '- ', suffix: ';' };

function count(text: string) {
    const characters = text.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ').length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text ? text.replace(/\n$/, '').split('\n').length : 0;
    return `${characters.toLocaleString()} characters, ${words.toLocaleString()} words, ${lines.toLocaleString()} ${lines === 1 ? 'line' : 'lines'}`;
}

export function TextAffixerTool() {
    const [input, setInput] = useState('');
    const [prefix, setPrefix] = useState('');
    const [suffix, setSuffix] = useState('');
    const [mode, setMode] = useState<AffixMode>('lines');
    const [skipEmptyLines, setSkipEmptyLines] = useState(true);
    const settled = useDeferredValue(input);
    const result = useMemo(
        () => (settled && (prefix || suffix) ? addAffixes(settled, prefix, suffix, mode, skipEmptyLines) : null),
        [settled, prefix, suffix, mode, skipEmptyLines],
    );
    const exampleResult = addAffixes(EXAMPLE.text, EXAMPLE.prefix, EXAMPLE.suffix, mode, skipEmptyLines).output;

    const tryExample = () => {
        setInput(EXAMPLE.text);
        setPrefix(EXAMPLE.prefix);
        setSuffix(EXAMPLE.suffix);
    };

    const updated =
        result &&
        (mode === 'whole'
            ? '1 block updated'
            : `${result.affectedCount.toLocaleString()} ${result.affectedCount === 1 ? 'line' : 'lines'} updated`);

    return (
        <Spread
            toolbar={
                <>
                    <Choices legend="Where" name="affix-mode" value={mode} options={MODES} onChange={setMode} />
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink has-disabled:cursor-not-allowed has-disabled:text-gray-500">
                        <input
                            type="checkbox"
                            checked={skipEmptyLines}
                            onChange={(event) => setSkipEmptyLines(event.target.checked)}
                            disabled={mode === 'whole'}
                            className="size-[1.125rem] shrink-0 accent-primary"
                        />
                        Skip empty lines
                    </label>
                </>
            }
        >
            <Leaf title="Your text" htmlFor="affix-input" foot={count(input)}>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="font-medium text-ink">
                        Prefix
                        <input
                            type="text"
                            value={prefix}
                            onChange={(event) => setPrefix(event.target.value)}
                            placeholder="Added before"
                            className="field mt-1 font-mono"
                        />
                    </label>
                    <label className="font-medium text-ink">
                        Suffix
                        <input
                            type="text"
                            value={suffix}
                            onChange={(event) => setSuffix(event.target.value)}
                            placeholder="Added after"
                            className="field mt-1 font-mono"
                        />
                    </label>
                </div>
                <textarea
                    id="affix-input"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Type or paste text"
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title="Result"
                actions={result && <CopyButton value={result.output} variant="default" />}
                foot={result && `${updated}. ${count(result.output)}`}
            >
                {result ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-words whitespace-pre-wrap">
                        {result.output}
                    </pre>
                ) : input ? (
                    <p className="text-gray-600">Add a prefix, a suffix, or both</p>
                ) : (
                    <Example
                        from={`${EXAMPLE.text}\nwith prefix "${EXAMPLE.prefix}" and suffix "${EXAMPLE.suffix}"`}
                        to={exampleResult}
                        onTry={tryExample}
                    />
                )}
            </Leaf>
        </Spread>
    );
}
