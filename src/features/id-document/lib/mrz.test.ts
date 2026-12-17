import { describe, expect, it } from 'vitest';
import { findMrzLines, parseTd3, recheck } from './mrz';

// The specimen passport of ICAO Doc 9303 part 4: a made-up holder from the made-up state of Utopia.
const LINE1 = 'P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<';
const LINE2 = 'L898902C36UTO7408122F1204159ZE184226B<<<<<10';
const today = new Date('2026-12-17');

describe('passport MRZ', () => {
    it('reads the ICAO specimen with every check passing', () => {
        const result = parseTd3(LINE1, LINE2, today);
        expect(result).toMatchObject({
            issuingState: 'UTO',
            surname: 'ERIKSSON',
            givenNames: 'ANNA MARIA',
            documentNumber: 'L898902C3',
            nationality: 'UTO',
            birthDate: '1974-08-12',
            sex: 'F',
            expiryDate: '2012-04-15',
            personalNumber: 'ZE184226B',
        });
        expect(Object.values(result.checks).every(Boolean)).toBe(true);
    });

    it('reads a letter O in a date as the digit 0', () => {
        const misread = LINE2.replace('7408122', '74O8122');
        expect(parseTd3(LINE1, misread, today).birthDate).toBe('1974-08-12');
    });

    it('fails the check when the document number was misread, instead of fixing it', () => {
        const result = parseTd3(LINE1, LINE2.replace('L898902C3', 'L898902C8'), today);
        expect(result.checks.documentNumber).toBe(false);
        expect(result.checks.composite).toBe(false);
    });

    it('finds the lines in noisy OCR text and trims stray edge characters', () => {
        expect(findMrzLines(`PASSPORT\nsome words here\n${LINE1}\nF${LINE2}<`)).toEqual([LINE1, LINE2]);
        expect(findMrzLines('no machine readable zone here')).toBeNull();
    });

    it('checks edited fields again', () => {
        const result = parseTd3(LINE1, LINE2.replace('L898902C3', 'L898902C8'), today);
        expect(recheck({ ...result, documentNumber: 'L898902C3' }).documentNumber).toBe(true);
    });
});
