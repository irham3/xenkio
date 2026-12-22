'use client';

import { useId, useState } from 'react';
import { NoteSlip, Leaf, Spread } from '@/components/tools/spread';
import { CopyAction, PresetRow } from '@/features/box-shadow/components/css-sheet';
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
        downloadFile,
    } = useSitemapGenerator();

    const fieldId = useId();
    const [visibleCount, setVisibleCount] = useState(ENTRY_PAGE_SIZE);
    const hiddenCount = Math.max(0, config.urls.length - visibleCount);

    return (
        <Spread
            toolbar={
                <div className="flex flex-wrap items-center gap-x-5">
                    <span className="text-ink">Quick presets</span>
                    <PresetRow
                        names={PRESETS.map((preset) => preset.label)}
                        onPick={(index) => applyPreset(PRESETS[index].paths)}
                    />
                </div>
            }
        >
            <Leaf title="Your site">
                <label htmlFor={`${fieldId}-base`} className="block space-y-1">
                    <span className="text-ink">Base URL</span>
                    <input
                        id={`${fieldId}-base`}
                        type="url"
                        value={config.baseUrl}
                        onChange={(e) => updateBaseUrl(e.target.value)}
                        className="field font-mono"
                        placeholder="https://example.com"
                    />
                </label>

                <div className="space-y-1">
                    <div className="flex items-center justify-between gap-3">
                        <label htmlFor={`${fieldId}-bulk`} className="text-ink">
                            Bulk path import
                        </label>
                        <button type="button" onClick={importPaths} className="link-action">
                            Import
                        </button>
                    </div>
                    <textarea
                        id={`${fieldId}-bulk`}
                        value={bulkPaths}
                        onChange={(e) => setBulkPaths(e.target.value)}
                        className="field min-h-24 resize-y font-mono"
                        placeholder={'/\n/about\n/contact\n/blog/post-1'}
                    />
                    <p className="text-gray-600">One path or full URL per line. Your site is not crawled</p>
                </div>

                <div>
                    {config.urls.slice(0, visibleCount).map((entry, index) => (
                        <div key={entry.id} className="space-y-2 border-t border-dashed border-gray-300 py-2">
                            <div className="flex items-center justify-between gap-3">
                                <h3 className="font-semibold text-ink">URL {index + 1}</h3>
                                {config.urls.length > 1 && (
                                    <button
                                        type="button"
                                        aria-label={`Remove URL ${index + 1}`}
                                        onClick={() => removeUrl(entry.id)}
                                        className="link-action"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                            <div className="space-y-1">
                                <label htmlFor={`${entry.id}-path`} className="block text-ink">
                                    URL path or full URL
                                </label>
                                <input
                                    id={`${entry.id}-path`}
                                    type="text"
                                    value={entry.path}
                                    onChange={(e) => updateUrl(entry.id, { path: e.target.value })}
                                    className="field font-mono"
                                    placeholder="/about"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="space-y-1">
                                    <label htmlFor={`${entry.id}-lastmod`} className="block text-ink">
                                        Last modified
                                    </label>
                                    <input
                                        id={`${entry.id}-lastmod`}
                                        type="date"
                                        value={entry.lastmod}
                                        onChange={(e) => updateUrl(entry.id, { lastmod: e.target.value })}
                                        className="field"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label htmlFor={`${entry.id}-changefreq`} className="block text-ink">
                                        Change frequency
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
                                        className="field cursor-pointer"
                                    >
                                        {CHANGE_FREQUENCIES.map((value) => (
                                            <option key={value} value={value}>
                                                {value}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label htmlFor={`${entry.id}-priority`} className="block text-ink">
                                        Priority (0-1)
                                    </label>
                                    <select
                                        id={`${entry.id}-priority`}
                                        value={entry.priority}
                                        onChange={(e) => updateUrl(entry.id, { priority: Number(e.target.value) })}
                                        className="field cursor-pointer"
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
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <button type="button" onClick={addUrl} className="btn-secondary">
                        Add URL
                    </button>
                    {hiddenCount > 0 && (
                        <button
                            type="button"
                            onClick={() => setVisibleCount((count) => count + ENTRY_PAGE_SIZE)}
                            className="link-action"
                        >
                            Show more ({hiddenCount} hidden)
                        </button>
                    )}
                </div>
                <p className="text-gray-600">
                    Google ignores priority and change frequency, and uses last modified only when accurate
                </p>
            </Leaf>

            <Leaf
                title="sitemap.xml"
                actions={
                    <>
                        {urlCount > 0 && (
                            <button type="button" onClick={downloadFile} className="link-action">
                                Download sitemap.xml
                            </button>
                        )}
                        <CopyAction text={output} what="sitemap.xml" />
                    </>
                }
            >
                <div role="region" aria-label="Sitemap XML preview">
                    <pre className="ruled wrap-anywhere whitespace-pre-wrap select-all">
                        {output.slice(0, PREVIEW_CHAR_LIMIT)}
                    </pre>
                </div>
                <p className="text-gray-600">
                    {urlCount} URL(s) in the sitemap
                    {output.length > PREVIEW_CHAR_LIMIT &&
                        '. Preview is shortened; copy and download include everything'}
                </p>
                {warnings.length > 0 && (
                    <NoteSlip>
                        <ul className="space-y-1">
                            {warnings.map((warning) => (
                                <li key={warning}>{warning}</li>
                            ))}
                        </ul>
                    </NoteSlip>
                )}
            </Leaf>
        </Spread>
    );
}
