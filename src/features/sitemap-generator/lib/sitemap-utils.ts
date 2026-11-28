import {
    SitemapChangeFrequency,
    SitemapGeneratorConfig,
    SitemapPreset,
    SitemapUrlEntry,
} from '../types';

export const CHANGE_FREQUENCIES: SitemapChangeFrequency[] = [
    'always',
    'hourly',
    'daily',
    'weekly',
    'monthly',
    'yearly',
    'never',
];

export const PRESETS: SitemapPreset[] = [
    {
        label: 'Basic Site',
        description: 'Homepage, about, and contact pages',
        paths: ['/', '/about', '/contact'],
    },
    {
        label: 'Blog',
        description: 'Homepage, blog index, and categories',
        paths: ['/', '/blog', '/categories', '/about', '/contact'],
    },
    {
        label: 'E-Commerce',
        description: 'Store pages for products and policies',
        paths: ['/', '/shop', '/categories', '/cart', '/checkout', '/privacy-policy'],
    },
];

export function generateId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `sitemap-url-${crypto.randomUUID()}`;
    }

    return `sitemap-url-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function createUrlEntry(path = '/', id = generateId()): SitemapUrlEntry {
    return {
        id,
        path,
        lastmod: '',
        changefreq: 'weekly',
        priority: 0.8,
    };
}

export function getDefaultConfig(): SitemapGeneratorConfig {
    return {
        baseUrl: '',
        // A fixed id keeps the prerendered markup and the first client render identical.
        urls: [createUrlEntry('/', 'sitemap-url-default')],
    };
}

export const MAX_SITEMAP_URLS = 50_000;
export const MAX_SITEMAP_BYTES = 50 * 1024 * 1024;

function escapeXml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

/** Parses an absolute http(s) URL, percent-encodes it and drops the fragment. */
function toSitemapUrl(value: string): URL | null {
    if (!/^https?:\/\/[^/]/i.test(value)) return null;

    try {
        // A "%" that does not start an escape sequence has to be encoded itself.
        const url = new URL(value.replace(/%(?![0-9a-f]{2})/gi, '%25'));
        url.hash = '';
        return url;
    } catch {
        return null;
    }
}

function toBase(baseUrl: string): URL | null {
    const url = toSitemapUrl(baseUrl.trim());

    if (url) url.search = '';
    return url;
}

function toLocation(base: URL | null, path: string): URL | null {
    const trimmed = path.trim();

    // Anything with a scheme must stand on its own as an http(s) URL.
    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return toSitemapUrl(trimmed);
    if (!trimmed || !base) return null;

    // Concatenate rather than resolve, so a base path such as /blog is kept.
    return toSitemapUrl(`${base.href.replace(/\/+$/, '')}/${trimmed.replace(/^\/+/, '')}`);
}

export function clampPriority(priority: number): number {
    if (Number.isNaN(priority)) {
        return 0.5;
    }

    return Math.min(1, Math.max(0, priority));
}

export function buildSitemap(config: SitemapGeneratorConfig) {
    const base = toBase(config.baseUrl);
    const blocks = new Map<string, string>();
    const hosts = new Set<string>(base ? [base.host] : []);
    let invalid = 0;
    let duplicates = 0;

    for (const entry of config.urls) {
        if (!entry.path.trim()) continue;

        const location = toLocation(base, entry.path);
        if (!location) {
            invalid += 1;
            continue;
        }
        if (blocks.has(location.href)) {
            duplicates += 1;
            continue;
        }
        hosts.add(location.host);

        const lines = ['  <url>', `    <loc>${escapeXml(location.href)}</loc>`];
        if (/^\d{4}-\d{2}-\d{2}$/.test(entry.lastmod)) {
            lines.push(`    <lastmod>${entry.lastmod}</lastmod>`);
        }
        lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
        lines.push(`    <priority>${clampPriority(entry.priority).toFixed(1)}</priority>`);
        lines.push('  </url>');
        blocks.set(location.href, lines.join('\n'));
    }

    const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...blocks.values(),
        '</urlset>',
    ].join('\n');

    const warnings: string[] = [];
    if (!base) {
        warnings.push(config.baseUrl.trim()
            ? 'Base URL must be an absolute http(s) URL.'
            : 'Enter a base URL to include relative paths.');
    }
    if (invalid > 0) warnings.push(`${invalid} entry(s) left out: not a valid http(s) URL.`);
    if (duplicates > 0) warnings.push(`${duplicates} duplicate URL(s) left out.`);
    if (hosts.size > 1) {
        warnings.push('URLs use more than one host. A sitemap normally lists only the host it is served from.');
    }
    if (blocks.size > MAX_SITEMAP_URLS) {
        warnings.push(`A sitemap file is limited to 50,000 URLs. This one has ${blocks.size}; split it.`);
    }
    // URLs are percent-encoded, so the output is ASCII and its length equals its byte size.
    if (xml.length > MAX_SITEMAP_BYTES) warnings.push('A sitemap file is limited to 50 MB uncompressed; split it.');

    return { xml, count: blocks.size, warnings };
}
