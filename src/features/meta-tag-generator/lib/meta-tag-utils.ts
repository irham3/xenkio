import { MetaTagConfig, MetaTagPreset } from '../types';

const DEFAULT_VIEWPORT = 'width=device-width, initial-scale=1.0';

export const TWITTER_TITLE_MAX = 70;
export const TWITTER_DESCRIPTION_MAX = 200;

export function getDefaultConfig(): MetaTagConfig {
    return {
        title: '',
        description: '',
        keywords: '',
        author: '',
        robots: 'index, follow',
        canonical: '',
        viewport: DEFAULT_VIEWPORT,
        themeColor: '',
        ogTitle: '',
        ogDescription: '',
        ogImage: '',
        ogImageAlt: '',
        ogImageWidth: '',
        ogImageHeight: '',
        ogUrl: '',
        ogType: 'website',
        ogSiteName: '',
        ogLocale: '',
        twitterCard: 'summary_large_image',
        twitterSite: '',
        twitterCreator: '',
        twitterTitle: '',
        twitterDescription: '',
        twitterImage: '',
        twitterImageAlt: '',
        playerUrl: '',
        playerWidth: '',
        playerHeight: '',
        appNameIphone: '',
        appIdIphone: '',
        appNameIpad: '',
        appIdIpad: '',
        appNameGooglePlay: '',
        appIdGooglePlay: '',
    };
}

