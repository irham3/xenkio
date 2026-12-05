import { describe, expect, it } from 'vitest';
import { configToMetaTags, getDefaultConfig } from './meta-tag-utils';

describe('configToMetaTags', () => {
    it('escapes attribute and text values', () => {
        const html = configToMetaTags({
            ...getDefaultConfig(),
            title: 'A "q" <b> & \'s\'',
            description: '"><script>x</script>',
        });
        expect(html).toContain('<title>A &quot;q&quot; &lt;b&gt; &amp; &#39;s&#39;</title>');
        expect(html).toContain('content="&quot;&gt;&lt;script&gt;x&lt;/script&gt;"');
        expect(html).not.toContain('<script>');
    });
    it('drops non-http image URLs and falls back to the page title for Open Graph', () => {
        const html = configToMetaTags({ ...getDefaultConfig(), title: 'T', ogImage: 'javascript:alert(1)' });
        expect(html).toContain('property="og:title" content="T"');
        expect(html).not.toContain('og:image');
    });
});
