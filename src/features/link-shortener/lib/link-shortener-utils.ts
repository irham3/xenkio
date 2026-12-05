import type { ShortenedLink } from '../types';

const API_URL = 'https://v.gd/create.php';
const SHORT_URL_PREFIX = 'https://v.gd/';
const REQUEST_TIMEOUT_MS = 15_000;
const RATE_LIMIT_MESSAGE = 'v.gd rate limit reached. Wait a few minutes and try again.';

export function isValidUrl(value: string): boolean {
    try {
        const url = new URL(value);
        const isWeb = url.protocol === 'http:' || url.protocol === 'https:';
        // Credentials in a URL would become public through the short link.
        return isWeb && !url.username && !url.password;
    } catch {
        return false;
    }
}

/** v.gd rules: 5-30 characters, letters, numbers and underscore. */
export function isValidAlias(alias: string): boolean {
    return /^[A-Za-z0-9_]{5,30}$/.test(alias);
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isShortenedLink(value: unknown): value is ShortenedLink {
    return (
        isRecord(value) &&
        typeof value.id === 'string' &&
        typeof value.originalUrl === 'string' &&
        typeof value.shortUrl === 'string' &&
        value.shortUrl.startsWith(SHORT_URL_PREFIX) &&
        typeof value.createdAt === 'number'
    );
}

export function parseHistory(raw: string | null): ShortenedLink[] {
    if (!raw) return [];
    try {
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(isShortenedLink) : [];
    } catch {
        return [];
    }
}

export function readShortenResponse(data: unknown): string {
    if (isRecord(data)) {
        if (data.errorcode === 3) throw new Error(RATE_LIMIT_MESSAGE);
        if (typeof data.errormessage === 'string') throw new Error(data.errormessage);
        if (typeof data.shorturl === 'string' && data.shorturl.startsWith(SHORT_URL_PREFIX)) {
            return data.shorturl;
        }
    }
    throw new Error('v.gd returned an unexpected response. Try again later.');
}

export async function shortenUrl(originalUrl: string, alias: string, signal: AbortSignal): Promise<string> {
    const body = new URLSearchParams({ format: 'json', url: originalUrl });
    if (alias) body.set('shorturl', alias);

    let response: Response;
    try {
        response = await fetch(API_URL, {
            method: 'POST',
            body,
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
        });
    } catch (error) {
        if (error instanceof DOMException && error.name === 'TimeoutError') {
            throw new Error('v.gd did not answer in time. Try again.');
        }
        throw new Error('Could not reach v.gd. Check your connection or content blocker.');
    }

    if (response.status === 429 || response.status === 502) throw new Error(RATE_LIMIT_MESSAGE);
    if (!response.ok) throw new Error(`v.gd returned HTTP ${response.status}.`);

    const data: unknown = await response.json().catch(() => null);
    return readShortenResponse(data);
}
