import { format } from 'sql-formatter';
import type { SqlLanguage, KeywordCase, IndentStyle } from '../types';

// The formatter runs on the page thread and slows down faster than linearly (2 MB of statements ran out of memory).
export const MAX_SQL_CHARS = 500_000;

export function formatSql(
    sql: string,
    language: SqlLanguage,
    tabWidth: number,
    useTabs: boolean,
    keywordCase: KeywordCase,
    indentStyle: IndentStyle,
): string {
    if (sql.length > MAX_SQL_CHARS) {
        throw new Error(`SQL is too large to format here (limit ${MAX_SQL_CHARS.toLocaleString('en-US')} characters).`);
    }
    try {
        return format(sql, {
            language,
            tabWidth,
            useTabs,
            keywordCase,
            dataTypeCase: keywordCase,
            functionCase: keywordCase,
            indentStyle,
        });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`SQL formatting failed: ${message}`);
    }
}