export function escapeHtml(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

/** Returns the trimmed value when it is an absolute http(s) URL, otherwise an empty string. */
export function toAbsoluteUrl(value: string): string {
    const trimmed = value.trim();
    if (!/^https?:\/\/[^\s/]\S*$/i.test(trimmed)) return '';
    try {
        new URL(trimmed);
        return trimmed;
    } catch {
        return '';
    }
}

function toPixels(value: string): string {
    const trimmed = value.trim();
    return /^[1-9]\d*$/.test(trimmed) ? trimmed : '';
}

function toHandle(value: string): string {
    const trimmed = value.trim();
    return trimmed && !trimmed.startsWith('@') ? `@${trimmed}` : trimmed;
}

/** Applies the title, description and image fallbacks shared by the markup and the previews. */
export function resolveSocial(config: MetaTagConfig) {
    const title = config.title.trim();
    const description = config.description.trim();
    const ogTitle = config.ogTitle.trim() || title;
    const ogDescription = config.ogDescription.trim() || description;
    const ogImage = toAbsoluteUrl(config.ogImage);
    const ogImageAlt = ogImage ? config.ogImageAlt.trim() : '';
    const ownTwitterImage = toAbsoluteUrl(config.twitterImage);
    const twitterImage = ownTwitterImage || ogImage;

    return {
        ogTitle,
        ogDescription,
        ogImage,
        ogImageAlt,
        ogUrl: toAbsoluteUrl(config.ogUrl.trim() || config.canonical),
        twitterTitle: config.twitterTitle.trim() || ogTitle,
        twitterDescription: config.twitterDescription.trim() || ogDescription,
        twitterImage,
        // The OG alt text only describes the Twitter image when both point at the same file.
        twitterImageAlt: twitterImage
            ? config.twitterImageAlt.trim() || (ownTwitterImage && ownTwitterImage !== ogImage ? '' : ogImageAlt)
            : '',
    };
}

export function configToMetaTags(config: MetaTagConfig): string {
    const social = resolveSocial(config);
    const lines: string[] = ['<meta charset="utf-8" />'];

    const meta = (attribute: 'name' | 'property', key: string, value: string) => {
        const content = value.trim();
        if (content) lines.push(`<meta ${attribute}="${key}" content="${escapeHtml(content)}" />`);
    };
    const named = (key: string, value: string) => meta('name', key, value);
    const property = (key: string, value: string) => meta('property', key, value);
    const section = (comment: string) => lines.push('', `<!-- ${comment} -->`);

    named('viewport', config.viewport);
    if (config.title.trim()) lines.push(`<title>${escapeHtml(config.title.trim())}</title>`);
    named('description', config.description);
    named('keywords', config.keywords);
    named('author', config.author);
    named('robots', config.robots);
    const canonical = toAbsoluteUrl(config.canonical);
    if (canonical) lines.push(`<link rel="canonical" href="${escapeHtml(canonical)}" />`);
    named('theme-color', config.themeColor);

    section('Open Graph');
    property('og:type', config.ogType);
    property('og:title', social.ogTitle);
    property('og:description', social.ogDescription);
    property('og:url', social.ogUrl);
    property('og:site_name', config.ogSiteName);
    property('og:locale', config.ogLocale);
    property('og:image', social.ogImage);
    if (social.ogImage) {
        property('og:image:width', toPixels(config.ogImageWidth));
        property('og:image:height', toPixels(config.ogImageHeight));
        property('og:image:alt', social.ogImageAlt);
    }

    section('Twitter / X Card');
    named('twitter:card', config.twitterCard);
    named('twitter:site', toHandle(config.twitterSite));
    named('twitter:creator', toHandle(config.twitterCreator));
    named('twitter:title', social.twitterTitle);
    named('twitter:description', social.twitterDescription);

    if (config.twitterCard === 'app') {
        named('twitter:app:name:iphone', config.appNameIphone);
        named('twitter:app:id:iphone', config.appIdIphone);
        named('twitter:app:name:ipad', config.appNameIpad);
        named('twitter:app:id:ipad', config.appIdIpad);
        named('twitter:app:name:googleplay', config.appNameGooglePlay);
        named('twitter:app:id:googleplay', config.appIdGooglePlay);
    } else {
        named('twitter:image', social.twitterImage);
        named('twitter:image:alt', social.twitterImageAlt);
    }

    if (config.twitterCard === 'player') {
        named('twitter:player', toAbsoluteUrl(config.playerUrl));
        named('twitter:player:width', toPixels(config.playerWidth));
        named('twitter:player:height', toPixels(config.playerHeight));
    }

    return lines.join('\n');
}

export function getWarnings(config: MetaTagConfig): string[] {
    const warnings: string[] = [];
    const social = resolveSocial(config);
    const isPlayer = config.twitterCard === 'player';
    const isApp = config.twitterCard === 'app';

    const urlFields: Array<[string, string]> = [
        ['Canonical URL', config.canonical],
        ['OG URL', config.ogUrl],
        ['OG image URL', config.ogImage],
        ...(isApp ? [] : [['Twitter image URL', config.twitterImage] satisfies [string, string]]),
        ...(isPlayer ? [['Player URL', config.playerUrl] satisfies [string, string]] : []),
    ];
    for (const [label, value] of urlFields) {
        if (value.trim() && !toAbsoluteUrl(value)) {
            warnings.push(`${label} must be an absolute http(s) URL. It is left out of the output.`);
        }
    }

    const pixelFields: Array<[string, string]> = [
        ['OG image width', config.ogImageWidth],
        ['OG image height', config.ogImageHeight],
        ...(isPlayer
            ? [
                  ['Player width', config.playerWidth] satisfies [string, string],
                  ['Player height', config.playerHeight] satisfies [string, string],
              ]
            : []),
    ];
    for (const [label, value] of pixelFields) {
        if (value.trim() && !toPixels(value)) {
            warnings.push(`${label} must be a whole number of pixels. It is left out of the output.`);
        }
    }

    if (isPlayer) {
        const playerUrl = toAbsoluteUrl(config.playerUrl);
        const missing = [
            !config.twitterSite.trim() && '@site',
            !social.twitterTitle && 'title',
            !social.twitterImage && 'image',
            !playerUrl && 'player URL',
            !toPixels(config.playerWidth) && 'width',
            !toPixels(config.playerHeight) && 'height',
        ].filter(Boolean);
        if (missing.length > 0) warnings.push(`Player card is missing: ${missing.join(', ')}.`);
        if (/^http:/i.test(playerUrl)) warnings.push('Player URL must use https.');
    }

    if (isApp) {
        const missing = [
            !config.twitterSite.trim() && '@site',
            !config.appIdIphone.trim() && 'iPhone app ID',
            !config.appIdIpad.trim() && 'iPad app ID',
            !config.appIdGooglePlay.trim() && 'Google Play app ID',
        ].filter(Boolean);
        if (missing.length > 0) warnings.push(`App card is missing: ${missing.join(', ')}.`);
    }

    return warnings;
}

export type LengthStatus = 'good' | 'warning' | 'danger';

export function getTitleCharCount(title: string): { count: number; status: LengthStatus } {
    const count = title.length;
    if (count === 0) return { count, status: 'good' };
    if (count >= 30 && count <= 60) return { count, status: 'good' };
    if ((count >= 20 && count < 30) || (count > 60 && count <= 70)) return { count, status: 'warning' };
    return { count, status: 'danger' };
}

export function getTitleStatusLabel(count: number): string {
    if (count === 0) return '';
    if (count >= 30 && count <= 60) return 'optimal';
    if (count > 60) return 'too long';
    return 'too short';
}

export function getDescriptionCharCount(description: string): { count: number; status: LengthStatus } {
    const count = description.length;
    if (count === 0) return { count, status: 'good' };
    if (count >= 120 && count <= 160) return { count, status: 'good' };
    if ((count >= 70 && count < 120) || (count > 160 && count <= 180)) return { count, status: 'warning' };
    return { count, status: 'danger' };
}

export function getDescriptionStatusLabel(count: number): string {
    if (count === 0) return '';
    if (count >= 120 && count <= 160) return 'optimal';
    if (count > 160) return 'too long';
    return 'too short';
}

export const ROBOTS_OPTIONS = [
    'index, follow',
    'noindex, follow',
    'index, nofollow',
    'noindex, nofollow',
    'noarchive',
    'nosnippet',
    'noimageindex',
    'none',
] as const;

export const OG_TYPES = [
    'website',
    'article',
    'product',
    'profile',
    'book',
    'music.song',
    'music.album',
    'video.movie',
    'video.episode',
    'video.other',
] as const;

export const TWITTER_CARD_TYPES = [
    { value: 'summary', label: 'Summary', description: 'Small card with thumbnail' },
    { value: 'summary_large_image', label: 'Summary Large Image', description: 'Large image card' },
    { value: 'player', label: 'Player', description: 'Video or audio player' },
    { value: 'app', label: 'App', description: 'Mobile app install card' },
] as const;

function preset(
    label: string,
    description: string,
    ogType: string,
    twitterCard: string,
    overrides: Partial<MetaTagConfig> = {},
): MetaTagPreset {
    return {
        label,
        description,
        config: { robots: 'index, follow', viewport: DEFAULT_VIEWPORT, ogType, twitterCard, ...overrides },
    };
}

export const PRESETS: MetaTagPreset[] = [
    preset('Blog Post', 'Blog articles and editorial content', 'article', 'summary_large_image'),
    preset('Landing Page', 'Homepages and marketing pages', 'website', 'summary_large_image'),
    preset('E-Commerce', 'Product pages', 'product', 'summary_large_image'),
    preset('Portfolio', 'Personal or professional work', 'profile', 'summary'),
    preset('Video', 'Pages with an embedded player', 'video.other', 'player', {
        playerWidth: '480',
        playerHeight: '270',
    }),
    preset('Private Page', 'Hidden from search engines', 'website', 'summary', { robots: 'noindex, nofollow' }),
    preset('SPA / Web App', 'Single-page applications', 'website', 'summary_large_image', {
        viewport: `${DEFAULT_VIEWPORT}, maximum-scale=5.0`,
    }),
];
