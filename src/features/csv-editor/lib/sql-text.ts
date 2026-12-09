/** A DuckDB identifier, quoted so any column or table name works. */
export const ident = (name: string) => `"${name.replaceAll('"', '""')}"`;

/** A DuckDB string literal. DuckDB strings have no backslash escapes, so doubling the quote is enough. */
export const str = (text: string) => `'${text.replaceAll("'", "''")}'`;

/** An ILIKE pattern that matches `text` anywhere, with `%`, `_` and `\` taken literally. */
export const containsPattern = (text: string) => str(`%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`);

/** A table name from a file name: lower case letters, digits and underscores, unique among `taken`. */
export function tableNameFor(fileName: string, taken: Iterable<string>): string {
    const stem = fileName.replace(/\.[^.]*$/, '');
    let base = stem
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
    if (base === '') base = 'data';
    if (/^\d/.test(base)) base = `t_${base}`;
    const used = new Set([...taken].map((name) => name.toLowerCase()));
    let name = base;
    for (let suffix = 2; used.has(name); suffix++) name = `${base}_${suffix}`;
    return name;
}

export interface Statement {
    text: string;
    /** Line in the script where the statement starts, counted from 1. */
    line: number;
}

/** Splits a script on semicolons outside strings, quoted names and comments. Empty statements are dropped. */
export function splitStatements(script: string): Statement[] {
    const statements: Statement[] = [];
    let start = 0;
    let index = 0;
    const push = (end: number) => {
        const raw = script.slice(start, end);
        const text = raw.trim();
        if (text !== '' && !/^(?:--[^\n]*\n?|\/\*[\s\S]*?\*\/|\s)*$/.test(text)) {
            const offset = start + raw.indexOf(text);
            statements.push({ text, line: script.slice(0, offset).split('\n').length });
        }
        start = end + 1;
    };
    while (index < script.length) {
        const char = script[index];
        if (char === "'" || char === '"') {
            const close = script.indexOf(char, index + 1);
            // A doubled quote stays inside the string; the loop finds the next one.
            index = close === -1 ? script.length : close + 1;
            continue;
        }
        if (char === '-' && script[index + 1] === '-') {
            const end = script.indexOf('\n', index);
            index = end === -1 ? script.length : end + 1;
            continue;
        }
        if (char === '/' && script[index + 1] === '*') {
            const end = script.indexOf('*/', index + 2);
            index = end === -1 ? script.length : end + 2;
            continue;
        }
        if (char === ';') push(index);
        index++;
    }
    push(script.length);
    return statements;
}

export const stripLeadingComments = (statement: string) =>
    statement.replace(/^(?:\s*--[^\n]*(?:\n|$)|\s*\/\*[\s\S]*?\*\/)*\s*/, '');

/** Statements whose rows can be saved as a table with CREATE TABLE ... AS. */
export const returnsRows = (statement: string) =>
    /^\(*\s*(select|with|from|values|table)\b/i.test(stripLeadingComments(statement));

export interface SqlProblem {
    message: string;
    /** Line in the script, counted from 1, when DuckDB names one. */
    line?: number;
    hint: string;
}

/** Turns a DuckDB error into a message with the script line and a next step. */
export function describeSqlError(raw: string, statementLine: number): SqlProblem {
    const message = raw.replace(/\n\s*LINE \d+:[\s\S]*$/, '').trim();
    const lineMatch = /LINE (\d+):/.exec(raw);
    const line = lineMatch ? statementLine + Number(lineMatch[1]) - 1 : statementLine;
    let hint = 'Check the statement on that line.';
    if (/Table with name .* does not exist/i.test(raw)) {
        hint = 'Use a table name from the list of tables. Names with spaces or capitals need double quotes.';
    } else if (/Referenced column .* not found|column .* does not exist/i.test(raw)) {
        hint =
            'Check the column name in the Profile tab. A name with spaces needs double quotes, for example "Order date".';
    } else if (/syntax error/i.test(raw)) {
        hint = 'Look for a missing comma, bracket or quote near the marked word. Text values use single quotes.';
    } else if (/Could not convert|Conversion Error/i.test(raw)) {
        hint = 'A value does not fit the type. TRY_CAST(x AS type) gives an empty value instead of an error.';
    } else if (/No function matches/i.test(raw)) {
        hint = 'The function does not take these types. Cast the argument, for example CAST(x AS DOUBLE).';
    } else if (/Out of Memory/i.test(raw)) {
        hint = 'The result does not fit in memory. Add a LIMIT or filter rows first.';
    } else if (/Interrupted|cancel/i.test(raw)) {
        hint = 'The query was cancelled. Run it again when you are ready.';
    }
    return { message, line, hint };
}

/**
 * A WHERE condition for a column filter. Supports `>5`, `>=5`, `<5`, `<=5`, `=x`, `!=x`, `empty` and
 * `!empty`; anything else matches text that contains the input, ignoring case.
 */
export function filterCondition(column: string, input: string, numeric: boolean): string | null {
    const query = input.trim();
    if (query === '') return null;
    const name = ident(column);
    const text = `CAST(${name} AS VARCHAR)`;
    if (/^empty$/i.test(query)) return `(${name} IS NULL OR trim(${text}) = '')`;
    if (/^!\s*empty$/i.test(query)) return `(${name} IS NOT NULL AND trim(${text}) <> '')`;
    const compare = /^(>=|<=|!=|<>|>|<|=)\s*(.*)$/.exec(query);
    if (compare) {
        const operator = compare[1] === '!=' ? '<>' : compare[1];
        const value = compare[2];
        if (numeric && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) return `${name} ${operator} ${value}`;
        return `${text} ${operator} ${str(value)}`;
    }
    return `${text} ILIKE ${containsPattern(query)} ESCAPE '\\'`;
}
