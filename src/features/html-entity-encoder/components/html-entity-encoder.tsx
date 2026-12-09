'use client';

import { useState } from 'react';
import { useHtmlEntityEncoder } from '../hooks/use-html-entity-encoder';
import { SAMPLE_HTML } from '../constants';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Copy,
    Check,
    CodeSimple,
    CornersIn,
    ArrowCounterClockwise,
    DownloadSimple,
    ArrowDown,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared';
import { toast } from 'sonner';

export function HtmlEntityEncoder() {
    const { options, output, stats, updateOption, reset } = useHtmlEntityEncoder();
    const activeTab = options.mode;

    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        if (!output) return;
        try {
            await navigator.clipboard.writeText(output);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    const handleDownload = () => {
        if (!output) return;

        // Plain text, so a decoded file is never opened as a live page.
        const blob = new Blob([output], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = activeTab === 'encode' ? 'encoded.txt' : 'decoded.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="w-full">
            {/* Tab Switcher */}
            <div className="flex items-center gap-1 p-1 bg-washi-deep rounded-full mb-6 w-full">
                <button
                    aria-pressed={activeTab === 'encode'}
                    onClick={() => updateOption('mode', 'encode')}
                    className={cn(
                        'flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition duration-200',
                        activeTab === 'encode' ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                    )}
                >
                    <CornersIn weight="bold" className="w-4 h-4" />
                    Encode
                </button>
                <button
                    aria-pressed={activeTab === 'decode'}
                    onClick={() => updateOption('mode', 'decode')}
                    className={cn(
                        'flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition duration-200',
                        activeTab === 'decode' ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                    )}
                >
                    <CodeSimple weight="bold" className="w-4 h-4" />
                    Decode
                </button>
            </div>

            {/* Main Tool Area */}
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-0">
                    {/* LEFT PANEL: Input */}
                    <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-5">
                            {/* Input */}
                            <div className="space-y-2">
                                <div className="flex items-baseline justify-between">
                                    <Label htmlFor="html-input" className="text-sm font-semibold text-ink">
                                        {activeTab === 'encode' ? 'HTML input' : 'Encoded input'}
                                    </Label>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-gray-400 font-medium tabular-nums">
                                            {options.input.length.toLocaleString()} chars
                                        </span>
                                        <button
                                            onClick={() => updateOption('input', SAMPLE_HTML)}
                                            className="flex min-h-11 items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium transition-colors"
                                        >
                                            <ArrowDown className="w-3 h-3" weight="bold" />
                                            Load sample
                                        </button>
                                    </div>
                                </div>
                                <textarea
                                    id="html-input"
                                    value={options.input}
                                    onChange={(e) => updateOption('input', e.target.value)}
                                    placeholder={
                                        activeTab === 'encode'
                                            ? 'Paste your HTML here...'
                                            : 'Paste encoded HTML entities here...'
                                    }
                                    spellCheck={false}
                                    className="w-full min-h-50 lg:min-h-70 p-4 text-[13px] font-mono leading-relaxed bg-surface border border-gray-300 rounded-[0.875rem] focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-surface outline-none transition resize-none placeholder:text-gray-400"
                                />
                            </div>

                            <div className="flex items-center justify-between gap-3 pt-2">
                                {activeTab === 'encode' ? (
                                    <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={options.encodeNonAscii}
                                            onChange={(e) => updateOption('encodeNonAscii', e.target.checked)}
                                            className="w-4 h-4 rounded border-gray-300"
                                        />
                                        Also encode non-ASCII characters
                                    </label>
                                ) : (
                                    <span className="text-sm text-gray-500">
                                        All named and numeric entities are decoded
                                    </span>
                                )}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={reset}
                                    className="h-11 gap-1.5 text-xs font-medium"
                                >
                                    <ArrowCounterClockwise className="w-3.5 h-3.5" weight="bold" />
                                    Reset
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT PANEL: Output */}
                    <div className="p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-[400px]">
                        <div className="flex flex-col h-full">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-semibold text-ink">
                                    {activeTab === 'encode' ? 'Encoded output' : 'Decoded output'}
                                </h3>
                                <div className="flex items-center gap-2">
                                    {stats && (
                                        <span
                                            className={cn(
                                                'text-xs font-medium px-2 py-0.5 rounded-full',
                                                stats.sizeDiff < 0
                                                    ? 'text-success-700 bg-success-50'
                                                    : 'text-gray-600 bg-gray-100',
                                            )}
                                        >
                                            {stats.sizeDiff > 0 ? '+' : ''}
                                            {stats.sizeDiff.toLocaleString()} chars
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex-1 relative group">
                                <div
                                    className={cn(
                                        'w-full h-full min-h-[280px] max-h-120 p-4 rounded-xl border font-mono text-[12px] leading-relaxed overflow-auto transition duration-300 whitespace-pre-wrap break-all',
                                        output
                                            ? 'bg-surface border-gray-200 text-gray-700 shadow-soft'
                                            : 'bg-surface/50 border-dashed border-gray-200 text-gray-400',
                                    )}
                                >
                                    {output || (
                                        <EmptyState className="h-full font-sans">
                                            Paste text to {activeTab === 'encode' ? 'encode' : 'decode'} it
                                        </EmptyState>
                                    )}
                                </div>

                                {/* Action Buttons */}
                                {output && (
                                    <div className="absolute top-3 right-3 flex gap-2">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={handleDownload}
                                            className="h-11 gap-1.5 text-xs font-medium border-gray-200 bg-surface hover:bg-gray-50 transition"
                                        >
                                            <DownloadSimple className="w-3.5 h-3.5" weight="bold" />
                                            Download
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={handleCopy}
                                            className={cn(
                                                'h-11 gap-1.5 text-xs font-medium border-gray-200 bg-surface hover:bg-primary-50 hover:border-primary-200 hover:text-primary-700 transition',
                                                copied && 'text-success-600 border-success-500 bg-success-50',
                                            )}
                                        >
                                            {copied ? (
                                                <Check className="w-3.5 h-3.5" weight="bold" />
                                            ) : (
                                                <Copy className="w-3.5 h-3.5" weight="bold" />
                                            )}
                                            {copied ? 'Copied' : 'Copy'}
                                        </Button>
                                    </div>
                                )}
                            </div>

                            {/* Stats Footer */}
                            {stats && (
                                <div className="mt-4 pt-4 border-t border-gray-100">
                                    <div className="grid grid-cols-4 gap-4">
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Original</p>
                                            <p className="text-sm font-semibold text-gray-700">
                                                {stats.originalChars.toLocaleString()} chars
                                            </p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Result</p>
                                            <p className="text-sm font-semibold text-gray-700">
                                                {stats.resultChars.toLocaleString()} chars
                                            </p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Entities</p>
                                            <p className="text-sm font-semibold text-gray-700">{stats.entitiesCount}</p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Size diff</p>
                                            <p className="text-sm font-semibold text-gray-700">
                                                {stats.sizeDiff > 0 ? '+' : ''}
                                                {stats.sizeDiff}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
