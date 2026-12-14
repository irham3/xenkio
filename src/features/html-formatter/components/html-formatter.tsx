'use client';

import { useState } from 'react';
import { useHtmlFormatter } from '../hooks/use-html-formatter';
import { INDENT_TYPES, INDENT_SIZES, WRAP_LINE_LENGTHS, WRAP_ATTRIBUTES_OPTIONS, SAMPLE_HTML } from '../constants';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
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
    CaretRight,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared';
import { motion, AnimatePresence } from 'motion/react';
import { useHandedText } from '@/components/tools/use-handed-text';

type TabMode = 'format' | 'minify';

export function HtmlFormatter() {
    const { options, result, stats, validationError, updateOption, format, minify, reset, loadSample } =
        useHtmlFormatter();
    useHandedText((text) => updateOption('html', text));

    const [copied, setCopied] = useState(false);
    const [activeTab, setActiveTab] = useState<TabMode>('format');
    const [showAdvanced, setShowAdvanced] = useState(false);

    const handleCopy = () => {
        if (result?.formatted) {
            navigator.clipboard.writeText(result.formatted);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleDownload = () => {
        if (!result?.formatted) return;

        const blob = new Blob([result.formatted], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'formatted.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleTab = (tab: TabMode) => {
        setActiveTab(tab);
        if (tab === 'format') format();
        else minify();
    };

    return (
        <div className="w-full">
            {/* Tab Switcher */}
            <div className="flex items-center gap-1 p-1 bg-washi-deep rounded-full mb-6 w-full">
                <button
                    aria-pressed={activeTab === 'format'}
                    onClick={() => handleTab('format')}
                    className={cn(
                        'flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition duration-200',
                        activeTab === 'format' ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                    )}
                >
                    <CodeSimple weight="bold" className="w-4 h-4" />
                    Format
                </button>
                <button
                    aria-pressed={activeTab === 'minify'}
                    onClick={() => handleTab('minify')}
                    className={cn(
                        'flex-1 min-h-11 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition duration-200',
                        activeTab === 'minify' ? 'bg-solid text-white' : 'text-gray-700 hover:bg-surface',
                    )}
                >
                    <CornersIn weight="bold" className="w-4 h-4" />
                    Minify
                </button>
            </div>

            {/* Main Tool Area */}
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-0">
                    {/* LEFT PANEL: Input & Options */}
                    <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-5">
                            {/* HTML Input */}
                            <div className="space-y-2">
                                <div className="flex items-baseline justify-between">
                                    <Label htmlFor="html-input" className="text-sm font-semibold text-ink">
                                        HTML input
                                    </Label>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-gray-400 font-medium tabular-nums">
                                            {options.html.length.toLocaleString()} chars
                                        </span>
                                        <button
                                            onClick={() => loadSample(SAMPLE_HTML)}
                                            className="flex min-h-11 items-center gap-1 text-xs text-primary-600 hover:text-primary-700 font-medium transition-colors"
                                        >
                                            <FileCode className="w-3 h-3" weight="bold" />
                                            Load sample
                                        </button>
                                    </div>
                                </div>
                                <textarea
                                    id="html-input"
                                    value={options.html}
                                    onChange={(e) => updateOption('html', e.target.value)}
                                    placeholder="Paste your HTML code here..."
                                    spellCheck={false}
                                    className={cn(
                                        'w-full min-h-[200px] lg:min-h-[280px] p-4 text-[13px] font-mono leading-relaxed bg-surface border rounded-[0.875rem] focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-surface outline-none transition resize-none placeholder:text-gray-400',
                                        validationError ? 'border-amber-300 focus:border-amber-400' : 'border-gray-200',
                                    )}
                                />
                                {validationError && (
                                    <div className="flex items-start gap-2 p-2 bg-amber-50 rounded-lg border border-amber-200">
                                        <WarningCircle
                                            className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5"
                                            weight="bold"
                                        />
                                        <p className="text-xs text-amber-700">{validationError}</p>
                                    </div>
                                )}
                            </div>

                            {/* Quick Options */}
                            <AnimatePresence mode="wait">
                                {activeTab === 'format' && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        <div className="pt-4 border-t border-gray-100 space-y-4">
                                            {/* Indent Type & Size */}
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <Label className="text-sm font-medium text-gray-700">Indent</Label>
                                                    <div className="relative">
                                                        <select
                                                            value={options.indentType}
                                                            onChange={(e) => {
                                                                const type = INDENT_TYPES.find(
                                                                    (t) => t.id === e.target.value,
                                                                );
                                                                if (type) updateOption('indentType', type.id);
                                                            }}
                                                            className="w-full appearance-none bg-surface border border-gray-300 text-ink text-sm rounded-[0.875rem] focus:ring-primary-500 focus:border-primary-500 block p-2.5 pr-10 outline-none transition hover:bg-gray-100 cursor-pointer"
                                                        >
                                                            {INDENT_TYPES.map((type) => (
                                                                <option key={type.id} value={type.id}>
                                                                    {type.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        <CaretDown
                                                            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
                                                            weight="bold"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="space-y-2">
                                                    <Label className="text-sm font-medium text-gray-700">Size</Label>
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
                                                                    {size.label}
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

                                            {/* Advanced Options Toggle */}
                                            <button
                                                onClick={() => setShowAdvanced(!showAdvanced)}
                                                className="flex min-h-11 items-center gap-2 text-sm font-medium text-gray-600 hover:text-ink transition-colors"
                                            >
                                                <CaretRight
                                                    className={cn(
                                                        'w-4 h-4 transition-transform duration-200',
                                                        showAdvanced && 'rotate-90',
                                                    )}
                                                    weight="bold"
                                                />
                                                Advanced options
                                            </button>

                                            {/* Advanced Options */}
                                            <AnimatePresence>
                                                {showAdvanced && (
                                                    <motion.div
                                                        initial={{ opacity: 0, height: 0 }}
                                                        animate={{ opacity: 1, height: 'auto' }}
                                                        exit={{ opacity: 0, height: 0 }}
                                                        transition={{ duration: 0.2 }}
                                                        className="space-y-4 overflow-hidden"
                                                    >
                                                        {/* Wrap Line Length */}
                                                        <div className="space-y-2">
                                                            <Label className="text-sm font-medium text-gray-700">
                                                                Wrap line at
                                                            </Label>
                                                            <div className="relative">
                                                                <select
                                                                    value={options.wrapLineLength}
                                                                    onChange={(e) => {
                                                                        const length = WRAP_LINE_LENGTHS.find(
                                                                            (l) => String(l.id) === e.target.value,
                                                                        );
                                                                        if (length)
                                                                            updateOption('wrapLineLength', length.id);
                                                                    }}
                                                                    className="w-full appearance-none bg-surface border border-gray-300 text-ink text-sm rounded-[0.875rem] focus:ring-primary-500 focus:border-primary-500 block p-2.5 pr-10 outline-none transition hover:bg-gray-100 cursor-pointer"
                                                                >
                                                                    {WRAP_LINE_LENGTHS.map((length) => (
                                                                        <option key={length.id} value={length.id}>
                                                                            {length.label}{' '}
                                                                            {length.id > 0 && 'characters'}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                                <CaretDown
                                                                    className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
                                                                    weight="bold"
                                                                />
                                                            </div>
                                                        </div>

                                                        {/* Wrap Attributes */}
                                                        <div className="space-y-2">
                                                            <Label className="text-sm font-medium text-gray-700">
                                                                Wrap attributes
                                                            </Label>
                                                            <div className="relative">
                                                                <select
                                                                    value={options.wrapAttributes}
                                                                    onChange={(e) => {
                                                                        const mode = WRAP_ATTRIBUTES_OPTIONS.find(
                                                                            (o) => o.id === e.target.value,
                                                                        );
                                                                        if (mode)
                                                                            updateOption('wrapAttributes', mode.id);
                                                                    }}
                                                                    className="w-full appearance-none bg-surface border border-gray-300 text-ink text-sm rounded-[0.875rem] focus:ring-primary-500 focus:border-primary-500 block p-2.5 pr-10 outline-none transition hover:bg-gray-100 cursor-pointer"
                                                                >
                                                                    {WRAP_ATTRIBUTES_OPTIONS.map((option) => (
                                                                        <option key={option.id} value={option.id}>
                                                                            {option.label}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                                <CaretDown
                                                                    className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none"
                                                                    weight="bold"
                                                                />
                                                            </div>
                                                            <p className="text-xs text-gray-500">
                                                                {
                                                                    WRAP_ATTRIBUTES_OPTIONS.find(
                                                                        (o) => o.id === options.wrapAttributes,
                                                                    )?.description
                                                                }
                                                            </p>
                                                        </div>

                                                        {/* Preserve Newlines */}
                                                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                                                            <Label
                                                                className="text-sm font-medium text-gray-700 cursor-pointer"
                                                                htmlFor="preserve-newlines"
                                                            >
                                                                Preserve newlines
                                                            </Label>
                                                            <button
                                                                id="preserve-newlines"
                                                                role="switch"
                                                                aria-checked={options.preserveNewlines}
                                                                onClick={() =>
                                                                    updateOption(
                                                                        'preserveNewlines',
                                                                        !options.preserveNewlines,
                                                                    )
                                                                }
                                                                className={cn(
                                                                    'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                                                                    options.preserveNewlines
                                                                        ? 'bg-solid'
                                                                        : 'bg-gray-300',
                                                                )}
                                                            >
                                                                <span
                                                                    className={cn(
                                                                        'inline-block h-4 w-4 transform rounded-full bg-surface transition-transform shadow-soft',
                                                                        options.preserveNewlines
                                                                            ? 'translate-x-6'
                                                                            : 'translate-x-1',
                                                                    )}
                                                                />
                                                            </button>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* Action Buttons */}
                            <div className="flex gap-2 pt-2">
                                <Button
                                    onClick={() => handleTab(activeTab)}
                                    disabled={!options.html.trim()}
                                    className="flex-1 bg-solid hover:bg-solid-hover text-white transition"
                                >
                                    {activeTab === 'format' ? (
                                        <CodeSimple className="w-4 h-4 mr-2" weight="bold" />
                                    ) : (
                                        <CornersIn className="w-4 h-4 mr-2" weight="bold" />
                                    )}
                                    {activeTab === 'format' ? 'Format HTML' : 'Minify HTML'}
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
                    <div className="p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-[400px]">
                        <div className="flex flex-col h-full">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-semibold text-ink">
                                    {activeTab === 'format' ? 'Formatted HTML' : 'Minified HTML'}
                                </h3>
                                <div className="flex items-center gap-2">
                                    {result?.executionTime !== undefined && !result.error && result.formatted && (
                                        <span className="flex items-center gap-1.5 text-xs font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
                                            {result.executionTime.toFixed(1)}ms
                                        </span>
                                    )}
                                    {stats && result?.formatted && (
                                        <span
                                            className={cn(
                                                'text-xs font-medium px-2 py-0.5 rounded-full',
                                                stats.sizeDiff < 0
                                                    ? 'text-success-700 bg-success-50'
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
                                        'w-full h-full min-h-[280px] p-4 rounded-xl border font-mono text-[12px] leading-relaxed overflow-auto transition duration-300 whitespace-pre',
                                        result?.error
                                            ? 'bg-error-50 border-red-200 text-error-600'
                                            : result?.formatted
                                              ? 'bg-surface border-gray-200 text-gray-700 shadow-soft'
                                              : 'bg-surface/50 border-dashed border-gray-200 text-gray-400',
                                    )}
                                >
                                    {result?.error ? (
                                        <div className="flex flex-col items-center justify-center h-full gap-2">
                                            <WarningCircle className="w-8 h-8 text-error-600 mb-2" weight="bold" />
                                            <p className="font-semibold font-sans">Formatting failed</p>
                                            <p className="text-xs opacity-80 font-sans">{result.error}</p>
                                        </div>
                                    ) : result?.formatted ? (
                                        result.formatted
                                    ) : (
                                        <EmptyState className="h-full font-sans">Paste HTML to format it</EmptyState>
                                    )}
                                </div>

                                {/* Action Buttons */}
                                {result?.formatted && !result.error && (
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
                            {stats && result?.formatted && !result.error && (
                                <div className="mt-4 pt-4 border-t border-gray-100">
                                    <div className="grid grid-cols-4 gap-4">
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Original</p>
                                            <p className="text-sm font-semibold text-gray-700">
                                                {stats.originalLines} lines
                                            </p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-xs text-gray-400 font-medium mb-1">Formatted</p>
                                            <p className="text-sm font-semibold text-gray-700">
                                                {stats.formattedLines} lines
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
                                                {(stats.formattedSize / 1024).toFixed(2)} KB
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
