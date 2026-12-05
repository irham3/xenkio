'use client';

import { useId, useState } from 'react';
import {
    Robot,
    Plus,
    Trash,
    DownloadSimple,
    ArrowCounterClockwise,
    Globe,
    CaretDown,
    CaretUp,
    Warning,
    X,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { CopyButton } from '@/components/shared';
import { useRobotsTxtGenerator } from '../hooks/use-robots-txt-generator';
import { PRESETS, COMMON_USER_AGENTS, COMMON_PATHS, getWarnings } from '../lib/robots-txt-utils';

export function RobotsTxtGenerator() {
    const {
        config,
        output,
        addRule,
        removeRule,
        updateRule,
        addPathToRule,
        updatePathInRule,
        removePathFromRule,
        addSitemap,
        updateSitemap,
        removeSitemap,
        applyPreset,
        resetConfig,
        downloadFile,
    } = useRobotsTxtGenerator();

    // Track collapsed rules so new, preset and reset rules start open.
    const [collapsedRules, setCollapsedRules] = useState<Set<string>>(new Set());
    const fieldId = useId();
    const userAgentListId = `${fieldId}-user-agents`;
    const pathListId = `${fieldId}-paths`;
    const warnings = getWarnings(config);

    const toggleRule = (id: string) => {
        setCollapsedRules((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    return (
        <div className="w-full space-y-8">
            <datalist id={userAgentListId}>
                {COMMON_USER_AGENTS.map((ua) => (
                    <option key={ua} value={ua} />
                ))}
            </datalist>
            <datalist id={pathListId}>
                {COMMON_PATHS.map((p) => (
                    <option key={p} value={p} />
                ))}
            </datalist>

            {/* Presets */}
            <div className="panel p-6 md:p-8">
                <h3 className="text-lg font-semibold text-ink mb-4">Quick presets</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {PRESETS.map((preset) => (
                        <button
                            key={preset.label}
                            onClick={() => applyPreset(preset.config)}
                            className="p-3 rounded-xl border-2 border-gray-100 hover:border-primary-200 hover:bg-primary-50/30 transition-colors cursor-pointer text-left group"
                        >
                            <span className="text-sm font-semibold text-ink block group-hover:text-primary transition-colors">
                                {preset.label}
                            </span>
                            <span className="text-xs text-gray-600 mt-1 block leading-snug">{preset.description}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Configuration Panel */}
                <div className="space-y-6 min-w-0">
                    {/* Rules */}
                    <div className="panel p-6 md:p-8">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                            <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
                                <Robot className="h-5 w-5 text-primary" weight="duotone" />
                                User-agent rules
                            </h3>
                            <Button
                                onClick={addRule}
                                variant="outline"
                                className="rounded-xl border-gray-200 hover:bg-primary-50 hover:text-primary hover:border-primary-200 cursor-pointer"
                            >
                                <Plus className="h-4 w-4 mr-1" weight="duotone" />
                                Add rule
                            </Button>
                        </div>

                        <div className="space-y-4">
                            <AnimatePresence>
                                {config.rules.map((rule) => (
                                    <motion.div
                                        key={rule.id}
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="border border-gray-200 rounded-xl overflow-hidden"
                                    >
                                        {/* Rule header */}
                                        <div className="flex items-center gap-2 pr-4 bg-gray-50">
                                            <button
                                                type="button"
                                                onClick={() => toggleRule(rule.id)}
                                                aria-expanded={!collapsedRules.has(rule.id)}
                                                className="flex flex-1 min-w-0 items-center justify-between gap-3 p-4 cursor-pointer text-left hover:bg-gray-100 transition-colors"
                                            >
                                                <span className="flex min-w-0 items-center gap-3">
                                                    <span className="text-xs font-semibold text-primary bg-primary-50 px-2 py-1 rounded-lg">
                                                        UA
                                                    </span>
                                                    <span className="font-semibold text-sm text-ink font-mono truncate">
                                                        {rule.userAgent || '(no user-agent)'}
                                                    </span>
                                                </span>
                                                {collapsedRules.has(rule.id) ? (
                                                    <CaretDown
                                                        className="h-4 w-4 shrink-0 text-gray-600"
                                                        weight="duotone"
                                                    />
                                                ) : (
                                                    <CaretUp
                                                        className="h-4 w-4 shrink-0 text-gray-600"
                                                        weight="duotone"
                                                    />
                                                )}
                                            </button>
                                            {config.rules.length > 1 && (
                                                <button
                                                    type="button"
                                                    aria-label={`Remove rule for ${rule.userAgent || 'empty user-agent'}`}
                                                    onClick={() => removeRule(rule.id)}
                                                    className="p-1.5 rounded-lg text-gray-600 hover:text-error-600 hover:bg-error-50 transition-colors cursor-pointer"
                                                >
                                                    <Trash className="h-3.5 w-3.5" weight="duotone" />
                                                </button>
                                            )}
                                        </div>

                                        {/* Rule body */}
                                        {!collapsedRules.has(rule.id) && (
                                            <div className="p-4 space-y-5">
                                                {/* User Agent */}
                                                <div className="space-y-2">
                                                    <label
                                                        htmlFor={`${rule.id}-ua`}
                                                        className="text-xs font-semibold text-gray-600"
                                                    >
                                                        User-Agent
                                                    </label>
                                                    <div className="relative">
                                                        <input
                                                            id={`${rule.id}-ua`}
                                                            type="text"
                                                            value={rule.userAgent}
                                                            onChange={(e) =>
                                                                updateRule(rule.id, { userAgent: e.target.value })
                                                            }
                                                            className="field w-full text-sm font-mono"
                                                            placeholder="e.g. Googlebot"
                                                            list={userAgentListId}
                                                        />
                                                    </div>
                                                </div>

                                                {/* Disallow paths */}
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-semibold text-error-600">
                                                            Disallow
                                                        </span>
                                                        <button
                                                            type="button"
                                                            aria-label="Add Disallow path"
                                                            onClick={() => addPathToRule(rule.id, 'disallow')}
                                                            className="text-xs font-medium text-gray-600 hover:text-primary transition-colors cursor-pointer flex items-center gap-1"
                                                        >
                                                            <Plus className="h-3 w-3" weight="duotone" />
                                                            Add
                                                        </button>
                                                    </div>
                                                    {rule.disallow.length === 0 ? (
                                                        <p className="text-xs text-gray-600 py-2">
                                                            No disallow paths, so everything is crawlable
                                                        </p>
                                                    ) : (
                                                        <div className="space-y-2">
                                                            {rule.disallow.map((path, idx) => (
                                                                <div key={idx} className="flex items-center gap-2">
                                                                    <input
                                                                        type="text"
                                                                        aria-label={`Disallow path ${idx + 1}`}
                                                                        value={path}
                                                                        onChange={(e) =>
                                                                            updatePathInRule(
                                                                                rule.id,
                                                                                'disallow',
                                                                                idx,
                                                                                e.target.value,
                                                                            )
                                                                        }
                                                                        className="field flex-1 min-w-0 bg-error-50 border-error-500/20 text-sm font-mono"
                                                                        placeholder="/path/"
                                                                        list={pathListId}
                                                                    />
                                                                    <button
                                                                        type="button"
                                                                        aria-label={`Remove Disallow path ${idx + 1}`}
                                                                        onClick={() =>
                                                                            removePathFromRule(rule.id, 'disallow', idx)
                                                                        }
                                                                        className="p-1.5 rounded-lg text-gray-300 hover:text-error-600 hover:bg-error-50 transition-colors cursor-pointer"
                                                                    >
                                                                        <X className="h-3.5 w-3.5" weight="duotone" />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Allow paths */}
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-xs font-semibold text-success-700">
                                                            Allow
                                                        </span>
                                                        <button
                                                            type="button"
                                                            aria-label="Add Allow path"
                                                            onClick={() => addPathToRule(rule.id, 'allow')}
                                                            className="text-xs font-medium text-gray-600 hover:text-primary transition-colors cursor-pointer flex items-center gap-1"
                                                        >
                                                            <Plus className="h-3 w-3" weight="duotone" />
                                                            Add
                                                        </button>
                                                    </div>
                                                    {rule.allow.length === 0 ? (
                                                        <p className="text-xs text-gray-600 py-2">No allow paths</p>
                                                    ) : (
                                                        <div className="space-y-2">
                                                            {rule.allow.map((path, idx) => (
                                                                <div key={idx} className="flex items-center gap-2">
                                                                    <input
                                                                        type="text"
                                                                        aria-label={`Allow path ${idx + 1}`}
                                                                        value={path}
                                                                        onChange={(e) =>
                                                                            updatePathInRule(
                                                                                rule.id,
                                                                                'allow',
                                                                                idx,
                                                                                e.target.value,
                                                                            )
                                                                        }
                                                                        className="field flex-1 min-w-0 bg-success-50/50 border-success-100 text-sm font-mono"
                                                                        placeholder="/path/"
                                                                        list={pathListId}
                                                                    />
                                                                    <button
                                                                        type="button"
                                                                        aria-label={`Remove Allow path ${idx + 1}`}
                                                                        onClick={() =>
                                                                            removePathFromRule(rule.id, 'allow', idx)
                                                                        }
                                                                        className="p-1.5 rounded-lg text-gray-300 hover:text-error-600 hover:bg-error-50 transition-colors cursor-pointer"
                                                                    >
                                                                        <X className="h-3.5 w-3.5" weight="duotone" />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Crawl Delay */}
                                                <div className="space-y-2">
                                                    <label
                                                        htmlFor={`${rule.id}-delay`}
                                                        className="text-xs font-semibold text-gray-600"
                                                    >
                                                        Crawl delay (seconds)
                                                    </label>
                                                    <input
                                                        id={`${rule.id}-delay`}
                                                        type="number"
                                                        value={rule.crawlDelay ?? ''}
                                                        onChange={(e) =>
                                                            updateRule(rule.id, {
                                                                crawlDelay: e.target.value
                                                                    ? parseInt(e.target.value, 10)
                                                                    : undefined,
                                                            })
                                                        }
                                                        className="field w-full text-sm font-mono"
                                                        placeholder="Optional"
                                                        min={0}
                                                        max={120}
                                                    />
                                                    <p className="text-xs text-gray-600">
                                                        Google ignores this directive
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* Sitemaps */}
                    <div className="panel p-6 md:p-8">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
                                <Globe className="h-5 w-5 text-primary" weight="duotone" />
                                Sitemaps
                            </h3>
                            <Button
                                onClick={addSitemap}
                                variant="outline"
                                className="rounded-xl border-gray-200 hover:bg-primary-50 hover:text-primary hover:border-primary-200 cursor-pointer"
                            >
                                <Plus className="h-4 w-4 mr-1" weight="duotone" />
                                Add
                            </Button>
                        </div>
                        {config.sitemaps.length === 0 ? (
                            <p className="text-sm text-gray-600 py-4 text-center">No sitemaps added</p>
                        ) : (
                            <div className="space-y-2">
                                {config.sitemaps.map((sitemap, idx) => (
                                    <div key={idx} className="flex items-center gap-2">
                                        <input
                                            type="url"
                                            aria-label={`Sitemap URL ${idx + 1}`}
                                            value={sitemap}
                                            onChange={(e) => updateSitemap(idx, e.target.value)}
                                            className="field flex-1 min-w-0 text-sm font-mono"
                                            placeholder="https://example.com/sitemap.xml"
                                        />
                                        <button
                                            type="button"
                                            aria-label={`Remove sitemap URL ${idx + 1}`}
                                            onClick={() => removeSitemap(idx)}
                                            className="p-2 rounded-lg text-gray-300 hover:text-error-600 hover:bg-error-50 transition-colors cursor-pointer"
                                        >
                                            <X className="h-4 w-4" weight="duotone" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Output Panel */}
                <div className="space-y-6 min-w-0">
                    <div className="panel p-6 md:p-8 lg:sticky lg:top-24">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                            <h3 className="text-lg font-semibold text-ink">Generated robots.txt</h3>
                            <div className="flex items-center gap-2">
                                <Button onClick={resetConfig} variant="outline">
                                    <ArrowCounterClockwise className="h-3.5 w-3.5 mr-1" weight="duotone" />
                                    Reset
                                </Button>
                                <CopyButton value={output} label="Copy" className="min-h-11 rounded-full" />
                            </div>
                        </div>

                        {/* Output preview */}
                        <div className="bg-ink rounded-xl p-5 overflow-auto max-h-[60vh]">
                            <pre className="font-mono text-sm text-gray-100 whitespace-pre-wrap wrap-anywhere leading-relaxed select-all">
                                {output}
                            </pre>
                        </div>

                        {warnings.length > 0 && (
                            <ul
                                aria-live="polite"
                                className="mt-4 space-y-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs leading-relaxed"
                            >
                                {warnings.map((warning) => (
                                    <li key={warning} className="flex items-start gap-2">
                                        <Warning className="h-4 w-4 shrink-0" weight="duotone" />
                                        {warning}
                                    </li>
                                ))}
                            </ul>
                        )}

                        {/* Download button */}
                        <Button
                            onClick={downloadFile}
                            className={cn(
                                'w-full mt-4 h-12 rounded-xl font-semibold text-base cursor-pointer',
                                'bg-ink hover:bg-primary-900 text-white transition-colors',
                            )}
                        >
                            <DownloadSimple className="h-5 w-5 mr-2" weight="duotone" />
                            Download robots.txt
                        </Button>

                        <p className="mt-4 text-xs leading-relaxed text-gray-600">
                            Place the file at your site root, such as{' '}
                            <code className="font-mono">https://example.com/robots.txt</code>. It is a request, not
                            access control: some bots, including some user-triggered AI fetchers, may ignore it.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
