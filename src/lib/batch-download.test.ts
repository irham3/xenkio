import { describe, expect, it } from 'vitest';
import { uniqueNames } from './batch-download';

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
