import type { CssMinifierStats } from '../types';

type CssTokenType = 'space' | 'comment' | 'string' | 'punct' | 'word';

interface CssToken {
    type: CssTokenType;
    text: string;
}

/** One selector, at-rule or declaration, with the character that ended it. */
interface CssStatement {
    tokens: CssToken[];
    end: '{' | ';' | '}' | '';
}

// Order matters: the first pattern that matches at the current position wins.
const TOKEN_PATTERNS: [CssTokenType, RegExp][] = [
    ['space', /[ \t\r\n\f]+/y],
    ['comment', /\/\*[\s\S]*?\*\//y],
    [
        'string',
        /"[^"\\\r\n\f]*(?:\\(?:\r\n|[\s\S])[^"\\\r\n\f]*)*"|'[^'\\\r\n\f]*(?:\\(?:\r\n|[\s\S])[^'\\\r\n\f]*)*'/y,
    ],
    // Unquoted url() content may contain characters that look like comments or punctuation.
    ['string', /url\(\s*(?!["'\s])[^)\\]*(?:\\[\s\S][^)\\]*)*\)/iy],
    ['punct', /[{}()[\]:;,>+~!]/y],
    ['word', /(?:\\(?:[0-9a-fA-F]{1,6}[ \t\r\n\f]?|[\s\S])|\/(?!\*)|[^ \t\r\n\f{}()[\]:;,>+~!"'\\/]+)+/y],
];

function tokenize(css: string): CssToken[] {
    const tokens: CssToken[] = [];
    let position = 0;

    const next = (): CssToken => {
        for (const [type, pattern] of TOKEN_PATTERNS) {
            pattern.lastIndex = position;
            const match = pattern.exec(css);
            if (match) return { type, text: match[0] };
        }
        const line = css.slice(0, position).split('\n').length;
        const problem = css.startsWith('/*', position) ? 'comment' : css[position] === '\\' ? 'escape' : 'string';
        throw new Error(`Unterminated ${problem} on line ${line}`);
    };

    while (position < css.length) {
        const token = next();
        tokens.push(token);
        position += token.text.length;
    }
    return tokens;
}

function parseStatements(css: string): CssStatement[] {
    const statements: CssStatement[] = [];
    let tokens: CssToken[] = [];
    let nesting = 0;
    let blocks = 0;

    const finish = (end: CssStatement['end']) => {
        statements.push({ tokens, end });
        tokens = [];
    };

    for (const token of tokenize(css.replace(/^\uFEFF/, ''))) {
        const { text } = token;
        if (text === '(' || text === '[') nesting++;
        else if (text === ')' || text === ']') nesting = Math.max(0, nesting - 1);
        // Braces inside a custom property value belong to the value.
        else if (text === '{' && firstWord(tokens).startsWith('--')) nesting++;
        else if (text === '}' && nesting > 0) nesting--;
        else if (nesting === 0 && (text === '{' || text === ';' || text === '}')) {
            if (text === '{') blocks++;
            if (text === '}' && --blocks < 0) throw new Error('Unexpected "}" without a matching "{"');
            finish(text);
            continue;
        }
        tokens.push(token);
    }
    finish('');

    if (blocks > 0 || nesting > 0) throw new Error('Missing closing bracket at the end of the stylesheet');
    return statements;
}

function firstWord(tokens: CssToken[]): string {
    return tokens.find((token) => token.type !== 'space' && token.type !== 'comment')?.text ?? '';
}

const isSpace = (token: CssToken | undefined) => token?.type === 'space';

/** Collapses whitespace and comments into at most one space token between two others. */
function normalize(tokens: CssToken[], keepComments: (text: string) => boolean): CssToken[] {
    const result: CssToken[] = [];
    let gap = false;
    let removedComment = false;

    for (const token of tokens) {
        if (token.type === 'space') {
            gap = true;
        } else if (token.type === 'comment' && !keepComments(token.text)) {
            removedComment = true;
        } else {
            const previous = result[result.length - 1];
            // A removed comment only needs a space when it was all that separated two words.
            const wouldFuse = removedComment && /[\w%-]$/.test(previous?.text ?? '') && /^[\w-]/.test(token.text);
            if (previous && (gap || wouldFuse)) result.push({ type: 'space', text: ' ' });
            result.push(token);
            gap = false;
            removedComment = false;
        }
    }
    return result;
}

interface StatementKind {
    isAtRule: boolean;
    isSelector: boolean;
    isCustomProperty: boolean;
}

function classify(tokens: CssToken[], end: CssStatement['end']): StatementKind {
    const first = firstWord(tokens);
    const isAtRule = first.startsWith('@');
    return {
        isAtRule,
        isSelector: !isAtRule && end === '{',
        isCustomProperty: first.startsWith('--'),
    };
}

function isCombinator(text: string): boolean {
    return text === '>' || text === '~' || text === '+';
}

function minifyStatement(statement: CssStatement): string {
    const tokens = normalize(statement.tokens, (text) => text.startsWith('/*!'));
    const kind = classify(tokens, statement.end);
    const isDeclaration = !kind.isAtRule && !kind.isSelector;
    const colon = isDeclaration ? tokens.findIndex((token) => token.text === ':') : -1;
    let depth = 0;

    return tokens
        .map((token, index) => {
            if (token.text === '(' || token.text === '[') depth++;
            if (token.text === ')' || token.text === ']') depth--;
            if (!isSpace(token)) return token.text;

            const previous = tokens[index - 1]?.text ?? '';
            const next = tokens[index + 1]?.text ?? '';
            const removable =
                previous.startsWith('/*') ||
                next.startsWith('/*') ||
                index - 1 === colon ||
                index + 1 === colon ||
                (!kind.isCustomProperty &&
                    (previous === ',' ||
                        next === ',' ||
                        previous === '(' ||
                        next === ')' ||
                        previous === '[' ||
                        next === ']' ||
                        (isDeclaration && (next === '!' || previous === '!')) ||
                        (kind.isAtRule && depth > 0 && previous === ':') ||
                        // In selectors ">", "~" and "+" are combinators; inside calc() they need their spaces.
                        (kind.isSelector && depth === 0 && (isCombinator(previous) || isCombinator(next)))));
            return removable ? '' : ' ';
        })
        .join('');
}

/**
 * Minify CSS: drops comments (except "/*!" notices), redundant whitespace and semicolons.
 * Strings, url() and calc() spacing are left intact.
 */
export function minifyCss(css: string): string {
    const parts: string[] = [];
    for (const statement of parseStatements(css)) {
        const text = minifyStatement(statement);
        if (statement.end === '{') {
            parts.push(`${text}{`);
        } else if (statement.end === ';') {
            if (text) parts.push(`${text};`);
        } else if (statement.end === '}') {
            // The last declaration of a block needs no semicolon.
            if (text) parts.push(text, '}');
            else parts.push((parts.pop() ?? '').replace(/;$/, ''), '}');
        } else {
            parts.push(text);
        }
    }
    return parts.join('');
}

function beautifyStatement(statement: CssStatement, tokens: CssToken[], margin: string): string {
    const kind = classify(tokens, statement.end);
    const colon = !kind.isAtRule && !kind.isSelector ? tokens.findIndex((token) => token.text === ':') : -1;
    let depth = 0;
    let result = '';

    tokens.forEach((token, index) => {
        const { text } = token;
        if (text === '(' || text === '[') depth++;
        if (text === ')' || text === ']') depth--;

        if (isSpace(token)) {
            if (index - 1 !== colon && index + 1 !== colon && !result.endsWith(' ') && !result.endsWith(`\n${margin}`))
                result += ' ';
            return;
        }
        if (kind.isCustomProperty && index !== colon) {
            result += text;
            return;
        }

        if (index === colon) result = `${result.trimEnd()}: `;
        else if (text === ',') result = `${result.trimEnd()},${kind.isSelector && depth === 0 ? `\n${margin}` : ' '}`;
        else if (kind.isSelector && depth === 0 && isCombinator(text)) result = `${result.trimEnd()} ${text} `;
        else if (colon >= 0 && text === '!') result = `${result.trimEnd()} !`;
        else if (kind.isAtRule && depth > 0 && text === ':') result += ': ';
        else result += text;
    });

    return result.trim();
}

/** Re-indent CSS, one declaration per line. `margin` prefixes every line (for embedding in HTML). */
export function beautifyCss(css: string, indent: string, margin = ''): string {
    const lines: string[] = [];
    let level = 0;
    let closedBlock = false;

    for (const statement of parseStatements(css)) {
        const rest = [...statement.tokens];
        const comments: string[] = [];
        while (rest.length && (rest[0].type === 'space' || rest[0].type === 'comment')) {
            const token = rest.shift();
            if (token?.type === 'comment') comments.push(token.text);
        }
        const tokens = normalize(rest, () => true);
        const current = margin + indent.repeat(level);

        if (closedBlock && (comments.length || tokens.length)) {
            lines.push('');
            closedBlock = false;
        }
        for (const comment of comments) lines.push(current + comment);

        const text = beautifyStatement(statement, tokens, current);
        if (statement.end === '{') {
            lines.push(`${current}${text} {`);
            level++;
            closedBlock = false;
        } else if (text) {
            lines.push(`${current}${text}${statement.end === '' ? '' : ';'}`);
        }
        if (statement.end === '}') {
            level--;
            lines.push(`${margin}${indent.repeat(level)}}`);
            closedBlock = true;
        }
    }

    return lines.length ? `${lines.join('\n')}\n` : '';
}

/**
 * Calculate size and compression statistics
 */
export function calculateStats(original: string, result: string): CssMinifierStats {
    const originalSize = new Blob([original]).size;
    const resultSize = new Blob([result]).size;
    const compressionRatio = originalSize > 0 ? ((originalSize - resultSize) / originalSize) * 100 : 0;

    return {
        originalLines: original.split('\n').length,
        resultLines: result.split('\n').length,
        originalSize,
        resultSize,
        sizeDiff: resultSize - originalSize,
        compressionRatio,
    };
}
