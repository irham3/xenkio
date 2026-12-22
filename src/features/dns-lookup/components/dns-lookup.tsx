'use client';

import { useState, useRef, KeyboardEvent } from 'react';
import { toast } from 'sonner';
import { Choices, ErrorSlip } from '@/components/tools/spread';
import { useDnsLookup } from '../hooks/use-dns-lookup';
import { DNS_RECORD_TYPES, formatTtl, getTypeName } from '../lib/dns-utils';
import type { DnsRecordType } from '../types';

const RECORD_TYPE_DESCRIPTIONS: Record<DnsRecordType, string> = {
    A: 'IPv4 address',
    AAAA: 'IPv6 address',
    MX: 'Mail exchange',
    TXT: 'Text record',
    CNAME: 'Canonical name',
    NS: 'Name server',
    SOA: 'Start of authority',
    PTR: 'Pointer record',
};

/** An index card: a red rule under the heading, blue lines to the bottom. */
const CARD =
    'flex min-h-40 flex-col shadow-md text-[#0a1a2a] bg-[#fffdf6] bg-[repeating-linear-gradient(#fffdf6_0_23px,#c9dbe8_23px_24px)] bg-[position:0_48px]';

const QUICK_EXAMPLES = ['google.com', 'github.com', 'cloudflare.com', 'example.com'];

export function DnsLookup() {
    const { state, setRecordType, lookup, reset } = useDnsLookup();
    const [inputValue, setInputValue] = useState('');
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleLookup = () => {
        lookup(inputValue, state.recordType);
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleLookup();
        }
    };

    const handleTypeChange = (type: DnsRecordType) => {
        setRecordType(type);
        if (inputValue && state.status !== 'idle') {
            lookup(inputValue, type);
        }
    };

    const handleQuickExample = (domain: string) => {
        setInputValue(domain);
        lookup(domain, state.recordType);
    };

    const handleReset = () => {
        setInputValue('');
        reset();
        inputRef.current?.focus();
    };

    const handleCopy = (text: string, index: number) => {
        navigator.clipboard
            .writeText(text)
            .then(() => {
                setCopiedIndex(index);
                setTimeout(() => setCopiedIndex(null), 2000);
            })
            .catch(() => {
                toast.error('Could not copy to the clipboard');
            });
    };

    const isLoading = state.status === 'loading';
    const hasResults = state.status === 'success';
    const hasError = state.status === 'error';

    return (
        <div className="space-y-6">
            <div className="space-y-3">
                <label htmlFor="dns-name" className="block text-xl font-semibold text-ink">
                    Domain name
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                        id="dns-name"
                        ref={inputRef}
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="example.com, a URL, or an IP for PTR"
                        autoComplete="off"
                        spellCheck={false}
                        className="field min-w-0 flex-1 font-mono text-lg"
                    />
                    <button
                        type="button"
                        onClick={handleLookup}
                        disabled={isLoading || !inputValue.trim()}
                        className="btn-primary px-8"
                    >
                        {isLoading ? 'Looking up…' : 'Lookup'}
                    </button>
                </div>
                <Choices
                    legend="Record type"
                    name="dns-type"
                    value={state.recordType}
                    options={DNS_RECORD_TYPES.map((type) => ({
                        value: type,
                        label: <span title={RECORD_TYPE_DESCRIPTIONS[type]}>{type}</span>,
                    }))}
                    onChange={handleTypeChange}
                />
                <p className="text-[0.9375rem] text-gray-600">
                    {RECORD_TYPE_DESCRIPTIONS[state.recordType]}. Lookups send the name, record type and your IP address
                    to <strong className="text-ink">cloudflare-dns.com</strong>
                </p>
                {state.status === 'idle' && (
                    <p className="flex flex-wrap items-center gap-x-4 text-gray-600">
                        Try
                        {QUICK_EXAMPLES.map((example) => (
                            <button
                                key={example}
                                type="button"
                                onClick={() => handleQuickExample(example)}
                                className="link-action"
                            >
                                {example}
                            </button>
                        ))}
                    </p>
                )}
            </div>

            {hasError && (
                <div className="space-y-3">
                    <ErrorSlip>Lookup failed. {state.error}</ErrorSlip>
                    <button type="button" onClick={handleReset} className="link-action">
                        Reset
                    </button>
                </div>
            )}

            {(state.status === 'idle' || isLoading) && (
                <div aria-hidden="true" className="grid gap-5 sm:grid-cols-2 min-[54rem]:grid-cols-3">
                    {(['A', 'MX', 'TXT'] as const).map((type, index) => (
                        <div
                            key={type}
                            className={`${CARD} theme-fixed ${index === 1 ? 'rotate-1' : '-rotate-1'} ${
                                isLoading ? 'animate-pulse' : ''
                            } ${index > 0 ? 'max-sm:hidden' : ''}`}
                        >
                            <p className="flex h-12 items-baseline justify-between border-b-2 border-[#c4573f] px-4 pt-3">
                                <span className="text-xl font-semibold">{type}</span>
                                <span>{RECORD_TYPE_DESCRIPTIONS[type]}</span>
                            </p>
                        </div>
                    ))}
                </div>
            )}

            {hasResults && (
                <section aria-label="Answer" className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-x-4">
                        <p className="text-lg text-ink">
                            <strong>
                                {state.records.length === 0
                                    ? 'No records found'
                                    : `${state.records.length} record${state.records.length !== 1 ? 's' : ''} found`}
                            </strong>{' '}
                            for <span className="font-mono break-all">{state.queriedName}</span> · {state.recordType}
                        </p>
                        <button type="button" onClick={handleReset} className="link-action">
                            Clear
                        </button>
                    </div>
                    <ul className="grid gap-5 sm:grid-cols-2 min-[54rem]:grid-cols-3">
                        {state.records.map((record, index) => (
                            <li key={index} className={`${CARD} theme-fixed`}>
                                <p className="flex h-12 items-baseline justify-between gap-3 border-b-2 border-[#c4573f] px-4 pt-3">
                                    <span className="text-xl font-semibold">{getTypeName(record.type)}</span>
                                    <span className="text-[#3f4650]">TTL {formatTtl(record.TTL)}</span>
                                </p>
                                <p className="flex-1 px-4 py-1 font-mono text-[0.9375rem] leading-6 break-all">
                                    {record.data}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => handleCopy(record.data, index)}
                                    className="min-h-11 self-end px-4 font-semibold underline underline-offset-4"
                                >
                                    {copiedIndex === index ? 'Copied' : 'Copy'}
                                    <span className="sr-only"> value {record.data}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}
