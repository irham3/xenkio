import { CATEGORIES } from '@/data/categories';
import { TOOLS } from '@/data/tools';

export const dynamic = 'force-static';

const SITE_URL = 'https://xenkio.com';

export function GET() {
    const sections = CATEGORIES.map((category) => {
        const links = TOOLS.filter((tool) => tool.categoryId === category.id && !tool.isComingSoon)
            .map((tool) => `- [${tool.title}](${SITE_URL}${tool.href}): ${tool.description}`);
        return links.length ? `## ${category.name}\n\n${links.join('\n')}` : '';
    }).filter(Boolean);

    const body = [
        '# Xenkio',
        '> Free tools for PDFs, images, video, text and development that run in the browser, with no sign-up.',
        ...sections,
    ].join('\n\n');

    return new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
