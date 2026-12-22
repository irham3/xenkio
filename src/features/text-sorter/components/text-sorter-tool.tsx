'use client';

import { useDeferredValue, useMemo, useState, useSyncExternalStore } from 'react';
import { Shuffle } from '@phosphor-icons/react/dist/ssr';
import { CopyButton } from '@/components/shared';
import { Choices, Example, Leaf, Spread } from '@/components/tools/spread';
import { DELIMITERS, sortText, splitItems, type Delimiter, type SortMode } from '../lib/sort-utils';

interface ModeOption {
    value: SortMode;
    label: string;
    description: string;
}

const MODES: ModeOption[] = [
    {
        value: 'original',
        label: 'Keep order',
        description: 'Do not sort; the first occurrence of each entry keeps its place',
    },
    {
        value: 'alpha-asc',
        label: 'A → Z',
        description: 'Alphabetical order, ascending',
    },
    {
        value: 'alpha-desc',
        label: 'Z → A',
        description: 'Alphabetical order, descending',
    },
    {
        value: 'natural-asc',
        label: 'Natural ↑',
        description: 'Natural order (e.g. item2 before item10), ascending',
    },
    {
        value: 'natural-desc',
        label: 'Natural ↓',
        description: 'Natural order (e.g. item10 before item2), descending',
    },
    {
        value: 'numeric-asc',
        label: 'Numeric ↑',
        description: 'Sort by the first number in each entry, smallest first',
    },
    {
        value: 'numeric-desc',
        label: 'Numeric ↓',
        description: 'Sort by the first number in each entry, largest first',
    },
    {
        value: 'length-asc',
        label: 'Length ↑',
        description: 'Shortest entries first',
    },
    {
        value: 'length-desc',
        label: 'Length ↓',
        description: 'Longest entries first',
    },
    {
        value: 'reverse',
        label: 'Reverse',
        description: 'Reverse the current order of entries',
    },
    {
        value: 'shuffle',
        label: 'Shuffle',
        description: 'Random order (Fisher–Yates shuffle)',
    },
];

const noSubscribe = () => () => {};

/** `?dedupe` is where the old Duplicate Line Remover URL redirects to. */
export function TextSorterTool() {
    const dedupe = useSyncExternalStore(
        noSubscribe,
        () => new URLSearchParams(window.location.search).has('dedupe'),
        () => false,
    );
    return <TextSorter key={String(dedupe)} dedupe={dedupe} />;
}

const DELIMITER_OPTIONS = DELIMITERS.map((item) => ({ value: item.id, label: item.label }));

const EXAMPLE = 'pear\nfig\napple\nfig';

function TextSorter({ dedupe }: { dedupe: boolean }) {
    const [input, setInput] = useState('');
    const [mode, setMode] = useState<SortMode>(dedupe ? 'original' : 'alpha-asc');
    const [delimiter, setDelimiter] = useState<Delimiter>('line');
    const [caseSensitive, setCaseSensitive] = useState(dedupe);
    const [removeDuplicates, setRemoveDuplicates] = useState(dedupe);
    const [trimItems, setTrimItems] = useState(true);
    const [removeEmpty, setRemoveEmpty] = useState(!dedupe);
    // Shuffle draws again only when asked.
    const [round, setRound] = useState(0);
    const settled = useDeferredValue(input);

    const options = useMemo(
        () => ({ mode, delimiter, caseSensitive, removeDuplicates, trimItems, removeEmpty, round }),
        [mode, delimiter, caseSensitive, removeDuplicates, trimItems, removeEmpty, round],
    );
    const result = useMemo(() => (settled.trim() ? sortText(settled, options) : null), [settled, options]);
    const separator = DELIMITERS.find((item) => item.id === delimiter) ?? DELIMITERS[0];
    const charCount = input.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ').length;
    const itemCount = useMemo(
        () => (settled ? splitItems(settled, { delimiter, trimItems, removeEmpty }).length : 0),
        [settled, delimiter, trimItems, removeEmpty],
    );
    const example = delimiter === 'line' ? EXAMPLE : EXAMPLE.split('\n').join(separator.join);

    const flags = [
        { label: 'Case sensitive', checked: caseSensitive, set: setCaseSensitive },
        { label: 'Remove duplicates', checked: removeDuplicates, set: setRemoveDuplicates },
        { label: 'Trim items', checked: trimItems, set: setTrimItems },
        { label: 'Remove empty', checked: removeEmpty, set: setRemoveEmpty },
    ];

    return (
        <Spread toolbar={<Choices legend="Order" name="sort-mode" value={mode} options={MODES} onChange={setMode} />}>
            <Leaf
                title="Your list"
                htmlFor="sorter-input"
                foot={`${charCount.toLocaleString()} characters, ${itemCount.toLocaleString()} ${itemCount === 1 ? 'item' : 'items'}`}
            >
                <Choices
                    legend="Items are separated by"
                    showLegend
                    name="sort-separator"
                    value={delimiter}
                    options={DELIMITER_OPTIONS}
                    onChange={setDelimiter}
                />
                <div className="flex flex-wrap gap-x-5">
                    {flags.map((flag) => (
                        <label key={flag.label} className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                            <input
                                type="checkbox"
                                checked={flag.checked}
                                onChange={(event) => flag.set(event.target.checked)}
                                className="size-[1.125rem] shrink-0 accent-primary"
                            />
                            {flag.label}
                        </label>
                    ))}
                </div>
                <textarea
                    id="sorter-input"
                    aria-label="Input text"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder={
                        delimiter === 'line'
                            ? 'Paste your list, one item per line'
                            : `Paste your list separated by ${separator.label.toLowerCase()}`
                    }
                    className="ruled"
                />
            </Leaf>
            <Leaf
                title={mode === 'original' ? 'Result' : 'Sorted'}
                actions={
                    result && (
                        <>
                            {mode === 'shuffle' && (
                                <button type="button" onClick={() => setRound(round + 1)} className="link-action">
                                    <Shuffle aria-hidden="true" weight="bold" className="size-4" />
                                    Shuffle again
                                </button>
                            )}
                            <CopyButton value={result.output} variant="default" />
                        </>
                    )
                }
                foot={
                    <>
                        {result && (
                            <p>
                                {result.count.toLocaleString()} {result.count === 1 ? 'item' : 'items'}
                                {removeDuplicates &&
                                    `, ${result.duplicates.toLocaleString()} ${result.duplicates === 1 ? 'duplicate' : 'duplicates'} removed`}
                            </p>
                        )}
                        <p>{MODES.find((option) => option.value === mode)?.description}</p>
                    </>
                }
            >
                {result ? (
                    <pre tabIndex={0} aria-label="Result" className="ruled break-words whitespace-pre-wrap">
                        {result.output}
                    </pre>
                ) : (
                    <Example
                        from={example}
                        to={mode === 'shuffle' ? 'the same items in a random order' : sortText(example, options).output}
                        onTry={() => setInput(example)}
                    />
                )}
            </Leaf>
        </Spread>
    );
}
