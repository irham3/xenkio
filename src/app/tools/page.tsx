import type { Metadata } from 'next';
import { PageHeader } from '@/components/shared/page-header';
import { ToolsCatalog, type CatalogTool } from '@/components/tools/tools-catalog';
import { CATEGORIES } from '@/data/categories';
import { TOOLS } from '@/data/tools';
import { downloadsOf, needsDownload } from '@/lib/downloads/by-tool';
import { usesNetwork } from '@/lib/network-tools';
import { toolSlug } from '@/lib/tool-slug';

export const metadata: Metadata = {
    title: 'All free browser tools',
    description:
        'Find the Xenkio tool for your job: PDF, image, video, audio, text and developer tools that run on your device. Free, no sign-up.',
};

const categories = CATEGORIES.map(({ id, name, toolCount }) => ({ id, name, count: toolCount }));

function needOf(slug: string): CatalogTool['need'] {
    if (usesNetwork(slug)) return 'network';
    const downloads = downloadsOf(slug);
    return downloads && needsDownload(downloads) ? 'download' : 'nothing';
}

const tools = TOOLS.map((tool): CatalogTool => {
    const slug = toolSlug(tool);
    const { title, description, href, categoryId } = tool;
    return { slug, title, description, href, categoryId, need: needOf(slug) };
});

export default function ToolsPage() {
    return (
        <>
            <PageHeader title={`All ${TOOLS.length} tools`}>Find one by name or by what you need to do</PageHeader>
            <ToolsCatalog categories={categories} tools={tools} />
        </>
    );
}
