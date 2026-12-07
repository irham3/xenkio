import { describe, expect, it } from 'vitest';
import { safeName, uniqueNames } from './batch-download';

describe('uniqueNames', () => {
    it('numbers repeated names before the extension and leaves others alone', () => {
        expect(uniqueNames(['a.pdf', 'b.pdf', 'a.pdf', 'a.pdf', 'note'])).toEqual([
            'a.pdf',
            'b.pdf',
            'a (2).pdf',
            'a (3).pdf',
            'note',
        ]);
    });
});

describe('safeName', () => {
    it('removes folders and leading dots so a ZIP entry cannot leave its folder', () => {
        expect(safeName('../../etc/passwd')).toBe('_.._etc_passwd');
    });
});
