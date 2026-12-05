import { describe, expect, it } from 'vitest';
import { fileExtension, markdownFileNames, unsupportedReason } from './formats';

describe('doc-to-md formats', () => {
    it('reads the extension case-insensitively and tolerates none', () => {
        expect(fileExtension('Report.Final.DOCX')).toBe('docx');
        expect(fileExtension('README')).toBe('');
    });

    it('rejects old Office files and sends containers to the full engine', () => {
        expect(unsupportedReason('a.doc', 'preload')).toMatch(/\.docx/);
        expect(unsupportedReason('a.epub', 'lazy')).toMatch(/Preload/);
        expect(unsupportedReason('a.epub', 'preload')).toBeNull();
        expect(unsupportedReason('a.pdf', 'lazy')).toBeNull();
    });

    it('keeps output names unique, ignoring case', () => {
        expect(markdownFileNames(['report.pdf', 'Report.docx', 'notes'])).toEqual([
            'report.md',
            'Report (2).md',
            'notes.md',
        ]);
    });
});
