'use client';

import { useState, useCallback, useMemo } from 'react';
import { Copy, Check, Trash, Link, Play } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { countWords } from '@/features/word-counter/lib/text-stats';
import { generateSlug, type SeparatorType } from '../lib/slugify';

interface SeparatorOption {
    key: SeparatorType;
    label: string;
    example: string;
}

const SEPARATOR_OPTIONS: SeparatorOption[] = [
    { key: 'hyphen', label: 'Hyphen (-)', example: 'hello-world' },
    { key: 'underscore', label: 'Underscore (_)', example: 'hello_world' },
    { key: 'dot', label: 'Dot (.)', example: 'hello.world' },
];

export function SlugGeneratorTool() {
    const [input, setInput] = useState<string>('');
    const [separator, setSeparator] = useState<SeparatorType>('hyphen');
    const [lowercase, setLowercase] = useState<boolean>(true);
    const [maxLength, setMaxLength] = useState<number>(0);
    const [copied, setCopied] = useState<boolean>(false);
    // `source` changes only on Generate; changing an option updates the slug.
    const [source, setSource] = useState<string>('');
    const output = useMemo(
        () => generateSlug(source, separator, maxLength, lowercase),
        [source, separator, maxLength, lowercase],
    );

    const handleGenerate = useCallback((): void => {
        if (!input.trim()) {
            toast.error('Enter some text first');
            return;
        }
        setSource(input);
        if (!generateSlug(input, separator, maxLength, lowercase)) {
            toast.info('No letters or numbers to build a slug from');
        }
    }, [input, separator, maxLength, lowercase]);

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
                {/* Options Section */}
                <div className="border-b border-gray-200 p-4 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                        <Link className="w-4 h-4 text-gray-500" weight="duotone" />
                        <span className="text-sm font-semibold text-ink">Options</span>
                    </div>

                    {/* Separator */}
                    <div className="mb-3">
                        <span className="mb-1.5 block text-sm font-medium text-ink">Separator</span>
                        <div className="flex flex-wrap gap-1.5">
                            {SEPARATOR_OPTIONS.map((option) => (
                                <button
                                    key={option.key}
                                    onClick={() => setSeparator(option.key)}
                                    title={option.example}
                                    aria-pressed={separator === option.key}
                                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Lowercase & Max Length */}
                    <div className="flex flex-wrap items-center gap-4">
                        <label className="flex min-h-11 cursor-pointer select-none items-center gap-2 text-sm text-ink">
                            <input
                                type="checkbox"
                                checked={lowercase}
                                onChange={(e) => setLowercase(e.target.checked)}
                                className="h-5 w-5 shrink-0 accent-primary"
                            />
                            <span>Lowercase</span>
                        </label>

                        <div className="flex items-center gap-2">
                            <span className="text-sm text-ink">Max length</span>
                            <input
                                type="number"
                                aria-label="Max length"
                                min={0}
                                max={500}
                                value={maxLength}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === '') {
                                        setMaxLength(0);
                                        return;
                                    }
                                    setMaxLength(Math.max(0, parseInt(val) || 0));
                                }}
                                className="field w-24 text-sm"
                            />
                            <span className="text-xs text-gray-600">0 = no limit</span>
                        </div>
                    </div>
                </div>

                <div className="grid lg:grid-cols-2">
                    {/* Input Panel */}
                    <div className="min-w-0 border-b border-gray-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
                            <label htmlFor="slug-input" className="text-sm font-semibold text-ink">
                                Input
                            </label>
                            <button
                                onClick={handleClear}
                                disabled={!input}
                                className="btn-secondary gap-1.5 px-4 text-sm"
                            >
                                <Trash className="w-3.5 h-3.5" weight="duotone" />
                                Clear
                            </button>
                        </div>
                        <textarea
                            id="slug-input"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Enter a title or other text..."
                            className="field h-64 resize-y text-sm leading-relaxed"
                        />
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                            <span>{input.length} characters</span>
                            <span>{countWords(input)} words</span>
                        </div>
                        <button
                            onClick={handleGenerate}
                            disabled={!input.trim()}
                            className="btn-primary mt-3 w-full text-sm"
                        >
                            <Play className="w-4 h-4" weight="duotone" />
                            Generate slug
                        </button>
                    </div>

                    {/* Output Panel */}
                    <div className="min-w-0 p-4 sm:p-5">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
                            <label htmlFor="slug-output" className="text-sm font-semibold text-ink">
                                Output
                                <span className="ml-2 text-xs font-normal text-gray-600">
                                    {SEPARATOR_OPTIONS.find((o) => o.key === separator)?.label}
                                </span>
                            </label>
                            <button
                                onClick={handleCopy}
                                disabled={!output}
                                className={cn('btn-secondary gap-1.5 px-4 text-sm', copied && 'text-success-700')}
                            >
                                {copied ? (
                                    <Check className="w-3.5 h-3.5" weight="duotone" />
                                ) : (
                                    <Copy className="w-3.5 h-3.5" weight="duotone" />
                                )}
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                        <div id="slug-output" className="field flex h-64 items-start overflow-auto bg-washi text-sm">
                            {output ? (
                                <span className="font-mono text-sm break-all">{output}</span>
                            ) : (
                                <span className="text-gray-500">Your slug appears here</span>
                            )}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                            <span>{output.length} characters</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
