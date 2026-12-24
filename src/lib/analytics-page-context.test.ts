import { describe, expect, it } from 'vitest';
import { TOOLS } from '@/data/tools';
import { FORMAT_PAGES } from '@/features/image-converter/format-pages';
import { SIZE_PAGES } from '@/features/size-pages/size-pages';
import { contextOf } from './analytics-page-context';
import { usesNetwork } from './network-tools';

describe('analytics page context', () => {
    it.each(SIZE_PAGES)('attributes $slug to $tool and preserves the entry', ({ slug, tool }) => {
        expect(contextOf(`/tools/${slug}`)).toEqual({
            page_type: 'tool',
            tool,
            tool_entry: slug,
            category: contextOf(`/tools/${tool}`).category,
            uses_network: false,
        });
    });

    it.each(FORMAT_PAGES)('attributes $slug to the image converter', ({ slug }) => {
        expect(contextOf(`/tools/${slug}`)).toEqual({
            page_type: 'tool',
            tool: 'image-converter',
            tool_entry: slug,
            category: contextOf('/tools/image-converter').category,
            uses_network: false,
        });
    });

    it.each(TOOLS)('keeps the registered tool context for $href', ({ href, slug, categoryId }) => {
        expect(contextOf(href)).toEqual({
            page_type: 'tool',
            tool: slug,
            tool_entry: slug,
            category: categoryId,
            uses_network: usesNetwork(slug),
        });
    });

    it.each([
        ['/', 'home'],
        ['/tools', 'catalog'],
        ['/about', 'content'],
        ['/tools/not-a-real-tool', 'content'],
        ['/tools/compress-pdf-to-123kb', 'content'],
    ])('keeps %s outside the tool funnel', (path, page_type) => {
        expect(contextOf(path)).toEqual({ page_type });
    });
});
