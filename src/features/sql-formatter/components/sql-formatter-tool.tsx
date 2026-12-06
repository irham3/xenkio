'use client';

import { WarningCircle, CaretDown, DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { SAMPLE_SQL, SQL_LANGUAGES, KEYWORD_CASES, INDENT_STYLES, INDENTATIONS } from '../constants';
import type { SqlFormatterOptions, SqlFormatterResult, SqlFormatterStats } from '../types';
import { CopyButton, ClearButton, EmptyState } from '@/components/shared';
import { toast } from 'sonner';

interface SqlFormatterToolProps {
    options: SqlFormatterOptions;
    updateOption: <K extends keyof SqlFormatterOptions>(key: K, value: SqlFormatterOptions[K]) => void;
    result: SqlFormatterResult | null;
    stats: SqlFormatterStats | null;
    isFormatting: boolean;
    validationError: string | null;
    onFormat: () => void;
    onReset: () => void;
    onLoadSample: (sql: string) => void;
}

export function SqlFormatterTool({
    options,
    updateOption,
    result,
    stats,
    isFormatting,
    validationError,
    onFormat,
    onReset,
    onLoadSample,
}: SqlFormatterToolProps) {
    const handleDownload = () => {
        const content = result?.formatted;
        if (!content) return;
        const blob = new Blob([content], { type: 'text/sql' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `formatted-${Date.now()}.sql`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success('SQL file downloaded');
    };

    const sharedClass =
        'w-full min-h-[350px] p-4 text-[13px] font-mono leading-relaxed bg-transparent border-0 outline-none resize-none whitespace-pre-wrap break-all';

    return (
        <div className="w-full">
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-2 gap-0">
                    {/* Input Panel */}
                    <div className="p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-5">
                            <div className="space-y-2">
                                <div className="flex items-baseline justify-between">
                                    <Label htmlFor="sql-input" className="text-sm font-semibold text-ink">
                                        SQL input
                                    </Label>
                                    <button
                                        onClick={() => onLoadSample(SAMPLE_SQL)}
                                        className="flex min-h-11 items-center gap-1.5 text-xs text-primary-600 hover:text-primary-700 font-semibold transition-colors cursor-pointer"
                                    >
                                        Load sample query
                                    </button>
                                </div>
                                <div
                                    className={cn(
                                        'relative w-full h-[350px] bg-gray-50 border rounded-xl overflow-hidden focus-within:ring-4 focus-within:ring-primary-500/10 focus-within:border-primary-500 focus-within:bg-surface transition',
                                        validationError
                                            ? 'border-error-500 focus-within:border-error-500 focus-within:ring-error-500/10'
                                            : 'border-gray-200',
                                    )}
                                >
                                    <textarea
                                        id="sql-input"
                                        value={options.sql}
                                        onChange={(e) => updateOption('sql', e.target.value)}
                                        placeholder="Paste SQL, e.g. SELECT * FROM users WHERE id = 1"
                                        spellCheck={false}
                                        className={cn(
                                            sharedClass,
                                            'absolute inset-0 z-10 caret-gray-900 focus:ring-0 text-ink placeholder:text-gray-400',
                                        )}
                                    />
                                </div>

                                <AnimatePresence>
                                    {validationError && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -10 }}
                                            className="flex items-start gap-2.5 p-3 bg-error-50 rounded-xl border border-error-500/20"
                                        >
                                            <WarningCircle
                                                className="w-4 h-4 text-error-600 shrink-0 mt-0.5"
                                                weight="duotone"
                                            />
                                            <p className="text-xs text-error-600 leading-normal font-medium">
                                                {validationError}
                                            </p>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Settings */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold text-gray-500 ">SQL dialect</Label>
                                    <div className="relative">
                                        <select
                                            value={options.language}
                                            onChange={(e) => {
                                                const language = SQL_LANGUAGES.find((l) => l.id === e.target.value);
                                                if (language) updateOption('language', language.id);
                                            }}
                                            className="w-full appearance-none bg-surface border border-gray-300 text-ink text-sm font-medium rounded-[0.875rem] focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 block p-3 pr-10 outline-none transition cursor-pointer hover:bg-gray-100"
                                        >
                                            {SQL_LANGUAGES.map((lang) => (
                                                <option key={lang.id} value={lang.id}>
                                                    {lang.label}
                                                </option>
                                            ))}
                                        </select>
                                        <CaretDown
                                            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
                                            weight="duotone"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold text-gray-500 ">Keyword case</Label>
                                    <div className="relative">
                                        <select
                                            value={options.keywordCase}
                                            onChange={(e) => {
                                                const keywordCase = KEYWORD_CASES.find((k) => k.id === e.target.value);
                                                if (keywordCase) updateOption('keywordCase', keywordCase.id);
                                            }}
                                            className="w-full appearance-none bg-surface border border-gray-300 text-ink text-sm font-medium rounded-[0.875rem] focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 block p-3 pr-10 outline-none transition cursor-pointer hover:bg-gray-100"
                                        >
                                            {KEYWORD_CASES.map((kc) => (
                                                <option key={kc.id} value={kc.id}>
                                                    {kc.label}
                                                </option>
                                            ))}
                                        </select>
                                        <CaretDown
                                            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
                                            weight="duotone"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold text-gray-500 ">Indent style</Label>
                                    <div className="relative">
                                        <select
                                            value={options.indentStyle}
                                            onChange={(e) => {
                                                const style = INDENT_STYLES.find((s) => s.id === e.target.value);
                                                if (style) updateOption('indentStyle', style.id);
                                            }}
                                            className="w-full appearance-none bg-surface border border-gray-300 text-ink text-sm font-medium rounded-[0.875rem] focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 block p-3 pr-10 outline-none transition cursor-pointer hover:bg-gray-100"
                                        >
                                            {INDENT_STYLES.map((style) => (
                                                <option key={style.id} value={style.id}>
                                                    {style.label}
                                                </option>
                                            ))}
                                        </select>
                                        <CaretDown
                                            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
                                            weight="duotone"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-xs font-semibold text-gray-500 ">Indentation</Label>
                                    <div className="relative">
                                        <select
                                            value={options.useTabs ? 'tab' : String(options.tabWidth)}
                                            onChange={(e) => {
                                                const indentation = INDENTATIONS.find((i) => i.id === e.target.value);
                                                if (!indentation) return;
                                                updateOption('useTabs', indentation.useTabs);
                                                updateOption('tabWidth', indentation.tabWidth);
                                            }}
                                            className="w-full appearance-none bg-surface border border-gray-300 text-ink text-sm font-medium rounded-[0.875rem] focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 block p-3 pr-10 outline-none transition cursor-pointer hover:bg-gray-100"
                                        >
                                            {INDENTATIONS.map((indentation) => (
                                                <option key={indentation.id} value={indentation.id}>
                                                    {indentation.label}
                                                </option>
                                            ))}
                                        </select>
                                        <CaretDown
                                            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
                                            weight="duotone"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3">
                                <ClearButton
                                    onClick={onReset}
                                    className="px-6 h-12 border-gray-200"
                                    variant="outline"
                                />
                                <Button
                                    onClick={onFormat}
                                    disabled={!options.sql.trim() || isFormatting}
                                    className="flex-1 h-12 bg-solid hover:bg-solid-hover text-white font-semibold cursor-pointer"
                                >
                                    Format SQL
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Output Panel */}
                    <div className="p-6 bg-gray-50/30 flex flex-col">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                                Formatted output
                                {stats && result?.isValid && (
                                    <span className="text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full font-semibold">
                                        {(stats.formattedSize / 1024).toFixed(2)} KB
                                    </span>
                                )}
                            </h3>
                            <div className="flex items-center gap-2">
                                {result?.executionTime !== undefined && result.isValid && result.formatted && (
                                    <span className="text-xs font-semibold text-gray-400 tabular-nums">
                                        {result.executionTime.toFixed(2)}ms
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="flex-1 relative min-h-[400px]">
                            <div
                                className={cn(
                                    'w-full h-full p-4 rounded-xl border font-mono text-[13px] leading-relaxed overflow-auto transition duration-300',
                                    result?.isValid && result?.formatted
                                        ? 'bg-surface border-gray-200 text-ink'
                                        : 'bg-gray-100/50 border-dashed border-gray-300 text-gray-400 flex flex-col items-center justify-center gap-4',
                                )}
                            >
                                {isFormatting ? (
                                    <div className="flex flex-col items-center justify-center h-full gap-3">
                                        <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-primary" />
                                    </div>
                                ) : result?.isValid && result?.formatted ? (
                                    <pre className="w-full whitespace-pre-wrap break-all">{result.formatted}</pre>
                                ) : (
                                    <EmptyState className="w-full">Formatted SQL appears here</EmptyState>
                                )}
                            </div>

                            {result?.isValid && result?.formatted && (
                                <div className="absolute top-3 right-3 flex gap-2">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={handleDownload}
                                        className="h-9 bg-surface/90 border-gray-200 font-semibold hover:bg-surface cursor-pointer"
                                    >
                                        <DownloadSimple className="w-4 h-4 mr-2" weight="duotone" />
                                        Save
                                    </Button>
                                    <CopyButton
                                        value={result.formatted}
                                        size="sm"
                                        className="h-9 font-semibold px-4 transition"
                                        variant="default"
                                    />
                                </div>
                            )}
                        </div>

                        {stats && result?.isValid && options.sql.trim() && (
                            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-gray-200 pt-4">
                                <div className="text-center">
                                    <p className="text-xs text-gray-400 font-semibold mb-1">Original size</p>
                                    <p className="text-sm font-semibold text-ink">
                                        {stats.originalSize.toLocaleString()} bytes
                                    </p>
                                </div>
                                <div className="text-center border-x border-gray-100">
                                    <p className="text-xs text-gray-400 font-semibold mb-1">Formatted size</p>
                                    <p className="text-sm font-semibold text-gray-700">
                                        {stats.formattedSize.toLocaleString()} bytes
                                    </p>
                                </div>
                                <div className="text-center">
                                    <p className="text-xs text-gray-400 font-semibold mb-1">Diff</p>
                                    <p
                                        className={cn(
                                            'text-sm font-semibold',
                                            stats.formattedSize > stats.originalSize
                                                ? 'text-gray-700'
                                                : 'text-success-600',
                                        )}
                                    >
                                        {stats.formattedSize > stats.originalSize ? '+' : ''}
                                        {stats.originalSize > 0
                                            ? ((stats.formattedSize / stats.originalSize - 1) * 100).toFixed(1)
                                            : '0.0'}
                                        %
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
