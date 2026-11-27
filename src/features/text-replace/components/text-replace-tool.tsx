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

  const fail = useCallback((message: string): void => {
    stopJob();
    setError(message);
    setOutput('');
    setMatchCount(0);
    toast.error(message);
  }, [stopJob]);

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
      () => fail('Stopped after 5 seconds. Simplify the pattern (nested quantifiers like (a+)+ are the usual cause) or use less text.'),
      TIMEOUT_MS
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
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-soft">
        {/* Options Bar */}
        <div className="p-4 border-b border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-2 mb-3">
            <ArrowsClockwise className="w-4 h-4 text-gray-500"  weight="duotone"/>
            <span className="text-sm font-semibold text-gray-800">
              Replace Options
            </span>
          </div>
          <div className="flex flex-wrap gap-3">
            {/* Search Field */}
            <div className="flex-1 min-w-[200px]">
              <label
                htmlFor="search-text"
                className="block text-xs font-medium text-gray-500 mb-1"
              >
                Search for
              </label>
              <input
                id="search-text"
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Text to find..."
                className="w-full px-3 py-2 text-sm text-gray-900 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-all placeholder:text-gray-400"
              />
            </div>
            {/* Replace Field */}
            <div className="flex-1 min-w-[200px]">
              <label
                htmlFor="replace-text"
                className="block text-xs font-medium text-gray-500 mb-1"
              >
                Replace with
              </label>
              <input
                id="replace-text"
                type="text"
                value={replaceText}
                onChange={(e) => setReplaceText(e.target.value)}
                placeholder="Replacement text..."
                className="w-full px-3 py-2 text-sm text-gray-900 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-all placeholder:text-gray-400"
              />
            </div>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-xs text-error-600 break-words">
              {error}
            </p>
          )}
          {useRegex && (
            <p className="mt-2 text-xs text-gray-500">
              Use $1 or $&amp; for matched groups and \n or \t in the replacement. ^ and $ match at line breaks.
            </p>
          )}
          {/* Toggle Options */}
          <div className="flex flex-wrap gap-2 mt-3">
            <button
              onClick={() => setCaseSensitive(!caseSensitive)}
              aria-pressed={caseSensitive}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-lg border transition-all duration-200',
                caseSensitive
                  ? 'bg-primary-500 text-white border-primary-500 shadow-sm'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:text-gray-800'
              )}
            >
              Case Sensitive
            </button>
            <button
              onClick={() => setReplaceAll(!replaceAll)}
              aria-pressed={replaceAll}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-lg border transition-all duration-200',
                replaceAll
                  ? 'bg-primary-500 text-white border-primary-500 shadow-sm'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:text-gray-800'
              )}
            >
              Replace All
            </button>
            <button
              onClick={() => setUseRegex(!useRegex)}
              aria-pressed={useRegex}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-lg border transition-all duration-200',
                useRegex
                  ? 'bg-primary-500 text-white border-primary-500 shadow-sm'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:text-gray-800'
              )}
            >
              Use Regex
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-0">
          {/* Input Panel */}
          <div className="p-5 border-b md:border-b-0 md:border-r border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <label
                htmlFor="replace-input"
                className="text-sm font-semibold text-gray-800"
              >
                Input
              </label>
              <button
                onClick={handleClear}
                disabled={!input && !searchText && !replaceText}
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all',
                  input || searchText || replaceText
                    ? 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                    : 'text-gray-300 cursor-not-allowed'
                )}
              >
                <Trash className="w-3.5 h-3.5"  weight="duotone"/>
                Clear
              </button>
            </div>
            <textarea
              id="replace-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type or paste your text here..."
              className="w-full h-56 p-3 text-sm text-gray-900 bg-gray-50 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 transition-all placeholder:text-gray-400"
            />
            <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
              <span>{input.length} characters</span>
              <span>{countWords(input)} words</span>
            </div>
            <button
              onClick={handleReplace}
              disabled={!input || !searchText || isRunning}
              className={cn(
                'w-full mt-3 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200',
                input && searchText && !isRunning
                  ? 'bg-primary-500 text-white hover:bg-primary-600 shadow-sm'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              )}
            >
              <Play className="w-4 h-4"  weight="duotone"/>
              {isRunning ? 'Replacing...' : 'Replace'}
            </button>
          </div>

          {/* Output Panel */}
          <div className="p-5 bg-gray-50/30">
            <div className="flex items-center justify-between mb-3">
              <label
                htmlFor="replace-output"
                className="text-sm font-semibold text-gray-800"
              >
                Output
                {matchCount > 0 && (
                  <span className="ml-2 text-xs font-normal text-gray-400">
                    {matchCount} replacement{matchCount > 1 ? 's' : ''} made
                  </span>
                )}
              </label>
              <button
                onClick={handleCopy}
                disabled={!output}
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all',
                  copied
                    ? 'text-success-600 bg-success-50'
                    : output
                      ? 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                      : 'text-gray-300 cursor-not-allowed'
                )}
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5"  weight="duotone"/>
                ) : (
                  <Copy className="w-3.5 h-3.5"  weight="duotone"/>
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <textarea
              id="replace-output"
              value={output}
              readOnly
              placeholder="Replaced text will appear here..."
              className="w-full h-56 p-3 text-sm text-gray-900 bg-white border border-gray-200 rounded-xl resize-none focus:outline-none placeholder:text-gray-400"
            />
            <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
              <span>{output.length} characters</span>
              <span>{countWords(output)} words</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
