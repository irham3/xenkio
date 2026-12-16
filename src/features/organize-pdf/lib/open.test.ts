import { describe, expect, it } from 'vitest';
import { labelFiles } from './open';

const batch = (name: string) => [{ id: name, name, file: new File([], name), size: 0, pageSizes: [] }];

describe('labelFiles', () => {
    it('gives batches that were read at the same time different letters', () => {
        // Both were read while the list was empty; they are labelled as each is added.
        const first = labelFiles(0, batch('one.pdf'));
        const second = labelFiles(first.length, batch('two.pdf'));
        expect([...first, ...second].map((file) => file.label)).toEqual(['A', 'B']);
    });
});
