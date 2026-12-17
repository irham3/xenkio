import { describe, expect, it } from 'vitest';
import { toCsv } from './export';

describe('toCsv', () => {
    it('quotes cells with commas or quotes and starts with a byte order mark', () => {
        const csv = toCsv([
            { label: 'Name', value: 'ERIKSSON, ANNA "MARIA"' },
            { label: 'Sex', value: 'F' },
        ]);
        expect(csv).toBe('﻿Name,Sex\r\n"ERIKSSON, ANNA ""MARIA""",F\r\n');
    });
});
