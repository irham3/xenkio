'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { Copy, Check, Trash, Play, ArrowsClockwise } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { countWords } from '@/features/word-counter/lib/text-stats';
import type { ReplaceRequest, ReplaceResponse } from '../lib/replace';

// A pattern with catastrophic backtracking never finishes, so the worker gets a deadline.
const TIMEOUT_MS = 5000;

export function TextReplaceTool() {
    const [input, setInput] = useState<string>('');
    const [searchText, setSearchText] = useState<string>('');
    const [replaceText, setReplaceText] = useState<string>('');
    const [output, setOutput] = useState<string>('');
    const [copied, setCopied] = useState<boolean>(false);
    const [useRegex, setUseRegex] = useState<boolean>(false);
    const [caseSensitive, setCaseSensitive] = useState<boolean>(true);
    const [replaceAll, setReplaceAll] = useState<boolean>(true);
    const [matchCount, setMatchCount] = useState<number>(0);
    const [error, setError] = useState<string>('');
    const [isRunning, setIsRunning] = useState<boolean>(false);
    const jobRef = useRef<{ worker: Worker; timer: number } | null>(null);

    const stopJob = useCallback((): void => {
        const job = jobRef.current;
        if (!job) return;
        window.clearTimeout(job.timer);
        job.worker.terminate();
        jobRef.current = null;
        setIsRunning(false);
    }, []);

    useEffect(() => stopJob, [stopJob]);

    const fail = useCallback(
        (message: string): void => {
            stopJob();
            setError(message);
            setOutput('');
            setMatchCount(0);
            toast.error(message);
        },
        [stopJob],
    );

    const handleReplace = useCallback((): void => {
        if (!input) {
            toast.error('Please enter some text first');
            return;
        }
        if (!searchText) {
            toast.error('Please enter a search term');
            return;
        }
        stopJob();
        setError('');
        setIsRunning(true);

        const worker = new Worker(new URL('../lib/replace.worker.ts', import.meta.url));
        const timer = window.setTimeout(
            () =>
                fail(
                    'Stopped after 5 seconds. Simplify the pattern (nested quantifiers like (a+)+ are the usual cause) or use less text.',
                ),
            TIMEOUT_MS,
        );
        jobRef.current = { worker, timer };

        worker.onmessage = (event: MessageEvent<ReplaceResponse>) => {
            const response = event.data;
            if (!response.ok) {
                fail(response.error);
                return;
            }
            stopJob();
            setOutput(response.result);
            setMatchCount(response.count);
            if (response.count > 0) {
                toast.success(`Replaced ${response.count} occurrence${response.count > 1 ? 's' : ''}`);
            } else {
                toast.info('No matches found');
            }
        };
        worker.onerror = () => fail('Replace failed. The text may be too large for this browser.');

        const request: ReplaceRequest = {
            text: input,
            search: searchText,
            replacement: replaceText,
            useRegex,
            caseSensitive,
            replaceAll,
        };
        worker.postMessage(request);
    }, [input, searchText, replaceText, useRegex, caseSensitive, replaceAll, stopJob, fail]);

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
        stopJob();
        setError('');
        setInput('');
        setSearchText('');
        setReplaceText('');
        setOutput('');
        setMatchCount(0);
    }, [stopJob]);

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                {/* Options Bar */}
                <div className="border-b border-gray-200 p-4 sm:p-5">
                    <div className="flex items-center gap-2 mb-3">
                        <ArrowsClockwise className="w-4 h-4 text-gray-500" weight="duotone" />
                        <span className="text-sm font-semibold text-ink">Replace options</span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        {/* Search Field */}
                        <div className="min-w-[min(200px,100%)] flex-1">
                            <label htmlFor="search-text" className="mb-1 block text-sm font-medium text-ink">
                                Search for
                            </label>
                            <input
                                id="search-text"
                                type="text"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                placeholder="Text to find..."
                                className="field text-sm"
                            />
                        </div>
                        {/* Replace Field */}
                        <div className="min-w-[min(200px,100%)] flex-1">
                            <label htmlFor="replace-text" className="mb-1 block text-sm font-medium text-ink">
                                Replace with
                            </label>
                            <input
                                id="replace-text"
                                type="text"
                                value={replaceText}
                                onChange={(e) => setReplaceText(e.target.value)}
                                placeholder="Replacement text..."
                                className="field text-sm"
                            />
                        </div>
                    </div>
                    {error && (
                        <p role="alert" className="mt-2 text-xs text-error-600 break-words">
                            {error}
                        </p>
                    )}
                    {useRegex && (
                        <p className="mt-2 text-xs text-gray-600">
                            Replacement accepts $1, $&amp;, \n and \t; ^ and $ match per line
                        </p>
                    )}
                    {/* Toggle Options */}
                    <div className="flex flex-wrap gap-2 mt-3">
                        <button
                            onClick={() => setCaseSensitive(!caseSensitive)}
                            aria-pressed={caseSensitive}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                        >
                            Case sensitive
                        </button>
                        <button
                            onClick={() => setReplaceAll(!replaceAll)}
                            aria-pressed={replaceAll}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                        >
                            Replace all
                        </button>
                        <button
                            onClick={() => setUseRegex(!useRegex)}
                            aria-pressed={useRegex}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                        >
                            Use regex
                        </button>
                    </div>
                </div>

                <div className="grid lg:grid-cols-2">
                    {/* Input Panel */}
                    <div className="min-w-0 border-b border-gray-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
                            <label htmlFor="replace-input" className="text-sm font-semibold text-ink">
                                Input
                            </label>
                            <button
                                onClick={handleClear}
                                disabled={!input && !searchText && !replaceText}
                                className="btn-secondary gap-1.5 px-4 text-sm"
                            >
                                <Trash className="w-3.5 h-3.5" weight="duotone" />
                                Clear
                            </button>
                        </div>
                        <textarea
                            id="replace-input"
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
                            onClick={handleReplace}
                            disabled={!input || !searchText || isRunning}
                            className="btn-primary mt-3 w-full text-sm"
                        >
                            <Play className="w-4 h-4" weight="duotone" />
                            {isRunning ? 'Replacing...' : 'Replace'}
                        </button>
                    </div>

                    {/* Output Panel */}
                    <div className="min-w-0 p-4 sm:p-5">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
                            <label htmlFor="replace-output" className="text-sm font-semibold text-ink">
                                Output
                                {matchCount > 0 && (
                                    <span className="ml-2 text-xs font-normal text-gray-600">
                                        {matchCount} replacement{matchCount > 1 ? 's' : ''} made
                                    </span>
                                )}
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
                            id="replace-output"
                            value={output}
                            readOnly
                            placeholder="Replaced text will appear here..."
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
