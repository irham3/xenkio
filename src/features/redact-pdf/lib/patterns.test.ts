import { describe, expect, it } from 'vitest';
import { matchPreset, matchTerm, parseTerms, passesIbanCheck, passesLuhn, type PresetId } from './patterns';

const found = (text: string, id: PresetId) => matchPreset(text, id).map((m) => m.text);

describe('presets', () => {
    it('finds email addresses', () => {
        expect(found('Mail budi.santoso+hr@mail.example.co.id or x@y', 'email')).toEqual([
            'budi.santoso+hr@mail.example.co.id',
        ]);
    });

    it('finds phone numbers but not short or ID-like numbers', () => {
        expect(found('Call +62 812-3456-7890, 0812 3456 7890 or (555) 123-4567.', 'phone')).toEqual([
            '+62 812-3456-7890',
            '0812 3456 7890',
            '(555) 123-4567',
        ]);
        expect(found('Invoice 2024 total 150000 NIK 3201234501900001', 'phone')).toEqual([]);
    });

    it('keeps only card numbers that pass Luhn', () => {
        expect(passesLuhn('4111111111111111')).toBe(true);
        expect(found('Card 4111 1111 1111 1111, typo 4111 1111 1111 1112', 'card')).toEqual(['4111 1111 1111 1111']);
    });

    it('keeps only IBANs with a valid check digit', () => {
        expect(passesIbanCheck('GB82 WEST 1234 5698 7654 32')).toBe(true);
        expect(found('Pay to GB82 WEST 1234 5698 7654 32 not GB83 WEST 1234 5698 7654 32', 'iban')).toEqual([
            'GB82 WEST 1234 5698 7654 32',
        ]);
    });

    it('finds a NIK with a real province and birth date, including the +40 day for women', () => {
        expect(found('NIK: 3201234501900001 / 3201236501900002', 'nik')).toEqual([
            '3201234501900001',
            '3201236501900002',
        ]);
        // Province 99 and month 13 do not exist.
        expect(found('9901234501900001 3201234513900001', 'nik')).toEqual([]);
    });

    it('finds numeric and written dates, and skips impossible ones', () => {
        expect(found('Born 17/08/1945, due 2024-03-12, signed 12 March 2024 and 5 Januari 2023', 'date')).toEqual([
            '17/08/1945',
            '2024-03-12',
            '12 March 2024',
            '5 Januari 2023',
        ]);
        expect(found('Ratio 45/67/2020', 'date')).toEqual([]);
    });

    it('finds web addresses without the trailing full stop', () => {
        expect(found('See https://example.com/a?b=1. Or www.example.org', 'url')).toEqual([
            'https://example.com/a?b=1',
            'www.example.org',
        ]);
    });
});

describe('typed terms', () => {
    it('matches case-insensitively across any white space', () => {
        expect(matchTerm('Signed by Budi   SANTOSO', 'budi santoso').map((m) => m.text)).toEqual(['Budi   SANTOSO']);
    });

    it('respects whole words when asked', () => {
        expect(matchTerm('Ann and Annabel', 'ann', true).map((m) => m.start)).toEqual([0]);
        expect(matchTerm('Ann and Annabel', 'ann')).toHaveLength(2);
    });

    it('splits a typed list on commas and new lines', () => {
        expect(parseTerms('Budi, Jakarta\n Budi ,,')).toEqual(['Budi', 'Jakarta']);
    });
});
