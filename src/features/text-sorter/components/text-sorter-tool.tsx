'use client';

import { useMemo, useState, useCallback, useSyncExternalStore } from 'react';
import {
    Copy,
    Check,
    Trash,
    SortAscending,
    SortDescending,
    ArrowsDownUp,
    Shuffle,
    Ruler,
    Hash,
    TextAa,
    ListNumbers,
    List,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { DELIMITERS, sortText, splitItems, type Delimiter, type SortMode } from '../lib/sort-utils';

interface ModeOption {
    id: SortMode;
    label: string;
    description: string;
    icon: React.ReactNode;
}

const MODES: ModeOption[] = [
    {
        id: 'original',
        label: 'Keep order',
        description: 'Do not sort; the first occurrence of each entry keeps its place',
        icon: <List className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'alpha-asc',
        label: 'A → Z',
        description: 'Alphabetical order, ascending',
        icon: <SortAscending className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'alpha-desc',
        label: 'Z → A',
        description: 'Alphabetical order, descending',
        icon: <SortDescending className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'natural-asc',
        label: 'Natural ↑',
        description: 'Natural order (e.g. item2 before item10), ascending',
        icon: <ListNumbers className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'natural-desc',
        label: 'Natural ↓',
        description: 'Natural order (e.g. item10 before item2), descending',
        icon: <ListNumbers className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'numeric-asc',
        label: 'Numeric ↑',
        description: 'Sort by the first number in each entry, smallest first',
        icon: <Hash className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'numeric-desc',
        label: 'Numeric ↓',
        description: 'Sort by the first number in each entry, largest first',
        icon: <Hash className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'length-asc',
        label: 'Length ↑',
        description: 'Shortest entries first',
        icon: <Ruler className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'length-desc',
        label: 'Length ↓',
        description: 'Longest entries first',
        icon: <Ruler className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'reverse',
        label: 'Reverse',
        description: 'Reverse the current order of entries',
        icon: <ArrowsDownUp className="w-4 h-4" weight="bold" />,
    },
    {
        id: 'shuffle',
        label: 'Shuffle',
        description: 'Random order (Fisher–Yates shuffle)',
        icon: <Shuffle className="w-4 h-4" weight="bold" />,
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

function TextSorter({ dedupe }: { dedupe: boolean }) {
    const [input, setInput] = useState('');
    const [output, setOutput] = useState('');
    const [mode, setMode] = useState<SortMode>(dedupe ? 'original' : 'alpha-asc');
    const [delimiter, setDelimiter] = useState<Delimiter>('line');
    const [caseSensitive, setCaseSensitive] = useState(dedupe);
    const [removeDuplicates, setRemoveDuplicates] = useState(dedupe);
    const [trimItems, setTrimItems] = useState(true);
    const [removeEmpty, setRemoveEmpty] = useState(!dedupe);
    const [copied, setCopied] = useState(false);

    const activeDelim = useMemo(() => DELIMITERS.find((d) => d.id === delimiter) ?? DELIMITERS[0], [delimiter]);

    const handleSort = useCallback(() => {
        if (!input.trim()) {
            toast.error('Please enter some text first');
            return;
        }
        const result = sortText(input, {
            mode,
            delimiter,
            caseSensitive,
            removeDuplicates,
            trimItems,
            removeEmpty,
        });
        setOutput(result.output);
        const removed = removeDuplicates
            ? `, ${result.duplicates} ${result.duplicates === 1 ? 'duplicate' : 'duplicates'} removed`
            : '';
        toast.success(`${result.count} ${result.count === 1 ? 'item' : 'items'}${removed}`);
    }, [input, mode, delimiter, caseSensitive, removeDuplicates, trimItems, removeEmpty]);

    const handleCopy = useCallback(async () => {
        if (!output) return;
        try {
            await navigator.clipboard.writeText(output);
            setCopied(true);
            toast.success('Copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    }, [output]);

    const handleClear = useCallback(() => {
        setInput('');
        setOutput('');
    }, []);

    const charCount = input.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ').length;
    const itemCount = useMemo(
        () => (input ? splitItems(input, { delimiter, trimItems, removeEmpty }).length : 0),
        [input, delimiter, trimItems, removeEmpty],
    );

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Mode Selector */}
                <div className="border-b border-gray-200 p-4 sm:p-5">
                    <Label className="text-sm font-semibold text-ink mb-3 block">Order</Label>
                    <div className="flex flex-wrap gap-2">
                        {MODES.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                aria-pressed={mode === m.id}
                                onClick={() => setMode(m.id)}
                                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                            >
                                {m.icon}
                                <span>{m.label}</span>
                            </button>
                        ))}
                    </div>
                    <p className="text-xs text-gray-600 mt-2">{MODES.find((m) => m.id === mode)?.description}</p>
                </div>

                {/* Options Row */}
                <div className="grid gap-4 border-b border-gray-200 p-4 sm:p-5 lg:grid-cols-2">
                    {/* Delimiter */}
                    <div>
                        <Label className="text-sm font-semibold text-ink mb-2 block">Separator</Label>
                        <div className="flex flex-wrap gap-2">
                            {DELIMITERS.map((d) => (
                                <button
                                    key={d.id}
                                    type="button"
                                    aria-pressed={delimiter === d.id}
                                    onClick={() => setDelimiter(d.id)}
                                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                                >
                                    {d.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Flags */}
                    <div>
                        <Label className="text-sm font-semibold text-ink mb-2 block">Options</Label>
                        <div className="flex flex-wrap gap-x-5">
                            <label className="flex min-h-11 cursor-pointer select-none items-center gap-2 text-sm text-ink">
                                <input
                                    type="checkbox"
                                    checked={caseSensitive}
                                    onChange={(e) => setCaseSensitive(e.target.checked)}
                                    className="h-5 w-5 shrink-0 accent-primary"
                                />
                                <span className="inline-flex items-center gap-1">
                                    <TextAa className="w-3 h-3" weight="bold" /> Case sensitive
                                </span>
                            </label>
                            <label className="flex min-h-11 cursor-pointer select-none items-center gap-2 text-sm text-ink">
                                <input
                                    type="checkbox"
                                    checked={removeDuplicates}
                                    onChange={(e) => setRemoveDuplicates(e.target.checked)}
                                    className="h-5 w-5 shrink-0 accent-primary"
                                />
                                Remove duplicates
                            </label>
                            <label className="flex min-h-11 cursor-pointer select-none items-center gap-2 text-sm text-ink">
                                <input
                                    type="checkbox"
                                    checked={trimItems}
                                    onChange={(e) => setTrimItems(e.target.checked)}
                                    className="h-5 w-5 shrink-0 accent-primary"
                                />
                                Trim items
                            </label>
                            <label className="flex min-h-11 cursor-pointer select-none items-center gap-2 text-sm text-ink">
                                <input
                                    type="checkbox"
                                    checked={removeEmpty}
                                    onChange={(e) => setRemoveEmpty(e.target.checked)}
                                    className="h-5 w-5 shrink-0 accent-primary"
                                />
                                Remove empty
                            </label>
                        </div>
                    </div>
                </div>

                {/* Input / Output Panels */}
                <div className="grid lg:grid-cols-2">
                    {/* Input Panel */}
                    <div className="min-w-0 border-b border-gray-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
                        <div className="space-y-3">
                            <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
                                <Label className="text-sm font-semibold text-ink">Input</Label>
                                <Button variant="outline" onClick={handleClear} disabled={!input} className="gap-1.5">
                                    <Trash className="w-3 h-3" weight="bold" />
                                    Clear
                                </Button>
                            </div>
                            <textarea
                                aria-label="Input text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder={
                                    delimiter === 'line'
                                        ? 'Paste your list, one item per line...'
                                        : `Paste your list separated by ${activeDelim.label.toLowerCase()}...`
                                }
                                className="field h-64 resize-y text-sm leading-relaxed lg:h-72 font-mono"
                            />
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                                <span>{charCount} characters</span>
                                <span aria-hidden="true" className="h-3 w-px bg-gray-200" />
                                <span>
                                    {itemCount} {itemCount === 1 ? 'item' : 'items'}
                                </span>
                            </div>
                            <button
                                onClick={handleSort}
                                disabled={!input.trim()}
                                className="btn-primary mt-3 w-full text-sm"
                            >
                                <SortAscending className="w-4 h-4" weight="bold" />
                                {mode === 'original' ? 'Apply' : 'Sort'}
                            </button>
                        </div>
                    </div>

                    {/* Output Panel */}
                    <div className="min-w-0 p-4 sm:p-5">
                        <div className="space-y-3">
                            <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
                                <Label className="text-sm font-semibold text-ink">Output</Label>
                                <Button
                                    variant="outline"
                                    onClick={handleCopy}
                                    disabled={!output}
                                    className={cn('gap-1.5', copied && 'text-success-700')}
                                >
                                    {copied ? (
                                        <Check className="w-3 h-3" weight="bold" />
                                    ) : (
                                        <Copy className="w-3 h-3" weight="bold" />
                                    )}
                                    {copied ? 'Copied' : 'Copy'}
                                </Button>
                            </div>
                            <textarea
                                aria-label="Output"
                                value={output}
                                readOnly
                                placeholder="The result will appear here..."
                                className="field h-64 resize-y text-sm leading-relaxed lg:h-72 font-mono bg-washi"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
