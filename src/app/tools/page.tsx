import type { Metadata } from 'next';
import { CATEGORY_COLORS } from '@/components/icons/ki';
import { ToolsCatalog } from '@/components/tools/tools-catalog';
import { CATEGORIES } from '@/data/categories';
import { TOOLS } from '@/data/tools';
import { toolSlug } from '@/lib/tool-slug';

export const metadata: Metadata = {
    title: 'All free browser tools',
    description:
        'Find the Xenkio tool for your job: PDF, image, video, audio, text and developer tools that run on your device. Free, no sign-up.',
};

const categories = CATEGORIES.map((category) => ({
    id: category.id,
    name: category.name,
    color: CATEGORY_COLORS[category.id],
}));

const tools = TOOLS.map((tool) => ({
    slug: toolSlug(tool),
    title: tool.title,
    description: tool.description,
    href: tool.href,
    categoryId: tool.categoryId,
}));

export default function ToolsPage() {
    return (
        <div className="mx-auto flex max-w-[74rem] flex-col gap-10 px-4 py-12 sm:px-8">
            <div className="flex flex-col gap-4">
                <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl">All tools</h1>
            </div>
            <ToolsCatalog categories={categories} tools={tools} />
        </div>
    );
}
