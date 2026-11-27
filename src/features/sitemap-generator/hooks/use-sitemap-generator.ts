'use client';

import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { SitemapGeneratorConfig, SitemapUrlEntry } from '../types';
import {
    buildSitemap,
    createUrlEntry,
    getDefaultConfig,
} from '../lib/sitemap-utils';

const URL_REVOKE_DELAY_MS = 1000;

export function useSitemapGenerator() {
    const [config, setConfig] = useState<SitemapGeneratorConfig>(getDefaultConfig());
    const [bulkPaths, setBulkPaths] = useState('');

    const sitemap = useMemo(() => buildSitemap(config), [config]);
    const output = sitemap.xml;

    const updateBaseUrl = useCallback((baseUrl: string) => {
        setConfig((prev) => ({ ...prev, baseUrl }));
    }, []);

    const addUrl = useCallback(() => {
        setConfig((prev) => ({
            ...prev,
            urls: [...prev.urls, createUrlEntry('')],
        }));
    }, []);

    const removeUrl = useCallback((id: string) => {
        setConfig((prev) => ({
            ...prev,
            urls: prev.urls.filter((entry) => entry.id !== id),
        }));
    }, []);

    const updateUrl = useCallback((id: string, updates: Partial<Omit<SitemapUrlEntry, 'id'>>) => {
        setConfig((prev) => ({
            ...prev,
            urls: prev.urls.map((entry) => (entry.id === id ? { ...entry, ...updates } : entry)),
        }));
    }, []);

    const importPaths = useCallback(() => {
        const lines = bulkPaths
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean);

        const existing = new Set(config.urls.map((entry) => entry.path.trim()));
        const added = [...new Set(lines)].filter((line) => !existing.has(line));

        if (lines.length === 0) {
            return;
        }

        setConfig((prev) => ({
            ...prev,
            urls: [...prev.urls.filter((entry) => entry.path.trim()), ...added.map((path) => createUrlEntry(path))],
        }));
        setBulkPaths('');
        toast.success(`Imported ${added.length} of ${lines.length} line(s). Duplicates were skipped.`);
    }, [bulkPaths, config.urls]);

    const applyPreset = useCallback((paths: string[]) => {
        setConfig((prev) => ({
            ...prev,
            urls: paths.map((path) => createUrlEntry(path)),
        }));
    }, []);

    const resetConfig = useCallback(() => {
        setConfig(getDefaultConfig());
        setBulkPaths('');
    }, []);

    const downloadFile = useCallback(() => {
        const blob = new Blob([output], { type: 'application/xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'sitemap.xml';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), URL_REVOKE_DELAY_MS);
    }, [output]);

    return {
        config,
        output,
        urlCount: sitemap.count,
        warnings: sitemap.warnings,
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
    };
}
