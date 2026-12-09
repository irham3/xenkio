export const MAX_ALIAS_LENGTH = 200;
export const MAX_URL_LENGTH = 2048;
const RANDOM_ALIAS_LENGTH = 7;
const RANDOM_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

export type Validation = { ok: true } | { ok: false; reason: string };

// Characters that cannot live inside one path segment, plus control characters.
const FORBIDDEN_ALIAS_CHARS = /[/?#\\\u0000-\u001f\u007f]/;

/** Aliases are compared exactly after Unicode normalisation, like any URL path. */
export function normalizeAlias(alias: string): string {
    return alias.normalize('NFC');
}

export function validateAlias(alias: string): Validation {
    if (alias.length === 0) return { ok: false, reason: 'The alias is empty.' };
    if (alias.length > MAX_ALIAS_LENGTH) {
        return { ok: false, reason: `The alias can be at most ${MAX_ALIAS_LENGTH} characters.` };
    }
    // Browsers resolve "." and ".." before sending the request, so these could never be opened.
    if (alias === '.' || alias === '..') return { ok: false, reason: 'The alias cannot be "." or "..".' };
    if (FORBIDDEN_ALIAS_CHARS.test(alias)) {
        return { ok: false, reason: 'The alias cannot contain / ? # \\ or control characters.' };
    }
    return { ok: true };
}

export function randomAlias(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(RANDOM_ALIAS_LENGTH));
    // 256 is not a multiple of 36, so the first letters are very slightly likelier. Harmless for an ID.
    return Array.from(bytes, (byte) => RANDOM_ALPHABET[byte % RANDOM_ALPHABET.length]).join('');
}

/** Destination must be an http(s) URL without credentials, within the length limit. */
export function validateDestination(value: string): Validation {
    if (value.length === 0 || value.length > MAX_URL_LENGTH) {
        return { ok: false, reason: `The URL must be 1 to ${MAX_URL_LENGTH} characters.` };
    }
    let url: URL;
    try {
        url = new URL(value);
    } catch {
        return { ok: false, reason: 'Enter a full http:// or https:// URL.' };
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return { ok: false, reason: 'Only http:// and https:// URLs can be shortened.' };
    }
    if (url.username || url.password) {
        return { ok: false, reason: 'The URL cannot contain a username or password.' };
    }
    return { ok: true };
}

/** Reads the alias from a pathname like /s/promo-natal, decoding percent escapes. */
export function aliasFromPath(pathname: string, prefix: string): string | null {
    if (!pathname.startsWith(prefix)) return null;
    const raw = pathname.slice(prefix.length);
    if (raw.length === 0 || raw.includes('/')) return null;
    try {
        return normalizeAlias(decodeURIComponent(raw));
    } catch {
        return null;
    }
}
