import { describe, expect, it } from 'vitest';
import { acceptsFile, handOff, takeHandoff } from './file-handoff';

const scan = new File(['%PDF'], 'Scan.PDF', { type: 'application/pdf' });

describe('file hand-off', () => {
    it('gives the file once, and only to the tool it was meant for', () => {
        handOff(scan, '/tools/edit-pdf');
        expect(takeHandoff('/tools/merge-pdf')).toBeNull();
        expect(takeHandoff('/tools/edit-pdf')).toBe(scan);
        expect(takeHandoff('/tools/edit-pdf')).toBeNull();
    });

    it('matches a file against an input accept list', () => {
        expect(acceptsFile('', scan)).toBe(true);
        expect(acceptsFile('application/pdf,.pdf', scan)).toBe(true);
        expect(acceptsFile('.pdf', scan)).toBe(true);
        expect(acceptsFile('image/*,.png', scan)).toBe(false);
        expect(acceptsFile('image/*', { name: 'a.png', type: 'image/png' })).toBe(true);
    });
});
