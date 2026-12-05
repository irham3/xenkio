import type { RegexFlags, RegexMatch, RegexResult, RegexOptions } from '../types';

export const MAX_MATCHES = 1000;

/**
 * Builds a flags string from the RegexFlags object
 */
export function buildFlagsString(flags: RegexFlags): string {
    let flagStr = '';
    if (flags.global) flagStr += 'g';
    if (flags.caseInsensitive) flagStr += 'i';
    if (flags.multiline) flagStr += 'm';
    if (flags.dotAll) flagStr += 's';
    if (flags.unicode) flagStr += 'u';
    if (flags.sticky) flagStr += 'y';
    return flagStr;
}

export function failedResult(error: string, executionTime = 0): RegexResult {
    return { isValid: false, matches: [], matchCount: 0, truncated: false, replaced: null, executionTime, error };
}

function toMatch(found: RegExpExecArray): RegexMatch {
    const numbered = found.slice(1).map((value, index) => ({ label: String(index + 1), value }));
    const named = Object.entries(found.groups ?? {}).map(([label, value]) => ({ label, value }));
    return {
        match: found[0],
        index: found.index,
        captures: [...numbered, ...named],
        length: found[0].length,
    };
}

/**
 * Executes regex matching and returns the result. A pathological pattern can run for
 * a very long time, so call this from a worker that can be terminated.
 */
export function executeRegex(options: RegexOptions): RegexResult {
    const { pattern, testText, flags, replacement } = options;
    const startTime = performance.now();
    const elapsed = () => performance.now() - startTime;

    try {
        const regex = new RegExp(pattern, buildFlagsString(flags));
        const matches: RegexMatch[] = [];
        let truncated = false;

        if (regex.global) {
            // matchAll advances correctly past empty matches, including with the unicode flag.
            for (const found of testText.matchAll(regex)) {
                if (matches.length === MAX_MATCHES) {
                    truncated = true;
                    break;
                }
                matches.push(toMatch(found));
            }
        } else {
            const found = regex.exec(testText);
            if (found) matches.push(toMatch(found));
            regex.lastIndex = 0;
        }

        return {
            isValid: true,
            matches,
            matchCount: matches.length,
            truncated,
            replaced: replacement === null ? null : testText.replace(regex, replacement),
            executionTime: elapsed(),
        };
    } catch (error) {
        return failedResult(error instanceof Error ? error.message : 'Invalid regular expression', elapsed());
    }
}
