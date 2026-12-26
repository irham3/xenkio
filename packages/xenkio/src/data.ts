import { DIGESTS } from '@/features/hash-generator/lib/digests';
import { parseJson, stringifyJson } from '@/features/json-formatter/lib/json-parse';
import { generateCsvData, toCsv } from '@/features/json-to-csv/lib/converter';
import { findPatterns, joinOverlaps, redactText, type Span } from '@/features/pii-scrubber/lib/detect';
import { matchTerm } from '@/features/redact-pdf/lib/patterns';
import { formatSql as formatSqlText } from '@/features/sql-formatter/lib/sql-utils';
import {
    jsonToYaml as toYaml,
    validateAndFormatYaml,
    yamlToJson as fromYaml,
} from '@/features/yaml-validator/lib/yaml-utils';

export interface JsonFormatOptions {
    /** Spaces per level, or "tab". 0 puts everything on one line. */
    indent?: number | 'tab';
    sortKeys?: boolean;
}

export interface JsonToCsvOptions {
    delimiter?: ',' | ';' | '\t' | '|';
    /** Give nested objects a column per value, such as "address.city". */
    flatten?: boolean;
    /** Put a quote before text that a spreadsheet would run as a formula. */
    escapeFormulas?: boolean;
}

export type SqlDialect =
    | 'sql'
    | 'bigquery'
    | 'clickhouse'
    | 'db2'
    | 'duckdb'
    | 'hive'
    | 'mariadb'
    | 'mysql'
    | 'plsql'
    | 'postgresql'
    | 'redshift'
    | 'snowflake'
    | 'spark'
    | 'sqlite'
    | 'transactsql'
    | 'trino';

export interface SqlFormatOptions {
    dialect?: SqlDialect;
    /** Spaces per level. */
    indent?: number;
    keywordCase?: 'preserve' | 'upper' | 'lower';
}

export interface YamlResult {
    output: string;
    /** What the output does not keep, such as comments or very large integers. */
    warnings: string[];
}

export type HashAlgorithm = 'MD5' | 'SHA1' | 'SHA224' | 'SHA256' | 'SHA384' | 'SHA512' | 'SHA3_256' | 'RIPEMD160';

export type PersonalDataKind = 'email' | 'phone' | 'card' | 'iban' | 'nik' | 'npwp' | 'term' | 'name';

export interface PersonalDataMatch {
    kind: PersonalDataKind;
    start: number;
    end: number;
    text: string;
}

export interface PersonalDataOptions {
    /** Words and phrases of your own to match as well. */
    terms?: string[];
    /** Names of people to match, for example from `findNames`. */
    names?: string[];
}

export interface RedactedText {
    text: string;
    /** How many of each kind were replaced. */
    counts: Partial<Record<PersonalDataKind, number>>;
}

/** Formats JSON without changing numbers that JavaScript cannot hold exactly. */
export function formatJson(json: string, { indent = 2, sortKeys = false }: JsonFormatOptions = {}): string {
    return stringifyJson(parseJson(json), indent === 'tab' ? '\t' : ' '.repeat(indent), sortKeys);
}

/** Turns a JSON array of objects into CSV, one row per object. */
export function jsonToCsv(json: string, options: JsonToCsvOptions = {}): string {
    const { delimiter = ',', flatten = true, escapeFormulas = true } = options;
    return toCsv(generateCsvData(json, { delimiter, flatten, escapeFormulas }), delimiter);
}

export function formatSql(sql: string, options: SqlFormatOptions = {}): string {
    const { dialect = 'sql', indent = 2, keywordCase = 'upper' } = options;
    return formatSqlText(sql, dialect, indent, false, keywordCase, 'standard');
}

function yamlResult(result: ReturnType<typeof validateAndFormatYaml>): YamlResult {
    if (!result.isValid) {
        const { message = 'The document could not be read.', line, column } = result.error ?? {};
        throw new Error(line === undefined ? message : `${message} (line ${line}, column ${column ?? 1})`);
    }
    return { output: result.output, warnings: result.warnings ?? [] };
}

/** Checks YAML and formats it. Throws with the line and column when it is not valid. */
export const formatYaml = (yaml: string): YamlResult => yamlResult(validateAndFormatYaml(yaml));

export const yamlToJson = (yaml: string): YamlResult => yamlResult(fromYaml(yaml));

export const jsonToYaml = (json: string): YamlResult => yamlResult(toYaml(json));

/** The digest as lowercase hex. MD5 and SHA1 are for old checksums, not for security. */
export async function hash(data: string | Uint8Array, algorithm: HashAlgorithm = 'SHA256'): Promise<string> {
    const hasher = await DIGESTS[algorithm]();
    return hasher.init().update(data).digest('hex');
}

/**
 * Finds emails, phone numbers, card numbers, IBANs and Indonesian NIK and NPWP numbers by their pattern.
 * It does not recognise names or addresses; pass those as `names` and `terms`.
 */
export function findPersonalData(
    text: string,
    { terms = [], names = [] }: PersonalDataOptions = {},
): PersonalDataMatch[] {
    const named = names.flatMap((name) =>
        matchTerm(text, name, true).map((match): Span => ({ ...match, kind: 'name' })),
    );
    return joinOverlaps(text, [...findPatterns(text, terms), ...named]);
}

/** Replaces what `findPersonalData` finds with its kind in brackets, such as [EMAIL]. */
export function redactPersonalData(text: string, options: PersonalDataOptions = {}): RedactedText {
    const matches = findPersonalData(text, options);
    const counts: RedactedText['counts'] = {};
    for (const { kind } of matches) counts[kind] = (counts[kind] ?? 0) + 1;
    return { text: redactText(text, matches), counts };
}
