'use client';

import { useMemo, useRef, useState, KeyboardEvent } from 'react';
import { toast } from 'sonner';
import { Choices, ErrorSlip } from '@/components/tools/spread';
import { useHttpStatusChecker } from '../hooks/use-http-status-checker';
import type { CheckMethod, StatusCheckResult } from '../types';

/** The ink each family of status codes is stamped in. */
const STATUS_CLASSES: Record<StatusCheckResult['statusClass'], { ink: string; label: string; meaning: string }> = {
    '1xx': { ink: 'text-[#0b4a6f]', label: 'Informational', meaning: 'Wait, the server is still working' },
    '2xx': { ink: 'text-[#17663a]', label: 'Success', meaning: 'The page was returned' },
    '3xx': { ink: 'text-[#8a4b08]', label: 'Redirection', meaning: 'It moved, follow the new address' },
    '4xx': { ink: 'text-[#a8261b]', label: 'Client error', meaning: 'The request was wrong or not allowed' },
    '5xx': { ink: 'text-[#5b2333]', label: 'Server error', meaning: 'The server failed to answer' },
};

const QUICK_EXAMPLES = ['https://example.com', 'http://github.com', 'https://example.com/missing-page'];

const METHODS: Record<CheckMethod, { label: string; disclosure: string }> = {
    server: {
        label: 'Xenkio checker',
        disclosure:
            'The URL goes to Xenkio’s own server function, not to a third-party checker. It requests the site for you and returns only statuses and headers. Cloudflare hosts it and sees your IP address, as for any page here. Do not enter private or tokenised links.',
    },
    browser: {
        label: 'Direct from browser',
        disclosure:
            'Contacts only the site you enter. Needs a site that allows cross-origin requests, and hides redirect steps and most headers.',
    },
};

function formatHeaders(headers: StatusCheckResult['headers']) {
    return headers.map((header) => `${header.name}: ${header.value}`).join('\n');
}

