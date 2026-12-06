'use client';

import { useState, useMemo, useCallback } from 'react';
import { useRegexTester } from '../hooks/use-regex-tester';
import { COMMON_PATTERNS, FLAG_DESCRIPTIONS, FLAG_KEYS } from '../constants';
import { MAX_MATCHES } from '../lib/regex-utils';
import { Button } from '@/components/ui/button';
import { CopyButton, EmptyState } from '@/components/shared';
import { Label } from '@/components/ui/label';
import { Copy, Check, CaretDown, WarningCircle } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';

// Longer replacement output is cut off in the preview; the copy button still gets all of it.
const PREVIEW_LIMIT = 100_000;

export function RegexTester() {
    const {
        options,
        result,
        evaluatedText,
        flagsString,
        isProcessing,
        updatePattern,
        updateTestText,
        updateReplacement,
        updateFlag,
        clearAll,
    } = useRegexTester();

    const [copied, setCopied] = useState(false);
    const [copyError, setCopyError] = useState(false);
    const [showPatternDropdown, setShowPatternDropdown] = useState(false);

    const handleCopy = useCallback(async () => {
        if (options.pattern) {
            try {
                // RegExp escapes "/" so the copied literal is valid JavaScript.
                let literal = `/${options.pattern}/${flagsString}`;
                try {
                    literal = new RegExp(options.pattern, flagsString).toString();
                } catch {
                    // An invalid pattern is copied as typed.
                }
                await navigator.clipboard.writeText(literal);
                setCopied(true);
                setCopyError(false);
                setTimeout(() => setCopied(false), 2000);
            } catch {
                setCopyError(true);
                setTimeout(() => setCopyError(false), 2000);
            }
        }
    }, [options.pattern, flagsString]);

    const handleSelectPattern = useCallback(
        (pattern: string) => {
            updatePattern(pattern);
            setShowPatternDropdown(false);
        },
        [updatePattern],
    );

    // Highlighted text with matches
    const highlightedText = useMemo(() => {
        if (!result || !result.isValid || result.matches.length === 0) {
            return null;
        }

        const text = evaluatedText;
        const matches = result.matches;
        const parts: { text: string; isMatch: boolean; matchIndex: number }[] = [];
        let lastIndex = 0;

        matches.forEach((match, idx) => {
            // Add non-matching text before this match
            if (match.index > lastIndex) {
                parts.push({
                    text: text.slice(lastIndex, match.index),
                    isMatch: false,
                    matchIndex: -1,
                });
            }
            // Add the match
            parts.push({
                text: match.match,
                isMatch: true,
                matchIndex: idx,
            });
            lastIndex = match.index + match.length;
        });

        // Add remaining text after last match
        if (lastIndex < text.length) {
            parts.push({
                text: text.slice(lastIndex),
                isMatch: false,
                matchIndex: -1,
            });
        }

        return parts;
    }, [result, evaluatedText]);

    return (
        <div className="w-full">
            {/* Main Tool Area */}
            <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-5 gap-0">
                    {/* LEFT PANEL: Pattern & Options */}
                    <div className="lg:col-span-2 p-5 lg:p-6 border-b lg:border-b-0 lg:border-r border-gray-100 bg-surface">
                        <div className="space-y-5">
                            {/* Pattern Input */}
                            <div className="space-y-2">
                                <div className="flex items-baseline justify-between">
                                    <Label htmlFor="regex-pattern" className="text-sm font-semibold text-ink">
                                        Regular expression
                                    </Label>
                                    {result?.isValid && options.pattern && (
                                        <span className="text-xs text-gray-400 font-medium">/{flagsString}</span>
                                    )}
                                </div>
                                <div className="relative">
                                    <div className="flex items-center">
                                        <span className="absolute left-3 text-gray-400 font-mono text-sm">/</span>
                                        <input
                                            id="regex-pattern"
                                            type="text"
                                            value={options.pattern}
                                            onChange={(e) => updatePattern(e.target.value)}
                                            placeholder="Enter regex pattern..."
                                            className={cn(
                                                'w-full pl-6 pr-16 py-3 text-[14px] font-mono bg-surface border rounded-[0.875rem] focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-surface outline-none transition placeholder:text-gray-400',
                                                result && !result.isValid && options.pattern
                                                    ? 'border-error-500 bg-error-50'
                                                    : 'border-gray-200',
                                            )}
                                        />
                                        <span className="absolute right-3 text-gray-400 font-mono text-sm">
                                            /{flagsString}
                                        </span>
                                    </div>
                                </div>
                                {result && !result.isValid && result.error && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -5 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="flex items-start gap-2 text-error-600 text-xs bg-error-50 px-3 py-2 rounded-lg border border-error-500/20"
                                    >
                                        <WarningCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" weight="duotone" />
                                        <span>{result.error}</span>
                                    </motion.div>
                                )}
                            </div>

                            {/* Common Patterns Dropdown */}
                            <div className="space-y-2 relative">
                                <Label htmlFor="common-patterns-btn" className="text-sm font-semibold text-ink">
                                    Common patterns
                                </Label>
                                <div className="relative">
                                    <button
                                        id="common-patterns-btn"
                                        type="button"
                                        onClick={() => setShowPatternDropdown(!showPatternDropdown)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Escape' && showPatternDropdown) {
                                                setShowPatternDropdown(false);
                                            }
                                        }}
                                        aria-haspopup="listbox"
                                        aria-expanded={showPatternDropdown}
                                        aria-controls="common-patterns-listbox"
                                        className="w-full flex items-center justify-between bg-surface border border-gray-300 text-ink text-sm rounded-[0.875rem] p-3 outline-none transition hover:bg-gray-100 cursor-pointer focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400"
                                    >
                                        <span className="text-gray-500">Select a pattern...</span>
                                        <CaretDown
                                            className={cn(
                                                'w-4 h-4 text-gray-500 transition-transform',
                                                showPatternDropdown && 'rotate-180',
                                            )}
                                            weight="duotone"
                                        />
                                    </button>
                                    <AnimatePresence>
                                        {showPatternDropdown && (
                                            <motion.div
                                                id="common-patterns-listbox"
                                                role="listbox"
                                                aria-label="Common regex patterns"
                                                initial={{ opacity: 0, y: -10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -10 }}
                                                className="absolute z-10 w-full mt-2 bg-surface border border-gray-200 rounded-xl shadow-soft max-h-60 overflow-y-auto"
                                            >
                                                {COMMON_PATTERNS.map((p) => (
                                                    <button
                                                        key={p.name}
                                                        type="button"
                                                        role="option"
                                                        aria-selected={options.pattern === p.pattern}
                                                        onClick={() => handleSelectPattern(p.pattern)}
                                                        className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0 focus:bg-gray-50 focus:outline-none"
                                                    >
                                                        <span className="text-sm font-medium text-ink">{p.name}</span>
                                                        <p className="text-xs text-gray-500 mt-0.5">{p.description}</p>
                                                    </button>
                                                ))}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>

                            {/* Flags */}
                            <div className="space-y-3 pt-4 border-t border-gray-100">
                                <Label className="text-sm font-semibold text-ink">Flags</Label>
                                <div className="grid grid-cols-2 gap-2">
                                    {FLAG_KEYS.map((key) => [key, FLAG_DESCRIPTIONS[key]] as const).map(
                                        ([key, desc]) => (
                                            <label
                                                key={key}
                                                className={cn(
                                                    'flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer transition',
                                                    options.flags[key]
                                                        ? 'bg-primary-50 border-primary-200 text-primary-700'
                                                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100',
                                                )}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={options.flags[key]}
                                                    onChange={(e) => updateFlag(key, e.target.checked)}
                                                    className="sr-only"
                                                />
                                                <span
                                                    className={cn(
                                                        'w-5 h-5 flex items-center justify-center text-xs font-mono font-semibold rounded',
                                                        options.flags[key]
                                                            ? 'bg-solid text-white'
                                                            : 'bg-gray-200 text-gray-500',
                                                    )}
                                                >
                                                    {desc.flag}
                                                </span>
                                                <span className="text-xs font-medium">{desc.label}</span>
                                            </label>
                                        ),
                                    )}
                                </div>
                            </div>

                            {/* Test Text Input */}
                            <div className="space-y-2 pt-4 border-t border-gray-100">
                                <div className="flex items-baseline justify-between">
                                    <Label htmlFor="test-text" className="text-sm font-semibold text-ink">
                                        Test string
                                    </Label>
                                    <span className="text-xs text-gray-400 font-medium tabular-nums">
                                        {options.testText.length} chars
                                    </span>
                                </div>
                                <textarea
                                    id="test-text"
                                    value={options.testText}
                                    onChange={(e) => updateTestText(e.target.value)}
                                    placeholder="Enter text to test against..."
                                    className="w-full min-h-[120px] p-3 text-[14px] leading-relaxed bg-surface border border-gray-300 rounded-[0.875rem] focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-surface outline-none transition resize-none placeholder:text-gray-400"
                                />
                            </div>

                            {/* Substitution */}
                            <div className="space-y-2">
                                <label className="flex items-center gap-2 text-sm font-semibold text-ink cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={options.replacement !== null}
                                        onChange={(e) => updateReplacement(e.target.checked ? '' : null)}
                                        className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                                    />
                                    Preview replacement
                                </label>
                                {options.replacement !== null && (
                                    <input
                                        type="text"
                                        aria-label="Replacement string"
                                        value={options.replacement}
                                        onChange={(e) => updateReplacement(e.target.value)}
                                        placeholder="Replacement, e.g. $1 or $<name>"
                                        spellCheck={false}
                                        className="w-full px-3 py-2.5 text-[14px] font-mono bg-surface border border-gray-300 rounded-[0.875rem] focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 focus:bg-surface outline-none transition placeholder:text-gray-400"
                                    />
                                )}
                            </div>

                            {/* Actions */}
                            <div className="flex gap-2 pt-2">
                                <Button
                                    onClick={clearAll}
                                    variant="outline"
                                    className="flex-1 border-gray-200 text-gray-600 hover:bg-gray-100"
                                >
                                    Clear
                                </Button>
                                <Button
                                    onClick={handleCopy}
                                    disabled={!options.pattern}
                                    className={cn(
                                        'flex-1 transition-colors',
                                        copyError
                                            ? 'bg-danger hover:bg-danger text-white'
                                            : 'bg-solid hover:bg-solid-hover text-white',
                                    )}
                                >
                                    {copied ? (
                                        <>
                                            <Check className="w-4 h-4 mr-2" weight="duotone" />
                                            Copied
                                        </>
                                    ) : copyError ? (
                                        <>
                                            <WarningCircle className="w-4 h-4 mr-2" weight="duotone" />
                                            Failed
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="w-4 h-4 mr-2" weight="duotone" />
                                            Copy regex
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT PANEL: Results */}
                    <div className="lg:col-span-3 p-5 lg:p-6 bg-gray-50/50 flex flex-col min-h-[400px] border-l border-gray-100">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-semibold text-ink">Results</h3>
                            {isProcessing ? (
                                <span role="status" className="text-[12px] font-medium text-gray-500">
                                    Running...
                                </span>
                            ) : (
                                result &&
                                result.executionTime > 0 && (
                                    <span className="text-[12px] font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
                                        {result.executionTime.toFixed(2)}ms
                                    </span>
                                )
                            )}
                        </div>

                        {/* Match Count Badge */}
                        {result?.isValid && options.pattern && (
                            <div className="mb-4">
                                <div
                                    className={cn(
                                        'inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium',
                                        result.matchCount > 0
                                            ? 'bg-success-100 text-success-700'
                                            : 'bg-gray-100 text-gray-600',
                                    )}
                                >
                                    <span className="font-semibold">
                                        {result.matchCount}
                                        {result.truncated && '+'}
                                    </span>
                                    <span>match{result.matchCount !== 1 ? 'es' : ''} found</span>
                                </div>
                            </div>
                        )}

                        {/* Highlighted Text Preview */}
                        <div className="flex-1 relative">
                            <div className="w-full h-full min-h-[200px] p-4 rounded-xl border border-gray-200 bg-surface overflow-auto">
                                {!result ? (
                                    <EmptyState className="h-full">Enter a pattern to see matches</EmptyState>
                                ) : !result.isValid ? (
                                    <EmptyState className="h-full">See the error under the pattern</EmptyState>
                                ) : highlightedText ? (
                                    <pre className="font-mono text-sm text-gray-700 whitespace-pre-wrap break-all leading-relaxed">
                                        {highlightedText.map((part, idx) => (
                                            <span
                                                key={idx}
                                                className={cn(
                                                    part.isMatch && 'bg-yellow-200 text-yellow-900 rounded',
                                                    // An empty match has no text, so it is marked with a bar.
                                                    part.isMatch && !part.text && 'border-l-2 border-yellow-500',
                                                )}
                                            >
                                                {part.text}
                                            </span>
                                        ))}
                                    </pre>
                                ) : evaluatedText ? (
                                    <pre className="font-mono text-sm text-gray-400 whitespace-pre-wrap break-all leading-relaxed">
                                        {evaluatedText}
                                    </pre>
                                ) : (
                                    <EmptyState className="h-full">Enter text to test</EmptyState>
                                )}
                            </div>
                        </div>

                        {/* Replacement Preview */}
                        {result?.isValid && result.replaced !== null && (
                            <div className="mt-4 space-y-2">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-semibold text-gray-600 ">Replacement result</h4>
                                    <CopyButton value={result.replaced} />
                                </div>
                                <pre className="max-h-[200px] overflow-auto p-3 bg-surface rounded-lg border border-gray-200 font-mono text-sm text-ink whitespace-pre-wrap break-all">
                                    {result.replaced.slice(0, PREVIEW_LIMIT)}
                                </pre>
                            </div>
                        )}

                        {/* Match List */}
                        {result?.isValid && result.matches.length > 0 && (
                            <div className="mt-4 space-y-2">
                                <h4 className="text-xs font-semibold text-gray-600 ">Match details</h4>
                                <div className="max-h-[200px] overflow-y-auto space-y-2">
                                    {result.matches.slice(0, 50).map((match, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-start gap-3 p-3 bg-surface rounded-lg border border-gray-200 text-sm"
                                        >
                                            <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-primary-100 text-primary-700 font-semibold text-xs rounded-full">
                                                {idx + 1}
                                            </span>
                                            <div className="flex-1 min-w-0">
                                                <div className="font-mono text-ink break-all bg-gray-50 px-2 py-1 rounded">
                                                    {match.match || (
                                                        <span className="text-gray-400 ">(empty string)</span>
                                                    )}
                                                </div>
                                                <div className="flex gap-4 mt-1.5 text-xs text-gray-500">
                                                    <span>
                                                        Index:{' '}
                                                        <span className="font-mono font-medium text-gray-700">
                                                            {match.index}
                                                        </span>
                                                    </span>
                                                    <span>
                                                        Length:{' '}
                                                        <span className="font-mono font-medium text-gray-700">
                                                            {match.length}
                                                        </span>
                                                    </span>
                                                </div>
                                                {match.captures.length > 0 && (
                                                    <div className="mt-2 pt-2 border-t border-gray-100">
                                                        <span className="text-xs text-gray-500 font-medium">
                                                            Groups:
                                                        </span>
                                                        <div className="flex flex-wrap gap-2 mt-1">
                                                            {match.captures.map(({ label, value }) => (
                                                                <span
                                                                    key={label}
                                                                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded text-xs break-all"
                                                                >
                                                                    <span className="font-medium text-gray-600">
                                                                        {label}:
                                                                    </span>
                                                                    {value === undefined ? (
                                                                        <span className="text-gray-400">no match</span>
                                                                    ) : (
                                                                        <span className="font-mono text-ink">
                                                                            {value}
                                                                        </span>
                                                                    )}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    {result.matches.length > 50 && (
                                        <p className="text-xs text-gray-500 text-center py-2">
                                            Showing first 50 of{' '}
                                            {result.truncated ? `more than ${MAX_MATCHES}` : result.matches.length}{' '}
                                            matches
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
