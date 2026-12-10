import assert from 'node:assert/strict';
import { parseDelimited, parseTable, toSpreadsheetText, decodeText, excelNumberToText } from './table.ts';

// quoted delimiters, escaped quotes, embedded newlines, BOM
assert.deepEqual(parseDelimited('﻿a,b\r\n"x,y","he said ""hi""\nbye"\r\n'), [
    ['a', 'b'],
    ['x,y', 'he said "hi"\nbye'],
]);
// stray quotes stay literal; empty quoted last field is kept
assert.deepEqual(parseDelimited('a;b\n5" pipe;""'), [
    ['a', 'b'],
    ['5" pipe', ''],
]);
assert.deepEqual(parseDelimited('a,b\n"open,1'), [
    ['a', 'b'],
    ['"open', '1'],
]);
// semicolon wins over decimal commas; leading empty tab cell survives
assert.deepEqual(parseDelimited('name;price, EUR;qty\nA;1,5;2')[1], ['A', '1,5', '2']);
assert.deepEqual(parseDelimited('\tb\n\t2'), [
    ['', 'b'],
    ['', '2'],
]);

const table = parseTable('id,id,,x\n00123,é,12345678901234567890\n\n1,2,3,4,5\n');
assert.deepEqual(table.headers, ['id', 'id (2)', 'Column 3', 'x', 'Column 5']);
assert.equal(table.rows[0].id, '00123');
assert.equal(table.rows[0]['Column 3'], '12345678901234567890');
assert.equal(table.rows[1]['Column 5'], '5');
assert.equal(table.raggedRows, 2);
assert.deepEqual(parseTable('  \n').headers, []);

// formula injection neutralised, numbers untouched, quoting
assert.equal(
    toSpreadsheetText([['=1+1', '@x', '-1+2', '-42', '-1.234,50', '+62812', '-', 'a,b']]),
    '\'=1+1,\'@x,\'-1+2,-42,"-1.234,50",+62812,-,"a,b"',
);

assert.equal(decodeText(new Uint8Array([0xff, 0xfe, 0x41, 0x00]).buffer), 'A');
assert.equal(decodeText(new Uint8Array([0x63, 0x61, 0x66, 0xe9]).buffer), 'café');
// Excel cells: date serials, 1904 workbooks, zero padding, long numbers
assert.equal(excelNumberToText(45306, 'm/d/yy', '1/15/24'), '2024-01-15');
assert.equal(excelNumberToText(45306.5, 'yyyy-mm-dd h:mm', ''), '2024-01-15 12:00:00');
assert.equal(excelNumberToText(43844, 'd-mmm', '', true), '2024-01-15');
assert.equal(excelNumberToText(123, '00000', '00123'), '00123');
assert.equal(excelNumberToText(1234567890123456, 'General', '1.23457E+15'), '1234567890123460');
assert.equal(excelNumberToText(1234.5, '[$Rp-421]#,##0', 'Rp1,235'), '1234.5');
console.log('table ok');
