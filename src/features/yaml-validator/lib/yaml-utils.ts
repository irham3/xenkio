import yaml from 'js-yaml';
import { YamlValidationResult, YamlValidationError } from '../types';

// Aliases can expand a few hundred bytes into gigabytes ("billion laughs").
const MIN_SIZE_LIMIT = 5_000_000;
const TIMESTAMP =
    /^\d{4}-\d\d-\d\d$|^\d{4}-\d\d?-\d\d?(?:[Tt]|[ \t]+)\d\d?:\d\d:\d\d(?:\.\d*)?(?:[ \t]*(?:Z|[-+]\d\d?(?::\d\d)?))?$/;

// Keeps dates as written; the built-in type rewrites 2024-01-01 as a full date-time.
class Timestamp {
    constructor(readonly text: string) {}
    get [Symbol.toStringTag]() {
        return 'Timestamp';
    }
    toString() {
        return this.text;
    }
}

const SCHEMA = yaml.DEFAULT_SCHEMA.extend({
    implicit: [
        new yaml.Type('tag:yaml.org,2002:timestamp', {
            kind: 'scalar',
            resolve: (data: unknown) => typeof data === 'string' && TIMESTAMP.test(data),
            construct: (data: string) => new Timestamp(data),
            instanceOf: Timestamp,
            represent: (value: object) => String(value),
        }),
    ],
});

const dump = (value: unknown, noRefs: boolean) =>
    yaml.dump(value, { schema: SCHEMA, indent: 2, lineWidth: -1, noRefs });

const TOO_LARGE = 'Aliases expand this document beyond what can be processed safely.';

/** Walks the parsed data once per object, so shared and cyclic references stay cheap. */
function inspect(docs: unknown[], sizeLimit: number): { unsafeInteger: boolean } {
    const seen = new Set<object>();
    const stack: unknown[] = [...docs];
    let size = 0;
    let unsafeInteger = false;

    while (stack.length > 0) {
        const value = stack.pop();
        size += typeof value === 'string' ? value.length + 1 : 1;
        if (size > sizeLimit) throw new Error(TOO_LARGE);

        if (typeof value === 'number' && Number.isInteger(value) && !Number.isSafeInteger(value)) {
            unsafeInteger = true;
        }
        if (typeof value === 'object' && value !== null && !seen.has(value) && !(value instanceof Uint8Array)) {
            seen.add(value);
            for (const child of Object.values(value)) stack.push(child);
        }
    }

    return { unsafeInteger };
}

/** Copies parsed YAML into plain JSON data, refusing whatever JSON cannot hold. */
function toJsonValue(root: unknown, sizeLimit: number): unknown {
    const ancestors = new Set<object>();
    let size = 0;

    function convert(value: unknown): unknown {
        size += typeof value === 'string' ? value.length + 1 : 1;
        if (size > sizeLimit) throw new Error(TOO_LARGE);

        if (typeof value === 'number' && !Number.isFinite(value)) {
            throw new Error(`JSON has no way to write ${value}. Quote the value to keep it as text.`);
        }
        if (typeof value !== 'object' || value === null) return value;
        if (value instanceof Timestamp) return value.text;
        // !!binary becomes base64 text again.
        if (value instanceof Uint8Array) return btoa(Array.from(value, (byte) => String.fromCharCode(byte)).join(''));
        if (ancestors.has(value)) {
            throw new Error('An alias refers to its own parent. JSON cannot represent circular structures.');
        }

        ancestors.add(value);
        const result = Array.isArray(value)
            ? value.map(convert)
            : Object.fromEntries(Object.entries(value).map(([key, child]) => [key, convert(child)]));
        ancestors.delete(value);
        return result;
    }

    return convert(root);
}

function describeError(err: unknown): YamlValidationError {
    if (err instanceof RangeError) {
        return { message: 'The document is too large or too deeply nested to process.' };
    }
    if (err instanceof yaml.YAMLException) {
        const { line, column, snippet } = err.mark ?? {};
        return {
            message: err.reason,
            line: line === undefined ? undefined : line + 1,
            column: column === undefined ? undefined : column + 1,
            snippet,
        };
    }
    const message = err instanceof Error ? err.message : String(err);
    // JSON.parse reports the position inside its message.
    const position = message.match(/line (\d+) column (\d+)/);
    return {
        message,
        line: position ? Number(position[1]) : undefined,
        column: position ? Number(position[2]) : undefined,
    };
}

function run(convert: () => Omit<YamlValidationResult, 'isValid' | 'executionTime'>): YamlValidationResult {
    const startTime = performance.now();
    try {
        return { isValid: true, ...convert(), executionTime: performance.now() - startTime };
    } catch (err) {
        return { isValid: false, output: '', error: describeError(err) };
    }
}

function parseYaml(input: string) {
    const docs = yaml.loadAll(input, null, { schema: SCHEMA });
    const sizeLimit = Math.max(MIN_SIZE_LIMIT, input.length * 10);
    const warnings = inspect(docs, sizeLimit).unsafeInteger
        ? ['Integers beyond 9007199254740991 lose precision. Quote them to keep every digit.']
        : [];
    return { docs, sizeLimit, warnings };
}

export function validateAndFormatYaml(input: string): YamlValidationResult {
    return run(() => {
        const { docs, warnings } = parseYaml(input);
        if (/(?:^|\s)#/m.test(input)) warnings.push('Comments are not kept in the formatted output.');
        if (/^[ \t]*(?:- )?<<[ \t]*:/m.test(input))
            warnings.push('Merge keys (<<) are expanded in the formatted output.');
        // Anchors and aliases are written back instead of being expanded.
        const output = docs
            .map((doc) => dump(doc, false))
            .join('---\n')
            .replace(/\n$/, '');
        return { output, documentCount: docs.length, warnings };
    });
}

export function yamlToJson(input: string): YamlValidationResult {
    return run(() => {
        const { docs, sizeLimit, warnings } = parseYaml(input);
        const value = toJsonValue(docs.length > 1 ? docs : (docs[0] ?? null), sizeLimit);
        return { output: JSON.stringify(value, null, 2), documentCount: docs.length, warnings };
    });
}

export function jsonToYaml(input: string): YamlValidationResult {
    return run(() => {
        const parsed: unknown = JSON.parse(input.replace(/^\uFEFF/, ''));
        const warnings = inspect([parsed], Infinity).unsafeInteger
            ? ['Integers beyond 9007199254740991 lose precision in this conversion.']
            : [];
        return { output: dump(parsed, true).replace(/\n$/, ''), warnings };
    });
}
