'use client';

import { useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import { useDiffChecker } from '@/features/diff-checker/hooks/use-diff-checker';
import { EmptyState } from '@/components/shared';
import { DIFF_TYPES, VIEW_MODES, SAMPLE_ORIGINAL, SAMPLE_MODIFIED } from '@/features/diff-checker/constants';
import { formatDiff, hasChanges } from '@/features/diff-checker/lib/diff-utils';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    CaretDown,
    ArrowsLeftRight,
    Trash,
    Plus,
    Minus,
    Equals,
    Columns,
    TextAlignJustify,
    Check,
    Copy,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { UnifiedDiffView } from '@/features/diff-checker/components/unified-diff-view';
import { SplitDiffView } from '@/features/diff-checker/components/split-diff-view';

// Larger files would make the text areas unusable.
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const UNIT_LABELS = { chars: 'chars', words: 'words', lines: 'lines' };

function OpenFileButton({ label, onLoad }: { label: string; onLoad: (text: string) => void }) {
    const handleChange = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        if (file.size > MAX_FILE_BYTES) {
            toast.error('Files larger than 5 MB are not supported');
            return;
        }
        try {
            onLoad((await file.text()).replace(/\r\n?/g, '\n'));
        } catch {
            toast.error('Could not read the file');
        }
    };

    return (
        <label className="text-xs font-medium text-primary-600 hover:text-primary-700 cursor-pointer rounded focus-within:ring-2 focus-within:ring-primary-500/30">
            Open file
            <input type="file" aria-label={label} onChange={handleChange} className="sr-only" />
        </label>
    );
}

