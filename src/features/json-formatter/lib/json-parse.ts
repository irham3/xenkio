/**
 * Lossless JSON parser. Strings and numbers keep their source text, so reformatting
 * never rounds big integers or long decimals the way JSON.parse + JSON.stringify does.
 */
export type JsonNode =
    | { kind: 'string' | 'number' | 'literal'; raw: string }
    | { kind: 'array'; items: JsonNode[] }
    | { kind: 'object'; entries: JsonEntry[] };

export interface JsonEntry {
    key: string;
    rawKey: string;
    value: JsonNode;
}

export class JsonSyntaxError extends Error {
    position: number;

    constructor(message: string, position: number) {
        super(message);
        this.name = 'JsonSyntaxError';
        this.position = position;
    }
}

// Recursion limit: deeper documents would overflow the call stack.
const MAX_DEPTH = 1000;
const WHITESPACE = /[ \t\n\r]*/y;
const PLAIN_RUN = /[^"\\\x00-\x1f]*/y;
const ESCAPE = /\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})/y;
const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const LITERAL = /true|false|null/y;

export function parseJson(source: string): JsonNode {
    let position = source.charCodeAt(0) === 0xfeff ? 1 : 0;

    const fail = (expected: string): never => {
        const before = source.slice(0, position).split('\n');
        const found =
            position >= source.length
                ? 'end of input'
                : JSON.stringify(String.fromCodePoint(source.codePointAt(position) ?? 0));
        throw new JsonSyntaxError(
            `Expected ${expected} but found ${found} at line ${before.length}, column ${before[before.length - 1].length + 1}`,
            position,
        );
    };

    const read = (pattern: RegExp): string | null => {
        pattern.lastIndex = position;
        const match = pattern.exec(source);
        if (!match) return null;
        position = pattern.lastIndex;
        return match[0];
    };

    const peek = (): string => {
        read(WHITESPACE);
        return source[position] ?? '';
    };

    // Scanned in a loop: one regex with a repeated group overflows the stack on strings with millions of escapes.
    const scanString = (): string | null => {
        if (source[position] !== '"') return null;
        let end = position + 1;
        for (;;) {
            PLAIN_RUN.lastIndex = end;
            end = PLAIN_RUN.exec(source) ? PLAIN_RUN.lastIndex : end;
            if (source[end] === '"') break;
            ESCAPE.lastIndex = end;
            if (source[end] !== '\\' || !ESCAPE.test(source)) return null;
            end = ESCAPE.lastIndex;
        }
        const text = source.slice(position, end + 1);
        position = end + 1;
        return text;
    };

    const readString = (expected: string): string =>
        scanString() ?? fail(source[position] === '"' ? 'a valid, terminated string' : expected);

    const parseValue = (depth: number): JsonNode => {
        const char = peek();
        if (depth > MAX_DEPTH) fail(`at most ${MAX_DEPTH} levels of nesting`);

        if (char === '{') {
            position++;
            const entries: JsonEntry[] = [];
            if (peek() === '}') {
                position++;
                return { kind: 'object', entries };
            }
            for (;;) {
                peek();
                const rawKey = readString('a double-quoted property name');
                if (peek() !== ':') fail('":"');
                position++;
                entries.push({ key: String(JSON.parse(rawKey)), rawKey, value: parseValue(depth + 1) });
                const next = peek();
                if (next !== ',' && next !== '}') fail('"," or "}"');
                position++;
                if (next === '}') return { kind: 'object', entries };
            }
        }

        if (char === '[') {
            position++;
            const items: JsonNode[] = [];
            if (peek() === ']') {
                position++;
                return { kind: 'array', items };
            }
            for (;;) {
                items.push(parseValue(depth + 1));
                const next = peek();
                if (next !== ',' && next !== ']') fail('"," or "]"');
                position++;
                if (next === ']') return { kind: 'array', items };
            }
        }

        if (char === '"') return { kind: 'string', raw: readString('a string') };

        const number = read(NUMBER);
        if (number !== null) return { kind: 'number', raw: number };

        return { kind: 'literal', raw: read(LITERAL) ?? fail('a value') };
    };

    const root = parseValue(0);
    if (peek() !== '') fail('end of input');
    return root;
}

/** Serializes like JSON.stringify(value, null, indent); an empty indent minifies. */
export function stringifyJson(node: JsonNode, indent: string, sortKeys = false): string {
    const parts: string[] = [];
    const newline = indent ? '\n' : '';
    const colon = indent ? ': ' : ':';

    const write = (current: JsonNode, margin: string): void => {
        if (current.kind !== 'array' && current.kind !== 'object') {
            parts.push(current.raw);
            return;
        }

        const isArray = current.kind === 'array';
        const children: { prefix: string; value: JsonNode }[] =
            current.kind === 'array'
                ? current.items.map((value) => ({ prefix: '', value }))
                : (sortKeys
                      ? [...current.entries].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
                      : current.entries
                  ).map((entry) => ({ prefix: entry.rawKey + colon, value: entry.value }));

        parts.push(isArray ? '[' : '{');
        const childMargin = margin + indent;
        children.forEach((child, index) => {
            parts.push(index ? ',' : '', newline, childMargin, child.prefix);
            write(child.value, childMargin);
        });
        if (children.length) parts.push(newline, margin);
        parts.push(isArray ? ']' : '}');
    };

    write(node, '');
    return parts.join('');
}
