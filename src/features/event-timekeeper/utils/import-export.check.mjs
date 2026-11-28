import assert from 'node:assert/strict';
import { eventsToCSV, parseCSV, parseDuration } from './import-export.ts';

const strip = (events) => events.map((e) => [e.title, e.presenter, e.durationMinutes, e.notes]);

// Round trip with commas, quotes, line breaks and a formula-like title.
const events = [
    { title: 'Talk, part "one"', presenter: '-', durationMinutes: 45, notes: 'line 1\nline 2' },
    { title: '=HYPERLINK("x")', presenter: 'MC', durationMinutes: 5, notes: '' },
];
assert.ok(eventsToCSV(events).includes(`"'=HYPERLINK(""x"")"`));
assert.deepEqual(strip(parseCSV(eventsToCSV(events))), strip(events));

// Semicolon CSV with BOM and reordered Indonesian headers.
assert.deepEqual(strip(parseCSV('﻿Durasi (menit);Acara\r\n1:30;Sambutan\r\n')), [['Sambutan', '-', 90, '']]);
// Headerless paste; a data row that mentions "Session" is not a header.
assert.deepEqual(strip(parseCSV('Session 1\tAna\t10\nBreak\t20')), [
    ['Session 1', 'Ana', 10, ''],
    ['Break', '-', 20, ''],
]);
assert.deepEqual(['45 min', '1h 30m', '0:45:00', '2 jam', 'soon', '0'].map(parseDuration), [45, 90, 45, 120, null, null]);
assert.deepEqual(parseCSV('  \n'), []);
console.log('import-export ok');
