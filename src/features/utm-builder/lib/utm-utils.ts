import { UTMParams, UTMPreset } from '../types';

export const UTM_PRESETS: UTMPreset[] = [
    {
        label: 'Social Media',
        description: 'Traffic from social channels',
        params: {
            medium: 'social',
        },
    },
    {
        label: 'Email Newsletter',
        description: 'Weekly campaign emails',
        params: {
            source: 'newsletter',
            medium: 'email',
        },
    },
    {
        label: 'Paid Ads',
        description: 'Performance ad campaigns',
        params: {
            medium: 'cpc',
        },
    },
    {
        label: 'Influencer',
        description: 'Creator partnership tracking',
        params: {
            medium: 'influencer',
        },
    },
];

const PARAM_ORDER: Array<keyof UTMParams> = ['id', 'source', 'medium', 'campaign', 'term', 'content'];

export function getDefaultParams(): UTMParams {
    return {
        id: '',
        source: '',
        medium: '',
        campaign: '',
        term: '',
        content: '',
    };
}

/** Parses the base URL, adding https:// when no scheme is given. Returns null when it is not a web URL. */
export function parseBaseUrl(value: string): URL | null {
    const trimmed = value.trim();

    if (!trimmed || /\s/.test(trimmed)) {
        return null;
    }

    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);

    try {
        const url = new URL(hasScheme ? trimmed : `https://${trimmed.replace(/^\/\//, '')}`);
        const isWeb = url.protocol === 'http:' || url.protocol === 'https:';
        // A username here usually means "mailto:" or "tel:" input; a dotless host is half-typed.
        const isHost = url.hostname.includes('.') || url.hostname.startsWith('[') || url.hostname === 'localhost';

        return isWeb && isHost && !url.username ? url : null;
    } catch {
        return null;
    }
}

export function toQueryOnly(params: UTMParams): string {
    const searchParams = new URLSearchParams();

    for (const key of PARAM_ORDER) {
        const value = params[key].trim();
        if (value) searchParams.set(`utm_${key}`, value);
    }

    return searchParams.toString();
}

export function buildUtmUrl(baseUrl: string, params: UTMParams): string {
    const url = parseBaseUrl(baseUrl);

    if (!url) {
        return '';
    }

    // Filter the raw query so the other parameters keep their original encoding.
    const kept = url.search
        .slice(1)
        .split('&')
        .filter((pair) => {
            const [key] = new URLSearchParams(pair).keys();
            return key !== undefined && !key.toLowerCase().startsWith('utm_');
        });

    url.search = [...kept, toQueryOnly(params)].filter(Boolean).join('&');

    return url.toString();
}
