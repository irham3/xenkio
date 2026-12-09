import type { ShortenedLink } from '../types';

// The rules live next to the server code so the form and the endpoint cannot drift.
export { validateAlias, validateDestination, MAX_ALIAS_LENGTH } from '../../../../functions/_lib/alias';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isShortenedLink(value: unknown): value is ShortenedLink {
    return (
        isRecord(value) &&
        typeof value.id === 'string' &&
        typeof value.alias === 'string' &&
        typeof value.originalUrl === 'string' &&
        typeof value.shortUrl === 'string' &&
        typeof value.manageToken === 'string' &&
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
