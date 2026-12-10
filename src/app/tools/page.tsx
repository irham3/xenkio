import type { Metadata } from 'next';
import Link from 'next/link';
import { CATEGORY_COLORS, ToolIcon } from '@/components/icons/ki';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { OfflinePack } from '@/components/tools/offline-pack';
import { CategoryNav } from '@/components/tools/category-nav';
import { CATEGORIES } from '@/data/categories';
import { TOOLS } from '@/data/tools';
import { toolSlug } from '@/lib/tool-slug';

export const metadata: Metadata = {
    title: 'All free browser tools',
    description:
        'Find the Xenkio tool for your job: PDF, image, video, audio, text and developer tools that run on your device. Free, no sign-up.',
};

export default function ToolsPage() {
    return (
        <div className="mx-auto flex max-w-[74rem] flex-col gap-10 px-4 py-12 sm:px-8">
            <div className="flex flex-col gap-4">
                <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl">All tools</h1>
            </div>
            <CategoryNav
                items={CATEGORIES.map((category) => ({
                    id: category.id,
                    name: category.name,
                    color: CATEGORY_COLORS[category.id],
                }))}
            />
            <ScrollReveal className="flex flex-col gap-10">
                {CATEGORIES.map((category) => (
                    <section
                        key={category.id}
                        id={category.id}
                        aria-labelledby={`${category.id}-title`}
                        className="flex scroll-mt-44 flex-col gap-4"
                    >
                        <h2 id={`${category.id}-title`} className="text-2xl font-semibold tracking-tight text-ink">
                            {category.name}
                        </h2>
                        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {TOOLS.filter((tool) => tool.categoryId === category.id).map((tool) => (
                                <li key={tool.id} data-reveal="">
                                    <Link
                                        href={tool.href}
                                        className="flex h-full items-center gap-4 note-card flex h-full items-center gap-4 rounded-[0.375rem_1.25rem_1.25rem_1.25rem] border border-gray-200 bg-surface p-4"
                                    >
                                        <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={48} />
                                        <span className="min-w-0">
                                            <span className="block font-semibold text-ink">{tool.title}</span>
                                            <span className="line-clamp-2 text-sm text-gray-600">
                                                {tool.description}
                                            </span>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </ScrollReveal>
            <OfflinePack />
        </div>
    );
}
