import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { formatHtml, isValidHtml, minifyHtml } from './html-utils';
import { DEFAULT_OPTIONS } from '../constants';

describe('html-formatter', () => {
    it('behaves as specified', () => {
        const format = (html: string) => formatHtml({ ...DEFAULT_OPTIONS, html }).formatted;

        const source = `<!DOCTYPE html><html><body><!-- c --><div title="a > b"><p>Hello <b>big</b> <i>wide</i>\u00a0world!</p>
<pre>  keep
    this </pre><textarea>  x  </textarea><svg viewBox="0 0 1 1"><path d="M0 0"/></svg>
<script>const s = "</p>  <!--"; // c</script><style>a{content:"  ;  "}</style></div></body></html>`;

        assert.equal(
            format(source),
            `<!DOCTYPE html>
<html>
  <body>
    <!-- c -->
    <div title="a > b">
      <p>Hello <b>big</b> <i>wide</i>\u00a0world!</p>
      <pre>  keep
    this </pre>
      <textarea>  x  </textarea><svg viewBox="0 0 1 1"><path d="M0 0" /></svg>
      <script>
        const s = "</p>  <!--"; // c
      </script>
      <style>
        a {
          content: "  ;  ";
        }
      </style>
    </div>
  </body>
</html>
`,
        );
        assert.equal(format(format(source)), format(source));

        assert.equal(
            minifyHtml(source),
            '<!DOCTYPE html><html><body><div title="a > b"><p>Hello <b>big</b> <i>wide</i>\u00a0world!</p><pre>  keep\n    this </pre><textarea>  x  </textarea><svg viewBox="0 0 1 1"><path d="M0 0" /></svg><script>const s = "</p>  <!--"; // c</script><style>a{content:"  ;  "}</style></div></body></html>',
        );
        assert.equal(
            minifyHtml('<span>a</span> <!--x-->\n <span>b</span> a < b </div>'),
            '<span>a</span> <span>b</span> a < b </div>',
        );

        assert.deepEqual(isValidHtml('<ul><li>a<li>b</ul><p>x<div></div>'), { valid: true });
        assert.equal(isValidHtml('<div><span></div>').error, 'Unclosed tag <span>');
        assert.equal(isValidHtml('<b></i></b>').error, 'Unexpected closing tag </i>');
        assert.ok(format('<div>'.repeat(20000)).length > 0);
    });
});
