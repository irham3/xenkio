'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { CopyButton } from '@/components/shared';
import { Example, Leaf, Spread } from '@/components/tools/spread';
import { useHandedText } from '@/components/tools/use-handed-text';
import { countWords } from '@/features/word-counter/lib/text-stats';
import { cleanText, type CleaningKey, type CleaningOptions } from '../lib/clean-text';

const CLEANING_OPTIONS: { key: CleaningKey; label: string; description: string }[] = [
    { key: 'trimLines', label: 'Trim lines', description: 'Remove leading and trailing spaces from each line' },
    { key: 'multipleSpaces', label: 'Multiple spaces', description: 'Collapse multiple spaces into one' },
    { key: 'blankLines', label: 'Blank lines', description: 'Remove empty or whitespace-only lines' },
    { key: 'duplicateLines', label: 'Duplicate lines', description: 'Remove consecutive duplicate lines' },
    { key: 'trailingNewlines', label: 'Trailing newlines', description: 'Remove extra newlines at the end' },
    { key: 'tabs', label: 'Tabs to spaces', description: 'Convert tab characters to spaces' },
];

const EXAMPLE = '  Too   many spaces   \nhere  ';

const count = (text: string) =>
    `${text.length.toLocaleString()} characters, ${countWords(text).toLocaleString()} words, ${(text ? text.split('\n').length : 0).toLocaleString()} lines`;

export function TextCleanerTool() {
    const [input, setInput] = useState('');
    const [options, setOptions] = useState<CleaningOptions>({
        trimLines: true,
        multipleSpaces: true,
        blankLines: false,
        duplicateLines: false,
        trailingNewlines: true,
        tabs: false,
    });
    useHandedText(setInput);
    const settled = useDeferredValue(input);
    const output = useMemo(() => (settled.trim() ? cleanText(settled, options) : ''), [settled, options]);

    return (
        <Spread
            toolbar={
                <fieldset className="min-w-0">
                    <legend className="sr-only">What to clean</legend>
                    <div className="flex flex-wrap gap-x-5">
                        {CLEANING_OPTIONS.map((option) => (
                            <label
                                key={option.key}
                                title={option.description}
                                className="flex min-h-11 cursor-pointer items-center gap-2 text-ink"
                            >
                                <input
                                    type="checkbox"
                                    checked={options[option.key]}
                                    onChange={() => setOptions((now) => ({ ...now, [option.key]: !now[option.key] }))}
                                    className="size-[1.125rem] shrink-0 accent-primary"
                                />
                                {option.label}
                            </label>
                        ))}
                    </div>
                </fieldset>
            }
        >
            <Leaf title="Messy text" htmlFor="cleaner-input" foot={count(input)}>
                <textarea
                    id="cleaner-input"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Paste your messy text"
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title="Clean text"
                actions={output && <CopyButton value={output} variant="default" />}
                foot={output && count(output)}
            >
                {output ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-words whitespace-pre-wrap">
                        {output}
                    </pre>
                ) : (
                    <Example from={EXAMPLE} to={cleanText(EXAMPLE, options)} onTry={() => setInput(EXAMPLE)} />
                )}
            </Leaf>
        </Spread>
    );
}
