import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { isSafeUrl } from './sanitize-html';

describe('markdown-editor', () => {
    it('behaves as specified', () => {
        for (const url of ['https://a.test/x', '/x', '#top', 'page.html?q=a:b', 'mailto:a@b.test']) {
            assert.equal(isSafeUrl(url, 'link'), true, url);
        }
        for (const url of [
            'javascript:alert(1)',
            ' JaVaScRiPt:alert(1)',
            'java\tscript:alert(1)',
            '\u0001javascript:x',
            'vbscript:x',
            'data:text/html,x',
            'file:///etc',
        ]) {
            assert.equal(isSafeUrl(url, 'link'), false, url);
            assert.equal(isSafeUrl(url, 'image'), false, url);
        }
        assert.equal(isSafeUrl('data:image/png;base64,AA==', 'image'), true);
        assert.equal(isSafeUrl('data:image/svg+xml,<svg/>', 'image'), false);
        assert.equal(isSafeUrl('data:image/png;base64,AA==', 'link'), false);
    });
});
