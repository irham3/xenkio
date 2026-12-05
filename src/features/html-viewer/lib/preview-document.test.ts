import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { buildMultiFileDoc, restoreState } from './preview-document';
import type { CodeFile, HtmlViewerState } from '../types';

describe('html-viewer', () => {
    it('behaves as specified', () => {
        const file = (type: CodeFile['type'], content: string): CodeFile => ({ id: type, name: type, type, content });

        const fragment = buildMultiFileDoc([
            file('html', '<p>x</p>'),
            file('js', 'a("</script>$&")'),
            file('js', 'b()'),
        ]);
        assert.ok(fragment.includes('a("<\\/script>$&")'));
        assert.equal(fragment.match(/<script>/g)?.length, 2);

        const full = buildMultiFileDoc([
            file('html', '<!DOCTYPE html><html><head></head><body><p>$&</p></body></html>'),
            file('css', 'p{}'),
            file('js', 'a()'),
        ]);
        assert.equal(
            full,
            '<!DOCTYPE html><html><head><style>\np{}\n</style>\n</head><body><p>$&</p><script>\na()\n</script>\n</body></html>',
        );

        // Must stay linear: a backtracking comment pattern would hang here.
        assert.ok(buildMultiFileDoc([file('html', `${'<!-- c -->'.repeat(2000)}<p>`)]).startsWith('<!DOCTYPE html>'));

        const fallback: HtmlViewerState = {
            viewMode: 'multi',
            activeFileId: 'html',
            files: [file('html', '')],
            singleFileContent: '',
            previewLayout: 'horizontal',
            autoRefresh: true,
        };
        assert.deepEqual(restoreState({ files: 'broken', autoRefresh: false }, fallback), {
            ...fallback,
            autoRefresh: false,
        });
        assert.equal(restoreState(null, fallback), fallback);
    });
});
