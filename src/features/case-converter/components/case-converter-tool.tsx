'use client';

import { useState, useCallback, useMemo } from 'react';
import { Copy, Check, Trash, TextT, Play } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { countWords } from '@/features/word-counter/lib/text-stats';
import { convertCase, type CaseType } from '../lib/convert-case';

interface CaseOption {
    key: CaseType;
    label: string;
    example: string;
}

const CASE_OPTIONS: CaseOption[] = [
    { key: 'uppercase', label: 'UPPERCASE', example: 'HELLO WORLD' },
    { key: 'lowercase', label: 'lowercase', example: 'hello world' },
    { key: 'title', label: 'Title Case', example: 'Hello World' },
    { key: 'sentence', label: 'Sentence case', example: 'Hello world' },
    { key: 'camel', label: 'camelCase', example: 'helloWorld' },
    { key: 'pascal', label: 'PascalCase', example: 'HelloWorld' },
    { key: 'snake', label: 'snake_case', example: 'hello_world' },
    { key: 'kebab', label: 'kebab-case', example: 'hello-world' },
    { key: 'constant', label: 'CONSTANT_CASE', example: 'HELLO_WORLD' },
    { key: 'dot', label: 'dot.case', example: 'hello.world' },
    { key: 'path', label: 'path/case', example: 'hello/world' },
    { key: 'alternating', label: 'aLtErNaTiNg', example: 'hElLo WoRlD' },
    { key: 'inverse', label: 'Inverse Case', example: 'hELLO wORLD' },
];

export function CaseConverterTool() {
    const [input, setInput] = useState<string>('');
    const [selectedCase, setSelectedCase] = useState<CaseType>('uppercase');
    const [copied, setCopied] = useState<boolean>(false);
    // The converted text follows the selected case; `source` changes only on Convert.
    const [source, setSource] = useState<string>('');
    const output = useMemo(() => convertCase(source, selectedCase), [source, selectedCase]);

    const handleConvert = useCallback((): void => {
        if (!input.trim()) {
            toast.error('Please enter some text first');
            return;
        }
        setSource(input);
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
                {/* Case Type Selector */}
                <div className="border-b border-gray-200 p-4 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                        <TextT className="w-4 h-4 text-gray-500" weight="duotone" />
                        <span className="text-sm font-semibold text-ink">Select case</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {CASE_OPTIONS.map((option) => (
                            <button
                                key={option.key}
                                onClick={() => setSelectedCase(option.key)}
                                title={option.example}
                                aria-pressed={selectedCase === option.key}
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
                            <label htmlFor="case-input" className="text-sm font-semibold text-ink">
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
                            id="case-input"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Type or paste your text here..."
                            className="field h-64 resize-y text-sm leading-relaxed"
                        />
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                            <span>{input.length} characters</span>
                            <span>{countWords(input)} words</span>
                        </div>
                        <button
                            onClick={handleConvert}
                            disabled={!input.trim()}
                            className="btn-primary mt-3 w-full text-sm"
                        >
                            <Play className="w-4 h-4" weight="duotone" />
                            Convert
                        </button>
                    </div>

                    {/* Output Panel */}
                    <div className="min-w-0 p-4 sm:p-5">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
                            <label htmlFor="case-output" className="text-sm font-semibold text-ink">
                                Output
                                <span className="ml-2 text-xs font-normal text-gray-600">
                                    {CASE_OPTIONS.find((o) => o.key === selectedCase)?.label}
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
                        <textarea
                            id="case-output"
                            value={output}
                            readOnly
                            placeholder="Converted text will appear here..."
                            className="field h-64 resize-y text-sm leading-relaxed bg-washi"
                        />
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                            <span>{output.length} characters</span>
                            <span>{countWords(output)} words</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
