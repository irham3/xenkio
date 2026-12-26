import { TOOLS } from '@/data/tools';
import type { PageContext } from './analytics';
import { usesNetwork } from './network-tools';
import { toolSlug } from './tool-slug';

const PAGE_TYPES: Record<string, string> = { '/': 'home', '/tools': 'catalog' };

// Keep the shared analytics bundle small. Tests check these against SIZE_PAGES and FORMAT_PAGES
// so adding a new preset cannot silently leave it out of the tool funnel.
const TOOL_ENTRIES: Record<string, string> = {
    '/tools/compress-pdf-to-100kb': 'pdf-compressor',
    '/tools/compress-pdf-to-200kb': 'pdf-compressor',
    '/tools/compress-pdf-to-500kb': 'pdf-compressor',
    '/tools/compress-pdf-to-1mb': 'pdf-compressor',
    '/tools/compress-image-to-20kb': 'image-compressor',
    '/tools/compress-image-to-50kb': 'image-compressor',
    '/tools/compress-image-to-100kb': 'image-compressor',
    '/tools/compress-image-to-200kb': 'image-compressor',
    '/tools/png-to-jpg': 'image-converter',
    '/tools/jpg-to-png': 'image-converter',
    '/tools/webp-to-jpg': 'image-converter',
    '/tools/jpg-to-webp': 'image-converter',
    '/tools/heic-to-jpg': 'image-converter',
    '/tools/avif-to-jpg': 'image-converter',
};

export function contextOf(pathname: string): PageContext {
    const entry = TOOL_ENTRIES[pathname];
    const tool = TOOLS.find((tool) => tool.href === pathname || tool.slug === entry);
    if (!tool) return { page_type: PAGE_TYPES[pathname] ?? 'content' };
    const slug = toolSlug(tool);
    return {
        page_type: 'tool',
        tool: slug,
        tool_entry: entry ? pathname.slice('/tools/'.length) : slug,
        category: tool.categoryId,
        uses_network: usesNetwork(slug),
    };
}
