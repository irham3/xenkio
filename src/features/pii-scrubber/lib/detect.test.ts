import { describe, expect, it } from 'vitest';
import { linesFromWords, locate } from '@/features/redact-pdf/lib/text-index';
import { chunks, findPatterns, namesFromTokens, redactText, type Token } from './detect';

const tokens = (...pairs: [string, string][]): Token[] =>
    pairs.map(([word, entity]) => ({ word, entity, score: 0.99 }));

describe('PII detection', () => {
    it('gives each run of characters one kind and ignores numbers that fail their check', () => {
        const text = 'ana@example.com, card 4111 1111 1111 1111, order 4111 1111 1111 1112.';

        expect(findPatterns(text).map((span) => span.kind)).toEqual(['email', 'card']);
    });

    it('hides listed words as whole words only', () => {
        expect(findPatterns('Ani met Anita', ['ani']).map((span) => span.start)).toEqual([0]);
    });

    it('hides all of an email or phrase that contains a listed word', () => {
        const hide = (text: string, terms: string[]) => redactText(text, findPatterns(text, terms));

        expect(hide('Mail budi@acme.co.id today', ['Budi'])).toBe('Mail [EMAIL] today');
        expect(hide('Ask Budi Santoso Putra', ['Budi', 'Budi Santoso', 'Santoso Putra'])).toBe('Ask [YOUR WORDS]');
    });

    it('places names from word pieces and joins first and last name', () => {
        const text = 'Call Siti Rahmawati in Bandung.';

        const names = namesFromTokens(
            text,
            tokens(
                ['Call', 'O'],
                ['Si', 'B-PER'],
                ['##ti', 'O'],
                ['Rah', 'I-PER'],
                ['##mawati', 'I-PER'],
                ['in', 'O'],
                ['Bandung', 'B-LOC'],
            ),
        );

        expect(names.map((span) => span.text)).toEqual(['Siti Rahmawati']);
    });

    it('splits long text at word ends without losing characters', () => {
        const text = 'alpha beta gamma delta';

        const pieces = chunks(text, 12);

        expect(pieces.map((piece) => piece.text).join('')).toBe(text);
        expect(pieces[1].offset).toBe(pieces[0].text.length);
    });

    it('replaces each span with its kind', () => {
        const text = 'Mail ana@example.com today';

        expect(redactText(text, findPatterns(text))).toBe('Mail [EMAIL] today');
    });
});

describe('boxes over OCR words', () => {
    it('hides the whole word, so a trailing full stop cannot shorten the box', () => {
        const [line] = linesFromWords([[{ text: '0132.', rect: { x: 100, y: 0, width: 50, height: 10 } }]]);

        const [hit] = locate(line, [{ start: 0, end: 4, text: '0132' }]);

        expect(hit.rect.x + hit.rect.width).toBeGreaterThanOrEqual(150);
    });
});
