import { CATEGORIES } from '@/data/categories';
import { TOOLS } from '@/data/tools';
import { usesNetwork } from '@/lib/network-tools';
import { toolSlug } from '@/lib/tool-slug';

export const dynamic = 'force-static';

const SITE_URL = 'https://xenkio.com';

export function GET() {
    const available = TOOLS.filter((tool) => !tool.isComingSoon);
    const sections = CATEGORIES.map((category) => {
        const links = available
            .filter((tool) => tool.categoryId === category.id)
            .map((tool) => {
                const note = usesNetwork(toolSlug(tool)) ? ' (contacts a third-party service or another device)' : '';
                return `- [${tool.title}](${SITE_URL}${tool.href}): ${tool.description}${note}`;
            });
        return links.length ? `## ${category.name}\n\n${links.join('\n')}` : '';
    }).filter(Boolean);

    const body = [
        '# Xenkio',
        `> Xenkio is a website with ${available.length} free tools for PDFs, images, video, text and development that run in the browser, with no sign-up.`,
        [
            '- Price: free, no account.',
            '- Processing: file tools work on the visitor’s own device with JavaScript and WebAssembly. Some download an engine or AI model on first use.',
            '- Exceptions: tools that need a third-party service or another device are marked below.',
            `- Details: [How the tools work in your browser](${SITE_URL}/how-it-works)`,
        ].join('\n'),
        ...sections,
    ].join('\n\n');

    return new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
