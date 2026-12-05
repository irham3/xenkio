'use client';

import { useCallback, useState } from 'react';
import { BracketsCurly, Check, Copy, Play, TextT, Trash } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { addAffixes, type AffixMode } from '../lib/affix';

function countCharacters(text: string): number {
    return text.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ' ').length;
}

function countWords(text: string): number {
    if (!text.trim()) return 0;
    return text.trim().split(/\s+/).length;
}

function countLines(text: string): number {
    if (!text) return 0;
    return text.replace(/\n$/, '').split('\n').length;
}

export function TextAffixerTool() {
    const [input, setInput] = useState('');
    const [prefix, setPrefix] = useState('');
    const [suffix, setSuffix] = useState('');
    const [mode, setMode] = useState<AffixMode>('lines');
    const [skipEmptyLines, setSkipEmptyLines] = useState(true);
    const [output, setOutput] = useState('');
    const [affectedCount, setAffectedCount] = useState(0);
    const [copied, setCopied] = useState(false);

    const handleAffix = useCallback((): void => {
        if (!input) {
            toast.error('Enter some text first');
            return;
        }

        if (!prefix && !suffix) {
            toast.error('Add a prefix, suffix, or both');
            return;
        }

        const result = addAffixes(input, prefix, suffix, mode, skipEmptyLines);
        setOutput(result.output);
        setAffectedCount(result.affectedCount);
        toast.success(
            mode === 'whole'
                ? 'Text affixed'
                : `Affixed ${result.affectedCount} line${result.affectedCount === 1 ? '' : 's'}`,
        );
    }, [input, mode, prefix, skipEmptyLines, suffix]);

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
        setPrefix('');
        setSuffix('');
        setOutput('');
        setAffectedCount(0);
        setCopied(false);
    }, []);

    const canAffix = input.length > 0 && (prefix.length > 0 || suffix.length > 0);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                <div className="border-b border-gray-200 p-4 sm:p-5">
                    <div className="mb-3 flex items-center gap-2">
                        <BracketsCurly className="h-4 w-4 text-gray-500" weight="duotone" />
                        <span className="text-sm font-semibold text-ink">Affix options</span>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                        <div>
                            <label htmlFor="affix-prefix" className="mb-1 block text-sm font-medium text-ink">
                                Prefix
                            </label>
                            <input
                                id="affix-prefix"
                                type="text"
                                value={prefix}
                                onChange={(event) => setPrefix(event.target.value)}
                                placeholder="Text to add before..."
                                className="field text-sm"
                            />
                        </div>
                        <div>
                            <label htmlFor="affix-suffix" className="mb-1 block text-sm font-medium text-ink">
                                Suffix
                            </label>
                            <input
                                id="affix-suffix"
                                type="text"
                                value={suffix}
                                onChange={(event) => setSuffix(event.target.value)}
                                placeholder="Text to add after..."
                                className="field text-sm"
                            />
                        </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                        <button
                            type="button"
                            aria-pressed={mode === 'lines'}
                            onClick={() => setMode('lines')}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                        >
                            <TextT className="h-3.5 w-3.5" weight="duotone" />
                            Each line
                        </button>
                        <button
                            type="button"
                            aria-pressed={mode === 'whole'}
                            onClick={() => setMode('whole')}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                        >
                            <BracketsCurly className="h-3.5 w-3.5" weight="duotone" />
                            Whole text
                        </button>
                        <label
                            className={cn(
                                'flex min-h-11 items-center gap-2 px-2 text-sm text-ink',
                                mode === 'whole' ? 'cursor-not-allowed opacity-45' : 'cursor-pointer',
                            )}
                        >
                            <input
                                type="checkbox"
                                checked={skipEmptyLines}
                                onChange={(event) => setSkipEmptyLines(event.target.checked)}
                                disabled={mode === 'whole'}
                                className="h-5 w-5 shrink-0 accent-primary"
                            />
                            Skip empty lines
                        </label>
                    </div>
                </div>

                <div className="grid lg:grid-cols-2">
                    <div className="min-w-0 border-b border-gray-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
                            <label htmlFor="affix-input" className="text-sm font-semibold text-ink">
                                Input
                            </label>
                            <button
                                type="button"
                                onClick={handleClear}
                                disabled={!input && !prefix && !suffix}
                                className="btn-secondary gap-1.5 px-4 text-sm"
                            >
                                <Trash className="h-3.5 w-3.5" weight="duotone" />
                                Clear
                            </button>
                        </div>
                        <textarea
                            id="affix-input"
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                            placeholder="Type or paste text..."
                            className="field h-64 resize-y text-sm leading-relaxed"
                        />
                        <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-gray-600">
                            <span>{countCharacters(input)} characters</span>
                            <span>{countWords(input)} words</span>
                            <span>{countLines(input)} lines</span>
                        </div>
                        <button
                            type="button"
                            onClick={handleAffix}
                            disabled={!canAffix}
                            className="btn-primary mt-3 w-full text-sm"
                        >
                            <Play className="h-4 w-4" weight="duotone" />
                            Add prefix/suffix
                        </button>
                    </div>

                    <div className="min-w-0 p-4 sm:p-5">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
                            <label htmlFor="affix-output" className="text-sm font-semibold text-ink">
                                Output
                                {output && (
                                    <span className="ml-2 text-xs font-normal text-gray-600">
                                        {mode === 'whole'
                                            ? '1 block updated'
                                            : `${affectedCount} line${affectedCount === 1 ? '' : 's'} updated`}
                                    </span>
                                )}
                            </label>
                            <button
                                type="button"
                                onClick={handleCopy}
                                disabled={!output}
                                className={cn('btn-secondary gap-1.5 px-4 text-sm', copied && 'text-success-700')}
                            >
                                {copied ? (
                                    <Check className="h-3.5 w-3.5" weight="duotone" />
                                ) : (
                                    <Copy className="h-3.5 w-3.5" weight="duotone" />
                                )}
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                        <textarea
                            id="affix-output"
                            value={output}
                            readOnly
                            placeholder="Affixed text appears here..."
                            className="field h-64 resize-y text-sm leading-relaxed bg-washi"
                        />
                        <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-gray-600">
                            <span>{countCharacters(output)} characters</span>
                            <span>{countWords(output)} words</span>
                            <span>{countLines(output)} lines</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
