import { diffArrays } from 'diff';
import type { DiffOptions, DiffResult, DiffChange, DiffType } from '../types';

// Comparing two large, very different texts is quadratic; give up instead of freezing the tab.
const TIMEOUT_MS = 5000;

const EXACT_TOKENS: Record<DiffType, RegExp> = {
    chars: /[\s\S]/gu,
    words: /\s+|[\p{L}\p{M}\p{N}_]+|\S/gu,
    lines: /[^\n]*\n/g,
};

// When ignoring whitespace it travels with the neighbouring token instead of being compared.
const LOOSE_TOKENS: Record<DiffType, RegExp> = {
    chars: /\s*\S\s*|\s+/gu,
    words: /\s*(?:[\p{L}\p{M}\p{N}_]+|\S)\s*|\s+/gu,
    lines: EXACT_TOKENS.lines,
};

interface Token {
    text: string;
    key: string;
}

/**
 * Compares two texts. Ignore options only affect matching: the returned text is always
 * the original, with both sides available for unchanged chunks.
 */
export function computeDiff(options: DiffOptions): DiffResult {
    const startTime = performance.now();
    const { originalText, modifiedText, diffType, ignoreCase, ignoreWhitespace } = options;

    const tokenize = (input: string): Token[] => {
        let text = input.replace(/\r\n?/g, '\n');
        // A missing final newline must not make the last line look changed.
        if (diffType === 'lines' && text && !text.endsWith('\n')) text += '\n';

        const pattern = ignoreWhitespace ? LOOSE_TOKENS[diffType] : EXACT_TOKENS[diffType];
        return Array.from(text.match(pattern) ?? [], (token) => {
            let key = ignoreWhitespace ? token.trim().replace(/\s+/g, ' ') : token;
            if (ignoreCase) key = key.toLowerCase();
            return { text: token, key };
        });
    };

    const before = tokenize(originalText);
    const after = tokenize(modifiedText);
    const chunks = diffArrays(before, after, {
        comparator: (a, b) => a.key === b.key,
        timeout: TIMEOUT_MS,
    });
    if (!chunks) {
        throw new Error('These texts are too large and different to compare in this mode. Try comparing by lines.');
    }

    const stats = { additions: 0, deletions: 0, unchanged: 0 };
    let beforeIndex = 0;
    let afterIndex = 0;
    const join = (tokens: Token[]) => tokens.map((token) => token.text).join('');

    const changes = chunks.map(({ added, removed, count }): DiffChange => {
        if (added) {
            stats.additions += count;
            return { added: true, value: join(after.slice(afterIndex, (afterIndex += count))) };
        }
        if (removed) {
            stats.deletions += count;
            return { removed: true, value: join(before.slice(beforeIndex, (beforeIndex += count))) };
        }
        stats.unchanged += count;
        return {
            original: join(before.slice(beforeIndex, (beforeIndex += count))),
            value: join(after.slice(afterIndex, (afterIndex += count))),
        };
    });

    return {
        changes,
        diffType,
        stats,
        executionTime: performance.now() - startTime,
    };
}

/** Plain text form: "+"/"-" prefixed lines, or [-removed-]{+added+} markers inside lines. */
export function formatDiff({ changes, diffType }: DiffResult): string {
    return changes
        .map(({ value, added, removed }) => {
            if (diffType === 'lines') {
                const prefix = added ? '+ ' : removed ? '- ' : '  ';
                return value.replace(/^(?=[\s\S])/gm, prefix);
            }
            if (added) return `{+${value}+}`;
            if (removed) return `[-${value}-]`;
            return value;
        })
        .join('');
}

export function hasChanges(result: DiffResult | null): boolean {
    if (!result) return false;
    return result.stats.additions > 0 || result.stats.deletions > 0;
}
