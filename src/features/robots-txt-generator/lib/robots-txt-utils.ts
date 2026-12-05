import { RobotRule, RobotsTxtConfig, RobotPreset } from '../types';

let counter = 0;

export function generateId(): string {
    counter += 1;
    return `rule-${Date.now()}-${counter}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultRule(id = generateId()): RobotRule {
    return {
        id,
        userAgent: '*',
        allow: ['/'],
        disallow: [],
    };
}

export function getDefaultConfig(): RobotsTxtConfig {
    return {
        // A fixed id keeps the prerendered markup and the first client render identical.
        rules: [createDefaultRule('rule-default')],
        sitemaps: [],
    };
}

// One directive per line: strip line breaks and other control characters from inputs.
function toSingleLine(value: string): string {
    return value.replace(/[\u0000-\u001f\u007f\u0085\u2028\u2029]/g, '').trim();
}

// "#" starts a comment and spaces are not valid in a path, so both are percent-encoded.
function toRulePath(value: string): string {
    const path = toSingleLine(value).replaceAll(' ', '%20').replaceAll('#', '%23');
    if (!path) return '';
    return path.startsWith('/') || path.startsWith('*') ? path : `/${path}`;
}

function toUserAgent(value: string): string {
    return toSingleLine(value).replaceAll('#', '');
}

function toSitemapUrl(value: string): string {
    const line = toSingleLine(value);
    if (!/^https?:\/\/[^/]/i.test(line)) return '';
    try {
        return new URL(line).href;
    } catch {
        return '';
    }
}

export function configToRobotsTxt(config: RobotsTxtConfig): string {
    // Rules that name the same user-agent are merged: some crawlers only read the first group.
    const groups = new Map<
        string,
        { userAgent: string; disallow: Set<string>; allow: Set<string>; crawlDelay?: number }
    >();

    for (const rule of config.rules) {
        const userAgent = toUserAgent(rule.userAgent);
        if (!userAgent) continue;

        const key = userAgent.toLowerCase();
        const group = groups.get(key) ?? { userAgent, disallow: new Set<string>(), allow: new Set<string>() };
        for (const path of rule.disallow.map(toRulePath).filter(Boolean)) group.disallow.add(path);
        for (const path of rule.allow.map(toRulePath).filter(Boolean)) group.allow.add(path);
        if (rule.crawlDelay !== undefined && rule.crawlDelay > 0) group.crawlDelay = rule.crawlDelay;
        groups.set(key, group);
    }

    const lines: string[] = [];

    for (const group of groups.values()) {
        lines.push(`User-agent: ${group.userAgent}`);
        for (const path of group.disallow) lines.push(`Disallow: ${path}`);
        for (const path of group.allow) lines.push(`Allow: ${path}`);
        // An empty Disallow allows everything. Without a rule line, this user-agent
        // would be read as part of the next group.
        if (group.disallow.size === 0 && group.allow.size === 0) lines.push('Disallow:');
        if (group.crawlDelay !== undefined) lines.push(`Crawl-delay: ${group.crawlDelay}`);
        lines.push('');
    }

    for (const sitemap of new Set(config.sitemaps.map(toSitemapUrl).filter(Boolean))) {
        lines.push(`Sitemap: ${sitemap}`);
    }

    return lines.join('\n').trim() + '\n';
}

export function getWarnings(config: RobotsTxtConfig): string[] {
    const warnings: string[] = [];

    if (config.rules.some((rule) => !toUserAgent(rule.userAgent))) {
        warnings.push('Rules without a user-agent are left out.');
    }
    if (config.sitemaps.some((sitemap) => sitemap.trim() && !toSitemapUrl(sitemap))) {
        warnings.push('Sitemap lines must be absolute http(s) URLs. Others are left out.');
    }
    if (config.rules.some((rule) => rule.crawlDelay !== undefined && rule.crawlDelay > 0)) {
        warnings.push('Google ignores Crawl-delay. Only some other crawlers follow it.');
    }

    return warnings;
}

export const COMMON_USER_AGENTS = [
    '*',
    'Googlebot',
    'Googlebot-Image',
    'Googlebot-News',
    'Googlebot-Video',
    'Bingbot',
    'Slurp',
    'DuckDuckBot',
    'Baiduspider',
    'YandexBot',
    'facebookexternalhit',
    'AhrefsBot',
    'SemrushBot',
    'MJ12bot',
    'DotBot',
    'Twitterbot',
    'Applebot',
    'rogerbot',
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-SearchBot',
    'Claude-User',
    'Google-Extended',
    'Applebot-Extended',
    'CCBot',
    'meta-externalagent',
    'PerplexityBot',
    'Perplexity-User',
    'Amazonbot',
    'Bytespider',
] as const;

export const COMMON_PATHS = [
    '/',
    '/admin/',
    '/private/',
    '/api/',
    '/cgi-bin/',
    '/tmp/',
    '/wp-admin/',
    '/wp-login.php',
    '/wp-includes/',
    '/search',
    '/login',
    '/register',
    '/cart/',
    '/checkout/',
    '/account/',
    '/*.pdf$',
    '/*.doc$',
    '/*.json$',
    '/assets/',
    '/static/',
    '/images/',
] as const;

const AI_USER_AGENTS = [
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-SearchBot',
    'Claude-User',
    'Google-Extended',
    'Applebot-Extended',
    'CCBot',
    'meta-externalagent',
    'PerplexityBot',
    'Perplexity-User',
    'Amazonbot',
    'Bytespider',
];

export const PRESETS: RobotPreset[] = [
    {
        label: 'Allow all',
        description: 'Every crawler, whole site',
        config: {
            rules: [
                {
                    id: 'preset-allow-all',
                    userAgent: '*',
                    allow: ['/'],
                    disallow: [],
                },
            ],
            sitemaps: [],
        },
    },
    {
        label: 'Block all',
        description: 'No crawling of any page',
        config: {
            rules: [
                {
                    id: 'preset-block-all',
                    userAgent: '*',
                    allow: [],
                    disallow: ['/'],
                },
            ],
            sitemaps: [],
        },
    },
    {
        label: 'Block AI bots',
        description: 'Blocks AI training and search crawlers only',
        config: {
            rules: [
                {
                    id: 'preset-ai-allow',
                    userAgent: '*',
                    allow: ['/'],
                    disallow: [],
                },
                ...AI_USER_AGENTS.map((userAgent) => ({
                    id: `preset-ai-${userAgent}`,
                    userAgent,
                    allow: [],
                    disallow: ['/'],
                })),
            ],
            sitemaps: [],
        },
    },
    {
        label: 'WordPress default',
        description: 'Hides wp-admin except admin-ajax',
        config: {
            rules: [
                {
                    id: 'preset-wp',
                    userAgent: '*',
                    allow: ['/wp-admin/admin-ajax.php'],
                    disallow: ['/wp-admin/'],
                },
            ],
            sitemaps: [],
        },
    },
    {
        label: 'E-commerce',
        description: 'Blocks cart, checkout and account paths',
        config: {
            rules: [
                {
                    id: 'preset-ecommerce',
                    userAgent: '*',
                    allow: ['/'],
                    disallow: ['/cart/', '/checkout/', '/account/', '/admin/', '/search', '/api/'],
                },
            ],
            sitemaps: [],
        },
    },
    {
        label: 'Google only',
        description: 'Only Googlebot may crawl',
        config: {
            rules: [
                {
                    id: 'preset-google-allow',
                    userAgent: 'Googlebot',
                    allow: ['/'],
                    disallow: [],
                },
                {
                    id: 'preset-google-block',
                    userAgent: '*',
                    allow: [],
                    disallow: ['/'],
                },
            ],
            sitemaps: [],
        },
    },
];
