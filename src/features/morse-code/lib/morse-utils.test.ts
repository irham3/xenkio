import { describe, expect, it } from 'vitest';
import { CHAR_TO_MORSE, MORSE_TO_CHAR } from '../constants';
import { morseTones, processMorse } from './morse-utils';

const encode = (input: string) => processMorse({ mode: 'encode', input });
const decode = (input: string) => processMorse({ mode: 'decode', input });

describe('morse', () => {
    it('has a symmetric table that round-trips', () => {
        expect(Object.keys(MORSE_TO_CHAR)).toHaveLength(Object.keys(CHAR_TO_MORSE).length);
        const text = `${Object.keys(CHAR_TO_MORSE).join('')} TWO WORDS\nNEXT LINE`;
        expect(decode(encode(text).output).output).toBe(text);
    });
    it('drops accents and maps typographic quotes', () => {
        expect(encode('é’').output).toBe('. .----.');
    });
    it('reports characters with no code', () => {
        expect(encode('a 你').warning).toMatch(/你/);
        expect(encode('你').error).toBeTruthy();
    });
    it('decodes look-alike dots and dashes and flags unknown codes', () => {
        expect(decode('··· −−− ···   .').output).toBe('SOS E');
        expect(decode('........ .').output).toBe('?E');
        expect(decode('abc').error).toBeTruthy();
    });
    it('uses standard timing', () => {
        expect(morseTones('.- . / .').map((tone) => tone.start)).toEqual([0, 2, 8, 16]);
    });
});
