import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';
import type { Page, Rows } from './client';

interface Viewer {
    schema(): unknown[];
    page(sql: string, offset: number, limit: number): Page;
    all(sql: string): Rows;
}

const require = createRequire(import.meta.url);
// A classic worker script: it puts openViewer on the global object
require('../worker/sqlite-core.js');
const { openViewer } = globalThis as unknown as {
    openViewer: (SQL: unknown, bytes: Uint8Array) => Viewer;
};
const initSqlJs = require('sql.js');

async function sample() {
    const SQL = await initSqlJs();
    const db = new SQL.Database();
    db.run('CREATE TABLE t (id INTEGER, note TEXT, data BLOB)');
    db.run("INSERT INTO t VALUES (9007199254740993, 'a,b', x'00ff'), (2, NULL, NULL), (3, '=1+1', NULL)");
    const bytes: Uint8Array = db.export();
    // As a database left in write-ahead-log mode says in its header
    bytes[18] = bytes[19] = 2;
    return openViewer(SQL, bytes);
}

describe('sqlite viewer', () => {
    it('lists the schema and pages through rows without losing large integers', async () => {
        const viewer = await sample();
        expect(viewer.schema()).toMatchObject([{ name: 't', type: 'table' }]);
        expect(viewer.page('SELECT * FROM t', 0, 1)).toEqual({
            columns: ['id', 'note', 'data'],
            rows: [['9007199254740993', 'a,b', '[blob, 2 bytes]']],
            more: true,
        });
        expect(viewer.page('SELECT id FROM t', 2, 1)).toMatchObject({ rows: [['3']], more: false });
    });

    it('refuses to write, also after a query tried to allow it', async () => {
        const viewer = await sample();
        viewer.all('PRAGMA query_only = OFF');
        expect(() => viewer.all('DELETE FROM t')).toThrow(/readonly/);
        expect(viewer.all('SELECT count(*) FROM t').rows).toEqual([['3']]);
    });

    it('writes CSV that a spreadsheet will not run', async () => {
        const viewer = await sample();
        expect(toCsv(viewer.all('SELECT note FROM t WHERE id <> 2'))).toBe('note\r\n"a,b"\r\n\'=1+1\r\n');
    });
});
