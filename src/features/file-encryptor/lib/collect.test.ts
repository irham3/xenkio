import { describe, expect, it } from 'vitest';
import { fromDrop } from './collect';
import { uniqueNames } from './names';

const file = (fullPath: string) => ({
    isFile: true,
    isDirectory: false,
    fullPath,
    file: (resolve: (file: File) => void) => resolve(new File(['x'], fullPath.split('/').pop()!)),
});

const folder = (children: object[]) => {
    // Handed over one per batch, as large folders are.
    const batches = [...children.map((child) => [child]), []];
    return {
        isFile: false,
        isDirectory: true,
        createReader: () => ({ readEntries: (done: (b: object[]) => void) => done(batches.shift()!) }),
    };
};

describe('dropped folders', () => {
    it('keeps every file with its path, across batches and subfolders', async () => {
        const entry = folder([file('/trip/a.jpg'), folder([file('/trip/day.1/b')]), file('/trip/c.txt')]);
        const data = { items: [{ webkitGetAsEntry: () => entry }] } as unknown as DataTransfer;
        const picked = await fromDrop([], data);
        expect(picked.map((item) => item.path)).toEqual(['trip/a.jpg', 'trip/day.1/b', 'trip/c.txt']);
    });

    it('numbers a repeated path on the file, not on a folder with a dot', () => {
        expect(uniqueNames(['day.1/b', 'day.1/b'])).toEqual(['day.1/b', 'day.1/b (2)']);
    });
});
