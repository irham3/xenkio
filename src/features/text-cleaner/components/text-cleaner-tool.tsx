'use client';

import { useState, useCallback, useMemo } from 'react';
import { Copy, Check, Trash, Play } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { useHandedText } from '@/components/tools/use-handed-text';
import { cn } from '@/lib/utils';
import { countWords } from '@/features/word-counter/lib/text-stats';
import { cleanText, type CleaningKey, type CleaningOptions } from '../lib/clean-text';

interface CleaningOption {
    key: CleaningKey;
    label: string;
    description: string;
}

const CLEANING_OPTIONS: CleaningOption[] = [
    { key: 'trimLines', label: 'Trim lines', description: 'Remove leading & trailing spaces from each line' },
    { key: 'multipleSpaces', label: 'Multiple spaces', description: 'Collapse multiple spaces into one' },
    { key: 'blankLines', label: 'Blank lines', description: 'Remove empty or whitespace-only lines' },
    { key: 'duplicateLines', label: 'Duplicate lines', description: 'Remove consecutive duplicate lines' },
    { key: 'trailingNewlines', label: 'Trailing newlines', description: 'Remove extra newlines at the end' },
    { key: 'tabs', label: 'Tabs to spaces', description: 'Convert tab characters to spaces' },
];

function countLines(text: string): number {
    if (!text) return 0;
    return text.split('\n').length;
}

export function TextCleanerTool() {
    const [input, setInput] = useState<string>('');
    // `source` changes only on Clean; toggling an option re-cleans it.
    const [source, setSource] = useState<string>('');
    const [copied, setCopied] = useState<boolean>(false);
    useHandedText(setInput);
    const [options, setOptions] = useState<CleaningOptions>({
        trimLines: true,
        multipleSpaces: true,
        blankLines: false,
        duplicateLines: false,
        trailingNewlines: true,
        tabs: false,
    });

    const output = useMemo(() => cleanText(source, options), [source, options]);

    const toggleOption = useCallback((key: CleaningKey): void => {
        setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
    }, []);

    const handleClean = useCallback((): void => {
        if (!input.trim()) {
            toast.error('Please enter some text first');
            return;
        }
        setSource(input);
        toast.success('Text cleaned');
    }, [input]);

    const handleCopy = useCallback(async (): Promise<void> => {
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

    const handleClear = useCallback((): void => {
        setInput('');
        setSource('');
    }, []);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Cleaning options */}
                <div className="border-b border-gray-200 p-4 sm:p-5">
                    <span className="mb-3 block text-sm font-semibold text-ink">Cleaning options</span>
                    <div className="flex flex-wrap gap-1.5">
                        {CLEANING_OPTIONS.map((option) => (
                            <button
                                key={option.key}
                                onClick={() => toggleOption(option.key)}
                                title={option.description}
                                aria-pressed={options[option.key]}
                                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid lg:grid-cols-2">
                    {/* Input Panel */}
                    <div className="min-w-0 border-b border-gray-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
                            <label htmlFor="cleaner-input" className="text-sm font-semibold text-ink">
                                Input
                            </label>
                            <button
                                onClick={handleClear}
                                disabled={!input}
                                className="btn-secondary gap-1.5 px-4 text-sm"
                            >
                                <Trash className="w-3.5 h-3.5" weight="bold" />
                                Clear
                            </button>
                        </div>
                        <textarea
                            id="cleaner-input"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Paste your messy text here..."
                            className="field h-64 resize-y text-sm leading-relaxed font-mono"
                        />
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                            <span>{input.length} characters</span>
                            <span>{countWords(input)} words</span>
                            <span>{countLines(input)} lines</span>
                        </div>
                        <button
                            onClick={handleClean}
                            disabled={!input.trim()}
                            className="btn-primary mt-3 w-full text-sm"
                        >
                            <Play className="w-4 h-4" weight="bold" />
                            Clean text
                        </button>
                    </div>

                    {/* Output Panel */}
                    <div className="min-w-0 p-4 sm:p-5">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
                            <label htmlFor="cleaner-output" className="text-sm font-semibold text-ink">
                                Output
                            </label>
                            <button
                                onClick={handleCopy}
                                disabled={!output}
                                className={cn('btn-secondary gap-1.5 px-4 text-sm', copied && 'text-success-700')}
                            >
                                {copied ? (
                                    <Check className="w-3.5 h-3.5" weight="bold" />
                                ) : (
                                    <Copy className="w-3.5 h-3.5" weight="bold" />
                                )}
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                        <textarea
                            id="cleaner-output"
                            value={output}
                            readOnly
                            placeholder="Cleaned text will appear here..."
                            className="field h-64 resize-y text-sm leading-relaxed font-mono bg-washi"
                        />
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                            <span>{output.length} characters</span>
                            <span>{countWords(output)} words</span>
                            <span>{countLines(output)} lines</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
