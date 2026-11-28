/** Readers for values that cross a trust boundary (localStorage, URL, imported files). */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

export const readNumber = (value: unknown, fallback: number, min: number, max: number): number =>
    typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

export const readString = (value: unknown, fallback: string): string =>
    typeof value === 'string' ? value : fallback;

export const readBoolean = (value: unknown, fallback: boolean): boolean =>
    typeof value === 'boolean' ? value : fallback;

export const readOption = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
    options.find((option) => option === value) ?? fallback;

/** Only `#rrggbb`: color inputs need it and callers append an alpha channel. */
export const readColor = (value: unknown, fallback: string): string =>
    typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
