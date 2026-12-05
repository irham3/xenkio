import { describe, expect, it } from 'vitest';
import { configToSchema, configToScriptTag, getDefaultConfig } from './schema-utils';

describe('schema generator', () => {
    it('builds an FAQPage with only complete items', () => {
        const config = {
            ...getDefaultConfig(),
            schemaType: 'faq' as const,
            faqs: [
                { id: '1', question: ' Why? ', answer: 'Because.' },
                { id: '2', question: 'Half', answer: '' },
            ],
        };
        expect(configToSchema(config)).toEqual({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
                { '@type': 'Question', name: 'Why?', acceptedAnswer: { '@type': 'Answer', text: 'Because.' } },
            ],
        });
    });
    it('omits relative URLs and escapes </script> in the tag', () => {
        const config = { ...getDefaultConfig(), name: '</script><b>', url: '/relative', image: 'https://e.com/l.png' };
        const tag = configToScriptTag(config);
        expect(tag.match(/<\/script>/g)).toHaveLength(1);
        const json = JSON.parse(tag.replace(/^<script[^>]*>|<\/script>$/g, ''));
        expect(json.name).toBe('</script><b>');
        expect(json.url).toBeUndefined();
        expect(json.logo).toBe('https://e.com/l.png');
    });
    it('only adds a SearchAction when the template has the placeholder', () => {
        const base = { ...getDefaultConfig(), schemaType: 'website' as const, name: 'S', url: 'https://e.com' };
        expect(
            configToSchema({ ...base, searchUrl: 'https://e.com/?q={search_term_string}' }).potentialAction,
        ).toBeDefined();
        expect(configToSchema({ ...base, searchUrl: 'https://e.com/?q=x' }).potentialAction).toBeUndefined();
    });
});
