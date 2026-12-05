import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { computeDiff, formatDiff, hasChanges } from './diff-utils';
import type { DiffOptions } from '../types';

describe('diff-checker', () => {
    it('behaves as specified', () => {
        const diff = (originalText: string, modifiedText: string, overrides: Partial<DiffOptions> = {}) =>
            computeDiff({
                originalText,
                modifiedText,
                diffType: 'lines',
                ignoreCase: false,
                ignoreWhitespace: false,
                ...overrides,
            });

        assert.equal(formatDiff(diff('a\nb', 'a\nb\nc\n')), '  a\n  b\n+ c\n');
        assert.equal(formatDiff(diff('one two', 'one  Three', { diffType: 'words' })), 'one[- two-]{+  Three+}');
        assert.equal(formatDiff(diff('cat 😀', 'cat 😂', { diffType: 'chars' })), 'cat [-😀-]{+😂+}');

        for (const diffType of ['chars', 'words', 'lines'] as const) {
            const result = diff('Hello  World\n x', '  hello world\nX', {
                diffType,
                ignoreCase: true,
                ignoreWhitespace: true,
            });
            assert.equal(hasChanges(result), false, diffType);
            // Ignored differences are still shown exactly as written on each side.
            assert.equal(
                result.changes.map((c) => c.original).join(''),
                diffType === 'lines' ? 'Hello  World\n x\n' : 'Hello  World\n x',
            );
            assert.equal(
                result.changes.map((c) => c.value).join(''),
                diffType === 'lines' ? '  hello world\nX\n' : '  hello world\nX',
            );
        }
    });
});
