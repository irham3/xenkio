'use client';

import { useId, useState } from 'react';
import {
    DownloadSimple,
    Globe,
    Link,
    TreeStructure,
    Plus,
    ArrowCounterClockwise,
    Trash,
    Warning,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CopyButton } from '@/components/shared';
import { useSitemapGenerator } from '../hooks/use-sitemap-generator';
import { CHANGE_FREQUENCIES, PRESETS } from '../lib/sitemap-utils';

// Rendering thousands of input rows or a multi-megabyte <pre> would freeze the tab.
const ENTRY_PAGE_SIZE = 50;
const PREVIEW_CHAR_LIMIT = 50_000;
const PRIORITIES = Array.from({ length: 11 }, (_, index) => index / 10);

export function SitemapGenerator() {
    const {
        config,
        output,
        urlCount,
        warnings,
        bulkPaths,
        setBulkPaths,
        updateBaseUrl,
        addUrl,
        removeUrl,
        updateUrl,
        importPaths,
        applyPreset,
        resetConfig,
        downloadFile,
    } = useSitemapGenerator();

    const fieldId = useId();
    const [visibleCount, setVisibleCount] = useState(ENTRY_PAGE_SIZE);
    const hiddenCount = Math.max(0, config.urls.length - visibleCount);

    return (
        <div className="w-full space-y-8">
            <div className="panel p-6 md:p-8">
                <h3 className="text-lg font-semibold text-ink mb-4">Quick presets</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {PRESETS.map((preset) => (
                        <button
                            key={preset.label}
                            onClick={() => applyPreset(preset.paths)}
                            className="p-3 rounded-xl border-2 border-gray-100 hover:border-primary-200 hover:bg-primary-50/30 transition-colors cursor-pointer text-left group"
                        >
                            <span className="text-sm font-semibold text-ink block group-hover:text-brand transition-colors">
                                {preset.label}
                            </span>
                            <span className="text-xs text-gray-600 mt-1 block leading-snug">{preset.description}</span>
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6 min-w-0">
                    <div className="panel p-6 md:p-8">
                        <h3 className="text-lg font-semibold text-ink mb-6 flex items-center gap-2">
                            <Globe className="h-5 w-5 text-brand" weight="duotone" />
                            Website settings
                        </h3>

                        <div className="space-y-2 mb-6">
                            <label htmlFor={`${fieldId}-base`} className="text-xs font-semibold text-gray-600">
                                Base URL
                            </label>
                            <input
                                id={`${fieldId}-base`}
                                type="url"
                                value={config.baseUrl}
                                onChange={(e) => updateBaseUrl(e.target.value)}
                                className="field w-full text-sm font-mono"
                                placeholder="https://example.com"
                            />
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label htmlFor={`${fieldId}-bulk`} className="text-xs font-semibold text-gray-600">
                                    Bulk path import
                                </label>
                                <Button
                                    onClick={importPaths}
                                    variant="outline"
                                    className="rounded-xl border-gray-200 hover:bg-primary-50 hover:text-brand hover:border-primary-200 cursor-pointer"
                                >
                                    Import
                                </Button>
                            </div>
                            <textarea
                                id={`${fieldId}-bulk`}
                                value={bulkPaths}
                                onChange={(e) => setBulkPaths(e.target.value)}
                                className="field w-full min-h-[90px] text-sm font-mono resize-y"
                                placeholder={'/\n/about\n/contact\n/blog/post-1'}
                            />
                            <p className="text-xs text-gray-600">
                                One path or full URL per line. Your site is not crawled
                            </p>
                        </div>
                    </div>

                    <div className="panel p-6 md:p-8">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                            <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
                                <TreeStructure className="h-5 w-5 text-brand" weight="duotone" />
                                URL entries
                            </h3>
                            <Button
                                onClick={addUrl}
                                variant="outline"
                                className="rounded-xl border-gray-200 hover:bg-primary-50 hover:text-brand hover:border-primary-200 cursor-pointer"
                            >
                                <Plus className="h-4 w-4 mr-1" weight="duotone" />
                                Add URL
                            </Button>
                        </div>

                        <div className="space-y-4">
                            {config.urls.slice(0, visibleCount).map((entry, index) => (
                                <div key={entry.id} className="border border-gray-200 rounded-xl p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-brand bg-primary-50 px-2 py-1 rounded-lg">
                                            URL {index + 1}
                                        </span>
                                        {config.urls.length > 1 && (
                                            <button
                                                type="button"
                                                aria-label={`Remove URL ${index + 1}`}
                                                onClick={() => removeUrl(entry.id)}
                                                className="p-1.5 rounded-lg text-gray-600 hover:text-error-600 hover:bg-error-50 transition-colors cursor-pointer"
                                            >
                                                <Trash className="h-3.5 w-3.5" weight="duotone" />
                                            </button>
                                        )}
                                    </div>

                                    <div className="space-y-2">
                                        <label
                                            htmlFor={`${entry.id}-path`}
                                            className="text-xs font-semibold text-gray-600 flex items-center gap-1.5"
                                        >
                                            <Link className="h-3 w-3" />
                                            URL path or full URL
                                        </label>
                                        <input
                                            id={`${entry.id}-path`}
                                            type="text"
                                            value={entry.path}
                                            onChange={(e) => updateUrl(entry.id, { path: e.target.value })}
                                            className="field w-full text-sm font-mono"
                                            placeholder="/about"
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <div className="space-y-2">
                                            <label
                                                htmlFor={`${entry.id}-lastmod`}
                                                className="text-xs font-semibold text-gray-600"
                                            >
                                                Last modified
                                            </label>
                                            <input
                                                id={`${entry.id}-lastmod`}
                                                type="date"
                                                value={entry.lastmod}
                                                onChange={(e) => updateUrl(entry.id, { lastmod: e.target.value })}
                                                className="field w-full text-sm"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <label
                                                htmlFor={`${entry.id}-changefreq`}
                                                className="text-xs font-semibold text-gray-600"
                                            >
                                                Change freq
                                            </label>
                                            <select
                                                id={`${entry.id}-changefreq`}
                                                value={entry.changefreq}
                                                onChange={(e) =>
                                                    updateUrl(entry.id, {
                                                        changefreq: CHANGE_FREQUENCIES.find(
                                                            (value) => value === e.target.value,
                                                        ),
                                                    })
                                                }
                                                className="field w-full text-sm cursor-pointer"
                                            >
                                                {CHANGE_FREQUENCIES.map((value) => (
                                                    <option key={value} value={value}>
                                                        {value}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="space-y-2">
                                            <label
                                                htmlFor={`${entry.id}-priority`}
                                                className="text-xs font-semibold text-gray-600"
                                            >
                                                Priority (0-1)
                                            </label>
                                            <select
                                                id={`${entry.id}-priority`}
                                                value={entry.priority}
                                                onChange={(e) =>
                                                    updateUrl(entry.id, { priority: Number(e.target.value) })
                                                }
                                                className="field w-full text-sm cursor-pointer"
                                            >
                                                {PRIORITIES.map((value) => (
                                                    <option key={value} value={value}>
                                                        {value.toFixed(1)}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {hiddenCount > 0 && (
                            <Button
                                onClick={() => setVisibleCount((count) => count + ENTRY_PAGE_SIZE)}
                                variant="outline"
                                className="w-full mt-4 rounded-xl border-gray-200 cursor-pointer"
                            >
                                Show more ({hiddenCount} hidden)
                            </Button>
                        )}

                        <p className="text-xs text-gray-600 mt-4 leading-relaxed">
                            Google ignores priority and change frequency, and uses last modified only when accurate
                        </p>
                    </div>
                </div>

                <div className="space-y-6 min-w-0">
                    <div className="panel p-6 md:p-8 lg:sticky lg:top-24">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                            <h3 className="text-lg font-semibold text-ink">Generated sitemap.xml</h3>
                            <div className="flex items-center gap-2">
                                <Button onClick={resetConfig} variant="outline">
                                    <ArrowCounterClockwise className="h-3.5 w-3.5 mr-1" weight="duotone" />
                                    Reset
                                </Button>
                                <CopyButton value={output} label="Copy" className="min-h-11 rounded-full" />
                            </div>
                        </div>

                        <div
                            role="region"
                            aria-label="Sitemap XML preview"
                            className="theme-fixed bg-ink rounded-xl p-5 overflow-auto max-h-[60vh]"
                        >
                            <pre className="font-mono text-sm text-gray-100 whitespace-pre-wrap wrap-anywhere leading-relaxed select-all">
                                {output.slice(0, PREVIEW_CHAR_LIMIT)}
                            </pre>
                        </div>

                        <p className="text-xs text-gray-600 mt-3">
                            {urlCount} URL(s) in the sitemap
                            {output.length > PREVIEW_CHAR_LIMIT &&
                                '. Preview is shortened; copy and download include everything'}
                        </p>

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

                        <Button
                            onClick={downloadFile}
                            disabled={urlCount === 0}
                            className={cn(
                                'w-full mt-4 h-12 rounded-xl font-semibold text-base cursor-pointer',
                                'bg-solid hover:bg-solid-hover text-white transition-colors',
                            )}
                        >
                            <DownloadSimple className="h-5 w-5 mr-2" weight="duotone" />
                            Download sitemap.xml
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
