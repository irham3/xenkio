import { createRequire } from 'node:module';
import { beforeAll, describe, expect, it } from 'vitest';
import { castLossQuery, opQuery, type Column, type TableOp } from './operations';

// The blocking Node build of the same DuckDB-WASM engine the page uses, so the generated SQL runs for real.
const require = createRequire(import.meta.url);
const duckdb = require('@duckdb/duckdb-wasm/dist/duckdb-node-blocking.cjs');
const dist = require.resolve('@duckdb/duckdb-wasm/dist/duckdb-eh.wasm').replace(/duckdb-eh\.wasm$/, '');

interface Connection {
    query(sql: string): { toArray(): { toJSON(): Record<string, unknown> }[] };
}
let connection: Connection;

beforeAll(async () => {
    const bundles = {
        mvp: { mainModule: `${dist}duckdb-mvp.wasm`, mainWorker: '' },
        eh: { mainModule: `${dist}duckdb-eh.wasm`, mainWorker: '' },
    };
    const db = await duckdb.createDuckDB(bundles, new duckdb.VoidLogger(), duckdb.NODE_RUNTIME);
    await db.instantiate();
    connection = db.connect();
});

const COLUMNS: Column[] = [
    { name: 'name', type: 'VARCHAR' },
    { name: 'tags', type: 'VARCHAR' },
    { name: 'qty', type: 'VARCHAR' },
];

function apply(op: TableOp) {
    connection.query(`CREATE OR REPLACE TABLE src AS SELECT * FROM (VALUES
        ('  ann lee ', 'a, b', '3'),
        ('Bob', NULL, 'N/A'),
        ('  ann lee ', 'a, b', '3'),
        (NULL, 'c', '7')) v(name, tags, qty)`);
    return connection
        .query(opQuery(op, COLUMNS, 'src'))
        .toArray()
        .map((row) => row.toJSON());
}

describe('table operations on DuckDB', () => {
    it('cleans, dedupes, splits, merges and casts while keeping row order', () => {
        expect(apply({ kind: 'trim', columns: ['name'] }).map((r) => r.name)).toEqual([
            'ann lee',
            'Bob',
            'ann lee',
            null,
        ]);
        expect(apply({ kind: 'case', columns: ['name'], mode: 'title' })[0].name).toBe('  Ann Lee ');
        expect(apply({ kind: 'dedupe', columns: [] }).map((r) => r.qty)).toEqual(['3', 'N/A', '7']);
        expect(apply({ kind: 'remove-empty', columns: ['tags'] })).toHaveLength(3);
        expect(apply({ kind: 'fill-empty', column: 'name', fill: 'previous', value: '' }).at(-1)?.name).toBe(
            '  ann lee ',
        );
        expect(apply({ kind: 'split', column: 'tags', delimiter: ',', parts: 2 })[0]).toEqual({
            name: '  ann lee ',
            tags: 'a, b',
            tags_1: 'a',
            tags_2: 'b',
            qty: '3',
        });
        expect(
            apply({ kind: 'merge', columns: ['tags', 'qty'], separator: '-', name: 'tags', keep: false })[1],
        ).toEqual({
            name: 'Bob',
            tags: 'N/A',
        });
        expect(
            apply({
                kind: 'replace',
                columns: ['tags'],
                find: 'A.',
                replacement: '[\\0]',
                regex: false,
                matchCase: false,
            })[0].tags,
        ).toBe('a, b');
        expect(
            apply({
                kind: 'replace',
                columns: ['tags'],
                find: '(\\w), (\\w)',
                replacement: '\\2\\1',
                regex: true,
                matchCase: true,
            })[0].tags,
        ).toBe('ba');
        expect(apply({ kind: 'cast', column: 'qty', type: 'BIGINT' }).map((r) => r.qty)).toEqual([3n, null, 3n, 7n]);
        expect(apply({ kind: 'delete-rows', rowids: [0, 2] }).map((r) => r.name)).toEqual(['Bob', null]);
        expect(apply({ kind: 'add-row' })).toHaveLength(5);
        expect(
            connection
                .query(castLossQuery('src', 'qty', 'BIGINT', 'VARCHAR'))
                .toArray()[0]
                .toJSON().lost,
        ).toBe(1n);
    });
});
