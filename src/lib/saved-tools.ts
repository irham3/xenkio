export const FAVORITES_KEY = 'xenkio-favorites';
export const RECENT_KEY = 'xenkio-recent';
export const RECENT_LIMIT = 8;

/** Keeps only strings that are known slugs, once each, in order. */
export function cleanSlugs(value: unknown, valid: ReadonlySet<string>): string[] {
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    for (const item of value) {
        if (typeof item === 'string' && valid.has(item)) seen.add(item);
    }
    return [...seen];
}

/** Reads a saved list from its stored text. Never throws. */
export function parseSlugs(raw: string | null, valid: ReadonlySet<string>): string[] {
    if (!raw) return [];
    try {
        return cleanSlugs(JSON.parse(raw), valid);
    } catch {
        return [];
    }
}

/** Puts `slug` first, without duplicates, and cuts the list to `limit`. */
export function pushRecent(list: string[], slug: string, limit = RECENT_LIMIT): string[] {
    return [slug, ...list.filter((entry) => entry !== slug)].slice(0, limit);
}

/** Adds `slug` to the end when missing, removes it when present. */
export function toggleFavorite(list: string[], slug: string): string[] {
    return list.includes(slug) ? list.filter((entry) => entry !== slug) : [...list, slug];
}
