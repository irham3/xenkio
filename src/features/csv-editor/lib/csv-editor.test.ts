import { describe, expect, it } from 'vitest';
import { detectDelimiter } from './delimiter';
import { inferType } from './infer-type';
import { readOptionsFor } from './studio';
import { describeSqlError, filterCondition, splitStatements, tableNameFor } from './sql-text';
import { createTableStatement, csvRow, insertStatement, markdownRow, sqlLiteral, type CsvOptions } from './writers';

const csv: CsvOptions = { delimiter: ',', quote: 'minimal', lineEnding: '\n', guardFormulas: false };

describe('detectDelimiter', () => {
    it('picks the delimiter that splits lines consistently, ignoring quoted ones', () => {
        expect(detectDelimiter('name;city\n"Doe, Jane";Paris\n"Roe, Rick";Lyon\n')).toBe(';');
        expect(detectDelimiter('a\tb\tc\n1\t2\t3\n')).toBe('\t');
        expect(detectDelimiter('a|b\n"x|y\nz"|2\n3|4\n')).toBe('|');
        expect(detectDelimiter('id,note\n1,"says ""hi"", then; leaves"\n2,ok\n')).toBe(',');
        expect(detectDelimiter('just one column\nsecond line\n')).toBe(',');
    });
});

describe('readOptionsFor', () => {
    it('splits TSV files on tabs and leaves other files to detection', () => {
        expect(readOptionsFor('a.TSV').delimiter).toBe('\t');
        expect(readOptionsFor('a.csv').delimiter).toBe('');
    });
});

describe('csvRow', () => {
    it('quotes a tab inside a TSV field', () => {
        expect(csvRow(['a\tb', 'c,d'], { ...csv, delimiter: '\t' })).toBe('"a\tb"\tc,d\n');
    });

    it('quotes only fields that need it and doubles quotes', () => {
        expect(csvRow(['plain', 'a,b', 'say "hi"', 'line\nbreak', '', null], csv)).toBe(
            'plain,"a,b","say ""hi""","line\nbreak",,\n',
        );
        expect(csvRow(['a;b', 'c,d'], { ...csv, delimiter: ';' })).toBe('"a;b";c,d\n');
        expect(csvRow(['x', '', null], { ...csv, quote: 'all', lineEnding: '\r\n' })).toBe('"x","",\r\n');
        expect(csvRow(['=1+1', '-5', '😀'], { ...csv, guardFormulas: true })).toBe("'=1+1,-5,😀\n");
    });
});

describe('sqlLiteral and INSERT', () => {
    it('never lets a value end its literal', () => {
        const evil = "x'); DROP TABLE t; --";
        expect(sqlLiteral(evil, 'text', 'postgres')).toBe("'x''); DROP TABLE t; --'");
        // In MySQL a trailing backslash would escape the closing quote unless it is escaped itself.
        expect(sqlLiteral("a\\' OR 1=1 -- \\", 'text', 'mysql')).toBe("'a\\\\\\' OR 1=1 -- \\\\'");
        expect(sqlLiteral('nul\0byte', 'text', 'sqlite')).toBe("'nulbyte'");
        expect(sqlLiteral('1; DROP TABLE t', 'number', 'postgres')).toBe("'1; DROP TABLE t'");
        expect(sqlLiteral('-1.5e3', 'number', 'mysql')).toBe('-1.5e3');
        expect(sqlLiteral('true', 'boolean', 'sqlite')).toBe('1');
        expect(sqlLiteral(null, 'text', 'mysql')).toBe('NULL');
    });

    it('quotes identifiers for each dialect', () => {
        const columns = [
            { name: 'id', duckType: 'BIGINT' },
            { name: 'odd"name`', duckType: 'VARCHAR' },
        ];
        expect(insertStatement('my table', columns, [['1', "O'Brien"]], 'postgres')).toBe(
            `INSERT INTO "my table" ("id", "odd""name\`") VALUES\n(1, 'O''Brien');\n`,
        );
        expect(insertStatement('t', columns, [['2', null]], 'mysql')).toBe(
            'INSERT INTO `t` (`id`, `odd"name```) VALUES\n(2, NULL);\n',
        );
        expect(createTableStatement('t', [{ name: 'p', duckType: 'DECIMAL(18,3)' }], 'sqlite')).toBe(
            'CREATE TABLE "t" (\n    "p" NUMERIC\n);\n',
        );
    });
});

describe('markdownRow', () => {
    it('escapes pipes and keeps line breaks in the cell', () => {
        expect(markdownRow(['a|b', 'x\ny', null])).toBe('| a\\|b | x<br>y |  |\n');
        expect(markdownRow(['<img src=x onerror=alert(1)> & co'])).toBe(
            '| &lt;img src=x onerror=alert(1)&gt; &amp; co |\n',
        );
    });
});

describe('inferType', () => {
    it('finds the narrowest type and lists values that do not fit', () => {
        const numbers = Array.from({ length: 40 }, (_, i) => String(i));
        expect(inferType([...numbers, 'N/A', null, ''])).toEqual({ type: 'BIGINT', matched: 40, failed: [] });
        expect(inferType([...numbers, '12.5'])).toMatchObject({ type: 'DOUBLE', failed: [] });
        expect(inferType([...numbers, 'unknown'])).toMatchObject({ type: 'BIGINT', failed: ['unknown'] });
        expect(inferType(['007', '012', '100']).type).toBe('VARCHAR');
        expect(inferType(['2026-02-28', '2026-12-01']).type).toBe('DATE');
        expect(inferType(['2026-02-30']).type).toBe('VARCHAR');
        expect(inferType(['2026-02-28 10:00:00', '2026-03-01T09:30Z']).type).toBe('TIMESTAMP');
        expect(inferType(['TRUE', 'false']).type).toBe('BOOLEAN');
    });
});

describe('SQL text helpers', () => {
    it('splits scripts outside strings and comments', () => {
        const script = 'SELECT \'a;b\';\n-- c;\nSELECT "x;y" /* ; */ FROM t;\n\n';
        expect(splitStatements(script)).toEqual([
            { text: "SELECT 'a;b'", line: 1 },
            { text: '-- c;\nSELECT "x;y" /* ; */ FROM t', line: 2 },
        ]);
    });

    it('builds filters and table names safely', () => {
        expect(filterCondition('price', '>= 10', true)).toBe('"price" >= 10');
        expect(filterCondition('price', '> 1; DROP', true)).toBe(`CAST("price" AS VARCHAR) > '1; DROP'`);
        expect(filterCondition('name', "50%_o'k", false)).toBe(
            `CAST("name" AS VARCHAR) ILIKE '%50\\%\\_o''k%' ESCAPE '\\'`,
        );
        expect(tableNameFor('2026 Sales (final).csv', ['t_2026_sales_final'])).toBe('t_2026_sales_final_2');
    });

    it('reports the script line of a DuckDB error', () => {
        const problem = describeSqlError(
            'Binder Error: Referenced column "qty" not found in FROM clause!\n\nLINE 2: SELECT qty\n        ^',
            4,
        );
        expect(problem.line).toBe(5);
        expect(problem.message).toBe('Binder Error: Referenced column "qty" not found in FROM clause!');
    });
});
