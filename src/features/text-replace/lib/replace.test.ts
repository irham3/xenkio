import { describe, expect, it } from 'vitest';
import { performReplace, type ReplaceRequest } from './replace';

const base: ReplaceRequest = {
    text: '',
    search: '',
    replacement: '',
    useRegex: false,
    caseSensitive: true,
    replaceAll: true,
};
const run = (change: Partial<ReplaceRequest>) => performReplace({ ...base, ...change });

describe('performReplace', () => {
    it('treats plain text literally, including $ and regex characters', () => {
        expect(run({ text: 'a.b a.b axb', search: 'a.b', replacement: '$& $1' })).toEqual({
            ok: true,
            result: '$& $1 $& $1 axb',
            count: 2,
        });
        expect(run({ text: 'a\\b', search: '\\', replacement: '/' })).toEqual({ ok: true, result: 'a/b', count: 1 });
    });
    it('matches case-insensitively without index drift', () => {
        expect(run({ text: 'İİ Cat cat', search: 'CAT', replacement: 'dog', caseSensitive: false })).toEqual({
            ok: true,
            result: 'İİ dog dog',
            count: 2,
        });
    });
    it('expands groups and escapes in regex mode', () => {
        expect(run({ text: 'a-1\na-2', search: '^a\\-(\\d)$', replacement: '$1\\t', useRegex: true })).toEqual({
            ok: true,
            result: '1\t\n2\t',
            count: 2,
        });
        expect(run({ text: 'abc', search: '(?<x>b)', replacement: '[$<x>]', useRegex: true })).toMatchObject({
            result: 'a[b]c',
        });
    });
    it('replaces only the first match when asked', () => {
        expect(run({ text: 'xx', search: 'x', replacement: 'y', replaceAll: false })).toEqual({
            ok: true,
            result: 'yx',
            count: 1,
        });
    });
    it('supports unicode property escapes and whole emoji', () => {
        expect(run({ text: 'é1', search: '\\p{L}', useRegex: true })).toEqual({ ok: true, result: '1', count: 1 });
        expect(run({ text: '😀😀', search: '.', useRegex: true, replacement: 'x' })).toMatchObject({
            result: 'xx',
            count: 2,
        });
    });
    it('reports an invalid pattern and ignores an empty search', () => {
        expect(run({ text: 'a', search: '(', useRegex: true }).ok).toBe(false);
        expect(run({ text: 'a', search: '' })).toEqual({ ok: true, result: 'a', count: 0 });
    });
});
