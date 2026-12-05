import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { continueList, indentLines, prefixLines } from './editing';

describe('markdown-editor', () => {
    it('behaves as specified', () => {
        assert.equal(prefixLines('a\nb', 0, 3, '1. ').value, '1. a\n2. b');
        assert.equal(prefixLines('a\nb\nc', 0, 2, '- ').value, '- a\nb\nc');
        assert.equal(prefixLines('\nx', 0, 0, '# ').value, '# \nx');
        assert.equal(indentLines('  a\n  b\nc', 2, 7, true).value, 'a\nb\nc');
        assert.equal(indentLines('a\nb', 0, 3, false).value, '  a\n  b');
        assert.equal(continueList('- [x] a', 7, 7)?.value, '- [x] a\n- [ ] ');
        assert.equal(continueList('9. a', 4, 4)?.value, '9. a\n10. ');
        assert.equal(continueList('- a\n- ', 6, 6)?.value, '- a\n');
        assert.equal(continueList('plain', 5, 5), null);
    });
});
