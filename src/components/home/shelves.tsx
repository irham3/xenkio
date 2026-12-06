import Link from 'next/link';
import { CATEGORY_COLORS, ToolIcon } from '@/components/icons/ki';
import { CATEGORIES } from '@/data/categories';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { TOOLS } from '@/data/tools';
import { toolSlug } from '@/lib/tool-slug';

/** Every category with a few direct links, so the whole library is two clicks away. */
export function Shelves() {
    return (
        <section
            aria-labelledby="shelves"
            className="mx-auto flex w-full max-w-[74rem] flex-col gap-8 px-4 py-20 sm:px-8"
        >
            <ScrollReveal className="flex flex-col gap-8">
                <h2
                    id="shelves"
                    data-reveal=""
                    className="text-center text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
                >
                    Pick a shelf
                </h2>
                <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {CATEGORIES.map((category) => {
                        const tools = TOOLS.filter((tool) => tool.categoryId === category.id);
                        return (
                            <li
                                key={category.id}
                                data-reveal=""
                                className="flex flex-col rounded-[0.375rem_1.625rem_1.625rem_1.625rem] border border-gray-200 bg-surface p-6 shadow-soft"
                            >
                                <span
                                    aria-hidden="true"
                                    className="mb-3 h-3 w-11"
                                    style={{ backgroundColor: CATEGORY_COLORS[category.id] }}
                                />
                                <h3 className="flex items-baseline gap-2 text-xl font-semibold text-ink">
                                    <span className="flex-1">{category.name}</span>
                                    <span className="font-mono text-xs font-medium text-gray-600">{tools.length}</span>
                                </h3>
                                <ul className="mt-3 flex-1">
                                    {tools.slice(0, 5).map((tool) => (
                                        <li key={tool.id} className="border-b border-dashed border-gray-200">
                                            <Link
                                                href={tool.href}
                                                className="flex min-h-14 items-center gap-3 font-medium text-ink transition-colors hover:text-primary-700"
                                            >
                                                <ToolIcon
                                                    slug={toolSlug(tool)}
                                                    categoryId={tool.categoryId}
                                                    size={34}
                                                />
                                                {tool.title}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                                <Link
                                    href={`/tools#${category.id}`}
                                    className="pt-4 text-sm font-semibold text-primary-800 hover:text-ink"
                                >
                                    All {tools.length} in {category.name}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
                <Link
                    href="/tools"
                    className="flex h-13 items-center self-center rounded-full bg-solid px-8 font-semibold text-white transition-colors hover:bg-solid-hover"
                >
                    Show all {TOOLS.length} tools
                </Link>
            </ScrollReveal>
        </section>
    );
}
