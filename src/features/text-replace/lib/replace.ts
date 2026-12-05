export interface ReplaceRequest {
    text: string;
    search: string;
    replacement: string;
    useRegex: boolean;
    caseSensitive: boolean;
    replaceAll: boolean;
}

export type ReplaceResponse = { ok: true; result: string; count: number } | { ok: false; error: string };

const ESCAPES: Record<string, string> = { n: '\n', r: '\r', t: '\t', '\\': '\\' };

function compile({ search, useRegex, caseSensitive, replaceAll }: ReplaceRequest): RegExp {
    const flags = `${replaceAll ? 'g' : ''}${caseSensitive ? '' : 'i'}`;
    if (!useRegex) {
        return new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), `${flags}u`);
    }
    try {
        // Unicode mode first, so emoji and \p{...} behave.
        return new RegExp(search, `${flags}mu`);
    } catch {
        // Looser legacy syntax such as \- is only valid without it.
        return new RegExp(search, `${flags}m`);
    }
}

/** Runs user-supplied patterns, so call it from a worker that can be terminated. */
export function performReplace(request: ReplaceRequest): ReplaceResponse {
    const { text, search, replacement, useRegex } = request;
    if (!search) return { ok: true, result: text, count: 0 };

    try {
        const pattern = compile(request);
        const count = pattern.global ? (text.match(pattern)?.length ?? 0) : Number(pattern.test(text));
        // Regex mode expands $1, $& and \n; plain text mode inserts the replacement as typed.
        const result = useRegex
            ? text.replace(
                  pattern,
                  replacement.replace(/\\([\\nrt])/g, (_, code: string) => ESCAPES[code]),
              )
            : text.replace(pattern, () => replacement);
        return { ok: true, result, count };
    } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : 'Replace failed' };
    }
}
