import { describe, expect, it } from 'vitest';
import type { EventItem } from '../types';
import { eventsToCSV, parseCSV, parseDuration } from './import-export';

const strip = (events: EventItem[]) => events.map((e) => [e.title, e.presenter, e.durationMinutes, e.notes]);

describe('event import and export', () => {
    it('round-trips commas, quotes, line breaks and formula-like titles', () => {
        const events: EventItem[] = [
            { id: '1', title: 'Talk, part "one"', presenter: '-', durationMinutes: 45, notes: 'line 1\nline 2' },
            { id: '2', title: '=HYPERLINK("x")', presenter: 'MC', durationMinutes: 5, notes: '' },
        ];
        expect(eventsToCSV(events)).toContain(`"'=HYPERLINK(""x"")"`);
        expect(strip(parseCSV(eventsToCSV(events)))).toEqual(strip(events));
    });

    it('reads semicolon CSV with BOM and reordered Indonesian headers', () => {
        expect(strip(parseCSV('﻿Durasi (menit);Acara\r\n1:30;Sambutan\r\n'))).toEqual([['Sambutan', '-', 90, '']]);
    });

    it('reads a headerless paste', () => {
        expect(strip(parseCSV('Session 1\tAna\t10\nBreak\t20'))).toEqual([
            ['Session 1', 'Ana', 10, ''],
            ['Break', '-', 20, ''],
        ]);
        expect(parseCSV('  \n')).toEqual([]);
    });

    it('parses durations', () => {
        expect(['45 min', '1h 30m', '0:45:00', '2 jam', 'soon', '0'].map(parseDuration)).toEqual([
            45,
            90,
            45,
            120,
            null,
            null,
        ]);
    });
});