export default function DiffCheckerClient() {
    const {
        options,
        viewMode,
        result,
        error,
        isComparing,
        updateOption,
        updateDiffType,
        setViewMode,
        compare,
        clearAll,
        swapTexts,
    } = useDiffChecker();

    const [copied, setCopied] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);

    const handleLoadSample = () => {
        updateOption('originalText', SAMPLE_ORIGINAL);
        updateOption('modifiedText', SAMPLE_MODIFIED);
    };

    const handleCopyDiff = async () => {
        if (!result) return;
        try {
            await navigator.clipboard.writeText(formatDiff(result));
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy');
        }
    };

    const canCompare = options.originalText.length > 0 || options.modifiedText.length > 0;

    return (
        <div className="w-full">
            {/* Main Tool Area */}
            <div className="panel overflow-hidden">
                {/* Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-gray-100 bg-gray-50/50">
                    <div className="flex flex-wrap items-center gap-2">
                        {/* View Mode Toggle */}
                        <div className="flex items-center gap-1 p-1 bg-surface rounded-lg border border-gray-200">
                            {VIEW_MODES.map((mode) => (
                                <button
                                    key={mode.id}
                                    onClick={() => setViewMode(mode.id)}
                                    className={cn(
                                        'flex min-h-11 items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition',
                                        viewMode === mode.id
                                            ? 'bg-primary-100 text-primary-700'
                                            : 'text-gray-700 hover:text-ink hover:bg-gray-100',
                                    )}
                                >
                                    {mode.id === 'split' ? (
                                        <Columns className="w-3.5 h-3.5" weight="duotone" />
                                    ) : (
                                        <TextAlignJustify className="w-3.5 h-3.5" />
                                    )}
                                    {mode.name}
                                </button>
                            ))}
                        </div>

                        {/* Diff Type Selector */}
                        <div className="relative">
                            <select
                                value={options.diffType}
                                onChange={(e) => {
                                    const type = DIFF_TYPES.find((t) => t.id === e.target.value);
                                    if (type) updateDiffType(type.id);
                                }}
                                aria-label="Comparison unit"
                                className="min-h-11 appearance-none bg-surface border border-gray-200 text-gray-700 text-xs font-medium rounded-xl pl-3 pr-8 py-2 outline-none transition hover:bg-gray-50 cursor-pointer"
                            >
                                {DIFF_TYPES.map((type) => (
                                    <option key={type.id} value={type.id}>
                                        {type.name}
                                    </option>
                                ))}
                            </select>
                            <CaretDown
                                className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none"
                                weight="duotone"
                            />
                        </div>

                        {/* Advanced Options Toggle */}
                        <button
                            onClick={() => setShowAdvanced(!showAdvanced)}
                            className={cn(
                                'px-3 min-h-11 py-1.5 text-xs font-medium rounded-full transition border',
                                showAdvanced
                                    ? 'bg-primary-50 text-primary-700 border-primary-200'
                                    : 'bg-surface text-gray-500 border-gray-200 hover:bg-gray-50',
                            )}
                        >
                            Options
                        </button>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={handleLoadSample}
                            className="px-3 min-h-11 py-1.5 text-xs font-medium text-gray-700 hover:text-ink rounded-full hover:bg-gray-100 transition"
                        >
                            Load sample
                        </button>
                        <button
                            onClick={swapTexts}
                            disabled={!canCompare}
                            className="flex h-11 w-11 items-center justify-center text-gray-700 hover:text-ink rounded-xl hover:bg-gray-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Swap texts"
                        >
                            <ArrowsLeftRight className="w-4 h-4" weight="duotone" />
                        </button>
                        <button
                            onClick={clearAll}
                            disabled={!canCompare}
                            className="flex h-11 w-11 items-center justify-center text-gray-500 hover:text-error-600 rounded-xl hover:bg-error-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Clear all"
                        >
                            <Trash className="w-4 h-4" weight="duotone" />
                        </button>
                    </div>
                </div>

                {/* Advanced Options Panel */}
                {showAdvanced && (
                    <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/30 animate-in slide-in-from-top-2 duration-200">
                        <div className="flex flex-wrap items-center gap-4">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={options.ignoreCase}
                                    onChange={(e) => updateOption('ignoreCase', e.target.checked)}
                                    className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                />
                                <span className="text-sm text-gray-600">Ignore case</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={options.ignoreWhitespace}
                                    onChange={(e) => updateOption('ignoreWhitespace', e.target.checked)}
                                    className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                />
                                <span className="text-sm text-gray-600">Ignore whitespace</span>
                            </label>
                        </div>
                    </div>
                )}

                {/* Input Area */}
                <div className={cn('grid gap-0', viewMode === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1')}>
                    {/* Original Text */}
                    <div
                        className={cn(
                            'p-5 border-b lg:border-b-0',
                            viewMode === 'split' && 'lg:border-r border-gray-100',
                        )}
                    >
                        <div className="space-y-2">
                            <div className="flex items-baseline justify-between">
                                <Label
                                    htmlFor="original-text"
                                    className="text-sm font-semibold text-ink flex items-center gap-2"
                                >
                                    <span className="w-2 h-2 rounded-full bg-error-500"></span>
                                    Original text
                                </Label>
                                <span className="flex items-center gap-3 text-xs text-gray-400 font-medium tabular-nums">
                                    {options.originalText.length} chars • {options.originalText.split('\n').length}{' '}
                                    lines
                                    <OpenFileButton
                                        label="Open original file"
                                        onLoad={(text) => updateOption('originalText', text)}
                                    />
                                </span>
                            </div>
                            <textarea
                                id="original-text"
                                value={options.originalText}
                                onChange={(e) => updateOption('originalText', e.target.value)}
                                placeholder="Paste original text here..."
                                className="w-full min-h-50 p-3 text-[14px] font-mono leading-relaxed bg-surface border border-gray-300 rounded-[0.875rem] focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-surface outline-none transition resize-y placeholder:text-gray-400"
                            />
                        </div>
                    </div>

                    {/* Modified Text */}
                    <div className="p-5">
                        <div className="space-y-2">
                            <div className="flex items-baseline justify-between">
                                <Label
                                    htmlFor="modified-text"
                                    className="text-sm font-semibold text-ink flex items-center gap-2"
                                >
                                    <span className="w-2 h-2 rounded-full bg-success-500"></span>
                                    Modified text
                                </Label>
                                <span className="flex items-center gap-3 text-xs text-gray-400 font-medium tabular-nums">
                                    {options.modifiedText.length} chars • {options.modifiedText.split('\n').length}{' '}
                                    lines
                                    <OpenFileButton
                                        label="Open modified file"
                                        onLoad={(text) => updateOption('modifiedText', text)}
                                    />
                                </span>
                            </div>
                            <textarea
                                id="modified-text"
                                value={options.modifiedText}
                                onChange={(e) => updateOption('modifiedText', e.target.value)}
                                placeholder="Paste modified text here..."
                                className="w-full min-h-50 p-3 text-[14px] font-mono leading-relaxed bg-surface border border-gray-300 rounded-[0.875rem] focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-surface outline-none transition resize-y placeholder:text-gray-400"
                            />
                        </div>
                    </div>
                </div>

                {/* Compare Button */}
                <div className="p-4 border-t border-gray-100 bg-gray-50/30">
                    <Button
                        onClick={compare}
                        disabled={isComparing || !canCompare}
                        className="w-full bg-solid hover:bg-solid-hover text-white transition h-11"
                    >
                        {isComparing ? 'Comparing...' : 'Compare differences'}
                    </Button>
                </div>

                {error && (
                    <p
                        role="alert"
                        className="px-4 py-3 border-t border-error-500/30 bg-error-50 text-sm text-error-600"
                    >
                        {error}
                    </p>
                )}

                {/* Results Area */}
                {(result || isComparing) && (
                    <div className="border-t border-gray-200">
                        {/* Stats Bar */}
                        {result && (
                            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-gray-50/80 border-b border-gray-100">
                                <div className="flex flex-wrap items-center gap-3">
                                    <div className="flex items-center gap-1.5 text-xs font-medium text-success-600 bg-success-50 px-2.5 py-1 rounded-full">
                                        <Plus className="w-3 h-3" weight="duotone" />
                                        {result.stats.additions} {UNIT_LABELS[result.diffType]} added
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs font-medium text-error-600 bg-error-50 px-2.5 py-1 rounded-full">
                                        <Minus className="w-3 h-3" weight="duotone" />
                                        {result.stats.deletions} {UNIT_LABELS[result.diffType]} removed
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                                        <Equals className="w-3 h-3" />
                                        {result.stats.unchanged} unchanged
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="flex items-center gap-1.5 text-[12px] font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
                                        {result.executionTime.toFixed(1)}ms
                                    </span>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={handleCopyDiff}
                                        className={cn(
                                            'h-11 gap-1.5 text-xs font-medium border-gray-200 bg-surface hover:bg-primary-50 hover:border-primary-200 hover:text-primary-700 transition',
                                            copied && 'text-success-600 border-success-500 bg-success-50',
                                        )}
                                    >
                                        {copied ? (
                                            <Check className="w-3 h-3" weight="duotone" />
                                        ) : (
                                            <Copy className="w-3 h-3" weight="duotone" />
                                        )}
                                        {copied ? 'Copied' : 'Copy'}
                                    </Button>
                                </div>
                            </div>
                        )}

                        {/* Diff Output */}
                        <div className="p-4 bg-surface">
                            {isComparing ? (
                                <div className="flex flex-col items-center justify-center py-12 opacity-60">
                                    <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-primary" />
                                    <p className="text-sm font-medium text-gray-600">Computing differences...</p>
                                </div>
                            ) : result && hasChanges(result) ? (
                                viewMode === 'unified' ? (
                                    <UnifiedDiffView changes={result.changes} />
                                ) : (
                                    <SplitDiffView changes={result.changes} />
                                )
                            ) : result ? (
                                <EmptyState>
                                    {options.originalText === options.modifiedText
                                        ? 'The two texts are identical'
                                        : options.ignoreCase || options.ignoreWhitespace
                                          ? 'The texts match when the ignored differences are left out'
                                          : 'Only line endings differ'}
                                </EmptyState>
                            ) : null}
                        </div>
                    </div>
                )}

                {/* Empty State */}
                {!result && !isComparing && (
                    <EmptyState className="border-t border-gray-100">
                        Add two texts and compare them to see the changes
                    </EmptyState>
                )}
            </div>
        </div>
    );
}
