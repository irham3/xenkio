import { ident, str } from './sql-text';

export interface Column {
    name: string;
    type: string;
}

export const isText = (column: Column) => column.type === 'VARCHAR';
export const isNumeric = (column: Column) =>
    /^(TINYINT|SMALLINT|INTEGER|BIGINT|HUGEINT|UTINYINT|USMALLINT|UINTEGER|UBIGINT|FLOAT|DOUBLE|DECIMAL)/.test(
        column.type,
    );
/** A number column worth adding up, so not a key such as `id` or `customer_id`. */
export const isMeasure = (column: Column) => isNumeric(column) && !/(^|_)id$/i.test(column.name);
export const isTemporal = (column: Column) => /^(DATE|TIMESTAMP)/.test(column.type);

/** Types offered by Change type; DuckDB names. */
export const CAST_TYPES = ['VARCHAR', 'BIGINT', 'DOUBLE', 'DECIMAL(18,2)', 'BOOLEAN', 'DATE', 'TIMESTAMP'] as const;

/** Every change to a table, written as a query that builds the changed copy, so undo can swap copies. */
export type TableOp =
    | { kind: 'trim'; columns: string[] }
    | { kind: 'case'; columns: string[]; mode: 'upper' | 'lower' | 'title' }
    | { kind: 'dedupe'; columns: string[] }
    | { kind: 'remove-empty'; columns: string[] }
    | { kind: 'fill-empty'; column: string; fill: 'value' | 'previous'; value: string }
    | { kind: 'split'; column: string; delimiter: string; parts: number }
    | { kind: 'merge'; columns: string[]; separator: string; name: string; keep: boolean }
    | { kind: 'replace'; columns: string[]; find: string; replacement: string; regex: boolean; matchCase: boolean }
    | { kind: 'cast'; column: string; type: string }
    | { kind: 'rename-column'; column: string; name: string }
    | { kind: 'drop-columns'; columns: string[] }
    | { kind: 'add-column'; name: string; type: string }
    | { kind: 'add-row' }
    | { kind: 'delete-rows'; rowids: number[] };

/** Text with no value: NULL or only spaces. */
const emptyText = (expression: string) => `(${expression} IS NULL OR trim(CAST(${expression} AS VARCHAR)) = '')`;

const WHITESPACE = `' ' || chr(9) || chr(10) || chr(13) || chr(160)`;

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function uniqueName(name: string, taken: Set<string>): string {
    let candidate = name;
    for (let suffix = 2; taken.has(candidate.toLowerCase()); suffix++) candidate = `${name}_${suffix}`;
    taken.add(candidate.toLowerCase());
    return candidate;
}

/** A select list that rewrites the chosen text columns and keeps the rest. */
function mapText(columns: Column[], chosen: string[], rewrite: (name: string) => string): string {
    const targets = new Set(chosen);
    return columns
        .map((column) =>
            targets.has(column.name) && isText(column)
                ? `${rewrite(ident(column.name))} AS ${ident(column.name)}`
                : ident(column.name),
        )
        .join(', ');
}

function caseExpression(name: string, mode: 'upper' | 'lower' | 'title'): string {
    if (mode === 'upper') return `upper(${name})`;
    if (mode === 'lower') return `lower(${name})`;
    return `array_to_string(list_transform(string_split(lower(${name}), ' '), lambda w: upper(left(w, 1)) || substr(w, 2)), ' ')`;
}

function replaceExpression(name: string, op: Extract<TableOp, { kind: 'replace' }>): string {
    if (!op.regex && op.matchCase) return `replace(${name}, ${str(op.find)}, ${str(op.replacement)})`;
    const pattern = op.regex ? op.find : escapeRegex(op.find);
    // In a regex replacement a backslash starts a group reference such as \1, so plain text doubles it.
    const replacement = op.regex ? op.replacement : op.replacement.replaceAll('\\', '\\\\');
    return `regexp_replace(${name}, ${str(pattern)}, ${str(replacement)}, ${str(op.matchCase ? 'g' : 'gi')})`;
}

/**
 * The query that builds the changed copy of `source`. Rows keep their order, because every query
 * reads the source by rowid.
 */
