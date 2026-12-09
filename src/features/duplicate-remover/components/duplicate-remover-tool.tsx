'use client';

import { useState, useCallback, useMemo } from 'react';
import {
    Copy,
    Check,
    Trash,
    TextT,
    TextAlignLeft,
    FunnelSimple,
    SortAscending,
    Play,
} from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { removeDuplicates, type DedupeOptions } from '../lib/remove-duplicates';

export function DuplicateRemoverTool() {
    const [input, setInput] = useState('');
    const [copied, setCopied] = useState(false);
    const [options, setOptions] = useState<DedupeOptions>({
        caseSensitive: true,
        trimWhitespace: true,
        removeEmptyLines: false,
        sortOutput: false,
    });

    // `source` changes only on Remove; toggling an option recomputes the result.
    const [source, setSource] = useState('');
    const result = useMemo(() => removeDuplicates(source, options), [source, options]);

    const handleRemove = useCallback(() => {
        if (!input.trim()) {
            toast.error('Please enter some text first');
            return;
        }
        setSource(input);
    }, [input]);

    const toggleOption = useCallback((key: keyof DedupeOptions) => {
        setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
    }, []);

    const handleCopy = useCallback(async () => {
        if (!result.output) return;
        try {
            await navigator.clipboard.writeText(result.output);
            setCopied(true);
            toast.success('Output copied to clipboard');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy to clipboard');
        }
    }, [result.output]);

    const handleClear = useCallback(() => {
        setInput('');
        setSource('');
    }, []);

    const optionItems: { key: keyof DedupeOptions; label: string; icon: React.ReactNode }[] = [
        { key: 'caseSensitive', label: 'Case sensitive', icon: <TextT className="w-3.5 h-3.5" weight="bold" /> },
        {
            key: 'trimWhitespace',
            label: 'Trim whitespace',
            icon: <TextAlignLeft className="w-3.5 h-3.5" weight="bold" />,
        },
        {
            key: 'removeEmptyLines',
            label: 'Remove empty lines',
            icon: <FunnelSimple weight="bold" className="w-3.5 h-3.5" />,
        },
        { key: 'sortOutput', label: 'Sort output', icon: <SortAscending weight="bold" className="w-3.5 h-3.5" /> },
    ];

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Options Bar */}
                <div className="border-b border-gray-200 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center gap-3">
                        <Label className="text-sm font-semibold text-ink mr-1">Options</Label>
                        {optionItems.map(({ key, label, icon }) => (
                            <button
                                key={key}
                                onClick={() => toggleOption(key)}
                                aria-pressed={options[key]}
                                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                            >
                                {icon}
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Main Content */}
                <div className="grid lg:grid-cols-2">
                    {/* Input */}
                    <div className="min-w-0 border-b border-gray-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
                        <div className="space-y-3">
                            <Label className="flex min-h-11 items-center text-sm font-semibold text-ink">Input</Label>
                            <textarea
                                aria-label="Input"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Paste your text here..."
                                className="field h-64 resize-y text-sm leading-relaxed lg:h-80 font-mono"
                            />
                            <button
                                onClick={handleRemove}
                                disabled={!input.trim()}
                                className="btn-primary mt-3 w-full text-sm"
                            >
                                <Play className="w-4 h-4" weight="bold" />
                                Remove duplicates
                            </button>
                        </div>
                    </div>

                    {/* Output */}
                    <div className="min-w-0 p-4 sm:p-5">
                        <div className="space-y-3">
                            <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
                                <Label className="text-sm font-semibold text-ink">Output</Label>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={handleClear}
                                        disabled={!input}
                                        className="gap-1.5"
                                    >
                                        <Trash className="w-3 h-3" weight="bold" />
                                        Clear
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={handleCopy}
                                        disabled={!result.output}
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
                            </div>
                            <textarea
                                aria-label="Output"
                                value={result.output}
                                readOnly
                                placeholder="Unique lines will appear here..."
                                className="field h-64 resize-y text-sm leading-relaxed lg:h-80 font-mono bg-washi"
                            />
                        </div>
                    </div>
                </div>

                {/* Stats Bar */}
                <div className="border-t border-gray-200 px-4 py-3 sm:px-5">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-gray-600">
                        <span>
                            Total lines: <strong className="font-semibold text-ink">{result.totalLines}</strong>
                        </span>
                        <span>
                            Unique lines: <strong className="font-semibold text-ink">{result.uniqueLines}</strong>
                        </span>
                        <span>
                            Duplicates removed:{' '}
                            <strong className="font-semibold text-ink">{result.duplicatesRemoved}</strong>
                        </span>
                        {result.emptyRemoved > 0 && (
                            <span>
                                Empty lines removed:{' '}
                                <strong className="font-semibold text-ink">{result.emptyRemoved}</strong>
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
