'use client';

import { useState } from 'react';
import { useCssMinifier } from '../hooks/use-css-minifier';
import { INDENT_SIZES, SAMPLE_CSS } from '../constants';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/shared';
import {
    Copy,
    Check,
    CaretDown,
    CodeSimple,
    CornersIn,
    ArrowCounterClockwise,
    FileCode,
    DownloadSimple,
    WarningCircle,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';

type TabMode = 'minify' | 'beautify';

export function CssMinifier() {
    const { options, result, stats, isProcessing, updateOption, minify, beautify, reset, loadSample } =
        useCssMinifier();

    const [copied, setCopied] = useState(false);
    const [activeTab, setActiveTab] = useState<TabMode>('minify');

    const handleCopy = () => {
        if (result?.output) {
            navigator.clipboard.writeText(result.output);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleDownload = () => {
        if (!result?.output) return;

        const blob = new Blob([result.output], { type: 'text/css' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = activeTab === 'minify' ? 'minified.css' : 'beautified.css';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleAction = () => {
        if (activeTab === 'minify') {
            minify();
        } else {
            beautify();
        }
    };

    return (
        <div className="w-full">
            {/* Tab Switcher */}
            <div className="flex items-center gap-1 p-1 bg-washi-deep rounded-full mb-6 w-full">
                <button
                    aria-pressed={activeTab === 'minify'}
                    onClick={() => {
                        setActiveTab('minify');
                        minify();
                    }}
                    className={cn(
                        'flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition duration-200',
                        activeTab === 'minify' ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                    )}
                >
                    <CornersIn weight="bold" className="w-4 h-4" />
                    Minify
                </button>
                <button
                    aria-pressed={activeTab === 'beautify'}
                    onClick={() => {
                        setActiveTab('beautify');
                        beautify();
                    }}
                    className={cn(
                        'flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition duration-200',
                        activeTab === 'beautify' ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                    )}
                >
                    <CodeSimple weight="bold" className="w-4 h-4" />
                    Beautify
                </button>
            </div>

            {/* Main Tool Area */}
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-0">
                    {/* LEFT PANEL: Input & Options */}
                    <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-5">
                            {/* CSS Input */}
                            <div className="space-y-2">
                                <div className="flex items-baseline justify-between">
                                    <Label htmlFor="css-input" className="text-sm font-semibold text-ink">
                                        CSS input
                                    </Label>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-gray-400 font-medium tabular-nums">
                                            {options.css.length.toLocaleString()} chars
                                        </span>
                                        <button
                                            onClick={() => loadSample(SAMPLE_CSS)}
                                            className="flex min-h-11 items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium transition-colors"
                                        >
                                            <FileCode className="w-3 h-3" weight="bold" />
                                            Load sample
                                        </button>
                                    </div>
                                </div>
                                <textarea
                                    id="css-input"
                                    value={options.css}
                                    onChange={(e) => updateOption('css', e.target.value)}
                                    placeholder="Paste your CSS code here..."
                                    spellCheck={false}
                                    className="w-full min-h-50 lg:min-h-70 p-4 text-[13px] font-mono leading-relaxed bg-surface border border-gray-300 rounded-[0.875rem] focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-surface outline-none transition resize-none placeholder:text-gray-400"
                                />
                            </div>

                            {/* Beautify Options */}
                            <AnimatePresence mode="wait">
                                {activeTab === 'beautify' && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        <div className="pt-4 border-t border-gray-100 space-y-4">
                                            <div className="space-y-2">
                                                <Label className="text-sm font-medium text-gray-700">Indent size</Label>
                                                <div className="relative">
                                                    <select
                                                        value={options.indentSize}
                                                        onChange={(e) => {
                                                            const size = INDENT_SIZES.find(
                                                                (s) => String(s.id) === e.target.value,
                                                            );
                                                            if (size) updateOption('indentSize', size.id);
                                                        }}
                                                        className="w-full appearance-none bg-surface border border-gray-300 text-ink text-sm rounded-[0.875rem] focus:ring-primary-500 focus:border-primary-500 block p-2.5 pr-10 outline-none transition hover:bg-gray-100 cursor-pointer"
                                                    >
                                                        {INDENT_SIZES.map((size) => (
                                                            <option key={size.id} value={size.id}>
                                                                {size.label} spaces
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <CaretDown
                                                        className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
                                                        weight="bold"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Action Buttons */}
                            <div className="flex gap-2 pt-2">
                                <Button
                                    onClick={handleAction}
                                    disabled={isProcessing || !options.css.trim()}
                                    className="flex-1 bg-solid hover:bg-solid-hover text-white transition"
                                >
                                    {isProcessing
                                        ? activeTab === 'minify'
                                            ? 'Minifying...'
                                            : 'Beautifying...'
                                        : activeTab === 'minify'
                                          ? 'Minify CSS'
                                          : 'Beautify CSS'}
                                </Button>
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
                    <div className="p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-100">
                        <div className="flex flex-col h-full">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-semibold text-ink">
                                    {activeTab === 'minify' ? 'Minified CSS' : 'Beautified CSS'}
                                </h3>
                                <div className="flex items-center gap-2">
                                    {result?.executionTime !== undefined && !result.error && result.output && (
                                        <span className="flex items-center gap-1.5 text-xs font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
                                            {result.executionTime.toFixed(1)}ms
                                        </span>
                                    )}
                                    {stats && result?.output && (
                                        <span
                                            className={cn(
                                                'text-xs font-medium px-2 py-0.5 rounded-full',
                                                stats.sizeDiff > 0
                                                    ? 'text-amber-600 bg-amber-50'
                                                    : stats.sizeDiff < 0
                                                      ? 'text-success-600 bg-success-50'
                                                      : 'text-gray-600 bg-gray-100',
                                            )}
                                        >
                                            {stats.sizeDiff > 0 ? '+' : ''}
                                            {stats.sizeDiff.toLocaleString()} bytes
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex-1 relative group">
                                <div
                                    className={cn(
                                        'w-full h-full min-h-70 p-4 rounded-xl border font-mono text-[12px] leading-relaxed overflow-auto transition duration-300 whitespace-pre',
                                        isProcessing
                                            ? 'bg-surface border-primary-200 text-gray-400'
                                            : result?.error
                                              ? 'bg-error-50 border-error-500/30 text-error-600'
                                              : result?.output
                                                ? 'bg-surface border-gray-200 text-gray-700 shadow-soft'
                                                : 'bg-surface/50 border-dashed border-gray-200 text-gray-400',
                                    )}
                                >
                                    {isProcessing ? (
                                        <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-400">
                                            <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-primary" />
                                            <span className="text-xs font-medium">
                                                {activeTab === 'minify' ? 'Minifying...' : 'Beautifying...'}
                                            </span>
                                        </div>
                                    ) : result?.error ? (
                                        <div className="flex flex-col items-center justify-center h-full gap-2">
                                            <WarningCircle className="w-8 h-8 text-error-600 mb-2" weight="bold" />
                                            <p className="font-semibold font-sans">Processing failed</p>
                                            <p className="text-xs opacity-80 font-sans">{result.error}</p>
                                        </div>
                                    ) : result?.output ? (
                                        result.output
                                    ) : (
                                        <EmptyState>
                                            {activeTab === 'minify'
                                                ? 'Minified CSS appears here'
                                                : 'Beautified CSS appears here'}
                                        </EmptyState>
                                    )}
                                </div>

                                {/* Action Buttons */}
                                {result?.output && !result.error && (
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
                            {stats && result?.output && !result.error && (
                                <div className="mt-4 pt-4 border-t border-gray-100">
                                    <div className="grid grid-cols-4 gap-4">
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Original</p>
                                            <p className="text-sm font-semibold text-gray-700">
                                                {stats.originalLines} lines
                                            </p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Result</p>
                                            <p className="text-sm font-semibold text-gray-700">
                                                {stats.resultLines} lines
                                            </p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Original size</p>
                                            <p className="text-sm font-semibold text-gray-700">
                                                {(stats.originalSize / 1024).toFixed(2)} KB
                                            </p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">New size</p>
                                            <p className="text-sm font-semibold text-gray-700">
                                                {(stats.resultSize / 1024).toFixed(2)} KB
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