export function opQuery(op: TableOp, columns: Column[], source: string): string {
    const from = ident(source);
    const all = columns.map((column) => ident(column.name)).join(', ');
    const ordered = (select: string, tail = '') => `SELECT ${select} FROM ${from}${tail} ORDER BY rowid`;
    const typeOf = (name: string) => columns.find((column) => column.name === name)?.type ?? 'VARCHAR';

    switch (op.kind) {
        case 'trim':
            return ordered(mapText(columns, op.columns, (name) => `trim(${name}, ${WHITESPACE})`));
        case 'case':
            return ordered(mapText(columns, op.columns, (name) => caseExpression(name, op.mode)));
        case 'replace':
            return ordered(mapText(columns, op.columns, (name) => replaceExpression(name, op)));
        case 'dedupe': {
            const keys = (op.columns.length > 0 ? op.columns.map(ident) : columns.map((c) => ident(c.name))).join(', ');
            return ordered(all, ` QUALIFY row_number() OVER (PARTITION BY ${keys} ORDER BY rowid) = 1`);
        }
        case 'remove-empty': {
            const checks = (op.columns.length > 0 ? op.columns : columns.map((c) => c.name)).map((name) =>
                emptyText(ident(name)),
            );
            // With chosen columns a row goes when any of them is empty; without, only when the whole row is.
            const condition = op.columns.length > 0 ? checks.join(' OR ') : checks.join(' AND ');
            return ordered(all, ` WHERE NOT (${condition})`);
        }
        case 'fill-empty': {
            const type = typeOf(op.column);
            const name = ident(op.column);
            // Blank text counts as empty, but filled cells keep their spaces.
            const blank = type === 'VARCHAR' ? `CASE WHEN trim(${name}) = '' THEN NULL ELSE ${name} END` : name;
            const fill =
                op.fill === 'previous'
                    ? `last_value(${blank} IGNORE NULLS) OVER (ORDER BY rowid ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`
                    : `CAST(${str(op.value)} AS ${type})`;
            const list = columns
                .map((column) =>
                    column.name === op.column ? `coalesce(${blank}, ${fill}) AS ${name}` : ident(column.name),
                )
                .join(', ');
            return ordered(list);
        }
        case 'split': {
            const taken = new Set(columns.map((column) => column.name.toLowerCase()));
            const parts = Array.from({ length: op.parts }, (_, index) => {
                const part = `trim(string_split(CAST(${ident(op.column)} AS VARCHAR), ${str(op.delimiter)})[${index + 1}])`;
                return `nullif(${part}, '') AS ${ident(uniqueName(`${op.column}_${index + 1}`, taken))}`;
            });
            const list = columns.flatMap((column) =>
                column.name === op.column ? [ident(column.name), ...parts] : [ident(column.name)],
            );
            return ordered(list.join(', '));
        }
        case 'merge': {
            const chosen = new Set(op.columns);
            const taken = new Set(
                columns.filter((c) => op.keep || !chosen.has(c.name)).map((column) => column.name.toLowerCase()),
            );
            const merged = `concat_ws(${str(op.separator)}, ${op.columns.map((name) => `CAST(${ident(name)} AS VARCHAR)`).join(', ')}) AS ${ident(uniqueName(op.name || 'merged', taken))}`;
            const last = op.columns.at(-1);
            const list = columns.flatMap((column) => {
                const keep = op.keep || !chosen.has(column.name) ? [ident(column.name)] : [];
                return column.name === last ? [...keep, merged] : keep;
            });
            return ordered(list.join(', '));
        }
        case 'cast': {
            const name = ident(op.column);
            const value = typeOf(op.column) === 'VARCHAR' ? `nullif(trim(${name}), '')` : name;
            const list = columns
                .map((column) =>
                    column.name === op.column ? `TRY_CAST(${value} AS ${op.type}) AS ${name}` : ident(column.name),
                )
                .join(', ');
            return ordered(list);
        }
        case 'rename-column':
            return ordered(
                columns
                    .map((column) =>
                        column.name === op.column ? `${ident(column.name)} AS ${ident(op.name)}` : ident(column.name),
                    )
                    .join(', '),
            );
        case 'drop-columns': {
            const dropped = new Set(op.columns);
            return ordered(
                columns
                    .filter((column) => !dropped.has(column.name))
                    .map((column) => ident(column.name))
                    .join(', '),
            );
        }
        case 'add-column':
            return ordered(`${all}, CAST(NULL AS ${op.type}) AS ${ident(op.name)}`);
        case 'add-row': {
            const blank = columns.map((column) => `CAST(NULL AS ${column.type}) AS ${ident(column.name)}`).join(', ');
            return `SELECT * FROM (SELECT ${all} FROM ${from} ORDER BY rowid) UNION ALL SELECT ${blank}`;
        }
        case 'delete-rows':
            return ordered(all, ` WHERE rowid NOT IN (${op.rowids.map((id) => Math.trunc(id)).join(', ') || 'NULL'})`);
    }
}

/** Counts the values a change of type would turn into empty cells. */
export function castLossQuery(table: string, column: string, type: string, sourceType: string): string {
    const name = ident(column);
    const value = sourceType === 'VARCHAR' ? `nullif(trim(${name}), '')` : name;
    return `SELECT count(*) AS lost FROM ${ident(table)} WHERE ${value} IS NOT NULL AND TRY_CAST(${value} AS ${type}) IS NULL`;
}

/** A label for the undo list. */
export function opLabel(op: TableOp): string {
    const list = (names: string[]) => (names.length === 0 ? 'all columns' : names.join(', '));
    switch (op.kind) {
        case 'trim':
            return `Trim spaces in ${list(op.columns)}`;
        case 'case':
            return `Change case in ${list(op.columns)}`;
        case 'dedupe':
            return `Remove duplicates by ${list(op.columns)}`;
        case 'remove-empty':
            return `Remove empty rows`;
        case 'fill-empty':
            return `Fill empty cells in ${op.column}`;
        case 'split':
            return `Split ${op.column}`;
        case 'merge':
            return `Merge ${list(op.columns)}`;
        case 'replace':
            return `Replace in ${list(op.columns)}`;
        case 'cast':
            return `Change ${op.column} to ${op.type}`;
        case 'rename-column':
            return `Rename ${op.column}`;
        case 'drop-columns':
            return `Delete ${list(op.columns)}`;
        case 'add-column':
            return `Add column ${op.name}`;
        case 'add-row':
            return 'Add row';
        case 'delete-rows':
            return op.rowids.length === 1 ? 'Delete row' : `Delete ${op.rowids.length} rows`;
    }
}