export function HttpStatusCheckerTool() {
    const { state, check, reset } = useHttpStatusChecker();
    const [method, setMethod] = useState<CheckMethod>('server');
    const [inputValue, setInputValue] = useState('');
    const [copiedHeaders, setCopiedHeaders] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const result = state.result;
    const status = result ? STATUS_CLASSES[result.statusClass] : null;
    const headersText = useMemo(() => formatHeaders(result?.headers ?? []), [result?.headers]);

    const handleCheck = () => {
        setCopiedHeaders(false);
        check(inputValue, method);
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleCheck();
        }
    };

    const handleQuickExample = (url: string) => {
        setCopiedHeaders(false);
        setInputValue(url);
        check(url, method);
    };

    const handleReset = () => {
        setInputValue('');
        setCopiedHeaders(false);
        reset();
        inputRef.current?.focus();
    };

    const handleCopyHeaders = async () => {
        if (!headersText) return;
        try {
            await navigator.clipboard.writeText(headersText);
            setCopiedHeaders(true);
            window.setTimeout(() => setCopiedHeaders(false), 1500);
        } catch {
            toast.error('Could not copy to the clipboard');
        }
    };

    const isLoading = state.status === 'loading';
    const hasResult = state.status === 'success' && state.result;
    const hasError = state.status === 'error';

    return (
        <div className="space-y-7">
            <div className="space-y-3">
                <label htmlFor="status-url" className="block text-xl font-semibold text-ink">
                    URL to check
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                        id="status-url"
                        ref={inputRef}
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="e.g. https://example.com"
                        autoComplete="off"
                        spellCheck={false}
                        className="field min-w-0 flex-1 font-mono text-lg"
                    />
                    <button
                        type="button"
                        onClick={handleCheck}
                        disabled={isLoading || !inputValue.trim()}
                        className="btn-primary px-8"
                    >
                        {isLoading ? 'Checking...' : 'Check'}
                    </button>
                </div>
                <Choices
                    legend="Check method"
                    name="status-method"
                    value={method}
                    options={(['server', 'browser'] as const).map((value) => ({ value, label: METHODS[value].label }))}
                    onChange={setMethod}
                />
                <p className="max-w-3xl text-[0.9375rem] text-pretty text-gray-600">{METHODS[method].disclosure}</p>
                <p className="flex flex-wrap items-center gap-x-4 text-gray-600">
                    Try
                    {QUICK_EXAMPLES.map((url) => (
                        <button
                            key={url}
                            type="button"
                            onClick={() => handleQuickExample(url)}
                            disabled={isLoading}
                            className="link-action break-all"
                        >
                            {url}
                        </button>
                    ))}
                </p>
            </div>

            {state.status === 'idle' && (
                <dl className="divide-y divide-dashed divide-gray-300 border-t border-dashed border-gray-300">
                    {Object.entries(STATUS_CLASSES).map(([code, entry]) => (
                        <div
                            key={code}
                            className="grid grid-cols-[4rem_1fr] gap-x-4 py-2.5 sm:grid-cols-[4rem_10rem_1fr]"
                        >
                            <dt className="font-mono text-lg font-semibold text-ink">{code}</dt>
                            <dd className="font-semibold text-ink">{entry.label}</dd>
                            <dd className="col-start-2 text-gray-600 sm:col-start-3">{entry.meaning}</dd>
                        </div>
                    ))}
                </dl>
            )}

            {hasError && !isLoading && (
                <div className="space-y-3">
                    <ErrorSlip>Check failed. {state.error}</ErrorSlip>
                    <button type="button" onClick={handleReset} className="btn-secondary">
                        Try again
                    </button>
                </div>
            )}

            {hasResult && result && status && (
                <div className="space-y-7">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
                        {/* The answer, rubber-stamped. */}
                        <div
                            className={`theme-fixed w-fit -rotate-3 rounded-2xl border-[6px] border-double border-current bg-[#fffdf6] px-6 py-3 text-center ${status.ink}`}
                        >
                            <p className="font-mono text-6xl font-bold">{result.statusCode}</p>
                            <p className="text-lg font-semibold">{result.statusText}</p>
                        </div>
                        <div className="min-w-0 space-y-1">
                            <h2 className="text-2xl font-semibold text-ink">
                                {result.statusCode} {result.statusText}
                            </h2>
                            <p className="text-gray-600">
                                {result.statusClass} {status.label}, checked by {METHODS[result.checkedVia].label}
                            </p>
                            <p className="font-mono break-all text-ink">{result.url}</p>
                        </div>
                    </div>

                    <dl className="divide-y divide-dashed divide-gray-300">
                        <div className="grid gap-x-4 py-2.5 sm:grid-cols-[12rem_1fr]">
                            <dt className="text-gray-600">Content-Type</dt>
                            <dd className="font-mono break-all text-ink">{result.contentType ?? '-'}</dd>
                        </div>
                        <div className="grid gap-x-4 py-2.5 sm:grid-cols-[12rem_1fr]">
                            <dt className="text-gray-600">Response time</dt>
                            <dd className="text-ink">
                                <span className="font-mono">
                                    {result.responseTime !== null ? `${result.responseTime} ms` : '-'}
                                </span>
                                <span className="block text-[0.9375rem] text-gray-600">
                                    {result.checkedVia === 'browser'
                                        ? 'Measured in your browser'
                                        : 'Total of each hop, measured by the Xenkio checker'}
                                </span>
                            </dd>
                        </div>
                        <div className="grid gap-x-4 py-2.5 sm:grid-cols-[12rem_1fr]">
                            <dt className="text-gray-600">Final URL</dt>
                            <dd className="font-mono break-all text-ink">
                                {result.finalUrl !== result.url ? result.finalUrl : 'No redirect'}
                            </dd>
                        </div>
                    </dl>

                    {result.redirects.length > 0 && (
                        <section className="space-y-2">
                            <h3 className="text-xl font-semibold text-ink">Redirect chain</h3>
                            <ol className="space-y-3">
                                {result.redirects.map((redirect, index) => (
                                    <li
                                        key={`${redirect.from}-${index}`}
                                        className="grid grid-cols-[3.5rem_1fr] gap-x-3 font-mono text-[0.9375rem] break-all"
                                    >
                                        <span className="text-lg font-semibold text-ink">
                                            {redirect.statusCode ?? '-'}
                                        </span>
                                        <span className="min-w-0">
                                            <span className="block text-gray-600">{redirect.from}</span>
                                            {redirect.to && <span className="block text-ink">→ {redirect.to}</span>}
                                            {redirect.duration !== null && (
                                                <span className="block text-gray-600">{redirect.duration} ms</span>
                                            )}
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        </section>
                    )}

                    <section className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-x-4">
                            <h3 className="text-xl font-semibold text-ink">Response headers</h3>
                            <button
                                type="button"
                                onClick={handleCopyHeaders}
                                disabled={!headersText}
                                className="btn-secondary"
                            >
                                {copiedHeaders ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                        <p className="text-gray-600">
                            {result.headers.length} header{result.headers.length === 1 ? '' : 's'}
                            {result.headerNote && `. ${result.headerNote}`}
                        </p>
                        {result.headers.length > 0 ? (
                            <div className="max-h-96 overflow-auto">
                                <table className="w-full text-left font-mono text-[0.9375rem]">
                                    <tbody>
                                        {result.headers.map((header, index) => (
                                            <tr
                                                key={`${header.name}-${index}`}
                                                className="border-b border-gray-200 align-top max-sm:block"
                                            >
                                                <th className="py-2 pr-4 font-semibold text-gray-600 max-sm:block sm:w-56">
                                                    {header.name}
                                                </th>
                                                <td className="py-2 break-all text-ink max-sm:block">{header.value}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-gray-600">No response headers exposed</p>
                        )}
                    </section>

                    {result.warnings.length > 0 && (
                        <ul className="space-y-1 bg-amber-50 px-4 py-3 text-amber-800">
                            {result.warnings.map((warning, index) => (
                                <li key={`${warning}-${index}`}>{warning}</li>
                            ))}
                        </ul>
                    )}

                    <button type="button" onClick={handleReset} className="link-action">
                        Check another URL
                    </button>
                </div>
            )}
        </div>
    );
}
