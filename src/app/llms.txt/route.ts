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
        '> Xenkio is a free, open source website with tools for PDFs, images, video, audio, text and development that run in the browser, with no sign-up.',
        [
            '- Price: free, no account, no ads, no daily limit or paid tier.',
            '- Compared with upload-based converters: files are not sent to a server. Practical limits come from the device.',
            '- Source: AGPL-3.0, self-hostable with Docker (https://github.com/irham3/xenkio).',
            '- Processing: file tools work on the visitor’s own device with JavaScript and WebAssembly. Some need an engine or AI model, which the visitor downloads with a button.',
            '- Exceptions: tools that need a third-party service or another device are marked below.',
            `- Details: [How the tools work in your browser](${SITE_URL}/how-it-works)`,
            `- For assistants, terminals and code: [MCP server, command line and JavaScript library](${SITE_URL}/developers)`,
        ].join('\n'),
        ...sections,
    ].join('\n\n');

    return new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
