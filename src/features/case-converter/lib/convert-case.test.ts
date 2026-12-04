import { describe, expect, it } from 'vitest';
import { convertCase } from './convert-case';

describe('convertCase', () => {
    it('handles acronyms and unicode', () => {
        expect(convertCase("Hello, world's HTMLParser2Go!", 'camel')).toBe('helloWorldsHtmlParser2Go');
        expect(convertCase('éléphantÉtoile ABC', 'snake')).toBe('éléphant_étoile_abc');
    });
    it('keeps identifier lists line by line', () => {
        expect(convertCase('first name\nlast name', 'constant')).toBe('FIRST_NAME\nLAST_NAME');
    });
    it('title-cases after punctuation and hyphens', () => {
        expect(convertCase('(hello) "world" well-known don\'t', 'title')).toBe('(Hello) "World" Well-Known Don\'t');
    });
    it('sentence case keeps decimals and handles accents and blank lines', () => {
        expect(convertCase('élan vital. "ça va?" yes\n\nnext', 'sentence')).toBe('Élan vital. "Ça va?" Yes\n\nNext');
        expect(convertCase('3.14 is pi. 2 go', 'sentence')).toBe('3.14 is pi. 2 go');
    });
    it('alternating and inverse', () => {
        expect(convertCase('hello world', 'alternating')).toBe('hElLo WoRlD');
        expect(convertCase('Héllo É 1', 'inverse')).toBe('hÉLLO é 1');
    });
    it('uppercase uses full Unicode mapping and final sigma', () => {
        expect(convertCase('straße', 'uppercase')).toBe('STRASSE');
        expect(convertCase('ΟΔΥΣΣΕΥΣ', 'lowercase')).toBe('οδυσσευς');
    });
    it('stays linear on 100k blank lines', () => {
        expect(convertCase(`a.${'\n'.repeat(100_000)}1 b`, 'sentence').slice(-3)).toBe('1 b');
    });
});
